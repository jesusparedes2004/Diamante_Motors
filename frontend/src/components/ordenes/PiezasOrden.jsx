import { useState, useEffect } from 'react';
import { 
  obtenerPiezasOrden, 
  aprobarPieza, 
  rechazarPieza, 
  marcarPiezaInstalada, 
  cancelarSolicitud 
} from '../../api/ordenPiezas';
import SolicitarPiezaModal from './SolicitarPiezaModal';
import './PiezasOrden.css';

export default function PiezasOrden({ ordenId, orden, onActualizar }) {
  const [piezas, setPiezas] = useState([]);
  const [totales, setTotales] = useState({});
  const [loading, setLoading] = useState(true);
  const [modalSolicitar, setModalSolicitar] = useState(false);
  const [procesando, setProcesando] = useState(null);

  const usuario = JSON.parse(localStorage.getItem('user') || '{}');
  const esAdmin = usuario.rol === 'admin' || usuario.rol === 'gerente';

  useEffect(() => {
    cargarPiezas();
  }, [ordenId]);

  const cargarPiezas = async () => {
    try {
      setLoading(true);
      const data = await obtenerPiezasOrden(ordenId);
      setPiezas(data.piezas);
      setTotales(data.totales);
    } catch (error) {
      console.error('Error al cargar piezas:', error);
      alert('Error al cargar las piezas de la orden');
    } finally {
      setLoading(false);
    }
  };

  const handleAprobar = async (piezaId) => {
    if (!window.confirm('¿Aprobar esta solicitud de pieza? Se descontará del inventario.')) {
      return;
    }

    try {
      setProcesando(piezaId);
      await aprobarPieza(ordenId, piezaId);
      alert('Pieza aprobada y descontada del inventario');
      cargarPiezas();
      if (onActualizar) onActualizar();
    } catch (error) {
      console.error('Error al aprobar pieza:', error);
      alert(error.response?.data?.error || 'Error al aprobar la pieza');
    } finally {
      setProcesando(null);
    }
  };

  const handleRechazar = async (piezaId) => {
    const motivo = prompt('Motivo del rechazo:');
    if (!motivo || motivo.trim() === '') {
      return;
    }

    try {
      setProcesando(piezaId);
      await rechazarPieza(ordenId, piezaId, motivo.trim());
      alert('Solicitud rechazada');
      cargarPiezas();
      if (onActualizar) onActualizar();
    } catch (error) {
      console.error('Error al rechazar pieza:', error);
      alert('Error al rechazar la solicitud');
    } finally {
      setProcesando(null);
    }
  };

  const handleMarcarInstalada = async (piezaId) => {
    try {
      setProcesando(piezaId);
      await marcarPiezaInstalada(ordenId, piezaId);
      alert('Pieza marcada como instalada');
      cargarPiezas();
      if (onActualizar) onActualizar();
    } catch (error) {
      console.error('Error al marcar pieza instalada:', error);
      alert('Error al actualizar el estado de la pieza');
    } finally {
      setProcesando(null);
    }
  };

  const handleCancelar = async (piezaId) => {
    if (!window.confirm('¿Cancelar esta solicitud de pieza?')) {
      return;
    }

    try {
      setProcesando(piezaId);
      await cancelarSolicitud(ordenId, piezaId);
      alert('Solicitud cancelada');
      cargarPiezas();
      if (onActualizar) onActualizar();
    } catch (error) {
      console.error('Error al cancelar solicitud:', error);
      alert('Error al cancelar la solicitud');
    } finally {
      setProcesando(null);
    }
  };

  const getEstadoBadge = (estado) => {
    const badges = {
      solicitado: { text: '⏳ Solicitado', class: 'badge-warning' },
      aprobado: { text: '✅ Aprobado', class: 'badge-success' },
      rechazado: { text: '❌ Rechazado', class: 'badge-danger' },
      instalado: { text: '🔧 Instalado', class: 'badge-info' }
    };
    return badges[estado] || { text: estado, class: '' };
  };

  if (loading) {
    return <div className="piezas-loading">Cargando piezas...</div>;
  }

  return (
    <div className="piezas-orden-container">
      <div className="piezas-header">
        <div className="piezas-titulo">
          <h3>🔧 Piezas y Refacciones</h3>
          <span className="piezas-count">{totales.total_piezas || 0} pieza(s)</span>
        </div>
        
        {orden?.estado !== 'completada' && orden?.estado !== 'cancelada' && (
          <button 
            className="btn-agregar-pieza"
            onClick={() => setModalSolicitar(true)}
          >
            ➕ Solicitar Pieza
          </button>
        )}
      </div>

      {totales.total_piezas > 0 && (
        <div className="piezas-resumen">
          <div className="resumen-item">
            <span className="resumen-label">Solicitadas:</span>
            <span className="resumen-valor warning">{totales.total_solicitadas}</span>
          </div>
          <div className="resumen-item">
            <span className="resumen-label">Aprobadas:</span>
            <span className="resumen-valor success">{totales.total_aprobadas}</span>
          </div>
          <div className="resumen-item">
            <span className="resumen-label">Instaladas:</span>
            <span className="resumen-valor info">{totales.total_instaladas}</span>
          </div>
          <div className="resumen-item total">
            <span className="resumen-label">Costo Total:</span>
            <span className="resumen-valor">${totales.costo_total?.toFixed(2) || '0.00'}</span>
          </div>
        </div>
      )}

      <div className="piezas-lista">
        {piezas.length === 0 ? (
          <div className="piezas-vacio">
            <p>📦 No hay piezas solicitadas para esta orden</p>
            <small>Usa el botón "Solicitar Pieza" para agregar refacciones</small>
          </div>
        ) : (
          piezas.map(pieza => (
            <div key={pieza.id} className={`pieza-card estado-${pieza.estado}`}>
              <div className="pieza-info">
                <div className="pieza-header-row">
                  <h4>{pieza.nombre_pieza}</h4>
                  <span className={`badge ${getEstadoBadge(pieza.estado).class}`}>
                    {getEstadoBadge(pieza.estado).text}
                  </span>
                </div>
                
                <div className="pieza-detalles">
                  <p><strong>N° Parte:</strong> {pieza.numero_parte}</p>
                  <p><strong>Categoría:</strong> {pieza.categoria}</p>
                  <p><strong>Cantidad:</strong> {pieza.cantidad} unidad(es)</p>
                  <p><strong>Precio Unitario:</strong> ${parseFloat(pieza.precio_unitario).toFixed(2)}</p>
                  <p><strong>Subtotal:</strong> ${parseFloat(pieza.subtotal).toFixed(2)}</p>
                  {pieza.stock_disponible !== undefined && (
                    <p className={pieza.stock_disponible < pieza.cantidad ? 'stock-bajo' : ''}>
                      <strong>Stock Disponible:</strong> {pieza.stock_disponible}
                      {pieza.stock_disponible < pieza.cantidad && ' ⚠️'}
                    </p>
                  )}
                </div>

                <div className="pieza-meta">
                  <small>
                    <strong>Solicitado por:</strong> {pieza.solicitado_por_nombre} 
                    <br />
                    <strong>Fecha:</strong> {new Date(pieza.fecha_solicitud).toLocaleString('es-MX')}
                  </small>
                  {pieza.aprobado_por_nombre && (
                    <small>
                      <strong>Aprobado por:</strong> {pieza.aprobado_por_nombre}
                      <br />
                      <strong>Fecha aprobación:</strong> {new Date(pieza.fecha_aprobacion).toLocaleString('es-MX')}
                    </small>
                  )}
                  {pieza.notas && (
                    <p className="pieza-notas">
                      <strong>Notas:</strong> {pieza.notas}
                    </p>
                  )}
                  {pieza.motivo_rechazo && (
                    <p className="pieza-rechazo">
                      <strong>Motivo rechazo:</strong> {pieza.motivo_rechazo}
                    </p>
                  )}
                </div>
              </div>

              <div className="pieza-acciones">
                {pieza.estado === 'solicitado' && (
                  <>
                    {esAdmin && (
                      <>
                        <button 
                          className="btn-accion btn-aprobar"
                          onClick={() => handleAprobar(pieza.id)}
                          disabled={procesando === pieza.id}
                        >
                          ✅ Aprobar
                        </button>
                        <button 
                          className="btn-accion btn-rechazar"
                          onClick={() => handleRechazar(pieza.id)}
                          disabled={procesando === pieza.id}
                        >
                          ❌ Rechazar
                        </button>
                      </>
                    )}
                    <button 
                      className="btn-accion btn-cancelar"
                      onClick={() => handleCancelar(pieza.id)}
                      disabled={procesando === pieza.id}
                    >
                      🗑️ Cancelar
                    </button>
                  </>
                )}

                {pieza.estado === 'aprobado' && (
                  <button 
                    className="btn-accion btn-instalar"
                    onClick={() => handleMarcarInstalada(pieza.id)}
                    disabled={procesando === pieza.id}
                  >
                    🔧 Marcar Instalada
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {modalSolicitar && (
        <SolicitarPiezaModal
          ordenId={ordenId}
          onClose={() => setModalSolicitar(false)}
          onSuccess={() => {
            setModalSolicitar(false);
            cargarPiezas();
            if (onActualizar) onActualizar();
          }}
        />
      )}
    </div>
  );
}
