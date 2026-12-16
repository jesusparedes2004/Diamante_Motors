const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT
});

async function verificarRoles() {
  try {
    const result = await pool.query('SELECT * FROM rol');
    console.log('Roles disponibles:');
    console.table(result.rows);
    
    const usuarios = await pool.query('SELECT u.id, u.nombre, u.rol_id, r.nombre as rol FROM usuario u JOIN rol r ON u.rol_id = r.id');
    console.log('\nUsuarios:');
    console.table(usuarios.rows);
    
    // Buscar el ID correcto del rol de técnico
    const rolTecnico = result.rows.find(r => r.nombre.toLowerCase().includes('tecnico') || r.nombre.toLowerCase().includes('técnico'));
    
    if (rolTecnico) {
      console.log(`\n✅ Rol de técnico encontrado: ID = ${rolTecnico.id}, nombre = "${rolTecnico.nombre}"`);
      console.log(`\nPara corregir el query, usa: WHERE u.rol_id = ${rolTecnico.id}`);
    } else {
      console.log('\n❌ No se encontró rol de técnico. Roles disponibles:', result.rows.map(r => r.nombre));
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

verificarRoles();
