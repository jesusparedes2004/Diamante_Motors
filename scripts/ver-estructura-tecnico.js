// Script para ver la estructura de la tabla TECNICO
const pool = require('../src/config/db');

async function verEstructuraTecnico() {
  try {
    console.log('\n=== ESTRUCTURA DE TABLA TECNICO ===\n');
    
    const queryColumnas = `
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'tecnico'
      ORDER BY ordinal_position
    `;
    
    const result = await pool.query(queryColumnas);
    
    console.log('Columnas disponibles:\n');
    result.rows.forEach(col => {
      console.log(`  - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
    });
    
    console.log('\n=== TÉCNICOS EN TABLA TECNICO ===\n');
    
    const queryTecnicos = `SELECT * FROM tecnico LIMIT 5`;
    const tecnicos = await pool.query(queryTecnicos);
    
    console.log(`Total técnicos: ${tecnicos.rows.length}\n`);
    
    if (tecnicos.rows.length > 0) {
      console.log('Primeros técnicos:');
      tecnicos.rows.forEach((tec, idx) => {
        console.log(`\n${idx + 1}.`, JSON.stringify(tec, null, 2));
      });
    }
    
    console.log('\n=== RELACIÓN TECNICO <-> USUARIO ===\n');
    
    const queryRelacion = `
      SELECT 
        t.*,
        u.nombre as usuario_nombre,
        u.email as usuario_email,
        r.nombre as rol_nombre
      FROM tecnico t
      LEFT JOIN usuario u ON t.usuario_id = u.id
      LEFT JOIN rol r ON u.rol_id = r.id
      LIMIT 5
    `;
    
    const relacion = await pool.query(queryRelacion);
    
    console.log('Técnicos con sus usuarios asociados:');
    relacion.rows.forEach((tec, idx) => {
      console.log(`\n${idx + 1}. ${tec.usuario_nombre || 'SIN NOMBRE'} (${tec.usuario_email || 'SIN EMAIL'})`);
      console.log(`   Rol: ${tec.rol_nombre || 'N/A'}`);
      console.log(`   Nivel: ${tec.nivel_tecnico || 'N/A'}`);
      console.log(`   Especialidad: ${tec.especialidad || 'N/A'}`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

verEstructuraTecnico();
