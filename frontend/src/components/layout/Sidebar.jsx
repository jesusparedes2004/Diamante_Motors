import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import './Sidebar.css';

const NAV = [
  { to: '/',           icon: '📊', label: 'Dashboard'          },
  { to: '/inventario', icon: '🔧', label: 'Inventario'         },
  { to: '/ordenes',    icon: '📋', label: 'Órdenes'            },
  { to: '/tecnicos',   icon: '👷', label: 'Técnicos'           },
  { to: '/reportes',   icon: '📈', label: 'Reportes'           },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {/* Overlay para móvil */}
      {open && <div className="sidebar-overlay" onClick={onClose} />}

      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="logo-diamond">💎</div>
          <div className="logo-text">
            <span className="logo-main">DIAMANTE MOTORS</span>
            <span className="logo-sub">Taller</span>
          </div>
          {/* Botón cerrar en móvil */}
          <button className="sidebar-close" onClick={onClose}>✕</button>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          {NAV.map(({ to, icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                'nav-item' + (isActive ? ' nav-item--active' : '')
              }
            >
              <span className="nav-icon">{icon}</span>
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Footer - Centro de Ayuda */}
        <NavLink 
          to="/centro-ayuda" 
          className="sidebar-footer sidebar-footer-link"
          onClick={onClose}
        >
          <p className="footer-title">¿Necesitas ayuda?</p>
          <p className="footer-sub">Reporta problemas y obtén soporte técnico</p>
          <button className="btn-centro-ayuda">Centro de Ayuda →</button>
        </NavLink>
      </aside>
    </>
  );
}
