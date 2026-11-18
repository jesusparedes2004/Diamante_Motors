require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function main() {
  // Tablas
  const tablas = await pool.query(`
    SELECT table_name FROM information_schema.tables 
    WHERE table_schema = 'public' ORDER BY table_name
  `);
  console.log('=== TABLAS ===');
  tablas.rows.forEach(r => console.log(r.table_name));

  // Columnas de orden_servicio
  const cols = await pool.query(`
    SELECT column_name, data_type FROM information_schema.columns
    WHERE table_name = 'orden_servicio' ORDER BY ordinal_position
  `);
  console.log('\n=== COLUMNAS orden_servicio ===');
  cols.rows.forEach(r => console.log(r.column_name, '-', r.data_type));

  // Columnas de tecnico
  const colsTec = await pool.query(`
    SELECT column_name, data_type FROM information_schema.columns
    WHERE table_name = 'tecnico' ORDER BY ordinal_position
  `);
  console.log('\n=== COLUMNAS tecnico ===');
  colsTec.rows.forEach(r => console.log(r.column_name, '-', r.data_type));

  // Columnas de cliente
  const colsCli = await pool.query(`
    SELECT column_name, data_type FROM information_schema.columns
    WHERE table_name = 'cliente' ORDER BY ordinal_position
  `);
  console.log('\n=== COLUMNAS cliente ===');
  colsCli.rows.forEach(r => console.log(r.column_name, '-', r.data_type));

  // Columnas de vehiculo
  const colsVeh = await pool.query(`
    SELECT column_name, data_type FROM information_schema.columns
    WHERE table_name = 'vehiculo' ORDER BY ordinal_position
  `);
  console.log('\n=== COLUMNAS vehiculo ===');
  colsVeh.rows.forEach(r => console.log(r.column_name, '-', r.data_type));

  await pool.end();
}

main().catch(e => { console.error(e.message); pool.end(); });
