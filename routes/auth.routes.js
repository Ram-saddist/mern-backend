const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");

const User = require("../models/user.model");
const {
  generateAccessToken,
  generateRefreshToken
} = require("../utils/generateToken");

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Check user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    // 2. Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // 3. Email verified
    if (!user.isEmailVerified) {
      return res.status(400).json({ message: "Email not verified" });
    }

    // 4. Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // 5. Save refresh token in DB (7 days expiry)
    user.refreshToken = {
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    };
    await user.save();

    // 6. Send refresh token in COOKIE (secure)
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,          // 🔒 can't access via JS
      secure: false,           // true in production (HTTPS)
      sameSite: "Strict",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    // 7. Send access token ONLY in response
    res.status(200).json({
      message: "Login successful",
      accessToken,
      role: user.role
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/refresh-token", async (req, res) => {
  try {
    const token = req.cookies.refreshToken;

    if (!token) {
      return res.status(401).json({ message: "No refresh token" });
    }

    const user = await User.findOne({
      "refreshToken.token": token
    });

    if (!user) {
      return res.status(403).json({ message: "Invalid refresh token" });
    }

    // check expiry
    if (user.refreshToken.expiresAt < new Date()) {
      return res.status(403).json({ message: "Refresh token expired" });
    }

    // generate new access token
    const newAccessToken = generateAccessToken(user);

    res.json({ accessToken: newAccessToken });

  } catch (err) {
    res.status(500).json({ message: "Error refreshing token" });
  }
});

router.post("/logout", async (req, res) => {
  try {
    const token = req.cookies.refreshToken;

    const user = await User.findOne({
      "refreshToken.token": token
    });

    if (user) {
      user.refreshToken = null;
      await user.save();
    }

    res.clearCookie("refreshToken");

    res.json({ message: "Logged out successfully" });

  } catch (err) {
    res.status(500).json({ message: "Logout failed" });
  }
});

module.exports = router;