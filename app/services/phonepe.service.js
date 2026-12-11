
const {
  StandardCheckoutClient,
  StandardCheckoutPayRequest,
  Env,
} = require("@phonepe-pg/pg-sdk-node");

let phonePeClient = null;

/* ======================================
   PHONEPE CLIENT INITIALIZATION
====================================== */

const getPhonePeClient = () => {
  if (phonePeClient) {
    return phonePeClient;
  }

  const clientId = process.env.PHONEPE_CLIENT_ID;
  const clientSecret = process.env.PHONEPE_CLIENT_SECRET;
  const clientVersion = Number(process.env.PHONEPE_CLIENT_VERSION);

  const configuredEnv = String(
    process.env.PHONEPE_ENV || "UAT"
  ).toUpperCase();

  if (!clientId || !clientSecret || !clientVersion) {
    throw new Error("PhonePe credentials are missing in .env");
  }

  if (!Number.isInteger(clientVersion)) {
    throw new Error("Invalid PhonePe client version");
  }

  // UAT and SANDBOX both use SDK Sandbox environment.
  // Production requires explicit configuration.
  let phonePeEnv;

  if (["UAT", "SANDBOX"].includes(configuredEnv)) {
    phonePeEnv = Env.SANDBOX;
  } else if (configuredEnv === "PRODUCTION") {
    phonePeEnv = Env.PRODUCTION;
  } else {
    throw new Error("Invalid PHONEPE_ENV configuration");
  }

  phonePeClient = StandardCheckoutClient.getInstance(
    clientId,
    clientSecret,
    clientVersion,
    phonePeEnv
  );

  return phonePeClient;
};

/* ======================================
   CREATE PHONEPE PAYMENT
====================================== */

exports.createPayment = async ({
  merchantOrderId,
  amount,
  redirectUrl,
}) => {
  if (!merchantOrderId || !redirectUrl) {
    throw new Error("Merchant Order ID and Redirect URL required");
  }

  const rupees = Number(amount);

  if (
    !Number.isFinite(rupees) ||
    rupees <= 0 ||
    !/^\d+(\.\d{1,2})?$/.test(String(amount))
  ) {
    throw new Error("Invalid payment amount");
  }

  // PhonePe expects amount in paise.
  const amountInPaise = Math.round(rupees * 100);

  const request = StandardCheckoutPayRequest.builder()
    .merchantOrderId(merchantOrderId)
    .amount(amountInPaise)
    .redirectUrl(redirectUrl)
    .build();

  const client = getPhonePeClient();

  const response = await client.pay(request);

  if (!response || !response.redirectUrl) {
    throw new Error("PhonePe checkout URL not received");
  }

  return response;
};

/* ======================================
   CHECK PHONEPE ORDER STATUS
====================================== */

exports.getOrderStatus = async (merchantOrderId) => {
  if (!merchantOrderId) {
    throw new Error("Merchant Order ID required");
  }

  const client = getPhonePeClient();

  const response = await client.getOrderStatus(
    merchantOrderId
  );

  return response;
};
