// Script para ver estructura de tabla incidencia
const pool = require('../src/config/db');

async function verEstructuraIncidencia() {
  try {
    console.log('\n=== ESTRUCTURA DE TABLA INCIDENCIA ===\n');
    
    const columnas = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'incidencia'
      ORDER BY ordinal_position
    `);
    
    console.log('Columnas disponibles:');
    columnas.rows.forEach(col => {
      console.log(`  - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
    });
    
    console.log('\n=== PRIMERAS INCIDENCIAS ===\n');
    
    const incidencias = await pool.query('SELECT * FROM incidencia LIMIT 5');
    
    if (incidencias.rows.length > 0) {
      console.log('Primera incidencia:');
      console.log(JSON.stringify(incidencias.rows[0], null, 2));
      
      console.log(`\nTotal incidencias en BD: ${(await pool.query('SELECT COUNT(*) FROM incidencia')).rows[0].count}`);
    } else {
      console.log('No hay incidencias en la base de datos');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

verEstructuraIncidencia();
