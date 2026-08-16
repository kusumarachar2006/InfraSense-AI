const express = require("express");
const cors = require("cors");
const path = require("path");
const apiRouter = require("./routes/api");
require("dotenv").config({ path: path.resolve(__dirname, "./.env") });

const app = express();
const PORT = process.env.PORT || 5001;

// CORS configuration - Allow all origins for dev/testing ease
app.use(cors());
app.use(express.json());

// Bind API Routing Layer
app.use("/api", apiRouter);

// Base Health Check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    message: "InfraSense AI Core API backend is fully operational.",
    timestamp: new Date().toISOString()
  });
});

// Centralized error handling middleware
app.use((err, req, res, next) => {
  console.error("❌ Express Server Exception caught:", err.stack);
  res.status(500).json({ error: "An unexpected backend error occurred." });
});

// Spin up application listener
app.listen(PORT, () => {
  console.log(`🚀 InfraSense AI Backend running at http://localhost:${PORT}`);
});
