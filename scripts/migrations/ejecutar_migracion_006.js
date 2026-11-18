// Script para ejecutar migración 006: Sistema de Técnicos
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'Diamante Motors',
  user: 'postgres',
  password: 'Zeuschela1'
});

async function ejecutarMigracion() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Ejecutando migración 006: Sistema de Técnicos...\n');
    
    const sql = fs.readFileSync(
      path.join(__dirname, 'src', 'migrations', '006_sistema_tecnicos.sql'),
      'utf8'
    );
    
    await client.query(sql);
    
    console.log('✅ Migración 006 ejecutada exitosamente\n');
    
    // Verificar cambios
    console.log('📊 Verificando cambios en tabla usuario:');
    const usuarioColumns = await client.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'usuario'
      AND column_name IN ('especialidad', 'certificaciones', 'fecha_contratacion', 
                          'telefono_trabajo', 'horario_entrada', 'horario_salida', 
                          'comision_porcentaje')
      ORDER BY column_name;
    `);
    console.table(usuarioColumns.rows);
    
    console.log('\n📊 Verificando cambios en tabla orden_servicio:');
    const ordenColumns = await client.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'orden_servicio'
      AND column_name IN ('tecnico_asignado', 'fecha_asignacion', 'tiempo_estimado_horas', 
                          'tiempo_real_horas', 'notas_tecnico')
      ORDER BY column_name;
    `);
    console.table(ordenColumns.rows);
    
    console.log('\n📊 Nuevas tablas creadas:');
    const tablas = await client.query(`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
      AND tablename IN ('historial_asignacion_tecnico', 'metrica_tecnico', 'disponibilidad_tecnico')
      ORDER BY tablename;
    `);
    console.table(tablas.rows);
    
    console.log('\n👨‍🔧 Técnicos registrados:');
    const tecnicos = await client.query(`
      SELECT 
        u.id,
        u.nombre,
        u.email,
        u.nivel_tecnico,
        u.especialidad,
        u.fecha_contratacion,
        u.activo
      FROM usuario u
      JOIN rol r ON u.rol_id = r.id
      WHERE r.nombre = 'tecnico'
      ORDER BY u.id;
    `);
    console.table(tecnicos.rows);
    
    console.log('\n🎉 Sistema de técnicos configurado correctamente');
    
  } catch (error) {
    console.error('❌ Error en migración:', error.message);
    console.error('Stack:', error.stack);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

ejecutarMigracion();
