
const mongoose = require("mongoose");
const crypto = require("crypto");

const User = require("../models/User");
const WalletOrder = require("../models/WalletOrder");
const WalletTransaction = require("../models/WalletTransaction");
const phonepeService = require("../services/phonepe.service");

/* ======================================
   CREATE PHONEPE WALLET PAYMENT
====================================== */

exports.createWalletPayment = async (req, res) => {
  try {
    const amount = Number(req.body.amount);

    if (
      !Number.isFinite(amount) ||
      amount < 1 ||
      amount > 100000 ||
      !/^\d+(\.\d{1,2})?$/.test(String(req.body.amount))
    ) {
      return res.status(400).json({
        success: false,
        message: "Amount must be between ₹1 and ₹1,00,000",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const merchantOrderId =
      "RF" +
      Date.now() +
      crypto.randomBytes(4).toString("hex").toUpperCase();

    const frontendUrl =
      process.env.FRONTEND_URL || "http://localhost:3000";

    const redirectUrl = new URL(
      "/wallet/payment-status",
      frontendUrl
    );

    redirectUrl.searchParams.set(
      "merchantOrderId",
      merchantOrderId
    );

    // Create pending order before calling PhonePe.
    const order = await WalletOrder.create({
      userId: user._id,
      amount,
      merchantOrderId,
      status: "Pending",
      response: {
        provider: "PhonePe",
        environment: process.env.PHONEPE_ENV || "UAT",
      },
    });

    try {
      const paymentResponse = await phonepeService.createPayment({
        merchantOrderId,
        amount,
        redirectUrl: redirectUrl.toString(),
      });

      order.phonepeOrderId =
        paymentResponse.orderId || "";

      order.response = paymentResponse;
      await order.save();

      return res.status(200).json({
        success: true,
        message: "Payment initiated successfully",
        merchantOrderId,
        redirectUrl: paymentResponse.redirectUrl,
        order,
      });
    } catch (paymentError) {
      // Keep Pending because a network timeout may happen
      // even after PhonePe has created the payment.
      order.response = {
        provider: "PhonePe",
        message: "Payment initiation could not be confirmed",
      };

      await order.save();

      console.error(
        "PhonePe Initiation Error:",
        paymentError.message
      );

      return res.status(502).json({
        success: false,
        message: "Unable to confirm payment initiation",
        merchantOrderId,
      });
    }
  } catch (error) {
    console.error("Create Wallet Payment Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create wallet payment",
    });
  }
};

/* ======================================
   VERIFY PAYMENT AND CREDIT WALLET
====================================== */

exports.verifyWalletPayment = async (req, res) => {
  try {
    const { merchantOrderId } = req.params;

    if (!merchantOrderId) {
      return res.status(400).json({
        success: false,
        message: "Merchant Order ID required",
      });
    }

    const order = await WalletOrder.findOne({
      merchantOrderId,
      userId: req.user.id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Payment order not found",
      });
    }

    if (order.status === "Success") {
      return res.status(200).json({
        success: true,
        message: "Payment already credited",
        status: "Success",
        wallet: Number(
          (await User.findById(req.user.id).select("wallet"))?.wallet || 0
        ),
      });
    }

    if (order.status === "Failed") {
      return res.status(200).json({
        success: false,
        message: "Payment failed",
        status: "Failed",
      });
    }

    // Always verify payment directly with PhonePe.
    const paymentStatus =
      await phonepeService.getOrderStatus(merchantOrderId);

    const state = String(
      paymentStatus.state || ""
    ).toUpperCase();

    if (state === "FAILED") {
      order.status = "Failed";
      order.response = paymentStatus;
      await order.save();

      return res.status(200).json({
        success: false,
        message: "Payment failed",
        status: "Failed",
      });
    }

    if (state !== "COMPLETED") {
      order.response = paymentStatus;
      await order.save();

      return res.status(200).json({
        success: true,
        message: "Payment is still pending",
        status: "Pending",
      });
    }

    // Verify exact amount in paise.
    const expectedAmount = Math.round(order.amount * 100);

    if (Number(paymentStatus.amount) !== expectedAmount) {
      console.error("PhonePe amount mismatch:", merchantOrderId);

      return res.status(400).json({
        success: false,
        message: "Payment amount verification failed",
      });
    }

    const session = await mongoose.startSession();

    try {
      let result = {};

      await session.withTransaction(async () => {
        const currentOrder = await WalletOrder.findOne({
          merchantOrderId,
          userId: req.user.id,
        }).session(session);

        if (!currentOrder) {
          throw new Error("Payment order not found");
        }

        // Prevent duplicate wallet credit.
        if (currentOrder.status === "Success") {
          const existingUser = await User.findById(
            req.user.id
          ).session(session);

          result = {
            alreadyCredited: true,
            wallet: Number(existingUser?.wallet || 0),
          };

          return;
        }

        if (currentOrder.status !== "Pending") {
          throw new Error("Payment order is not pending");
        }

        const user = await User.findById(
          req.user.id
        ).session(session);

        if (!user) {
          throw new Error("User not found");
        }

        const balanceBefore = Number(user.wallet || 0);
        const balanceAfter = balanceBefore + currentOrder.amount;

        user.wallet = balanceAfter;

        await user.save({ session });

        currentOrder.status = "Success";
        currentOrder.phonepeOrderId =
          paymentStatus.orderId || currentOrder.phonepeOrderId;

        currentOrder.response = paymentStatus;

        await currentOrder.save({ session });

        await WalletTransaction.create(
          [
            {
              userId: user._id,
              type: "Credit",
              service: "Wallet",
              amount: currentOrder.amount,
              balanceBefore,
              balanceAfter,
              remark: "Wallet added via PhonePe",
              referenceId: currentOrder._id,
            },
          ],
          { session }
        );

        result = {
          alreadyCredited: false,
          wallet: balanceAfter,
        };
      });

      return res.status(200).json({
        success: true,
        message: result.alreadyCredited
          ? "Payment already credited"
          : "Wallet credited successfully",
        status: "Success",
        wallet: result.wallet,
      });
    } finally {
      await session.endSession();
    }
  } catch (error) {
    console.error("PhonePe Verification Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify payment",
    });
  }
};
