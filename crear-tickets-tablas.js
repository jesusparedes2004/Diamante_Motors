const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT
});

async function crearTablasTickets() {
  try {
    console.log('🔄 Creando tablas de tickets...\n');
    
    // Crear tabla ticket
    console.log('📋 Creando tabla: ticket');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ticket (
        id SERIAL PRIMARY KEY,
        titulo VARCHAR(255) NOT NULL,
        descripcion TEXT NOT NULL,
        corporativo VARCHAR(100) DEFAULT 'Diamante Motors',
        agencia VARCHAR(100) DEFAULT 'Mitsubishi',
        sucursal VARCHAR(100),
        producto_servicio VARCHAR(100),
        modulo VARCHAR(100),
        categoria VARCHAR(100),
        prioridad VARCHAR(20) NOT NULL CHECK (prioridad IN ('baja', 'media', 'alta')),
        estado VARCHAR(20) NOT NULL DEFAULT 'abierto' CHECK (estado IN ('abierto', 'en_progreso', 'cerrado')),
        usuario_creador_id INT,
        tecnico_asignado_id INT,
        fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        fecha_cierre TIMESTAMP
      )
    `);
    
    // Crear tabla mensaje_ticket
    console.log('📋 Creando tabla: mensaje_ticket');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS mensaje_ticket (
        id SERIAL PRIMARY KEY,
        ticket_id INT NOT NULL REFERENCES ticket(id) ON DELETE CASCADE,
        usuario_id INT NOT NULL,
        mensaje TEXT NOT NULL,
        fecha_envio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        leido BOOLEAN DEFAULT FALSE
      )
    `);
    
    // Crear índices
    console.log('🔗 Creando índices...');
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_ticket_estado ON ticket(estado)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_ticket_prioridad ON ticket(prioridad)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_ticket_usuario ON ticket(usuario_creador_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_mensaje_ticket ON mensaje_ticket(ticket_id)`);
    
    // Crear función de trigger
    console.log('⚙️ Creando función de trigger...');
    await pool.query(`
      CREATE OR REPLACE FUNCTION actualizar_fecha_ticket()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.fecha_actualizacion = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
    
    // Crear trigger
    console.log('⚡ Creando trigger...');
    await pool.query(`DROP TRIGGER IF EXISTS trigger_actualizar_fecha_ticket ON ticket`);
    await pool.query(`
      CREATE TRIGGER trigger_actualizar_fecha_ticket
      BEFORE UPDATE ON ticket
      FOR EACH ROW
      EXECUTE FUNCTION actualizar_fecha_ticket()
    `);
    
    console.log('\n✅ Tablas de tickets creadas exitosamente\n');
    
    // Verificar
    const { rows: columnas } = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'ticket'
      ORDER BY ordinal_position
    `);
    
    console.log('📊 Estructura de tabla ticket:');
    columnas.forEach(c => {
      console.log(`  - ${c.column_name} (${c.data_type}) ${c.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
    });
    
    // Insertar ticket de prueba
    console.log('\n📝 Insertando ticket de prueba...');
    const { rows } = await pool.query(`
      INSERT INTO ticket (titulo, descripcion, sucursal, categoria, prioridad, estado)
      VALUES 
        ('Error en inventario', 'El sistema no guarda las refacciones correctamente', 'Villahermosa', 'Bug / Error', 'alta', 'abierto'),
        ('Mejora de reportes', 'Necesito exportar reportes a Excel', 'Villahermosa', 'Funcionalidad', 'media', 'abierto')
      RETURNING id, titulo, estado, prioridad
    `);
    
    console.log('✅ Tickets de prueba creados:');
    rows.forEach(r => console.log(`  - Ticket #${r.id}: ${r.titulo} [${r.estado}, ${r.prioridad}]`));
    
    await pool.end();
  } catch (err) {
    console.error('❌ Error:', err.message);
    await pool.end();
    process.exit(1);
  }
}

crearTablasTickets();
