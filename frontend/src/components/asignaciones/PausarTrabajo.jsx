import { useState } from 'react';
import { pausarAsignacion, reanudarAsignacion } from '../../api/asignaciones';
import './PausarTrabajo.css';

const MOTIVOS_PAUSA = [
  { value: 'esperando_refacciones', label: '📦 Esperando refacciones' },
  { value: 'esperando_autorizacion', label: '✅ Esperando autorización del cliente' },
  { value: 'herramienta_no_disponible', label: '🔧 Herramienta no disponible' },
  { value: 'cambio_turno', label: '🕐 Cambio de turno' },
  { value: 'emergencia', label: '🚨 Emergencia/prioridad mayor' },
  { value: 'descanso', label: '☕ Descanso programado' },
  { value: 'otro', label: '📝 Otro motivo' }
];

export default function PausarTrabajo({ orden, pausaActiva, onClose, onSuccess }) {
  const [motivo, setMotivo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handlePausar = async () => {
    if (!motivo) {
      setError('Selecciona un motivo para pausar');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = {
        motivo,
        descripcion: descripcion || null,
        usuario_id: null // TODO: obtener del contexto de autenticación
      };

      await pausarAsignacion(orden.id, data);
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('Error al pausar:', err);
      setError(err.response?.data?.error || 'Error al pausar el trabajo');
    } finally {
      setLoading(false);
    }
  };

  const handleReanudar = async () => {
    setLoading(true);
    setError(null);

    try {
      await reanudarAsignacion(orden.id);
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('Error al reanudar:', err);
      setError(err.response?.data?.error || 'Error al reanudar el trabajo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-pausar" onClick={(e) => e.stopPropagation()}>
        <div className="modal-pausar__header">
          <h2>{pausaActiva ? '▶️ Reanudar Trabajo' : '⏸️ Pausar Trabajo'}</h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-pausar__body">
          {!pausaActiva ? (
            <>
              {/* PAUSAR TRABAJO */}
              <div className="orden-info">
                <p><strong>Orden:</strong> #{orden.id}</p>
                <p><strong>Vehículo:</strong> {orden.marca} {orden.modelo} - {orden.placas}</p>
                <p><strong>Técnico:</strong> {orden.tecnico_nombre}</p>
              </div>

              <div className="form-group">
                <label>Motivo de la pausa *</label>
                <select 
                  value={motivo} 
                  onChange={(e) => setMotivo(e.target.value)}
                  className="form-select"
                >
                  <option value="">Selecciona un motivo...</option>
                  {MOTIVOS_PAUSA.map(m => (
                    <key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>

              {motivo === 'otro' && (
                <div className="form-group">
                  <label>Descripción del motivo *</label>
                  <textarea
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Especifica el motivo de la pausa..."
                    rows={3}
                    className="form-textarea"
                  />
                </div>
              )}

              {motivo && motivo !== 'otro' && (
                <div className="form-group">
                  <label>Notas adicionales (opcional)</label>
                  <textarea
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Agrega notas adicionales si es necesario..."
                    rows={2}
                    className="form-textarea"
                  />
                </div>
              )}

              {error && <div className="alert alert-error">{error}</div>}

              <div className="modal-pausar__actions">
                <button 
                  className="btn-secondary" 
                  onClick={onClose}
                  disabled={loading}
                >
                  Cancelar
                </button>
                <button 
                  className="btn-warning" 
                  onClick={handlePausar}
                  disabled={loading || !motivo}
                >
                  {loading ? 'Pausando...' : '⏸️ Pausar Trabajo'}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* REANUDAR TRABAJO */}
              <div className="pausa-activa-info">
                <div className="pausa-badge">⏸️ TRABAJO PAUSADO</div>
                
                <div className="orden-info">
                  <p><strong>Orden:</strong> #{orden.id}</p>
                  <p><strong>Vehículo:</strong> {orden.marca} {orden.modelo} - {orden.placas}</p>
                  <p><strong>Técnico:</strong> {orden.tecnico_nombre}</p>
                </div>

                <div className="pausa-detalles">
                  <p><strong>Motivo:</strong> {pausaActiva.motivo.replace(/_/g, ' ')}</p>
                  {pausaActiva.descripcion && (
                    <p><strong>Descripción:</strong> {pausaActiva.descripcion}</p>
                  )}
                  <p><strong>Pausado desde:</strong> {new Date(pausaActiva.fecha_inicio).toLocaleString('es-MX')}</p>
                  <p><strong>Tiempo pausado:</strong> {calcularTiempoPausado(pausaActiva.fecha_inicio)}</p>
                </div>

                <p className="reanudar-mensaje">
                  ¿Deseas reanudar el trabajo en esta orden?
                </p>
              </div>

              {error && <div className="alert alert-error">{error}</div>}

              <div className="modal-pausar__actions">
                <button 
                  className="btn-secondary" 
                  onClick={onClose}
                  disabled={loading}
                >
                  Cancelar
                </button>
                <button 
                  className="btn-success" 
                  onClick={handleReanudar}
                  disabled={loading}
                >
                  {loading ? 'Reanudando...' : '▶️ Reanudar Trabajo'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function calcularTiempoPausado(fechaInicio) {
  const ahora = new Date();
  const inicio = new Date(fechaInicio);
  const diffMs = ahora - inicio;
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 60) {
    return `${diffMins} minuto${diffMins !== 1 ? 's' : ''}`;
  }
  
  const horas = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  return `${horas}h ${mins}m`;
}
