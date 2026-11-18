require('dotenv').config();
const { Pool } = require('pg');

// Test local
const localPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'Diamante Motors',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

// Test Neon
const neonPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function main() {
  console.log('=== TEST LOCAL ===');
  try {
    const localOrdenes = await localPool.query(`
      SELECT 
        o.id, o.estado, o.tipo_servicio,
        c.nombre AS cliente_nombre,
        v.marca, v.modelo
      FROM orden_servicio o
      JOIN vehiculo v ON v.id = o.vehiculo_id
      JOIN cliente c ON c.id = v.cliente_id
      LIMIT 3
    `);
    console.log('Local OK:', localOrdenes.rows.length, 'órdenes');
    localOrdenes.rows.forEach(r => console.log(`  #${r.id} ${r.estado} ${r.cliente_nombre} ${r.marca} ${r.modelo}`));
  } catch (err) {
    console.error('Local ERROR:', err.message);
  }

  console.log('\n=== TEST NEON ===');
  try {
    const neonOrdenes = await neonPool.query(`
      SELECT 
        i.id_ingreso, i.estado_taller, i.kilometraje_ingreso,
        i.observaciones, i.hora_ingreso, i.hora_entrega_estimada,
        c.nombre AS cliente_nombre, c.telefono AS cliente_telefono,
        v.marca, v.modelo, v.anio, v.placas
      FROM ingreso i
      JOIN vehiculo v ON v.id_vehiculo = i.id_vehiculo
      JOIN cliente c ON c.id_cliente = v.id_cliente
      LIMIT 3
    `);
    console.log('Neon OK:', neonOrdenes.rows.length, 'ingresos');
    neonOrdenes.rows.forEach(r => console.log(`  #${r.id_ingreso} ${r.estado_taller} ${r.cliente_nombre} ${r.marca} ${r.modelo}`));
  } catch (err) {
    console.error('Neon ERROR:', err.message);
  }

  await localPool.end();
  await neonPool.end();
}

main();
