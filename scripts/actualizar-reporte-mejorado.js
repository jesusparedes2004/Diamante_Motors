// Script para reemplazar la función generarReporteTecnicos con la versión mejorada
const fs = require('fs');
const path = require('path');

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

// Leer la nueva función del archivo
const nuevaFuncionPath = path.join(__dirname, '..', 'REPORTE-TECNICOS-MEJORADO.js');
const nuevaFuncion = fs.readFileSync(nuevaFuncionPath, 'utf8')
  .replace(/^\/\/ REPORTE DE TÉCNICOS MEJORADO.*\n.*\n.*\n\n/, ''); // Remover comentarios iniciales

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
console.log('\n📋 Métricas incluidas en el nuevo reporte:');
console.log('  ✓ Métricas generales (órdenes completadas, en proceso, en espera)');
console.log('  ✓ Tipos de servicio realizados con distribución porcentual');
console.log('  ✓ Calidad del trabajo (incidencias por gravedad)');
console.log('  ✓ Productividad y eficiencia (tiempos promedio)');
console.log('  ✓ Ranking y comparativa entre técnicos');
console.log('  ✓ Diseño profesional con colores y secciones visuales');
