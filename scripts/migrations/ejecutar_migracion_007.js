const pool = require('../../src/config/db');
const fs = require('fs');
const path = require('path');

async function ejecutarMigracion() {
  try {
    console.log('🔄 Ejecutando migración 007: Actualizar pausa_asignacion...\n');

    const sqlPath = path.join(__dirname, '007_actualizar_pausa_asignacion.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    await pool.query(sql);

    console.log('✅ Migración 007 ejecutada correctamente\n');
    console.log('📋 Nueva estructura de pausa_asignacion:');
    console.log('   - id (serial)');
    console.log('   - orden_id (integer) → FK orden_servicio');
    console.log('   - motivo (varchar)');
    console.log('   - descripcion (text)');
    console.log('   - fecha_inicio (timestamp)');
    console.log('   - fecha_fin (timestamp)');
    console.log('   - duracion_minutos (integer)');
    console.log('   - usuario_id (integer) → FK usuario');
    console.log('   - created_at (timestamp)');

    await pool.end();
    process.exit(0);

  } catch (error) {
    console.error('❌ Error al ejecutar migración:', error.message);
    await pool.end();
    process.exit(1);
  }
}

ejecutarMigracion();
