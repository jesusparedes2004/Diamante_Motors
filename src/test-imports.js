// Script de diagnóstico para identificar qué módulo causa el timeout

console.log('Iniciando diagnóstico...\n');

const modules = [
  { name: 'asignaciones', path: './routes/asignaciones' },
  { name: 'fotos', path: './routes/fotos' },
  { name: 'ingresos', path: './routes/ingresos' },
  { name: 'inventario', path: './routes/inventario' },
  { name: 'movimientos', path: './routes/movimientos' },
  { name: 'ordenes', path: './routes/ordenes' },
  { name: 'ordenPieza', path: './routes/ordenPieza' },
  { name: 'piezasPendientes', path: './routes/piezasPendientes' },
  { name: 'proveedor', path: './routes/proveedor' },
  { name: 'refacciones', path: './routes/refacciones' },
  { name: 'tecnico', path: './routes/tecnico' }
];

async function testImport(module) {
  try {
    console.log(`📦 Probando: ${module.name}...`);
    const start = Date.now();
    require(module.path);
    const elapsed = Date.now() - start;
    console.log(`✅ ${module.name} - OK (${elapsed}ms)\n`);
    return true;
  } catch (error) {
    console.error(`❌ ${module.name} - ERROR: ${error.message}\n`);
    return false;
  }
}

(async () => {
  for (const module of modules) {
    await testImport(module);
  }
  console.log('\n✅ Diagnóstico completado');
  process.exit(0);
})();
