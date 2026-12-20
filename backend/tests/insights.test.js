const assert = require("node:assert/strict");
const test = require("node:test");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const Vote = require("../models/Vote");
const Feedback = require("../models/Feedback");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const productRoutes = require("../routes/productRoutes");
const {
  GeminiInsightsError,
  generateProductInsights,
  redactPersonalIdentifiers,
} = require("../services/geminiInsightsService");
const { getProductInsights } = require("../controllers/insightsController");

const sampleProduct = {
  title: "Reusable water bottle",
  description: "A lightweight bottle with an easy-clean lid.",
  category: "Home and Lifestyle",
  expectedPrice: 24.5,
};

const sampleVotes = {
  interestedVotes: 4,
  notInterestedVotes: 1,
};

const sampleFeedback = [
  { feedback: "The bottle is easy to clean and feels sturdy." },
  { feedback: "I like the lightweight design for hiking." },
  { feedback: "The lid leaks when the bottle is in my bag." },
];

const validGeminiResponse = {
  sentiments: [
    { index: 0, sentiment: "positive" },
    { index: 1, sentiment: "positive" },
    { index: 2, sentiment: "negative" },
  ],
  feedbackSummary: "Consumers like the design but one reports a leaking lid.",
  commonThemes: ["Lightweight design", "Lid performance"],
  strengths: ["Easy to clean", "Lightweight"],
  weaknesses: ["Lid may leak"],
  recurringProblems: [],
  improvementSuggestions: ["Improve the lid seal."],
  overallValidation: "Feedback is mostly positive, with a specific lid concern.",
  evidenceNote: "This summary reflects three feedback entries.",
};

const createResponse = () => ({
  statusCode: undefined,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("redacts common direct identifiers from feedback", () => {
  const result = redactPersonalIdentifiers(
    "My name is Jordan Smith. Contact jane@example.com, call +1 (415) 555-0198, or visit 12 Main Street."
  );

  assert.doesNotMatch(result, /Jordan|jane@example\.com|415|Main Street/i);
  assert.match(result, /\[redacted email\]/);
  assert.match(result, /\[redacted phone\]/);
  assert.match(result, /\[redacted address\]/);
});

test("returns a clear configuration error when the key is empty", async () => {
  await assert.rejects(
    generateProductInsights(
      {
        product: sampleProduct,
        voteSummary: sampleVotes,
        feedbackEntries: sampleFeedback,
        totalFeedback: 3,
      },
      { apiKey: "" }
    ),
    (error) =>
      error instanceof GeminiInsightsError &&
      error.code === "GEMINI_NOT_CONFIGURED" &&
      error.statusCode === 503 &&
      /GEMINI_API_KEY/.test(error.message)
  );
});

test("returns empty insights without calling Gemini when feedback is insufficient", async () => {
  const result = await generateProductInsights(
    {
      product: sampleProduct,
      voteSummary: sampleVotes,
      feedbackEntries: sampleFeedback.slice(0, 2),
      totalFeedback: 2,
    },
    { apiKey: "" }
  );

  assert.equal(result.status, "insufficient_feedback");
  assert.equal(result.actualMetrics.totalVotes, 5);
  assert.match(result.message, /at least 3/i);
});

test("uses a stateless Gemini request and derives sentiment counts from item labels", async () => {
  let request;
  const client = {
    interactions: {
      async create(params, options) {
        request = { params, options };
        return { output_text: JSON.stringify(validGeminiResponse) };
      },
    },
  };

  const result = await generateProductInsights(
    {
      product: sampleProduct,
      voteSummary: sampleVotes,
      feedbackEntries: [
        { feedback: "Email me at consumer@example.com: easy to use." },
        ...sampleFeedback.slice(1),
      ],
      totalFeedback: 4,
    },
    { apiKey: "test-only-key", client }
  );

  assert.equal(request.params.model, "gemini-helium");
  assert.equal(request.params.store, false);
  assert.equal(request.options.timeout_ms, 30000);
  assert.doesNotMatch(request.params.input, /consumer@example\.com/);
  assert.deepEqual(result.sentimentDistribution, {
    positive: 2,
    negative: 1,
    neutral: 0,
  });
  assert.equal(result.actualMetrics.totalVotes, 5);
  assert.equal(result.status, "ready");
});

test("rejects malformed Gemini output", async () => {
  const client = {
    interactions: {
      async create() {
        return { output_text: JSON.stringify({ sentiments: [] }) };
      },
    },
  };

  await assert.rejects(
    generateProductInsights(
      {
        product: sampleProduct,
        voteSummary: sampleVotes,
        feedbackEntries: sampleFeedback,
        totalFeedback: 3,
      },
      { apiKey: "test-only-key", client }
    ),
    (error) =>
      error instanceof GeminiInsightsError &&
      error.code === "INVALID_AI_RESPONSE" &&
      error.statusCode === 502
  );
});

test("maps Gemini rate-limit errors to a safe client message", async () => {
  const client = {
    interactions: {
      async create() {
        throw Object.assign(new Error("provider details"), { status: 429 });
      },
    },
  };

  await assert.rejects(
    generateProductInsights(
      {
        product: sampleProduct,
        voteSummary: sampleVotes,
        feedbackEntries: sampleFeedback,
        totalFeedback: 3,
      },
      { apiKey: "test-only-key", client }
    ),
    (error) =>
      error.code === "GEMINI_RATE_LIMITED" &&
      error.statusCode === 429 &&
      !error.message.includes("provider details")
  );
});

test("maps Gemini network failures without exposing provider details", async () => {
  const client = {
    interactions: {
      async create() {
        throw Object.assign(new Error("internal endpoint detail"), {
          code: "ECONNRESET",
        });
      },
    },
  };

  await assert.rejects(
    generateProductInsights(
      {
        product: sampleProduct,
        voteSummary: sampleVotes,
        feedbackEntries: sampleFeedback,
        totalFeedback: 3,
      },
      { apiKey: "test-only-key", client }
    ),
    (error) =>
      error.code === "GEMINI_UNAVAILABLE" &&
      error.statusCode === 503 &&
      !error.message.includes("internal endpoint detail")
  );
});

test("rejects unauthenticated requests and consumer-role access", async () => {
  const unauthenticatedResponse = createResponse();
  await protect(
    { headers: {} },
    unauthenticatedResponse,
    (error) => assert.ifError(error)
  );
  assert.equal(unauthenticatedResponse.statusCode, 401);

  const roleResponse = createResponse();
  let consumerNextCalled = false;
  authorizeRoles("founder")(
    { user: { role: "consumer" } },
    roleResponse,
    () => {
      consumerNextCalled = true;
    }
  );
  assert.equal(roleResponse.statusCode, 403);
  assert.equal(consumerNextCalled, false);

  const insightsRoute = productRoutes.stack.find(
    (layer) => layer.route && layer.route.path === "/:id/insights"
  );
  assert.ok(insightsRoute);
  assert.equal(insightsRoute.route.stack[0].handle, protect);
  assert.equal(
    insightsRoute.route.stack[2].handle,
    getProductInsights
  );
  const routeRoleResponse = createResponse();
  insightsRoute.route.stack[1].handle(
    { user: { role: "consumer" } },
    routeRoleResponse,
    () => assert.fail("Consumer should not reach the insights controller.")
  );
  assert.equal(routeRoleResponse.statusCode, 403);
});

test("scopes product lookup to the authenticated founder", async () => {
  const founderId = new mongoose.Types.ObjectId().toString();
  const productId = new mongoose.Types.ObjectId().toString();
  const originalFindOne = Product.findOne;
  const originalAggregate = Vote.aggregate;
  const originalCountDocuments = Feedback.countDocuments;
  const originalFeedbackFind = Feedback.find;
  let productFilter;
  let selectedProductFields;
  let selectedFeedbackFields;

  Product.findOne = (filter) => {
    productFilter = filter;
    return {
      select(fields) {
        selectedProductFields = fields;
        return this;
      },
      async lean() {
        return { _id: productId, ...sampleProduct };
      },
    };
  };
  Vote.aggregate = async () => [];
  Feedback.countDocuments = async () => 0;
  Feedback.find = () => ({
    select(fields) {
      selectedFeedbackFields = fields;
      return this;
    },
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    async lean() {
      return [];
    },
  });

  try {
    const response = createResponse();
    await getProductInsights(
      {
        params: { id: productId },
        user: { id: founderId },
      },
      response,
      (error) => {
        throw error;
      }
    );

    assert.deepEqual(productFilter, { _id: productId, founder: founderId });
    assert.equal(
      selectedProductFields,
      "_id title description category expectedPrice"
    );
    assert.equal(selectedFeedbackFields, "feedback -_id");
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.insights.status, "insufficient_feedback");
    assert.equal(response.body.insights.actualMetrics.totalFeedback, 0);
  } finally {
    Product.findOne = originalFindOne;
    Vote.aggregate = originalAggregate;
    Feedback.countDocuments = originalCountDocuments;
    Feedback.find = originalFeedbackFind;
  }
});

test("does not return insights when the authenticated founder does not own the product", async () => {
  const productId = new mongoose.Types.ObjectId().toString();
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
    const response = createResponse();
    await getProductInsights(
      {
        params: { id: productId },
        user: { id: new mongoose.Types.ObjectId().toString() },
      },
      response,
      (error) => {
        throw error;
      }
    );

    assert.equal(productFilter._id, productId);
    assert.equal(response.statusCode, 404);
    assert.equal(response.body.message, "Product not found.");
  } finally {
    Product.findOne = originalFindOne;
  }
});

test("returns a safe configuration error from the owner-protected endpoint", async () => {
  const founderId = new mongoose.Types.ObjectId().toString();
  const productId = new mongoose.Types.ObjectId().toString();
  const originalFindOne = Product.findOne;
  const originalAggregate = Vote.aggregate;
  const originalCountDocuments = Feedback.countDocuments;
  const originalFeedbackFind = Feedback.find;
  const originalApiKey = process.env.GEMINI_API_KEY;

  Product.findOne = () => ({
    select() {
      return this;
    },
    async lean() {
      return { _id: productId, ...sampleProduct };
    },
  });
  Vote.aggregate = async () => [];
  Feedback.countDocuments = async () => sampleFeedback.length;
  Feedback.find = () => ({
    select() {
      return this;
    },
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    async lean() {
      return sampleFeedback;
    },
  });
  process.env.GEMINI_API_KEY = "";

  try {
    const response = createResponse();
    await getProductInsights(
      {
        params: { id: productId },
        user: { id: founderId },
      },
      response,
      (error) => {
        throw error;
      }
    );

    assert.equal(response.statusCode, 503);
    assert.equal(response.body.code, "GEMINI_NOT_CONFIGURED");
    assert.match(response.body.message, /GEMINI_API_KEY/);
  } finally {
    Product.findOne = originalFindOne;
    Vote.aggregate = originalAggregate;
    Feedback.countDocuments = originalCountDocuments;
    Feedback.find = originalFeedbackFind;
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
  }
});
