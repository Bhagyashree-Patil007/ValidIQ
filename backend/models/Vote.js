const mongoose = require("mongoose");

const VOTE_OPTIONS = ["interested", "not_interested"];

const voteSchema = new mongoose.Schema(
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
    vote: {
      type: String,
      required: [true, "A voting option is required."],
      enum: {
        values: VOTE_OPTIONS,
        message: "Vote must be interested or not interested.",
      },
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

voteSchema.index({ consumer: 1, product: 1 }, { unique: true });
voteSchema.index({ product: 1, createdAt: 1 });

module.exports = mongoose.model("Vote", voteSchema);
