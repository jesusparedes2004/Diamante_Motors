require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function main() {
  try {
    // Estructura completa de ingreso
    console.log('=== TABLA INGRESO ===');
    const colsIng = await pool.query(`
      SELECT column_name, data_type, character_maximum_length
      FROM information_schema.columns
      WHERE table_name = 'ingreso' AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    colsIng.rows.forEach(c => console.log(`  ${c.column_name}: ${c.data_type}${c.character_maximum_length ? '('+c.character_maximum_length+')' : ''}`));

    // Estructura de vehiculo
    console.log('\n=== TABLA VEHICULO ===');
    const colsVeh = await pool.query(`
      SELECT column_name, data_type, character_maximum_length
      FROM information_schema.columns
      WHERE table_name = 'vehiculo' AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    colsVeh.rows.forEach(c => console.log(`  ${c.column_name}: ${c.data_type}${c.character_maximum_length ? '('+c.character_maximum_length+')' : ''}`));

    // Estructura de cliente
    console.log('\n=== TABLA CLIENTE ===');
    const colsCli = await pool.query(`
      SELECT column_name, data_type, character_maximum_length
      FROM information_schema.columns
      WHERE table_name = 'cliente' AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    colsCli.rows.forEach(c => console.log(`  ${c.column_name}: ${c.data_type}${c.character_maximum_length ? '('+c.character_maximum_length+')' : ''}`));

    // Estructura de cita
    console.log('\n=== TABLA CITA ===');
    const colsCita = await pool.query(`
      SELECT column_name, data_type, character_maximum_length
      FROM information_schema.columns
      WHERE table_name = 'cita' AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    colsCita.rows.forEach(c => console.log(`  ${c.column_name}: ${c.data_type}${c.character_maximum_length ? '('+c.character_maximum_length+')' : ''}`));

    // Muestra de datos reales
    console.log('\n=== MUESTRA: 3 INGRESOS CON JOINS ===');
    const ingresos = await pool.query(`
      SELECT 
        i.*,
        v.marca, v.modelo, v.anio, v.placas, v.vin, v.color, v.id_cliente,
        c.nombre AS cliente_nombre, c.telefono AS cliente_tel, c.correo AS cliente_correo
      FROM ingreso i
      JOIN vehiculo v ON v.id_vehiculo = i.id_vehiculo
      JOIN cliente c ON c.id_cliente = v.id_cliente
      ORDER BY i.id_ingreso DESC
      LIMIT 3
    `);
    ingresos.rows.forEach(r => console.log(JSON.stringify(r)));

    // Estados distintos usados
    console.log('\n=== ESTADOS USADOS ===');
    const est = await pool.query('SELECT DISTINCT estado_taller, COUNT(*) as total FROM ingreso GROUP BY estado_taller');
    est.rows.forEach(e => console.log(`  ${e.estado_taller}: ${e.total} registros`));

  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await pool.end();
  }
}

main();
