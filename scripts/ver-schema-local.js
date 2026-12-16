const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'diamante_motors',
  password: process.env.DB_PASSWORD || '',
  port: process.env.DB_PORT || 5432
});

async function verSchemaLocal() {
  try {
    console.log('📋 Verificando schema de tu base de datos LOCAL...\n');
    
    // Ver estructura de la tabla usuario
    const columnas = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'usuario' 
      ORDER BY ordinal_position
    `);
    
    console.log('Columnas de la tabla usuario:');
    console.table(columnas.rows);
    
    // Ver técnicos en tu BD local
    const tecnicos = await pool.query(`
      SELECT * FROM usuario 
      WHERE rol = 'tecnico' OR rol = 'Tecnico' OR rol_id = 5
      LIMIT 10
    `);
    
    console.log('\nTécnicos en tu base de datos local:');
    console.table(tecnicos.rows);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

verSchemaLocal();
