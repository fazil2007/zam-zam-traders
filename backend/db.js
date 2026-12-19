const mysql = require("mysql2");
require("dotenv").config();

// Only a loopback test database may run without TLS.
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 4000,
  ssl: process.env.NODE_ENV === "test" && process.env.DB_HOST === "127.0.0.1"
    ? undefined : { rejectUnauthorized: true, verifyIdentity: true },
  dateStrings: ["DATE"],
  connectionLimit: 10,
  waitForConnections: true,
  queueLimit: 200,
});

module.exports = pool;
