require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({
  host: process.env.DB_HOST, port: process.env.DB_PORT,
  database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
});

async function main() {
  console.log('Aplicando migraciones...');

  // 1. Agregar tipo_servicio a orden_servicio
  await pool.query(`
    ALTER TABLE orden_servicio 
    ADD COLUMN IF NOT EXISTS tipo_servicio VARCHAR(20) DEFAULT 'servicio'
    CHECK (tipo_servicio IN ('servicio', 'compostura'))
  `);
  console.log('✅ tipo_servicio agregado a orden_servicio');

  // 2. Agregar tecnico_id a orden_servicio (1 técnico por unidad)
  await pool.query(`
    ALTER TABLE orden_servicio
    ADD COLUMN IF NOT EXISTS tecnico_id INTEGER REFERENCES usuario(id)
  `);
  console.log('✅ tecnico_id agregado a orden_servicio');

  // 3. Normalizar estados del kanban
  await pool.query(`
    ALTER TABLE orden_servicio
    ALTER COLUMN estado SET DEFAULT 'pendiente_asignacion'
  `);
  console.log('✅ estado default actualizado');

  // 4. Insertar usuarios de prueba (roles: 1=admin, 2=asesor, 3=jefe_taller, 4=tecnico)
  // Verificar si ya hay roles
  const roles = await pool.query(`SELECT table_name FROM information_schema.tables WHERE table_name = 'rol'`);
  if (roles.rows.length > 0) {
    const colsRol = await pool.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'rol'`);
    console.log('Columnas de rol:', colsRol.rows.map(r => r.column_name));
  }

  // 5. Insertar técnicos de prueba si no existen
  const tecnicos = await pool.query(`SELECT id FROM usuario WHERE rol_id = 4 LIMIT 1`);
  if (tecnicos.rows.length === 0) {
    await pool.query(`
      INSERT INTO usuario (nombre, email, password_hash, rol_id, nivel_tecnico, activo)
      VALUES 
        ('Juan Pérez', 'juan@diamante.com', 'hash123', 4, 'A', true),
        ('Carlos López', 'carlos@diamante.com', 'hash123', 4, 'B', true),
        ('Miguel Torres', 'miguel@diamante.com', 'hash123', 4, 'A', true)
      ON CONFLICT (email) DO NOTHING
    `);
    console.log('✅ Técnicos de prueba insertados');
  } else {
    console.log('✅ Ya existen técnicos');
  }

  // 6. Insertar clientes y vehículos de prueba
  const clientes = await pool.query(`SELECT id FROM cliente LIMIT 1`);
  if (clientes.rows.length === 0) {
    await pool.query(`
      INSERT INTO cliente (nombre, telefono, email) VALUES
        ('Roberto Hernández', '9931234567', 'roberto@mail.com'),
        ('Ana García', '9937654321', 'ana@mail.com'),
        ('Pedro Martínez', '9939876543', 'pedro@mail.com')
    `);
    const newClients = await pool.query(`SELECT id FROM cliente ORDER BY id`);
    const ids = newClients.rows.map(r => r.id);
    await pool.query(`
      INSERT INTO vehiculo (cliente_id, marca, modelo, anio, placas, vin) VALUES
        ($1, 'Mitsubishi', 'Outlander', 2022, 'ABC-1234', 'VIN001'),
        ($2, 'Mitsubishi', 'Eclipse Cross', 2021, 'XYZ-5678', 'VIN002'),
        ($3, 'Mitsubishi', 'L200', 2020, 'DEF-9012', 'VIN003')
    `, [ids[0], ids[1], ids[2]]);
    console.log('✅ Clientes y vehículos de prueba insertados');
  } else {
    console.log('✅ Ya existen clientes');
  }

  // 7. Insertar órdenes de prueba en distintos estados
  const ordenes = await pool.query(`SELECT id FROM orden_servicio LIMIT 1`);
  if (ordenes.rows.length === 0) {
    const vehs = await pool.query(`SELECT id FROM vehiculo ORDER BY id LIMIT 3`);
    const asesores = await pool.query(`SELECT id FROM usuario LIMIT 1`);
    const asesorId = asesores.rows[0]?.id || 1;
    if (vehs.rows.length >= 3) {
      await pool.query(`
        INSERT INTO orden_servicio 
          (vehiculo_id, asesor_id, controlista_id, estado, tipo_servicio, kilometraje_ingreso, condiciones_ingreso, fecha_ingreso, fecha_entrega_estimada)
        VALUES
          ($1, $4, $4, 'pendiente_asignacion', 'servicio', 45000, 'Sin golpes', NOW(), CURRENT_DATE + 2),
          ($2, $4, $4, 'en_diagnostico', 'compostura', 32000, 'Golpe leve derecho', NOW() - INTERVAL '1 day', CURRENT_DATE + 3),
          ($3, $4, $4, 'en_reparacion', 'compostura', 78000, 'Sin detalles', NOW() - INTERVAL '2 days', CURRENT_DATE + 1)
      `, [vehs.rows[0].id, vehs.rows[1].id, vehs.rows[2].id, asesorId]);
      console.log('✅ Órdenes de prueba insertadas');
    }
  } else {
    console.log('✅ Ya existen órdenes');
  }

  console.log('\n✅ Migración completada');
  await pool.end();
}

main().catch(e => { console.error('❌ Error:', e.message); pool.end(); });
