const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({

  name: String,

  email: {
    type: String,
    unique: true,
  },

  mobile: {
  type: String,
  default: "",
},

role: {
  type: String,
  default: "user",
},

status: {
  type: String,
  default: "Active",
},

cashback: {
  type: Number,
  default: 0,
},

totalRecharge: {
  type: Number,
  default: 0,
},

  password: String,

  wallet: {
    type: Number,
    default: 0,
  },

}, {
  timestamps: true,
});


module.exports =
  mongoose.models.User ||
  mongoose.model("User", UserSchema);