const mongoose = require("mongoose");
const Product = require("../models/Product");
const Vote = require("../models/Vote");
const Feedback = require("../models/Feedback");
const {
  GeminiInsightsError,
  MAX_FEEDBACK_COUNT,
  generateProductInsights,
} = require("../services/geminiInsightsService");

const isValidObjectId = (id) =>
  typeof id === "string" &&
  mongoose.Types.ObjectId.isValid(id) &&
  new mongoose.Types.ObjectId(id).toString() === id;

const getProductInsights = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid product identifier." });
    }

    const product = await Product.findOne({
      _id: id,
      founder: req.user.id,
    })
      .select("_id title description category expectedPrice")
      .lean();

    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    const productId = new mongoose.Types.ObjectId(id);
    const [voteCounts, totalFeedback, feedbackEntries] = await Promise.all([
      Vote.aggregate([
        { $match: { product: productId } },
        { $group: { _id: "$vote", total: { $sum: 1 } } },
      ]),
      Feedback.countDocuments({ product: id }),
      Feedback.find({ product: id })
        .select("feedback -_id")
        .sort({ createdAt: -1 })
        .limit(MAX_FEEDBACK_COUNT)
        .lean(),
    ]);

    const voteSummary = {
      interestedVotes: 0,
      notInterestedVotes: 0,
    };
    for (const result of voteCounts) {
      if (result._id === "interested") {
        voteSummary.interestedVotes = result.total;
      } else if (result._id === "not_interested") {
        voteSummary.notInterestedVotes = result.total;
      }
    }

    const insights = await generateProductInsights({
      product,
      voteSummary,
      feedbackEntries,
      totalFeedback,
    });

    if (insights.status === "ready") {
      insights.feedbackSampled = totalFeedback > feedbackEntries.length;
    }

    return res.status(200).json({ insights });
  } catch (error) {
    if (error instanceof GeminiInsightsError) {
      return res.status(error.statusCode).json({
        code: error.code,
        message: error.message,
      });
    }
    return next(error);
  }
};

module.exports = { getProductInsights };
