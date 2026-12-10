require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 4000;

// Importar rutas
const asignacionesRoutes = require('./routes/asignaciones');
const fotosRoutes = require('./routes/fotos');
const ingresosRoutes = require('./routes/ingresos');
const inventarioRoutes = require('./routes/inventario');
const movimientosRoutes = require('./routes/movimientos');
const ordenesRoutes = require('./routes/ordenes');
const ordenPiezaRoutes = require('./routes/ordenPieza');
const piezasPendientesRoutes = require('./routes/piezasPendientes');
const proveedorRoutes = require('./routes/proveedor');
const refaccionesRoutes = require('./routes/refacciones');
const tecnicoRoutes = require('./routes/tecnico');
const reportesRoutes = require('./routes/reportes');
const ticketRoutes = require('./routes/ticketRoutes');

// Middlewares globales
const corsOptions = {
  origin: ['http://localhost:5173', 'https://localhost:5173', 'http://192.168.137.1:5173', 'https://192.168.137.1:5173', 'http://192.168.1.66:5173', 'https://192.168.1.66:5173', 'http://192.168.1.75:5173', 'https://192.168.1.75:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(morgan('dev'));

// Rutas
app.use('/api/asignaciones', asignacionesRoutes);
app.use('/api/fotos', fotosRoutes);
app.use('/api/ingresos', ingresosRoutes);
app.use('/api/inventario', inventarioRoutes);
app.use('/api/movimientos', movimientosRoutes);
app.use('/api/ordenes', ordenesRoutes);
app.use('/api/orden-pieza', ordenPiezaRoutes);
app.use('/api/piezas-pendientes', piezasPendientesRoutes);
app.use('/api/proveedor', proveedorRoutes);
app.use('/api/refacciones', refaccionesRoutes);
app.use('/api/tecnicos', tecnicoRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api', ticketRoutes);

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({ message: 'API de Diamante Motors funcionando correctamente' });
});

// Manejo de errores global
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Error interno del servidor',
    message: err.message
  });
});

// Servidor HTTP simple
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🌐 Servidor HTTP corriendo en puerto ${PORT}`);
  console.log(`   http://localhost:${PORT}`);
  console.log(`   http://192.168.137.1:${PORT}`);
  console.log(`   http://192.168.1.66:${PORT}`);
});

module.exports = app;
