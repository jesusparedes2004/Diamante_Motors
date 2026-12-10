import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout    from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Inventario from './pages/inventario/Inventario';
import Ordenes   from './pages/ordenes/Ordenes';
import Tecnicos  from './pages/tecnicos/Tecnicos';
import PerfilTecnico from './components/tecnicos/PerfilTecnico';
import Reportes  from './pages/reportes/Reportes';
import CentroAyuda from './pages/centro-ayuda/CentroAyuda';
import './index.css';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/"           element={<Dashboard />}  />
          <Route path="/inventario" element={<Inventario />} />
          <Route path="/ordenes"    element={<Ordenes />}    />
          <Route path="/tecnicos"   element={<Tecnicos />}   />
          <Route path="/tecnicos/:id" element={<PerfilTecnico />} />
          <Route path="/reportes"   element={<Reportes />}   />
          <Route path="/centro-ayuda" element={<CentroAyuda />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
