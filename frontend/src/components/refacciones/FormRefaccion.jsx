import { useState, useEffect } from 'react';
import './FormRefaccion.css';

const CAMPOS_REQUERIDOS = ['sku', 'nombre', 'stock_actual', 'stock_minimo', 'unidad_medida'];

const INICIAL = {
  sku: '', nombre: '', descripcion: '', marca: '', categoria: '',
  stock_actual: 0, stock_minimo: 0, unidad_medida: 'pieza',
  ubicacion_fisica: '', codigo_barras: '', numero_parte_fabricante: '',
  modelo_compatible: '', anio_compatibilidad: '', precio: '', observaciones: '',
};

export default function FormRefaccion({ refaccionEditar, onGuardar, onCancelar }) {
  const [form, setForm] = useState(INICIAL);
  const [errores, setErrores] = useState({});

  useEffect(() => {
    if (refaccionEditar) {
      setForm({ ...INICIAL, ...refaccionEditar });
    } else {
      setForm(INICIAL);
    }
    setErrores({});
  }, [refaccionEditar]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errores[name]) setErrores((prev) => ({ ...prev, [name]: '' }));
  };

  const validar = () => {
    const nuevos = {};
    CAMPOS_REQUERIDOS.forEach((campo) => {
      if (!form[campo] && form[campo] !== 0) {
        nuevos[campo] = 'Campo requerido';
      }
    });
    return nuevos;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validar();
    if (Object.keys(errs).length > 0) {
      setErrores(errs);
      return;
    }
    onGuardar(form);
  };

  return (
    <div className="form-overlay">
      <div className="form-card">
        <h2>{refaccionEditar ? '✏️ Editar Refacción' : '➕ Nueva Refacción'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">

            <div className="campo">
              <label>SKU *</label>
              <input name="sku" value={form.sku} onChange={handleChange} />
              {errores.sku && <span className="error">{errores.sku}</span>}
            </div>

            <div className="campo">
              <label>Nombre *</label>
              <input name="nombre" value={form.nombre} onChange={handleChange} />
              {errores.nombre && <span className="error">{errores.nombre}</span>}
            </div>

            <div className="campo">
              <label>Marca</label>
              <input name="marca" value={form.marca} onChange={handleChange} />
            </div>

            <div className="campo">
              <label>Categoría</label>
              <input name="categoria" value={form.categoria} onChange={handleChange} />
            </div>

            <div className="campo">
              <label>Stock actual *</label>
              <input type="number" name="stock_actual" value={form.stock_actual} onChange={handleChange} min="0" />
              {errores.stock_actual && <span className="error">{errores.stock_actual}</span>}
            </div>

            <div className="campo">
              <label>Stock mínimo *</label>
              <input type="number" name="stock_minimo" value={form.stock_minimo} onChange={handleChange} min="0" />
              {errores.stock_minimo && <span className="error">{errores.stock_minimo}</span>}
            </div>

            <div className="campo">
              <label>Unidad de medida *</label>
              <select name="unidad_medida" value={form.unidad_medida} onChange={handleChange}>
                <option value="pieza">Pieza</option>
                <option value="litro">Litro</option>
                <option value="par">Par</option>
                <option value="juego">Juego</option>
                <option value="metro">Metro</option>
              </select>
            </div>

            <div className="campo">
              <label>Precio</label>
              <input type="number" name="precio" value={form.precio} onChange={handleChange} min="0" step="0.01" />
            </div>

            <div className="campo">
              <label>Ubicación física</label>
              <input name="ubicacion_fisica" value={form.ubicacion_fisica} onChange={handleChange} />
            </div>

            <div className="campo">
              <label>Código de barras</label>
              <input name="codigo_barras" value={form.codigo_barras} onChange={handleChange} />
            </div>

            <div className="campo">
              <label>Número de parte fabricante</label>
              <input name="numero_parte_fabricante" value={form.numero_parte_fabricante} onChange={handleChange} />
            </div>

            <div className="campo">
              <label>Modelo compatible</label>
              <input name="modelo_compatible" value={form.modelo_compatible} onChange={handleChange} />
            </div>

            <div className="campo">
              <label>Año compatibilidad</label>
              <input name="anio_compatibilidad" value={form.anio_compatibilidad} onChange={handleChange} />
            </div>

            <div className="campo campo-full">
              <label>Descripción</label>
              <textarea name="descripcion" value={form.descripcion} onChange={handleChange} rows={2} />
            </div>

            <div className="campo campo-full">
              <label>Observaciones</label>
              <textarea name="observaciones" value={form.observaciones} onChange={handleChange} rows={2} />
            </div>
          </div>

          <div className="form-acciones">
            <button type="button" className="btn-cancelar" onClick={onCancelar}>Cancelar</button>
            <button type="submit" className="btn-guardar">
              {refaccionEditar ? 'Guardar cambios' : 'Crear refacción'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
