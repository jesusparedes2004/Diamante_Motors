import { useState, useEffect } from 'react';
import { obtenerTecnicos, asignarTecnicoAOrden } from '../../api/tecnicos';
import './AsignarTecnico.css';

const AsignarTecnico = ({ ordenId, tecnicoActual, onAsignado, onCancelar }) => {
  const [tecnicos, setTecnicos] = useState([]);
  const [tecnicoSeleccionado, setTecnicoSeleccionado] = useState('');
  const [tiempoEstimado, setTiempoEstimado] = useState('');
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    cargarTecnicos();
  }, []);

  const cargarTecnicos = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Solo técnicos disponibles y activos
      const response = await obtenerTecnicos({ disponible: true });
      
      if (response.success) {
        setTecnicos(response.data);
      }
    } catch (err) {
      setError('Error al cargar técnicos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAsignar = async () => {
    if (!tecnicoSeleccionado) {
      alert('Por favor selecciona un técnico');
      return;
    }

    try {
      setGuardando(true);
      setError(null);
      
      await asignarTecnicoAOrden(
        ordenId, 
        parseInt(tecnicoSeleccionado),
        tiempoEstimado ? parseFloat(tiempoEstimado) : null
      );
      
      alert('✅ Técnico asignado exitosamente');
      onAsignado?.();
    } catch (err) {
      setError(err.message || 'Error al asignar técnico');
      alert('❌ ' + (err.message || 'Error al asignar técnico'));
    } finally {
      setGuardando(false);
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
      case 'A': return 'Senior';
      case 'B': return 'Intermedio';
      case 'C': return 'Junior';
      default: return nivel;
    }
  };

  if (loading) {
    return (
      <div className="asignar-tecnico-loading">
        <div className="spinner-small"></div>
        <p>Cargando técnicos...</p>
      </div>
    );
  }

  return (
    <div className="asignar-tecnico-container">
      <h3 className="asignar-tecnico-titulo">🧑‍🔧 Asignar Técnico</h3>

      {tecnicoActual && (
        <div className="tecnico-actual-info">
          <span className="info-label">Técnico actual:</span>
          <span className="info-value">{tecnicoActual}</span>
        </div>
      )}

      {error && (
        <div className="asignar-tecnico-error">
          ❌ {error}
        </div>
      )}

      <div className="form-asignar">
        <div className="form-group">
          <label htmlFor="tecnico-select">Seleccionar Técnico *</label>
          <select
            id="tecnico-select"
            value={tecnicoSeleccionado}
            onChange={(e) => setTecnicoSeleccionado(e.target.value)}
            disabled={guardando}
          >
            <option value="">-- Seleccione un técnico --</option>
            {tecnicos.map(tecnico => (
              <option key={tecnico.id} value={tecnico.id}>
                {tecnico.nombre} {tecnico.apellido_paterno} - {getNivelTexto(tecnico.nivel_tecnico)} 
                {tecnico.ordenes_activas > 0 ? ' (Ocupado)' : ' (Disponible)'}
              </option>
            ))}
          </select>
        </div>

        {/* Mostrar información del técnico seleccionado */}
        {tecnicoSeleccionado && (
          <div className="tecnico-seleccionado-info">
            {(() => {
              const tecnico = tecnicos.find(t => t.id === parseInt(tecnicoSeleccionado));
              if (!tecnico) return null;
              
              return (
                <div className="tecnico-card-mini">
                  <div className="tecnico-header-mini">
                    <span className={getNivelBadgeClass(tecnico.nivel_tecnico)}>
                      {getNivelTexto(tecnico.nivel_tecnico)}
                    </span>
                    <span className="comision-badge">
                      Comisión: {tecnico.comision_porcentaje}%
                    </span>
                  </div>
                  
                  <div className="tecnico-info-mini">
                    <div className="info-row">
                      <span className="icon">🔧</span>
                      <span>{tecnico.especialidad || 'Sin especialidad'}</span>
                    </div>
                    
                    {tecnico.telefono_trabajo && (
                      <div className="info-row">
                        <span className="icon">📞</span>
                        <span>{tecnico.telefono_trabajo}</span>
                      </div>
                    )}
                    
                    <div className="stats-mini">
                      <div className="stat-mini">
                        <span className="stat-label">Completadas</span>
                        <span className="stat-value">{tecnico.ordenes_completadas || 0}</span>
                      </div>
                      <div className="stat-mini">
                        <span className="stat-label">Activas</span>
                        <span className="stat-value">{tecnico.ordenes_activas || 0}</span>
                      </div>
                    </div>

                    {tecnico.ordenes_activas > 0 && (
                      <div className="advertencia-ocupado">
                        ⚠️ Este técnico ya tiene {tecnico.ordenes_activas} orden(es) activa(s)
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="tiempo-estimado">Tiempo Estimado (horas)</label>
          <input
            id="tiempo-estimado"
            type="number"
            step="0.5"
            min="0"
            placeholder="Ej: 2.5"
            value={tiempoEstimado}
            onChange={(e) => setTiempoEstimado(e.target.value)}
            disabled={guardando}
          />
          <small className="form-hint">Opcional - Estimación de horas de trabajo</small>
        </div>

        <div className="form-actions">
          <button 
            className="btn-cancelar"
            onClick={onCancelar}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button 
            className="btn-asignar"
            onClick={handleAsignar}
            disabled={guardando || !tecnicoSeleccionado}
          >
            {guardando ? 'Asignando...' : '✅ Asignar Técnico'}
          </button>
        </div>
      </div>

      {tecnicos.length === 0 && (
        <div className="no-tecnicos">
          <p>⚠️ No hay técnicos disponibles en este momento</p>
        </div>
      )}
    </div>
  );
};

export default AsignarTecnico;
