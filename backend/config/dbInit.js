const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

async function initDatabase() {
  console.log("🛠️ Starting MySQL Database Initialization...");

  const host = process.env.DB_HOST || "localhost";
  const user = process.env.DB_USER || "root";
  const password = process.env.DB_PASSWORD || "";
  const database = process.env.DB_NAME || "infrasense_db";

  // 1. Establish initial connection to MySQL without specifying database
  let connection;
  try {
    connection = await mysql.createConnection({ host, user, password, multipleStatements: true });
    console.log("⚡ Connected to MySQL Server at", host);
  } catch (err) {
    console.error("❌ Failed to connect to MySQL Server:", err.message);
    process.exit(1);
  }

  // 2. Create database if not exists
  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\`;`);
    console.log(`✅ Database "${database}" verified/created.`);
    await connection.changeUser({ database });
  } catch (err) {
    console.error("❌ Failed to create/switch database:", err.message);
    await connection.end();
    process.exit(1);
  }

  // 3. Read and execute schema.sql
  try {
    const schemaPath = path.resolve(__dirname, "../../database/schema.sql");
    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    await connection.query(schemaSql);
    console.log("✅ Database schema tables created successfully.");
  } catch (err) {
    console.error("❌ Failed to execute schema.sql:", err.message);
    await connection.end();
    process.exit(1);
  }

  // 4. Seed default Users (Bcrypt Hashed Passwords)
  try {
    const adminId = "e5fa926a-932d-4bfb-b461-12ecb8417cd9";
    const userId = "d1b54a32-9cb4-49c7-a4b5-829b4e78a6ff";

    const adminHash = await bcrypt.hash("admin123", 10);
    const userHash = await bcrypt.hash("user123", 10);

    // Check if admin already exists
    const [existingUsers] = await connection.query("SELECT id FROM users WHERE email IN ('admin@infrasense.ai', 'user@infrasense.ai')");
    
    if (existingUsers.length < 2) {
      // Clear old defaults if partial to avoid duplicates
      await connection.query("DELETE FROM users WHERE email IN ('admin@infrasense.ai', 'user@infrasense.ai')");
      
      const insertUserSql = `
        INSERT INTO users (id, email, password, display_name, phone_number, company_name, \`role\`, sector, address, photo_url)
        VALUES 
        (?, 'admin@infrasense.ai', ?, 'Admin Controller', '+1 (555) 019-9000', 'InfraSense Global', 'admin', '', 'HQ Command Center, Sector 7G', 'https://api.dicebear.com/7.x/bottts/svg?seed=admin'),
        (?, 'user@infrasense.ai', ?, 'Alex Rivera', '+1 (555) 014-3021', 'Apex Manufacturing Inc.', 'user', '', 'Building B4, Tech Park East', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex')
      `;
      await connection.query(insertUserSql, [adminId, adminHash, userId, userHash]);
      console.log("✅ Seeded default accounts: admin@infrasense.ai and user@infrasense.ai");
    } else {
      console.log("ℹ️ Default accounts already exist, skipping user seeding.");
    }
  } catch (err) {
    console.error("❌ Failed to seed default users:", err.message);
  }

  // 5. Seed Metrics
  try {
    const [existingMetrics] = await connection.query("SELECT sector FROM metrics");
    if (existingMetrics.length === 0) {
      const industrialChart = JSON.stringify([
        { name: "Mon", risk: 25, energy: 890, health: 98, voltage: 412.5, anomalies: 1, temperature: 65 },
        { name: "Tue", risk: 32, energy: 940, health: 95, voltage: 414.8, anomalies: 2, temperature: 68 },
        { name: "Wed", risk: 20, energy: 910, health: 97, voltage: 416.1, anomalies: 0, temperature: 63 },
        { name: "Thu", risk: 58, energy: 965, health: 91, voltage: 410.2, anomalies: 5, temperature: 78 },
        { name: "Fri", risk: 42, energy: 930, health: 94, voltage: 413.6, anomalies: 3, temperature: 70 },
        { name: "Sat", risk: 28, energy: 880, health: 96, voltage: 415.4, anomalies: 1, temperature: 66 },
        { name: "Sun", risk: 34, energy: 924, health: 96, voltage: 415.2, anomalies: 3, temperature: 68 }
      ]);

      const institutionalChart = JSON.stringify([
        { name: "Mon", risk: 10, energy: 240, health: 99, voltage: 230.5, anomalies: 0, temperature: 22 },
        { name: "Tue", risk: 15, energy: 255, health: 98, voltage: 229.8, anomalies: 0, temperature: 23 },
        { name: "Wed", risk: 11, energy: 235, health: 99, voltage: 230.2, anomalies: 0, temperature: 21 },
        { name: "Thu", risk: 14, energy: 260, health: 99, voltage: 231.1, anomalies: 0, temperature: 23 },
        { name: "Fri", risk: 12, energy: 250, health: 99, voltage: 230.6, anomalies: 0, temperature: 22 },
        { name: "Sat", risk: 8, energy: 210, health: 100, voltage: 230.4, anomalies: 0, temperature: 21 },
        { name: "Sun", risk: 12, energy: 248, health: 99, voltage: 230.1, anomalies: 0, temperature: 22 }
      ]);

      const hospitalChart = JSON.stringify([
        { name: "Mon", risk: 20, energy: 490, health: 95, voltage: 229.1, anomalies: 1, temperature: 18 },
        { name: "Tue", risk: 25, energy: 530, health: 94, voltage: 228.5, anomalies: 2, temperature: 20 },
        { name: "Wed", risk: 18, energy: 505, health: 96, voltage: 229.0, anomalies: 0, temperature: 19 },
        { name: "Thu", risk: 35, energy: 540, health: 92, voltage: 227.4, anomalies: 3, temperature: 22 },
        { name: "Fri", risk: 30, energy: 520, health: 93, voltage: 228.1, anomalies: 2, temperature: 21 },
        { name: "Sat", risk: 22, energy: 485, health: 95, voltage: 228.6, anomalies: 1, temperature: 18 },
        { name: "Sun", risk: 28, energy: 512, health: 94, voltage: 228.4, anomalies: 1, temperature: 20 }
      ]);

      const residentialChart = JSON.stringify([
        { name: "Mon", risk: 15, energy: 1420, health: 98, voltage: 481.5, anomalies: 1, temperature: 39 },
        { name: "Tue", risk: 22, energy: 1490, health: 97, voltage: 479.2, anomalies: 2, temperature: 43 },
        { name: "Wed", risk: 14, energy: 1460, health: 99, voltage: 480.4, anomalies: 0, temperature: 41 },
        { name: "Thu", risk: 30, energy: 1510, health: 95, voltage: 478.1, anomalies: 3, temperature: 46 },
        { name: "Fri", risk: 25, energy: 1475, health: 96, voltage: 479.9, anomalies: 2, temperature: 44 },
        { name: "Sat", risk: 12, energy: 1390, health: 99, voltage: 480.8, anomalies: 0, temperature: 40 },
        { name: "Sun", risk: 18, energy: 1480, health: 98, voltage: 480.6, anomalies: 1, temperature: 42 }
      ]);

      const governmentChart = JSON.stringify([
        { name: "Mon", risk: 12, energy: 4700, health: 99, voltage: 11.0, anomalies: 0, temperature: 28 },
        { name: "Tue", risk: 15, energy: 4800, health: 98, voltage: 11.1, anomalies: 0, temperature: 29 },
        { name: "Wed", risk: 18, energy: 4900, health: 98, voltage: 10.9, anomalies: 0, temperature: 28 },
        { name: "Thu", risk: 25, energy: 4750, health: 97, voltage: 11.0, anomalies: 1, temperature: 27 },
        { name: "Fri", risk: 30, energy: 4850, health: 96, voltage: 10.8, anomalies: 1, temperature: 26 },
        { name: "Sat", risk: 20, energy: 4600, health: 99, voltage: 11.0, anomalies: 0, temperature: 29 },
        { name: "Sun", risk: 15, energy: 4850, health: 98, voltage: 11.0, anomalies: 0, temperature: 28 }
      ]);

      const insertMetricsSql = `
        INSERT INTO metrics (sector, total_devices, active_systems, ai_risk_score, energy_consumption, detected_anomalies, system_health, temperature, voltage, chart_data)
        VALUES 
        ('Industrial Sector', 148, 142, 34, 924, 3, 96, 68.5, 415.2, ?),
        ('Institutional Sector', 320, 312, 12, 248, 0, 99, 22.4, 230.1, ?),
        ('Hospital Sector', 1890, 1854, 28, 512, 1, 94, 19.8, 228.4, ?),
        ('Residential Sector', 450, 446, 18, 1480, 1, 98, 42.1, 480.6, ?),
        ('Government Sector', 840, 832, 15, 4850, 0, 98, 28.5, 11.0, ?)
      `;
      await connection.query(insertMetricsSql, [industrialChart, institutionalChart, hospitalChart, residentialChart, governmentChart]);
      console.log("✅ Seeded sector metrics telemetry.");
    } else {
      console.log("ℹ️ Metrics already seeded.");
    }
  } catch (err) {
    console.error("❌ Failed to seed metrics:", err.message);
  }

  // 6. Seed Alerts
  try {
    const [existingAlerts] = await connection.query("SELECT id FROM alerts");
    if (existingAlerts.length === 0) {
      const alertId1 = "8092f26a-932d-4bfb-b461-12ecb8417cd9";
      const alertId2 = "4211f26a-932d-4bfb-b461-12ecb8417cd9";
      const alertId3 = "7119f26a-932d-4bfb-b461-12ecb8417cd9";

      const insertAlertsSql = `
        INSERT INTO alerts (id, id_code, sector, \`system\`, message, \`type\`, \`timestamp\`, \`status\`)
        VALUES 
        (?, 'ALT-8092', 'Industrial Sector', 'Cooling Compressor 3B', 'Primary motor temperature exceeded threshold (82.4°C / 75°C)', 'critical', DATE_SUB(NOW(), INTERVAL 15 MINUTE), 'active'),
        (?, 'ALT-4211', 'Residential Sector', 'Solar Inverter Array 4', 'Voltage spike detected in Phase B (254V). Auto-throttling active.', 'warning', DATE_SUB(NOW(), INTERVAL 45 MINUTE), 'active'),
        (?, 'ALT-7119', 'Hospital Sector', 'Main Aqueduct Valve #12', 'Pressure drops below 2.1 Bar. AI predicted pipeline seal wear.', 'warning', DATE_SUB(NOW(), INTERVAL 2 HOUR), 'acknowledged')
      `;
      await connection.query(insertAlertsSql, [alertId1, alertId2, alertId3]);
      console.log("✅ Seeded initial alerts.");
    } else {
      console.log("ℹ️ Alerts already seeded.");
    }
  } catch (err) {
    console.error("❌ Failed to seed alerts:", err.message);
  }

  await connection.end();
  console.log("🏁 MySQL Database seeding finished.");
}

// Execute if run directly
if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch(err => {
      console.error("Fatal initialization error:", err);
      process.exit(1);
    });
}

module.exports = initDatabase;
