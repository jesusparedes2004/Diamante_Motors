// Script para ver estructura de orden_servicio
const pool = require('../src/config/db');

async function verEstructura() {
  try {
    console.log('\n=== ESTRUCTURA DE TABLA ORDEN_SERVICIO ===\n');
    
    const columnas = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'orden_servicio'
      ORDER BY ordinal_position
    `);
    
    console.log('Columnas disponibles:');
    columnas.rows.forEach(col => {
      console.log(`  - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
    });
    
    console.log('\n=== PRIMERAS 5 ÓRDENES ===\n');
    
    const ordenes = await pool.query('SELECT * FROM orden_servicio LIMIT 5');
    
    if (ordenes.rows.length > 0) {
      console.log('Primera orden (todas las columnas):');
      console.log(JSON.stringify(ordenes.rows[0], null, 2));
      
      console.log(`\nTotal órdenes en BD: ${(await pool.query('SELECT COUNT(*) FROM orden_servicio')).rows[0].count}`);
    } else {
      console.log('No hay órdenes en la base de datos');
    }
    
    console.log('\n=== TÉCNICOS Y SUS ÓRDENES ===\n');
    
    const tecnicos = await pool.query('SELECT id, nombre FROM tecnico WHERE activo = true');
    
    for (const tec of tecnicos.rows) {
      const count = await pool.query('SELECT COUNT(*) FROM orden_servicio WHERE tecnico_asignado = $1', [tec.id]);
      console.log(`${tec.nombre} (ID: ${tec.id}) - ${count.rows[0].count} órdenes`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

verEstructura();
