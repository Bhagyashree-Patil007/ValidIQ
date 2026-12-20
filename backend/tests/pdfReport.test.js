const assert = require("node:assert/strict");
const test = require("node:test");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const Feedback = require("../models/Feedback");
const { protect } = require("../middleware/authMiddleware");
const productRoutes = require("../routes/productRoutes");
const analyticsService = require("../services/analyticsService");
const geminiInsightsService = require("../services/geminiInsightsService");
const productReportService = require("../services/productReportService");
const pdfReportService = require("../services/pdfReportService");
const reportController = require("../controllers/reportController");

const createResponse = () => ({
  statusCode: undefined,
  headers: {},
  body: undefined,
  set(headers) {
    Object.assign(this.headers, headers);
    return this;
  },
  status(code) {
    this.statusCode = code;
    return this;
  },
  send(body) {
    this.body = body;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const createProduct = () => ({
  _id: new mongoose.Types.ObjectId("000000000000000000000011"),
  title: "Reusable Bottle",
  description: "A durable bottle designed for everyday use and travel.",
  category: "Home and Lifestyle",
  expectedPrice: 24.5,
});

const createAnalytics = (overrides = {}) => ({
  totals: {
    totalProducts: 1,
    totalVotes: 4,
    interestedVotes: 3,
    notInterestedVotes: 1,
    interestRate: 75,
    totalFeedback: 5,
  },
  productPerformance: [],
  categoryAnalytics: [],
  voteTrends: [{ bucket: "2026-06-01T00:00:00.000Z", count: 2 }],
  feedbackTrends: [{ bucket: "2026-06-01T00:00:00.000Z", count: 1 }],
  trendPeriod: {
    from: "2025-12-20",
    to: "2026-12-20",
    granularity: "month",
    timezone: "UTC",
  },
  ...overrides,
});

const createReadyInsights = () => ({
  status: "ready",
  feedbackAnalyzed: 3,
  feedbackSampled: false,
  sentimentDistribution: { positive: 2, neutral: 1, negative: 0 },
  feedbackSummary: "Consumers value the durable design.",
  commonThemes: ["Durability"],
  strengths: ["Durable design"],
  weaknesses: ["No weakness established"],
  improvementSuggestions: ["Continue user testing."],
  overallValidation: "Feedback is mostly positive.",
  evidenceNote: "Based on three feedback entries.",
});

const withReportStubs = async (
  {
    product = createProduct(),
    analytics = createAnalytics(),
    feedbackEntries = [
      { feedback: "Easy to carry and feels durable." },
      { feedback: "The bottle is convenient for travel." },
      { feedback: "The lid could be easier to clean." },
    ],
    insights = createReadyInsights(),
    insightsError,
  } = {},
  callback
) => {
  const originalFindOne = Product.findOne;
  const originalFeedbackFind = Feedback.find;
  const originalAnalytics = analyticsService.getFounderAnalyticsData;
  const originalGenerateInsights = geminiInsightsService.generateProductInsights;
  const calls = {
    productFilters: [],
    feedbackFilters: [],
    feedbackSelection: null,
    analyticsArgs: null,
    insightInput: null,
  };

  Product.findOne = (filter) => {
    calls.productFilters.push(filter);
    return {
      select() {
        return this;
      },
      async lean() {
        return product;
      },
    };
  };
  Feedback.find = (filter) => {
    calls.feedbackFilters.push(filter);
    return {
      select(fields) {
        calls.feedbackSelection = fields;
        return this;
      },
      sort() {
        return this;
      },
      limit() {
        return this;
      },
      async lean() {
        return feedbackEntries;
      },
    };
  };
  analyticsService.getFounderAnalyticsData = async (...args) => {
    calls.analyticsArgs = args;
    return analytics;
  };
  geminiInsightsService.generateProductInsights = async (input) => {
    calls.insightInput = input;
    if (insightsError) {
      throw insightsError;
    }
    return insights;
  };

  try {
    await callback(calls);
  } finally {
    Product.findOne = originalFindOne;
    Feedback.find = originalFeedbackFind;
    analyticsService.getFounderAnalyticsData = originalAnalytics;
    geminiInsightsService.generateProductInsights = originalGenerateInsights;
  }
};

test("report route requires authentication and Founder role", () => {
  const route = productRoutes.stack.find(
    (layer) => layer.route && layer.route.path === "/:id/report.pdf"
  );
  assert.ok(route);
  assert.equal(route.route.stack[0].handle, protect);
  assert.equal(route.route.stack[2].handle, reportController.generateProductReport);

  const unauthenticatedResponse = createResponse();
  protect({ headers: {} }, unauthenticatedResponse, (error) => assert.ifError(error));
  assert.equal(unauthenticatedResponse.statusCode, 401);

  const consumerResponse = createResponse();
  let consumerReachedController = false;
  route.route.stack[1].handle(
    { user: { role: "consumer" } },
    consumerResponse,
    () => {
      consumerReachedController = true;
    }
  );
  assert.equal(consumerResponse.statusCode, 403);
  assert.equal(consumerReachedController, false);

  let founderAuthorized = false;
  route.route.stack[1].handle(
    { user: { role: "founder" } },
    createResponse(),
    () => {
      founderAuthorized = true;
    }
  );
  assert.equal(founderAuthorized, true);
});

test("rejects an invalid product ID before querying", async () => {
  let findOneCalled = false;
  const originalFindOne = Product.findOne;
  Product.findOne = () => {
    findOneCalled = true;
  };

  try {
    await assert.rejects(
      productReportService.getProductReportData(
        new mongoose.Types.ObjectId().toString(),
        "invalid-id"
      ),
      (error) =>
        error instanceof productReportService.ProductReportError &&
        error.statusCode === 400 &&
        error.code === "INVALID_PRODUCT_ID"
    );
    assert.equal(findOneCalled, false);
  } finally {
    Product.findOne = originalFindOne;
  }
});

test("scopes product lookup to the authenticated Founder and returns 404 for another owner", async () => {
  const founderId = new mongoose.Types.ObjectId().toString();
  const productId = createProduct()._id.toString();
  const originalFindOne = Product.findOne;
  let productFilter;
  Product.findOne = (filter) => {
    productFilter = filter;
    return {
      select() {
        return this;
      },
      async lean() {
        return null;
      },
    };
  };

  try {
    await assert.rejects(
      productReportService.getProductReportData(founderId, productId),
      (error) =>
        error instanceof productReportService.ProductReportError &&
        error.statusCode === 404 &&
        error.code === "PRODUCT_NOT_FOUND"
    );
    assert.deepEqual(productFilter, { _id: productId, founder: founderId });
  } finally {
    Product.findOne = originalFindOne;
  }
});

test("builds report data from actual owner-scoped analytics without consumer fields", async () => {
  const founderId = new mongoose.Types.ObjectId().toString();
  const product = createProduct();

  await withReportStubs({ product }, async (calls) => {
    const report = await productReportService.getProductReportData(
      founderId,
      product._id.toString()
    );

    assert.deepEqual(calls.productFilters[0], {
      _id: product._id.toString(),
      founder: founderId,
    });
    assert.deepEqual(calls.analyticsArgs, [
      founderId,
      { productId: product._id.toString(), granularity: "month" },
    ]);
    assert.deepEqual(calls.feedbackFilters[0], { product: product._id });
    assert.equal(calls.feedbackSelection, "feedback -_id");
    assert.equal(calls.insightInput.totalFeedback, 5);
    assert.deepEqual(calls.insightInput.voteSummary, {
      interestedVotes: 3,
      notInterestedVotes: 1,
    });
    assert.deepEqual(report.summary, {
      totalVotes: 4,
      interestedVotes: 3,
      notInterestedVotes: 1,
      interestRate: 75,
      totalFeedback: 5,
    });
    assert.equal(report.product.expectedPrice, 24.5);
    assert.deepEqual(report.voteTrends, [
      { bucket: "2026-06-01T00:00:00.000Z", count: 2 },
    ]);
    assert.doesNotMatch(
      JSON.stringify(report),
      /consumerId|consumerEmail|email@example\.com|password/i
    );
    assert.equal(Object.prototype.hasOwnProperty.call(report, "feedbackEntries"), false);
  });
});

test("includes zero-vote metrics and a clear insufficient-feedback status", async () => {
  const product = createProduct();
  const analytics = createAnalytics({
    totals: {
      totalProducts: 1,
      totalVotes: 0,
      interestedVotes: 0,
      notInterestedVotes: 0,
      interestRate: 0,
      totalFeedback: 0,
    },
    voteTrends: [],
    feedbackTrends: [],
  });
  const insights = {
    status: "insufficient_feedback",
    message: "No feedback is available to analyze.",
    actualMetrics: {
      interestedVotes: 0,
      notInterestedVotes: 0,
      totalVotes: 0,
      totalFeedback: 0,
    },
    feedbackAnalyzed: 0,
  };

  await withReportStubs(
    { product, analytics, feedbackEntries: [], insights },
    async () => {
      const report = await productReportService.getProductReportData(
        new mongoose.Types.ObjectId().toString(),
        product._id.toString()
      );
      assert.equal(report.summary.totalVotes, 0);
      assert.equal(report.summary.interestRate, 0);
      assert.equal(report.insights.status, "insufficient_feedback");
      assert.equal(report.insights.message, "No feedback is available to analyze.");
    }
  );
});

test("continues report data generation when Gemini is unavailable", async () => {
  const product = createProduct();
  const unavailableError = new geminiInsightsService.GeminiInsightsError(
    "GEMINI_UNAVAILABLE",
    "Safe provider message.",
    503
  );

  await withReportStubs(
    { product, insightsError: unavailableError },
    async () => {
      const report = await productReportService.getProductReportData(
        new mongoose.Types.ObjectId().toString(),
        product._id.toString()
      );
      assert.equal(report.summary.totalVotes, 4);
      assert.equal(report.insights.status, "unavailable");
      assert.equal(
        report.insights.message,
        "AI insights were unavailable when this report was generated."
      );
    }
  );
});

test("builds monthly trend buckets without fabricating records", () => {
  const period = { from: "2026-01-15", to: "2026-03-20" };
  assert.deepEqual(
    pdfReportService.buildMonthlyTrendBuckets([], period),
    []
  );
  assert.deepEqual(
    pdfReportService.buildMonthlyTrendBuckets(
      [
        { bucket: "2026-01-01T00:00:00.000Z", count: 2 },
        { bucket: "2026-03-01T00:00:00.000Z", count: 1 },
      ],
      period
    ).map(({ date, count }) => ({
      month: date.toISOString().slice(0, 7),
      count,
    })),
    [
      { month: "2026-01", count: 2 },
      { month: "2026-02", count: 0 },
      { month: "2026-03", count: 1 },
    ]
  );
});

test("generates valid PDFs for empty and populated trends with a safe filename", async () => {
  const report = {
    generatedAt: new Date("2026-12-20T00:00:00.000Z"),
    product: createProduct(),
    summary: {
      totalVotes: 0,
      interestedVotes: 0,
      notInterestedVotes: 0,
      interestRate: 0,
      totalFeedback: 0,
    },
    insights: {
      status: "insufficient_feedback",
      message: "More feedback is needed.",
    },
    trendPeriod: {
      from: "2025-12-20",
      to: "2026-12-20",
      granularity: "month",
    },
    voteTrends: [],
    feedbackTrends: [],
  };

  const emptyPdf = await pdfReportService.generateProductReportPdf(report);
  assert.equal(emptyPdf.subarray(0, 5).toString(), "%PDF-");

  const populatedPdf = await pdfReportService.generateProductReportPdf({
    ...report,
    voteTrends: [{ bucket: "2026-06-01T00:00:00.000Z", count: 2 }],
    feedbackTrends: [{ bucket: "2026-07-01T00:00:00.000Z", count: 1 }],
  });
  assert.equal(populatedPdf.subarray(0, 5).toString(), "%PDF-");

  const filename = pdfReportService.buildReportFilename("../Bad title\r\n.pdf");
  assert.equal(filename, "validiq-bad-title-pdf-validation-report.pdf");
  assert.doesNotMatch(filename, /[\\/\r\n]/);
});

test("sets private PDF headers and returns a PDF signature", async () => {
  const report = {
    generatedAt: new Date("2026-12-20T00:00:00.000Z"),
    product: createProduct(),
    summary: {
      totalVotes: 4,
      interestedVotes: 3,
      notInterestedVotes: 1,
      interestRate: 75,
      totalFeedback: 5,
    },
    insights: {
      status: "unavailable",
      message: "AI insights were unavailable.",
    },
    trendPeriod: {
      from: "2025-12-20",
      to: "2026-12-20",
      granularity: "month",
    },
    voteTrends: [],
    feedbackTrends: [],
  };
  const originalGetReportData = productReportService.getProductReportData;
  productReportService.getProductReportData = async () => report;

  try {
    const response = createResponse();
    await reportController.generateProductReport(
      {
        user: { id: new mongoose.Types.ObjectId().toString() },
        params: { id: report.product._id.toString() },
      },
      response,
      (error) => {
        throw error;
      }
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.headers["Content-Type"], "application/pdf");
    assert.match(response.headers["Content-Disposition"], /^attachment; filename="validiq-/);
    assert.equal(response.headers["Cache-Control"], "private, no-store");
    assert.equal(response.body.subarray(0, 5).toString(), "%PDF-");
  } finally {
    productReportService.getProductReportData = originalGetReportData;
  }
});
