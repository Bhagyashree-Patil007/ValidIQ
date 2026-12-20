const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema(
  {
    consumer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Consumer is required."],
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product is required."],
    },
    feedback: {
      type: String,
      required: [true, "Feedback is required."],
      trim: true,
      minlength: [10, "Feedback must be at least 10 characters long."],
      maxlength: [1000, "Feedback cannot exceed 1000 characters."],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

feedbackSchema.index({ product: 1, createdAt: -1 });
feedbackSchema.index({ consumer: 1, product: 1, createdAt: -1 });

module.exports = mongoose.model("Feedback", feedbackSchema);
