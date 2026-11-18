import { useLocation } from 'react-router-dom';
import './Header.css';

const TITULOS = {
  '/':           'Dashboard',
  '/inventario': 'Inventario',
  '/ordenes':    'Órdenes de Servicio',
  '/tecnicos':   'Técnicos',
  '/reportes':   'Reportes',
};

export default function Header({ onMenuToggle }) {
  const { pathname } = useLocation();
  const titulo = TITULOS[pathname] ?? 'Diamante Motors';

  return (
    <header className="header">
      <div className="header-left">
        {/* Botón hamburguesa para móvil/tablet */}
        <button className="menu-toggle" onClick={onMenuToggle}>
          ☰
        </button>
        <span className="header-brand">DIAMANTE MOTORS</span>
        <span className="header-sep">|</span>
        <span className="header-page">{titulo}</span>
      </div>
      <div className="header-right">
        <div className="user-badge">
          <div className="user-avatar">DM</div>
          <span className="user-name">Diamante Motors</span>
        </div>
      </div>
    </header>
  );
}
