
const mongoose = require("mongoose");

const WalletOrderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    amount: {
      type: Number,
      required: true,
    },

    merchantOrderId: {
      type: String,
      required: true,
      unique: true,
    },

    // Razorpay details
    razorpayOrderId: {
      type: String,
      default: "",
    },

    razorpayPaymentId: {
      type: String,
      default: "",
    },

    razorpaySignature: {
      type: String,
      default: "",
    },

    // Keep old PhonePe reference for historical orders
    phonepeOrderId: {
      type: String,
      default: "",
    },

    provider: {
      type: String,
      enum: ["PhonePe", "Razorpay"],
      default: "PhonePe",
    },

    status: {
      type: String,
      enum: ["Pending", "Success", "Failed"],
      default: "Pending",
    },

    response: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.WalletOrder ||
  mongoose.model("WalletOrder", WalletOrderSchema);
