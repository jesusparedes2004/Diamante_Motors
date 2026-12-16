// Script para reemplazar la función generarReporteTecnicos
const fs = require('fs');
const path = require('path');

// Leer archivo original
const filePath = path.join(__dirname, '..', 'src', 'controllers', 'reportesController.js');
const content = fs.readFileSync(filePath, 'utf8');
const lines = content.split('\n');

console.log('Total líneas en archivo:', lines.length);

// Buscar inicio y fin de la función
let startLine = -1;
let endLine = -1;

for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('const generarReporteTecnicos = async')) {
    startLine = i;
    console.log('Función inicia en línea:', i + 1);
  }
  if (startLine !== -1 && lines[i].includes('const generarReporteInventario = async')) {
    endLine = i;
    console.log('Función termina en línea:', i);
    break;
  }
}

if (startLine === -1 || endLine === -1) {
  console.error('No se pudo encontrar la función');
  process.exit(1);
}

// Nueva función
const nuevaFuncion = `const generarReporteTecnicos = async (req, res) => {
  const { fechaInicio, fechaFin } = req.query;

  try {
    console.log('=== GENERANDO REPORTE DE TÉCNICOS (BD LOCAL) ===');
    console.log('Rango de fechas:', fechaInicio, 'a', fechaFin);

    // Construir condiciones de fecha si se proporcionan
    let fechaConditions = '';
    const params = [];
    
    if (fechaInicio && fechaFin) {
      fechaConditions = \` AND os.fecha_ingreso BETWEEN $1 AND $2\`;
      params.push(fechaInicio, fechaFin);
    }

    // Query principal: obtener técnicos de la tabla TECNICO
    const queryTecnicos = \`
      SELECT 
        t.id,
        t.nombre,
        t.email,
        t.nivel_tecnico,
        t.especialidad,
        t.activo,
        COUNT(DISTINCT CASE WHEN os.estado = 'completada' THEN os.id END) as ordenes_completadas,
        COUNT(DISTINCT CASE WHEN os.estado IN ('diagnostico', 'reparacion') THEN os.id END) as ordenes_en_proceso,
        COUNT(DISTINCT os.id) as total_ordenes
      FROM tecnico t
      LEFT JOIN orden_servicio os ON t.id = os.tecnico_asignado\${fechaConditions}
      WHERE t.activo = true
      GROUP BY t.id, t.nombre, t.email, t.nivel_tecnico, t.especialidad, t.activo
      ORDER BY ordenes_completadas DESC
    \`;

    const resultTecnicos = await pool.query(queryTecnicos, params);
    const tecnicos = resultTecnicos.rows;

    console.log('Total técnicos encontrados:', tecnicos.length);
    console.log('Técnicos:', tecnicos.map(t => \`\${t.nombre} (\${t.nivel_tecnico || 'N/A'}) - \${t.ordenes_completadas} órdenes\`).join(', '));

    if (tecnicos.length === 0) {
      return res.status(404).json({ 
        message: 'No se encontraron técnicos activos' 
      });
    }

    // Query para obtener tipos de servicio por técnico
    let queryTipos = \`
      SELECT 
        t.id as tecnico_id,
        os.tipo_servicio,
        COUNT(*) as cantidad
      FROM tecnico t
      JOIN orden_servicio os ON t.id = os.tecnico_asignado
      WHERE t.activo = true AND os.estado = 'completada'
    \`;

    if (fechaInicio && fechaFin) {
      queryTipos += \` AND os.fecha_ingreso BETWEEN $1 AND $2\`;
    }

    queryTipos += \` GROUP BY t.id, os.tipo_servicio\`;

    const resultTipos = await pool.query(queryTipos, params);
    const tiposPorTecnico = resultTipos.rows;

    console.log('Tipos de servicio encontrados:', tiposPorTecnico.length);

    // Generar PDF
    const doc = new PDFDocument({ margin: 50, size: 'letter' });
    const buffers = [];

    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfData = Buffer.concat(buffers);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=reporte-tecnicos.pdf');
      res.send(pdfData);
    });

    // Encabezado
    doc.fontSize(20).text('DIAMANTE MOTORS', { align: 'center' });
    doc.fontSize(16).text('Reporte de Técnicos', { align: 'center' });
    doc.moveDown();

    if (fechaInicio && fechaFin) {
      doc.fontSize(10).text(\`Período: \${fechaInicio} a \${fechaFin}\`, { align: 'center' });
      doc.moveDown();
    }

    doc.fontSize(10).text(\`Fecha de generación: \${new Date().toLocaleString('es-MX')}\`, { align: 'center' });
    doc.moveDown(2);

    // Iterar sobre cada técnico
    tecnicos.forEach((tecnico, index) => {
      if (index > 0) {
        doc.addPage();
      }

      // Información del técnico
      doc.fontSize(14).text(\`Técnico: \${tecnico.nombre}\`, { underline: true });
      doc.moveDown(0.5);
      
      doc.fontSize(10);
      doc.text(\`Email: \${tecnico.email || 'No especificado'}\`);
      doc.text(\`Nivel: \${tecnico.nivel_tecnico || 'No especificado'}\`);
      doc.text(\`Especialidad: \${tecnico.especialidad || 'No especificada'}\`);
      doc.text(\`Estado: \${tecnico.activo ? 'Activo' : 'Inactivo'}\`);
      doc.moveDown();

      // Estadísticas
      doc.fontSize(12).text('Estadísticas:', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(10);
      doc.text(\`Órdenes completadas: \${tecnico.ordenes_completadas}\`);
      doc.text(\`Órdenes en proceso: \${tecnico.ordenes_en_proceso}\`);
      doc.text(\`Total de órdenes: \${tecnico.total_ordenes}\`);
      doc.moveDown();

      // Tipos de servicio
      const tiposDelTecnico = tiposPorTecnico.filter(t => t.tecnico_id === tecnico.id);
      
      if (tiposDelTecnico.length > 0) {
        doc.fontSize(12).text('Tipos de servicio completados:', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10);
        
        tiposDelTecnico.forEach(tipo => {
          doc.text(\`• \${tipo.tipo_servicio}: \${tipo.cantidad} órdenes\`);
        });
      } else {
        doc.fontSize(10).text('No hay servicios completados en este período', { italics: true });
      }

      doc.moveDown(2);
    });

    // Resumen general
    doc.addPage();
    doc.fontSize(14).text('Resumen General', { underline: true });
    doc.moveDown();
    doc.fontSize(10);
    doc.text(\`Total de técnicos activos: \${tecnicos.length}\`);
    doc.text(\`Total de órdenes completadas: \${tecnicos.reduce((sum, t) => sum + parseInt(t.ordenes_completadas), 0)}\`);
    doc.text(\`Total de órdenes en proceso: \${tecnicos.reduce((sum, t) => sum + parseInt(t.ordenes_en_proceso), 0)}\`);

    doc.end();

  } catch (error) {
    console.error('Error al generar reporte de técnicos:', error);
    res.status(500).json({ 
      message: 'Error al generar el reporte de técnicos',
      error: error.message 
    });
  }
};

`;

// Reconstruir archivo
const newLines = [
  ...lines.slice(0, startLine),
  nuevaFuncion,
  ...lines.slice(endLine)
];

const newContent = newLines.join('\n');

// Guardar
fs.writeFileSync(filePath, newContent, 'utf8');

console.log('✅ Función reemplazada exitosamente');
console.log('Líneas eliminadas:', endLine - startLine);
console.log('Nuevas líneas de la función:', nuevaFuncion.split('\n').length);
