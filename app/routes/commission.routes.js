
const express = require("express");
const router = express.Router();

const commissionController = require("../controllers/commission.controller");

const {
  verifyToken,
  requireAdmin,
} = require("../middleware/auth.middleware");

// Admin only
router.post(
  "/create",
  verifyToken,
  requireAdmin,
  commissionController.createCommission
);

router.get(
  "/all",
  verifyToken,
  requireAdmin,
  commissionController.getCommissions
);

module.exports = router;
