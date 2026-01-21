const mysql = require('mysql2');

require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,  // nombre del servicio DB
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  timezone: process.env.DB_TIMEZONE, // UTC+-N para el Pais
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ssl: false,
  connectTimeout: 10000,
  acquireTimeout: 10000 // deshabilita SSL
});

module.exports = pool.promise();
