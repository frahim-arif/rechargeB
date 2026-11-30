
const express = require("express");
const router = express.Router();

const rechargeController = require("../controllers/recharge.controller");

const {
  verifyToken,
  requireAdmin,
} = require("../middleware/auth.middleware");

// Operator detection
router.get(
  "/operator/:mobile",
  verifyToken,
  rechargeController.getOperator
);

// Create recharge
router.post(
  "/create",
  verifyToken,
  rechargeController.createRecharge
);

// User recharge history
router.get(
  "/history/:userId",
  verifyToken,
  rechargeController.getRechargeHistory
);

// Admin: RechargeAnyday provider balance
router.get(
  "/provider-balance",
  verifyToken,
  requireAdmin,
  rechargeController.getProviderBalance
);

// Admin: all recharge records
router.get(
  "/all",
  verifyToken,
  requireAdmin,
  rechargeController.getAllRecharges
);

module.exports = router;
