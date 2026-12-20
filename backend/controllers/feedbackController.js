const mongoose = require("mongoose");
const Product = require("../models/Product");
const Feedback = require("../models/Feedback");

const FEEDBACK_FIELDS = "_id feedback createdAt updatedAt";

const isValidObjectId = (id) =>
  typeof id === "string" &&
  mongoose.Types.ObjectId.isValid(id) &&
  new mongoose.Types.ObjectId(id).toString() === id;

const validateFeedback = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return { error: "Feedback is required." };
  }

  const feedback = value.trim();
  if (feedback.length < 10) {
    return { error: "Feedback must be at least 10 characters long." };
  }
  if (feedback.length > 1000) {
    return { error: "Feedback cannot exceed 1000 characters." };
  }

  return { feedback };
};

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

const toPublicFeedback = (feedback) => ({
  _id: feedback._id.toString(),
  feedback: feedback.feedback,
  createdAt: feedback.createdAt,
  updatedAt: feedback.updatedAt,
});

const getMyProductFeedback = async (req, res, next) => {
  try {
    const productExists = await findAccessibleProduct(req.params.id, res);
    if (!productExists) {
      return;
    }

    const feedback = await Feedback.find({
      product: req.params.id,
      consumer: req.user.id,
    })
      .select(FEEDBACK_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ feedback });
  } catch (error) {
    next(error);
  }
};

const createProductFeedback = async (req, res, next) => {
  try {
    const productExists = await findAccessibleProduct(req.params.id, res);
    if (!productExists) {
      return;
    }

    const validation = validateFeedback(req.body && req.body.feedback);
    if (validation.error) {
      return res.status(400).json({ message: validation.error });
    }

    const feedback = await Feedback.create({
      consumer: req.user.id,
      product: req.params.id,
      feedback: validation.feedback,
    });

    return res.status(201).json({
      message: "Feedback submitted successfully.",
      feedback: toPublicFeedback(feedback),
    });
  } catch (error) {
    next(error);
  }
};

const updateMyFeedback = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.feedbackId)) {
      return res.status(400).json({ message: "Invalid feedback identifier." });
    }

    const validation = validateFeedback(req.body && req.body.feedback);
    if (validation.error) {
      return res.status(400).json({ message: validation.error });
    }

    const feedback = await Feedback.findOne({
      _id: req.params.feedbackId,
      consumer: req.user.id,
    });
    if (!feedback) {
      return res.status(404).json({ message: "Feedback not found." });
    }

    feedback.feedback = validation.feedback;
    await feedback.save();

    return res.status(200).json({
      message: "Feedback updated successfully.",
      feedback: toPublicFeedback(feedback),
    });
  } catch (error) {
    next(error);
  }
};

const deleteMyFeedback = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.feedbackId)) {
      return res.status(400).json({ message: "Invalid feedback identifier." });
    }

    const feedback = await Feedback.findOneAndDelete({
      _id: req.params.feedbackId,
      consumer: req.user.id,
    });
    if (!feedback) {
      return res.status(404).json({ message: "Feedback not found." });
    }

    return res.status(200).json({
      message: "Feedback deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyProductFeedback,
  createProductFeedback,
  updateMyFeedback,
  deleteMyFeedback,
};
