require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function testUpdate() {
  try {
    console.log('Probando conexión y actualización en Neon...');
    const res = await pool.query('SELECT id_ingreso, estado_taller FROM ingreso LIMIT 1');
    console.log('Ingreso actual:', res.rows[0]);
    const id = res.rows[0].id_ingreso;
    const nuevoEstado = res.rows[0].estado_taller === 'en diagnostico' ? 'en reparacion' : 'en diagnostico';
    
    await pool.query('UPDATE ingreso SET estado_taller = $1 WHERE id_ingreso = $2', [nuevoEstado, id]);
    await pool.query('INSERT INTO historial_estado (id_ingreso, estado_anterior, estado_nuevo, fecha_cambio) VALUES ($1, $2, $3, NOW())', [id, res.rows[0].estado_taller, nuevoEstado]);
    
    const res2 = await pool.query('SELECT id_ingreso, estado_taller FROM ingreso WHERE id_ingreso = $1', [id]);
    console.log('Ingreso actualizado:', res2.rows[0]);
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await pool.end();
  }
}

testUpdate();
