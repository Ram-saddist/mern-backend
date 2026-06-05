const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },

  email: {
    type: String,
    unique: true,
    required: true
  },

  password: {
    type: String,
    required: true
  },

  otp: String,

  otpExpired: Date,

  isEmailVerified: {
    type: Boolean,
    default: false
  },

  role: {
    type: String,
    enum: ["user", "admin"],   // ✅ important
    default: "user"
  },

  refreshToken: {
  token: String,
  expiresAt: Date
}

}, { timestamps: true });

module.exports = mongoose.model("User", UserSchema);