import { useState, useEffect } from 'react';
import './ResultadoEscaneo.css';

export default function ResultadoEscaneo({ codigo, onCargar, onCrearNueva, onCancelar }) {
  const [resultado, setResultado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    buscarRefaccion();
  }, [codigo]);

  const buscarRefaccion = async () => {
    setCargando(true);
    setError('');
    try {
      const response = await fetch(`/api/refacciones/barcode/search?codigo=${encodeURIComponent(codigo)}`);
      const data = await response.json();
      setResultado(data);
    } catch (err) {
      setError('Error al buscar refacción: ' + err.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="resultado-overlay">
      <div className="resultado-card">
        {cargando ? (
          <div className="resultado-loading">
            <div className="spinner"></div>
            <p>Buscando refacción...</p>
          </div>
        ) : error ? (
          <div className="resultado-error">
            <h3>❌ Error</h3>
            <p>{error}</p>
            <button className="btn-reintentar" onClick={buscarRefaccion}>Reintentar</button>
          </div>
        ) : resultado?.encontrada ? (
          <div className="resultado-encontrado">
            <div className="resultado-header">
              <h3>✅ ¡Refacción Encontrada!</h3>
              <button className="btn-cerrar" onClick={onCancelar}>✕</button>
            </div>

            <div className="resultado-info">
              <div className="info-group">
                <span className="label">Nombre:</span>
                <span className="value">{resultado.data.nombre}</span>
              </div>
              <div className="info-group">
                <span className="label">SKU:</span>
                <span className="value">{resultado.data.sku}</span>
              </div>
              <div className="info-group">
                <span className="label">Marca:</span>
                <span className="value">{resultado.data.marca || 'N/A'}</span>
              </div>
              <div className="info-group">
                <span className="label">Categoría:</span>
                <span className="value">{resultado.data.categoria || 'N/A'}</span>
              </div>
              <div className="info-group">
                <span className="label">Stock Actual:</span>
                <span className={`value stock ${resultado.data.stock_actual === 0 ? 'agotado' : resultado.data.stock_actual <= resultado.data.stock_minimo ? 'bajo' : 'ok'}`}>
                  {resultado.data.stock_actual} {resultado.data.unidad_medida}
                </span>
              </div>
              <div className="info-group">
                <span className="label">Ubicación:</span>
                <span className="value">{resultado.data.ubicacion_fisica || 'Sin registrar'}</span>
              </div>
              <div className="info-group">
                <span className="label">Número de Parte:</span>
                <span className="value">{resultado.data.numero_parte_fabricante || 'N/A'}</span>
              </div>
              {resultado.data.precio && (
                <div className="info-group">
                  <span className="label">Precio:</span>
                  <span className="value">${parseFloat(resultado.data.precio).toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="resultado-acciones">
              <button className="btn-editar" onClick={() => onCargar(resultado.data)}>
                ✏️ Editar Refacción
              </button>
              <button className="btn-cerrar-modal" onClick={onCancelar}>
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          <div className="resultado-no-encontrado">
            <div className="resultado-header">
              <h3>⚠️ Refacción No Encontrada</h3>
              <button className="btn-cerrar" onClick={onCancelar}>✕</button>
            </div>

            <div className="resultado-body">
              <p>No se encontró ninguna refacción con el código de barras:</p>
              <div className="codigo-barras-detectado">{codigo}</div>
              <p className="descripcion">Puedes crear una nueva refacción o escanear otro código.</p>
            </div>

            <div className="resultado-acciones">
              <button className="btn-crear-nueva" onClick={() => onCrearNueva(codigo)}>
                ➕ Crear Nueva Refacción
              </button>
              <button className="btn-escanear-otro" onClick={onCancelar}>
                📷 Escanear Otro Código
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
