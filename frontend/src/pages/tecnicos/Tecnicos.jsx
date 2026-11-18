import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { obtenerTecnicos } from '../../api/tecnicos';
import NuevoTecnicoModal from '../../components/tecnicos/NuevoTecnicoModal';
import './Tecnicos.css';

const Tecnicos = () => {
  const navigate = useNavigate();
  const [tecnicos, setTecnicos] = useState([]);
  const [filtros, setFiltros] = useState({
    nivel: '',
    especialidad: '',
    disponible: ''
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mostrarModalNuevo, setMostrarModalNuevo] = useState(false);

  useEffect(() => {
    cargarTecnicos();
  }, [filtros]);

  const cargarTecnicos = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const filtrosActivos = {};
      if (filtros.nivel) filtrosActivos.nivel = filtros.nivel;
      if (filtros.especialidad) filtrosActivos.especialidad = filtros.especialidad;
      if (filtros.disponible !== '') filtrosActivos.disponible = filtros.disponible === 'true';
      
      const response = await obtenerTecnicos(filtrosActivos);
      
      if (response.success) {
        setTecnicos(response.data);
      }
    } catch (err) {
      setError('Error al cargar técnicos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFiltroChange = (campo, valor) => {
    setFiltros(prev => ({
      ...prev,
      [campo]: valor
    }));
  };

  const limpiarFiltros = () => {
    setFiltros({
      nivel: '',
      especialidad: '',
      disponible: ''
    });
  };

  const getNivelBadgeClass = (nivel) => {
    switch(nivel) {
      case 'A': return 'nivel-badge nivel-a';
      case 'B': return 'nivel-badge nivel-b';
      case 'C': return 'nivel-badge nivel-c';
      default: return 'nivel-badge';
    }
  };

  const getNivelTexto = (nivel) => {
    switch(nivel) {
      case 'A': return 'Senior';
      case 'B': return 'Intermedio';
      case 'C': return 'Junior';
      default: return nivel;
    }
  };

  const getIniciales = (nombre, apellido) => {
    const inicial1 = nombre ? nombre.charAt(0).toUpperCase() : '';
    const inicial2 = apellido ? apellido.charAt(0).toUpperCase() : '';
    return inicial1 + inicial2;
  };

  return (
    <div className="tecnicos-container">
      <div className="tecnicos-header">
        <div className="header-title">
          <h1>🔧 Técnicos</h1>
          <p className="subtitle">Gestión del personal técnico</p>
        </div>
        <button 
          onClick={() => {
            console.log('Botón clickeado - Abriendo modal');
            setMostrarModalNuevo(true);
          }}
          className="btn-nuevo-tecnico"
        >
          <span className="icon">➕</span>
          Nuevo Técnico
        </button>
      </div>

      {/* Filtros */}
      <div className="filtros-section">
        <div className="filtros-grid">
          <div className="filtro-item">
            <label>Nivel Técnico</label>
            <select 
              value={filtros.nivel}
              onChange={(e) => handleFiltroChange('nivel', e.target.value)}
            >
              <option value="">Todos los niveles</option>
              <option value="A">Senior (A)</option>
              <option value="B">Intermedio (B)</option>
              <option value="C">Junior (C)</option>
            </select>
          </div>

          <div className="filtro-item">
            <label>Especialidad</label>
            <input
              type="text"
              placeholder="Buscar por especialidad..."
              value={filtros.especialidad}
              onChange={(e) => handleFiltroChange('especialidad', e.target.value)}
            />
          </div>

          <div className="filtro-item">
            <label>Disponibilidad</label>
            <select
              value={filtros.disponible}
              onChange={(e) => handleFiltroChange('disponible', e.target.value)}
            >
              <option value="">Todos</option>
              <option value="true">Solo disponibles</option>
              <option value="false">No disponibles</option>
            </select>
          </div>

          <div className="filtro-item filtro-actions">
            <button 
              className="btn-limpiar"
              onClick={limpiarFiltros}
            >
              Limpiar filtros
            </button>
          </div>
        </div>
      </div>

      {/* Estadísticas rápidas */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <div className="stat-value">{tecnicos.length}</div>
            <div className="stat-label">Total Técnicos</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⭐</div>
          <div className="stat-content">
            <div className="stat-value">
              {tecnicos.filter(t => t.nivel_tecnico === 'A').length}
            </div>
            <div className="stat-label">Nivel Senior</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <div className="stat-value">
              {tecnicos.filter(t => t.activo).length}
            </div>
            <div className="stat-label">Activos</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🔧</div>
          <div className="stat-content">
            <div className="stat-value">
              {tecnicos.reduce((sum, t) => sum + parseInt(t.ordenes_activas || 0), 0)}
            </div>
            <div className="stat-label">Órdenes Activas</div>
          </div>
        </div>
      </div>

      {/* Grid de técnicos */}
      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Cargando técnicos...</p>
        </div>
      ) : error ? (
        <div className="error-state">
          <p>❌ {error}</p>
          <button onClick={cargarTecnicos}>Reintentar</button>
        </div>
      ) : tecnicos.length === 0 ? (
        <div className="empty-state">
          <p>No se encontraron técnicos con los filtros seleccionados</p>
          <button onClick={limpiarFiltros}>Limpiar filtros</button>
        </div>
      ) : (
        <div className="tecnicos-grid">
          {tecnicos.map(tecnico => (
            <div 
              key={tecnico.id} 
              className={`tecnico-card ${!tecnico.activo ? 'inactivo' : ''}`}
              onClick={() => navigate(`/tecnicos/${tecnico.id}`)}
            >
              {/* Foto de perfil o iniciales */}
              <div className="tecnico-avatar">
                {tecnico.foto_perfil ? (
                  <img src={tecnico.foto_perfil} alt={tecnico.nombre} />
                ) : (
                  <div className="avatar-iniciales">
                    {getIniciales(tecnico.nombre, tecnico.apellido_paterno)}
                  </div>
                )}
              </div>

              {/* Información principal */}
              <div className="tecnico-info">
                <h3 className="tecnico-nombre">
                  {tecnico.nombre} {tecnico.apellido_paterno} {tecnico.apellido_materno}
                </h3>
                
                <div className="tecnico-badges">
                  <span className={getNivelBadgeClass(tecnico.nivel_tecnico)}>
                    {getNivelTexto(tecnico.nivel_tecnico)}
                  </span>
                  {!tecnico.activo && (
                    <span className="badge-inactivo">Inactivo</span>
                  )}
                </div>

                <div className="tecnico-especialidad">
                  <span className="icon">🔧</span>
                  <span>{tecnico.especialidad || 'Sin especialidad'}</span>
                </div>

                {tecnico.certificaciones && (
                  <div className="tecnico-certificaciones">
                    <span className="icon">🎓</span>
                    <span className="certificaciones-text">
                      {tecnico.certificaciones.substring(0, 50)}
                      {tecnico.certificaciones.length > 50 && '...'}
                    </span>
                  </div>
                )}

                {/* Estadísticas rápidas */}
                <div className="tecnico-stats">
                  <div className="stat-item">
                    <span className="stat-label">Órdenes activas</span>
                    <span className="stat-value">{tecnico.ordenes_activas || 0}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Completadas</span>
                    <span className="stat-value">{tecnico.ordenes_completadas || 0}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Comisión</span>
                    <span className="stat-value">{tecnico.comision_porcentaje}%</span>
                  </div>
                </div>

                {/* Contacto */}
                <div className="tecnico-contacto">
                  {tecnico.telefono_trabajo && (
                    <div className="contacto-item">
                      <span className="icon">📞</span>
                      <span>{tecnico.telefono_trabajo}</span>
                    </div>
                  )}
                  <div className="contacto-item">
                    <span className="icon">📧</span>
                    <span className="email-text">{tecnico.email}</span>
                  </div>
                </div>
              </div>

              {/* Indicador de disponibilidad */}
              <div className={`disponibilidad-indicator ${tecnico.ordenes_activas > 0 ? 'ocupado' : 'disponible'}`}>
                {tecnico.ordenes_activas > 0 ? '🔴 Ocupado' : '🟢 Disponible'}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Nuevo Técnico */}
      <NuevoTecnicoModal
        isOpen={mostrarModalNuevo}
        onClose={() => setMostrarModalNuevo(false)}
        onSuccess={() => {
          cargarTecnicos();
        }}
      />
    </div>
  );
};

export default Tecnicos;
