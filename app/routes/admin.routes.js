
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Recharge = require("../models/Recharge");
const DmtTransaction = require("../models/dmt.model");
const BbpsTransaction = require("../models/bbps.model");
const WalletTransaction = require("../models/WalletTransaction");
const adminController = require("../controllers/admin.controller");

const {
  verifyToken,
  requireAdmin,
} = require("../middleware/auth.middleware");

// Admin login is public; all other admin routes require authentication
router.use((req, res, next) => {
  if (req.method === "POST" && req.path === "/login") {
    return next();
  }

  verifyToken(req, res, () => {
    requireAdmin(req, res, next);
  });
});

/* ======================================
   DASHBOARD STATS
====================================== */

router.get("/stats", async (req, res) => {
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

    const dmtAgg = await DmtTransaction.aggregate([
      { $group: { _id: null, totalDmtAmount: { $sum: "$amount" } } },
    ]);

    const bbpsAgg = await BbpsTransaction.aggregate([
      { $group: { _id: null, totalBbpsAmount: { $sum: "$amount" } } },
    ]);

    const walletAgg = await User.aggregate([
      { $group: { _id: null, totalWalletBalance: { $sum: "$wallet" } } },
    ]);

    const totalRechargeAmount = rechargeAgg[0]?.totalRechargeAmount || 0;
    const totalRechargeProfit = rechargeAgg[0]?.totalRechargeProfit || 0;
    const totalDmtAmount = dmtAgg[0]?.totalDmtAmount || 0;
    const totalBbpsAmount = bbpsAgg[0]?.totalBbpsAmount || 0;
    const totalWalletBalance = walletAgg[0]?.totalWalletBalance || 0;

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalTransactions,
        totalRechargeAmount,
        totalRechargeProfit,
        totalDmtAmount,
        totalBbpsAmount,
        totalWalletBalance,
        totalRevenue: totalRechargeProfit,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* ======================================
   ALL USERS
====================================== */

router.get("/users", async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* ======================================
   SINGLE USER DETAILS
====================================== */

router.get("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const user = await User.findById(id)
      .select("-password")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const [totalRecharges, totalWalletTransactions] = await Promise.all([
      Recharge.countDocuments({ userId: id }),
      WalletTransaction.countDocuments({ userId: id }),
    ]);

    res.json({
      success: true,
      user,
      summary: {
        totalRecharges,
        totalWalletTransactions,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* ======================================
   BLOCK / UNBLOCK USER
====================================== */

router.patch("/users/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (!["Active", "Blocked"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Active or Blocked",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin account cannot be blocked from user management",
      });
    }

    user.status = status;
    await user.save();

    res.json({
      success: true,
      message:
        status === "Blocked"
          ? "User blocked successfully"
          : "User unblocked successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        status: user.status,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* ======================================
   DELETE USER
====================================== */

router.delete("/user/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin account cannot be deleted here",
      });
    }

    await User.findByIdAndDelete(id);

    res.json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* ======================================
   RECHARGES
====================================== */

router.get("/recharges", async (req, res) => {
  try {
    const recharges = await Recharge.find()
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, recharges });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* ======================================
   DMT
====================================== */

router.get("/dmt", async (req, res) => {
  try {
    const transactions = await DmtTransaction.find()
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, transactions });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* ======================================
   BBPS
====================================== */

router.get("/bbps", async (req, res) => {
  try {
    const transactions = await BbpsTransaction.find()
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, transactions });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* ======================================
   WALLET HISTORY
====================================== */

router.get("/wallet", async (req, res) => {
  try {
    const history = await WalletTransaction.find()
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, history });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* ======================================
   ADMIN LOGIN
====================================== */

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const admin = await User.findOne({
      email: email.trim().toLowerCase(),
      role: "admin",
    });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Admin account not found",
      });
    }

    if (admin.status !== "Active") {
      return res.status(403).json({
        success: false,
        message: "Admin account is not active",
      });
    }

    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid password",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
      {
        id: admin._id,
        email: admin.email,
        role: admin.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Admin Login Successful",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        status: admin.status,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* ======================================
   RESET ADMIN PASSWORD
====================================== */

router.post(
  "/reset-password",
  adminController.resetAdminPassword
);

module.exports = router;
