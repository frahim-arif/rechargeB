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
    phonepeOrderId: {
      type: String,
      default: "",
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