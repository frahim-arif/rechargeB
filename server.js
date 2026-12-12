
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const express = require("express");
const axios = require("axios");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const server = express();

/* Middleware */
server.use(express.json());
server.use(express.urlencoded({ extended: true }));
server.use(cors());

/* Root Route */
server.get("/", (req, res) => {
  res.send("Recharge API Running 🚀");
});

/* CHECK RENDER OUTBOUND IP */
server.get("/api/check-outbound-ip", async (req, res) => {
  try {
    const response = await axios.get(
      "https://api.ipify.org?format=json",
      { timeout: 10000 }
    );

    return res.status(200).json({
      success: true,
      message: "Outbound IP fetched successfully",
      outboundIP: response.data.ip,
    });
  } catch (error) {
    console.error("Outbound IP Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to check outbound IP",
    });
  }
});

/* Middleware */
const { verifyToken } = require("./app/middleware/auth.middleware");

/* Routes */
const rechargeRoutes = require("./app/routes/recharge.routes");
const adminRoutes = require("./app/routes/admin.routes");
const dmtRoutes = require("./app/routes/dmt.routes");
const bbpsRoutes = require("./app/routes/bbps.routes");
const transactionRoutes = require("./app/routes/transactions.routes");
const walletRoutes = require("./app/routes/wallet.routes");
const notificationRoutes = require("./app/routes/notifications.routes");
const authRoutes = require("./app/routes/auth.routes");
const userRoutes = require("./app/routes/user.routes");
const paymentRoutes = require("./app/routes/payment.routes");
const commissionRoutes = require("./app/routes/commission.routes");

/* Register Routes */
server.use("/api/transactions", transactionRoutes);
server.use("/api/auth", authRoutes);
server.use("/api/recharge", rechargeRoutes);
server.use("/api/admin", adminRoutes);
server.use("/api/dmt", dmtRoutes);
server.use("/api/bbps", bbpsRoutes);
server.use("/api/wallet", walletRoutes);
server.use("/api/notifications", notificationRoutes);
server.use("/api/user", userRoutes);
server.use("/api/payment", paymentRoutes);
server.use("/api/commission", commissionRoutes);

/* Protected Profile Route */
server.get("/api/profile", verifyToken, (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

/* MongoDB Connect */
mongoose
  .connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 30000,
  })
  .then(() => {
    console.log("✅ MongoDB Connected");

    const PORT = process.env.PORT || 5000;

    server.listen(PORT, () => {
      console.log(`🚀 Server Running On Port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Database Error:", err.message);
  });
