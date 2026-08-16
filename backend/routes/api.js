const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const { authenticateToken, requireAdmin } = require("../middleware/auth");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "supersecretjwtkey";

// Helper to map DB user row to frontend profile model
const mapUser = (row) => ({
  uid: row.id,
  email: row.email,
  displayName: row.display_name,
  phoneNumber: row.phone_number,
  companyName: row.company_name,
  role: row.role,
  sector: row.sector,
  address: row.address,
  photoURL: row.photo_url,
  createdAt: row.created_at
});

// ============================================================================
// 1. AUTHENTICATION ENDPOINTS
// ============================================================================

// POST /api/auth/register - Operator Registration
router.post("/auth/register", async (req, res) => {
  const { username, email, password, phone } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: "Missing required registration parameters." });
  }

  try {
    // Check if user already exists
    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [email.toLowerCase()]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "An account with this email already exists." });
    }

    const id = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(password, 10);
    const displayName = username;
    const phoneNumber = phone || "";
    const companyName = "Enter Company Name";
    const role = "user";
    const sector = "";
    const address = "Enter Address";
    const photoURL = `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`;

    await db.query(
      `INSERT INTO users (id, email, password, display_name, phone_number, company_name, \`role\`, sector, address, photo_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, email.toLowerCase(), passwordHash, displayName, phoneNumber, companyName, role, sector, address, photoURL]
    );

    res.status(201).json({ message: "Registration successful. Access terminal unlocked." });
  } catch (error) {
    console.error("❌ Registration error:", error);
    res.status(500).json({ error: "Database transaction failed during registration." });
  }
});

// POST /api/auth/login - Operator Login
router.post("/auth/login", async (req, res) => {
  const { email, password, isAdmin } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Missing email or password credentials." });
  }

  try {
    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email.toLowerCase()]);
    if (rows.length === 0) {
      return res.status(400).json({ error: "Invalid email credentials or account does not exist." });
    }

    const user = rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(400).json({ error: "Invalid password credentials." });
    }

    // Verify Admin constraints if required
    if (isAdmin && user.role !== "admin") {
      return res.status(403).json({ error: "Access Denied: Only authorized systems administrators can access this terminal." });
    }

    const tokenPayload = { id: user.id, email: user.email, role: user.role };
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: "7d" });

    res.status(200).json({
      token,
      user: mapUser(user)
    });
  } catch (error) {
    console.error("❌ Login error:", error);
    res.status(500).json({ error: "Database lookup failed during authentication." });
  }
});

// GET /api/auth/me - Retrieve current user details from JWT token
router.get("/auth/me", authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "User profile not found." });
    }
    res.status(200).json({ user: mapUser(rows[0]) });
  } catch (error) {
    console.error("❌ Get user error:", error);
    res.status(500).json({ error: "Failed to query database for user profile." });
  }
});

// PUT /api/auth/sector - Update operator active sector mapping
router.put("/auth/sector", authenticateToken, async (req, res) => {
  const { sector } = req.body;

  try {
    await db.query("UPDATE users SET sector = ? WHERE id = ?", [sector || "", req.user.id]);
    res.status(200).json({ message: "Active sector mapping updated successfully." });
  } catch (error) {
    console.error("❌ Sector update error:", error);
    res.status(500).json({ error: "Failed to update sector mapping in database." });
  }
});

// PUT /api/auth/profile - Update operator profile variables
router.put("/auth/profile", authenticateToken, async (req, res) => {
  const { displayName, phoneNumber, companyName, address, photoURL } = req.body;

  try {
    // Build update dynamically
    const updates = [];
    const params = [];

    if (displayName !== undefined) { updates.push("display_name = ?"); params.push(displayName); }
    if (phoneNumber !== undefined) { updates.push("phone_number = ?"); params.push(phoneNumber); }
    if (companyName !== undefined) { updates.push("company_name = ?"); params.push(companyName); }
    if (address !== undefined) { updates.push("address = ?"); params.push(address); }
    if (photoURL !== undefined) { updates.push("photo_url = ?"); params.push(photoURL); }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No profile attributes provided for update." });
    }

    params.push(req.user.id);
    await db.query(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, params);

    // Fetch updated user
    const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [req.user.id]);
    res.status(200).json({ user: mapUser(rows[0]) });
  } catch (error) {
    console.error("❌ Profile update error:", error);
    res.status(500).json({ error: "Failed to update user profile in database." });
  }
});

// ============================================================================
// 2. SECTOR TELEMETRY (METRICS) ENDPOINTS
// ============================================================================

// GET /api/metrics - Get all sector metrics
router.get("/metrics", authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM metrics");
    
    // Format rows so that chart_data is returned as a JSON array instead of raw string
    const formatted = rows.map(row => ({
      sector: row.sector,
      total_devices: row.total_devices,
      active_systems: row.active_systems,
      ai_risk_score: row.ai_risk_score,
      energy_consumption: row.energy_consumption,
      detected_anomalies: row.detected_anomalies,
      system_health: row.system_health,
      temperature: parseFloat(row.temperature),
      voltage: parseFloat(row.voltage),
      chart_data: typeof row.chart_data === "string" ? JSON.parse(row.chart_data) : row.chart_data,
      updated_at: row.updated_at
    }));

    res.status(200).json(formatted);
  } catch (error) {
    console.error("❌ Get metrics error:", error);
    res.status(500).json({ error: "Failed to load telemetry metrics." });
  }
});

// PUT /api/metrics/:sector - Update telemetry metrics for a sector
router.put("/metrics/:sector", authenticateToken, async (req, res) => {
  const { sector } = req.params;
  const {
    total_devices,
    active_systems,
    ai_risk_score,
    energy_consumption,
    detected_anomalies,
    system_health,
    temperature,
    voltage,
    chart_data
  } = req.body;

  try {
    // Dynamically build parameters to update
    const updates = [];
    const params = [];

    if (total_devices !== undefined) { updates.push("total_devices = ?"); params.push(total_devices); }
    if (active_systems !== undefined) { updates.push("active_systems = ?"); params.push(active_systems); }
    if (ai_risk_score !== undefined) { updates.push("ai_risk_score = ?"); params.push(ai_risk_score); }
    if (energy_consumption !== undefined) { updates.push("energy_consumption = ?"); params.push(energy_consumption); }
    if (detected_anomalies !== undefined) { updates.push("detected_anomalies = ?"); params.push(detected_anomalies); }
    if (system_health !== undefined) { updates.push("system_health = ?"); params.push(system_health); }
    if (temperature !== undefined) { updates.push("temperature = ?"); params.push(temperature); }
    if (voltage !== undefined) { updates.push("voltage = ?"); params.push(voltage); }
    if (chart_data !== undefined) {
      updates.push("chart_data = ?");
      params.push(typeof chart_data === "object" ? JSON.stringify(chart_data) : chart_data);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No telemetry metrics provided for update." });
    }

    params.push(sector);
    await db.query(`UPDATE metrics SET ${updates.join(", ")} WHERE sector = ?`, params);

    res.status(200).json({ message: `Sector metrics for "${sector}" updated successfully.` });
  } catch (error) {
    console.error("❌ Update metrics error:", error);
    res.status(500).json({ error: "Failed to update telemetry metrics." });
  }
});

// ============================================================================
// 3. ALERTS ENDPOINTS
// ============================================================================

// GET /api/alerts - Get all alerts ordered by timestamp desc
router.get("/alerts", authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM alerts ORDER BY timestamp DESC");
    res.status(200).json(rows);
  } catch (error) {
    console.error("❌ Get alerts error:", error);
    res.status(500).json({ error: "Failed to load telemetry alerts." });
  }
});

// POST /api/alerts - Insert a new alert
router.post("/alerts", authenticateToken, async (req, res) => {
  const { id_code, sector, system, message, type, status } = req.body;

  if (!id_code || !sector || !system || !message) {
    return res.status(400).json({ error: "Missing required alert parameters." });
  }

  const id = crypto.randomUUID();
  const alertType = type || "warning";
  const alertStatus = status || "active";
  const userId = req.user.id; // Mark operator trigger

  try {
    await db.query(
      `INSERT INTO alerts (id, id_code, sector, \`system\`, message, \`type\`, \`timestamp\`, \`status\`, user_id)
       VALUES (?, ?, ?, ?, ?, ?, NOW(), ?, ?)`,
      [id, id_code, sector, system, message, alertType, alertStatus, userId]
    );

    const [rows] = await db.query("SELECT * FROM alerts WHERE id = ?", [id]);
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error("❌ Insert alert error:", error);
    res.status(500).json({ error: "Failed to log telemetry alert." });
  }
});

// PUT /api/alerts/:id - Acknowledge alert
router.put("/alerts/:id", authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: "Missing alert status updates." });
  }

  try {
    await db.query("UPDATE alerts SET `status` = ? WHERE id = ?", [status, id]);
    const [rows] = await db.query("SELECT * FROM alerts WHERE id = ?", [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: "Alert not found." });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.error("❌ Update alert error:", error);
    res.status(500).json({ error: "Failed to update alert status." });
  }
});

// DELETE /api/alerts/:id - Purge alert (Admin Only)
router.delete("/alerts/:id", authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query("SELECT id FROM alerts WHERE id = ?", [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Alert not found." });
    }

    await db.query("DELETE FROM alerts WHERE id = ?", [id]);
    res.status(200).json({ message: "Alert purged from ledger." });
  } catch (error) {
    console.error("❌ Delete alert error:", error);
    res.status(500).json({ error: "Failed to delete alert record." });
  }
});

// ============================================================================
// 4. ADMINISTRATIVE ENDPOINTS (ADMIN CORE TERMINAL)
// ============================================================================

// GET /api/users - Get all profiles (Authenticated Users)
router.get("/users", authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM users ORDER BY created_at DESC");
    const mapped = rows.map(mapUser);
    res.status(200).json(mapped);
  } catch (error) {
    console.error("❌ Get all users error:", error);
    res.status(500).json({ error: "Failed to fetch operator profiles registry." });
  }
});

// DELETE /api/users/:uid - Delete user profile (Admin Only)
router.delete("/users/:uid", authenticateToken, requireAdmin, async (req, res) => {
  const { uid } = req.params;

  if (uid === req.user.id) {
    return res.status(400).json({ error: "Operator cannot delete their own active session." });
  }

  try {
    const [rows] = await db.query("SELECT id FROM users WHERE id = ?", [uid]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Operator profile record not found." });
    }

    await db.query("DELETE FROM users WHERE id = ?", [uid]);
    res.status(200).json({ message: "Operator profile deleted successfully." });
  } catch (error) {
    console.error("❌ Delete user error:", error);
    res.status(500).json({ error: "Failed to remove operator profile record from database." });
  }
});

module.exports = router;
