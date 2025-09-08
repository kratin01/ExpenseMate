import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import errorHandler from "./middlewares/errorHandler.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import receiptRoutes from "./routes/receiptRoutes.js";

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Test route
app.get("/", (req, res) => {
  res.status(200).send("XpenseMate API is running...");
});

// API routes
app.use("/auth", authRoutes);
app.use("/transactions", transactionRoutes);
app.use("/receipts", receiptRoutes);

// Error handler
app.use(errorHandler);

// Export the app for Vercel
export default app;
