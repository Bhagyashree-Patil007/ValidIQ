const mongoose = require("mongoose");
const Product = require("../models/Product");
const Vote = require("../models/Vote");

const VOTE_OPTIONS = ["interested", "not_interested"];
const VOTE_FIELDS = "_id vote createdAt updatedAt";

const isValidObjectId = (id) =>
  typeof id === "string" &&
  mongoose.Types.ObjectId.isValid(id) &&
  new mongoose.Types.ObjectId(id).toString() === id;

const findAccessibleProduct = async (productId, res) => {
  if (!isValidObjectId(productId)) {
    res.status(400).json({ message: "Invalid product identifier." });
    return false;
  }

  const product = await Product.exists({ _id: productId });
  if (!product) {
    res.status(404).json({ message: "Product not found." });
    return false;
  }

  return true;
};

const getMyProductVote = async (req, res, next) => {
  try {
    const productExists = await findAccessibleProduct(req.params.id, res);
    if (!productExists) {
      return;
    }

    const vote = await Vote.findOne({
      product: req.params.id,
      consumer: req.user.id,
    })
      .select(VOTE_FIELDS)
      .lean();

    return res.status(200).json({ vote: vote || null });
  } catch (error) {
    next(error);
  }
};

const saveMyProductVote = async (req, res, next) => {
  try {
    const productExists = await findAccessibleProduct(req.params.id, res);
    if (!productExists) {
      return;
    }

    const voteValue = req.body && req.body.vote;
    if (typeof voteValue !== "string" || !VOTE_OPTIONS.includes(voteValue)) {
      return res.status(400).json({
        message: "Choose either interested or not interested.",
      });
    }

    const filter = {
      product: req.params.id,
      consumer: req.user.id,
    };
    const update = { $set: { vote: voteValue } };
    const options = {
      returnDocument: "after",
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    };

    let vote;
    try {
      vote = await Vote.findOneAndUpdate(filter, update, options)
        .select(VOTE_FIELDS)
        .lean();
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }

      vote = await Vote.findOneAndUpdate(filter, update, {
        ...options,
        upsert: false,
      })
        .select(VOTE_FIELDS)
        .lean();
    }

    if (!vote) {
      return res.status(409).json({
        message: "Unable to save your vote. Please try again.",
      });
    }

    return res.status(200).json({ vote });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyProductVote,
  saveMyProductVote,
};
