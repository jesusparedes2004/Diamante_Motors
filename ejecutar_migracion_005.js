// Script para ejecutar migración 005: orden_pieza
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'Diamante Motors',
  user: 'postgres',
  password: 'Zeuschela1'
});

async function ejecutarMigracion() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Ejecutando migración 005: orden_pieza...\n');
    
    const sql = fs.readFileSync(
      path.join(__dirname, 'src', 'migrations', '005_orden_pieza.sql'),
      'utf8'
    );
    
    await client.query(sql);
    
    console.log('✅ Migración 005 ejecutada exitosamente');
    console.log('📊 Tabla orden_pieza creada');
    console.log('🔗 Relaciones configuradas con orden_servicio e inventario');
    
    // Verificar estructura
    const result = await client.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'orden_pieza'
      ORDER BY ordinal_position;
    `);
    
    console.log('\n📋 Estructura de tabla orden_pieza:');
    console.table(result.rows);
    
  } catch (error) {
    console.error('❌ Error en migración:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

ejecutarMigracion();
