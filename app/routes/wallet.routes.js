
const express = require("express");
const router = express.Router();

const walletController = require("../controllers/wallet.controller");
const {
  verifyToken,
  requireAdmin,
} = require("../middleware/auth.middleware");

// User wallet balance
router.get(
  "/balance",
  verifyToken,
  walletController.getWalletBalance
);

// User wallet history — only own account
router.get(
  "/history/:userId",
  verifyToken,
  (req, res, next) => {
    if (String(req.user.id) !== String(req.params.userId)) {
      return res.status(403).json({
        success: false,
        message: "You cannot access another user's wallet history",
      });
    }

    next();
  },
  walletController.getWalletHistory
);

// Admin add wallet money
router.post(
  "/admin/add",
  verifyToken,
  requireAdmin,
  walletController.addWalletMoney
);

// Admin deduct wallet money
router.post(
  "/admin/deduct",
  verifyToken,
  requireAdmin,
  walletController.deductWalletMoney
);

// Admin all wallet transactions
router.get(
  "/admin/all",
  verifyToken,
  requireAdmin,
  walletController.getAllWalletTransactions
);

module.exports = router;
