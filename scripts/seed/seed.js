require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({ host: process.env.DB_HOST, port: process.env.DB_PORT, database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD });

async function main() {
  // Insertar técnicos de prueba
  const tec = await pool.query(`SELECT id FROM usuario WHERE rol_id = 4 LIMIT 1`);
  if (tec.rows.length === 0) {
    await pool.query(`
      INSERT INTO usuario (nombre, email, password_hash, rol_id, nivel_tecnico, activo) VALUES
        ('Juan Pérez', 'juan@diamante.com', 'hash123', 4, 'A', true),
        ('Carlos López', 'carlos@diamante.com', 'hash123', 4, 'B', true),
        ('Miguel Torres', 'miguel@diamante.com', 'hash123', 4, 'A', true)
      ON CONFLICT (email) DO NOTHING
    `);
    console.log('✅ Técnicos insertados');
  } else { console.log('✅ Ya hay técnicos'); }

  // Insertar clientes y vehículos
  const cli = await pool.query(`SELECT id FROM cliente LIMIT 1`);
  if (cli.rows.length === 0) {
    await pool.query(`INSERT INTO cliente (nombre, telefono, email) VALUES ('Roberto Hernández','9931234567','roberto@mail.com'),('Ana García','9937654321','ana@mail.com'),('Pedro Martínez','9939876543','pedro@mail.com')`);
    const ids = (await pool.query(`SELECT id FROM cliente ORDER BY id LIMIT 3`)).rows.map(r => r.id);
    await pool.query(`INSERT INTO vehiculo (cliente_id, marca, modelo, anio, placas, vin) VALUES ($1,'Mitsubishi','Outlander',2022,'ABC-1234','VIN001'),($2,'Mitsubishi','Eclipse Cross',2021,'XYZ-5678','VIN002'),($3,'Mitsubishi','L200',2020,'DEF-9012','VIN003')`, ids);
    console.log('✅ Clientes y vehículos insertados');
  } else { console.log('✅ Ya hay clientes'); }

  // Insertar órdenes de prueba
  const ord = await pool.query(`SELECT id FROM orden_servicio LIMIT 1`);
  if (ord.rows.length === 0) {
    const vehs = (await pool.query(`SELECT id FROM vehiculo ORDER BY id LIMIT 3`)).rows;
    const asesor = (await pool.query(`SELECT id FROM usuario LIMIT 1`)).rows[0];
    const tecnico = (await pool.query(`SELECT id FROM usuario WHERE rol_id = 4 LIMIT 1`)).rows[0];
    if (vehs.length >= 3 && asesor) {
      await pool.query(`
        INSERT INTO orden_servicio (vehiculo_id, asesor_id, controlista_id, estado, tipo_servicio, kilometraje_ingreso, condiciones_ingreso, fecha_ingreso, fecha_entrega_estimada, revision_inicial_completada)
        VALUES
          ($1,$4,$4,'pendiente_asignacion','servicio',45000,'Sin golpes',NOW(),CURRENT_DATE + 2,false),
          ($2,$4,$4,'diagnostico','compostura',32000,'Golpe leve derecho',NOW()-INTERVAL '1 day',CURRENT_DATE + 3,true),
          ($3,$5,$4,'reparacion','compostura',78000,'Sin detalles',NOW()-INTERVAL '2 days',CURRENT_DATE + 1,true)
      `, [vehs[0].id, vehs[1].id, vehs[2].id, asesor.id, tecnico?.id || asesor.id]);
      console.log('✅ Órdenes de prueba insertadas');
    }
  } else { console.log('✅ Ya hay órdenes'); }

  console.log('\n✅ Seed completado');
  await pool.end();
}
main().catch(e => { console.error('❌', e.message); pool.end(); });
