require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function checkSchema() {
  try {
    const res = await pool.query(`
      SELECT column_name, data_type, character_maximum_length 
      FROM information_schema.columns 
      WHERE table_name = 'ingreso'
    `);
    console.log('Columnas de ingreso:', res.rows);

    const checkRes = await pool.query(`
      SELECT constraint_name, check_clause 
      FROM information_schema.check_constraints cc 
      JOIN information_schema.table_constraints tc USING (constraint_name) 
      WHERE tc.table_name = 'ingreso'
    `);
    console.log('Restricciones CHECK:', checkRes.rows);
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await pool.end();
  }
}

checkSchema();
