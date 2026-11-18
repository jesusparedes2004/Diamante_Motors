require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({ host: process.env.DB_HOST, port: process.env.DB_PORT, database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD });

async function main() {
  // Ver constraints de orden_servicio
  const constr = await pool.query(`
    SELECT conname, pg_get_constraintdef(oid) as def 
    FROM pg_constraint 
    WHERE conrelid = 'orden_servicio'::regclass
  `);
  console.log('Constraints orden_servicio:');
  constr.rows.forEach(r => console.log(' ', r.conname, ':', r.def));

  // Ver columnas reales de orden_servicio
  const cols = await pool.query(`
    SELECT column_name, data_type, column_default 
    FROM information_schema.columns 
    WHERE table_name = 'orden_servicio' 
    ORDER BY ordinal_position
  `);
  console.log('\nColumnas orden_servicio:');
  cols.rows.forEach(r => console.log(' ', r.column_name, '-', r.data_type, r.column_default ? `(default: ${r.column_default})` : ''));

  // Ver columnas de usuario
  const usr = await pool.query(`
    SELECT column_name, data_type FROM information_schema.columns 
    WHERE table_name = 'usuario' ORDER BY ordinal_position
  `);
  console.log('\nColumnas usuario:');
  usr.rows.forEach(r => console.log(' ', r.column_name, '-', r.data_type));

  await pool.end();
}
main().catch(e => { console.error(e.message); pool.end(); });
