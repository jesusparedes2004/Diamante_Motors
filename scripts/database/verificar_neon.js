require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function main() {
  try {
    // Verificar conexión
    const now = await pool.query('SELECT NOW() as hora, current_database() as db');
    console.log('✅ Conectado a:', now.rows[0].db, '|', now.rows[0].hora);

    // Listar tablas
    const tablas = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('\n📋 Tablas en Neon (' + tablas.rows.length + '):');
    tablas.rows.forEach(t => console.log('  -', t.table_name));

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await pool.end();
  }
}

main();
