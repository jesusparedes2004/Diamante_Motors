const pool = require('../config/db');
const neonPool = require('../config/neonDb');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configuración de multer para guardar fotos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/ordenes';
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    cb(null, `orden_${timestamp}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB máximo
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|mp4|webm|mov/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/');
    if (extname || mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes y videos'));
    }
  }
});

// POST /api/fotos/orden/:ordenId — Subir foto(s) de una orden
const subirFotos = async (req, res) => {
  const { ordenId } = req.params;
  const { tipo } = req.body; // 'ingreso', 'proceso', 'entrega'
  const files = req.files;

  if (!files || files.length === 0) {
    return res.status(400).json({ error: 'No se recibieron archivos' });
  }

  if (!tipo || !['ingreso', 'proceso', 'entrega'].includes(tipo)) {
    return res.status(400).json({ error: 'Tipo de archivo inválido' });
  }

  try {
    // Verificar que la orden existe
    const ordenExiste = await pool.query('SELECT id FROM orden_servicio WHERE id = $1', [ordenId]);
    if (ordenExiste.rows.length === 0) {
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    // Insertar cada foto en la BD
    const fotosInsertadas = [];
    for (const file of files) {
      const result = await pool.query(
        `INSERT INTO foto_orden (orden_id, tipo, ruta_archivo, nombre_archivo, fecha_captura)
         VALUES ($1, $2, $3, $4, NOW())
         RETURNING id, orden_id, tipo, ruta_archivo, nombre_archivo, fecha_captura`,
        [ordenId, tipo, file.path, file.filename]
      );
      fotosInsertadas.push(result.rows[0]);
    }

    res.json({
      success: true,
      fotos: fotosInsertadas,
      mensaje: `${fotosInsertadas.length} archivo(s) guardado(s) correctamente`
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/fotos/orden/:ordenId — Obtener todas las fotos de una orden
const getFotosPorOrden = async (req, res) => {
  const { ordenId } = req.params;
  const { tipo } = req.query; // opcional: filtrar por tipo

  try {
    console.log('🔍 [FOTOS] GET fotos/videos para orden:', ordenId);
    console.log('🔍 [FOTOS] Tipo solicitado:', tipo);
    
    // Si es una orden remota de Neon (prefijos R- o N-)
    if (String(ordenId).startsWith('R-') || String(ordenId).startsWith('N-')) {
      console.log('📡 [FOTOS] Es orden de Neon, buscando en Neon...');
      
      if (!neonPool) {
        console.error('❌ [FOTOS] neonPool no está disponible');
        return res.json([]);
      }
      
      const idIngreso = ordenId.replace(/^[RN]-/, '');
      console.log('🔍 [FOTOS] ID de ingreso extraído:', idIngreso);
      
      // Obtener fotos desde Neon
      console.log('📸 [FOTOS] Consultando tabla foto_ingreso...');
      const fotosResult = await neonPool.query(
        'SELECT id_foto, id_ingreso, imagen, descripcion, creado_en FROM foto_ingreso WHERE id_ingreso = $1 ORDER BY creado_en ASC',
        [idIngreso]
      );
      console.log(`✅ [FOTOS] Encontradas ${fotosResult.rows.length} fotos`);
      
      // Obtener videos desde Neon
      console.log('🎥 [FOTOS] Consultando tabla video_ingreso...');
      const videosResult = await neonPool.query(
        'SELECT id_video, id_ingreso, video, descripcion, creado_en FROM video_ingreso WHERE id_ingreso = $1 ORDER BY creado_en ASC',
        [idIngreso]
      );
      console.log(`✅ [FOTOS] Encontrados ${videosResult.rows.length} videos`);
      
      // Función auxiliar para detectar el tipo MIME de una imagen por sus magic bytes
      const detectarTipoImagen = (buffer) => {
        if (!buffer || buffer.length < 4) return 'image/jpeg';
        
        const hex = buffer.toString('hex', 0, 4);
        
        if (hex.startsWith('ffd8ff')) return 'image/jpeg';
        if (hex.startsWith('89504e47')) return 'image/png';
        if (hex.startsWith('47494638')) return 'image/gif';
        if (hex.startsWith('52494646')) return 'image/webp';
        
        return 'image/jpeg'; // Fallback
      };
      
      // Convertir fotos binarias a base64
      const fotos = fotosResult.rows.map(foto => {
        const mimeType = detectarTipoImagen(foto.imagen);
        const extension = mimeType.split('/')[1];
        
        return {
          id: `foto-${foto.id_foto}`,
          orden_id: ordenId,
          tipo: 'ingreso',
          nombre_archivo: `foto_${foto.id_foto}.${extension}`,
          fecha_captura: foto.creado_en,
          descripcion: foto.descripcion,
          es_video: false,
          // Convertir buffer a base64 para mostrar en el frontend
          data_url: `data:${mimeType};base64,${foto.imagen.toString('base64')}`
        };
      });
      
      // Convertir videos binarios a base64
      const videos = videosResult.rows.map(video => ({
        id: `video-${video.id_video}`,
        orden_id: ordenId,
        tipo: 'ingreso',
        nombre_archivo: `video_${video.id_video}.mp4`,
        fecha_captura: video.creado_en,
        descripcion: video.descripcion,
        es_video: true,
        // Convertir buffer a base64 para mostrar en el frontend
        data_url: `data:video/mp4;base64,${video.video.toString('base64')}`
      }));
      
      // Combinar fotos y videos
      const medios = [...fotos, ...videos].sort((a, b) => 
        new Date(a.fecha_captura) - new Date(b.fecha_captura)
      );
      
      console.log(`📤 [FOTOS] Enviando ${medios.length} medios al frontend`);
      console.log('📤 [FOTOS] Resumen:', medios.map(m => ({ id: m.id, tipo: m.es_video ? 'video' : 'foto', nombre: m.nombre_archivo })));
      
      return res.json(medios);
    }

    // Orden local
    let query = 'SELECT * FROM foto_orden WHERE orden_id = $1';
    const params = [ordenId];

    if (tipo) {
      query += ' AND tipo = $2';
      params.push(tipo);
    }

    query += ' ORDER BY fecha_captura ASC';

    const result = await pool.query(query, params);
    res.json(result.rows);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// DELETE /api/fotos/:fotoId — Eliminar una foto
const eliminarFoto = async (req, res) => {
  const { fotoId } = req.params;

  try {
    // Obtener la ruta del archivo antes de eliminar el registro
    const result = await pool.query('SELECT ruta_archivo FROM foto_orden WHERE id = $1', [fotoId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Foto no encontrada' });
    }

    const rutaArchivo = result.rows[0].ruta_archivo;

    // Eliminar registro de la BD
    await pool.query('DELETE FROM foto_orden WHERE id = $1', [fotoId]);

    // Eliminar archivo físico
    if (fs.existsSync(rutaArchivo)) {
      fs.unlinkSync(rutaArchivo);
    }

    res.json({ success: true, mensaje: 'Foto eliminada' });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { upload, subirFotos, getFotosPorOrden, eliminarFoto };
