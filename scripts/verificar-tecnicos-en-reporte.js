// Script para verificar qué técnicos devuelve la query del reporte
const pool = require('../src/config/db'); // Base de datos LOCAL

async function verificarTecnicos() {
  try {
    console.log('\n=== VERIFICANDO TÉCNICOS EN BD LOCAL ===\n');
    
    // Query exacta que usa el reporte (tabla TECNICO)
    const queryTecnicos = `
      SELECT t.id, t.nombre, t.email, t.nivel_tecnico, t.especialidad, t.activo
      FROM tecnico t
      WHERE t.activo = true
    `;
    
    const result = await pool.query(queryTecnicos);
    
    console.log(`Total técnicos encontrados: ${result.rows.length}\n`);
    
    result.rows.forEach((tecnico, index) => {
      console.log(`${index + 1}. ${tecnico.nombre}`);
      console.log(`   ID: ${tecnico.id}`);
      console.log(`   Email: ${tecnico.email}`);
      console.log(`   Nivel: ${tecnico.nivel_tecnico || 'N/A'}`);
      console.log(`   Especialidad: ${tecnico.especialidad || 'N/A'}`);
      console.log(`   Activo: ${tecnico.activo ? 'SÍ' : 'NO'}\n`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

verificarTecnicos();
