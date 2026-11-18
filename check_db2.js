require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({
  host: process.env.DB_HOST, port: process.env.DB_PORT,
  database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
});

async function main() {
  const tablas = ['orden_servicio','tecnico','cliente','vehiculo','usuario','asignacion','cita'];
  for (const t of tablas) {
    const r = await pool.query(
      `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = $1 ORDER BY ordinal_position`, [t]
    );
    console.log(`\n=== ${t.toUpperCase()} ===`);
    if (r.rows.length === 0) console.log('  (sin columnas o no existe)');
    r.rows.forEach(row => console.log(`  ${row.column_name} - ${row.data_type}`));
  }
  await pool.end();
}
main().catch(e => { console.error(e.message); pool.end(); });
