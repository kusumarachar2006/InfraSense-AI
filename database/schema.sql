-- =======================================================
-- INFRA SENSE AI - MYSQL DATABASE SCHEMA
-- =======================================================

-- Create Users Table (replaces Supabase Auth + Profiles)
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL, -- Hashed with bcrypt
  display_name VARCHAR(255) DEFAULT '',
  phone_number VARCHAR(50) DEFAULT '',
  company_name VARCHAR(255) DEFAULT '',
  `role` VARCHAR(50) DEFAULT 'user', -- 'user' or 'admin'
  sector VARCHAR(100) DEFAULT '',
  address TEXT DEFAULT NULL,
  photo_url TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Metrics Table (Sector Telemetry & History)
CREATE TABLE IF NOT EXISTS metrics (
  sector VARCHAR(100) PRIMARY KEY,
  total_devices INT DEFAULT 0,
  active_systems INT DEFAULT 0,
  ai_risk_score INT DEFAULT 0,
  energy_consumption INT DEFAULT 0,
  detected_anomalies INT DEFAULT 0,
  system_health INT DEFAULT 0,
  temperature DECIMAL(10, 2) DEFAULT 0.00,
  voltage DECIMAL(10, 2) DEFAULT 0.00,
  chart_data JSON DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create Alerts Table (Central HUD Log)
CREATE TABLE IF NOT EXISTS alerts (
  id VARCHAR(36) PRIMARY KEY,
  id_code VARCHAR(50) NOT NULL,
  sector VARCHAR(100) NOT NULL,
  `system` VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  `type` VARCHAR(50) DEFAULT 'warning', -- 'critical', 'warning', 'success'
  `timestamp` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `status` VARCHAR(50) DEFAULT 'active', -- 'active', 'acknowledged'
  user_id VARCHAR(36) DEFAULT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
