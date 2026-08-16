const mysql = require("mysql2/promise");
require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "infrasense_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true // Required for running schema.sql scripts
};

const pool = mysql.createPool(dbConfig);

// Helper to test connectivity on start
pool.getConnection()
  .then(conn => {
    console.log("⚡ MySQL Pool connected successfully to database:", dbConfig.database);
    conn.release();
  })
  .catch(err => {
    console.error("❌ MySQL Connection Failed:", err.message);
  });

module.exports = pool;
