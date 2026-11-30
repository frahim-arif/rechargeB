
const express = require("express");
const router = express.Router();

const User = require("../models/User");
const WalletOrder = require("../models/WalletOrder");
const WalletTransaction = require("../models/WalletTransaction");
const { verifyToken } = require("../middleware/auth.middleware");

// DEMO ONLY — PhonePe is not connected
router.post("/wallet/demo-add", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const amount = Number(req.body.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid amount required",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const balanceBefore = Number(user.wallet || 0);
    const balanceAfter = balanceBefore + amount;
    const merchantOrderId = "WALLET" + Date.now();

    const order = await WalletOrder.create({
      userId,
      amount,
      merchantOrderId,
      status: "Success",
      response: {
        provider: "PhonePe Demo",
        message: "PhonePe not connected yet",
      },
    });

    user.wallet = balanceAfter;
    await user.save();

    await WalletTransaction.create({
      userId,
      type: "Credit",
      service: "Wallet",
      amount,
      balanceBefore,
      balanceAfter,
      remark: "Wallet added via PhonePe Demo",
      referenceId: order._id,
    });

    return res.json({
      success: true,
      message: "Demo wallet money added successfully",
      wallet: balanceAfter,
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
