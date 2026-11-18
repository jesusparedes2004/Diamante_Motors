require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function main() {
  try {
    // Columnas exactas de ingreso
    console.log('=== COLUMNAS DE INGRESO ===');
    const cols = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'ingreso' AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    cols.rows.forEach(c => console.log(`  ${c.column_name}: ${c.data_type}`));

    // Columnas exactas de vehiculo
    console.log('\n=== COLUMNAS DE VEHICULO ===');
    const colsV = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'vehiculo' AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    colsV.rows.forEach(c => console.log(`  ${c.column_name}: ${c.data_type}`));

    // Columnas exactas de cliente
    console.log('\n=== COLUMNAS DE CLIENTE ===');
    const colsC = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'cliente' AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    colsC.rows.forEach(c => console.log(`  ${c.column_name}: ${c.data_type}`));

    // Muestra de 3 ingresos con JOINs
    console.log('\n=== 3 INGRESOS CON DATOS ===');
    const data = await pool.query(`
      SELECT 
        i.id_ingreso, i.estado_taller, i.kilometraje_ingreso, 
        i.observaciones, i.hora_ingreso, i.hora_entrega_estimada,
        i.numero_seguimiento, i.id_vehiculo, i.id_cita,
        v.marca, v.modelo, v.anio, v.placas, v.vin,
        c.nombre AS cliente_nombre, c.telefono AS cliente_tel,
        c.correo AS cliente_correo
      FROM ingreso i
      JOIN vehiculo v ON v.id_vehiculo = i.id_vehiculo
      JOIN cliente c ON c.id_cliente = v.id_cliente
      ORDER BY i.id_ingreso DESC
      LIMIT 3
    `);
    data.rows.forEach(r => console.log(JSON.stringify(r, null, 2)));

    // Estados
    console.log('\n=== ESTADOS EN USO ===');
    const est = await pool.query(
      'SELECT estado_taller, COUNT(*)::int as total FROM ingreso GROUP BY estado_taller ORDER BY total DESC'
    );
    est.rows.forEach(e => console.log(`  "${e.estado_taller}": ${e.total}`));

  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await pool.end();
  }
}

main();
