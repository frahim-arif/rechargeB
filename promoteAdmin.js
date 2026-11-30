require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./app/models/User");

async function promoteAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = "frahim9900@gmail.com";

    const user = await User.findOneAndUpdate(
      { email },
      { $set: { role: "admin", status: "Active" } },
      { new: true }
    ).select("name email role status");

    if (!user) {
      console.log("❌ User not found");
      return;
    }

    console.log("\n✅ ADMIN ROLE UPDATED");
    console.log("Name:", user.name);
    console.log("Email:", user.email);
    console.log("Role:", user.role);
    console.log("Status:", user.status);
  } catch (error) {
    console.log("❌ Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

promoteAdmin();