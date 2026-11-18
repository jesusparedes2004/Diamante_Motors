const { Pool } = require('pg');
const fs = require('fs');

const pool = new Pool({
  user: 'postgres',
  password: 'Zeuschela1',
  host: 'localhost',
  port: 5432,
  database: 'Diamante Motors'
});

async function resetInventario() {
  const client = await pool.connect();
  
  try {
    console.log('\n⚠️  ADVERTENCIA: Se eliminarán las tablas de inventario existentes\n');
    
    await client.query('BEGIN');
    
    // Eliminar tablas en orden correcto (por dependencias)
    console.log('🗑️  Eliminando tablas antiguas...');
    await client.query('DROP TABLE IF EXISTS movimiento_inventario CASCADE');
    await client.query('DROP TABLE IF EXISTS inventario CASCADE');
    await client.query('DROP TABLE IF EXISTS proveedor CASCADE');
    await client.query('DROP FUNCTION IF EXISTS actualizar_stock_inventario() CASCADE');
    console.log('✅ Tablas eliminadas\n');
    
    // Leer y ejecutar migración
    console.log('📝 Ejecutando migración 004_inventario.sql...');
    const sql = fs.readFileSync('./src/migrations/004_inventario.sql', 'utf8');
    await client.query(sql);
    console.log('✅ Migración ejecutada\n');
    
    await client.query('COMMIT');
    
    // Verificar resultado
    const proveedores = await client.query('SELECT COUNT(*) FROM proveedor');
    const piezas = await client.query('SELECT COUNT(*) FROM inventario');
    const movimientos = await client.query('SELECT COUNT(*) FROM movimiento_inventario');
    
    console.log('📊 Resultado:');
    console.log(`  - Proveedores: ${proveedores.rows[0].count}`);
    console.log(`  - Piezas: ${piezas.rows[0].count}`);
    console.log(`  - Movimientos: ${movimientos.rows[0].count}`);
    console.log('\n✅ Base de datos lista para usar\n');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

resetInventario();
