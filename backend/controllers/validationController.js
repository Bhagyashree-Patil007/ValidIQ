const mongoose = require("mongoose");
const Product = require("../models/Product");
const Vote = require("../models/Vote");
const Feedback = require("../models/Feedback");

const VALIDATION_PRODUCT_FIELDS =
  "_id title category expectedPrice image createdAt updatedAt";

const isValidObjectId = (id) =>
  typeof id === "string" &&
  mongoose.Types.ObjectId.isValid(id) &&
  new mongoose.Types.ObjectId(id).toString() === id;

const getProductValidation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid product identifier.",
      });
    }

    const product = await Product.findOne({
      _id: id,
      founder: req.user.id,
    })
      .select(VALIDATION_PRODUCT_FIELDS)
      .lean();

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    const productId = new mongoose.Types.ObjectId(id);
    const [voteCounts, totalFeedback, feedback] = await Promise.all([
      Vote.aggregate([
        { $match: { product: productId } },
        { $group: { _id: "$vote", total: { $sum: 1 } } },
      ]),
      Feedback.countDocuments({ product: id }),
      Feedback.find({ product: id })
        .select("_id feedback createdAt updatedAt")
        .sort({ createdAt: -1 })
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

    return res.status(200).json({
      product,
      summary: {
        ...voteSummary,
        totalVotes:
          voteSummary.interestedVotes + voteSummary.notInterestedVotes,
        totalFeedback,
      },
      feedback,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProductValidation };
