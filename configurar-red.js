const fs = require('fs');
const { exec } = require('child_process');
const os = require('os');

// Obtener IP local
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const IP = getLocalIP();
console.log(`\n📡 Tu IP local es: ${IP}\n`);

// Leer app.js y agregar la IP a CORS si no existe
const appPath = './src/app.js';
let appContent = fs.readFileSync(appPath, 'utf8');

const ipEntry = `'http://${IP}:5173', 'https://${IP}:5173'`;

if (!appContent.includes(IP)) {
  console.log('✅ Agregando IP al CORS del backend...');
  
  // Buscar la línea de corsOptions y agregar la IP
  appContent = appContent.replace(
    /(origin: \[.*?)'http:\/\/192\.168\.1\.66:5173', 'https:\/\/192\.168\.1\.66:5173'(.*?\])/s,
    `$1'http://192.168.1.66:5173', 'https://192.168.1.66:5173', ${ipEntry}$2`
  );
  
  fs.writeFileSync(appPath, appContent, 'utf8');
  console.log('✅ CORS actualizado en src/app.js');
} else {
  console.log('✅ IP ya está configurada en CORS');
}

console.log(`\n🌐 URLs de acceso:\n`);
console.log(`📱 Desde tu celular (misma red WiFi):`);
console.log(`   Frontend: http://${IP}:5173`);
console.log(`   Backend:  http://${IP}:3000`);
console.log(`\n💻 Desde tu PC:`);
console.log(`   Frontend: http://localhost:5173`);
console.log(`   Backend:  http://localhost:3000`);

console.log(`\n📋 Pasos para acceder desde tu celular:`);
console.log(`   1. Asegúrate de que tu celular esté en la misma red WiFi`);
console.log(`   2. Inicia el backend: npm run dev`);
console.log(`   3. Inicia el frontend: cd frontend && npm run dev`);
console.log(`   4. En tu celular, abre: http://${IP}:5173`);
console.log(`\n✅ Listo para acceder desde cualquier dispositivo en tu red\n`);
