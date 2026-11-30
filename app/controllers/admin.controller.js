const User = require("../models/User");

const bcrypt = require("bcryptjs");
const Recharge = require("../models/Recharge");
const WalletTransaction = require("../models/WalletTransaction");

exports.getStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();

    const totalTransactions = await WalletTransaction.countDocuments();

    const rechargeAgg = await Recharge.aggregate([
      { $match: { status: "Success" } },
      {
        $group: {
          _id: null,
          totalRechargeAmount: { $sum: "$amount" },
          totalRechargeProfit: { $sum: "$profit" },
        },
      },
    ]);

    const walletAgg = await User.aggregate([
      {
        $group: {
          _id: null,
          totalWalletBalance: { $sum: "$wallet" },
        },
      },
    ]);

    const totalRechargeAmount =
      rechargeAgg[0]?.totalRechargeAmount || 0;

    const totalRechargeProfit =
      rechargeAgg[0]?.totalRechargeProfit || 0;

    const totalWalletBalance =
      walletAgg[0]?.totalWalletBalance || 0;

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalTransactions,
        totalRechargeAmount,
        totalRechargeProfit,
        totalWalletBalance,

        // abhi BBPS/DMT connect hone ke baad update hoga
        totalDmtAmount: 0,
        totalBbpsAmount: 0,

        totalRevenue: totalRechargeProfit,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getRecentRecharges = async (req, res) => {
  try {
    const recharges = await Recharge.find()
      .populate("userId", "name email")
      .sort({ createdAt: -1 })
      .limit(10);

    return res.status(200).json({
      success: true,
      recharges,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================
   RESET ADMIN PASSWORD
========================= */
exports.resetAdminPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email and new password are required",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const user = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          password: hashedPassword,
          role: "admin",
          status: "Active",
        },
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Admin password reset successfully",
      admin: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};