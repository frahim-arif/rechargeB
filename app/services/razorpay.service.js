
const Razorpay = require("razorpay");
const crypto = require("crypto");

let razorpayInstance = null;

// Initialize Razorpay
const getRazorpay = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured");
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }

  return razorpayInstance;
};

// Create Razorpay Order
exports.createOrder = async (options) => {
  return await getRazorpay().orders.create(options);
};

// Fetch Razorpay Order
exports.fetchOrder = async (orderId) => {
  if (!orderId) {
    throw new Error("Razorpay Order ID is required");
  }

  return await getRazorpay().orders.fetch(orderId);
};

// Fetch Razorpay Payment
exports.fetchPayment = async (paymentId) => {
  if (!paymentId) {
    throw new Error("Razorpay Payment ID is required");
  }

  return await getRazorpay().payments.fetch(paymentId);
};

// Verify Checkout Payment Signature
exports.verifyPaymentSignature = ({
  orderId,
  paymentId,
  signature,
}) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;

  if (
    !secret ||
    !orderId ||
    !paymentId ||
    typeof signature !== "string" ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const expected = Buffer.from(expectedSignature, "hex");
  const received = Buffer.from(signature, "hex");

  return (
    expected.length === received.length &&
    crypto.timingSafeEqual(expected, received)
  );
};

// Verify Razorpay Webhook Signature
exports.verifyWebhookSignature = (body, signature) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (
    !secret ||
    !Buffer.isBuffer(body) ||
    typeof signature !== "string" ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");

  const expected = Buffer.from(expectedSignature, "hex");
  const received = Buffer.from(signature, "hex");

  return (
    expected.length === received.length &&
    crypto.timingSafeEqual(expected, received)
  );
};
