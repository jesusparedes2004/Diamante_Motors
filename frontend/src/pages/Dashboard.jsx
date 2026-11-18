import KpiCard from '../components/layout/KpiCard';
import './Dashboard.css';

export default function Dashboard() {
  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard 🚗</h1>
          <p className="page-sub">Resumen general del taller · Diamante Motors</p>
        </div>
      </div>

      <div className="kpi-grid">
        <KpiCard titulo="Órdenes Activas"      valor="8"  subtitulo="En proceso hoy"          color="rojo"  icono="🔧" />
        <KpiCard titulo="Listos para Entrega"  valor="3"  subtitulo="Esperando al cliente"    color="verde" icono="✅" />
        <KpiCard titulo="Esperando Refacción"  valor="2"  subtitulo="Aprobación pendiente"    color="ambar" icono="⏳" />
        <KpiCard titulo="Refacciones Agotadas" valor="0"  subtitulo="En inventario"           color="azul"  icono="📦" />
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h2 className="card-title">⚡ Actividad Reciente</h2>
          <p className="empty-state">Sin actividad registrada hoy.</p>
        </div>
        <div className="card">
          <h2 className="card-title">📋 Órdenes por Estado</h2>
          <p className="empty-state">Conecta el módulo de órdenes para ver estadísticas.</p>
        </div>
      </div>
    </div>
  );
}
