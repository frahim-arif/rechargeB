
require("dotenv").config();
const axios = require("axios");

async function checkOperator() {
  try {
    const mobile = "9876543210";
    const token = process.env.RECHARGEANYDAY_TOKEN;
    const baseURL = process.env.RECHARGEANYDAY_BASE_URL;

    if (!token || token.includes("YOUR_")) {
      throw new Error("RechargeAnyday API token missing in .env");
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      throw new Error("Invalid 10-digit mobile number");
    }

    const response = await axios.get(
      `${baseURL}/plans/check-operators.php`,
      {
        params: { token, mobile },
        headers: { Accept: "application/json" },
        timeout: 20000,
      }
    );

    console.log("✅ Operator API Response:");
    console.log(response.data);

  } catch (error) {
    const data = error.response?.data;

    console.log("❌ Operator API Error:");

    if (data?.message === "IP not allowed") {
      console.log("Your IP:", data.your_ip);
      console.log("RechargeAnyday dashboard mein correct IP whitelist karwao.");
    } else {
      console.log(data || error.message);
    }
  }
}

checkOperator();
