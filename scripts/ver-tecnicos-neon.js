const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_UCcui8h5jkND@ep-winter-glade-be8ok8gc-pooler.c-9.us-east-2.aws.neon.tech/Modelo_ER?sslmode=require',
  ssl: { rejectUnauthorized: false }
});

async function verTecnicos() {
  try {
    console.log('📋 Verificando técnicos en Neon...\n');
    
    // Ver todos los usuarios con rol tecnico
    const result = await pool.query(`
      SELECT id_usuario, nombre, correo, rol 
      FROM usuario 
      WHERE LOWER(rol) = 'tecnico'
      ORDER BY nombre
    `);
    
    console.log(`Total técnicos encontrados: ${result.rows.length}\n`);
    console.table(result.rows);
    
    // Ver órdenes asignadas
    console.log('\n📦 Órdenes asignadas a técnicos:\n');
    const ordenes = await pool.query(`
      SELECT 
        u.nombre as tecnico,
        COUNT(os.id) as total_ordenes,
        COUNT(CASE WHEN os.estado = 'completada' THEN 1 END) as completadas,
        COUNT(CASE WHEN os.estado IN ('diagnostico', 'reparacion') THEN 1 END) as en_proceso
      FROM usuario u
      LEFT JOIN orden_servicio os ON u.id_usuario = os.tecnico_asignado
      WHERE LOWER(u.rol) = 'tecnico'
      GROUP BY u.nombre
      ORDER BY total_ordenes DESC
    `);
    
    console.table(ordenes.rows);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

verTecnicos();
