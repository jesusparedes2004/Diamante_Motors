import { useState, useEffect } from 'react';
import { crearAsignacion, cambiarTecnico } from '../../api/asignaciones';
import { getTecnicos } from '../../api/tecnicos';
import './AsignarTecnicoModal.css';

export default function AsignarTecnicoModal({ orden, onClose, onSuccess }) {
  const [tecnicos, setTecnicos] = useState([]);
  const [tecnicoSeleccionado, setTecnicoSeleccionado] = useState('');
  const [tiempoEstimado, setTiempoEstimado] = useState('');
  const [motivoCambio, setMotivoCambio] = useState('');
  const [notas, setNotas] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingTecnicos, setLoadingTecnicos] = useState(true);
  const [error, setError] = useState(null);

  const esReasignacion = !!orden.tecnico_asignado;

  useEffect(() => {
    cargarTecnicos();
  }, []);

  const cargarTecnicos = async () => {
    try {
      const data = await getTecnicos();
      // Filtrar solo técnicos activos
      const tecnicosActivos = data.filter(t => t.activo);
      setTecnicos(tecnicosActivos);
    } catch (err) {
      console.error('Error al cargar técnicos:', err);
      setError('Error al cargar la lista de técnicos');
    } finally {
      setLoadingTecnicos(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!tecnicoSeleccionado) {
      setError('Selecciona un técnico');
      return;
    }

    if (esReasignacion && !motivoCambio) {
      setError('Especifica el motivo del cambio de técnico');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (esReasignacion) {
        // Cambiar técnico
        await cambiarTecnico(orden.id, {
          nuevo_tecnico_id: parseInt(tecnicoSeleccionado),
          motivo_cambio: motivoCambio,
          usuario_asigno_id: null // TODO: obtener del contexto
        });
      } else {
        // Asignar técnico por primera vez
        await crearAsignacion({
          orden_id: orden.id,
          tecnico_id: parseInt(tecnicoSeleccionado),
          tiempo_estimado_horas: tiempoEstimado ? parseFloat(tiempoEstimado) : null,
          notas: notas || null
        });
      }

      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('Error al asignar técnico:', err);
      setError(err.response?.data?.error || 'Error al asignar técnico');
    } finally {
      setLoading(false);
    }
  };

  const tecnicoActual = tecnicos.find(t => t.id === orden.tecnico_asignado);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-asignar" onClick={(e) => e.stopPropagation()}>
        <div className="modal-asignar__header">
          <h2>
            {esReasignacion ? '🔄 Cambiar Técnico' : '👷 Asignar Técnico'}
          </h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-asignar__body">
          {/* Información de la orden */}
          <div className="orden-card">
            <div className="orden-card__header">
              <span className="orden-numero">Orden #{orden.id}</span>
              <span className={`orden-estado orden-estado--${orden.estado}`}>
                {orden.estado.replace(/_/g, ' ')}
              </span>
            </div>
            <div className="orden-card__body">
              <p><strong>Vehículo:</strong> {orden.marca} {orden.modelo} {orden.anio}</p>
              <p><strong>Placas:</strong> {orden.placas}</p>
              <p><strong>Servicio:</strong> {orden.tipo_servicio}</p>
              {orden.cliente_nombre && (
                <p><strong>Cliente:</strong> {orden.cliente_nombre}</p>
              )}
            </div>
          </div>

          {/* Técnico actual (si existe) */}
          {esReasignacion && tecnicoActual && (
            <div className="tecnico-actual">
              <p className="tecnico-actual__label">Técnico actual:</p>
              <div className="tecnico-card">
                {tecnicoActual.foto_perfil && (
                  <img 
                    src={`/api/fotos/${tecnicoActual.foto_perfil}`} 
                    alt={tecnicoActual.nombre}
                    className="tecnico-avatar"
                  />
                )}
                <div>
                  <p className="tecnico-nombre">{tecnicoActual.nombre}</p>
                  <p className="tecnico-nivel">{tecnicoActual.nivel_tecnico}</p>
                </div>
              </div>
            </div>
          )}

          {/* Seleccionar nuevo técnico */}
          <div className="form-group">
            <label>
              {esReasignacion ? 'Nuevo técnico *' : 'Seleccionar técnico *'}
            </label>
            {loadingTecnicos ? (
              <p className="loading-text">Cargando técnicos...</p>
            ) : (
              <select
                value={tecnicoSeleccionado}
                onChange={(e) => setTecnicoSeleccionado(e.target.value)}
                className="form-select"
                required
              >
                <option value="">Selecciona un técnico...</option>
                {tecnicos
                  .filter(t => t.id !== orden.tecnico_asignado)
                  .map(tecnico => (
                    <option key={tecnico.id} value={tecnico.id}>
                      {tecnico.nombre} - {tecnico.nivel_tecnico} 
                      {tecnico.especialidad ? ` (${tecnico.especialidad})` : ''}
                    </option>
                  ))}
              </select>
            )}
          </div>

          {/* Motivo de cambio (solo para reasignación) */}
          {esReasignacion && (
            <div className="form-group">
              <label>Motivo del cambio *</label>
              <textarea
                value={motivoCambio}
                onChange={(e) => setMotivoCambio(e.target.value)}
                placeholder="Especifica por qué se cambia el técnico..."
                rows={2}
                className="form-textarea"
                required
              />
            </div>
          )}

          {/* Tiempo estimado (solo para asignación nueva) */}
          {!esReasignacion && (
            <div className="form-group">
              <label>Tiempo estimado (horas)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={tiempoEstimado}
                onChange={(e) => setTiempoEstimado(e.target.value)}
                placeholder="Ej: 2.5"
                className="form-input"
              />
              <small className="form-hint">Opcional. Deja en blanco si no estimas el tiempo.</small>
            </div>
          )}

          {/* Notas (solo para asignación nueva) */}
          {!esReasignacion && (
            <div className="form-group">
              <label>Notas adicionales</label>
              <textarea
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Instrucciones especiales para el técnico..."
                rows={2}
                className="form-textarea"
              />
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="alert alert-error">{error}</div>
          )}

          {/* Acciones */}
          <div className="modal-asignar__actions">
            <button 
              type="button"
              className="btn-secondary" 
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </button>
            <button 
              type="submit"
              className="btn-primary" 
              disabled={loading || loadingTecnicos}
            >
              {loading ? 'Procesando...' : esReasignacion ? '🔄 Cambiar Técnico' : '✅ Asignar Técnico'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
