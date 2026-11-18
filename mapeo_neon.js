require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL.includes('neon') ? { rejectUnauthorized: false } : false
});

async function main() {
  try {
    // Ver ingresos con datos del vehículo y cliente
    const result = await pool.query(`
      SELECT 
        i.id_ingreso,
        i.estado_taller,
        i.kilometraje_ingreso,
        i.observaciones,
        i.hora_ingreso,
        i.hora_entrega_estimada,
        i.numero_seguimiento,
        i.id_cita,
        c.nombre AS cliente_nombre,
        c.telefono AS cliente_telefono,
        v.marca,
        v.modelo,
        v.anio,
        v.placas,
        v.vin
      FROM ingreso i
      JOIN vehiculo v ON v.id_vehiculo = i.id_vehiculo
      JOIN cliente c ON c.id_cliente = v.id_cliente
      ORDER BY i.id_ingreso DESC
      LIMIT 10
    `);

    console.log('📋 Últimos 10 ingresos (órdenes) con datos:');
    result.rows.forEach(r => {
      console.log(`\n  #${r.id_ingreso} | ${r.estado_taller} | ${r.cliente_nombre}`);
      console.log(`    Vehículo: ${r.marca} ${r.modelo} ${r.anio} (${r.placas})`);
      console.log(`    KM: ${r.kilometraje_ingreso} | Obs: ${r.observaciones || 'N/A'}`);
      console.log(`    Ingreso: ${r.hora_ingreso} | Entrega est: ${r.hora_entrega_estimada}`);
    });

    // Ver los estados posibles que usa tu compañero
    const estados = await pool.query(`
      SELECT DISTINCT estado_taller FROM ingreso ORDER BY estado_taller
    `);
    console.log('\n\n🏷️ Estados usados por tu compañero:');
    estados.rows.forEach(e => console.log('  -', e.estado_taller));

    // Ver estructura de tu orden_servicio local para comparar
    console.log('\n\n📊 MAPEO NECESARIO:');
    console.log('  Neon (compañero)          →  Tu sistema');
    console.log('  ─────────────────────────────────────────');
    console.log('  ingreso.id_ingreso        →  orden_servicio.id');
    console.log('  ingreso.estado_taller     →  orden_servicio.estado');
    console.log('  ingreso.kilometraje_ingreso → orden.kilometraje_ingreso');
    console.log('  ingreso.observaciones     →  orden.observaciones_ingreso');
    console.log('  ingreso.hora_ingreso      →  orden.fecha_ingreso');
    console.log('  ingreso.hora_entrega_est  →  orden.fecha_entrega_estimada');
    console.log('  vehiculo → vehiculo (mismas columnas)');
    console.log('  cliente  → cliente (mismas columnas)');

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await pool.end();
  }
}

main();
