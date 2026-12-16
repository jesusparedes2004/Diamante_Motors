// Función corregida para generarReporteTecnicos
// Esta función reemplaza la versión corrupta en reportesController.js

const generarReporteTecnicos = async (req, res) => {
  const { fechaInicio, fechaFin } = req.query;

  try {
    // Construir condiciones de fecha para el JOIN
    const params = [];
    let paramIndex = 1;
    let fechaConditions = '';

    if (fechaInicio && fechaFin) {
      fechaConditions = ` AND os.fecha_ingreso >= $${paramIndex} AND os.fecha_ingreso <= $${paramIndex + 1}`;
      params.push(fechaInicio, fechaFin);
      paramIndex += 2;
    } else if (fechaInicio) {
      fechaConditions = ` AND os.fecha_ingreso >= $${paramIndex}`;
      params.push(fechaInicio);
      paramIndex++;
    } else if (fechaFin) {
      fechaConditions = ` AND os.fecha_ingreso <= $${paramIndex}`;
      params.push(fechaFin);
      paramIndex++;
    }

    // Query para obtener tecnicos con sus estadisticas
    let queryTecnicos = `
      SELECT 
        u.id,
        u.nombre,
        u.email,
        r.nombre as rol,
        u.nivel_tecnico,
        u.especialidad,
        COUNT(DISTINCT CASE WHEN os.estado = 'completada' THEN os.id END) as ordenes_completadas,
        COUNT(DISTINCT CASE WHEN os.estado IN ('diagnostico', 'reparacion') THEN os.id END) as ordenes_en_proceso,
        COUNT(DISTINCT os.id) as total_ordenes
      FROM usuario u
      JOIN rol r ON u.rol_id = r.id
      LEFT JOIN orden_servicio os ON u.id = os.tecnico_asignado${fechaConditions}
      WHERE u.rol_id = 5
      GROUP BY u.id, u.nombre, u.email, r.nombre, u.nivel_tecnico, u.especialidad 
      ORDER BY ordenes_completadas DESC
    `;

    console.log('Query Tecnicos:', queryTecnicos);
    console.log('Params:', params);

    const resultTecnicos = await pool.query(queryTecnicos, params);
    const tecnicos = resultTecnicos.rows;
    
    console.log('Total tecnicos encontrados:', tecnicos.length);
    console.log('Tecnicos:', tecnicos);

    // Query para tipos de servicio por tecnico
    let queryTipos = `
      SELECT 
        u.id as tecnico_id,
        os.tipo_servicio,
        COUNT(*) as cantidad
      FROM usuario u
      JOIN rol r ON u.rol_id = r.id
      JOIN orden_servicio os ON u.id = os.tecnico_asignado
      WHERE u.rol_id = 5 AND os.estado = 'completada'
    `;

    const paramsTipos = [];
    let paramIndexTipos = 1;

    if (fechaInicio) {
      queryTipos += ` AND os.fecha_ingreso >= $${paramIndexTipos}`;
      paramsTipos.push(fechaInicio);
      paramIndexTipos++;
    }

    if (fechaFin) {
      queryTipos += ` AND os.fecha_ingreso <= $${paramIndexTipos}`;
      paramsTipos.push(fechaFin);
      paramIndexTipos++;
    }

    queryTipos += ` GROUP BY u.id, os.tipo_servicio`;

    console.log('Query Tipos:', queryTipos);
    console.log('Params Tipos:', paramsTipos);

    const resultTipos = await pool.query(queryTipos, paramsTipos);

    // Crear el PDF
    const doc = new PDFDocument({ size: 'letter', margin: 50 });
    const filename = `reporte-tecnicos-${new Date().toISOString().split('T')[0]}.pdf`;
    const filepath = path.join(__dirname, '../../uploads', filename);

    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Configuracion de colores
    const COLORS = {
      primary: '#2563eb',
      secondary: '#64748b',
      success: '#10b981',
      warning: '#f59e0b',
      danger: '#ef4444',
      light: '#f1f5f9'
    };

    // Encabezado del reporte
    doc.fontSize(20).fillColor(COLORS.primary).text('Reporte de Desempeño de Técnicos', { align: 'center' });
    doc.moveDown(0.5);
    
    if (fechaInicio && fechaFin) {
      doc.fontSize(12).fillColor(COLORS.secondary).text(
        `Período: ${fechaInicio} a ${fechaFin}`, 
        { align: 'center' }
      );
    }
    
    doc.moveDown(2);

    // Resumen general
    const totalOrdenes = tecnicos.reduce((sum, t) => sum + parseInt(t.total_ordenes), 0);
    const totalCompletadas = tecnicos.reduce((sum, t) => sum + parseInt(t.ordenes_completadas), 0);
    
    doc.fontSize(14).fillColor(COLORS.primary).text('Resumen General', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12).fillColor('#000');
    doc.text(`Total de Técnicos: ${tecnicos.length}`);
    doc.text(`Órdenes Totales: ${totalOrdenes}`);
    doc.text(`Órdenes Completadas: ${totalCompletadas}`);
    doc.moveDown(2);

    // Listado de técnicos
    doc.fontSize(14).fillColor(COLORS.primary).text('Desempeño por Técnico', { underline: true });
    doc.moveDown(1);

    tecnicos.forEach((tecnico, index) => {
      doc.fontSize(12).fillColor('#000').text(`${index + 1}. ${tecnico.nombre}`, { continued: true });
      doc.fillColor(COLORS.secondary).text(` (${tecnico.email})`);
      
      if (tecnico.nivel_tecnico) {
        doc.fontSize(10).fillColor(COLORS.secondary).text(`   Nivel: ${tecnico.nivel_tecnico}`);
      }
      if (tecnico.especialidad) {
        doc.text(`   Especialidad: ${tecnico.especialidad}`);
      }
      
      doc.fontSize(10).fillColor('#000');
      doc.text(`   Órdenes completadas: ${tecnico.ordenes_completadas}`);
      doc.text(`   Órdenes en proceso: ${tecnico.ordenes_en_proceso}`);
      doc.text(`   Total órdenes: ${tecnico.total_ordenes}`);
      doc.moveDown(0.5);
    });

    // Agregar pie de pagina
    doc.fontSize(8).fillColor(COLORS.secondary).text(
      'Página 1', 
      50, 750, 
      { width: 500, align: 'center' }
    );

    doc.end();

    stream.on('finish', () => {
      res.download(filepath, filename, (err) => {
        if (err) {
          console.error('Error al descargar el archivo:', err);
          res.status(500).json({ error: 'Error al descargar el reporte' });
        }
      });
    });

  } catch (error) {
    console.error('Error al generar reporte de tecnicos:', error);
    res.status(500).json({ error: 'Error al generar el reporte de técnicos' });
  }
};

console.log('Función generarReporteTecnicos lista para copiar');
