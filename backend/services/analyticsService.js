const mongoose = require("mongoose");
const Product = require("../models/Product");
const Vote = require("../models/Vote");
const Feedback = require("../models/Feedback");

const UTC_DAY_MS = 24 * 60 * 60 * 1000;
const MAX_ACTIVITY_RANGE_MONTHS = 12;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const UTC_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const GRANULARITIES = new Set(["day", "week", "month"]);
const ALLOWED_QUERY_KEYS = new Set([
  "productId",
  "category",
  "from",
  "to",
  "granularity",
]);
const PRODUCT_ANALYTICS_FIELDS = "_id title category";

class AnalyticsRequestError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.name = "AnalyticsRequestError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

const invalidFilter = (message) =>
  new AnalyticsRequestError(400, "INVALID_ANALYTICS_FILTER", message);

const parseUtcDate = (value, field) => {
  if (value === undefined) {
    return null;
  }

  if (typeof value !== "string" || !UTC_DATE_PATTERN.test(value)) {
    throw invalidFilter(`${field} must be a valid UTC date in YYYY-MM-DD format.`);
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw invalidFilter(`${field} must be a valid UTC date in YYYY-MM-DD format.`);
  }

  return date;
};

const parseAnalyticsFilters = (query = {}) => {
  if (Object.keys(query).some((key) => !ALLOWED_QUERY_KEYS.has(key))) {
    throw invalidFilter("Unsupported analytics query parameter.");
  }

  const filters = {
    productId: null,
    category: null,
    from: null,
    to: null,
    granularity: "day",
  };

  if (query.productId !== undefined) {
    if (
      typeof query.productId !== "string" ||
      !OBJECT_ID_PATTERN.test(query.productId) ||
      !mongoose.Types.ObjectId.isValid(query.productId)
    ) {
      throw invalidFilter("productId must be a valid product identifier.");
    }
    filters.productId = query.productId;
  }

  if (query.category !== undefined) {
    if (
      typeof query.category !== "string" ||
      !Product.PRODUCT_CATEGORIES.includes(query.category)
    ) {
      throw invalidFilter("category must be a valid product category.");
    }
    filters.category = query.category;
  }

  filters.from = parseUtcDate(query.from, "from");
  filters.to = parseUtcDate(query.to, "to");
  if (
    filters.from &&
    filters.to &&
    filters.from.getTime() > filters.to.getTime()
  ) {
    throw invalidFilter("from must be on or before to.");
  }

  if (query.granularity !== undefined) {
    if (
      typeof query.granularity !== "string" ||
      !GRANULARITIES.has(query.granularity)
    ) {
      throw invalidFilter("granularity must be day, week, or month.");
    }
    filters.granularity = query.granularity;
  }

  return filters;
};

const getCreatedAtMatch = ({ from, to }) => {
  if (!from && !to) {
    return {};
  }

  const createdAt = {};
  if (from) {
    createdAt.$gte = from;
  }
  if (to) {
    createdAt.$lt = new Date(to.getTime() + UTC_DAY_MS);
  }

  return { createdAt };
};

const addUtcMonths = (date, months) => {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);

  const nextMonth = new Date(result);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  nextMonth.setUTCDate(0);
  result.setUTCDate(Math.min(day, nextMonth.getUTCDate()));

  return result;
};

const getUtcToday = (now = new Date()) =>
  new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

const getEarliestRangeStart = (to) => {
  const from = addUtcMonths(to, -MAX_ACTIVITY_RANGE_MONTHS);
  if (addUtcMonths(from, MAX_ACTIVITY_RANGE_MONTHS).getTime() < to.getTime()) {
    return new Date(from.getTime() + UTC_DAY_MS);
  }
  return from;
};

const resolveDatePeriods = (filters, now = new Date()) => {
  const today = getUtcToday(now);
  const hasDateFilters = Boolean(filters.from || filters.to);

  if (!hasDateFilters) {
    return {
      activityRange: null,
      trendRange: {
        from: getEarliestRangeStart(today),
        to: today,
      },
    };
  }

  const to = filters.to || today;
  const from = filters.from || getEarliestRangeStart(to);
  if (from.getTime() > to.getTime()) {
    throw invalidFilter("from must be on or before to.");
  }

  const latestAllowedTo = addUtcMonths(
    from,
    MAX_ACTIVITY_RANGE_MONTHS
  );
  if (to.getTime() > latestAllowedTo.getTime()) {
    throw invalidFilter("Date range cannot exceed 12 months.");
  }

  return {
    activityRange: { from, to },
    trendRange: { from, to },
  };
};

const makeTrendFacet = (granularity) => {
  const dateTrunc = {
    date: "$createdAt",
    unit: granularity,
    timezone: "UTC",
  };
  if (granularity === "week") {
    dateTrunc.startOfWeek = "monday";
  }

  return [
    {
      $group: {
        _id: { $dateTrunc: dateTrunc },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ];
};

const createEmptyFacet = () => ({ byProduct: [], trend: [] });

const createActivityPipeline = (
  productIds,
  activityDateMatch,
  trendDateMatch,
  granularity,
  kind
) => {
  const productGroup =
    kind === "votes"
      ? {
          $group: {
            _id: { product: "$product", vote: "$vote" },
            count: { $sum: 1 },
          },
        }
      : {
          $group: {
            _id: "$product",
            count: { $sum: 1 },
          },
        };

  return [
    {
      $match: {
        product: { $in: productIds },
        ...activityDateMatch,
      },
    },
    {
      $facet: {
        byProduct: [productGroup],
        trend: [
          ...(Object.keys(trendDateMatch).length
            ? [{ $match: trendDateMatch }]
            : []),
          ...makeTrendFacet(granularity),
        ],
      },
    },
  ];
};

const formatUtcDate = (date) => date.toISOString().slice(0, 10);

const emptyAnalytics = (filters, periods) => ({
  filters: {
    productId: filters.productId,
    category: filters.category,
    from: filters.from ? formatUtcDate(filters.from) : null,
    to: filters.to ? formatUtcDate(filters.to) : null,
    granularity: filters.granularity,
    timezone: "UTC",
  },
  activityPeriod: periods.activityRange
    ? {
        from: formatUtcDate(periods.activityRange.from),
        to: formatUtcDate(periods.activityRange.to),
        scope: "date_range",
        timezone: "UTC",
      }
    : {
        from: null,
        to: null,
        scope: "all_time",
        timezone: "UTC",
      },
  trendPeriod: {
    from: formatUtcDate(periods.trendRange.from),
    to: formatUtcDate(periods.trendRange.to),
    granularity: filters.granularity,
    timezone: "UTC",
  },
  timestampDefinitions: {
    products: "Owned products matching productId/category; product dates are not filtered.",
    votes: "Current vote records filtered by Vote.createdAt; without date filters, totals include all time.",
    voteTrends: "Vote records grouped by their original Vote.createdAt; updates do not create new records.",
    feedback: "Feedback records filtered by Feedback.createdAt; without date filters, totals include all time.",
    dateFilters: "Date-only bounds are inclusive UTC days. With one bound, the other is set to keep the activity range within 12 calendar months.",
  },
  totals: {
    totalProducts: 0,
    totalVotes: 0,
    interestedVotes: 0,
    notInterestedVotes: 0,
    totalFeedback: 0,
    interestRate: 0,
  },
  productPerformance: [],
  categoryAnalytics: [],
  voteTrends: [],
  feedbackTrends: [],
});

const toTrend = (rows) =>
  rows.map((row) => ({
    bucket: new Date(row._id).toISOString(),
    count: row.count,
  }));

const getFounderAnalyticsData = async (founderId, query = {}) => {
  const filters = parseAnalyticsFilters(query);
  const periods = resolveDatePeriods(filters);
  let products;

  if (filters.productId) {
    const product = await Product.findOne({
      _id: filters.productId,
      founder: founderId,
    })
      .select(PRODUCT_ANALYTICS_FIELDS)
      .lean();

    if (!product) {
      throw new AnalyticsRequestError(404, "PRODUCT_NOT_FOUND", "Product not found.");
    }
    if (filters.category && product.category !== filters.category) {
      throw invalidFilter("The selected product does not match the requested category.");
    }
    products = [product];
  } else {
    products = await Product.find({
      founder: founderId,
      ...(filters.category ? { category: filters.category } : {}),
    })
      .select(PRODUCT_ANALYTICS_FIELDS)
      .sort({ createdAt: 1, _id: 1 })
      .lean();
  }

  const response = emptyAnalytics(filters, periods);
  response.totals.totalProducts = products.length;

  if (products.length === 0) {
    return response;
  }

  const productIds = products.map((product) => product._id);
  const activityDateMatch = periods.activityRange
    ? getCreatedAtMatch(periods.activityRange)
    : {};
  const trendDateMatch = periods.activityRange
    ? {}
    : getCreatedAtMatch(periods.trendRange);
  const [voteFacets, feedbackFacets] = await Promise.all([
    Vote.aggregate(
      createActivityPipeline(
        productIds,
        activityDateMatch,
        trendDateMatch,
        filters.granularity,
        "votes"
      )
    ),
    Feedback.aggregate(
      createActivityPipeline(
        productIds,
        activityDateMatch,
        trendDateMatch,
        filters.granularity,
        "feedback"
      )
    ),
  ]);
  const votes = voteFacets[0] || createEmptyFacet();
  const feedback = feedbackFacets[0] || createEmptyFacet();

  const productStats = new Map();
  const categoryStats = new Map();
  for (const product of products) {
    const productId = product._id.toString();
    const productStat = {
      productId,
      title: product.title,
      category: product.category,
      totalVotes: 0,
      interestedVotes: 0,
      notInterestedVotes: 0,
      totalFeedback: 0,
      interestRate: 0,
    };
    productStats.set(productId, productStat);

    if (!categoryStats.has(product.category)) {
      categoryStats.set(product.category, {
        category: product.category,
        totalProducts: 0,
        totalVotes: 0,
        interestedVotes: 0,
        notInterestedVotes: 0,
        totalFeedback: 0,
        interestRate: 0,
      });
    }
    categoryStats.get(product.category).totalProducts += 1;
  }

  for (const row of votes.byProduct) {
    const productId = row._id.product.toString();
    const productStat = productStats.get(productId);
    if (!productStat) {
      continue;
    }

    if (row._id.vote === "interested") {
      productStat.interestedVotes = row.count;
    } else if (row._id.vote === "not_interested") {
      productStat.notInterestedVotes = row.count;
    }
  }

  for (const row of feedback.byProduct) {
    const productId = row._id.toString();
    const productStat = productStats.get(productId);
    if (productStat) {
      productStat.totalFeedback = row.count;
    }
  }

  for (const productStat of productStats.values()) {
    productStat.totalVotes =
      productStat.interestedVotes + productStat.notInterestedVotes;
    productStat.interestRate = productStat.totalVotes
      ? Number(
          ((productStat.interestedVotes / productStat.totalVotes) * 100).toFixed(2)
        )
      : 0;

    const categoryStat = categoryStats.get(productStat.category);
    categoryStat.totalVotes += productStat.totalVotes;
    categoryStat.interestedVotes += productStat.interestedVotes;
    categoryStat.notInterestedVotes += productStat.notInterestedVotes;
    categoryStat.totalFeedback += productStat.totalFeedback;
  }

  const productPerformance = [...productStats.values()];
  const interestedVotes = productPerformance.reduce(
    (total, product) => total + product.interestedVotes,
    0
  );
  const notInterestedVotes = productPerformance.reduce(
    (total, product) => total + product.notInterestedVotes,
    0
  );
  const totalVotes = interestedVotes + notInterestedVotes;
  const totalFeedback = productPerformance.reduce(
    (total, product) => total + product.totalFeedback,
    0
  );

  const categoryAnalytics = [...categoryStats.values()];
  for (const categoryStat of categoryAnalytics) {
    categoryStat.interestRate = categoryStat.totalVotes
      ? Number(
          ((categoryStat.interestedVotes / categoryStat.totalVotes) * 100).toFixed(2)
        )
      : 0;
  }

  response.totals = {
    totalProducts: products.length,
    totalVotes,
    interestedVotes,
    notInterestedVotes,
    totalFeedback,
    interestRate: totalVotes
      ? Number(((interestedVotes / totalVotes) * 100).toFixed(2))
      : 0,
  };
  response.productPerformance = productPerformance;
  response.categoryAnalytics = categoryAnalytics;
  response.voteTrends = toTrend(votes.trend);
  response.feedbackTrends = toTrend(feedback.trend);

  return response;
};

module.exports = {
  AnalyticsRequestError,
  getFounderAnalyticsData,
  parseAnalyticsFilters,
};
