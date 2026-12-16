// Script para ver la estructura de la tabla usuario en BD LOCAL
const pool = require('../src/config/db');

async function verEstructura() {
  try {
    console.log('\n=== ESTRUCTURA DE TABLA USUARIO (BD LOCAL) ===\n');
    
    // Ver columnas de la tabla usuario
    const queryColumnas = `
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'usuario'
      ORDER BY ordinal_position
    `;
    
    const result = await pool.query(queryColumnas);
    
    console.log('Columnas disponibles:\n');
    result.rows.forEach(col => {
      console.log(`  - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
    });
    
    console.log('\n=== TÉCNICOS EN BD LOCAL ===\n');
    
    // Ver todos los técnicos (sin asumir nombres de columnas)
    const queryTecnicos = `
      SELECT *
      FROM usuario u
      WHERE u.rol_id = 5
    `;
    
    const tecnicos = await pool.query(queryTecnicos);
    
    console.log(`Total técnicos con rol_id = 5: ${tecnicos.rows.length}\n`);
    
    if (tecnicos.rows.length > 0) {
      console.log('Primer técnico (todas las columnas):');
      console.log(JSON.stringify(tecnicos.rows[0], null, 2));
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

verEstructura();
