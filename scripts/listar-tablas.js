// Script para listar todas las tablas en tu BD LOCAL
const pool = require('../src/config/db');

async function listarTablas() {
  try {
    console.log('\n=== TABLAS EN BASE DE DATOS LOCAL ===\n');
    
    const query = `
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `;
    
    const result = await pool.query(query);
    
    console.log(`Total tablas: ${result.rows.length}\n`);
    
    result.rows.forEach((row, index) => {
      console.log(`${index + 1}. ${row.table_name}`);
    });
    
    console.log('\n=== ¿EXISTE TABLA "tecnico"? ===\n');
    
    const checkTecnico = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'tecnico'
      )
    `);
    
    console.log(`Tabla "tecnico" existe: ${checkTecnico.rows[0].exists ? 'SÍ' : 'NO'}`);
    
    console.log('\n=== ¿EXISTE TABLA "usuario"? ===\n');
    
    const checkUsuario = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'usuario'
      )
    `);
    
    console.log(`Tabla "usuario" existe: ${checkUsuario.rows[0].exists ? 'SÍ' : 'NO'}`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

listarTablas();
