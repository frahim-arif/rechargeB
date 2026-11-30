
const axios = require("axios");

const BASE_URL =
  process.env.RECHARGEANYDAY_BASE_URL ||
  "https://api.rechargeanyday.in/reseller";

const getToken = () => {
  const token = process.env.RECHARGEANYDAY_TOKEN;

  if (
    !token ||
    token === "YOUR_ACTUAL_RECHARGEANYDAY_API_TOKEN"
  ) {
    throw new Error("RechargeAnyday API token is missing");
  }

  return token;
};

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    Accept: "application/json",
  },
});

/* COMMON API REQUEST */
const apiRequest = async (endpoint, params) => {
  try {
    const response = await api.get(endpoint, {
      params: {
        token: getToken(),
        ...params,
      },
    });

    if (
      response.data === null ||
      response.data === undefined
    ) {
      throw new Error("Empty response received from RechargeAnyday");
    }

    return response.data;
  } catch (error) {
    console.error("RechargeAnyday API Error:", {
      endpoint,
      status: error.response?.status,
      message: error.message,
      response: error.response?.data,
    });

    // Keep original error details for controller handling.
    throw error;
  }
};

/* BALANCE CHECK */
exports.checkBalance = async () => {
  return apiRequest("/balance.php", {});
};

/* MOBILE OPERATOR DETECTION */
exports.checkOperator = async (mobile) => {
  mobile = String(mobile || "").trim();

  if (!/^[6-9]\d{9}$/.test(mobile)) {
    throw new Error("Invalid mobile number");
  }

  return apiRequest("/plans/check-operators.php", {
    mobile,
  });
};

/* CREATE RECHARGE */
exports.createRecharge = async ({
  op_uid,
  order_id,
  type,
  number,
  amount,
  circle,
}) => {
  const allowedTypes = [
    "prepaid",
    "postpaid",
    "dth",
    "redeem-code",
  ];

  const rechargeAmount = Number(amount);

  if (!allowedTypes.includes(type)) {
    throw new Error("Invalid recharge type");
  }

  if (
    !op_uid ||
    !order_id ||
    !number ||
    !circle
  ) {
    throw new Error("Missing recharge parameters");
  }

  if (
    !Number.isFinite(rechargeAmount) ||
    rechargeAmount <= 0
  ) {
    throw new Error("Invalid recharge amount");
  }

  return apiRequest("/recharge.php", {
    op_uid,
    order_id,
    type,
    number: String(number).trim(),
    amount: rechargeAmount,
    circle,
  });
};

/* TRANSACTION STATUS */
exports.checkStatus = async (order_id) => {
  if (!order_id || !String(order_id).trim()) {
    throw new Error("Order ID is required");
  }

  return apiRequest("/status.php", {
    order_id: String(order_id).trim(),
  });
};
