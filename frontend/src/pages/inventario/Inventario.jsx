import { useState, useEffect, useCallback } from 'react';
import { getInventario, getCategorias, createPieza, updatePieza, deletePieza } from '../../api/inventario';
import KpiCard from '../../components/layout/KpiCard';
import MovimientoForm from '../../components/refacciones/MovimientoForm';
import HistorialMovimientos from '../../components/inventario/HistorialMovimientos';
import EscanerCodigoBarras from '../../components/inventario/EscanerCodigoBarras';
import '../Dashboard.css';
import './Inventario.css';

export default function Inventario() {
  const [piezas, setPiezas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('');
  const [stockFiltro, setStockFiltro] = useState('');
  const [error, setError] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modalMovimientoAbierto, setModalMovimientoAbierto] = useState(false);
  const [modalHistorialAbierto, setModalHistorialAbierto] = useState(false);
  const [piezaSeleccionada, setPiezaSeleccionada] = useState(null);
  const [editando, setEditando] = useState(null);
  const [escanerAbierto, setEscanerAbierto] = useState(false);
  const [codigoEscaneado, setCodigoEscaneado] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const params = {};
      if (busqueda) params.busqueda = busqueda;
      if (categoria) params.categoria = categoria;
      if (stockFiltro === 'bajo') params.stock_bajo = true;
      
      const { data } = await getInventario(params);
      let resultado = data || [];
      
      // Filtrar agotado/ok en frontend si es necesario
      if (stockFiltro === 'agotado') {
        resultado = resultado.filter(p => p.cantidad_disponible === 0);
      } else if (stockFiltro === 'ok') {
        resultado = resultado.filter(p => p.cantidad_disponible > p.cantidad_minima);
      }
      
      setPiezas(resultado);
      setError('');
    } catch (err) {
      setError('No se pudo conectar con el servidor.');
      console.error('Error al cargar inventario:', err);
    }
  }, [busqueda, categoria, stockFiltro]);

  useEffect(() => { cargar(); }, [cargar]);

  useEffect(() => {
    getCategorias()
      .then(({ data }) => setCategorias(data || []))
      .catch((err) => {
        console.error('Error al cargar categorías:', err);
      });
  }, []);

  const total = piezas.length;
  const agotadas = piezas.filter(p => p.cantidad_disponible === 0).length;
  const bajas = piezas.filter(p => p.cantidad_disponible > 0 && p.cantidad_disponible <= p.cantidad_minima).length;
  const ok = piezas.filter(p => p.cantidad_disponible > p.cantidad_minima).length;

  const abrirNueva = () => { setEditando(null); setCodigoEscaneado(null); setModalAbierto(true); };
  const abrirMovimiento = () => { setModalMovimientoAbierto(true); };
  const abrirEditar = (p) => { setEditando(p); setCodigoEscaneado(null); setModalAbierto(true); };
  const abrirHistorial = (p) => { setPiezaSeleccionada(p); setModalHistorialAbierto(true); };
  const abrirEscaner = () => { setEscanerAbierto(true); };
  const cerrarModal = () => { 
    setModalAbierto(false); 
    setModalMovimientoAbierto(false); 
    setModalHistorialAbierto(false);
    setEscanerAbierto(false);
    setEditando(null); 
    setPiezaSeleccionada(null);
    setCodigoEscaneado(null);
  };

  const handleCodigoDetectado = async (codigo) => {
    console.log('🔍 Código escaneado:', codigo);
    setEscanerAbierto(false);
    
    // Buscar directamente en la API en lugar de en el estado
    try {
      const { getInventario } = await import('../../api/inventario');
      const response = await getInventario({ busqueda: codigo });
      const todasLasPiezas = response.data || [];
      
      console.log('📦 Piezas encontradas en la BD:', todasLasPiezas.length);
      
      // Buscar pieza por código de barras exacto
      const piezaEncontrada = todasLasPiezas.find(p => p.codigo_barras === codigo);
      
      if (piezaEncontrada) {
        // Si existe, abrir modal de edición directamente
        console.log('✅ Pieza encontrada:', piezaEncontrada.nombre_pieza);
        console.log('🔧 Abriendo modal de edición con datos:', piezaEncontrada);
        setEditando(piezaEncontrada);
        setCodigoEscaneado(null);
        setModalAbierto(true);
        console.log('📝 Modal abierto (edición)');
      } else {
        // Si no existe, abrir formulario nuevo
        console.log('ℹ️ Código no encontrado, abriendo formulario nuevo');
        setCodigoEscaneado(codigo);
        console.log('🔢 Código guardado:', codigo);
        setEditando(null);
        console.log('🔧 Editando establecido a null');
        setModalAbierto(true);
        console.log('📝 Modal abierto (nuevo): true');
      }
      
      // Recargar la lista de piezas para actualizar la tabla
      await cargar();
    } catch (error) {
      console.error('❌ Error al buscar código:', error);
      // Si hay error, abrir formulario nuevo
      setCodigoEscaneado(codigo);
      setEditando(null);
      setModalAbierto(true);
    }
  };



  const handleGuardar = async (datos) => {
    try {
      if (editando) await updatePieza(editando.id, datos);
      else await createPieza(datos);
      cerrarModal();
      await cargar();
      console.log('✅ Tabla actualizada después de guardar');
    } catch (err) { 
      alert('Error al guardar: ' + (err.response?.data?.error || err.message)); 
    }
  };

  const handleEliminar = async (id) => {
    if (!confirm('¿Eliminar esta pieza?')) return;
    try { 
      await deletePieza(id); 
      cargar(); 
    } catch (err) { 
      alert('Error al eliminar: ' + (err.response?.data?.error || err.message)); 
    }
  };

  const getBadge = (p) => {
    if (p.cantidad_disponible === 0) return <span className="badge badge-agotado">⛔ Agotado</span>;
    if (p.cantidad_disponible <= p.cantidad_minima) return <span className="badge badge-bajo">⚠️ Stock bajo</span>;
    return <span className="badge badge-ok">✅ OK</span>;
  };

  const formatUbicacion = (p) => {
    const partes = [];
    if (p.ubicacion_pasillo) partes.push(`P${p.ubicacion_pasillo}`);
    if (p.ubicacion_estante) partes.push(`E${p.ubicacion_estante}`);
    if (p.ubicacion_nivel) partes.push(`N${p.ubicacion_nivel}`);
    return partes.length > 0 ? partes.join('-') : '—';
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventario 🔧</h1>
          <p className="page-sub">Catálogo de refacciones · Almacén Diamante Motors</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button 
            className="btn-primary" 
            style={{ background: '#10b981' }}
            onClick={abrirEscaner}
          >
            📷 Escanear Código
          </button>
          <button 
            className="btn-primary" 
            style={{ background: '#3182ce' }}
            onClick={abrirMovimiento}
          >
            📦 Movimiento de Stock
          </button>
          <button className="btn-primary" onClick={abrirNueva}>
            + Nueva Refacción
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <KpiCard titulo="Total Refacciones" valor={total} subtitulo="En catálogo" color="azul" icono="📦" />
        <KpiCard titulo="Disponibles" valor={ok} subtitulo="Stock suficiente" color="verde" icono="✅" />
        <KpiCard titulo="Stock Bajo" valor={bajas} subtitulo="Reponer pronto" color="ambar" icono="⚠️" />
        <KpiCard titulo="Agotadas" valor={agotadas} subtitulo="Sin existencia" color="rojo" icono="⛔" />
      </div>

      <div className="card">
        <h2 className="card-title">📦 Catálogo de Refacciones</h2>

        {error && <div className="alerta-error">{error}</div>}

        <div className="filtros-bar">
          <input
            className="filtro-input"
            placeholder="🔍 Buscar por nombre o número de parte..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
          />
          <select className="filtro-select" value={categoria} onChange={e => setCategoria(e.target.value)}>
            <option value="">Todas las categorías</option>
            {categorias.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="filtro-select" value={stockFiltro} onChange={e => setStockFiltro(e.target.value)}>
            <option value="">Todo el stock</option>
            <option value="agotado">Agotado</option>
            <option value="bajo">Stock bajo</option>
            <option value="ok">Disponible</option>
          </select>
        </div>

        <div className="tabla-wrapper">
          <table className="tabla">
            <thead>
              <tr>
                <th>N° Parte</th>
                <th>Código Barras</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Ubicación</th>
                <th>Stock</th>
                <th>Mínimo</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {piezas.length === 0 ? (
                <tr><td colSpan={9} className="empty-state">No se encontraron piezas.</td></tr>
              ) : (
                piezas.map(p => (
                  <tr key={p.id}>
                    <td><code className="sku">{p.numero_parte}</code></td>
                    <td><code style={{ fontSize: '0.75rem', color: '#666' }}>{p.codigo_barras || '—'}</code></td>
                    <td>
                      {p.nombre_pieza}
                      {p.mip && <span style={{ marginLeft: '6px', background: '#fef3c7', color: '#92400e', padding: '2px 6px', borderRadius: '3px', fontSize: '0.7rem', fontWeight: 'bold' }}>MIP</span>}
                    </td>
                    <td>{p.categoria || '—'}</td>
                    <td>{formatUbicacion(p)}</td>
                    <td><strong>{p.cantidad_disponible}</strong></td>
                    <td>{p.cantidad_minima}</td>
                    <td>{getBadge(p)}</td>
                    <td>
                      <div className="acciones">
                        <button className="btn-tabla btn-historial" onClick={() => abrirHistorial(p)} title="Ver historial">📊</button>
                        <button className="btn-tabla btn-editar" onClick={() => abrirEditar(p)}>Editar</button>
                        <button className="btn-tabla btn-eliminar" onClick={() => handleEliminar(p.id)}>Eliminar</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalAbierto && (
        <FormPiezaModal
          inicial={editando}
          codigoEscaneado={codigoEscaneado}
          onGuardar={handleGuardar}
          onCerrar={cerrarModal}
        />
      )}

      {modalMovimientoAbierto && (
        <MovimientoForm
          onClose={cerrarModal}
          onSuccess={cargar}
        />
      )}

      {modalHistorialAbierto && piezaSeleccionada && (
        <HistorialMovimientos
          piezaId={piezaSeleccionada.id}
          nombrePieza={piezaSeleccionada.nombre_pieza}
          onCerrar={cerrarModal}
        />
      )}

      <EscanerCodigoBarras
        abierto={escanerAbierto}
        onDetectado={handleCodigoDetectado}
        onCerrar={cerrarModal}
      />
    </div>
  );
}

/* ── Modal inline ─────────────────────────────── */
function FormPiezaModal({ inicial, onGuardar, onCerrar, codigoEscaneado }) {
  const [form, setForm] = useState({
    numero_parte: '',
    codigo_barras: '',
    nombre_pieza: '',
    descripcion: '',
    categoria: '',
    ubicacion_pasillo: '',
    ubicacion_estante: '',
    ubicacion_nivel: '',
    mip: false,
    cantidad_disponible: 0,
    cantidad_minima: 5,
    costo_unitario: '',
    precio_unitario: '',
    margen_ganancia: null,
    ...(inicial ?? {}),
    // codigoEscaneado tiene prioridad sobre inicial.codigo_barras
    ...(codigoEscaneado ? { codigo_barras: codigoEscaneado } : {}),
  });

  // Actualizar código de barras cuando se escanea uno nuevo
  useEffect(() => {
    console.log('🔄 useEffect codigoEscaneado:', codigoEscaneado, 'inicial:', inicial);
    if (codigoEscaneado && !inicial) {
      console.log('✏️ Actualizando código de barras en formulario:', codigoEscaneado);
      setForm(prev => {
        const nuevoForm = { ...prev, codigo_barras: codigoEscaneado };
        console.log('📋 Formulario actualizado:', nuevoForm);
        return nuevoForm;
      });
    }
  }, [codigoEscaneado, inicial]);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.numero_parte || !form.nombre_pieza) {
      return alert('Número de parte y nombre son obligatorios.');
    }
    
    console.log('📝 Form completo antes de procesar:', form);
    
    // Limpiar valores vacíos y convertir a null/number
    const datos = {
      numero_parte: form.numero_parte,
      codigo_barras: form.codigo_barras || null,
      nombre_pieza: form.nombre_pieza,
      descripcion: form.descripcion || null,
      categoria: form.categoria || null,
      ubicacion_pasillo: form.ubicacion_pasillo || null,
      ubicacion_estante: form.ubicacion_estante || null,
      ubicacion_nivel: form.ubicacion_nivel || null,
      mip: form.mip ? 'Sí' : null, // VARCHAR(50) en backend
      cantidad_disponible: parseInt(form.cantidad_disponible) || 0,
      cantidad_minima: parseInt(form.cantidad_minima) || 5,
      costo_unitario: form.costo_unitario ? parseFloat(form.costo_unitario) : null,
      precio_unitario: form.precio_unitario ? parseFloat(form.precio_unitario) : null,
      margen_ganancia: null,
    };
    
    console.log('📤 Datos a enviar al backend:', datos);
    console.log('🔢 cantidad_disponible procesada:', datos.cantidad_disponible, 'tipo:', typeof datos.cantidad_disponible);
    
    onGuardar(datos);
  };

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <h2>{inicial ? 'Editar Pieza' : 'Nueva Pieza'}</h2>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-grid">
            <label>
              N° Parte *
              <input 
                value={form.numero_parte} 
                onChange={e => set('numero_parte', e.target.value)} 
                placeholder="FL-001"
              />
            </label>
            <label>
              Código de Barras
              <input 
                value={form.codigo_barras} 
                onChange={e => set('codigo_barras', e.target.value)}
                placeholder="7501234567890"
              />
            </label>
            <label className="full">
              Nombre de la Pieza *
              <input 
                value={form.nombre_pieza} 
                onChange={e => set('nombre_pieza', e.target.value)}
                placeholder="Filtro de Aceite"
              />
            </label>
            <label className="full">
              Descripción
              <textarea 
                rows={2} 
                value={form.descripcion || ''} 
                onChange={e => set('descripcion', e.target.value)}
                placeholder="Detalles adicionales..."
              />
            </label>
            <label>
              Categoría
              <select value={form.categoria} onChange={e => set('categoria', e.target.value)}>
                <option value="">Seleccionar...</option>
                <option value="filtros">Filtros</option>
                <option value="frenos">Frenos</option>
                <option value="motor">Motor</option>
                <option value="transmision">Transmisión</option>
                <option value="suspension">Suspensión</option>
                <option value="electrico">Eléctrico</option>
                <option value="carroceria">Carrocería</option>
                <option value="lubricantes">Lubricantes</option>
                <option value="otros">Otros</option>
              </select>
            </label>
            <label>
              <input 
                type="checkbox" 
                checked={form.mip} 
                onChange={e => set('mip', e.target.checked)}
                style={{ width: 'auto', marginRight: '8px' }}
              />
              MIP (Mantenimiento Industrial Preventivo)
            </label>
            <label>
              Pasillo
              <input 
                value={form.ubicacion_pasillo} 
                onChange={e => set('ubicacion_pasillo', e.target.value)}
                placeholder="A"
              />
            </label>
            <label>
              Estante
              <input 
                value={form.ubicacion_estante} 
                onChange={e => set('ubicacion_estante', e.target.value)}
                placeholder="2"
              />
            </label>
            <label>
              Nivel
              <input 
                value={form.ubicacion_nivel} 
                onChange={e => set('ubicacion_nivel', e.target.value)}
                placeholder="1"
              />
            </label>
            <label>
              Cantidad Disponible
              <input 
                type="number" 
                min="0" 
                value={form.cantidad_disponible} 
                onChange={e => set('cantidad_disponible', +e.target.value)}
              />
            </label>
            <label>
              Cantidad Mínima
              <input 
                type="number" 
                min="0" 
                value={form.cantidad_minima} 
                onChange={e => set('cantidad_minima', +e.target.value)}
              />
            </label>
            <label>
              Costo Unitario
              <input 
                type="number" 
                min="0" 
                step="0.01" 
                value={form.costo_unitario} 
                onChange={e => set('costo_unitario', e.target.value)}
                placeholder="0.00"
              />
            </label>
            <label>
              Precio Unitario
              <input 
                type="number" 
                min="0" 
                step="0.01" 
                value={form.precio_unitario} 
                onChange={e => set('precio_unitario', e.target.value)}
                placeholder="0.00"
              />
            </label>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onCerrar}>Cancelar</button>
            <button type="submit" className="btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
