// Script para verificar estructura de tabla usuario
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'Diamante Motors',
  user: 'postgres',
  password: 'Zeuschela1'
});

async function verificarEstructura() {
  try {
    console.log('📋 Verificando estructura de tabla usuario...\n');
    
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'usuario'
      ORDER BY ordinal_position
    `);
    
    console.table(result.rows);
    
    // Ver técnicos existentes
    const tecnicos = await pool.query(`
      SELECT id, nombre, email, rol 
      FROM usuario 
      WHERE rol = 'tecnico'
    `);
    
    console.log('\n👨‍🔧 Técnicos registrados:');
    console.table(tecnicos.rows);
    
    // Ver órdenes con técnicos asignados
    const ordenes = await pool.query(`
      SELECT 
        os.id,
        os.numero_orden,
        os.estado,
        u.nombre as tecnico
      FROM orden_servicio os
      LEFT JOIN usuario u ON os.tecnico_asignado = u.id
      LIMIT 5
    `);
    
    console.log('\n📋 Órdenes con técnicos asignados (últimas 5):');
    console.table(ordenes.rows);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

verificarEstructura();
