const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'diamante_motors',
  password: process.env.DB_PASSWORD || '',
  port: process.env.DB_PORT || 5432
});

async function investigar() {
  try {
    console.log('=== INVESTIGANDO BASE DE DATOS LOCAL ===\n');
    
    // 1. Ver TODOS los roles
    const roles = await pool.query('SELECT * FROM rol ORDER BY id');
    console.log('TODOS los roles:');
    console.table(roles.rows);
    
    // 2. Ver TODOS los usuarios con sus roles
    const usuarios = await pool.query(`
      SELECT u.id, u.nombre, u.email, u.rol_id, r.nombre as rol_nombre 
      FROM usuario u 
      JOIN rol r ON u.rol_id = r.id 
      ORDER BY u.id
    `);
    console.log('\nTODOS los usuarios:');
    console.table(usuarios.rows);
    
    // 3. Ver las órdenes
    const ordenes = await pool.query(`
      SELECT id, tecnico_asignado, estado, fecha_ingreso 
      FROM orden_servicio 
      LIMIT 5
    `);
    console.log('\nPrimeras 5 órdenes:');
    console.table(ordenes.rows);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

investigar();
