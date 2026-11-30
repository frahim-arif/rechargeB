
const Commission = require("../models/Commission");

const ALLOWED_SERVICES = ["Recharge", "BBPS", "DMT"];
const ALLOWED_TYPES = ["Flat", "Percent"];

/* CREATE COMMISSION RULE */
exports.createCommission = async (req, res) => {
  try {
    const {
      service,
      commissionType = "Percent",
      retailerCommission = 0,
      ownerCommission = 0,
    } = req.body;

    const retailer = Number(retailerCommission);
    const owner = Number(ownerCommission);

    if (!ALLOWED_SERVICES.includes(service)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service. Use Recharge, BBPS or DMT",
      });
    }

    if (!ALLOWED_TYPES.includes(commissionType)) {
      return res.status(400).json({
        success: false,
        message: "Commission type must be Flat or Percent",
      });
    }

    if (
      !Number.isFinite(retailer) ||
      !Number.isFinite(owner) ||
      retailer < 0 ||
      owner < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Commission values must be valid non-negative numbers",
      });
    }

    if (
      commissionType === "Percent" &&
      (retailer > 100 || owner > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Percentage commission cannot exceed 100",
      });
    }

    const commission = await Commission.create({
      service,
      commissionType,
      retailerCommission: retailer,
      ownerCommission: owner,
      status: "Active",
    });

    return res.status(201).json({
      success: true,
      message: "Commission rule created successfully",
      commission,
    });
  } catch (error) {
    console.error("Create Commission Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create commission rule",
    });
  }
};

/* GET ALL COMMISSION RULES */
exports.getCommissions = async (req, res) => {
  try {
    const commissions = await Commission.find()
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      commissions,
    });
  } catch (error) {
    console.error("Get Commissions Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch commission rules",
    });
  }
};
