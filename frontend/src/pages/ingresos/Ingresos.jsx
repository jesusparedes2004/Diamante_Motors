import React, { useState, useEffect } from 'react';
import ModalRegistro from './ModalRegistro';
import API_URL from './config';
import {
  Box, Typography, Button, Container, Grid, Card, CardContent,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Chip, Avatar, IconButton, TextField, Select, MenuItem, InputAdornment,
  Dialog, DialogTitle, DialogContent, DialogActions, Divider,
  Stack, useMediaQuery, useTheme
} from '@mui/material';

const IconCar = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.85 7h10.29l1.04 3H5.81l1.04-3zM19 17H5v-4.66l.12-.34h13.77l.11.34V17z"/><circle cx="7.5" cy="14.5" r="1.5"/><circle cx="16.5" cy="14.5" r="1.5"/></svg>);
const IconDoc = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>);
const IconClock = () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>);
const IconMore = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>);
const IconSearch = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>);
const IconClose = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>);

const mitsuRed = '#E60012';

export default function Ingresos() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [modalAbierto, setModalAbierto] = useState(false);
  const [ingresos, setIngresos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Activos');
  const [ingresoSeleccionado, setIngresoSeleccionado] = useState(null);
  const [modalDetalles, setModalDetalles] = useState(false);

  useEffect(() => {
    cargarIngresos();

    // Polling cada 6 segundos para mantener la pantalla del compañero sincronizada en tiempo real
    const interval = setInterval(() => {
      cargarIngresos();
    }, 6000);

    // Recargar al volver a enfocar la ventana o pestaña
    const handleFocus = () => cargarIngresos();
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const cargarIngresos = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/ingresos`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setIngresos(data);
    } catch (error) {
      console.error('Error al cargar ingresos:', error);
    } finally {
      setLoading(false);
    }
  };

  const cambiarEstado = async (idIngreso, nuevoEstado) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/ingresos/${idIngreso}/estado`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ estado_taller: nuevoEstado })
      });
      if (response.ok) {
        await cargarIngresos();
        const actualizado = await response.json();
        setIngresoSeleccionado(actualizado);
      } else {
        alert('Error al actualizar el estado');
      }
    } catch (err) {
      console.error('Error al actualizar estado:', err);
    }
  };

  const enviarEncuestaWhatsApp = (ingreso) => {
    const cliente = ingreso.vehiculo?.cliente;
    const vehiculo = ingreso.vehiculo;
    if (!cliente || !cliente.telefono) {
      alert('El cliente no cuenta con un número de teléfono registrado.');
      return;
    }
    const telefonoLimpio = cliente.telefono.replace(/\D/g, '');
    const numeroWhatsApp = telefonoLimpio.startsWith('52') ? telefonoLimpio : `52${telefonoLimpio}`;
    
    const linkEncuesta = `http://localhost:5173/encuesta/${ingreso.id_ingreso}`;
    const mensaje = encodeURIComponent(
      `Hola ${cliente.nombre}, ¡gracias por confiar en Diamante Motors! 🚗 Esperamos que disfrutes tu ${vehiculo?.modelo || 'vehículo'} (${vehiculo?.placas || 'N/A'}). ` +
      `Nos encantaría conocer tu opinión sobre el servicio recibido. ¿Podrías regalarnos 1 minuto para contestar nuestra encuesta de satisfacción? ` +
      `Ingresa aquí: ${linkEncuesta} ` +
      `¡Tu retroalimentación es muy valiosa para nosotros! Atentamente, Diamante Motors.`
    );

    const urlWhatsApp = `https://wa.me/${numeroWhatsApp}?text=${mensaje}`;
    window.open(urlWhatsApp, '_blank');
  };

  const ingresosHoy = ingresos.filter(i => i.estado_taller !== 'terminado' && i.estado_taller !== 'entregado').length;
  const ingresosListos = ingresos.filter(i => i.estado_taller === 'listo_entrega' || i.estado_taller === 'listo' || i.estado_taller === 'terminado').length;

  const formatearFecha = (fecha) => {
    const d = new Date(fecha);
    return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const formatearHora = (fecha) => {
    const d = new Date(fecha);
    return d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  };

  const getChipEstado = (estado) => {
    const est = String(estado || 'en_espera').toLowerCase().trim();
    const estadosMap = {
      'en_espera':        { label: 'En espera',          color: '#fef3c7', textColor: '#d97706' },
      'recibido':         { label: 'En espera',          color: '#fef3c7', textColor: '#d97706' },
      'asignado':         { label: 'Asignado',           color: '#e0e7ff', textColor: '#4f46e5' },
      'en_diagnostico':   { label: 'En Diagnóstico',     color: '#fffbeb', textColor: '#f59e0b' },
      'diagnostico':      { label: 'En Diagnóstico',     color: '#fffbeb', textColor: '#f59e0b' },
      'en_reparacion':    { label: 'En reparación',      color: '#eff6ff', textColor: '#1d4ed8' },
      'reparacion':       { label: 'En reparación',      color: '#eff6ff', textColor: '#1d4ed8' },
      'esperando_piezas': { label: 'Esperando Piezas',   color: '#fef2f2', textColor: '#ef4444' },
      'listo_entrega':    { label: 'Listo para entrega', color: '#ecfdf5', textColor: '#059669' },
      'listo':            { label: 'Listo para entrega', color: '#ecfdf5', textColor: '#059669' },
      'terminado':        { label: 'Listo para entrega', color: '#ecfdf5', textColor: '#059669' },
      'entregado':        { label: 'Entregado',          color: '#f1f5f9', textColor: '#64748b' }
    };
    const config = estadosMap[est] || { label: estado || 'En espera', color: '#f1f5f9', textColor: '#64748b' };
    return <Chip label={config.label} size="small" sx={{ backgroundColor: config.color, color: config.textColor, fontWeight: 600, borderRadius: '6px', fontSize: '11px' }} />;
  };

  const ingresosFiltrados = ingresos.filter(i => {
    const texto = busqueda.toLowerCase();
    const coincideBusqueda = texto === '' ||
      i.vehiculo.cliente.nombre.toLowerCase().includes(texto) ||
      i.vehiculo.placas.toLowerCase().includes(texto) ||
      i.vehiculo.modelo.toLowerCase().includes(texto);

    let coincideEstado = true;
    const est = String(i.estado_taller || 'en_espera').toLowerCase().trim();

    if (filtroEstado === 'Activos') {
      coincideEstado = est !== 'entregado';
    } else if (filtroEstado === 'En espera') {
      coincideEstado = est === 'en_espera' || est === 'recibido';
    } else if (filtroEstado === 'Asignado') {
      coincideEstado = est === 'asignado';
    } else if (filtroEstado === 'En reparación') {
      coincideEstado = est === 'en_reparacion' || est === 'reparacion';
    } else if (filtroEstado === 'Listos') {
      coincideEstado = est === 'listo_entrega' || est === 'listo' || est === 'terminado';
    } else if (filtroEstado === 'Entregados') {
      coincideEstado = est === 'entregado';
    }

    return coincideBusqueda && coincideEstado;
  });

  const handleVerDetalles = (ingreso) => {
    setIngresoSeleccionado(ingreso);
    setModalDetalles(true);
  };

  return (
    <Container maxWidth="xl" sx={{ mt: { xs: 3, md: 5 }, mb: 6, px: { xs: 2, sm: 3, md: 5 } }}>

      {/* ENCABEZADO */}
      <Box sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', sm: 'center' },
        gap: { xs: 2, sm: 0 },
        mb: 4
      }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a', mb: 0.5, fontSize: { xs: '22px', sm: '26px', md: '34px' } }}>
            Órdenes de Servicio 🚗
          </Typography>
          <Typography variant="body1" sx={{ color: '#64748b', fontSize: { xs: '14px', md: '15px' } }}>
            Vehículos que han ingresado físicamente al taller para servicio o diagnóstico.
          </Typography>
        </Box>
        <Button
          variant="contained" size="large" onClick={() => setModalAbierto(true)}
          sx={{
            backgroundColor: mitsuRed, fontWeight: 700, px: 4, py: 1.5,
            borderRadius: '12px', textTransform: 'none',
            boxShadow: '0 4px 12px rgba(230,0,18,0.3)',
            '&:hover': { backgroundColor: '#cc0000' }
          }}
        >
          + Nueva Orden de Servicio
        </Button>
      </Box>

      {/* KPIs */}
      <Grid container spacing={2.5} mb={4}>
        <Grid item xs={6} sm={4}>
          <Card elevation={0} sx={{ borderRadius: '16px', border: '1px solid #e2e8f0', borderLeft: `6px solid ${mitsuRed}`, height: '100%' }}>
            <CardContent sx={{ p: { xs: 2, sm: 3, md: 3.5 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography color="#64748b" fontWeight={700} sx={{ fontSize: '11px', letterSpacing: '0.5px', mb: 1 }}>EN TALLER HOY</Typography>
                  <Typography variant="h2" sx={{ fontWeight: 800, color: mitsuRed, mb: 0.5, lineHeight: 1, fontSize: { xs: '32px', sm: '42px', md: '52px' } }}>{ingresosHoy}</Typography>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600 }}>En proceso activo</Typography>
                </Box>
                <Box sx={{ p: 1.5, backgroundColor: '#fef2f2', borderRadius: '12px', color: mitsuRed, display: 'flex' }}><IconCar /></Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={6} sm={4}>
          <Card elevation={0} sx={{ borderRadius: '16px', border: '1px solid #e2e8f0', borderLeft: '6px solid #10b981', height: '100%' }}>
            <CardContent sx={{ p: { xs: 2, sm: 3, md: 3.5 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography color="#64748b" fontWeight={700} sx={{ fontSize: '11px', letterSpacing: '0.5px', mb: 1 }}>LISTOS ENTREGA</Typography>
                  <Typography variant="h2" sx={{ fontWeight: 800, color: '#10b981', mb: 0.5, lineHeight: 1, fontSize: { xs: '32px', sm: '42px', md: '52px' } }}>{ingresosListos}</Typography>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600 }}>Esperando cliente</Typography>
                </Box>
                <Box sx={{ p: 1.5, backgroundColor: '#ecfdf5', borderRadius: '12px', color: '#10b981', display: 'flex' }}><IconDoc /></Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={4}>
          <Card elevation={0} sx={{ borderRadius: '16px', border: '1px solid #e2e8f0', borderLeft: '6px solid #f59e0b', height: '100%' }}>
            <CardContent sx={{ p: { xs: 2, sm: 3, md: 3.5 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography color="#64748b" fontWeight={700} sx={{ fontSize: '11px', letterSpacing: '0.5px', mb: 1 }}>TOTAL DE INGRESOS</Typography>
                  <Typography variant="h2" sx={{ fontWeight: 800, color: '#f59e0b', mb: 0.5, lineHeight: 1, fontSize: { xs: '32px', sm: '42px', md: '52px' } }}>{ingresos.length}</Typography>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600 }}>Registrados</Typography>
                </Box>
                <Box sx={{ p: 1.5, backgroundColor: '#fffbeb', borderRadius: '12px', color: '#f59e0b', display: 'flex' }}><IconClock /></Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* PANEL DE INGRESOS */}
      <Card elevation={0} sx={{ borderRadius: '16px', border: '1px solid #e2e8f0', p: { xs: 2, sm: 3, md: 4 } }}>

        <Box sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 2,
          mb: 3
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ p: 1, backgroundColor: '#fef2f2', borderRadius: '10px', color: mitsuRed, display: 'flex' }}><IconCar /></Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', fontSize: '18px' }}>Bitácora de Vehículos en Taller</Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1.5, width: { xs: '100%', sm: 'auto' }, flexWrap: 'wrap' }}>
            <TextField
              placeholder="Buscar por placas, cliente..."
              size="small"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' }, flexGrow: { xs: 1, sm: 'unset' }, minWidth: '180px' }}
              InputProps={{ startAdornment: <InputAdornment position="start"><IconSearch /></InputAdornment> }}
            />
            <Select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              size="small"
              sx={{ borderRadius: '10px', minWidth: '150px' }}
            >
              <MenuItem value="Activos">En Taller (Activos)</MenuItem>
              <MenuItem value="En espera">En espera</MenuItem>
              <MenuItem value="Asignado">Asignado</MenuItem>
              <MenuItem value="En reparación">En reparación</MenuItem>
              <MenuItem value="Listos">Listo para entrega</MenuItem>
              <MenuItem value="Entregados">Entregados</MenuItem>
              <MenuItem value="Todos">Todos</MenuItem>
            </Select>
          </Box>
        </Box>

        {/* VISTA MÓVIL */}
        {isMobile ? (
          <Stack spacing={2}>
            {loading ? (
              <Typography align="center" color="#94a3b8" py={4}>Cargando...</Typography>
            ) : ingresosFiltrados.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 6 }}>
                <Typography sx={{ color: '#94a3b8', fontWeight: 600, fontSize: '15px' }}>
                  No hay ingresos para mostrar.
                </Typography>
              </Box>
            ) : (
              ingresosFiltrados.map((ingreso) => (
                <Card key={ingreso.id_ingreso} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '12px', p: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar sx={{ width: 36, height: 36, backgroundColor: '#fef2f2', color: mitsuRed, fontSize: '13px', fontWeight: 700 }}>
                        {ingreso.vehiculo.cliente.nombre.split(' ').map(n => n[0]).join('').substring(0, 2)}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
                          {ingreso.vehiculo.cliente.nombre}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                          {ingreso.vehiculo.cliente.telefono}
                        </Typography>
                      </Box>
                    </Box>
                    {getChipEstado(ingreso.estado_taller)}
                  </Box>

                  <Divider sx={{ mb: 1.5 }} />

                  <Grid container spacing={1} mb={1.5}>
                    <Grid item xs={6}>
                      <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, display: 'block' }}>INGRESO</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a' }}>{formatearFecha(ingreso.hora_ingreso)}</Typography>
                      <Typography variant="caption" sx={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <IconClock /> {formatearHora(ingreso.hora_ingreso)}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, display: 'block' }}>VEHÍCULO</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a' }}>{ingreso.vehiculo.modelo}</Typography>
                      <Typography variant="caption" sx={{ color: '#94a3b8' }}>{ingreso.vehiculo.placas}</Typography>
                    </Grid>
                  </Grid>

                  <Button
                    variant="outlined" size="small" fullWidth
                    onClick={() => handleVerDetalles(ingreso)}
                    sx={{ borderColor: '#e2e8f0', color: mitsuRed, fontWeight: 600, borderRadius: '8px', textTransform: 'none' }}
                  >
                    Ver Detalles
                  </Button>
                </Card>
              ))
            )}
          </Stack>
        ) : (
          /* VISTA TABLET Y PC */
          <TableContainer>
            <Table sx={{ width: '100%', tableLayout: 'auto' }}>
              <TableHead>
                <TableRow sx={{ borderBottom: '2px solid #f1f5f9' }}>
                  <TableCell sx={{ fontWeight: 700, color: '#94a3b8', fontSize: '11px', borderBottom: 'none', px: 1 }}>INGRESO</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#94a3b8', fontSize: '11px', borderBottom: 'none', px: 1 }}>CLIENTE</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#94a3b8', fontSize: '11px', borderBottom: 'none', px: 1 }}>VEHÍCULO</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#94a3b8', fontSize: '11px', borderBottom: 'none', px: 1 }}>KM</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#94a3b8', fontSize: '11px', borderBottom: 'none', px: 1 }}>ESTADO</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: '#94a3b8', fontSize: '11px', borderBottom: 'none', px: 1 }}>ACCIONES</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} align="center">Cargando...</TableCell></TableRow>
                ) : ingresosFiltrados.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} sx={{ textAlign: 'center', py: 6, borderBottom: 'none' }}>
                      <Typography sx={{ color: '#94a3b8', fontWeight: 600, fontSize: '15px' }}>
                        No hay ingresos para mostrar. 
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  ingresosFiltrados.map((ingreso) => (
                    <TableRow key={ingreso.id_ingreso} hover>
                      <TableCell sx={{ py: 1.5, px: 1, whiteSpace: 'nowrap' }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a', fontSize: '12.5px' }}>{formatearFecha(ingreso.hora_ingreso)}</Typography>
                        <Typography variant="caption" sx={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <IconClock /> {formatearHora(ingreso.hora_ingreso)}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ py: 1.5, px: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ width: 36, height: 36, backgroundColor: '#fef2f2', color: mitsuRed, fontSize: '13px', fontWeight: 700, flexShrink: 0 }}>
                            {ingreso.vehiculo.cliente.nombre.split(' ').map(n => n[0]).join('').substring(0, 2)}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a', fontSize: '12.5px' }}>{ingreso.vehiculo.cliente.nombre}</Typography>
                            <Typography variant="caption" sx={{ color: '#94a3b8' }}>{ingreso.vehiculo.cliente.telefono}</Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ py: 1.5, px: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box sx={{ p: 0.75, backgroundColor: '#f1f5f9', borderRadius: '50%', color: '#64748b', display: 'flex', flexShrink: 0 }}><IconCar /></Box>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a', fontSize: '12.5px' }}>{ingreso.vehiculo.modelo}</Typography>
                            <Typography variant="caption" sx={{ color: '#94a3b8' }}>{ingreso.vehiculo.placas}</Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ py: 1.5, px: 1, whiteSpace: 'nowrap' }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#334155', fontSize: '12.5px' }}>{ingreso.kilometraje_ingreso.toLocaleString()} km</Typography>
                      </TableCell>
                      <TableCell sx={{ py: 1.5, px: 1, whiteSpace: 'nowrap' }}>
                        {getChipEstado(ingreso.estado_taller)}
                      </TableCell>
                      <TableCell align="right" sx={{ py: 1.5, px: 1, whiteSpace: 'nowrap' }}>
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                          <Button
                            variant="outlined" size="small"
                            onClick={() => handleVerDetalles(ingreso)}
                            sx={{ borderColor: '#e2e8f0', color: mitsuRed, fontWeight: 600, fontSize: '11.5px', borderRadius: '6px', px: 1.2, py: 0.5 }}
                          >
                            Detalles
                          </Button>
                          <IconButton size="small" sx={{ border: '1px solid #e2e8f0', borderRadius: '6px', p: 0.75 }}><IconMore /></IconButton>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* MODAL DETALLES */}
      <Dialog
        open={modalDetalles} onClose={() => setModalDetalles(false)}
        maxWidth="sm" fullWidth fullScreen={isMobile}
        PaperProps={{ sx: { borderRadius: { xs: 0, sm: '16px' }, padding: 1 } }}
      >
        <DialogTitle sx={{ pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a' }}>Detalles del Ingreso</Typography>
            <Typography variant="caption" sx={{ color: '#64748b' }}>Información completa del vehículo en taller</Typography>
          </Box>
          <IconButton onClick={() => setModalDetalles(false)} sx={{ backgroundColor: '#f1f5f9' }}><IconClose /></IconButton>
        </DialogTitle>

        <DialogContent sx={{ mt: 1 }}>
          {ingresoSeleccionado && (
            <>
              <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
                {getChipEstado(ingresoSeleccionado.estado_taller)}
              </Box>

              {/* CAMBIO RÁPIDO DE ESTADOS (En espera, Asignado, En reparación, Listo para entrega) */}
              <Box sx={{ mb: 3, p: 2, backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, mb: 1, display: 'block' }}>
                  ⚙️ ACTUALIZAR ESTADO DE TALLER:
                </Typography>
                <Grid container spacing={1}>
                  <Grid item xs={6}>
                    <Button
                      fullWidth variant="contained" size="small"
                      onClick={() => cambiarEstado(ingresoSeleccionado.id_ingreso, 'en_espera')}
                      sx={{ backgroundColor: '#d97706', '&:hover': { backgroundColor: '#b45309' }, textTransform: 'none', fontWeight: 600, fontSize: '11.5px' }}
                    >
                      En espera
                    </Button>
                  </Grid>
                  <Grid item xs={6}>
                    <Button
                      fullWidth variant="contained" size="small"
                      onClick={() => cambiarEstado(ingresoSeleccionado.id_ingreso, 'asignado')}
                      sx={{ backgroundColor: '#4f46e5', '&:hover': { backgroundColor: '#4338ca' }, textTransform: 'none', fontWeight: 600, fontSize: '11.5px' }}
                    >
                      Asignado
                    </Button>
                  </Grid>
                  <Grid item xs={6}>
                    <Button
                      fullWidth variant="contained" size="small"
                      onClick={() => cambiarEstado(ingresoSeleccionado.id_ingreso, 'en_reparacion')}
                      sx={{ backgroundColor: '#1d4ed8', '&:hover': { backgroundColor: '#1e40af' }, textTransform: 'none', fontWeight: 600, fontSize: '11.5px' }}
                    >
                      En reparación
                    </Button>
                  </Grid>
                  <Grid item xs={6}>
                    <Button
                      fullWidth variant="contained" size="small"
                      onClick={() => cambiarEstado(ingresoSeleccionado.id_ingreso, 'listo_entrega')}
                      sx={{ backgroundColor: '#059669', '&:hover': { backgroundColor: '#047857' }, textTransform: 'none', fontWeight: 600, fontSize: '11.5px' }}
                    >
                      Listo para entrega
                    </Button>
                  </Grid>
                </Grid>
              </Box>

              {/* FLUJO DE ENTREGA Y ENCUESTA WHATSAPP */}
              {(ingresoSeleccionado.estado_taller === 'listo_entrega' || ingresoSeleccionado.estado_taller === 'listo' || ingresoSeleccionado.estado_taller === 'terminado') && (
                <Box sx={{ mb: 3, p: 2.5, backgroundColor: '#ecfdf5', borderRadius: '12px', border: '1px solid #10b981', textAlign: 'center' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#047857', mb: 1.5 }}>
                    ✨ El vehículo está listo para entrega en taller
                  </Typography>
                  <Button
                    variant="contained"
                    fullWidth
                    onClick={() => cambiarEstado(ingresoSeleccionado.id_ingreso, 'entregado')}
                    sx={{
                      backgroundColor: '#10b981',
                      color: '#fff',
                      fontWeight: 700,
                      borderRadius: '8px',
                      textTransform: 'none',
                      py: 1.2,
                      mb: 1.5,
                      '&:hover': { backgroundColor: '#059669' },
                      boxShadow: '0 4px 12px rgba(16,185,129,0.3)'
                    }}
                  >
                    📦 Marcar como Entregado
                  </Button>
                  <Button
                    variant="contained"
                    fullWidth
                    onClick={() => enviarEncuestaWhatsApp(ingresoSeleccionado)}
                    sx={{
                      backgroundColor: '#25D366',
                      color: '#fff',
                      fontWeight: 700,
                      borderRadius: '8px',
                      textTransform: 'none',
                      py: 1.2,
                      '&:hover': { backgroundColor: '#1ebe5d' },
                      boxShadow: '0 4px 12px rgba(37,211,102,0.3)'
                    }}
                  >
                    📱 Enviar Encuesta de Satisfacción por WhatsApp
                  </Button>
                </Box>
              )}

              {ingresoSeleccionado.estado_taller === 'entregado' && (
                <Box sx={{ mb: 3, p: 2.5, backgroundColor: '#f1f5f9', borderRadius: '12px', border: '1px solid #cbd5e1', textAlign: 'center' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#475569', mb: 1.5 }}>
                    ✅ Vehículo Entregado al Cliente
                  </Typography>
                  <Button
                    variant="contained"
                    fullWidth
                    onClick={() => enviarEncuestaWhatsApp(ingresoSeleccionado)}
                    sx={{
                      backgroundColor: '#25D366',
                      color: '#fff',
                      fontWeight: 700,
                      borderRadius: '8px',
                      textTransform: 'none',
                      py: 1.2,
                      '&:hover': { backgroundColor: '#1ebe5d' },
                      boxShadow: '0 4px 12px rgba(37,211,102,0.3)'
                    }}
                  >
                    📱 Enviar Encuesta de Satisfacción por WhatsApp
                  </Button>
                </Box>
              )}

              <Box sx={{ mb: 3, p: 2, backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, letterSpacing: '0.5px' }}>⏱️ HORA DE INGRESO</Typography>
                <Typography variant="body1" sx={{ fontWeight: 700, color: '#0f172a', mt: 0.5 }}>
                  {formatearFecha(ingresoSeleccionado.hora_ingreso)} — {formatearHora(ingresoSeleccionado.hora_ingreso)}
                </Typography>
              </Box>

              <Divider sx={{ mb: 3 }} />

              <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, letterSpacing: '0.5px' }}>👤 CLIENTE</Typography>
              <Box sx={{ mt: 1, mb: 3 }}>
                <Typography variant="body1" sx={{ fontWeight: 700, color: '#0f172a' }}>{ingresoSeleccionado.vehiculo.cliente.nombre}</Typography>
                <Typography variant="body2" sx={{ color: '#64748b' }}>📞 {ingresoSeleccionado.vehiculo.cliente.telefono}</Typography>
                {ingresoSeleccionado.vehiculo.cliente.correo && (
                  <Typography variant="body2" sx={{ color: '#64748b' }}>✉️ {ingresoSeleccionado.vehiculo.cliente.correo}</Typography>
                )}
              </Box>

              <Divider sx={{ mb: 3 }} />

              <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, letterSpacing: '0.5px' }}>🚗 VEHÍCULO</Typography>
              <Box sx={{ mt: 1, mb: 3 }}>
                <Typography variant="body1" sx={{ fontWeight: 700, color: '#0f172a' }}>{ingresoSeleccionado.vehiculo.marca} {ingresoSeleccionado.vehiculo.modelo}</Typography>
                <Typography variant="body2" sx={{ color: '#64748b' }}>Placas: {ingresoSeleccionado.vehiculo.placas}</Typography>
                {ingresoSeleccionado.vehiculo.anio && (
                  <Typography variant="body2" sx={{ color: '#64748b' }}>Año: {ingresoSeleccionado.vehiculo.anio}</Typography>
                )}
                <Typography variant="body2" sx={{ color: '#64748b' }}>Kilometraje: {ingresoSeleccionado.kilometraje_ingreso.toLocaleString()} km</Typography>
              </Box>

              <Divider sx={{ mb: 3 }} />

              <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, letterSpacing: '0.5px' }}>🔧 MOTIVO DEL SERVICIO</Typography>
              <Box sx={{ mt: 1, p: 2, backgroundColor: '#fffbeb', borderRadius: '8px', border: '1px solid #fde68a' }}>
                <Typography variant="body2" sx={{ color: '#92400e', fontWeight: 600 }}>
                  {ingresoSeleccionado.observaciones || 'Sin motivo registrado'}
                </Typography>
              </Box>
            </>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3, pt: 2, borderTop: '1px solid #f1f5f9' }}>
          <Button
            onClick={() => setModalDetalles(false)}
            sx={{ color: '#64748b', fontWeight: 600, textTransform: 'none' }}
          >
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <ModalRegistro
        open={modalAbierto}
        handleClose={() => setModalAbierto(false)}
        tipo="ingreso"
        onIngresoCreado={cargarIngresos}
      />

    </Container>
  );
}
