const pool = require('../../src/config/db');

async function verificarTablas() {
  try {
    console.log('🔍 Verificando tablas de asignaciones...\n');

    // Verificar tabla pausa_asignacion
    const pausaAsignacion = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'pausa_asignacion' 
      ORDER BY ordinal_position
    `);

    console.log('📋 Tabla: pausa_asignacion');
    if (pausaAsignacion.rows.length === 0) {
      console.log('❌ NO EXISTE - Necesita crearse\n');
    } else {
      console.log('✅ EXISTE');
      pausaAsignacion.rows.forEach(col => {
        console.log(`   - ${col.column_name} (${col.data_type})`);
      });
      console.log('');
    }

    // Verificar tabla historial_asignacion_tecnico
    const historial = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'historial_asignacion_tecnico' 
      ORDER BY ordinal_position
    `);

    console.log('📋 Tabla: historial_asignacion_tecnico');
    if (historial.rows.length === 0) {
      console.log('❌ NO EXISTE - Necesita crearse\n');
    } else {
      console.log('✅ EXISTE');
      historial.rows.forEach(col => {
        console.log(`   - ${col.column_name} (${col.data_type})`);
      });
      console.log('');
    }

    // Verificar columnas en orden_servicio
    const ordenServicio = await pool.query(`
      SELECT column_name, data_type
      FROM information_schema.columns 
      WHERE table_name = 'orden_servicio' 
      AND column_name IN ('tecnico_asignado', 'fecha_asignacion', 'tiempo_estimado_horas', 'tiempo_real_horas', 'notas_tecnico')
      ORDER BY ordinal_position
    `);

    console.log('📋 Columnas en orden_servicio:');
    if (ordenServicio.rows.length === 0) {
      console.log('❌ Faltan columnas de asignación\n');
    } else {
      console.log('✅ Columnas encontradas:');
      ordenServicio.rows.forEach(col => {
        console.log(`   - ${col.column_name} (${col.data_type})`);
      });
      console.log('');
    }

    await pool.end();
    console.log('✅ Verificación completada');

  } catch (error) {
    console.error('❌ Error:', error.message);
    await pool.end();
    process.exit(1);
  }
}

verificarTablas();
