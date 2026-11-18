import { useState } from 'react';
import Sidebar from './Sidebar';
import Header  from './Header';
import './Layout.css';

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="layout">
      <Sidebar open={sidebarOpen} onClose={closeSidebar} />
      <div className="layout-main">
        <Header onMenuToggle={toggleSidebar} />
        <main className="layout-content">
          {children}
        </main>
      </div>
    </div>
  );
}
