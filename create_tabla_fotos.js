require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function crearTablaFotos() {
  console.log('📸 Creando tabla foto_orden...\n');

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS foto_orden (
        id SERIAL PRIMARY KEY,
        orden_id INTEGER NOT NULL REFERENCES orden_servicio(id) ON DELETE CASCADE,
        tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('ingreso', 'proceso', 'entrega')),
        ruta_archivo TEXT NOT NULL,
        nombre_archivo TEXT NOT NULL,
        fecha_captura TIMESTAMP NOT NULL DEFAULT NOW(),
        creado_en TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log('✅ Tabla foto_orden creada correctamente.\n');

    // Crear índice para búsquedas rápidas por orden
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_foto_orden_orden_id ON foto_orden(orden_id);
    `);

    console.log('✅ Índice creado en orden_id.\n');

    console.log('📊 Estructura de la tabla:');
    const estructura = await pool.query(`
      SELECT column_name, data_type, character_maximum_length, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'foto_orden'
      ORDER BY ordinal_position;
    `);

    estructura.rows.forEach(col => {
      console.log(`   ${col.column_name.padEnd(20)} ${col.data_type.padEnd(15)} ${col.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
    });

    console.log('\n✅ Todo listo para guardar fotos de órdenes.\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

crearTablaFotos();
