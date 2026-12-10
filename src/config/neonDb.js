const { Pool } = require('pg');
require('dotenv').config();

let neonPool = null;

if (process.env.DATABASE_URL) {
  neonPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    client_encoding: 'UTF8'
  });

  neonPool.on('connect', () => {
    console.log('🌐 Conectado a Neon (remoto)');
  });

  neonPool.on('error', (err) => {
    console.error('❌ Error en conexión Neon:', err.message);
  });
} else {
  console.log('⚠️  DATABASE_URL no definida — conexión Neon deshabilitada');
}

module.exports = neonPool;
