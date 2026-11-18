import { useState, useEffect } from 'react';
import { getInventario, buscarPorCodigoBarras } from '../../api/inventario';
import { solicitarPieza } from '../../api/ordenPiezas';
import EscanerCodigoBarras from '../inventario/EscanerCodigoBarras';
import './SolicitarPiezaModal.css';

export default function SolicitarPiezaModal({ ordenId, onClose, onSuccess }) {
  const [busqueda, setBusqueda] = useState('');
  const [piezas, setPiezas] = useState([]);
  const [piezaSeleccionada, setPiezaSeleccionada] = useState(null);
  const [cantidad, setCantidad] = useState(1);
  const [notas, setNotas] = useState('');
  const [loading, setLoading] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mostrarEscaner, setMostrarEscaner] = useState(false);

  useEffect(() => {
    cargarInventario();
  }, []);

  const cargarInventario = async () => {
    try {
      setLoading(true);
      const data = await getInventario({ activo: true });
      setPiezas(data.inventario || []);
    } catch (error) {
      console.error('Error al cargar inventario:', error);
      alert('Error al cargar el inventario');
    } finally {
      setLoading(false);
    }
  };

  const handleBusqueda = (e) => {
    setBusqueda(e.target.value);
  };

  const piezasFiltradas = piezas.filter(p => 
    p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    p.numero_parte.toLowerCase().includes(busqueda.toLowerCase()) ||
    (p.codigo_barras && p.codigo_barras.includes(busqueda))
  );

  const handleSeleccionarPieza = (pieza) => {
    setPiezaSeleccionada(pieza);
    setCantidad(1);
  };

  const handleCodigoEscaneado = async (codigo) => {
    try {
      const pieza = await buscarPorCodigoBarras(codigo);
      setPiezaSeleccionada(pieza);
      setCantidad(1);
      setMostrarEscaner(false);
      alert(`Pieza encontrada: ${pieza.nombre}`);
    } catch (error) {
      console.error('Error al buscar por código:', error);
      alert('No se encontró ninguna pieza con ese código de barras');
      setMostrarEscaner(false);
    }
  };

  const handleSolicitar = async (e) => {
    e.preventDefault();

    if (!piezaSeleccionada) {
      alert('Selecciona una pieza del inventario');
      return;
    }

    if (cantidad <= 0) {
      alert('La cantidad debe ser mayor a 0');
      return;
    }

    try {
      setEnviando(true);
      await solicitarPieza(ordenId, {
        inventario_id: piezaSeleccionada.id,
        cantidad: parseInt(cantidad),
        notas: notas.trim()
      });

      alert('Pieza solicitada exitosamente');
      onSuccess();
    } catch (error) {
      console.error('Error al solicitar pieza:', error);
      alert(error.response?.data?.error || 'Error al solicitar la pieza');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content solicitar-pieza-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>➕ Solicitar Pieza</h2>
          <button className="btn-cerrar" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSolicitar} className="modal-body">
          {!piezaSeleccionada ? (
            <>
              <div className="busqueda-container">
                <input
                  type="text"
                  placeholder="🔍 Buscar por nombre, número de parte o código de barras..."
                  value={busqueda}
                  onChange={handleBusqueda}
                  className="input-busqueda"
                  autoFocus
                />
                <button
                  type="button"
                  className="btn-escanear"
                  onClick={() => setMostrarEscaner(true)}
                >
                  📷 Escanear
                </button>
              </div>

              <div className="lista-piezas-seleccion">
                {loading ? (
                  <p className="text-center">Cargando inventario...</p>
                ) : piezasFiltradas.length === 0 ? (
                  <p className="text-center">
                    {busqueda ? 'No se encontraron piezas' : 'No hay piezas en inventario'}
                  </p>
                ) : (
                  piezasFiltradas.map(pieza => (
                    <div
                      key={pieza.id}
                      className="pieza-item"
                      onClick={() => handleSeleccionarPieza(pieza)}
                    >
                      <div className="pieza-item-info">
                        <h4>{pieza.nombre}</h4>
                        <p className="pieza-item-codigo">{pieza.numero_parte}</p>
                        <p className="pieza-item-categoria">{pieza.categoria}</p>
                      </div>
                      <div className="pieza-item-stock">
                        <span className="stock-label">Stock:</span>
                        <span className={`stock-valor ${pieza.cantidad_disponible <= pieza.cantidad_minima ? 'stock-bajo' : ''}`}>
                          {pieza.cantidad_disponible}
                        </span>
                        <span className="precio-unitario">${parseFloat(pieza.precio_unitario).toFixed(2)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <>
              <div className="pieza-seleccionada">
                <div className="pieza-sel-header">
                  <h3>Pieza Seleccionada</h3>
                  <button
                    type="button"
                    className="btn-cambiar"
                    onClick={() => setPiezaSeleccionada(null)}
                  >
                    🔄 Cambiar
                  </button>
                </div>

                <div className="pieza-sel-info">
                  <p><strong>Nombre:</strong> {piezaSeleccionada.nombre}</p>
                  <p><strong>N° Parte:</strong> {piezaSeleccionada.numero_parte}</p>
                  <p><strong>Categoría:</strong> {piezaSeleccionada.categoria}</p>
                  <p><strong>Precio Unitario:</strong> ${parseFloat(piezaSeleccionada.precio_unitario).toFixed(2)}</p>
                  <p className={piezaSeleccionada.cantidad_disponible <= piezaSeleccionada.cantidad_minima ? 'stock-bajo' : ''}>
                    <strong>Stock Disponible:</strong> {piezaSeleccionada.cantidad_disponible}
                    {piezaSeleccionada.cantidad_disponible <= piezaSeleccionada.cantidad_minima && ' ⚠️'}
                  </p>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="cantidad">Cantidad Solicitada *</label>
                <input
                  type="number"
                  id="cantidad"
                  min="1"
                  max={piezaSeleccionada.cantidad_disponible * 2}
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  required
                />
                {cantidad > piezaSeleccionada.cantidad_disponible && (
                  <small className="advertencia">
                    ⚠️ La cantidad solicitada excede el stock disponible
                  </small>
                )}
                <small className="subtotal-info">
                  Subtotal: ${(cantidad * parseFloat(piezaSeleccionada.precio_unitario)).toFixed(2)}
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="notas">Notas (opcional)</label>
                <textarea
                  id="notas"
                  rows="3"
                  placeholder="Ej: Urgente, cliente esperando..."
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                />
              </div>
            </>
          )}
        </form>

        <div className="modal-footer">
          <button
            type="button"
            className="btn-secundario"
            onClick={onClose}
            disabled={enviando}
          >
            Cancelar
          </button>
          {piezaSeleccionada && (
            <button
              type="submit"
              className="btn-primario"
              onClick={handleSolicitar}
              disabled={enviando || cantidad <= 0}
            >
              {enviando ? 'Solicitando...' : '✓ Solicitar Pieza'}
            </button>
          )}
        </div>
      </div>

      {mostrarEscaner && (
        <EscanerCodigoBarras
          onDetected={handleCodigoEscaneado}
          onClose={() => setMostrarEscaner(false)}
        />
      )}
    </div>
  );
}
