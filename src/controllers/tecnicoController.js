const pool = require('../config/db');
const bcrypt = require('bcrypt');

/**
 * Obtener todos los técnicos activos
 */
const obtenerTecnicos = async (req, res) => {
  try {
    const query = `
      SELECT 
        id,
        nombre,
        apellido_paterno,
        apellido_materno,
        email,
        telefono,
        nivel_tecnico,
        especialidad,
        activo,
        fecha_creacion
      FROM tecnico
      WHERE activo = true
      ORDER BY nombre, apellido_paterno
    `;

    const result = await pool.query(query);

    res.json({
      success: true,
      data: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    console.error('Error al obtener técnicos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener técnicos',
      error: error.message
    });
  }
};

/**
 * Obtener un técnico por ID
 */
const obtenerTecnicoPorId = async (req, res) => {
  try {
    const { id } = req.params;

    const query = `
      SELECT 
        id,
        nombre,
        apellido_paterno,
        apellido_materno,
        email,
        telefono,
        nivel_tecnico,
        especialidad,
        activo,
        fecha_creacion,
        fecha_actualizacion
      FROM tecnico
      WHERE id = $1
    `;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Técnico no encontrado'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error al obtener técnico:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener técnico',
      error: error.message
    });
  }
};

/**
 * Crear un nuevo técnico
 */
const crearTecnico = async (req, res) => {
  try {
    const {
      nombre,
      apellido_paterno,
      apellido_materno,
      email,
      telefono,
      nivel_tecnico,
      especialidad,
      password
    } = req.body;

    // Validaciones
    if (!nombre || !apellido_paterno || !email || !nivel_tecnico || !password) {
      return res.status(400).json({
        success: false,
        message: 'Faltan campos requeridos: nombre, apellido_paterno, email, nivel_tecnico, password'
      });
    }

    // Validar nivel técnico
    if (!['A', 'B', 'C'].includes(nivel_tecnico)) {
      return res.status(400).json({
        success: false,
        message: 'Nivel técnico inválido. Debe ser A, B o C'
      });
    }

    // Verificar si el email ya existe
    const emailExists = await pool.query(
      'SELECT id FROM tecnico WHERE email = $1',
      [email]
    );

    if (emailExists.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'El email ya está registrado'
      });
    }

    // Hashear contraseña
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Insertar nuevo técnico
    const query = `
      INSERT INTO tecnico (
        nombre,
        apellido_paterno,
        apellido_materno,
        email,
        telefono,
        nivel_tecnico,
        especialidad,
        password,
        activo
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
      RETURNING id, nombre, apellido_paterno, apellido_materno, email, telefono, nivel_tecnico, especialidad, activo, fecha_creacion
    `;

    const values = [
      nombre,
      apellido_paterno,
      apellido_materno || null,
      email,
      telefono || null,
      nivel_tecnico,
      especialidad || null,
      hashedPassword
    ];

    const result = await pool.query(query, values);

    res.status(201).json({
      success: true,
      message: 'Técnico creado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error al crear técnico:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear técnico',
      error: error.message
    });
  }
};

/**
 * Actualizar un técnico
 */
const actualizarTecnico = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nombre,
      apellido_paterno,
      apellido_materno,
      email,
      telefono,
      nivel_tecnico,
      especialidad,
      activo
    } = req.body;

    // Verificar si el técnico existe
    const tecnicoExists = await pool.query(
      'SELECT id FROM tecnico WHERE id = $1',
      [id]
    );

    if (tecnicoExists.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Técnico no encontrado'
      });
    }

    // Si se actualiza el email, verificar que no exista en otro técnico
    if (email) {
      const emailExists = await pool.query(
        'SELECT id FROM tecnico WHERE email = $1 AND id != $2',
        [email, id]
      );

      if (emailExists.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'El email ya está registrado en otro técnico'
        });
      }
    }

    // Validar nivel técnico si se proporciona
    if (nivel_tecnico && !['A', 'B', 'C'].includes(nivel_tecnico)) {
      return res.status(400).json({
        success: false,
        message: 'Nivel técnico inválido. Debe ser A, B o C'
      });
    }

    const query = `
      UPDATE tecnico
      SET 
        nombre = COALESCE($1, nombre),
        apellido_paterno = COALESCE($2, apellido_paterno),
        apellido_materno = COALESCE($3, apellido_materno),
        email = COALESCE($4, email),
        telefono = COALESCE($5, telefono),
        nivel_tecnico = COALESCE($6, nivel_tecnico),
        especialidad = COALESCE($7, especialidad),
        activo = COALESCE($8, activo),
        fecha_actualizacion = CURRENT_TIMESTAMP
      WHERE id = $9
      RETURNING id, nombre, apellido_paterno, apellido_materno, email, telefono, nivel_tecnico, especialidad, activo, fecha_actualizacion
    `;

    const values = [
      nombre,
      apellido_paterno,
      apellido_materno,
      email,
      telefono,
      nivel_tecnico,
      especialidad,
      activo,
      id
    ];

    const result = await pool.query(query, values);

    res.json({
      success: true,
      message: 'Técnico actualizado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error al actualizar técnico:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar técnico',
      error: error.message
    });
  }
};

/**
 * Dar de baja un técnico (soft delete)
 */
const eliminarTecnico = async (req, res) => {
  try {
    const { id } = req.params;

    const query = `
      UPDATE tecnico
      SET activo = false, fecha_actualizacion = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, nombre, apellido_paterno, activo
    `;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Técnico no encontrado'
      });
    }

    res.json({
      success: true,
      message: 'Técnico dado de baja exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error al eliminar técnico:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar técnico',
      error: error.message
    });
  }
};

module.exports = {
  obtenerTecnicos,
  obtenerTecnicoPorId,
  crearTecnico,
  actualizarTecnico,
  eliminarTecnico
};
