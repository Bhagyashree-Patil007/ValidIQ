const mongoose = require("mongoose");

// Keep this list identical to frontend/src/utils/constants.js.
// Those labels use "and", which is what the existing UI already shows.
const PRODUCT_CATEGORIES = [
  "Food and Beverages",
  "Skincare and Beauty",
  "Fashion and Clothing",
  "Electronics",
  "Mobile Applications",
  "Home and Lifestyle",
  "Health and Fitness",
  "Other",
];

const productSchema = new mongoose.Schema(
  {
    founder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Product owner is required."],
    },
    title: {
      type: String,
      required: [true, "Product title is required."],
      trim: true,
      minlength: [3, "Product title must be at least 3 characters long."],
      maxlength: [120, "Product title cannot exceed 120 characters."],
    },
    description: {
      type: String,
      required: [true, "Product description is required."],
      trim: true,
      minlength: [20, "Product description must be at least 20 characters long."],
      maxlength: [2000, "Product description cannot exceed 2000 characters."],
    },
    category: {
      type: String,
      required: [true, "Product category is required."],
      enum: {
        values: PRODUCT_CATEGORIES,
        message: "Please select a valid product category.",
      },
    },
    expectedPrice: {
      type: Number,
      required: [true, "Expected launch price is required."],
      min: [0, "Expected launch price cannot be negative."],
    },
    image: {
      type: String,
      default: "",
      trim: true,
    },
    imagePublicId: {
      type: String,
      default: "",
      trim: true,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        delete ret.imagePublicId;
        return ret;
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        delete ret.__v;
        delete ret.imagePublicId;
        return ret;
      },
    },
  }
);

productSchema.index({ founder: 1, createdAt: -1 });

const Product = mongoose.model("Product", productSchema);
Product.PRODUCT_CATEGORIES = PRODUCT_CATEGORIES;

module.exports = Product;
