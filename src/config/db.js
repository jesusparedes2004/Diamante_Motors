const { Pool } = require('pg');
require('dotenv').config();

// Base de datos local (principal para tu sistema)
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 5432,
  database: process.env.DB_NAME     || 'Diamante Motors',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
  client_encoding: 'UTF8'
});

pool.on('connect', () => {
  console.log('✅ Conectado a PostgreSQL local (Diamante Motors)');
});

pool.on('error', (err) => {
  console.error('❌ Error en PostgreSQL local:', err.message);
});

module.exports = pool;
