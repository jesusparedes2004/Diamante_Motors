require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function verIngresos() {
  try {
    const res = await pool.query('SELECT id_ingreso, estado_taller, observaciones FROM ingreso');
    console.log('Ingresos en Neon:', res.rows);
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await pool.end();
  }
}

verIngresos();
