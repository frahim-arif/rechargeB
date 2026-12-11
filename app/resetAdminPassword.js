
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");
const User = require("./app/models/User");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (question) =>
  new Promise((resolve) => rl.question(question, resolve));

async function resetAdminPassword() {
  try {
    console.log("\n===== RECHARGE F ADMIN PASSWORD RESET =====\n");

    const email = (await ask("Admin Email: "))
      .trim()
      .toLowerCase();

    const password = await ask("New Password: ");
    const confirmPassword = await ask("Confirm New Password: ");

    if (!email || !password || !confirmPassword) {
      throw new Error("All fields are required.");
    }

    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }

    if (password !== confirmPassword) {
      throw new Error("Passwords do not match.");
    }

    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI missing in .env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    const admin = await User.findOne({
      email,
      role: "admin",
    });

    if (!admin) {
      throw new Error("Admin account not found.");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.updateOne(
      { _id: admin._id, role: "admin" },
      { $set: { password: hashedPassword } }
    );

    console.log("\nADMIN PASSWORD RESET SUCCESSFUL!");
    console.log("--------------------------------");
    console.log("Name:", admin.name);
    console.log("Email:", admin.email);
    console.log("Role:", admin.role);
    console.log("--------------------------------");
    console.log("Now login using your new password.");
  } catch (error) {
    console.error("\nERROR:", error.message);
  } finally {
    rl.close();
    await mongoose.disconnect().catch(() => {});
  }
}

resetAdminPassword();
