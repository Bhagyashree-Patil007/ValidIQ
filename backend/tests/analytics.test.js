const assert = require("node:assert/strict");
const test = require("node:test");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const Vote = require("../models/Vote");
const Feedback = require("../models/Feedback");
const { protect } = require("../middleware/authMiddleware");
const analyticsRoutes = require("../routes/analyticsRoutes");
const { getFounderAnalytics } = require("../controllers/analyticsController");

test("Vote schema preserves its unique index and adds a product/createdAt index", () => {
  const indexes = Vote.schema.indexes();
  assert.ok(
    indexes.some(
      ([keys, options]) =>
        keys.consumer === 1 &&
        keys.product === 1 &&
        options.unique === true
    )
  );
  assert.ok(
    indexes.some(
      ([keys]) => keys.product === 1 && keys.createdAt === 1
    )
  );
});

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

const makeProduct = (id, category, title = `Product ${id}`) => ({
  _id: new mongoose.Types.ObjectId(id),
  title,
  category,
});

const withModelStubs = async (
  { products = [], ownedProduct = null, voteFacet = [], feedbackFacet = [] },
  callback
) => {
  const originalFind = Product.find;
  const originalFindOne = Product.findOne;
  const originalVoteAggregate = Vote.aggregate;
  const originalFeedbackAggregate = Feedback.aggregate;
  const calls = { productFind: [], productFindOne: [], aggregates: [] };

  Product.find = (filter) => {
    calls.productFind.push(filter);
    return {
      select() {
        return this;
      },
      sort() {
        return this;
      },
      async lean() {
        return products;
      },
    };
  };
  Product.findOne = (filter) => {
    calls.productFindOne.push(filter);
    return {
      select() {
        return this;
      },
      async lean() {
        return ownedProduct;
      },
    };
  };
  Vote.aggregate = async (pipeline) => {
    calls.aggregates.push({ kind: "votes", pipeline });
    return voteFacet;
  };
  Feedback.aggregate = async (pipeline) => {
    calls.aggregates.push({ kind: "feedback", pipeline });
    return feedbackFacet;
  };

  try {
    await callback(calls);
  } finally {
    Product.find = originalFind;
    Product.findOne = originalFindOne;
    Vote.aggregate = originalVoteAggregate;
    Feedback.aggregate = originalFeedbackAggregate;
  }
};

const invokeController = async (query = {}, userId = new mongoose.Types.ObjectId().toString()) => {
  const response = createResponse();
  let forwardedError;
  await getFounderAnalytics(
    { query, user: { id: userId } },
    response,
    (error) => {
      forwardedError = error;
    }
  );
  assert.ifError(forwardedError);
  return response;
};

test("analytics route requires authentication and Founder role", () => {
  const route = analyticsRoutes.stack.find(
    (layer) => layer.route && layer.route.path === "/"
  );
  assert.ok(route);
  assert.equal(route.route.stack.length, 3);
  assert.equal(route.route.stack[0].handle, protect);
  assert.equal(route.route.stack[2].handle, getFounderAnalytics);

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

test("rejects malformed product, category, dates, and granularity filters before querying", async () => {
  await withModelStubs({}, async (calls) => {
    const invalidQueries = [
      { productId: "not-an-object-id" },
      { founderId: new mongoose.Types.ObjectId().toString() },
      { category: "Unknown category" },
      { from: "2026-02-30" },
      { to: "2026-12-20T00:00:00Z" },
      { from: "2026-12-20", to: "2026-12-19" },
      { granularity: "quarter" },
    ];

    for (const query of invalidQueries) {
      const response = await invokeController(query);
      assert.equal(response.statusCode, 400, JSON.stringify(query));
      assert.equal(response.body.code, "INVALID_ANALYTICS_FILTER");
    }
    assert.equal(calls.productFind.length, 0);
    assert.equal(calls.productFindOne.length, 0);
  });
});

test("scopes product selection to the authenticated Founder and denies another owner's product", async () => {
  const founderId = new mongoose.Types.ObjectId().toString();
  const otherFounderProductId = new mongoose.Types.ObjectId().toString();

  await withModelStubs({ ownedProduct: null }, async (calls) => {
    const response = await invokeController({ productId: otherFounderProductId }, founderId);
    assert.equal(response.statusCode, 404);
    assert.equal(response.body.code, "PRODUCT_NOT_FOUND");
    assert.deepEqual(calls.productFindOne[0], {
      _id: otherFounderProductId,
      founder: founderId,
    });
    assert.equal(calls.aggregates.length, 0);
  });
});

test("allows a Founder to filter to their own product", async () => {
  const founderId = new mongoose.Types.ObjectId().toString();
  const productId = new mongoose.Types.ObjectId().toString();
  const ownedProduct = {
    _id: new mongoose.Types.ObjectId(productId),
    title: "Owner's product",
    category: "Electronics",
  };

  await withModelStubs({ ownedProduct }, async (calls) => {
    const response = await invokeController({ productId }, founderId);
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.totals.totalProducts, 1);
    assert.deepEqual(calls.productFindOne[0], {
      _id: productId,
      founder: founderId,
    });
  });
});

test("returns empty analytics for a Founder with no matching products", async () => {
  await withModelStubs({}, async (calls) => {
    const response = await invokeController();
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body.totals, {
      totalProducts: 0,
      totalVotes: 0,
      interestedVotes: 0,
      notInterestedVotes: 0,
      totalFeedback: 0,
      interestRate: 0,
    });
    assert.deepEqual(response.body.productPerformance, []);
    assert.deepEqual(response.body.categoryAnalytics, []);
    assert.deepEqual(response.body.voteTrends, []);
    assert.deepEqual(response.body.feedbackTrends, []);
    assert.equal(calls.aggregates.length, 0);
  });
});

test("keeps all-time totals while limiting default trends to the latest 12 months", async () => {
  const product = makeProduct("000000000000000000000005", "Electronics");
  const voteFacet = [
    {
      byProduct: [
        { _id: { product: product._id, vote: "interested" }, count: 4 },
      ],
      trend: [{ _id: new Date("2026-01-01T00:00:00.000Z"), count: 2 }],
    },
  ];
  const feedbackFacet = [
    {
      byProduct: [{ _id: product._id, count: 3 }],
      trend: [{ _id: new Date("2026-01-01T00:00:00.000Z"), count: 1 }],
    },
  ];

  await withModelStubs(
    { products: [product], voteFacet, feedbackFacet },
    async (calls) => {
      const response = await invokeController();
      assert.equal(response.statusCode, 200);
      assert.equal(response.body.totals.totalVotes, 4);
      assert.equal(response.body.totals.totalFeedback, 3);
      assert.deepEqual(response.body.activityPeriod, {
        from: null,
        to: null,
        scope: "all_time",
        timezone: "UTC",
      });

      const today = new Date();
      const expectedTo = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
      );
      assert.equal(response.body.trendPeriod.to, expectedTo.toISOString().slice(0, 10));
      assert.equal(response.body.trendPeriod.granularity, "day");

      for (const { pipeline } of calls.aggregates) {
        assert.deepEqual(pipeline[0].$match, { product: { $in: [product._id] } });
        const trendMatch = pipeline[1].$facet.trend[0].$match.createdAt;
        assert.deepEqual(trendMatch, {
          $gte: new Date(`${response.body.trendPeriod.from}T00:00:00.000Z`),
          $lt: new Date(
            new Date(`${response.body.trendPeriod.to}T00:00:00.000Z`).getTime() +
              24 * 60 * 60 * 1000
          ),
        });
      }
    }
  );
});

test("calculates current vote totals and aggregates product/category performance once", async () => {
  const founderId = new mongoose.Types.ObjectId().toString();
  const firstProduct = makeProduct("000000000000000000000001", "Electronics", "Camera");
  const secondProduct = makeProduct("000000000000000000000002", "Electronics", "Tripod");
  const thirdProduct = makeProduct("000000000000000000000003", "Food and Beverages", "Tea");
  const voteFacet = [
    {
      byProduct: [
        { _id: { product: firstProduct._id, vote: "interested" }, count: 2 },
        { _id: { product: firstProduct._id, vote: "not_interested" }, count: 1 },
        { _id: { product: secondProduct._id, vote: "interested" }, count: 1 },
      ],
      trend: [],
    },
  ];
  const feedbackFacet = [
    {
      byProduct: [
        { _id: firstProduct._id, count: 3 },
        { _id: secondProduct._id, count: 2 },
      ],
      trend: [],
    },
  ];

  await withModelStubs(
    {
      products: [firstProduct, secondProduct, thirdProduct],
      voteFacet,
      feedbackFacet,
    },
    async (calls) => {
      const response = await invokeController({}, founderId);
      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.body.totals, {
        totalProducts: 3,
        totalVotes: 4,
        interestedVotes: 3,
        notInterestedVotes: 1,
        totalFeedback: 5,
        interestRate: 75,
      });

      const electronics = response.body.categoryAnalytics.find(
        (item) => item.category === "Electronics"
      );
      assert.deepEqual(electronics, {
        category: "Electronics",
        totalProducts: 2,
        totalVotes: 4,
        interestedVotes: 3,
        notInterestedVotes: 1,
        totalFeedback: 5,
        interestRate: 75,
      });
      assert.equal(response.body.categoryAnalytics.length, 2);
      assert.equal(
        response.body.productPerformance.find(
          (item) => item.productId === thirdProduct._id.toString()
        ).interestRate,
        0
      );
      assert.deepEqual(calls.productFind[0], { founder: founderId });
      assert.equal(calls.aggregates.length, 2);
    }
  );
});

test("applies UTC date boundaries and returns vote-record and feedback trends", async () => {
  const product = makeProduct("000000000000000000000004", "Electronics");
  const dayBucket = new Date("2026-12-20T00:00:00.000Z");
  const voteFacet = [
    {
      byProduct: [
        { _id: { product: product._id, vote: "interested" }, count: 1 },
      ],
      trend: [{ _id: dayBucket, count: 1 }],
    },
  ];
  const feedbackFacet = [
    {
      byProduct: [{ _id: product._id, count: 1 }],
      trend: [{ _id: dayBucket, count: 1 }],
    },
  ];

  await withModelStubs(
    { products: [product], voteFacet, feedbackFacet },
    async (calls) => {
      const response = await invokeController({
        from: "2026-12-20",
        to: "2026-12-20",
        granularity: "day",
      });

      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.body.activityPeriod, {
        from: "2026-12-20",
        to: "2026-12-20",
        scope: "date_range",
        timezone: "UTC",
      });
      assert.deepEqual(response.body.trendPeriod, {
        from: "2026-12-20",
        to: "2026-12-20",
        granularity: "day",
        timezone: "UTC",
      });
      assert.deepEqual(response.body.voteTrends, [
        { bucket: "2026-12-20T00:00:00.000Z", count: 1 },
      ]);
      assert.deepEqual(response.body.feedbackTrends, [
        { bucket: "2026-12-20T00:00:00.000Z", count: 1 },
      ]);
      assert.match(response.body.timestampDefinitions.voteTrends, /original Vote\.createdAt/);

      for (const { pipeline } of calls.aggregates) {
        assert.deepEqual(pipeline[0].$match.createdAt, {
          $gte: new Date("2026-12-20T00:00:00.000Z"),
          $lt: new Date("2026-12-21T00:00:00.000Z"),
        });
        const trunc = pipeline[1].$facet.trend[0].$group._id.$dateTrunc;
        assert.equal(trunc.timezone, "UTC");
        assert.equal(trunc.unit, "day");
      }
    }
  );
});

test("rejects date ranges longer than 12 calendar months and accepts the maximum", async () => {
  await withModelStubs({}, async (calls) => {
    const tooLongResponse = await invokeController({
      from: "2025-12-19",
      to: "2026-12-20",
    });
    assert.equal(tooLongResponse.statusCode, 400);
    assert.equal(tooLongResponse.body.code, "INVALID_ANALYTICS_FILTER");
    assert.match(tooLongResponse.body.message, /cannot exceed 12 months/i);

    const maxRangeResponse = await invokeController({
      from: "2025-12-20",
      to: "2026-12-20",
    });
    assert.equal(maxRangeResponse.statusCode, 200);
    assert.deepEqual(maxRangeResponse.body.activityPeriod, {
      from: "2025-12-20",
      to: "2026-12-20",
      scope: "date_range",
      timezone: "UTC",
    });

    const leapDayTooLongResponse = await invokeController({
      from: "2023-02-28",
      to: "2024-02-29",
    });
    assert.equal(leapDayTooLongResponse.statusCode, 400);

    const leapDayMaxRangeResponse = await invokeController({
      from: "2023-03-01",
      to: "2024-02-29",
    });
    assert.equal(leapDayMaxRangeResponse.statusCode, 200);

    const toOnlyResponse = await invokeController({ to: "2026-12-20" });
    assert.equal(toOnlyResponse.statusCode, 200);
    assert.deepEqual(toOnlyResponse.body.activityPeriod, {
      from: "2025-12-20",
      to: "2026-12-20",
      scope: "date_range",
      timezone: "UTC",
    });
    assert.equal(calls.productFind.length, 3);
  });
});

test("uses UTC week and month buckets, with weeks beginning on Monday", async () => {
  const product = makeProduct("000000000000000000000006", "Electronics");
  const cases = [
    {
      granularity: "week",
      bucket: new Date("2026-12-14T00:00:00.000Z"),
      startOfWeek: "monday",
    },
    {
      granularity: "month",
      bucket: new Date("2026-12-01T00:00:00.000Z"),
      startOfWeek: undefined,
    },
  ];

  for (const item of cases) {
    const voteFacet = [
      {
        byProduct: [],
        trend: [{ _id: item.bucket, count: 2 }],
      },
    ];
    await withModelStubs(
      { products: [product], voteFacet, feedbackFacet: voteFacet },
      async (calls) => {
        const response = await invokeController({
          from: "2026-12-01",
          to: "2026-12-31",
          granularity: item.granularity,
        });
        assert.equal(response.statusCode, 200);
        assert.deepEqual(response.body.voteTrends, [
          { bucket: item.bucket.toISOString(), count: 2 },
        ]);

        const votePipeline = calls.aggregates.find(
          (aggregate) => aggregate.kind === "votes"
        ).pipeline;
        const dateTrunc =
          votePipeline[1].$facet.trend[0].$group._id.$dateTrunc;
        assert.equal(dateTrunc.unit, item.granularity);
        assert.equal(dateTrunc.timezone, "UTC");
        if (item.startOfWeek) {
          assert.equal(dateTrunc.startOfWeek, "monday");
          assert.equal(response.body.voteTrends[0].bucket, "2026-12-14T00:00:00.000Z");
        } else {
          assert.equal(dateTrunc.startOfWeek, undefined);
          assert.equal(response.body.voteTrends[0].bucket, "2026-12-01T00:00:00.000Z");
        }
      }
    );
  }
});

test("includes zero-activity products and never returns consumer information", async () => {
  const product = makeProduct("000000000000000000000007", "Electronics");
  await withModelStubs(
    {
      products: [product],
      voteFacet: [{ byProduct: [], trend: [] }],
      feedbackFacet: [{ byProduct: [], trend: [] }],
    },
    async () => {
      const response = await invokeController();
      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.body.totals, {
        totalProducts: 1,
        totalVotes: 0,
        interestedVotes: 0,
        notInterestedVotes: 0,
        totalFeedback: 0,
        interestRate: 0,
      });
      assert.equal(response.body.productPerformance[0].interestRate, 0);
      assert.equal(response.body.categoryAnalytics[0].interestRate, 0);
      assert.doesNotMatch(JSON.stringify(response.body), /consumer|email|personal/i);
    }
  );
});
