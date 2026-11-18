// Script para crear tabla tecnico independiente
// Ejecutar con: node crear-tabla-tecnico.js

const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'Diamante Motors',
  password: 'Zeuschela1',
  port: 5432,
});

const crearTablaTecnico = async () => {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Conectando a la base de datos...');
    
    // Iniciar transacción
    await client.query('BEGIN');
    
    // 1. Eliminar tabla si existe
    console.log('🗑️  Eliminando tabla tecnico si existe...');
    await client.query('DROP TABLE IF EXISTS tecnico CASCADE');
    
    // 2. Crear tabla tecnico
    console.log('📦 Creando tabla tecnico...');
    await client.query(`
      CREATE TABLE tecnico (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL,
        apellido_paterno VARCHAR(100) NOT NULL,
        apellido_materno VARCHAR(100),
        email VARCHAR(150) UNIQUE NOT NULL,
        telefono VARCHAR(20),
        nivel_tecnico VARCHAR(1) NOT NULL CHECK (nivel_tecnico IN ('A', 'B', 'C')),
        especialidad VARCHAR(200),
        password VARCHAR(255) NOT NULL,
        activo BOOLEAN DEFAULT true,
        fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // 3. Crear índices
    console.log('🔍 Creando índices...');
    await client.query('CREATE INDEX idx_tecnico_email ON tecnico(email)');
    await client.query('CREATE INDEX idx_tecnico_nivel ON tecnico(nivel_tecnico)');
    await client.query('CREATE INDEX idx_tecnico_activo ON tecnico(activo)');
    
    // 4. Insertar técnicos de prueba
    console.log('👥 Insertando técnicos de prueba...');
    await client.query(`
      INSERT INTO tecnico (nombre, apellido_paterno, apellido_materno, email, telefono, nivel_tecnico, especialidad, password, activo)
      VALUES 
        ('Carlos', 'Ramírez', 'Sánchez', 'carlos.ramirez@diamantemotors.com', '5551234567', 'C', 'Mantenimiento básico', '$2b$10$dummyhashedpassword1', true),
        ('Juan', 'Pérez', 'Martínez', 'juan.perez@diamantemotors.com', '5552345678', 'A', 'Motor y transmisión', '$2b$10$dummyhashedpassword2', true),
        ('María', 'González', 'López', 'maria.gonzalez@diamantemotors.com', '5553456789', 'B', 'Sistema eléctrico y diagnóstico', '$2b$10$dummyhashedpassword3', true)
    `);
    
    // Confirmar transacción
    await client.query('COMMIT');
    
    console.log('✅ Tabla tecnico creada exitosamente');
    console.log('✅ 3 técnicos de prueba insertados');
    
    // Verificar datos
    const result = await client.query('SELECT id, nombre, apellido_paterno, email, nivel_tecnico, especialidad FROM tecnico ORDER BY nombre');
    console.log('\n📋 Técnicos en la base de datos:');
    result.rows.forEach(t => {
      console.log(`  - [${t.nivel_tecnico}] ${t.nombre} ${t.apellido_paterno} (${t.email})`);
    });
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error al crear tabla tecnico:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

// Ejecutar
crearTablaTecnico()
  .then(() => {
    console.log('\n🎉 Proceso completado exitosamente');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Error fatal:', error);
    process.exit(1);
  });
