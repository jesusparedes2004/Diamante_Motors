require('dotenv').config();
const { Pool } = require('pg');

const neonPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function testCambio() {
  try {
    const idIngreso = 41;
    const nuevoEstado = 'en_reparacion';
    
    const actualRes = await neonPool.query('SELECT estado_taller FROM ingreso WHERE id_ingreso = $1', [idIngreso]);
    console.log('Estado anterior en Neon:', actualRes.rows[0]);
    
    await neonPool.query('UPDATE ingreso SET estado_taller = $1 WHERE id_ingreso = $2', [nuevoEstado, idIngreso]);
    await neonPool.query(
      'INSERT INTO historial_estado (id_ingreso, estado_anterior, estado_nuevo, fecha_cambio) VALUES ($1, $2, $3, NOW())',
      [idIngreso, actualRes.rows[0].estado_taller, nuevoEstado]
    );

    const updatedRes = await neonPool.query('SELECT estado_taller FROM ingreso WHERE id_ingreso = $1', [idIngreso]);
    console.log('Estado nuevo en Neon:', updatedRes.rows[0]);
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await neonPool.end();
  }
}

testCambio();
