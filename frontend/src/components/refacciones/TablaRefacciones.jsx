import { getStockEstado, getStockEtiqueta } from './stockUtils';
import './TablaRefacciones.css';

export default function TablaRefacciones({ refacciones, onEditar, onEliminar }) {
  if (refacciones.length === 0) {
    return <p className="sin-resultados">No se encontraron refacciones.</p>;
  }

  return (
    <div className="tabla-wrapper">
      <table className="tabla-refacciones">
        <thead>
          <tr>
            <th>SKU</th>
            <th>Nombre</th>
            <th>Marca</th>
            <th>Categoría</th>
            <th>Stock</th>
            <th>Mín.</th>
            <th>Unidad</th>
            <th>Ubicación</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {refacciones.map((r) => {
            const estado = getStockEstado(r.stock_actual, r.stock_minimo);
            return (
              <tr key={r.id} className={`fila-${estado}`}>
                <td><code>{r.sku}</code></td>
                <td>{r.nombre}</td>
                <td>{r.marca || '—'}</td>
                <td>{r.categoria || '—'}</td>
                <td><strong>{r.stock_actual}</strong></td>
                <td>{r.stock_minimo}</td>
                <td>{r.unidad_medida}</td>
                <td>{r.ubicacion_fisica || '—'}</td>
                <td>
                  <span className={`badge badge-${estado}`}>
                    {getStockEtiqueta(r.stock_actual, r.stock_minimo)}
                  </span>
                </td>
                <td className="acciones">
                  <button className="btn-editar" onClick={() => onEditar(r)}>✏️ Editar</button>
                  <button className="btn-eliminar" onClick={() => onEliminar(r.id)}>🗑️ Eliminar</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
