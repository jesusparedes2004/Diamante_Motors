require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function main() {
  try {
    // Estructura completa de TODAS las tablas en Neon
    const tablas = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);

    for (const t of tablas.rows) {
      console.log(`\n${'='.repeat(60)}`);
      console.log(`📋 TABLA: ${t.table_name}`);
      console.log('='.repeat(60));
      
      const cols = await pool.query(`
        SELECT column_name, data_type, is_nullable, column_default,
               character_maximum_length
        FROM information_schema.columns
        WHERE table_name = $1 AND table_schema = 'public'
        ORDER BY ordinal_position
      `, [t.table_name]);
      
      cols.rows.forEach(c => {
        let tipo = c.data_type;
        if (c.character_maximum_length) tipo += `(${c.character_maximum_length})`;
        console.log(`  ${c.column_name.padEnd(25)} ${tipo.padEnd(25)} ${c.is_nullable === 'NO' ? 'NOT NULL' : 'NULL    '} ${c.column_default || ''}`);
      });

      // Contar registros
      try {
        const count = await pool.query(`SELECT COUNT(*) as total FROM "${t.table_name}"`);
        console.log(`  → Registros: ${count.rows[0].total}`);
      } catch(e) {
        console.log(`  → Error contando: ${e.message}`);
      }
    }

    // Ver datos de ingreso (que parece ser la "orden de servicio" de tu compañero)
    console.log('\n\n' + '='.repeat(60));
    console.log('🔍 DATOS EN TABLA "ingreso" (primeros 5):');
    console.log('='.repeat(60));
    const ingresos = await pool.query('SELECT * FROM ingreso ORDER BY id_ingreso DESC LIMIT 5');
    ingresos.rows.forEach(r => console.log(JSON.stringify(r, null, 2)));

    // Ver datos de historial_estado
    console.log('\n\n' + '='.repeat(60));
    console.log('🔍 DATOS EN TABLA "historial_estado" (primeros 5):');
    console.log('='.repeat(60));
    const hist = await pool.query('SELECT * FROM historial_estado ORDER BY id_historial DESC LIMIT 5');
    hist.rows.forEach(r => console.log(JSON.stringify(r, null, 2)));

    // Ver clientes
    console.log('\n\n' + '='.repeat(60));
    console.log('🔍 DATOS EN TABLA "cliente" (primeros 5):');
    console.log('='.repeat(60));
    const clientes = await pool.query('SELECT * FROM cliente LIMIT 5');
    clientes.rows.forEach(r => console.log(JSON.stringify(r, null, 2)));

    // Ver vehiculos
    console.log('\n\n' + '='.repeat(60));
    console.log('🔍 DATOS EN TABLA "vehiculo" (primeros 5):');
    console.log('='.repeat(60));
    const vehiculos = await pool.query('SELECT * FROM vehiculo LIMIT 5');
    vehiculos.rows.forEach(r => console.log(JSON.stringify(r, null, 2)));

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await pool.end();
  }
}

main();
