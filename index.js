require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const connectDB = require("./config/db");

// Routes
const authRoutes = require("./routes/auth.routes");
// later you can add:
// const adminRoutes = require("./routes/admin.routes");
const productRoutes= require("./routes/product.routes")

const app = express();

// ✅ Connect DB
connectDB(app);

// ✅ Middlewares
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true, // IMPORTANT for cookies
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ✅ Routes
app.use("/api/auth", authRoutes);
app.use("/api/product",productRoutes);
// Health check
app.get("/", (req, res) => {
  res.send("API is running...");
});

// ✅ Server start
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});














