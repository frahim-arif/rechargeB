
const express = require("express");
const router = express.Router();

const paymentController = require("../controllers/payment.controller");
const { verifyToken } = require("../middleware/auth.middleware");

// Create Razorpay wallet order
router.post(
  "/wallet/create-order",
  verifyToken,
  paymentController.createWalletPayment
);

// Verify Razorpay wallet payment
router.post(
  "/wallet/status/:merchantOrderId",
  verifyToken,
  paymentController.verifyWalletPayment
);

// Razorpay webhook - no user token required
router.post(
  "/razorpay/webhook",
  paymentController.razorpayWebhook
);

module.exports = router;
