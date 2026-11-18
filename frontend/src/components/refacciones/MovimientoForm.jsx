import { useState, useEffect } from 'react';
import { getInventario, ajustarCantidad } from '../../api/inventario';
import './MovimientoForm.css';

const TIPOS_MOVIMIENTO = [
  { value: 'entrada', label: '➕ Entrada', desc: 'Compra o recepción de piezas' },
  { value: 'salida', label: '➖ Salida', desc: 'Consumo en orden de servicio' },
  { value: 'ajuste', label: '🔄 Ajuste', desc: 'Corrección de inventario' },
];

export default function MovimientoForm({ onClose, onSuccess, piezaId = null }) {
  const [piezas, setPiezas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [form, setForm] = useState({
    pieza_id: piezaId || '',
    tipo: 'entrada',
    cantidad: '',
    motivo: '',
    referencia_id: '',
  });

  useEffect(() => {
    const cargarPiezas = async () => {
      try {
        const { data } = await getInventario({});
        setPiezas(data.data || []);
      } catch (err) {
        console.error('Error al cargar piezas:', err);
      }
    };
    cargarPiezas();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.pieza_id || !form.tipo || !form.cantidad) {
      setError('Completa todos los campos obligatorios');
      return;
    }

    if (parseInt(form.cantidad) <= 0) {
      setError('La cantidad debe ser mayor a 0');
      return;
    }

    setLoading(true);
    try {
      await ajustarCantidad(form.pieza_id, {
        tipo: form.tipo,
        cantidad: parseInt(form.cantidad),
        motivo: form.motivo || null,
        referencia_id: form.referencia_id || null,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al registrar movimiento');
    } finally {
      setLoading(false);
    }
  };

  const piezaSeleccionada = piezas.find(p => p.id === parseInt(form.pieza_id));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card movimiento-modal" onClick={(e) => e.stopPropagation()}>
        <h2>📦 Registrar Movimiento de Inventario</h2>

        <form onSubmit={handleSubmit}>
          {/* Pieza */}
          <div className="form-group">
            <label>Pieza / Refacción *</label>
            <select
              name="pieza_id"
              value={form.pieza_id}
              onChange={handleChange}
              required
              disabled={piezaId}
            >
              <option value="">Selecciona una pieza</option>
              {piezas.map(p => (
                <option key={p.id} value={p.id}>
                  {p.numero_parte} - {p.nombre_pieza} (Stock: {p.cantidad_disponible})
                </option>
              ))}
            </select>
            {piezaSeleccionada && (
              <div style={{ 
                marginTop: '8px', 
                padding: '8px', 
                background: '#f0f9ff', 
                borderRadius: '6px',
                fontSize: '0.85rem',
                color: '#1e40af'
              }}>
                📊 Stock actual: <strong>{piezaSeleccionada.cantidad_disponible}</strong> unidades
                {piezaSeleccionada.cantidad_disponible <= piezaSeleccionada.cantidad_minima && (
                  <span style={{ marginLeft: '10px', color: '#dc2626' }}>⚠️ Stock bajo</span>
                )}
              </div>
            )}
          </div>

          {/* Tipo de movimiento */}
          <div className="form-group">
            <label>Tipo de Movimiento *</label>
            <div className="tipo-grid">
              {TIPOS_MOVIMIENTO.map(tipo => (
                <label key={tipo.value} className={`tipo-card ${form.tipo === tipo.value ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="tipo"
                    value={tipo.value}
                    checked={form.tipo === tipo.value}
                    onChange={handleChange}
                  />
                  <div className="tipo-info">
                    <div className="tipo-label">{tipo.label}</div>
                    <div className="tipo-desc">{tipo.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Cantidad */}
          <div className="form-group">
            <label>
              Cantidad *
              {form.tipo === 'entrada' && <span className="helper"> (unidades a agregar)</span>}
              {form.tipo === 'salida' && <span className="helper"> (unidades a descontar)</span>}
              {form.tipo === 'ajuste' && <span className="helper"> (corrección positiva o negativa)</span>}
            </label>
            <input
              type="number"
              name="cantidad"
              value={form.cantidad}
              onChange={handleChange}
              min="1"
              required
              placeholder={form.tipo === 'ajuste' ? 'Ej: 5 o -3' : 'Ej: 10'}
            />
            {piezaSeleccionada && form.cantidad && (
              <div style={{ marginTop: '6px', fontSize: '0.8rem', color: '#059669' }}>
                ✓ Nuevo stock: <strong>
                  {form.tipo === 'entrada' 
                    ? piezaSeleccionada.cantidad_disponible + parseInt(form.cantidad)
                    : form.tipo === 'salida'
                    ? Math.max(0, piezaSeleccionada.cantidad_disponible - parseInt(form.cantidad))
                    : piezaSeleccionada.cantidad_disponible + parseInt(form.cantidad)
                  }
                </strong> unidades
              </div>
            )}
          </div>

          {/* Referencia (orden de servicio) */}
          {form.tipo === 'salida' && (
            <div className="form-group">
              <label>N° de Orden de Servicio (opcional)</label>
              <input
                type="text"
                name="referencia_id"
                value={form.referencia_id}
                onChange={handleChange}
                placeholder="Ej: ORD-2024-0123"
              />
            </div>
          )}

          {/* Motivo */}
          <div className="form-group">
            <label>Motivo / Comentario</label>
            <textarea
              name="motivo"
              value={form.motivo}
              onChange={handleChange}
              placeholder="Describe el motivo del movimiento..."
              rows="3"
            />
          </div>

          {error && <div className="error-msg">{error}</div>}

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-cancelar">
              Cancelar
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Registrando...' : 'Registrar Movimiento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
