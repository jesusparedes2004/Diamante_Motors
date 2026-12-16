const fs = require('fs');

console.log('Corrigiendo reportesController.js...\n');

let content = fs.readFileSync('src/controllers/reportesController.js', 'utf8');

// 1. Reemplazar id_usuario por id
content = content.replace(/u\.id_usuario/g, 'u.id');
console.log('✓ Corregido: u.id_usuario -> u.id');

// 2. Reemplazar correo por email  
content = content.replace(/u\.correo/g, 'u.email');
console.log('✓ Corregido: u.correo -> u.email');

// 3. Corregir filtros con caracteres corruptos
const lines = content.split('\n');
for(let i = 0; i < lines.length; i++) {
  // Corregir WHERE con LIKE corrupto
  if(lines[i].includes('WHERE') && lines[i].includes('nombre') && lines[i].includes('LIKE')) {
    lines[i] = '      WHERE u.rol_id = 5';
    console.log(`✓ Corregida línea ${i+1}: filtro por rol_id = 5`);
  }
  
  // Corregir LOWER(u.rol) = 'tecnico'
  if(lines[i].includes('LOWER') && lines[i].includes('rol')) {
    lines[i] = lines[i].replace(/WHERE LOWER\(u\.rol\) = 'tecnico'/g, 'WHERE u.rol_id = 5');
    console.log(`✓ Corregida línea ${i+1}: LOWER(u.rol) -> u.rol_id = 5`);
  }
  
  // Corregir mensajes de log
  if(lines[i].includes('DATOS DE NEON')) {
    lines[i] = lines[i].replace('DATOS DE NEON', 'DATOS LOCALES');
    console.log(`✓ Corregida línea ${i+1}: NEON -> LOCALES`);
  }
}

content = lines.join('\n');

// 4. Agregar JOIN con tabla rol donde falta
content = content.replace(
  /FROM usuario u\s+WHERE LOWER\(u\.rol\)/g,
  'FROM usuario u\n      JOIN rol r ON u.rol_id = r.id\n      WHERE u.rol_id'
);
console.log('✓ Agregado JOIN con tabla rol');

// Guardar archivo corregido
fs.writeFileSync('src/controllers/reportesController.js', content, 'utf8');

console.log('\n✅ Archivo corregido exitosamente');
