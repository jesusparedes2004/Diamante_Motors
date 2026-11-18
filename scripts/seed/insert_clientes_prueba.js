require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function insertarClientesPrueba() {
  console.log('🔧 Insertando clientes y vehículos de prueba...\n');

  try {
    // Verificar si ya hay clientes con estos nombres
    const existentes = await pool.query(`
      SELECT nombre FROM cliente 
      WHERE nombre IN ('Roberto Hernández', 'Ana García', 'Pedro Martínez', 'Luis Sánchez')
    `);

    if (existentes.rows.length > 0) {
      console.log('⚠️  Ya existen algunos clientes de prueba:');
      existentes.rows.forEach(c => console.log(`   - ${c.nombre}`));
      console.log('\n¿Deseas continuar? Esto NO duplicará, solo agregará los faltantes.\n');
    }

    // Insertar clientes uno por uno (sin ON CONFLICT, manual check)
    const clientesNuevos = [
      { nombre: 'Roberto Hernández', telefono: '9931234567', email: 'roberto.hernandez@mail.com' },
      { nombre: 'Ana García', telefono: '9937654321', email: 'ana.garcia@mail.com' },
      { nombre: 'Pedro Martínez', telefono: '9939876543', email: 'pedro.martinez@mail.com' },
      { nombre: 'Luis Sánchez', telefono: '9935551234', email: 'luis.sanchez@mail.com' }
    ];

    console.log('✅ Insertando clientes:');
    for (const c of clientesNuevos) {
      try {
        // Verificar si ya existe por nombre
        const existe = await pool.query('SELECT id FROM cliente WHERE nombre = $1', [c.nombre]);
        if (existe.rows.length > 0) {
          console.log(`   ℹ️  ${c.nombre} ya existe`);
        } else {
          const result = await pool.query(
            'INSERT INTO cliente (nombre, telefono, email) VALUES ($1, $2, $3) RETURNING id, nombre',
            [c.nombre, c.telefono, c.email]
          );
          console.log(`   ✓ ${result.rows[0].nombre} (ID: ${result.rows[0].id})`);
        }
      } catch (err) {
        console.log(`   ❌ Error con ${c.nombre}: ${err.message}`);
      }
    }

    // Obtener IDs de los 4 clientes por nombre
    const clientes = await pool.query(`
      SELECT id, nombre FROM cliente 
      WHERE nombre IN ('Roberto Hernández', 'Ana García', 'Pedro Martínez', 'Luis Sánchez')
      ORDER BY id
    `);

    if (clientes.rows.length < 4) {
      console.log('\n⚠️  No se encontraron los 4 clientes. Verifica la BD.');
      await pool.end();
      return;
    }

    const [roberto, ana, pedro, luis] = clientes.rows;

    // Insertar vehículos (evitar duplicados por VIN)
    const vehiculos = [
      { cliente_id: roberto.id, marca: 'Mitsubishi', modelo: 'Outlander', anio: 2022, placas: 'ABC-1234', vin: 'VIN001OUTLANDER2022' },
      { cliente_id: ana.id, marca: 'Mitsubishi', modelo: 'Eclipse Cross', anio: 2021, placas: 'XYZ-5678', vin: 'VIN002ECLIPSE2021' },
      { cliente_id: pedro.id, marca: 'Mitsubishi', modelo: 'L200', anio: 2020, placas: 'DEF-9012', vin: 'VIN003L2002020' },
      { cliente_id: luis.id, marca: 'Mitsubishi', modelo: 'Montero Sport', anio: 2023, placas: 'GHI-3456', vin: 'VIN004MONTERO2023' },
      // Segundo vehículo para Ana (para probar selección múltiple)
      { cliente_id: ana.id, marca: 'Mitsubishi', modelo: 'Mirage', anio: 2019, placas: 'JKL-7890', vin: 'VIN005MIRAGE2019' },
    ];

    console.log('\n✅ Insertando vehículos:');
    for (const v of vehiculos) {
      try {
        const result = await pool.query(`
          INSERT INTO vehiculo (cliente_id, marca, modelo, anio, placas, vin)
          VALUES ($1, $2, $3, $4, $5, $6)
          RETURNING id, placas, marca, modelo
        `, [v.cliente_id, v.marca, v.modelo, v.anio, v.placas, v.vin]);

        console.log(`   ✓ ${result.rows[0].placas} - ${result.rows[0].marca} ${result.rows[0].modelo}`);
      } catch (err) {
        if (err.code === '23505') {
          console.log(`   ℹ️  ${v.placas} ya existe (VIN duplicado)`);
        } else {
          console.log(`   ❌ Error al insertar ${v.placas}: ${err.message}`);
        }
      }
    }

    console.log('\n📊 Resumen final:');
    const totalClientes = await pool.query('SELECT COUNT(*) FROM cliente');
    const totalVehiculos = await pool.query('SELECT COUNT(*) FROM vehiculo');
    console.log(`   Clientes en BD: ${totalClientes.rows[0].count}`);
    console.log(`   Vehículos en BD: ${totalVehiculos.rows[0].count}`);

    console.log('\n✅ Datos de prueba listos. Ahora puedes crear órdenes en el Kanban.\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

insertarClientesPrueba();
