const mongoose = require("mongoose");
const Product = require("../models/Product");
const Feedback = require("../models/Feedback");
const analyticsService = require("./analyticsService");
const geminiInsightsService = require("./geminiInsightsService");

const PRODUCT_REPORT_FIELDS = "_id title description category expectedPrice";

class ProductReportError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.name = "ProductReportError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

const isValidObjectId = (id) =>
  typeof id === "string" &&
  mongoose.Types.ObjectId.isValid(id) &&
  new mongoose.Types.ObjectId(id).toString() === id;

const makeUnavailableInsights = () => ({
  status: "unavailable",
  message: "AI insights were unavailable when this report was generated.",
});

const getProductReportData = async (founderId, rawProductId) => {
  if (!isValidObjectId(rawProductId)) {
    throw new ProductReportError(
      400,
      "INVALID_PRODUCT_ID",
      "Invalid product identifier."
    );
  }

  const product = await Product.findOne({
    _id: rawProductId,
    founder: founderId,
  })
    .select(PRODUCT_REPORT_FIELDS)
    .lean();

  if (!product) {
    throw new ProductReportError(404, "PRODUCT_NOT_FOUND", "Product not found.");
  }

  let analytics;
  try {
    analytics = await analyticsService.getFounderAnalyticsData(founderId, {
      productId: rawProductId,
      granularity: "month",
    });
  } catch (error) {
    if (
      error instanceof analyticsService.AnalyticsRequestError &&
      error.statusCode === 404
    ) {
      throw new ProductReportError(404, "PRODUCT_NOT_FOUND", "Product not found.");
    }
    throw error;
  }

  const feedbackEntries = await Feedback.find({ product: product._id })
    .select("feedback -_id")
    .sort({ createdAt: -1 })
    .limit(geminiInsightsService.MAX_FEEDBACK_COUNT)
    .lean();

  let insights;
  try {
    insights = await geminiInsightsService.generateProductInsights({
      product,
      voteSummary: {
        interestedVotes: analytics.totals.interestedVotes,
        notInterestedVotes: analytics.totals.notInterestedVotes,
      },
      feedbackEntries,
      totalFeedback: analytics.totals.totalFeedback,
    });
  } catch (error) {
    if (!(error instanceof geminiInsightsService.GeminiInsightsError)) {
      throw error;
    }
    insights = makeUnavailableInsights();
  }

  return {
    generatedAt: new Date(),
    product: {
      title: product.title,
      description: product.description,
      category: product.category,
      expectedPrice: product.expectedPrice,
    },
    summary: {
      totalVotes: analytics.totals.totalVotes,
      interestedVotes: analytics.totals.interestedVotes,
      notInterestedVotes: analytics.totals.notInterestedVotes,
      interestRate: analytics.totals.interestRate,
      totalFeedback: analytics.totals.totalFeedback,
    },
    insights: {
      status: insights.status,
      message: insights.message,
      feedbackAnalyzed: insights.feedbackAnalyzed,
      feedbackSampled: insights.feedbackSampled,
      sentimentDistribution: insights.sentimentDistribution,
      feedbackSummary: insights.feedbackSummary,
      commonThemes: insights.commonThemes,
      strengths: insights.strengths,
      weaknesses: insights.weaknesses,
      improvementSuggestions: insights.improvementSuggestions,
      overallValidation: insights.overallValidation,
      evidenceNote: insights.evidenceNote,
    },
    trendPeriod: analytics.trendPeriod,
    voteTrends: analytics.voteTrends,
    feedbackTrends: analytics.feedbackTrends,
  };
};

module.exports = {
  ProductReportError,
  getProductReportData,
};
