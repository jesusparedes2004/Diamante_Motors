import { useState, useEffect, useCallback } from 'react';
import {
  getRefacciones, getCategorias,
  createRefaccion, updateRefaccion, deleteRefaccion,
} from '../api/refacciones';
import TablaRefacciones from '../components/refacciones/TablaRefacciones';
import FormRefaccion from '../components/refacciones/FormRefaccion';
import EscanerCodigoBarras from '../components/inventario/EscanerCodigoBarras';
import ResultadoEscaneo from '../components/refacciones/ResultadoEscaneo';
import './Inventario.css';

export default function Inventario() {
  const [refacciones, setRefacciones]       = useState([]);
  const [categorias, setCategorias]         = useState([]);
  const [cargando, setCargando]             = useState(true);
  const [error, setError]                   = useState('');
  const [mostrarForm, setMostrarForm]       = useState(false);
  const [refaccionEditar, setRefaccionEditar] = useState(null);
  const [mostrarEscaner, setMostrarEscaner] = useState(false);
  const [codigoEscaneado, setCodigoEscaneado] = useState(null);
  const [mostrarResultado, setMostrarResultado] = useState(false);

  // Filtros
  const [busqueda, setBusqueda]   = useState('');
  const [categoria, setCategoria] = useState('');
  const [stock, setStock]         = useState('');

  // Contadores de alertas
  const agotadas = refacciones.filter(r => r.stock_actual === 0).length;
  const bajas    = refacciones.filter(r => r.stock_actual > 0 && r.stock_actual <= r.stock_minimo).length;

  const cargarRefacciones = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const params = {};
      if (busqueda)  params.busqueda  = busqueda;
      if (categoria) params.categoria = categoria;
      if (stock)     params.stock     = stock;
      const { data } = await getRefacciones(params);
      setRefacciones(data.data);
    } catch {
      setError('No se pudo conectar con el servidor. Verifica que el backend esté corriendo.');
    } finally {
      setCargando(false);
    }
  }, [busqueda, categoria, stock]);

  useEffect(() => { cargarRefacciones(); }, [cargarRefacciones]);

  useEffect(() => {
    getCategorias().then(({ data }) => setCategorias(data.data)).catch(() => {});
  }, []);

  const handleGuardar = async (form) => {
    try {
      if (refaccionEditar) {
        await updateRefaccion(refaccionEditar.id, form);
      } else {
        await createRefaccion(form);
      }
      setMostrarForm(false);
      setRefaccionEditar(null);
      cargarRefacciones();
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      alert(msg);
    }
  };

  const handleEliminar = async (id) => {
    if (!confirm('¿Seguro que deseas eliminar esta refacción?')) return;
    try {
      await deleteRefaccion(id);
      cargarRefacciones();
    } catch {
      alert('Error al eliminar la refacción');
    }
  };

  const handleEditar = (r) => {
    setRefaccionEditar(r);
    setMostrarForm(true);
  };

  const handleCodigoDetectado = (codigo) => {
    setCodigoEscaneado(codigo);
    setMostrarEscaner(false);
    setMostrarResultado(true);
  };

  const handleCargarRefaccion = (refaccion) => {
    setRefaccionEditar(refaccion);
    setMostrarResultado(false);
    setMostrarForm(true);
  };

  const handleCrearNueva = (codigo) => {
    setRefaccionEditar(null);
    setMostrarResultado(false);
    setMostrarForm(true);
    setRefaccionEditar({
      codigo_barras: codigo,
      numero_parte_fabricante: codigo,
    });
  };

  const handleCancelarResultado = () => {
    setMostrarResultado(false);
    setCodigoEscaneado(null);
    setMostrarEscaner(true);
  };

  return (
    <div className="inventario-page">
      <div className="inventario-header">
        <div>
          <h1>🔧 Catálogo de Refacciones</h1>
          <p className="subtitulo">Almacén · Diamante Motors</p>
        </div>
        <div className="header-acciones">
          <button className="btn-escanear" onClick={() => setMostrarEscaner(true)}>
            📷 Escanear Código
          </button>
          <button className="btn-nueva" onClick={() => { setRefaccionEditar(null); setMostrarForm(true); }}>
            + Nueva Refacción
          </button>
        </div>
      </div>

      {/* Alertas de stock */}
      {(agotadas > 0 || bajas > 0) && (
        <div className="alertas">
          {agotadas > 0 && (
            <div className="alerta alerta-roja">⛔ {agotadas} refacción(es) agotada(s)</div>
          )}
          {bajas > 0 && (
            <div className="alerta alerta-amarilla">⚠️ {bajas} refacción(es) con stock bajo</div>
          )}
        </div>
      )}

      {/* Filtros */}
      <div className="filtros">
        <input
          type="text"
          placeholder="🔍 Buscar por nombre, SKU o marca..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="filtro-busqueda"
        />
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className="filtro-select">
          <option value="">Todas las categorías</option>
          {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={stock} onChange={(e) => setStock(e.target.value)} className="filtro-select">
          <option value="">Todo el stock</option>
          <option value="ok">✅ Disponible</option>
          <option value="bajo">⚠️ Stock bajo</option>
          <option value="agotado">⛔ Agotado</option>
        </select>
        <button className="btn-limpiar" onClick={() => { setBusqueda(''); setCategoria(''); setStock(''); }}>
          Limpiar
        </button>
      </div>

      {/* Contenido */}
      {error && <div className="error-banner">{error}</div>}
      {cargando ? (
        <div className="cargando">Cargando refacciones...</div>
      ) : (
        <TablaRefacciones
          refacciones={refacciones}
          onEditar={handleEditar}
          onEliminar={handleEliminar}
        />
      )}

      {/* Modal formulario */}
      {mostrarForm && (
        <FormRefaccion
          refaccionEditar={refaccionEditar}
          onGuardar={handleGuardar}
          onCancelar={() => { setMostrarForm(false); setRefaccionEditar(null); }}
        />
      )}

      {/* Escáner de código de barras */}
      {mostrarEscaner && (
        <EscanerCodigoBarras
          onDetected={handleCodigoDetectado}
          onClose={() => setMostrarEscaner(false)}
        />
      )}

      {/* Resultado del escaneo */}
      {mostrarResultado && codigoEscaneado && (
        <ResultadoEscaneo
          codigo={codigoEscaneado}
          onCargar={handleCargarRefaccion}
          onCrearNueva={handleCrearNueva}
          onCancelar={handleCancelarResultado}
        />
      )}
    </div>
  );
}

