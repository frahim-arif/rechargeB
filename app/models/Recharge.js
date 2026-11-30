
const mongoose = require("mongoose");

const RechargeSchema = new mongoose.Schema(
  {
    // User details
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    mobile: {
      type: String,
      required: true,
      trim: true,
    },

    // Operator details
    operator: {
      type: String,
      required: true,
      trim: true,
    },

    operatorUid: {
      type: String,
      default: "",
      trim: true,
    },

    circle: {
      type: String,
      default: "N/A",
      trim: true,
    },

    rechargeType: {
      type: String,
      enum: ["prepaid", "postpaid", "dth", "redeem-code"],
      default: "prepaid",
    },

    // Recharge amount
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    // Internal transaction ID
    transactionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    // Unique order ID sent to RechargeAnyday
    orderId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    // Provider transaction details
    providerTransactionId: {
      type: String,
      default: "",
      trim: true,
    },

    providerStatus: {
      type: String,
      default: "Pending",
      trim: true,
    },

    // Recharge status
    status: {
      type: String,
      enum: ["Success", "Pending", "Failed"],
      default: "Pending",
      index: true,
    },

    // API response
    apiResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Wallet debit tracking
    walletDebited: {
      type: Boolean,
      default: false,
    },

    walletDebitAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    walletDebitedAt: {
      type: Date,
      default: null,
    },

    // Refund tracking
    walletRefunded: {
      type: Boolean,
      default: false,
    },

    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundedAt: {
      type: Date,
      default: null,
    },

    refundTransactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WalletTransaction",
      default: null,
    },

    // Commission details
    retailerCommission: {
      type: Number,
      default: 0,
      min: 0,
    },

    ownerCommission: {
      type: Number,
      default: 0,
      min: 0,
    },

    profit: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
RechargeSchema.index({ userId: 1, createdAt: -1 });
RechargeSchema.index({ status: 1, createdAt: -1 });

module.exports =
  mongoose.models.Recharge ||
  mongoose.model("Recharge", RechargeSchema);
