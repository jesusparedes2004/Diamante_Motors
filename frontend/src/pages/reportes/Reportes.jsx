import { useState, useEffect } from 'react';
import { generarReporteOrdenes, generarReporteTecnicos, generarReporteInventario, descargarPDF } from '../../api/reportes';
import { getTecnicos } from '../../api/ordenes';
import './Reportes.css';

const Reportes = () => {
  const [tipoReporte, setTipoReporte] = useState('ordenes');
  const [generando, setGenerando] = useState(false);
  const [tecnicos, setTecnicos] = useState([]);
  
  // Filtros para órdenes
  const [filtrosOrdenes, setFiltrosOrdenes] = useState({
    fechaInicio: '',
    fechaFin: '',
    estado: '',
    tecnico_id: '',
    tipo_servicio: ''
  });

  // Filtros para técnicos
  const [filtrosTecnicos, setFiltrosTecnicos] = useState({
    fechaInicio: '',
    fechaFin: ''
  });

  // Filtros para inventario
  const [filtrosInventario, setFiltrosInventario] = useState({
    fechaInicio: '',
    fechaFin: '',
    categoria: ''
  });

  useEffect(() => {
    cargarTecnicos();
  }, []);

  const cargarTecnicos = async () => {
    try {
      const data = await getTecnicos();
      setTecnicos(data);
    } catch (error) {
      console.error('Error al cargar técnicos:', error);
    }
  };

  const handleGenerarReporte = async () => {
    setGenerando(true);
    try {
      let blob;
      let nombreArchivo;

      switch (tipoReporte) {
        case 'ordenes':
          blob = await generarReporteOrdenes(filtrosOrdenes);
          nombreArchivo = `reporte-ordenes-${new Date().toISOString().split('T')[0]}.pdf`;
          break;
        case 'tecnicos':
          blob = await generarReporteTecnicos(filtrosTecnicos);
          nombreArchivo = `reporte-tecnicos-${new Date().toISOString().split('T')[0]}.pdf`;
          break;
        case 'inventario':
          blob = await generarReporteInventario(filtrosInventario);
          nombreArchivo = `reporte-inventario-${new Date().toISOString().split('T')[0]}.pdf`;
          break;
        default:
          throw new Error('Tipo de reporte no válido');
      }

      descargarPDF(blob, nombreArchivo);
    } catch (error) {
      console.error('Error al generar reporte:', error);
      alert('Error al generar el reporte. Por favor intenta nuevamente.');
    } finally {
      setGenerando(false);
    }
  };

  const limpiarFiltros = () => {
    setFiltrosOrdenes({
      fechaInicio: '',
      fechaFin: '',
      estado: '',
      tecnico_id: '',
      tipo_servicio: ''
    });
    setFiltrosTecnicos({
      fechaInicio: '',
      fechaFin: ''
    });
    setFiltrosInventario({
      fechaInicio: '',
      fechaFin: '',
      categoria: ''
    });
  };

  return (
    <div className="reportes-container">
      <div className="reportes-header">
        <h1>📊 Reportes</h1>
        <p>Genera reportes detallados en PDF del sistema</p>
      </div>

      <div className="reportes-content">
        {/* Selector de tipo de reporte */}
        <div className="tipo-reporte-selector">
          <h3>Selecciona el tipo de reporte</h3>
          <div className="reporte-cards">
            <div
              className={`reporte-card ${tipoReporte === 'ordenes' ? 'active' : ''}`}
              onClick={() => setTipoReporte('ordenes')}
            >
              <div className="card-icon">📋</div>
              <h4>Órdenes de Servicio</h4>
              <p>Reporte detallado de órdenes por período, estado y técnico</p>
            </div>

            <div
              className={`reporte-card ${tipoReporte === 'tecnicos' ? 'active' : ''}`}
              onClick={() => setTipoReporte('tecnicos')}
            >
              <div className="card-icon">👨‍🔧</div>
              <h4>Desempeño de Técnicos</h4>
              <p>Métricas de productividad y eficiencia por técnico</p>
            </div>

            <div
              className={`reporte-card ${tipoReporte === 'inventario' ? 'active' : ''}`}
              onClick={() => setTipoReporte('inventario')}
            >
              <div className="card-icon">📦</div>
              <h4>Inventario</h4>
              <p>Estado del inventario, movimientos y alertas de stock</p>
            </div>
          </div>
        </div>

        {/* Filtros dinámicos según tipo de reporte */}
        <div className="filtros-container">
          <div className="filtros-header">
            <h3>Filtros del reporte</h3>
            <button className="btn-limpiar" onClick={limpiarFiltros}>
              🗑️ Limpiar filtros
            </button>
          </div>

          {/* Filtros para Órdenes */}
          {tipoReporte === 'ordenes' && (
            <div className="filtros-grid">
              <div className="form-group">
                <label>Fecha inicio</label>
                <input
                  type="date"
                  value={filtrosOrdenes.fechaInicio}
                  onChange={(e) => setFiltrosOrdenes({ ...filtrosOrdenes, fechaInicio: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Fecha fin</label>
                <input
                  type="date"
                  value={filtrosOrdenes.fechaFin}
                  onChange={(e) => setFiltrosOrdenes({ ...filtrosOrdenes, fechaFin: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Estado</label>
                <select
                  value={filtrosOrdenes.estado}
                  onChange={(e) => setFiltrosOrdenes({ ...filtrosOrdenes, estado: e.target.value })}
                >
                  <option value="">Todos</option>
                  <option value="pendiente_asignacion">Pendiente asignación</option>
                  <option value="diagnostico">Diagnóstico</option>
                  <option value="reparacion">Reparación</option>
                  <option value="completada">Completada</option>
                  <option value="cancelada">Cancelada</option>
                </select>
              </div>

              <div className="form-group">
                <label>Técnico</label>
                <select
                  value={filtrosOrdenes.tecnico_id}
                  onChange={(e) => setFiltrosOrdenes({ ...filtrosOrdenes, tecnico_id: e.target.value })}
                >
                  <option value="">Todos</option>
                  {tecnicos.map(tecnico => (
                    <option key={tecnico.id} value={tecnico.id}>
                      {tecnico.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Tipo de servicio</label>
                <select
                  value={filtrosOrdenes.tipo_servicio}
                  onChange={(e) => setFiltrosOrdenes({ ...filtrosOrdenes, tipo_servicio: e.target.value })}
                >
                  <option value="">Todos</option>
                  <option value="preventivo">Preventivo</option>
                  <option value="correctivo">Correctivo</option>
                  <option value="diagnostico">Diagnóstico</option>
                </select>
              </div>
            </div>
          )}

          {/* Filtros para Técnicos */}
          {tipoReporte === 'tecnicos' && (
            <div className="filtros-grid">
              <div className="form-group">
                <label>Fecha inicio</label>
                <input
                  type="date"
                  value={filtrosTecnicos.fechaInicio}
                  onChange={(e) => setFiltrosTecnicos({ ...filtrosTecnicos, fechaInicio: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Fecha fin</label>
                <input
                  type="date"
                  value={filtrosTecnicos.fechaFin}
                  onChange={(e) => setFiltrosTecnicos({ ...filtrosTecnicos, fechaFin: e.target.value })}
                />
              </div>

              <div className="info-box">
                <span className="info-icon">ℹ️</span>
                <p>Este reporte incluye métricas de todos los técnicos del taller: órdenes completadas, en proceso, tiempos promedio y eficiencia.</p>
              </div>
            </div>
          )}

          {/* Filtros para Inventario */}
          {tipoReporte === 'inventario' && (
            <div className="filtros-grid">
              <div className="form-group">
                <label>Fecha inicio (movimientos)</label>
                <input
                  type="date"
                  value={filtrosInventario.fechaInicio}
                  onChange={(e) => setFiltrosInventario({ ...filtrosInventario, fechaInicio: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Fecha fin (movimientos)</label>
                <input
                  type="date"
                  value={filtrosInventario.fechaFin}
                  onChange={(e) => setFiltrosInventario({ ...filtrosInventario, fechaFin: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Categoría</label>
                <select
                  value={filtrosInventario.categoria}
                  onChange={(e) => setFiltrosInventario({ ...filtrosInventario, categoria: e.target.value })}
                >
                  <option value="">Todas</option>
                  <option value="motor">Motor</option>
                  <option value="frenos">Frenos</option>
                  <option value="suspension">Suspensión</option>
                  <option value="electrico">Eléctrico</option>
                  <option value="carroceria">Carrocería</option>
                  <option value="fluidos">Fluidos</option>
                  <option value="otros">Otros</option>
                </select>
              </div>

              <div className="info-box">
                <span className="info-icon">ℹ️</span>
                <p>El reporte incluye stock actual, movimientos del período seleccionado y alertas de stock crítico.</p>
              </div>
            </div>
          )}
        </div>

        {/* Botón de generar */}
        <div className="generar-container">
          <button
            className="btn-generar-reporte"
            onClick={handleGenerarReporte}
            disabled={generando}
          >
            {generando ? (
              <>
                <span className="spinner"></span>
                Generando PDF...
              </>
            ) : (
              <>
                📄 Generar Reporte PDF
              </>
            )}
          </button>

          {!generando && (
            <p className="generar-info">
              El reporte se descargará automáticamente en formato PDF
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reportes;
