
const express = require("express");
const router = express.Router();

const mongoose = require("mongoose");

const Recharge = require("../models/Recharge");
const DmtTransaction = require("../models/dmt.model");
const BbpsTransaction = require("../models/bbps.model");
const User = require("../models/User");

const { verifyToken } = require("../middleware/auth.middleware");

// GET USER TRANSACTIONS
router.get("/all/:userId", verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;

    // User can access only own transactions
    if (String(req.user.id) !== String(userId)) {
      return res.status(403).json({
        success: false,
        message: "You cannot access another user's transactions",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const user = await User.findById(userId)
      .select("cashback")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const [recharges, dmt, bbps] = await Promise.all([
      Recharge.find({ userId }).lean(),
      DmtTransaction.find({ userId }).lean(),
      BbpsTransaction.find({ userId }).lean(),
    ]);

    const allTransactions = [
      ...recharges.map((item) => ({
        _id: item._id,
        type: "Recharge",
        details: item.operator || item.mobile || "Mobile Recharge",
        mobile: item.mobile || "-",
        amount: Number(item.amount || 0),
        transactionId: item.transactionId || item.orderId || "-",
        status: item.status || "Pending",
        createdAt: item.createdAt,
      })),

      ...dmt.map((item) => ({
        _id: item._id,
        type: "DMT",
        details: item.beneficiaryName || "Money Transfer",
        mobile: item.senderMobile || "-",
        amount: Number(item.amount || 0),
        transactionId: item.transactionId || "-",
        status: item.status || "Pending",
        createdAt: item.createdAt,
      })),

      ...bbps.map((item) => ({
        _id: item._id,
        type: "BBPS",
        details: item.billerName || "Bill Payment",
        mobile: item.consumerNumber || "-",
        amount: Number(item.amount || 0),
        transactionId: item.transactionId || "-",
        status: item.status || "Pending",
        createdAt: item.createdAt,
      })),
    ].sort(
      (a, b) =>
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );

    const totalRechargeAmount = recharges.reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

    const totalDmtAmount = dmt.reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

    const totalBbpsAmount = bbps.reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

    return res.status(200).json({
      success: true,
      transactions: allTransactions,
      stats: {
        totalTransactions: allTransactions.length,
        totalRechargeAmount,
        totalDmtAmount,
        totalBbpsAmount,
        cashback: Number(user.cashback || 0),
      },
    });
  } catch (error) {
    console.error("User Transactions Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch transactions",
    });
  }
});

module.exports = router;
