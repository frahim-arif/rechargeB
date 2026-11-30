const mongoose = require("mongoose");

const CommissionSchema = new mongoose.Schema(
  {
    service: {
      type: String,
      enum: ["Recharge", "BBPS", "DMT"],
      required: true,
    },

    commissionType: {
      type: String,
      enum: ["Flat", "Percent"],
      default: "Percent",
    },

    retailerCommission: {
      type: Number,
      default: 0,
    },

    ownerCommission: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Commission ||
  mongoose.model("Commission", CommissionSchema);