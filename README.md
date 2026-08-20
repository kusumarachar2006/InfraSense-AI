# InfraSense AI - Complete Enterprise Command Center

> **Predict. Detect. Prevent.**

InfraSense AI is a state-of-the-art, glassmorphic cyberpunk command-center web application designed to monitor complex facilities, track continuous sensory telemetry, predict failure modes, and isolate critical anomalies in real time.

This repository hosts the complete consolidated codebase, migrating from direct cloud client integration (Supabase) to a self-hosted **Node.js/Express Backend** with a local **MySQL Database**.

---

## 🚀 One-Click Cloud Deployment

You can deploy the entire stack instantly using these automated badges:

### 1. Frontend (React/Vite)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkusumarachar2006%2FInfraSense-AI&root-directory=frontend&env=VITE_USE_MYSQL,VITE_API_URL)

### 2. Backend & MySQL Database (Railway)
[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new?template=https%3A%2F%2Fgithub.com%2Fkusumarachar2006%2FInfraSense-AI)

---

## 🏗️ Repository Architecture

The project is structured into modular layers:

```
/ (Root)
├── frontend/             # React 19 / Vite frontend dashboard & modules
├── backend/              # Node.js Express server REST API (MySQL bridge)
├── database/             # MySQL schema definitions & legacy PG backup
├── dataset/              # Telemetry simulation CSV files
├── ai/                   # Trained Random Forest classifiers/regressors (.joblib)
├── README.md             # Unified build/run documentation
├── .gitignore            # Clean root-level Git ignore settings
└── LICENSE               # MIT License
```

---

## ⚡ Quick Start Guide

### 1. Database Setup (MySQL)
1. Ensure your local MySQL server is active.
2. Configure your MySQL credentials in `backend/.env` (see backend setup below).
3. Initialize tables and seed dataset baselines by running:
   ```bash
   cd backend
   npm run init-db
   ```
   This will run `database/schema.sql` and populate the seed metrics, initial alerts ledger, and default accounts (`admin@infrasense.ai` / `user@infrasense.ai`).

### 2. Backend Server Setup (Node.js/Express)
1. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Configure settings inside `backend/.env` (use `.env.example` as a template):
   ```env
   PORT=5001
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=infrasense_db
   JWT_SECRET=use_a_strong_random_secret_key
   ```
3. Boot the development server:
   ```bash
   npm start
   ```
   The backend API will run at `http://localhost:5001`.

### 3. Frontend Dashboard Setup (React/Vite)
1. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Configure settings inside `frontend/.env` (use `.env.example` as a template):
   ```env
   # Set to true to route authentication & data sync to your Node API + MySQL
   VITE_USE_MYSQL=true
   VITE_API_URL=http://localhost:5001
   ```
3. Launch development environment:
   ```bash
   npm run dev
   ```
   The application will host the interface at `http://localhost:5173`.
4. Compile production build:
   ```bash
   npm run build
   ```

---

## 💻 Default Login Credentials
Use these pre-seeded logins when running in Online Database Mode (`VITE_USE_MYSQL=true`):
* **Systems Administrator**:
  * Email: `admin@infrasense.ai`
  * Password: `admin123`
* **Facility Operator**:
  * Email: `user@infrasense.ai`
  * Password: `user123`

---

## 🛠️ Operational Features (The 4 Sectors)
* **Industrial Sector**: "Heavy Machinery Thermal & Rotational Telemetry" - motor temperatures, compressor values, and vibration spikes.
* **Institutional Sector**: "Smart University HVAC Carbon & Thermal Efficiency" - chilled-water flows, server room loads, and airflow optimization.
* **Residential Sector**: "Smart Residential Electrical Usage & Power Theft" - grid telemetry, EV fast chargers, appliance signatures, and power diversion indicators.
* **Hospital Sector**: "AI Smart Hospital Monitoring & Anomaly Detection" - patient ICU bed logs, ventilator pressures, biosignal vitals, and deterioration indicators.

All sectors run client-side mathematical representations of trained Random Forest classifiers and regressors loaded dynamically from continuous CSV data streams.
