
const mongoose = require("mongoose");
const crypto = require("crypto");

const User = require("../models/User");
const WalletOrder = require("../models/WalletOrder");
const WalletTransaction = require("../models/WalletTransaction");
const razorpayService = require("../services/razorpay.service");

/* ======================================
   COMMON WALLET CREDIT FUNCTION
   Used by frontend verification + webhook
====================================== */

async function creditWallet(order, payment) {
  let session;

  try {
    if (
      !order ||
      !payment ||
      payment.status !== "captured" ||
      payment.order_id !== order.razorpayOrderId ||
      Number(payment.amount) !== Math.round(order.amount * 100) ||
      payment.currency !== "INR"
    ) {
      throw new Error("Invalid or uncaptured Razorpay payment");
    }

    session = await mongoose.startSession();

    let result = {};

    await session.withTransaction(async () => {
      const currentOrder = await WalletOrder.findOne({
        _id: order._id,
        provider: "Razorpay",
      }).session(session);

      if (!currentOrder) {
        throw new Error("Wallet order not found");
      }

      // Duplicate credit protection
      if (currentOrder.status === "Success") {
        const existingUser = await User.findById(
          currentOrder.userId
        ).session(session);

        result = {
          alreadyCredited: true,
          wallet: Number(existingUser?.wallet || 0),
        };

        return;
      }

      if (currentOrder.status !== "Pending") {
        throw new Error("Wallet order is not pending");
      }

      const user = await User.findById(
        currentOrder.userId
      ).session(session);

      if (!user) {
        throw new Error("User not found");
      }

      const balanceBefore = Number(user.wallet || 0);
      const balanceAfter = balanceBefore + currentOrder.amount;

      user.wallet = balanceAfter;

      await user.save({ session });

      currentOrder.status = "Success";
      currentOrder.razorpayPaymentId = payment.id;

      currentOrder.response = {
        provider: "Razorpay",
        orderId: payment.order_id,
        paymentId: payment.id,
        paymentStatus: payment.status,
        amount: payment.amount,
        currency: payment.currency,
      };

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
            remark: "Wallet added via Razorpay",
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

    return result;
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}

/* ======================================
   CREATE RAZORPAY WALLET ORDER
====================================== */

exports.createWalletPayment = async (req, res) => {
  try {
    const rawAmount = req.body.amount;
    const amount = Number(rawAmount);

    if (
      rawAmount === undefined ||
      rawAmount === null ||
      !/^\d+(\.\d{1,2})?$/.test(String(rawAmount)) ||
      !Number.isFinite(amount) ||
      amount < 1 ||
      amount > 100000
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

    const amountInPaise = Math.round(amount * 100);

    const razorpayOrder = await razorpayService.createOrder({
      amount: amountInPaise,
      currency: "INR",
      receipt: merchantOrderId,
      notes: {
        merchantOrderId,
        userId: String(user._id),
      },
    });

    await WalletOrder.create({
      userId: user._id,
      amount,
      merchantOrderId,
      razorpayOrderId: razorpayOrder.id,
      provider: "Razorpay",
      status: "Pending",
      response: {
        provider: "Razorpay",
        orderId: razorpayOrder.id,
        currency: razorpayOrder.currency,
        amount: razorpayOrder.amount,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Razorpay order created successfully",
      merchantOrderId,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Razorpay Order Creation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create Razorpay payment order",
    });
  }
};

/* ======================================
   VERIFY RAZORPAY PAYMENT
====================================== */

exports.verifyWalletPayment = async (req, res) => {
  try {
    const { merchantOrderId } = req.params;

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !merchantOrderId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are required",
      });
    }

    const order = await WalletOrder.findOne({
      merchantOrderId,
      userId: req.user.id,
      provider: "Razorpay",
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Payment order not found",
      });
    }

    if (order.status === "Success") {
      const user = await User.findById(req.user.id).select("wallet");

      return res.status(200).json({
        success: true,
        message: "Payment already credited",
        status: "Success",
        wallet: Number(user?.wallet || 0),
      });
    }

    if (order.status === "Failed") {
      return res.status(200).json({
        success: false,
        message: "Payment failed",
        status: "Failed",
      });
    }

    if (order.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: "Invalid Razorpay Order ID",
      });
    }

    const signatureValid =
      razorpayService.verifyPaymentSignature({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
      });

    if (!signatureValid) {
      return res.status(400).json({
        success: false,
        message: "Payment signature verification failed",
      });
    }

    const payment = await razorpayService.fetchPayment(
      razorpay_payment_id
    );

    if (
      payment.order_id !== order.razorpayOrderId ||
      Number(payment.amount) !== Math.round(order.amount * 100) ||
      payment.currency !== "INR"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment details verification failed",
      });
    }

    if (payment.status !== "captured") {
      return res.status(200).json({
        success: payment.status !== "failed",
        message:
          payment.status === "failed"
            ? "Payment failed"
            : "Payment is awaiting confirmation",
        status:
          payment.status === "failed" ? "Failed" : "Pending",
      });
    }

    const result = await creditWallet(order, payment);

    return res.status(200).json({
      success: true,
      message: result.alreadyCredited
        ? "Payment already credited"
        : "Wallet credited successfully",
      status: "Success",
      wallet: result.wallet,
    });
  } catch (error) {
    console.error("Razorpay Verification Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify Razorpay payment",
    });
  }
};

/* ======================================
   RAZORPAY WEBHOOK
====================================== */

exports.razorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers["x-razorpay-signature"];

    const signatureValid =
      razorpayService.verifyWebhookSignature(
        req.rawBody,
        signature
      );

    if (!signatureValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook signature",
      });
    }

    const event = req.body.event;

    // We credit wallet only on captured payment
    if (event !== "payment.captured") {
      return res.status(200).json({
        success: true,
        message: "Webhook event acknowledged",
      });
    }

    const payment =
      req.body.payload?.payment?.entity;

    if (!payment?.order_id || !payment?.id) {
      return res.status(400).json({
        success: false,
        message: "Payment information missing",
      });
    }

    const order = await WalletOrder.findOne({
      razorpayOrderId: payment.order_id,
      provider: "Razorpay",
    });

    // Acknowledge unrelated orders to avoid endless retries
    if (!order) {
      console.error(
        "Razorpay webhook order not found:",
        payment.order_id
      );

      return res.status(200).json({
        success: true,
        message: "Order not found; webhook acknowledged",
      });
    }

    await creditWallet(order, payment);

    return res.status(200).json({
      success: true,
      message: "Webhook processed successfully",
    });
  } catch (error) {
    console.error("Razorpay Webhook Error:", error);

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed",
    });
  }
};
