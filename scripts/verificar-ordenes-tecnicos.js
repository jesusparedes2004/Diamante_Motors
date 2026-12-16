// Script para verificar órdenes de servicio asignadas a técnicos
const pool = require('../src/config/db');

async function verificarOrdenes() {
  try {
    console.log('\n=== VERIFICANDO ÓRDENES DE SERVICIO ===\n');
    
    // Ver todos los técnicos
    const tecnicos = await pool.query('SELECT id, nombre FROM tecnico WHERE activo = true ORDER BY id');
    console.log(`Técnicos activos: ${tecnicos.rows.length}\n`);
    
    // Ver todas las órdenes de servicio
    const ordenes = await pool.query(`
      SELECT 
        id, 
        tecnico_asignado, 
        estado, 
        tipo_servicio,
        fecha_ingreso,
        fecha_estimada_entrega,
        fecha_entrega_real
      FROM orden_servicio 
      ORDER BY fecha_ingreso DESC 
      LIMIT 20
    `);
    
    console.log(`Total órdenes de servicio: ${ordenes.rows.length}\n`);
    console.log('Primeras 20 órdenes:\n');
    
    ordenes.rows.forEach((orden, idx) => {
      console.log(`${idx + 1}. Orden #${orden.id}`);
      console.log(`   Técnico asignado: ${orden.tecnico_asignado || 'SIN ASIGNAR'}`);
      console.log(`   Estado: ${orden.estado}`);
      console.log(`   Tipo: ${orden.tipo_servicio}`);
      console.log(`   Fecha ingreso: ${orden.fecha_ingreso}`);
      console.log('');
    });
    
    console.log('\n=== ÓRDENES POR TÉCNICO ===\n');
    
    for (const tec of tecnicos.rows) {
      const ordenesDelTecnico = await pool.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN estado = 'completada' THEN 1 END) as completadas,
          COUNT(CASE WHEN estado IN ('diagnostico', 'reparacion') THEN 1 END) as en_proceso
        FROM orden_servicio
        WHERE tecnico_asignado = $1
      `, [tec.id]);
      
      const stats = ordenesDelTecnico.rows[0];
      console.log(`${tec.nombre} (ID: ${tec.id})`);
      console.log(`  Total órdenes: ${stats.total}`);
      console.log(`  Completadas: ${stats.completadas}`);
      console.log(`  En proceso: ${stats.en_proceso}`);
      console.log('');
    }
    
    console.log('\n=== ESTRUCTURA DE TABLA ORDEN_SERVICIO ===\n');
    
    const columnas = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'orden_servicio'
      ORDER BY ordinal_position
    `);
    
    console.log('Columnas de orden_servicio:');
    columnas.rows.forEach(col => {
      console.log(`  - ${col.column_name} (${col.data_type})`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

verificarOrdenes();
