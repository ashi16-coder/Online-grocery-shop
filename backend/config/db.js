const mysql = require('mysql2/promise');

const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST);

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: 'Z',
  allowPublicKeyRetrieval: isLocalHost || process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true'
});

module.exports = pool;
