require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function main() {
  try {
    // Tablas que existen en Neon
    const tablasNeon = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);

    console.log('📋 Tablas actuales en Neon:');
    tablasNeon.rows.forEach(t => console.log('  ✅', t.table_name));

    // Verificar estructura de tabla usuario
    console.log('\n🔍 Estructura de tabla "usuario":');
    const columnas = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'usuario' AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    columnas.rows.forEach(c => {
      console.log(`  - ${c.column_name}: ${c.data_type} ${c.is_nullable === 'NO' ? 'NOT NULL' : ''} ${c.column_default ? 'DEFAULT ' + c.column_default : ''}`);
    });

    // Verificar tabla cita
    console.log('\n🔍 Estructura de tabla "cita":');
    const colsCita = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'cita' AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    colsCita.rows.forEach(c => {
      console.log(`  - ${c.column_name}: ${c.data_type} ${c.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
    });

    // ¿Existe tabla rol?
    const rolExiste = await pool.query(`
      SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'rol' AND table_schema = 'public'
      ) as existe
    `);
    console.log('\n❓ ¿Existe tabla "rol"?', rolExiste.rows[0].existe);

    // ¿Existe tabla orden_servicio?
    const ordenExiste = await pool.query(`
      SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'orden_servicio' AND table_schema = 'public'
      ) as existe
    `);
    console.log('❓ ¿Existe tabla "orden_servicio"?', ordenExiste.rows[0].existe);

    // Tablas que TU proyecto necesita pero NO existen en Neon
    const tablasRequeridas = [
      'rol', 'orden_servicio', 'refaccion', 'movimiento_inventario',
      'detalle_orden', 'proveedor', 'historial_asignacion_tecnico',
      'metrica_tecnico', 'disponibilidad_tecnico', 'solicitud_pieza'
    ];

    console.log('\n❌ Tablas que FALTAN en Neon (requeridas por tu proyecto):');
    for (const tabla of tablasRequeridas) {
      const existe = await pool.query(`
        SELECT EXISTS (
          SELECT 1 FROM information_schema.tables 
          WHERE table_name = $1 AND table_schema = 'public'
        ) as existe
      `, [tabla]);
      if (!existe.rows[0].existe) {
        console.log(`  ❌ ${tabla}`);
      } else {
        console.log(`  ✅ ${tabla}`);
      }
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await pool.end();
  }
}

main();
