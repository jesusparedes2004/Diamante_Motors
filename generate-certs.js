const fs = require('fs');
const path = require('path');
const selfsigned = require('selfsigned');

const certsDir = path.join(__dirname, 'certs');

// Crear directorio si no existe
if (!fs.existsSync(certsDir)) {
  fs.mkdirSync(certsDir, { recursive: true });
}

// Atributos del certificado
const attrs = [
  { name: 'commonName', value: 'localhost' },
  { name: 'organizationName', value: 'Diamante Motors' },
  { name: 'countryName', value: 'MX' }
];

// Opciones
const options = {
  keySize: 2048,
  days: 365,
  extensions: [
    {
      name: 'basicConstraints',
      cA: true
    },
    {
      name: 'keyUsage',
      keyCertSign: true,
      digitalSignature: true,
      nonRepudiation: true,
      keyEncipherment: true,
      dataEncipherment: true
    },
    {
      name: 'extKeyUsage',
      serverAuth: true,
      clientAuth: true
    },
    {
      name: 'subjectAltName',
      altNames: [
        { type: 2, value: 'localhost' },
        { type: 2, value: '*.local' },
        { type: 7, ip: '127.0.0.1' },
        { type: 7, ip: '192.168.1.66' },
        { type: 7, ip: '192.168.137.1' }
      ]
    }
  ]
};

try {
  // Generar certificado autofirmado
  const pems = selfsigned.generate(attrs, options);

  // Guardar clave privada
  fs.writeFileSync(path.join(certsDir, 'key.pem'), pems.private);

  // Guardar certificado
  fs.writeFileSync(path.join(certsDir, 'cert.pem'), pems.cert);

  console.log('✅ Certificados generados exitosamente en:', certsDir);
  console.log('   - cert.pem');
  console.log('   - key.pem');
} catch (error) {
  console.error('❌ Error al generar certificados:', error.message);
  process.exit(1);
}
