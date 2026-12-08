const pool = require('../config/db');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Configuracion de fuentes y colores
const COLORS = {
 primary: '#2563eb',
 secondary: '#64748b',
 success: '#22c55e',
 warning: '#f59e0b',
 danger: '#ef4444',
 dark: '#1e293b',
 light: '#f8fafc'
};

// Funcion auxiliar para formatear fechas
const formatDate = (date) => {
 if (!date) return 'N/A';
 return new Date(date).toLocaleDateString('es-MX', {
 year: 'numeric',
 month: 'long',
 day: 'numeric'
 });
};

// Funcion auxiliar para agregar encabezado al PDF
const addHeader = (doc, titulo) => {
 doc
 .fillColor(COLORS.primary)
 .fontSize(24)
 .text('Diamante Motors', 50, 50, { features: ['liga', 'kern'] })
 .fontSize(12)
 .fillColor(COLORS.secondary)
 .text('Sistema de Gestion de Taller Automotriz', 50, 80, { features: ['liga', 'kern'] });

 doc
 .fillColor(COLORS.dark)
 .fontSize(18)
 .text(titulo, 50, 120, { features: ['liga', 'kern'] })
 .fontSize(10)
 .fillColor(COLORS.secondary)
 .text(`Generado: ${formatDate(new Date())} - ${new Date().toLocaleTimeString('es-MX')}`, 50, 145);

 // Linea separadora
 doc
 .strokeColor(COLORS.primary)
 .lineWidth(2)
 .moveTo(50, 170)
 .lineTo(550, 170)
 .stroke();

 return 190; // Retorna posicion Y donde termina el header
};

// Funcion auxiliar para agregar pie de pagina
const addFooter = (doc, pageNum) => {
 const bottomY = doc.page.height - 50;
 doc
 .fontSize(8)
 .fillColor(COLORS.secondary)
 .text(
 `Pagina ${pageNum || 1}`,
 50,
 bottomY,
 { align: 'center', width: 500 }
 );
};

// REPORTE 1: Ordenes de Servicio
const generarReporteOrdenes = async (req, res) => {
 const { fechaInicio, fechaFin, estado, tecnico_id, tipo_servicio } = req.query;

 try {
 // Construir query con filtros dinamicos
 let query = `
 SELECT 
 os.*,
 v.marca, v.modelo, v.anio, v.placas,
 c.nombre as cliente_nombre, c.telefono as cliente_telefono,
 u.nombre as tecnico_nombre,
 COUNT(DISTINCT a.id) as total_asignaciones
 FROM orden_servicio os
 LEFT JOIN vehiculo v ON os.vehiculo_id = v.id
 LEFT JOIN cliente c ON v.cliente_id = c.id
 LEFT JOIN usuario u ON os.tecnico_asignado = u.id
 LEFT JOIN asignacion a ON os.id = a.orden_id
 WHERE 1=1
 `;

 const params = [];
 let paramIndex = 1;

 if (fechaInicio) {
 query += ` AND os.fecha_ingreso >= $${paramIndex}`;
 params.push(fechaInicio);
 paramIndex++;
 }

 if (fechaFin) {
 query += ` AND os.fecha_ingreso <= $${paramIndex}`;
 params.push(fechaFin);
 paramIndex++;
 }

 if (estado) {
 query += ` AND os.estado = $${paramIndex}`;
 params.push(estado);
 paramIndex++;
 }

 if (tecnico_id) {
 query += ` AND os.tecnico_asignado = $${paramIndex}`;
 params.push(tecnico_id);
 paramIndex++;
 }

 if (tipo_servicio) {
 query += ` AND os.tipo_servicio = $${paramIndex}`;
 params.push(tipo_servicio);
 paramIndex++;
 }

 query += ` GROUP BY os.id, v.id, c.id, u.id ORDER BY os.fecha_ingreso DESC`;

 const result = await pool.query(query, params);
 const ordenes = result.rows;

 // Crear PDF
 const doc = new PDFDocument({ margin: 50, size: 'letter' });
 const filename = `reporte-ordenes-${Date.now()}.pdf`;
 const filepath = path.join(__dirname, '../../temp', filename);

 // Asegurar que existe el directorio temp
 const tempDir = path.join(__dirname, '../../temp');
 if (!fs.existsSync(tempDir)) {
 fs.mkdirSync(tempDir, { recursive: true });
 }

 const stream = fs.createWriteStream(filepath);
 doc.pipe(stream);

 // Header
 let yPos = addHeader(doc, 'Reporte de Ordenes de Servicio');

 // Filtros aplicados
 doc.fontSize(10).fillColor(COLORS.secondary);
 if (fechaInicio || fechaFin || estado || tecnico_id || tipo_servicio) {
 doc.text('Filtros aplicados:', 50, yPos);
 yPos += 15;
 
 if (fechaInicio) {
 doc.text(`- Desde: ${formatDate(fechaInicio)}`, 60, yPos);
 yPos += 12;
 }
 if (fechaFin) {
 doc.text(`- Hasta: ${formatDate(fechaFin)}`, 60, yPos);
 yPos += 12;
 }
 if (estado) {
 doc.text(`- Estado: ${estado}`, 60, yPos);
 yPos += 12;
 }
 if (tipo_servicio) {
 doc.text(`- Tipo: ${tipo_servicio}`, 60, yPos);
 yPos += 12;
 }
 yPos += 10;
 }

 // Resumen
 doc.fontSize(12).fillColor(COLORS.dark);
 doc.text(`Total de ordenes: ${ordenes.length}`, 50, yPos);
 yPos += 30;

 // Tabla de ordenes
 ordenes.forEach((orden, index) => {
 // Verificar si necesitamos nueva pagina
 if (yPos > 700) {
 doc.addPage(); pageNum++;
 yPos = 50;
 }

 // Fondo alternado para filas
 if (index % 2 === 0) {
 doc.rect(45, yPos - 5, 510, 80).fillColor(COLORS.light).fill();
 }

 // Contenido de la orden
 doc.fontSize(11).fillColor(COLORS.dark);
 doc.text(`Orden #${orden.id}`, 50, yPos, { bold: true });
 
 doc.fontSize(9).fillColor(COLORS.secondary);
 doc.text(`${orden.marca} ${orden.modelo} ${orden.anio} - ${orden.placa}`, 50, yPos + 15);
 doc.text(`Cliente: ${orden.cliente_nombre}`, 50, yPos + 28);
 doc.text(`Fecha: ${formatDate(orden.fecha_ingreso)}`, 50, yPos + 41);
 
 // Estado con color
 const estadoColor = orden.estado === 'completada' ? COLORS.success :
 orden.estado === 'reparacion' ? COLORS.warning :
 orden.estado === 'cancelada' ? COLORS.danger : COLORS.secondary;
 
 doc.fillColor(estadoColor);
 doc.text(`Estado: ${orden.estado}`, 300, yPos);
 
 doc.fillColor(COLORS.secondary);
 doc.text(`Tipo: ${orden.tipo_servicio || 'N/A'}`, 300, yPos + 15);
 doc.text(`Tecnico: ${orden.tecnico_nombre || 'Sin asignar'}`, 300, yPos + 28);
 doc.text(`Asignaciones: ${orden.total_asignaciones}`, 300, yPos + 41);

 yPos += 90;
 });

 // Footer
 addFooter(doc, pageNum);

 doc.end();

 // Esperar a que termine de escribir
 stream.on('finish', () => {
 res.download(filepath, filename, (err) => {
 if (err) {
 console.error('Error al descargar PDF:', err);
 }
 // Eliminar archivo temporal despues de descarga
 fs.unlink(filepath, (unlinkErr) => {
 if (unlinkErr) console.error('Error al eliminar temp file:', unlinkErr);
 });
 });
 });

 } catch (error) {
 console.error('Error al generar reporte de ordenes:', error);
 res.status(500).json({ error: 'Error al generar reporte de ordenes' });
 }
};

// REPORTE 2: Desempeno de Tecnicos
const generarReporteTecnicos = async (req, res) => {
 const { fechaInicio, fechaFin } = req.query;

 try {
 let query = `
 SELECT 
 u.id,
 u.nombre,
 u.email,
 COUNT(DISTINCT CASE WHEN os.estado = 'completada' THEN os.id END) as ordenes_completadas,
 COUNT(DISTINCT CASE WHEN os.estado IN ('diagnostico', 'reparacion') THEN os.id END) as ordenes_en_proceso,
 COUNT(DISTINCT os.id) as total_ordenes,
 AVG(CASE 
 WHEN os.tiempo_real_horas IS NOT NULL 
 THEN os.tiempo_real_horas 
 ELSE NULL 
 END) as tiempo_promedio_real,
 AVG(CASE 
 WHEN os.tiempo_estimado_horas IS NOT NULL 
 THEN os.tiempo_estimado_horas 
 ELSE NULL 
 END) as tiempo_promedio_estimado
 FROM usuario u
 LEFT JOIN orden_servicio os ON u.id = os.tecnico_asignado
 WHERE u.rol_id IN (5, 6, 7)
 `;

 const params = [];
 let paramIndex = 1;

 if (fechaInicio) {
 query += ` AND os.fecha_ingreso >= $${paramIndex}`;
 params.push(fechaInicio);
 paramIndex++;
 }

 if (fechaFin) {
 query += ` AND os.fecha_ingreso <= $${paramIndex}`;
 params.push(fechaFin);
 paramIndex++;
 }

 query += ` GROUP BY u.id, u.nombre, u.email ORDER BY ordenes_completadas DESC`;

 const result = await pool.query(query, params);
 const tecnicos = result.rows;

 // Crear PDF
 const doc = new PDFDocument({ margin: 50, size: 'letter' });
 const filename = `reporte-tecnicos-${Date.now()}.pdf`;
 const filepath = path.join(__dirname, '../../temp', filename);

 const tempDir = path.join(__dirname, '../../temp');
 if (!fs.existsSync(tempDir)) {
 fs.mkdirSync(tempDir, { recursive: true });
 }

 const stream = fs.createWriteStream(filepath);
 doc.pipe(stream);

 // Header
 let yPos = addHeader(doc, 'Reporte de Desempeno de Tecnicos');

 // Filtros
 doc.fontSize(10).fillColor(COLORS.secondary);
 if (fechaInicio || fechaFin) {
 doc.text('Periodo:', 50, yPos);
 yPos += 15;
 if (fechaInicio) doc.text(`- Desde: ${formatDate(fechaInicio)}`, 60, yPos);
 if (fechaInicio) yPos += 12;
 if (fechaFin) doc.text(`- Hasta: ${formatDate(fechaFin)}`, 60, yPos);
 if (fechaFin) yPos += 12;
 yPos += 10;
 }

 // Resumen general
 const totalCompletadas = tecnicos.reduce((sum, t) => sum + parseInt(t.ordenes_completadas), 0);
 const totalEnProceso = tecnicos.reduce((sum, t) => sum + parseInt(t.ordenes_en_proceso), 0);

 doc.fontSize(12).fillColor(COLORS.dark);
 doc.text(`Total tecnicos activos: ${tecnicos.length}`, 50, yPos);
 yPos += 15;
 doc.text(`Ordenes completadas (todos): ${totalCompletadas}`, 50, yPos);
 yPos += 15;
 doc.text(`Ordenes en proceso (todos): ${totalEnProceso}`, 50, yPos);
 yPos += 30;

 // Tabla de tecnicos
 tecnicos.forEach((tecnico, index) => {
 if (yPos > 680) {
 doc.addPage(); pageNum++;
 yPos = 50;
 }

 // Fondo alternado
 if (index % 2 === 0) {
 doc.rect(45, yPos - 5, 510, 95).fillColor(COLORS.light).fill();
 }

 // Nombre del tecnico
 doc.fontSize(12).fillColor(COLORS.primary);
 doc.text(tecnico.nombre, 50, yPos, { bold: true });

 // Metricas
 doc.fontSize(9).fillColor(COLORS.secondary);
 doc.text(`Email: ${tecnico.email}`, 50, yPos + 18);

 doc.fontSize(10).fillColor(COLORS.dark);
 doc.text(`Completadas: ${tecnico.ordenes_completadas}`, 50, yPos + 35);
 doc.text(`En proceso: ${tecnico.ordenes_en_proceso}`, 50, yPos + 50);
 doc.text(`Total: ${tecnico.total_ordenes}`, 50, yPos + 65);

 // Tiempos promedio
 const tiempoReal = parseFloat(tecnico.tiempo_promedio_real);
 const tiempoEst = parseFloat(tecnico.tiempo_promedio_estimado);
 
 doc.text(`Tiempo promedio: ${tiempoReal ? tiempoReal.toFixed(1) + 'h' : 'N/A'}`, 300, yPos + 35);
 
 if (tiempoReal && tiempoEst) {
 const eficiencia = ((tiempoEst / tiempoReal) * 100).toFixed(0);
 const efColor = eficiencia >= 90 ? COLORS.success : eficiencia >= 70 ? COLORS.warning : COLORS.danger;
 doc.fillColor(efColor);
 doc.text(`Eficiencia: ${eficiencia}%`, 300, yPos + 50);
 }

 yPos += 105;
 });

 addFooter(doc, pageNum);
 doc.end();

 stream.on('finish', () => {
 res.download(filepath, filename, (err) => {
 if (err) console.error('Error al descargar PDF:', err);
 fs.unlink(filepath, (unlinkErr) => {
 if (unlinkErr) console.error('Error al eliminar temp file:', unlinkErr);
 });
 });
 });

 } catch (error) {
 console.error('Error al generar reporte de tecnicos:', error);
 res.status(500).json({ error: 'Error al generar reporte de tecnicos' });
 }
};

// REPORTE 3: Inventario
const generarReporteInventario = async (req, res) => {
 const { fechaInicio, fechaFin, categoria } = req.query;

 try {
 // ═══════════════════════════════════════════════════════════════
 // 1. INVENTARIO ACTUAL CON MOVIMIENTOS DEL PERIODO
 // ═══════════════════════════════════════════════════════════════
 let queryInventario = `
 SELECT 
 i.*,
 p.nombre as proveedor_nombre,
 COALESCE(SUM(CASE WHEN mi.tipo = 'entrada' AND ($1::date IS NULL OR mi.fecha >= $1) AND ($2::date IS NULL OR mi.fecha <= $2) THEN mi.cantidad ELSE 0 END), 0) as entradas_periodo,
 COALESCE(SUM(CASE WHEN mi.tipo = 'salida' AND ($1::date IS NULL OR mi.fecha >= $1) AND ($2::date IS NULL OR mi.fecha <= $2) THEN mi.cantidad ELSE 0 END), 0) as salidas_periodo,
 COUNT(CASE WHEN ($1::date IS NULL OR mi.fecha >= $1) AND ($2::date IS NULL OR mi.fecha <= $2) THEN mi.id END) as movimientos_periodo
 FROM inventario i
 LEFT JOIN proveedor p ON i.proveedor_id = p.id
 LEFT JOIN movimiento_inventario mi ON i.id = mi.inventario_id
 `;

 const params = [fechaInicio || null, fechaFin || null];
 
 if (categoria) {
 queryInventario += ' WHERE i.categoria = $3';
 params.push(categoria);
 }

 queryInventario += ' GROUP BY i.id, p.nombre ORDER BY i.nombre_pieza';

 const resultInventario = await pool.query(queryInventario, params);
 const piezas = resultInventario.rows;

 // ═══════════════════════════════════════════════════════════════
 // 2. RESUMEN DE MOVIMIENTOS EN EL PERIODO
 // ═══════════════════════════════════════════════════════════════
 let queryResumen = `
 SELECT 
 COUNT(DISTINCT CASE WHEN tipo = 'entrada' THEN id END) as total_entradas,
 COUNT(DISTINCT CASE WHEN tipo = 'salida' THEN id END) as total_salidas,
 COALESCE(SUM(CASE WHEN tipo = 'entrada' THEN cantidad ELSE 0 END), 0) as cantidad_entradas,
 COALESCE(SUM(CASE WHEN tipo = 'salida' THEN cantidad ELSE 0 END), 0) as cantidad_salidas,
 COALESCE(SUM(CASE WHEN tipo = 'entrada' THEN cantidad * costo_unitario ELSE 0 END), 0) as valor_entradas,
 COALESCE(SUM(CASE WHEN tipo = 'salida' THEN cantidad * costo_unitario ELSE 0 END), 0) as valor_salidas
 FROM movimiento_inventario
 WHERE ($1::date IS NULL OR fecha >= $1)
 AND ($2::date IS NULL OR fecha <= $2)
 `;

 const resultResumen = await pool.query(queryResumen, [fechaInicio || null, fechaFin || null]);
 const resumen = resultResumen.rows[0];

 // ═══════════════════════════════════════════════════════════════
 // 3. TOP 10 PIEZAS MAS VENDIDAS EN EL PERIODO
 // ═══════════════════════════════════════════════════════════════
 let queryTopVentas = `
 SELECT 
 i.nombre_pieza,
 i.numero_parte,
 i.categoria,
 COALESCE(SUM(mi.cantidad), 0) as cantidad_vendida,
 COALESCE(SUM(mi.cantidad * mi.costo_unitario), 0) as valor_vendido
 FROM inventario i
 INNER JOIN movimiento_inventario mi ON i.id = mi.inventario_id
 WHERE mi.tipo = 'salida'
 AND ($1::date IS NULL OR mi.fecha >= $1)
 AND ($2::date IS NULL OR mi.fecha <= $2)
 GROUP BY i.id, i.nombre_pieza, i.numero_parte, i.categoria
 ORDER BY cantidad_vendida DESC
 LIMIT 10
 `;

 const resultTopVentas = await pool.query(queryTopVentas, [fechaInicio || null, fechaFin || null]);
 const topVentas = resultTopVentas.rows;

 // ═══════════════════════════════════════════════════════════════
 // 4. PROYECCION DE REABASTECIMIENTO
 // ═══════════════════════════════════════════════════════════════
 // Calcular tasa de consumo promedio diario y proyectar dias restantes
 const diasPeriodo = fechaInicio && fechaFin ? 
 Math.ceil((new Date(fechaFin) - new Date(fechaInicio)) / (1000 * 60 * 60 * 24)) : 30;
 
 const proyeccion = piezas
 .filter(p => p.salidas_periodo > 0)
 .map(p => {
 const consumoDiario = p.salidas_periodo / diasPeriodo;
 const diasRestantes = consumoDiario > 0 ? Math.floor(p.cantidad_disponible / consumoDiario) : 999;
 return {
 nombre_pieza: p.nombre_pieza,
 numero_parte: p.numero_parte,
 cantidad_disponible: p.cantidad_disponible,
 cantidad_minima: p.cantidad_minima,
 consumo_diario: consumoDiario.toFixed(2),
 dias_restantes: diasRestantes,
 urgente: diasRestantes < 7,
 cantidad_sugerida: Math.max(p.cantidad_minima * 2, Math.ceil(consumoDiario * 30))
 };
 })
 .sort((a, b) => a.dias_restantes - b.dias_restantes)
 .slice(0, 15);

 // Piezas con stock critico
 const stockCritico = piezas.filter(p => 
 p.cantidad_disponible <= (p.cantidad_minima || 5)
 );

 // ═══════════════════════════════════════════════════════════════════════════
 // GENERAR PDF CON ESTRUCTURA MEJORADA
 // ═══════════════════════════════════════════════════════════════════════════
 const doc = new PDFDocument({ margin: 50, size: 'letter' });
    let pageNum = 1;
 const filename = `reporte-inventario-${Date.now()}.pdf`;
 const filepath = path.join(__dirname, '../../temp', filename);

 const tempDir = path.join(__dirname, '../../temp');
 if (!fs.existsSync(tempDir)) {
 fs.mkdirSync(tempDir, { recursive: true });
 }

 const stream = fs.createWriteStream(filepath);
 doc.pipe(stream);

 // ───────────────────────────────────────────────────────────────────────────
 // HEADER
 // ───────────────────────────────────────────────────────────────────────────
 let yPos = addHeader(doc, 'Reporte de Inventario');

 // Filtros aplicados
 doc.fontSize(10).fillColor(COLORS.secondary);
 if (fechaInicio || fechaFin || categoria) {
 doc.text('Periodo de analisis:', 50, yPos);
 yPos += 15;
 if (fechaInicio) {
 doc.text(`- Desde: ${formatDate(fechaInicio)}`, 60, yPos);
 yPos += 12;
 }
 if (fechaFin) {
 doc.text(`- Hasta: ${formatDate(fechaFin)}`, 60, yPos);
 yPos += 12;
 }
 if (categoria) {
 doc.text(`- Categoria: ${categoria}`, 60, yPos);
 yPos += 12;
 }
 yPos += 10;
 } else {
 doc.text('Periodo: Historico completo', 50, yPos);
 yPos += 20;
 }

 // ───────────────────────────────────────────────────────────────────────────
 // SECCION 1: RESUMEN GENERAL
 // ───────────────────────────────────────────────────────────────────────────
 const valorTotal = piezas.reduce((sum, p) => 
 sum + (parseFloat(p.precio_unitario || 0) * parseInt(p.cantidad_disponible || 0)), 0
 );

 doc.fontSize(14).fillColor(COLORS.primary);
 doc.text('1. Resumen General del Inventario', 50, yPos);
 yPos += 25;

 // Tarjetas de resumen
 const cardWidth = 150;
 const cardHeight = 60;
 const cardSpacing = 10;

 // Card 1: Total de piezas
 doc.rect(50, yPos, cardWidth, cardHeight).fillColor('#e0f2fe').fill();
 doc.fontSize(10).fillColor(COLORS.secondary).text('Total de Piezas', 60, yPos + 10);
 doc.fontSize(20).fillColor(COLORS.primary).text(piezas.length.toString(), 60, yPos + 28);

 // Card 2: Valor total
 doc.rect(50 + cardWidth + cardSpacing, yPos, cardWidth, cardHeight).fillColor('#dcfce7').fill();
 doc.fontSize(10).fillColor(COLORS.secondary).text('Valor Total', 60 + cardWidth + cardSpacing, yPos + 10);
 doc.fontSize(16).fillColor(COLORS.success).text(`$${valorTotal.toLocaleString('es-MX', {minimumFractionDigits: 2})}`, 60 + cardWidth + cardSpacing, yPos + 28);

 // Card 3: Stock critico
 doc.rect(50 + (cardWidth + cardSpacing) * 2, yPos, cardWidth, cardHeight).fillColor('#fee2e2').fill();
 doc.fontSize(10).fillColor(COLORS.secondary).text('Stock Critico', 60 + (cardWidth + cardSpacing) * 2, yPos + 10);
 doc.fontSize(20).fillColor(COLORS.danger).text(stockCritico.length.toString(), 60 + (cardWidth + cardSpacing) * 2, yPos + 28);

 yPos += cardHeight + 30;

 // ───────────────────────────────────────────────────────────────────────────
 // SECCION 2: MOVIMIENTOS EN EL PERIODO
 // ───────────────────────────────────────────────────────────────────────────
 if (fechaInicio || fechaFin) {
 doc.fontSize(14).fillColor(COLORS.primary);
 doc.text('2. Movimientos en el Periodo', 50, yPos);
 yPos += 25;

 // Resumen de movimientos
 doc.fontSize(10).fillColor(COLORS.dark);
 doc.text(`ENTRADAS: ${resumen.total_entradas} movimientos (${resumen.cantidad_entradas} unidades)`, 60, yPos);
 yPos += 15;
 doc.text(` Valor: $${parseFloat(resumen.valor_entradas || 0).toLocaleString('es-MX', {minimumFractionDigits: 2})}`, 60, yPos);
 yPos += 20;

 doc.text(`SALIDAS: ${resumen.total_salidas} movimientos (${resumen.cantidad_salidas} unidades)`, 60, yPos);
 yPos += 15;
 doc.text(` Valor: $${parseFloat(resumen.valor_salidas || 0).toLocaleString('es-MX', {minimumFractionDigits: 2})}`, 60, yPos);
 yPos += 20;

 const saldo = parseInt(resumen.cantidad_entradas || 0) - parseInt(resumen.cantidad_salidas || 0);
 const saldoColor = saldo >= 0 ? COLORS.success : COLORS.danger;
 doc.fillColor(saldoColor);
 doc.text(`SALDO NETO: ${saldo > 0 ? '+' : ''}${saldo} unidades`, 60, yPos);
 yPos += 35;
 }

 // ───────────────────────────────────────────────────────────────────────────
 // SECCION 3: TOP 10 PIEZAS MAS VENDIDAS
 // ───────────────────────────────────────────────────────────────────────────
 if (topVentas.length > 0) {
 if (yPos > 680) {
 doc.addPage(); pageNum++;
 yPos = 50;
 }

 doc.fontSize(14).fillColor(COLORS.primary);
 doc.text('3. Top 10 Piezas Mas Vendidas', 50, yPos);
 yPos += 25;

 doc.fontSize(9).fillColor(COLORS.secondary);
 doc.text('Pieza', 60, yPos);
 doc.text('Cant.', 320, yPos);
 doc.text('Valor', 380, yPos);
 doc.text('Categoria', 460, yPos);
 yPos += 15;

 doc.strokeColor(COLORS.secondary).lineWidth(0.5)
 .moveTo(50, yPos).lineTo(550, yPos).stroke();
 yPos += 10;

 topVentas.forEach((item, index) => {
 if (yPos > 710) {
 doc.addPage(); pageNum++;
 yPos = 50;
 }

 // Fondo alternado
 if (index % 2 === 0) {
 doc.rect(45, yPos - 3, 510, 20).fillColor('#f8fafc').fill();
 }

 doc.fontSize(8).fillColor(COLORS.dark);
 doc.text(`${index + 1}. ${item.nombre_pieza.substring(0, 35)}`, 60, yPos, { width: 250 });
 doc.text(item.cantidad_vendida, 320, yPos);
 doc.text(`$${parseFloat(item.valor_vendido || 0).toLocaleString('es-MX', {minimumFractionDigits: 0})}`, 380, yPos);
 doc.text(item.categoria || 'N/A', 460, yPos);

 yPos += 20;
 });

 yPos += 15;
 }

 // ───────────────────────────────────────────────────────────────────────────
 // SECCION 4: ALERTAS DE STOCK CRITICO
 // ───────────────────────────────────────────────────────────────────────────
 if (stockCritico.length > 0) {
 if (yPos > 680) {
 doc.addPage(); pageNum++;
 yPos = 50;
 }

 doc.fontSize(14).fillColor(COLORS.danger);
 doc.text('4. Alertas de Stock Critico', 50, yPos);
 yPos += 25;

 doc.fontSize(9).fillColor(COLORS.secondary);
 doc.text('Estas piezas estan por debajo del stock minimo:', 60, yPos);
 yPos += 20;

 stockCritico.forEach((pieza, index) => {
 if (yPos > 710) {
 doc.addPage(); pageNum++;
 yPos = 50;
 }

 const porcentaje = ((pieza.cantidad_disponible / (pieza.cantidad_minima || 1)) * 100).toFixed(0);
 doc.fontSize(9).fillColor(COLORS.dark);
 doc.text(`- ${pieza.nombre_pieza}`, 70, yPos);
 doc.fontSize(8).fillColor(COLORS.danger);
 doc.text(`Stock: ${pieza.cantidad_disponible} / Minimo: ${pieza.cantidad_minima || 5} (${porcentaje}%)`, 85, yPos + 12);
 yPos += 28;
 });

 yPos += 15;
 }

 // ───────────────────────────────────────────────────────────────────────────
 // SECCION 5: PROYECCION DE REABASTECIMIENTO
 // ───────────────────────────────────────────────────────────────────────────
 if (proyeccion.length > 0) {
 if (yPos > 650) {
 doc.addPage(); pageNum++;
 yPos = 50;
 }

 doc.fontSize(14).fillColor(COLORS.primary);
 doc.text('5. Proyeccion de Reabastecimiento', 50, yPos);
 yPos += 20;

 doc.fontSize(9).fillColor(COLORS.secondary);
 doc.text(`Basado en consumo promedio de ${diasPeriodo} dias`, 60, yPos);
 yPos += 25;

 // Headers de tabla
 doc.fontSize(8).fillColor(COLORS.secondary);
 doc.text('Pieza', 60, yPos);
 doc.text('Stock', 280, yPos);
 doc.text('Consumo/dia', 330, yPos);
 doc.text('Dias rest.', 410, yPos);
 doc.text('Sugerido', 480, yPos);
 yPos += 15;

 doc.strokeColor(COLORS.secondary).lineWidth(0.5)
 .moveTo(50, yPos).lineTo(550, yPos).stroke();
 yPos += 10;

 proyeccion.forEach((item, index) => {
 if (yPos > 710) {
 doc.addPage(); pageNum++;
 yPos = 50;
 }

 // Fondo alternado
 if (index % 2 === 0) {
 doc.rect(45, yPos - 3, 510, 18).fillColor('#f8fafc').fill();
 }

 // Color segun urgencia
 const textColor = item.urgente ? COLORS.danger : 
 item.dias_restantes < 15 ? COLORS.warning : COLORS.dark;

 doc.fontSize(7).fillColor(textColor);
 doc.text(item.nombre_pieza.substring(0, 30), 60, yPos, { width: 210 });
 doc.text(item.cantidad_disponible, 280, yPos);
 doc.text(item.consumo_diario, 330, yPos);
 doc.text(item.dias_restantes === 999 ? 'N/A' : item.dias_restantes, 410, yPos);
 doc.fillColor(COLORS.success).text(item.cantidad_sugerida, 480, yPos);

 yPos += 18;
 });

 yPos += 20;

 // Leyenda
 doc.fontSize(8).fillColor(COLORS.secondary);
 doc.text(' Recomendacion: Reabastecer piezas con menos de 15 dias de stock', 60, yPos);
 yPos += 30;
 }

 // ───────────────────────────────────────────────────────────────────────────
 // SECCION 6: DETALLE DE INVENTARIO
 // ───────────────────────────────────────────────────────────────────────────
 doc.fontSize(14).fillColor(COLORS.primary);
 doc.text('6. Detalle Completo de Inventario', 50, yPos);
 yPos += 25;

 piezas.forEach((pieza, index) => {
 if (yPos > 680) {
 doc.addPage(); pageNum++;
 yPos = 50;
 }

 // Fondo alternado
 if (index % 2 === 0) {
 doc.rect(45, yPos - 5, 510, 75).fillColor(COLORS.light).fill();
 }

 // Nombre y categoria
 doc.fontSize(10).fillColor(COLORS.dark);
 doc.text(pieza.nombre_pieza, 50, yPos, { width: 200 });
 
 doc.fontSize(8).fillColor(COLORS.secondary);
 doc.text(`${pieza.numero_parte} | ${pieza.categoria || 'Sin categoria'}`, 50, yPos + 15);

 // Stock y precio
 const stockColor = pieza.cantidad_disponible <= (pieza.cantidad_minima || 5) ? 
 COLORS.danger : COLORS.success;
 
 doc.fontSize(9).fillColor(stockColor);
 doc.text(`Stock: ${pieza.cantidad_disponible}`, 50, yPos + 30);
 
 doc.fillColor(COLORS.dark);
 doc.text(`Precio: $${parseFloat(pieza.precio_unitario || 0).toFixed(2)}`, 50, yPos + 45);

 // Movimientos del periodo
 if (fechaInicio || fechaFin) {
 doc.fillColor(COLORS.secondary);
 doc.text(`Entradas: ${pieza.entradas_periodo}`, 300, yPos + 30);
 doc.text(`Salidas: ${pieza.salidas_periodo}`, 300, yPos + 45);
 }

 // Proveedor
 if (pieza.proveedor_nombre) {
 doc.fontSize(8).fillColor(COLORS.secondary);
 doc.text(`Proveedor: ${pieza.proveedor_nombre}`, 300, yPos + 15);
 }

 yPos += 85;
 });

 addFooter(doc, pageNum);
 doc.end();

 stream.on('finish', () => {
 res.download(filepath, filename, (err) => {
 if (err) console.error('Error al descargar PDF:', err);
 fs.unlink(filepath, (unlinkErr) => {
 if (unlinkErr) console.error('Error al eliminar temp file:', unlinkErr);
 });
 });
 });

 } catch (error) {
 console.error('Error al generar reporte de inventario:', error);
 res.status(500).json({ error: 'Error al generar reporte de inventario' });
 }
};

module.exports = {
 generarReporteOrdenes,
 generarReporteTecnicos,
 generarReporteInventario
};
