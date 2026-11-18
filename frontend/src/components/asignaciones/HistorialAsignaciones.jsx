import { useState, useEffect } from 'react';
import { getAsignacionesPorOrden } from '../../api/asignaciones';
import './HistorialAsignaciones.css';

export default function HistorialAsignaciones({ ordenId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [vistaActiva, setVistaActiva] = useState('historial'); // 'historial' | 'pausas'

  useEffect(() => {
    cargarHistorial();
  }, [ordenId]);

  const cargarHistorial = async () => {
    try {
      const resultado = await getAsignacionesPorOrden(ordenId);
      setData(resultado);
    } catch (err) {
      console.error('Error al cargar historial:', err);
      setError('Error al cargar el historial de asignaciones');
    } finally {
      setLoading(false);
    }
  };

  const formatearFecha = (fecha) => {
    return new Date(fecha).toLocaleString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const calcularTiempoPausado = (minutos) => {
    if (!minutos) return '-';
    if (minutos < 60) return `${minutos}m`;
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return `${horas}h ${mins}m`;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-historial" onClick={(e) => e.stopPropagation()}>
        <div className="modal-historial__header">
          <h2>📋 Historial de Asignaciones - Orden #{ordenId}</h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-historial__body">
          {loading ? (
            <div className="loading-container">
              <div className="spinner"></div>
              <p>Cargando historial...</p>
            </div>
          ) : error ? (
            <div className="alert alert-error">{error}</div>
          ) : (
            <>
              {/* Tabs */}
              <div className="tabs">
                <button
                  className={`tab ${vistaActiva === 'historial' ? 'tab--active' : ''}`}
                  onClick={() => setVistaActiva('historial')}
                >
                  🔄 Cambios de Técnico ({data?.historial?.length || 0})
                </button>
                <button
                  className={`tab ${vistaActiva === 'pausas' ? 'tab--active' : ''}`}
                  onClick={() => setVistaActiva('pausas')}
                >
                  ⏸️ Pausas ({data?.pausas?.length || 0})
                </button>
              </div>

              {/* Asignación actual */}
              {data?.asignacion_actual && (
                <div className="asignacion-actual">
                  <div className="asignacion-actual__badge">✅ ASIGNACIÓN ACTUAL</div>
                  <div className="asignacion-actual__info">
                    <div className="info-row">
                      <span className="info-label">Técnico:</span>
                      <span className="info-value">{data.asignacion_actual.tecnico_nombre || 'Sin asignar'}</span>
                    </div>
                    {data.asignacion_actual.nivel_tecnico && (
                      <div className="info-row">
                        <span className="info-label">Nivel:</span>
                        <span className="info-value">{data.asignacion_actual.nivel_tecnico}</span>
                      </div>
                    )}
                    {data.asignacion_actual.fecha_asignacion && (
                      <div className="info-row">
                        <span className="info-label">Asignado:</span>
                        <span className="info-value">{formatearFecha(data.asignacion_actual.fecha_asignacion)}</span>
                      </div>
                    )}
                    {data.asignacion_actual.tiempo_estimado_horas && (
                      <div className="info-row">
                        <span className="info-label">Tiempo estimado:</span>
                        <span className="info-value">{data.asignacion_actual.tiempo_estimado_horas}h</span>
                      </div>
                    )}
                    {data.asignacion_actual.tiempo_real_horas && (
                      <div className="info-row">
                        <span className="info-label">Tiempo real:</span>
                        <span className="info-value">{data.asignacion_actual.tiempo_real_horas}h</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Vista de Historial de Cambios */}
              {vistaActiva === 'historial' && (
                <div className="historial-lista">
                  {data?.historial?.length === 0 ? (
                    <div className="empty-state">
                      <p>📋 No hay cambios de técnico registrados</p>
                      <small>Esta orden no ha tenido reasignaciones</small>
                    </div>
                  ) : (
                    <div className="timeline">
                      {data.historial.map((cambio, index) => (
                        <div key={cambio.id} className="timeline-item">
                          <div className="timeline-marker"></div>
                          <div className="timeline-content">
                            <div className="cambio-header">
                              <span className="cambio-numero">#{data.historial.length - index}</span>
                              <span className="cambio-fecha">{formatearFecha(cambio.fecha_cambio)}</span>
                            </div>
                            <div className="cambio-body">
                              <div className="cambio-tecnicos">
                                <div className="tecnico-item tecnico-item--anterior">
                                  <span className="tecnico-label">De:</span>
                                  <span className="tecnico-nombre">{cambio.tecnico_anterior_nombre || 'Sin técnico'}</span>
                                </div>
                                <div className="cambio-arrow">→</div>
                                <div className="tecnico-item tecnico-item--nuevo">
                                  <span className="tecnico-label">A:</span>
                                  <span className="tecnico-nombre">{cambio.tecnico_nuevo_nombre}</span>
                                </div>
                              </div>
                              {cambio.motivo_cambio && (
                                <div className="cambio-motivo">
                                  <strong>Motivo:</strong> {cambio.motivo_cambio}
                                </div>
                              )}
                              {cambio.usuario_asigno_nombre && (
                                <div className="cambio-usuario">
                                  <small>Asignado por: {cambio.usuario_asigno_nombre}</small>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Vista de Pausas */}
              {vistaActiva === 'pausas' && (
                <div className="pausas-lista">
                  {data?.pausas?.length === 0 ? (
                    <div className="empty-state">
                      <p>⏸️ No hay pausas registradas</p>
                      <small>Esta orden no ha tenido interrupciones</small>
                    </div>
                  ) : (
                    <>
                      {/* Estadísticas */}
                      <div className="pausas-stats">
                        <div className="stat-card">
                          <div className="stat-value">{data.pausas.length}</div>
                          <div className="stat-label">Total de pausas</div>
                        </div>
                        <div className="stat-card">
                          <div className="stat-value">
                            {calcularTiempoPausado(
                              data.pausas.reduce((sum, p) => sum + (p.duracion_minutos || 0), 0)
                            )}
                          </div>
                          <div className="stat-label">Tiempo pausado</div>
                        </div>
                        <div className="stat-card">
                          <div className="stat-value">
                            {data.pausas.filter(p => !p.fecha_fin).length}
                          </div>
                          <div className="stat-label">Pausas activas</div>
                        </div>
                      </div>

                      {/* Lista de pausas */}
                      <div className="timeline">
                        {data.pausas.map((pausa, index) => (
                          <div key={pausa.id} className="timeline-item">
                            <div className={`timeline-marker ${!pausa.fecha_fin ? 'timeline-marker--active' : ''}`}></div>
                            <div className="timeline-content">
                              <div className="pausa-header">
                                <span className="pausa-numero">#{data.pausas.length - index}</span>
                                {!pausa.fecha_fin && (
                                  <span className="pausa-badge pausa-badge--activa">ACTIVA</span>
                                )}
                                {pausa.fecha_fin && (
                                  <span className="pausa-duracion">{calcularTiempoPausado(pausa.duracion_minutos)}</span>
                                )}
                              </div>
                              <div className="pausa-body">
                                <div className="pausa-motivo">
                                  <strong>Motivo:</strong> {pausa.motivo.replace(/_/g, ' ')}
                                </div>
                                {pausa.descripcion && (
                                  <div className="pausa-descripcion">
                                    {pausa.descripcion}
                                  </div>
                                )}
                                <div className="pausa-fechas">
                                  <div className="fecha-item">
                                    <span className="fecha-label">Inicio:</span>
                                    <span className="fecha-value">{formatearFecha(pausa.fecha_inicio)}</span>
                                  </div>
                                  {pausa.fecha_fin && (
                                    <div className="fecha-item">
                                      <span className="fecha-label">Fin:</span>
                                      <span className="fecha-value">{formatearFecha(pausa.fecha_fin)}</span>
                                    </div>
                                  )}
                                </div>
                                {pausa.usuario_pausado_nombre && (
                                  <div className="pausa-usuario">
                                    <small>Pausado por: {pausa.usuario_pausado_nombre}</small>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
