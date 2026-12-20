
const mongoose = require("mongoose");

const WalletTransactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    type: {
      type: String,
      enum: ["Credit", "Debit", "Refund", "Commission"],
      required: true,
    },

    service: {
      type: String,
      enum: [
        "Wallet",
        "Recharge",
        "BBPS",
        "DMT",
        "Commission",
      ],
      required: true,
    },

    amount: {
      type: Number,
      required: true,
    },

    balanceBefore: {
      type: Number,
      required: true,
    },

    balanceAfter: {
      type: Number,
      required: true,
    },

    remark: {
      type: String,
      default: "",
    },

    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
  },
  { timestamps: true }
);

// Prevent duplicate Razorpay wallet credit
WalletTransactionSchema.index(
  {
    referenceId: 1,
    type: 1,
    service: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      referenceId: { $type: "objectId" },
      type: "Credit",
      service: "Wallet",
    },
    name: "unique_wallet_credit_reference",
  }
);

module.exports =
  mongoose.models.WalletTransaction ||
  mongoose.model("WalletTransaction", WalletTransactionSchema);
