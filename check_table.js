const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  password: 'Zeuschela1',
  host: 'localhost',
  port: 5432,
  database: 'Diamante Motors'
});

async function checkTable() {
  try {
    const result = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'movimiento_inventario' 
      ORDER BY ordinal_position
    `);
    
    console.log('\n=== Columnas en movimiento_inventario ===');
    if (result.rows.length === 0) {
      console.log('❌ La tabla movimiento_inventario NO EXISTE');
    } else {
      result.rows.forEach(row => {
        console.log(`- ${row.column_name} (${row.data_type})`);
      });
    }
    
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    await pool.end();
    process.exit(1);
  }
}

checkTable();
