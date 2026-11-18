import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { obtenerTecnicoPorId, obtenerMetricasTecnico, actualizarTecnico, toggleTecnico } from '../../api/tecnicos';
import './PerfilTecnico.css';

const PerfilTecnico = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tecnico, setTecnico] = useState(null);
  const [estadisticas, setEstadisticas] = useState(null);
  const [ordenesRecientes, setOrdenesRecientes] = useState([]);
  const [metricasMes, setMetricasMes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [datosEdicion, setDatosEdicion] = useState({});

  useEffect(() => {
    cargarDatos();
  }, [id]);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await obtenerTecnicoPorId(id);
      
      if (response.success) {
        // La nueva API devuelve datos directamente en response.data
        setTecnico(response.data);
        setDatosEdicion(response.data);
        
        // Por ahora estadísticas y órdenes están vacías
        // TODO: Implementar endpoints de estadísticas
        setEstadisticas({
          total_ordenes: 0,
          completadas: 0,
          en_proceso: 0,
          tiempo_promedio: 0,
          ingresos_generados: 0
        });
        setOrdenesRecientes([]);
        setMetricasMes(null);
      }
    } catch (err) {
      setError('Error al cargar información del técnico');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleActualizar = async () => {
    try {
      const response = await actualizarTecnico(id, {
        nombre: datosEdicion.nombre,
        apellido_paterno: datosEdicion.apellido_paterno,
        apellido_materno: datosEdicion.apellido_materno,
        email: datosEdicion.email,
        telefono: datosEdicion.telefono,
        especialidad: datosEdicion.especialidad,
        nivel_tecnico: datosEdicion.nivel_tecnico
      });

      if (response.success) {
        alert('✅ Técnico actualizado exitosamente');
        setModoEdicion(false);
        cargarDatos();
      }
    } catch (err) {
      alert('❌ Error al actualizar técnico');
      console.error(err);
    }
  };

  const handleToggleEstado = async () => {
    const confirmacion = window.confirm(
      `¿Estás seguro de ${tecnico.activo ? 'desactivar' : 'activar'} a este técnico?`
    );

    if (!confirmacion) return;

    try {
      const response = await actualizarTecnico(id, {
        activo: !tecnico.activo
      });
      if (response.success) {
        alert(`✅ Técnico ${tecnico.activo ? 'desactivado' : 'activado'} exitosamente`);
        cargarDatos();
      }
    } catch (err) {
      alert('❌ Error al cambiar estado del técnico');
      console.error(err);
    }
  };

  const getNivelBadgeClass = (nivel) => {
    switch(nivel) {
      case 'A': return 'nivel-badge nivel-a';
      case 'B': return 'nivel-badge nivel-b';
      case 'C': return 'nivel-badge nivel-c';
      default: return 'nivel-badge';
    }
  };

  const getNivelTexto = (nivel) => {
    switch(nivel) {
      case 'A': return 'Senior (10%)';
      case 'B': return 'Intermedio (8%)';
      case 'C': return 'Junior (5%)';
      default: return nivel;
    }
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return 'N/A';
    return new Date(fecha).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatearMoneda = (cantidad) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(cantidad || 0);
  };

  const getEstadoBadgeClass = (estado) => {
    const clases = {
      'Pendiente': 'badge-pendiente',
      'Asignado': 'badge-asignado',
      'En Proceso': 'badge-en-proceso',
      'Completado': 'badge-completado',
      'Cancelado': 'badge-cancelado'
    };
    return `estado-badge ${clases[estado] || ''}`;
  };

  const getIniciales = (nombre, apellido) => {
    const inicial1 = nombre ? nombre.charAt(0).toUpperCase() : '';
    const inicial2 = apellido ? apellido.charAt(0).toUpperCase() : '';
    return inicial1 + inicial2;
  };

  if (loading) {
    return (
      <div className="perfil-loading">
        <div className="spinner"></div>
        <p>Cargando perfil del técnico...</p>
      </div>
    );
  }

  if (error || !tecnico) {
    return (
      <div className="perfil-error">
        <p>❌ {error || 'Técnico no encontrado'}</p>
        <button onClick={() => navigate('/tecnicos')}>Volver a técnicos</button>
      </div>
    );
  }

  return (
    <div className="perfil-tecnico-container">
      {/* Header con foto y datos principales */}
      <div className="perfil-header">
        <button className="btn-back" onClick={() => navigate('/tecnicos')}>
          ← Volver
        </button>

        <div className="header-content">
          <div className="perfil-avatar-large">
            {tecnico.foto_perfil ? (
              <img src={tecnico.foto_perfil} alt={tecnico.nombre} />
            ) : (
              <div className="avatar-iniciales-large">
                {getIniciales(tecnico.nombre, tecnico.apellido_paterno)}
              </div>
            )}
          </div>

          <div className="perfil-info-principal">
            <h1>{tecnico.nombre} {tecnico.apellido_paterno} {tecnico.apellido_materno}</h1>
            
            <div className="badges-container">
              <span className={getNivelBadgeClass(tecnico.nivel_tecnico)}>
                {getNivelTexto(tecnico.nivel_tecnico)}
              </span>
              {!tecnico.activo && (
                <span className="badge-inactivo">Inactivo</span>
              )}
            </div>

            <div className="contacto-principal">
              <div className="contacto-item">
                <span className="icon">📧</span>
                <span>{tecnico.email}</span>
              </div>
              {tecnico.telefono && (
                <div className="contacto-item">
                  <span className="icon">📱</span>
                  <span>{tecnico.telefono}</span>
                </div>
              )}
              {tecnico.telefono_trabajo && (
                <div className="contacto-item">
                  <span className="icon">📞</span>
                  <span>{tecnico.telefono_trabajo}</span>
                </div>
              )}
            </div>
          </div>

          <div className="perfil-actions">
            <button 
              className="btn-editar"
              onClick={() => setModoEdicion(!modoEdicion)}
            >
              {modoEdicion ? '❌ Cancelar' : '✏️ Editar'}
            </button>
            <button 
              className={`btn-toggle ${tecnico.activo ? 'btn-desactivar' : 'btn-activar'}`}
              onClick={handleToggleEstado}
            >
              {tecnico.activo ? '🔴 Desactivar' : '🟢 Activar'}
            </button>
          </div>
        </div>
      </div>

      {/* KPIs principales */}
      <div className="kpis-grid">
        <div className="kpi-card">
          <div className="kpi-icon">📋</div>
          <div className="kpi-content">
            <div className="kpi-value">{estadisticas?.total_ordenes || 0}</div>
            <div className="kpi-label">Total Órdenes</div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon">✅</div>
          <div className="kpi-content">
            <div className="kpi-value">{estadisticas?.completadas || 0}</div>
            <div className="kpi-label">Completadas</div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon">🔧</div>
          <div className="kpi-content">
            <div className="kpi-value">{estadisticas?.en_proceso || 0}</div>
            <div className="kpi-label">En Proceso</div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon">⏱️</div>
          <div className="kpi-content">
            <div className="kpi-value">
              {estadisticas?.tiempo_promedio ? parseFloat(estadisticas.tiempo_promedio).toFixed(1) : '0'}h
            </div>
            <div className="kpi-label">Tiempo Promedio</div>
          </div>
        </div>
        <div className="kpi-card kpi-destacado">
          <div className="kpi-icon">💰</div>
          <div className="kpi-content">
            <div className="kpi-value">{formatearMoneda(estadisticas?.ingresos_generados)}</div>
            <div className="kpi-label">Ingresos Generados</div>
          </div>
        </div>
      </div>

      <div className="perfil-content-grid">
        {/* Información profesional */}
        <div className="info-section">
          <h2>Información Profesional</h2>
          
          {modoEdicion ? (
            <div className="form-edicion">
              <div className="form-group">
                <label>Nombre(s)</label>
                <input
                  type="text"
                  value={datosEdicion.nombre || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, nombre: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>Apellido Paterno</label>
                <input
                  type="text"
                  value={datosEdicion.apellido_paterno || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, apellido_paterno: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>Apellido Materno</label>
                <input
                  type="text"
                  value={datosEdicion.apellido_materno || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, apellido_materno: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={datosEdicion.email || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, email: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>Teléfono</label>
                <input
                  type="text"
                  value={datosEdicion.telefono || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, telefono: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>Especialidad</label>
                <input
                  type="text"
                  value={datosEdicion.especialidad || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, especialidad: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>Nivel Técnico</label>
                <select
                  value={datosEdicion.nivel_tecnico || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, nivel_tecnico: e.target.value})}
                >
                  <option value="A">Senior (A)</option>
                  <option value="B">Intermedio (B)</option>
                  <option value="C">Junior (C)</option>
                </select>
              </div>

              <button className="btn-guardar" onClick={handleActualizar}>
                💾 Guardar Cambios
              </button>
            </div>
          ) : (
            <div className="info-list">
              <div className="info-item">
                <span className="info-label">Nombre Completo:</span>
                <span className="info-value">
                  {tecnico.nombre} {tecnico.apellido_paterno} {tecnico.apellido_materno || ''}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Email:</span>
                <span className="info-value">{tecnico.email}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Teléfono:</span>
                <span className="info-value">{tecnico.telefono || 'No registrado'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Especialidad:</span>
                <span className="info-value">{tecnico.especialidad || 'No especificada'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Nivel Técnico:</span>
                <span className="info-value">{getNivelTexto(tecnico.nivel_tecnico)}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Fecha de Registro:</span>
                <span className="info-value">{formatearFecha(tecnico.fecha_creacion)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Órdenes recientes */}
        <div className="ordenes-section">
          <h2>Órdenes Recientes</h2>
          
          {ordenesRecientes.length === 0 ? (
            <p className="no-data">No hay órdenes asignadas</p>
          ) : (
            <div className="ordenes-list">
              {ordenesRecientes.map(orden => (
                <div key={orden.id} className="orden-item" onClick={() => navigate(`/ordenes`)}>
                  <div className="orden-header">
                    <span className="orden-folio">#{orden.folio}</span>
                    <span className={getEstadoBadgeClass(orden.estado)}>
                      {orden.estado}
                    </span>
                  </div>
                  
                  <div className="orden-vehiculo">
                    <strong>{orden.marca} {orden.modelo} {orden.anio}</strong>
                    <span className="placas">{orden.placas}</span>
                  </div>

                  <div className="orden-cliente">
                    👤 {orden.cliente_nombre} {orden.cliente_apellido}
                  </div>

                  <div className="orden-fechas">
                    <div className="fecha-item">
                      <span className="fecha-label">Ingreso:</span>
                      <span>{formatearFecha(orden.fecha_ingreso)}</span>
                    </div>
                    {orden.fecha_compromiso && (
                      <div className="fecha-item">
                        <span className="fecha-label">Compromiso:</span>
                        <span>{formatearFecha(orden.fecha_compromiso)}</span>
                      </div>
                    )}
                  </div>

                  {orden.tiempo_estimado_horas && (
                    <div className="orden-tiempo">
                      ⏱️ Tiempo estimado: {orden.tiempo_estimado_horas}h
                      {orden.tiempo_real_horas && ` | Real: ${orden.tiempo_real_horas}h`}
                    </div>
                  )}

                  <div className="orden-total">
                    Total: {formatearMoneda(orden.total)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PerfilTecnico;
