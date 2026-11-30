
require("dotenv").config();

const rechargeAnyday = require("./app/services/rechargeanyday.service");

async function testRechargeAnyday() {
  console.log("\n========== RECHARGEANYDAY API TEST ==========\n");

  // 1. BALANCE CHECK
  try {
    console.log("1. Checking Provider Balance...");

    const balance = await rechargeAnyday.checkBalance();

    console.log("Balance API Response:");
    console.log(JSON.stringify(balance, null, 2));
  } catch (error) {
    console.log("Balance API Failed:");
    console.log(error.response?.data || error.message);
  }

  // 2. OPERATOR DETECTION
  const mobile = process.argv[2];

  if (!mobile) {
    console.log("\nMobile number not provided.");
    console.log("Operator test skipped.");
    console.log("\n============================================");
    return;
  }

  try {
    console.log("\n2. Checking Mobile Operator...");
    console.log("Mobile:", mobile);

    const operator = await rechargeAnyday.checkOperator(mobile);

    console.log("Operator API Response:");
    console.log(JSON.stringify(operator, null, 2));
  } catch (error) {
    console.log("Operator API Failed:");
    console.log(error.response?.data || error.message);
  }

  console.log("\n========== TEST COMPLETED ==========\n");
}

testRechargeAnyday();
