const jwt = require("jsonwebtoken");
require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });

const JWT_SECRET = process.env.JWT_SECRET || "supersecretjwtkey";

function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ error: "Access denied. Authentication token missing." });
  }

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
    next();
  } catch (error) {
    res.status(403).json({ error: "Invalid or expired authentication token." });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: "Access denied. Unauthenticated user." });
  }
  
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Access denied. Operator role is insufficient." });
  }
  
  next();
}

module.exports = { authenticateToken, requireAdmin };
