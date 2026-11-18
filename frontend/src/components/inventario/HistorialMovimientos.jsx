import { useState, useEffect } from 'react';
import { getMovimientos } from '../../api/inventario';
import './HistorialMovimientos.css';

export default function HistorialMovimientos({ piezaId, nombrePieza, onCerrar }) {
  const [movimientos, setMovimientos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      try {
        const { data } = await getMovimientos(piezaId);
        setMovimientos(data || []);
      } catch (error) {
        console.error('Error al cargar movimientos:', error);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, [piezaId]);

  const getTipoIcon = (tipo) => {
    switch(tipo) {
      case 'entrada': return '➕';
      case 'salida': return '➖';
      case 'ajuste': return '🔄';
      case 'uso_orden': return '🔧';
      default: return '📋';
    }
  };

  const getTipoColor = (tipo) => {
    switch(tipo) {
      case 'entrada': return '#10b981';
      case 'salida': return '#ef4444';
      case 'ajuste': return '#f59e0b';
      case 'uso_orden': return '#3b82f6';
      default: return '#6b7280';
    }
  };

  const formatFecha = (fecha) => {
    return new Date(fecha).toLocaleString('es-MX', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-card historial-modal" onClick={e => e.stopPropagation()}>
        <h2>📊 Historial de Movimientos</h2>
        <p className="pieza-nombre">{nombrePieza}</p>

        {loading ? (
          <div className="loading">Cargando...</div>
        ) : movimientos.length === 0 ? (
          <div className="empty-state">No hay movimientos registrados</div>
        ) : (
          <div className="movimientos-lista">
            {movimientos.map((mov, idx) => (
              <div key={idx} className="movimiento-item">
                <div className="mov-header">
                  <span 
                    className="mov-tipo" 
                    style={{ background: getTipoColor(mov.tipo) }}
                  >
                    {getTipoIcon(mov.tipo)} {mov.tipo.toUpperCase()}
                  </span>
                  <span className="mov-fecha">{formatFecha(mov.fecha)}</span>
                </div>

                <div className="mov-body">
                  <div className="mov-cantidad">
                    <span className="label">Cantidad:</span>
                    <span className="valor">{mov.cantidad} unidades</span>
                  </div>
                  
                  <div className="mov-stock">
                    <span className="stock-anterior">{mov.cantidad_anterior}</span>
                    <span className="arrow">→</span>
                    <span className="stock-nueva">{mov.cantidad_nueva}</span>
                  </div>

                  {mov.costo_unitario && (
                    <div className="mov-costo">
                      <span className="label">Costo unitario:</span>
                      <span className="valor">${parseFloat(mov.costo_unitario).toFixed(2)}</span>
                    </div>
                  )}

                  {mov.motivo && (
                    <div className="mov-motivo">
                      <span className="label">Motivo:</span>
                      <span className="texto">{mov.motivo}</span>
                    </div>
                  )}

                  {mov.referencia_id && (
                    <div className="mov-referencia">
                      <span className="label">Referencia:</span>
                      <span className="texto">{mov.referencia_id}</span>
                    </div>
                  )}

                  {mov.usuario_nombre && (
                    <div className="mov-usuario">
                      <span className="label">Por:</span>
                      <span className="texto">{mov.usuario_nombre}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onCerrar}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
