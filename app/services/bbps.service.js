
const axios = require("axios");

const BASE_URL =
  process.env.RECHARGEANYDAY_BASE_URL ||
  "https://api.rechargeanyday.in/reseller";

const getToken = () => {
  const token = process.env.RECHARGEANYDAY_TOKEN;

  if (!token || token === "YOUR_RECHARGEANYDAY_API_TOKEN") {
    throw new Error("RechargeAnyday API token is not configured");
  }

  return token;
};

/* ==========================
   Get Categories
   API mapping pending
========================== */

exports.getCategories = async () => {
  throw new Error(
    "RechargeAnyday BBPS categories API mapping is pending"
  );
};

/* ==========================
   Get Operators
========================== */

exports.getOperators = async (category, location = "") => {
  try {
    const response = await axios.get(
      `${BASE_URL}/bbps/operators.php`,
      {
        params: {
          token: getToken(),
        },
        headers: {
          Accept: "application/json",
        },
        timeout: 20000,
      }
    );

    return response.data;
  } catch (error) {
    throw new Error(
      JSON.stringify(error.response?.data || error.message)
    );
  }
};

/* ==========================
   Get Operator Parameters
========================== */

exports.getOperatorParams = async (operatorId) => {
  throw new Error(
    "RechargeAnyday operator parameter API mapping is pending"
  );
};

/* ==========================
   Fetch Bill
========================== */

exports.fetchBill = async (body) => {
  throw new Error(
    "RechargeAnyday bill fetch API mapping is pending"
  );
};

/* ==========================
   Pay Bill
========================== */

exports.payBill = async (body) => {
  throw new Error(
    "RechargeAnyday bill payment API mapping is pending"
  );
};

/* ==========================
   Transaction Inquiry
========================== */

exports.transactionInquiry = async (transactionId) => {
  throw new Error(
    "RechargeAnyday transaction inquiry API mapping is pending"
  );
};
