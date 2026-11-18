import KpiCard from '../../components/layout/KpiCard';
import '../Dashboard.css';

export default function Reportes() {
  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reportes 📈</h1>
          <p className="page-sub">Métricas de productividad, inventario y tiempos de taller.</p>
        </div>
        <button className="btn-primary">Generar Reporte</button>
      </div>

      <div className="kpi-grid">
        <KpiCard titulo="Órdenes este mes"       valor="142" subtitulo="Vehículos atendidos"    color="rojo"  icono="📋" />
        <KpiCard titulo="Tasa de completado"     valor="85%" subtitulo="Órdenes terminadas"     color="verde" icono="✅" />
        <KpiCard titulo="Tiempo promedio"        valor="3.2" subtitulo="Días por orden"         color="azul"  icono="⏱️" />
        <KpiCard titulo="Órdenes canceladas"     valor="12"  subtitulo="Requieren seguimiento"  color="ambar" icono="⚠️" />
      </div>

      <div className="card">
        <h2 className="card-title">📥 Documentos y Exportación</h2>
        <div className="filtros-bar">
          <select className="filtro-select">
            <option>Septiembre 2026</option>
            <option>Agosto 2026</option>
            <option>Julio 2026</option>
          </select>
        </div>
        <p className="empty-state">Módulo en desarrollo — próximamente disponible.</p>
      </div>
    </div>
  );
}
