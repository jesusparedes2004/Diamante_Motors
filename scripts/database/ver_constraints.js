const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'Diamante Motors',
  user: 'postgres',
  password: 'Zeuschela1'
});

async function verificarConstraints() {
  try {
    const result = await pool.query(`
      SELECT 
        conname, 
        pg_get_constraintdef(oid) as definition
      FROM pg_constraint 
      WHERE conrelid = 'usuario'::regclass 
      AND contype = 'c'
    `);
    console.log('📋 Restricciones CHECK en tabla usuario:');
    console.table(result.rows);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

verificarConstraints();
