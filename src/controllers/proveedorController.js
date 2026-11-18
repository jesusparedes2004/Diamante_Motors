const pool = require('../config/db');

// Obtener todos los proveedores
const obtenerProveedores = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, nombre, contacto, telefono, email, direccion
      FROM proveedor
      ORDER BY nombre
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error al obtener proveedores:', error);
    res.status(500).json({ error: 'Error al obtener proveedores' });
  }
};

// Crear proveedor
const crearProveedor = async (req, res) => {
  const { nombre, contacto, telefono, email, direccion } = req.body;
  
  try {
    const result = await pool.query(`
      INSERT INTO proveedor (nombre, contacto, telefono, email, direccion)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [nombre, contacto, telefono, email, direccion]);
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error al crear proveedor:', error);
    res.status(500).json({ error: 'Error al crear proveedor' });
  }
};

module.exports = {
  obtenerProveedores,
  crearProveedor
};
