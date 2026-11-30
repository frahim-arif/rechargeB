
const Recharge = require("../models/Recharge");
const rechargeAnyday = require("../services/rechargeanyday.service");

/* CHECK OPERATOR - RECHARGEANYDAY */
exports.getOperator = async (req, res) => {
  try {
    const { mobile } = req.params;

    if (!/^[6-9]\d{9}$/.test(String(mobile))) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit mobile number",
      });
    }

    const data = await rechargeAnyday.checkOperator(mobile);

    return res.status(200).json({
      success: true,
      message: "Operator details fetched successfully",
      data,
    });
  } catch (error) {
    console.error(
      "RechargeAnyday Operator Error:",
      error.response?.data || error.message
    );

    return res.status(error.response?.status || 500).json({
      success: false,
      message: "Unable to fetch operator details",
      error: error.response?.data || error.message,
    });
  }
};

/* CREATE RECHARGE */
exports.createRecharge = async (req, res) => {
  return res.status(501).json({
    success: false,
    message:
      "Live recharge is temporarily disabled. Provider response verification is pending. No wallet amount has been deducted.",
  });
};

/* USER RECHARGE HISTORY */
exports.getRechargeHistory = async (req, res) => {
  try {
    const { userId } = req.params;

    // User can access only their own recharge history
    if (String(req.user.id) !== String(userId)) {
      return res.status(403).json({
        success: false,
        message: "You cannot access another user's recharge history",
      });
    }

    const history = await Recharge.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      history,
    });
  } catch (error) {
    console.error("Recharge History Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch recharge history",
    });
  }
};

/* ADMIN ALL RECHARGES */
exports.getAllRecharges = async (req, res) => {
  try {
    const recharges = await Recharge.find()
      .populate("userId", "name email mobile")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      total: recharges.length,
      recharges,
    });
  } catch (error) {
    console.error("All Recharges Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch all recharge records",
    });
  }
};

/* ADMIN: RECHARGEANYDAY PROVIDER BALANCE */
exports.getProviderBalance = async (req, res) => {
  try {
    const balance = await rechargeAnyday.checkBalance();

    if (balance?.status !== "success") {
      return res.status(502).json({
        success: false,
        message: "Unable to verify RechargeAnyday balance",
        data: balance,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Provider balance fetched successfully",
      balance: Number(balance.balance || 0),
      provider: "RechargeAnyday",
    });
  } catch (error) {
    console.error(
      "Provider Balance Error:",
      error.response?.data || error.message
    );

    return res.status(502).json({
      success: false,
      message: "RechargeAnyday balance API failed",
    });
  }
};

