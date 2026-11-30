
const mongoose = require("mongoose");
const User = require("../models/User");
const WalletTransaction = require("../models/WalletTransaction");

/* ======================================
   ADMIN ADD WALLET MONEY
====================================== */

exports.addWalletMoney = async (req, res) => {
  const { userId, amount, remark } = req.body;
  const addAmount = Number(amount);

  if (
    !userId ||
    !mongoose.Types.ObjectId.isValid(userId) ||
    !Number.isFinite(addAmount) ||
    addAmount <= 0 ||
    !/^\d+(\.\d{1,2})?$/.test(String(amount))
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid userId and positive amount (max 2 decimals) required",
    });
  }

  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const user = await User.findById(userId).session(session);

      if (!user) {
        const error = new Error("User not found");
        error.statusCode = 404;
        throw error;
      }

      const balanceBefore = Number(user.wallet || 0);
      const balanceAfter = balanceBefore + addAmount;

      user.wallet = balanceAfter;
      await user.save({ session });

      const [transaction] = await WalletTransaction.create(
        [{
          userId,
          type: "Credit",
          service: "Wallet",
          amount: addAmount,
          balanceBefore,
          balanceAfter,
          remark: remark || "Admin added wallet money",
        }],
        { session }
      );

      result = {
        wallet: balanceAfter,
        transaction,
      };
    });

    return res.status(200).json({
      success: true,
      message: "Wallet money added successfully",
      ...result,
    });
  } catch (error) {
    console.error("Add Wallet Error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Unable to add wallet money",
    });
  } finally {
    await session.endSession();
  }
};

/* ======================================
   ADMIN DEDUCT WALLET MONEY
====================================== */

exports.deductWalletMoney = async (req, res) => {
  const { userId, amount, remark } = req.body;
  const deductAmount = Number(amount);

  if (
    !userId ||
    !mongoose.Types.ObjectId.isValid(userId) ||
    !Number.isFinite(deductAmount) ||
    deductAmount <= 0 ||
    !/^\d+(\.\d{1,2})?$/.test(String(amount))
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid userId and positive amount (max 2 decimals) required",
    });
  }

  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const user = await User.findById(userId).session(session);

      if (!user) {
        const error = new Error("User not found");
        error.statusCode = 404;
        throw error;
      }

      const balanceBefore = Number(user.wallet || 0);

      if (balanceBefore < deductAmount) {
        const error = new Error("Insufficient wallet balance");
        error.statusCode = 400;
        throw error;
      }

      const balanceAfter = balanceBefore - deductAmount;

      user.wallet = balanceAfter;
      await user.save({ session });

      const [transaction] = await WalletTransaction.create(
        [{
          userId,
          type: "Debit",
          service: "Wallet",
          amount: deductAmount,
          balanceBefore,
          balanceAfter,
          remark: remark || "Admin deducted wallet money",
        }],
        { session }
      );

      result = {
        wallet: balanceAfter,
        transaction,
      };
    });

    return res.status(200).json({
      success: true,
      message: "Wallet money deducted successfully",
      ...result,
    });
  } catch (error) {
    console.error("Deduct Wallet Error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Unable to deduct wallet money",
    });
  } finally {
    await session.endSession();
  }
};

/* ======================================
   USER WALLET HISTORY
====================================== */

exports.getWalletHistory = async (req, res) => {
  try {
    const { userId } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(userId) ||
      String(req.user.id) !== String(userId)
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot access another user's wallet history",
      });
    }

    const history = await WalletTransaction.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      history,
    });
  } catch (error) {
    console.error("Wallet History Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch wallet history",
    });
  }
};

/* ======================================
   ADMIN ALL WALLET TRANSACTIONS
====================================== */

exports.getAllWalletTransactions = async (req, res) => {
  try {
    const transactions = await WalletTransaction.find()
      .populate("userId", "name email mobile")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      total: transactions.length,
      transactions,
    });
  } catch (error) {
    console.error("All Wallet Transactions Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch wallet transactions",
    });
  }
};
/* ======================================
   USER WALLET BALANCE
====================================== */

exports.getWalletBalance = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("wallet");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      wallet: Number(user.wallet || 0),
    });
  } catch (error) {
    console.error("Wallet Balance Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch wallet balance",
    });
  }
};
