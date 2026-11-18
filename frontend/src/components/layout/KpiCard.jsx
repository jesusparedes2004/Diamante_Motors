import './KpiCard.css';

export default function KpiCard({ titulo, valor, subtitulo, color = 'rojo', icono }) {
  return (
    <div className={`kpi-card kpi-card--${color}`}>
      <div className="kpi-top">
        <span className="kpi-titulo">{titulo}</span>
        {icono && <span className="kpi-icono">{icono}</span>}
      </div>
      <div className="kpi-valor">{valor}</div>
      <div className="kpi-sub">{subtitulo}</div>
    </div>
  );
}
