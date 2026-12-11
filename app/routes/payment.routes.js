
const express = require("express");
const router = express.Router();

const paymentController = require("../controllers/payment.controller");
const { verifyToken } = require("../middleware/auth.middleware");

// Create PhonePe wallet payment
router.post(
  "/wallet/create-order",
  verifyToken,
  paymentController.createWalletPayment
);

// Verify PhonePe payment and credit wallet
router.get(
  "/wallet/status/:merchantOrderId",
  verifyToken,
  paymentController.verifyWalletPayment
);

module.exports = router;
