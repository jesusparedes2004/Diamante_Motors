const { Pool } = require('pg');
const fs = require('fs');

const pool = new Pool({
  user: 'postgres',
  password: 'Zeuschela1',
  host: 'localhost',
  port: 5432,
  database: 'Diamante Motors'
});

async function runMigration() {
  const client = await pool.connect();
  
  try {
    console.log('\n🔄 Ejecutando migración 004_inventario.sql...\n');
    
    // Leer archivo de migración
    const sql = fs.readFileSync('./src/migrations/004_inventario.sql', 'utf8');
    
    // Ejecutar migración
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    
    console.log('✅ Migración ejecutada exitosamente\n');
    
    // Verificar tablas creadas
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('proveedor', 'inventario', 'movimiento_inventario')
      ORDER BY table_name
    `);
    
    console.log('📋 Tablas creadas:');
    result.rows.forEach(row => console.log(`  - ${row.table_name}`));
    
    // Verificar datos de prueba
    const count = await client.query('SELECT COUNT(*) FROM inventario');
    console.log(`\n📦 Piezas en inventario: ${count.rows[0].count}`);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error al ejecutar migración:', error.message);
    console.error('\nDetalles:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration();
