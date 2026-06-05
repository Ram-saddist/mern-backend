const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

// ✅ PROTECT → verifies token
const protect = async (req, res, next) => {
  try {
    let token;

    // 1. Get token
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    // 2. No token
    if (!token) {
      return res.status(401).json({
        message: "No token, authorization denied",
      });
    }

    // 3. Verify token
    const decoded = jwt.verify(token, process.env.JWT_TOKEN);

    // 4. Find user
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "User not found",
      });
    }

    // 5. Attach user
    req.user = user;

    next();
  } catch (err) {
    console.log("Auth Error:", err.message);

    return res.status(401).json({
      message: "Token is not valid or expired",
    });
  }
};

// ✅ ROLE AUTHORIZATION (ADMIN / USER)
const authorizeRole = (...roles) => {
  return (req, res, next) => {
    // req.user comes from protect middleware
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied: insufficient permissions",
      });
    }
    next();
  };
};

module.exports = { protect, authorizeRole };