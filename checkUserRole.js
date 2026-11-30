require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./app/models/User");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function checkRole() {
  try {
    const email = await new Promise((resolve) => {
      rl.question("Enter Admin Email: ", resolve);
    });

    await mongoose.connect(process.env.MONGO_URI);

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("name email role status");

    if (!user) {
      console.log("User not found");
    } else {
      console.log("\nAccount Details:");
      console.log("Name:", user.name);
      console.log("Email:", user.email);
      console.log("Role:", user.role);
      console.log("Status:", user.status);
    }
  } catch (error) {
    console.log("Error:", error.message);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

checkRole();