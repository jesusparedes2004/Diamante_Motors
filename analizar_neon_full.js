require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function main() {
  try {
    // 1. Listar todas las tablas
    const tablas = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    console.log('=== TABLAS EN NEON ===');
    tablas.rows.forEach(t => console.log(' -', t.table_name));

    // 2. Estructura de cada tabla
    for (const t of tablas.rows) {
      console.log(`\n${'='.repeat(50)}`);
      console.log(`TABLA: ${t.table_name}`);
      console.log('='.repeat(50));
      
      const cols = await pool.query(`
        SELECT column_name, data_type, character_maximum_length, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = $1 AND table_schema = 'public'
        ORDER BY ordinal_position
      `, [t.table_name]);
      
      cols.rows.forEach(c => {
        let tipo = c.data_type;
        if (c.character_maximum_length) tipo += `(${c.character_maximum_length})`;
        console.log(`  ${c.column_name.padEnd(30)} ${tipo.padEnd(30)} ${c.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
      });

      const count = await pool.query(`SELECT COUNT(*) as total FROM "${t.table_name}"`);
      console.log(`  >> Registros: ${count.rows[0].total}`);
    }

    // 3. Ver datos de ingreso (la "orden" de tu compañero)
    console.log('\n\n=== MUESTRA DE INGRESOS (últimos 5) ===');
    const ingresos = await pool.query('SELECT * FROM ingreso ORDER BY id_ingreso DESC LIMIT 5');
    ingresos.rows.forEach(r => console.log(JSON.stringify(r)));

    // 4. Ver estados posibles
    console.log('\n=== ESTADOS USADOS ===');
    const estados = await pool.query('SELECT DISTINCT estado_taller FROM ingreso');
    estados.rows.forEach(e => console.log(' -', e.estado_taller));

    // 5. Ver clientes y vehículos
    console.log('\n=== MUESTRA DE CLIENTES (3) ===');
    const clientes = await pool.query('SELECT * FROM cliente LIMIT 3');
    clientes.rows.forEach(r => console.log(JSON.stringify(r)));

    console.log('\n=== MUESTRA DE VEHICULOS (3) ===');
    const vehiculos = await pool.query('SELECT * FROM vehiculo LIMIT 3');
    vehiculos.rows.forEach(r => console.log(JSON.stringify(r)));

  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await pool.end();
  }
}

main();
