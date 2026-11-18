// Script para verificar sistema completo de roles y técnicos
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'Diamante Motors',
  user: 'postgres',
  password: 'Zeuschela1'
});

async function verificarSistemaCompleto() {
  try {
    console.log('🔍 ANÁLISIS COMPLETO DEL SISTEMA DE TÉCNICOS\n');
    console.log('='.repeat(60));
    
    // 1. Verificar tabla rol
    console.log('\n📊 TABLA: rol');
    const roles = await pool.query('SELECT * FROM rol ORDER BY id');
    console.table(roles.rows);
    
    // 2. Estructura de usuario
    console.log('\n📊 ESTRUCTURA: usuario');
    const estructura = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns
      WHERE table_name = 'usuario'
      ORDER BY ordinal_position
    `);
    console.table(estructura.rows);
    
    // 3. Usuarios por rol
    console.log('\n👥 USUARIOS POR ROL:');
    const usuariosPorRol = await pool.query(`
      SELECT 
        r.nombre as rol,
        COUNT(u.id) as cantidad
      FROM rol r
      LEFT JOIN usuario u ON r.id = u.rol_id
      GROUP BY r.id, r.nombre
      ORDER BY r.id
    `);
    console.table(usuariosPorRol.rows);
    
    // 4. Técnicos específicos
    console.log('\n👨‍🔧 TÉCNICOS REGISTRADOS:');
    const tecnicos = await pool.query(`
      SELECT 
        u.id,
        u.nombre,
        u.email,
        u.nivel_tecnico,
        u.activo,
        r.nombre as rol
      FROM usuario u
      JOIN rol r ON u.rol_id = r.id
      WHERE r.nombre = 'tecnico'
    `);
    console.table(tecnicos.rows);
    
    // 5. Órdenes asignadas por técnico
    console.log('\n📋 ÓRDENES POR TÉCNICO:');
    const ordenesPorTecnico = await pool.query(`
      SELECT 
        u.nombre as tecnico,
        COUNT(CASE WHEN os.estado != 'completada' AND os.estado != 'cancelada' THEN 1 END) as activas,
        COUNT(CASE WHEN os.estado = 'completada' THEN 1 END) as completadas,
        COUNT(*) as total
      FROM usuario u
      JOIN rol r ON u.rol_id = r.id
      LEFT JOIN orden_servicio os ON os.tecnico_asignado = u.id
      WHERE r.nombre = 'tecnico'
      GROUP BY u.id, u.nombre
      ORDER BY total DESC
    `);
    console.table(ordenesPorTecnico.rows);
    
    // 6. Verificar estructura orden_servicio
    console.log('\n📊 ESTRUCTURA: orden_servicio (campos relevantes)');
    const estructuraOrden = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns
      WHERE table_name = 'orden_servicio'
      AND column_name IN ('tecnico_asignado', 'usuario_creador_id', 'estado')
      ORDER BY ordinal_position
    `);
    console.table(estructuraOrden.rows);
    
    // 7. Últimas 5 órdenes con técnico
    console.log('\n📋 ÚLTIMAS 5 ÓRDENES CON TÉCNICO:');
    const ultimasOrdenes = await pool.query(`
      SELECT 
        os.id,
        os.numero_orden,
        os.estado,
        os.vehiculo_placas,
        u.nombre as tecnico,
        os.fecha_ingreso
      FROM orden_servicio os
      LEFT JOIN usuario u ON os.tecnico_asignado = u.id
      ORDER BY os.fecha_ingreso DESC
      LIMIT 5
    `);
    console.table(ultimasOrdenes.rows);
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ Análisis completado\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await pool.end();
  }
}

verificarSistemaCompleto();
