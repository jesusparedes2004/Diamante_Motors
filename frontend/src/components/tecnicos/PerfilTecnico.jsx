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
        setTecnico(response.data.tecnico);
        setEstadisticas(response.data.estadisticas);
        setOrdenesRecientes(response.data.ordenes_recientes);
        setMetricasMes(response.data.metricas_mes_actual);
        setDatosEdicion(response.data.tecnico);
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
        especialidad: datosEdicion.especialidad,
        certificaciones: datosEdicion.certificaciones,
        telefono_trabajo: datosEdicion.telefono_trabajo,
        horario_entrada: datosEdicion.horario_entrada,
        horario_salida: datosEdicion.horario_salida,
        dias_trabajo: datosEdicion.dias_trabajo,
        comision_porcentaje: datosEdicion.comision_porcentaje,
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
      const response = await toggleTecnico(id);
      if (response.success) {
        alert(response.message);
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
                <label>Especialidad</label>
                <input
                  type="text"
                  value={datosEdicion.especialidad || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, especialidad: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>Certificaciones</label>
                <textarea
                  value={datosEdicion.certificaciones || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, certificaciones: e.target.value})}
                  rows="3"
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

              <div className="form-group">
                <label>Comisión (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={datosEdicion.comision_porcentaje || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, comision_porcentaje: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>Teléfono de Trabajo</label>
                <input
                  type="text"
                  value={datosEdicion.telefono_trabajo || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, telefono_trabajo: e.target.value})}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Hora Entrada</label>
                  <input
                    type="time"
                    value={datosEdicion.horario_entrada || ''}
                    onChange={(e) => setDatosEdicion({...datosEdicion, horario_entrada: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label>Hora Salida</label>
                  <input
                    type="time"
                    value={datosEdicion.horario_salida || ''}
                    onChange={(e) => setDatosEdicion({...datosEdicion, horario_salida: e.target.value})}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Días de Trabajo</label>
                <input
                  type="text"
                  value={datosEdicion.dias_trabajo || ''}
                  onChange={(e) => setDatosEdicion({...datosEdicion, dias_trabajo: e.target.value})}
                />
              </div>

              <button className="btn-guardar" onClick={handleActualizar}>
                💾 Guardar Cambios
              </button>
            </div>
          ) : (
            <div className="info-list">
              <div className="info-item">
                <span className="info-label">Especialidad:</span>
                <span className="info-value">{tecnico.especialidad || 'No especificada'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Certificaciones:</span>
                <span className="info-value">{tecnico.certificaciones || 'Sin certificaciones'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Fecha de Contratación:</span>
                <span className="info-value">{formatearFecha(tecnico.fecha_contratacion)}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Horario:</span>
                <span className="info-value">
                  {tecnico.horario_entrada?.substring(0, 5)} - {tecnico.horario_salida?.substring(0, 5)}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Días de Trabajo:</span>
                <span className="info-value">{tecnico.dias_trabajo}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Comisión:</span>
                <span className="info-value">{tecnico.comision_porcentaje}%</span>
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
