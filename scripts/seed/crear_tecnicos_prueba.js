// Script para crear técnicos de prueba con contraseñas válidas
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'Diamante Motors',
  user: 'postgres',
  password: 'Zeuschela1'
});

async function crearTecnicos() {
  const client = await pool.connect();
  
  try {
    console.log('👨‍🔧 Creando técnicos de prueba...\n');
    
    // Obtener el ID del rol técnico
    const rolResult = await client.query(
      "SELECT id FROM rol WHERE nombre = 'Tecnico' LIMIT 1"
    );
    
    if (rolResult.rows.length === 0) {
      console.error('❌ No se encontró el rol "Tecnico" en la base de datos');
      return;
    }
    
    const rolTecnicoId = rolResult.rows[0].id;
    console.log(`✓ Rol técnico encontrado: ID ${rolTecnicoId}\n`);
    
    // Generar hashes de contraseña (todos usarán "tecnico123")
    const password = 'tecnico123';
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Técnico 1: Juan Pérez (Nivel A - Motor)
    const tecnico1 = await client.query(`
      INSERT INTO usuario (
        nombre, email, password_hash, rol_id, nivel_tecnico, 
        especialidad, fecha_contratacion, telefono_trabajo, 
        horario_entrada, horario_salida, dias_trabajo, 
        comision_porcentaje, activo
      )
      VALUES (
        'Juan Pérez Martínez',
        'juan.perez@diamantemotors.com',
        $1,
        $2,
        'A',
        'Motor y transmisión',
        '2024-01-15',
        '999-111-2222',
        '08:00:00',
        '17:00:00',
        'Lunes a Viernes',
        10.00,
        true
      )
      ON CONFLICT (email) DO UPDATE
      SET 
        especialidad = EXCLUDED.especialidad,
        nivel_tecnico = EXCLUDED.nivel_tecnico,
        fecha_contratacion = EXCLUDED.fecha_contratacion,
        password_hash = EXCLUDED.password_hash
      RETURNING id, nombre, email
    `, [hashedPassword, rolTecnicoId]);
    
    console.log('✅ Técnico 1 creado:', tecnico1.rows[0]);
    
    // Técnico 2: María González (Nivel B - Eléctrico)
    const tecnico2 = await client.query(`
      INSERT INTO usuario (
        nombre, email, password_hash, rol_id, nivel_tecnico, 
        especialidad, fecha_contratacion, telefono_trabajo, 
        horario_entrada, horario_salida, dias_trabajo, 
        comision_porcentaje, activo
      )
      VALUES (
        'María González López',
        'maria.gonzalez@diamantemotors.com',
        $1,
        $2,
        'B',
        'Sistema eléctrico y diagnóstico',
        '2024-03-20',
        '999-333-4444',
        '08:00:00',
        '17:00:00',
        'Lunes a Viernes',
        8.00,
        true
      )
      ON CONFLICT (email) DO UPDATE
      SET 
        especialidad = EXCLUDED.especialidad,
        nivel_tecnico = EXCLUDED.nivel_tecnico,
        fecha_contratacion = EXCLUDED.fecha_contratacion,
        password_hash = EXCLUDED.password_hash
      RETURNING id, nombre, email
    `, [hashedPassword, rolTecnicoId]);
    
    console.log('✅ Técnico 2 creado:', tecnico2.rows[0]);
    
    // Técnico 3: Carlos Ramírez (Nivel C - General)
    const tecnico3 = await client.query(`
      INSERT INTO usuario (
        nombre, email, password_hash, rol_id, nivel_tecnico, 
        especialidad, fecha_contratacion, telefono_trabajo, 
        horario_entrada, horario_salida, dias_trabajo, 
        comision_porcentaje, activo
      )
      VALUES (
        'Carlos Ramírez Sánchez',
        'carlos.ramirez@diamantemotors.com',
        $1,
        $2,
        'C',
        'Mantenimiento general',
        '2024-06-10',
        '999-555-6666',
        '08:00:00',
        '17:00:00',
        'Lunes a Viernes',
        5.00,
        true
      )
      ON CONFLICT (email) DO UPDATE
      SET 
        especialidad = EXCLUDED.especialidad,
        nivel_tecnico = EXCLUDED.nivel_tecnico,
        fecha_contratacion = EXCLUDED.fecha_contratacion,
        password_hash = EXCLUDED.password_hash
      RETURNING id, nombre, email
    `, [hashedPassword, rolTecnicoId]);
    
    console.log('✅ Técnico 3 creado:', tecnico3.rows[0]);
    
    // Mostrar resumen
    console.log('\n📊 Resumen de técnicos creados:');
    const tecnicos = await client.query(`
      SELECT 
        u.id,
        u.nombre,
        u.email,
        u.nivel_tecnico,
        u.especialidad,
        u.comision_porcentaje,
        u.activo
      FROM usuario u
      JOIN rol r ON u.rol_id = r.id
      WHERE r.nombre = 'Tecnico'
      ORDER BY u.nivel_tecnico DESC, u.nombre
    `);
    console.table(tecnicos.rows);
    
    console.log('\n🔑 Credenciales para login:');
    console.log('   Email: juan.perez@diamantemotors.com');
    console.log('   Email: maria.gonzalez@diamantemotors.com');
    console.log('   Email: carlos.ramirez@diamantemotors.com');
    console.log('   Password (todos): tecnico123');
    console.log('\n✨ Técnicos listos para usar');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    client.release();
    await pool.end();
  }
}

crearTecnicos();
