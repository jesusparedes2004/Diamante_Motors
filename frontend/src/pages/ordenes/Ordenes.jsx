import { useState, useEffect, useCallback, useRef } from 'react';
import { getOrdenes, cambiarEstado, asignarTecnico, getTecnicos, createOrden, buscarClientes, getVehiculosCliente, eliminarOrden, getFotosPorOrden } from '../../api/ordenes';
import { BASE_URL } from '../../config/api.config';
import CamaraFotos from '../../components/CamaraFotos';
import AsignarTecnico from '../../components/tecnicos/AsignarTecnico';
import './Ordenes.css';

// ── Configuración de columnas del Kanban ────────────────────────────────────
const COLUMNAS = [
  { key: 'pendiente_asignacion', label: 'Pendiente',       icon: '⏳', color: '#6b7280' },
  { key: 'diagnostico',          label: 'Diagnóstico',      icon: '🔍', color: '#f59e0b' },
  { key: 'reparacion',           label: 'En Reparación',    icon: '🔧', color: '#8b5cf6' },
  { key: 'terminado',            label: 'Terminado',        icon: '✅', color: '#10b981' },
];

// Mapa rápido de estado → nombre para los modales
const ESTADOS_MAP = {
  pausado: '⏸️ Pausado',
  verificacion: '🔎 Verificación',
  entregado: '✅ Entregado',
};
COLUMNAS.forEach(c => { ESTADOS_MAP[c.key] = `${c.icon} ${c.label}`; });

// ── Función para calcular tiempo transcurrido ────────────────────────────────
function tiempoTranscurrido(fecha) {
  const diff = Date.now() - new Date(fecha).getTime();
  const horas = Math.floor(diff / 3600000);
  const dias  = Math.floor(horas / 24);
  if (dias > 0) return `${dias}d ${horas % 24}h`;
  return `${horas}h`;
}

// ── Función para comprimir imágenes antes de subirlas ────────────────────────
async function comprimirImagen(file, maxWidth = 1920, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Calcular nuevas dimensiones manteniendo aspecto
        let width = img.width;
        let height = img.height;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        // Crear canvas y comprimir
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        // Convertir a blob
        canvas.toBlob(
          (blob) => {
            if (blob) {
              // Crear nuevo archivo con el blob comprimido
              const compressedFile = new File([blob], file.name, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              reject(new Error('Error al comprimir imagen'));
            }
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => reject(new Error('Error al cargar imagen'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Error al leer archivo'));
    reader.readAsDataURL(file);
  });
}

// ── Componente: Tarjeta del Kanban ───────────────────────────────────────────
function TarjetaOrden({ orden, onAsignar, columnaColor, onClick }) {
  const urgente = new Date(orden.fecha_entrega_estimada) < new Date();

  const handleClick = (e) => {
    // Si el click fue en el botón de asignar, no abrir el modal de detalles
    if (e.target.closest('.kanban-card__btn-asignar')) return;
    onClick?.();
  };

  const esNeon = orden.origen === 'neon';

  return (
    <div 
      className={`kanban-card ${urgente ? 'kanban-card--urgente' : ''} ${esNeon ? 'kanban-card--neon' : ''}`}
      onClick={handleClick}
      style={{ cursor: 'pointer' }}
    >
      {/* Header de tarjeta */}
      <div className="kanban-card__header" style={{ borderLeftColor: columnaColor }}>
        <span className="kanban-card__folio">#{orden.id}</span>
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          {esNeon && (
            <span className="kanban-card__badge-neon" title="Orden del sistema remoto (Neon)">
              🌐 Remoto
            </span>
          )}
          <span className={`kanban-card__tipo kanban-card__tipo--${orden.tipo_servicio}`}>
            {orden.tipo_servicio === 'servicio' ? '🔩 Servicio' : '🛠️ Compostura'}
          </span>
        </div>
      </div>

      {/* Vehículo */}
      <div className="kanban-card__vehiculo">
        <span className="kanban-card__placas">{orden.placas}</span>
        <span className="kanban-card__modelo">{orden.anio} {orden.marca} {orden.modelo}</span>
      </div>

      {/* Cliente */}
      <div className="kanban-card__cliente">
        <span>👤</span>
        <span>{orden.cliente_nombre}</span>
      </div>

      {/* Técnico */}
      <div className="kanban-card__tecnico">
        {orden.tecnico_nombre ? (
          <>🧑‍🔧 <strong>{orden.tecnico_nombre}</strong></>
        ) : esNeon ? (
          <span style={{ color: '#888', fontSize: '0.85rem' }}>Sin técnico (remoto)</span>
        ) : (
          <button 
            className="kanban-card__btn-asignar" 
            onClick={(e) => { e.stopPropagation(); onAsignar(orden); }}
          >
            + Asignar técnico
          </button>
        )}
      </div>

      {/* Footer */}
      <div className="kanban-card__footer">
        <span className={`kanban-card__tiempo ${urgente ? 'kanban-card__tiempo--urgente' : ''}`}>
          ⏱ {tiempoTranscurrido(orden.fecha_ingreso)}
        </span>
        {urgente && <span className="kanban-card__badge-urgente">⚠️ Vencido</span>}
        {orden.fecha_entrega_estimada && (
          <span className="kanban-card__entrega">
            📅 {new Date(orden.fecha_entrega_estimada).toLocaleDateString('es-MX')}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Componente: Modal asignar técnico ────────────────────────────────────────
function ModalAsignar({ orden, tecnicos, onConfirmar, onCerrar }) {
  const [tecnicoSeleccionado, setTecnicoSeleccionado] = useState('');
  const [error, setError] = useState('');

  const handleConfirmar = async () => {
    if (!tecnicoSeleccionado) return setError('Selecciona un técnico');
    try {
      await onConfirmar(orden.id, parseInt(tecnicoSeleccionado));
      onCerrar();
    } catch (e) {
      setError(e.response?.data?.error || 'Error al asignar');
    }
  };

  const disponibles = tecnicos.filter(t => !t.orden_activa_id);
  const ocupados    = tecnicos.filter(t =>  t.orden_activa_id);

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal__header">
          <h3>Asignar Técnico</h3>
          <button className="modal__cerrar" onClick={onCerrar}>✕</button>
        </div>

        <div className="modal__orden-info">
          <strong>Orden #{orden.id}</strong> — {orden.placas} {orden.marca} {orden.modelo}
        </div>

        <div className="modal__body">
          <label>Técnico disponible:</label>

          {disponibles.length === 0 ? (
            <p className="modal__sin-tecnicos">⚠️ Todos los técnicos tienen trabajo asignado</p>
          ) : (
            <div className="modal__tecnicos-lista">
              {disponibles.map(t => (
                <label key={t.id} className={`modal__tecnico-item ${tecnicoSeleccionado == t.id ? 'modal__tecnico-item--selected' : ''}`}>
                  <input type="radio" name="tecnico" value={t.id} onChange={e => { setTecnicoSeleccionado(e.target.value); setError(''); }} />
                  <span className="modal__tecnico-nombre">🧑‍🔧 {t.nombre} {t.apellido_paterno} {t.apellido_materno || ''}</span>
                  <span className="modal__tecnico-nivel">Nivel {t.nivel_tecnico}</span>
                  <span className="modal__tecnico-status modal__tecnico-status--libre">Libre</span>
                </label>
              ))}
            </div>
          )}

          {ocupados.length > 0 && (
            <details className="modal__ocupados">
              <summary>Ver técnicos ocupados ({ocupados.length})</summary>
              {ocupados.map(t => (
                <div key={t.id} className="modal__tecnico-item modal__tecnico-item--ocupado">
                  <span>🧑‍🔧 {t.nombre} {t.apellido_paterno} {t.apellido_materno || ''}</span>
                  <span className="modal__tecnico-status modal__tecnico-status--ocupado">
                    Trabajando en #{t.orden_activa_id} ({t.vehiculo_placas})
                  </span>
                </div>
              ))}
            </details>
          )}

          {error && <p className="modal__error">❌ {error}</p>}
        </div>

        <div className="modal__footer">
          <button className="btn btn--secundario" onClick={onCerrar}>Cancelar</button>
          <button className="btn btn--primario" onClick={handleConfirmar} disabled={!tecnicoSeleccionado}>
            Confirmar asignación
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Componente: Modal Confirmar Eliminación ─────────────────────────────────
function ModalConfirmarEliminacion({ orden, onConfirmar, onCancelar }) {
  const [eliminando, setEliminando] = useState(false);

  const handleConfirmar = async () => {
    setEliminando(true);
    await onConfirmar();
  };

  return (
    <div className="modal-overlay" onClick={onCancelar}>
      <div className="modal modal--confirmar" onClick={e => e.stopPropagation()}>
        <div className="modal__header">
          <h3>⚠️ Confirmar Eliminación</h3>
          <button className="modal__cerrar" onClick={onCancelar}>✕</button>
        </div>

        <div className="modal__body">
          <p className="modal__advertencia">
            ¿Estás seguro de que deseas eliminar la siguiente orden?
          </p>
          
          <div className="modal__orden-eliminar">
            <strong>Orden #{orden.id}</strong>
            <span>{orden.placas} — {orden.marca} {orden.modelo}</span>
            <span>Cliente: {orden.cliente_nombre}</span>
          </div>

          <p className="modal__advertencia-critica">
            ⚠️ Esta acción no se puede deshacer. Se eliminarán todas las fotos y datos asociados.
          </p>
        </div>

        <div className="modal__footer">
          <button className="btn btn--secundario" onClick={onCancelar} disabled={eliminando}>
            Cancelar
          </button>
          <button 
            className="btn btn--peligro" 
            onClick={handleConfirmar}
            disabled={eliminando}
          >
            {eliminando ? '⏳ Eliminando...' : '🗑️ Sí, Eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Componente: Modal Detalles de Orden ─────────────────────────────────────
function ModalDetallesOrden({ orden, onCerrar, onCambiarEstado }) {
  const [fotos, setFotos] = useState([]);
  const [cargandoFotos, setCargandoFotos] = useState(true);
  const [fotoAmpliada, setFotoAmpliada] = useState(null);
  const [mostrarAsignarTecnico, setMostrarAsignarTecnico] = useState(false);

  // Determinar base URL para las imágenes
  const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const serverBase = isLocal ? 'http://localhost:4000' : `http://${window.location.hostname}:4000`;

  useEffect(() => {
    const cargarFotos = async () => {
      try {
        console.log('=== DEBUG CARGA FOTOS ===');
        console.log('Objeto orden:', orden);
        console.log('orden.id:', orden?.id);
        console.log('orden.id_orden:', orden?.id_orden);
        console.log('orden.id_real:', orden?.id_real);
        
        const idOrden = orden.id_orden || orden.id;
        console.log('ID final a usar:', idOrden);
        
        if (!idOrden) {
          console.error('⚠️ ID de orden es undefined');
          setCargandoFotos(false);
          return;
        }
        
        const data = await getFotosPorOrden(idOrden, 'ingreso');
        setFotos(data);
      } catch (err) {
        console.error('Error cargando fotos:', err);
      } finally {
        setCargandoFotos(false);
      }
    };
    cargarFotos();
  }, [orden.id_orden, orden.id]);

  const formatFecha = (f) => f ? new Date(f).toLocaleDateString('es-MX', { 
    day: '2-digit', month: 'long', year: 'numeric' 
  }) : 'No definida';

  const formatFechaHora = (f) => f ? new Date(f).toLocaleString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  }) : '';

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal modal--detalles" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-detalles__header">
          <div className="modal-detalles__titulo">
            <h2>📋 Orden #{orden.id || orden.id_orden}</h2>
            <span className={`modal-detalles__estado modal-detalles__estado--${orden.estado}`}>
              {ESTADOS_MAP[orden.estado] || orden.estado}
            </span>
          </div>
          <button className="modal__cerrar" onClick={onCerrar}>✕</button>
        </div>

        <div className="modal-detalles__body">
          {/* Sección: Vehículo */}
          <div className="modal-detalles__seccion">
            <h3 className="modal-detalles__seccion-titulo">🚗 Vehículo</h3>
            <div className="modal-detalles__grid">
              <div className="modal-detalles__campo">
                <span className="modal-detalles__label">Placas</span>
                <span className="modal-detalles__valor modal-detalles__valor--placas">{orden.placas || 'S/P'}</span>
              </div>
              <div className="modal-detalles__campo">
                <span className="modal-detalles__label">Vehículo</span>
                <span className="modal-detalles__valor">{orden.anio} {orden.marca} {orden.modelo}</span>
              </div>
              <div className="modal-detalles__campo">
                <span className="modal-detalles__label">Tipo de servicio</span>
                <span className="modal-detalles__valor">
                  {orden.tipo_servicio === 'servicio' ? '🔩 Servicio' : '🛠️ Compostura'}
                </span>
              </div>
              {orden.kilometraje_ingreso && (
                <div className="modal-detalles__campo">
                  <span className="modal-detalles__label">Kilometraje</span>
                  <span className="modal-detalles__valor">{Number(orden.kilometraje_ingreso).toLocaleString()} km</span>
                </div>
              )}
            </div>
          </div>

          {/* Sección: Cliente */}
          <div className="modal-detalles__seccion">
            <h3 className="modal-detalles__seccion-titulo">👤 Cliente</h3>
            <div className="modal-detalles__grid">
              <div className="modal-detalles__campo">
                <span className="modal-detalles__label">Nombre</span>
                <span className="modal-detalles__valor">{orden.cliente_nombre}</span>
              </div>
            </div>
          </div>

          {/* Sección: Técnico */}
          <div className="modal-detalles__seccion">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 className="modal-detalles__seccion-titulo" style={{ margin: 0 }}>🧑‍🔧 Técnico asignado</h3>
              {!mostrarAsignarTecnico && (
                <button 
                  className="btn-asignar-tecnico-mini"
                  onClick={() => setMostrarAsignarTecnico(true)}
                  style={{
                    padding: '0.5rem 1rem',
                    background: '#4CAF50',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: '600'
                  }}
                >
                  {orden.tecnico_nombre ? '🔄 Reasignar' : '➕ Asignar'}
                </button>
              )}
            </div>
            
            {!mostrarAsignarTecnico ? (
              <span className="modal-detalles__valor">
                {orden.tecnico_nombre || 'Sin asignar'}
              </span>
            ) : (
              <AsignarTecnico
                ordenId={orden.id}
                tecnicoActual={orden.tecnico_nombre}
                onAsignado={async () => {
                  setMostrarAsignarTecnico(false);
                  // Cerrar el modal para forzar recarga completa
                  onCerrar();
                  // El componente padre recargará automáticamente
                }}
                onCancelar={() => setMostrarAsignarTecnico(false)}
              />
            )}
          </div>

          {/* Sección: Fechas */}
          <div className="modal-detalles__seccion">
            <h3 className="modal-detalles__seccion-titulo">📅 Fechas</h3>
            <div className="modal-detalles__grid">
              <div className="modal-detalles__campo">
                <span className="modal-detalles__label">Ingreso</span>
                <span className="modal-detalles__valor">{formatFechaHora(orden.fecha_ingreso)}</span>
              </div>
              <div className="modal-detalles__campo">
                <span className="modal-detalles__label">Entrega estimada</span>
                <span className="modal-detalles__valor">{formatFecha(orden.fecha_entrega_estimada)}</span>
              </div>
            </div>
          </div>

          {/* Sección: Condiciones y observaciones */}
          {(orden.condiciones_ingreso || orden.observaciones_ingreso) && (
            <div className="modal-detalles__seccion">
              <h3 className="modal-detalles__seccion-titulo">📝 Notas de ingreso</h3>
              {orden.condiciones_ingreso && (
                <div className="modal-detalles__campo">
                  <span className="modal-detalles__label">Condiciones</span>
                  <p className="modal-detalles__texto">{orden.condiciones_ingreso}</p>
                </div>
              )}
              {orden.observaciones_ingreso && (
                <div className="modal-detalles__campo" style={{ marginTop: '0.75rem' }}>
                  <span className="modal-detalles__label">Observaciones</span>
                  <p className="modal-detalles__texto">{orden.observaciones_ingreso}</p>
                </div>
              )}
            </div>
          )}

          {/* Sección: Fotos y Videos de ingreso */}
          <div className="modal-detalles__seccion">
            <h3 className="modal-detalles__seccion-titulo">📸 Fotos y Videos de ingreso</h3>
            {cargandoFotos ? (
              <p className="modal-detalles__cargando">Cargando archivos multimedia...</p>
            ) : fotos.length > 0 ? (
              <div className="modal-detalles__fotos">
                {fotos.map((foto, idx) => {
                  const url = foto.data_url || (foto.ruta_archivo?.startsWith('data:') ? foto.ruta_archivo : `${serverBase}/${foto.ruta_archivo}`);
                  
                  const esVideo = foto.nombre_archivo?.match(/\.(mp4|webm|mov)$/i) || foto.ruta_archivo?.includes('video');

                  return (
                    <div 
                      key={foto.id || idx} 
                      className="modal-detalles__foto-item"
                      onClick={() => !esVideo && setFotoAmpliada(foto)}
                    >
                      {esVideo ? (
                        <video controls src={url} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }} />
                      ) : (
                        <img 
                          src={url} 
                          alt={`Evidencia ingreso ${idx + 1}`}
                          loading="lazy"
                        />
                      )}
                      <span className="modal-detalles__foto-num">{idx + 1}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="modal-detalles__sin-fotos">No se tomaron fotos ni videos al ingreso.</p>
            )}
          </div>
        </div>

        {/* Footer con botones de transición */}
        <div className="modal-detalles__footer">
          {orden.estado === 'pendiente_asignacion' && (
            <button 
              className="btn-transicion btn-transicion--asignado"
              onClick={() => {
                // Validar que tenga técnico asignado
                if (!orden.tecnico_nombre) {
                  alert('⚠️ Debes asignar un técnico antes de cambiar el estado a "Asignado"');
                  return;
                }
                onCambiarEstado(orden.id, 'asignado');
              }}
              title="Cambiar a Asignado"
            >
              👤 Marcar como Asignado
            </button>
          )}
          
          {orden.estado === 'asignado' && (
            <button 
              className="btn-transicion btn-transicion--diagnostico"
              onClick={() => onCambiarEstado(orden.id, 'diagnostico')}
              title="Cambiar a Diagnóstico"
            >
              🔍 Iniciar Diagnóstico
            </button>
          )}
          
          {orden.estado === 'diagnostico' && (
            <button 
              className="btn-transicion btn-transicion--reparacion"
              onClick={() => onCambiarEstado(orden.id, 'reparacion')}
              title="Cambiar a En Reparación"
            >
              🔧 Iniciar Reparación
            </button>
          )}
          
          {orden.estado === 'reparacion' && (
            <button 
              className="btn-transicion btn-transicion--terminado"
              onClick={() => onCambiarEstado(orden.id, 'terminado')}
              title="Cambiar a Terminado"
            >
              ✅ Marcar Terminado
            </button>
          )}
          
          {orden.estado === 'terminado' && (
            <button 
              className="btn-transicion btn-transicion--entregado"
              onClick={() => onCambiarEstado(orden.id, 'entregado')}
              title="Cambiar a Entregado"
            >
              🚗 Registrar Entrega
            </button>
          )}
        </div>

        {/* Lightbox */}
        {fotoAmpliada && (
          <div className="lightbox" onClick={() => setFotoAmpliada(null)}>
            <button className="lightbox__cerrar" onClick={() => setFotoAmpliada(null)}>✕</button>
            <img 
              src={fotoAmpliada.data_url || (fotoAmpliada.ruta_archivo?.startsWith('data:') ? fotoAmpliada.ruta_archivo : `${serverBase}/${fotoAmpliada.ruta_archivo}`)}
              alt="Foto ampliada"
              className="lightbox__imagen"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Componente: Modal Nueva Orden ────────────────────────────────────────────
function ModalNuevaOrden({ onCrear, onCerrar }) {
  const PASOS = ['Cliente', 'Vehículo', 'Orden'];
  const [paso, setPaso] = useState(0);

  // Paso 1 — cliente
  const [busqueda, setBusqueda]       = useState('');
  const [resultados, setResultados]   = useState([]);
  const [buscando, setBuscando]       = useState(false);
  const [clienteSel, setClienteSel]   = useState(null);
  const timerRef                      = useRef(null);

  // Paso 2 — vehículo
  const [vehiculos, setVehiculos]     = useState([]);
  const [vehiculoSel, setVehiculoSel] = useState(null);
  const [cargandoVehs, setCargandoVehs] = useState(false);

  // Paso 3 — orden
  const FECHA_MIN = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    tipo_servicio:       'servicio',
    kilometraje_ingreso: '',
    condiciones_ingreso: '',
    observaciones_ingreso: '',
    fecha_entrega_estimada: '',
  });
  const [fotos, setFotos] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError]         = useState('');

  // Buscar clientes con debounce
  useEffect(() => {
    if (busqueda.trim().length < 2) { setResultados([]); return; }
    clearTimeout(timerRef.current);
    setBuscando(true);
    timerRef.current = setTimeout(async () => {
      try {
        const data = await buscarClientes(busqueda);
        setResultados(data);
      } catch { setResultados([]); }
      finally { setBuscando(false); }
    }, 350);
  }, [busqueda]);

  // Cargar vehículos al seleccionar cliente
  const seleccionarCliente = async (cliente) => {
    setClienteSel(cliente);
    setResultados([]);
    setBusqueda(cliente.nombre);
    setCargandoVehs(true);
    try {
      const vehs = await getVehiculosCliente(cliente.id);
      setVehiculos(vehs);
    } catch { setVehiculos([]); }
    finally { setCargandoVehs(false); }
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const agregarFoto = (foto) => {
    setFotos(prev => [...prev, foto]);
  };

  const eliminarFoto = (idx) => {
    setFotos(prev => prev.filter((_, i) => i !== idx));
  };

  const handleCrear = async () => {
    if (!form.fecha_entrega_estimada) return setError('La fecha de entrega estimada es obligatoria.');
    setError('');
    setGuardando(true);
    try {
      console.log('📸 Fotos capturadas:', fotos.length);
      
      // 1. Crear la orden
      const nuevaOrden = await onCrear({
        vehiculo_id:           vehiculoSel.id,
        tipo_servicio:         form.tipo_servicio,
        kilometraje_ingreso:   form.kilometraje_ingreso || null,
        condiciones_ingreso:   form.condiciones_ingreso || null,
        observaciones_ingreso: form.observaciones_ingreso || null,
        fecha_entrega_estimada: form.fecha_entrega_estimada,
      });

      console.log('✅ Orden creada:', nuevaOrden);

      // 2. Subir fotos si hay (comprimir y crear FormData con múltiples fotos)
      if (fotos.length > 0 && nuevaOrden && nuevaOrden.id) {
        console.log('📤 Subiendo', fotos.length, 'fotos a orden', nuevaOrden.id);
        
        const formData = new FormData();
        formData.append('tipo', 'ingreso');
        
        // Comprimir cada foto antes de subirla
        for (let idx = 0; idx < fotos.length; idx++) {
          const foto = fotos[idx];
          console.log(`  Foto ${idx + 1} original:`, foto.name, foto.type, foto.size, 'bytes');
          
          // Comprimir la foto
          const fotoComprimida = await comprimirImagen(foto, 1920, 0.8);
          console.log(`  Foto ${idx + 1} comprimida:`, fotoComprimida.size, 'bytes');
          
          formData.append('fotos', fotoComprimida);
        }

        const response = await fetch(`${BASE_URL}/fotos/orden/${nuevaOrden.id}`, {
          method: 'POST',
          body: formData
        });
        
        if (response.ok) {
          const result = await response.json();
          console.log('✅ Fotos subidas:', result);
        } else {
          const error = await response.text();
          console.error('❌ Error al subir fotos:', error);
        }
      } else {
        console.log('ℹ️ No hay fotos para subir');
      }

      onCerrar();
    } catch (e) {
      console.error('Error completo:', e);
      setError(e.response?.data?.error || e.message || 'Error al crear la orden.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal modal--nueva-orden" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="modal__header">
          <h3>📋 Nueva Orden de Servicio</h3>
          <button className="modal__cerrar" onClick={onCerrar}>✕</button>
        </div>

        {/* Stepper */}
        <div className="nueva-orden__stepper">
          {PASOS.map((label, i) => (
            <div key={i} className={`nueva-orden__step ${i === paso ? 'nueva-orden__step--activo' : ''} ${i < paso ? 'nueva-orden__step--completo' : ''}`}>
              <div className="nueva-orden__step-num">{i < paso ? '✓' : i + 1}</div>
              <span>{label}</span>
            </div>
          ))}
        </div>

        <div className="modal__body">

          {/* ── PASO 0: Buscar cliente ── */}
          {paso === 0 && (
            <div className="nueva-orden__seccion">
              <p className="nueva-orden__hint">Busca al cliente por nombre, teléfono o email.</p>
              <div className="nueva-orden__buscar-wrap">
                <input
                  className="nueva-orden__input"
                  placeholder="🔍 Nombre, teléfono o email..."
                  value={busqueda}
                  onChange={e => { setBusqueda(e.target.value); setClienteSel(null); setVehiculoSel(null); }}
                  autoFocus
                />
                {buscando && <span className="nueva-orden__spinner">⏳</span>}
              </div>

              {resultados.length > 0 && !clienteSel && (
                <div className="nueva-orden__resultados">
                  {resultados.map(c => (
                    <div key={c.id} className="nueva-orden__resultado-item" onClick={() => seleccionarCliente(c)}>
                      <strong>👤 {c.nombre}</strong>
                      <span>{c.telefono ?? '—'}</span>
                      <span className="nueva-orden__email">{c.email ?? ''}</span>
                    </div>
                  ))}
                </div>
              )}

              {clienteSel && (
                <div className="nueva-orden__cliente-sel">
                  <span>✅ Cliente seleccionado:</span>
                  <strong>{clienteSel.nombre}</strong>
                  <span>{clienteSel.telefono}</span>
                  <button className="nueva-orden__cambiar" onClick={() => { setClienteSel(null); setVehiculos([]); setBusqueda(''); }}>
                    Cambiar
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── PASO 1: Seleccionar vehículo ── */}
          {paso === 1 && (
            <div className="nueva-orden__seccion">
              <p className="nueva-orden__hint">
                Vehículos de <strong>{clienteSel.nombre}</strong>:
              </p>

              {cargandoVehs && <p className="nueva-orden__hint">⏳ Cargando vehículos...</p>}

              {!cargandoVehs && vehiculos.length === 0 && (
                <div className="nueva-orden__sin-vehs">
                  ⚠️ Este cliente no tiene vehículos registrados.
                </div>
              )}

              <div className="nueva-orden__vehiculos">
                {vehiculos.map(v => (
                  <div
                    key={v.id}
                    className={`nueva-orden__vehiculo-item ${vehiculoSel?.id === v.id ? 'nueva-orden__vehiculo-item--sel' : ''}`}
                    onClick={() => setVehiculoSel(v)}
                  >
                    <div className="nueva-orden__veh-placas">{v.placas}</div>
                    <div className="nueva-orden__veh-modelo">{v.anio} {v.marca} {v.modelo}</div>
                    {v.vin && <div className="nueva-orden__veh-vin">VIN: {v.vin}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── PASO 2: Datos de la orden ── */}
          {paso === 2 && (
            <div className="nueva-orden__seccion">
              <div className="nueva-orden__resumen-mini">
                <span>👤 {clienteSel.nombre}</span>
                <span>·</span>
                <span>🚗 {vehiculoSel.placas} {vehiculoSel.marca} {vehiculoSel.modelo}</span>
              </div>

              <div className="nueva-orden__form-grid">

                <label className="nueva-orden__label full">
                  Tipo de orden *
                  <div className="nueva-orden__tipo-grupo">
                    <button
                      type="button"
                      className={`nueva-orden__tipo-btn ${form.tipo_servicio === 'servicio' ? 'nueva-orden__tipo-btn--activo' : ''}`}
                      onClick={() => set('tipo_servicio', 'servicio')}
                    >
                      🔩 Servicio
                    </button>
                    <button
                      type="button"
                      className={`nueva-orden__tipo-btn ${form.tipo_servicio === 'compostura' ? 'nueva-orden__tipo-btn--activo' : ''}`}
                      onClick={() => set('tipo_servicio', 'compostura')}
                    >
                      🛠️ Compostura
                    </button>
                  </div>
                </label>

                <label className="nueva-orden__label">
                  Kilometraje de ingreso
                  <input
                    className="nueva-orden__input"
                    type="number"
                    min="0"
                    placeholder="ej. 45000"
                    value={form.kilometraje_ingreso}
                    onChange={e => set('kilometraje_ingreso', e.target.value)}
                  />
                </label>

                <label className="nueva-orden__label">
                  Fecha de entrega estimada *
                  <input
                    className="nueva-orden__input"
                    type="date"
                    min={FECHA_MIN}
                    value={form.fecha_entrega_estimada}
                    onChange={e => set('fecha_entrega_estimada', e.target.value)}
                  />
                </label>

                <label className="nueva-orden__label full">
                  Condiciones de ingreso
                  <input
                    className="nueva-orden__input"
                    placeholder="ej. Sin golpes, vidrios completos..."
                    value={form.condiciones_ingreso}
                    onChange={e => set('condiciones_ingreso', e.target.value)}
                  />
                </label>

                {/* Componente de cámara para fotos */}
                <div className="nueva-orden__label full">
                  <CamaraFotos
                    fotos={fotos}
                    onAgregarFoto={agregarFoto}
                    onEliminarFoto={eliminarFoto}
                  />
                </div>

                <label className="nueva-orden__label full">
                  Observaciones iniciales
                  <textarea
                    className="nueva-orden__input nueva-orden__textarea"
                    rows={3}
                    placeholder="Descripción del problema reportado por el cliente..."
                    value={form.observaciones_ingreso}
                    onChange={e => set('observaciones_ingreso', e.target.value)}
                  />
                </label>
              </div>

              {error && <div className="nueva-orden__error">❌ {error}</div>}
            </div>
          )}
        </div>

        {/* Footer con navegación */}
        <div className="modal__footer">
          {paso === 0 && (
            <>
              <button className="btn btn--secundario" onClick={onCerrar}>Cancelar</button>
              <button
                className="btn btn--primario"
                disabled={!clienteSel}
                onClick={() => setPaso(1)}
              >
                Siguiente → Vehículo
              </button>
            </>
          )}

          {paso === 1 && (
            <>
              <button className="btn btn--secundario" onClick={() => setPaso(0)}>← Volver</button>
              <button
                className="btn btn--primario"
                disabled={!vehiculoSel}
                onClick={() => setPaso(2)}
              >
                Siguiente → Datos
              </button>
            </>
          )}

          {paso === 2 && (
            <>
              <button className="btn btn--secundario" onClick={() => setPaso(1)}>← Volver</button>
              <button
                className="btn btn--primario"
                disabled={guardando || !form.fecha_entrega_estimada}
                onClick={handleCrear}
              >
                {guardando ? '⏳ Guardando...' : '✅ Crear Orden'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Componente principal: Kanban ─────────────────────────────────────────────
export default function Ordenes() {
  const [ordenes,   setOrdenes]   = useState([]);
  const [tecnicos,  setTecnicos]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [modalOrden, setModalOrden] = useState(null);
  const [modalDetalles, setModalDetalles] = useState(null);
  const [filtro,    setFiltro]    = useState('');
  const [fechaSeleccionada, setFechaSeleccionada] = useState(() => {
    const hoy = new Date();
    return hoy.toISOString().split('T')[0];
  });

  const cargarDatos = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      const [ords, tecs] = await Promise.all([getOrdenes(), getTecnicos()]);
      setOrdenes(ords);
      setTecnicos(tecs);
      setError('');
    } catch {
      if (isInitial) setError('Error al cargar las órdenes');
    } finally {
      if (isInitial) setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos(true);

    // Polling cada 6 segundos para mantener el Kanban sincronizado al instante
    const interval = setInterval(() => {
      cargarDatos(false);
    }, 6000);

    // Recargar al volver a enfocar la ventana o pestaña
    const handleFocus = () => cargarDatos(false);
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [cargarDatos]);

  // Sincronización automática DESACTIVADA - el estado solo cambia con acciones del usuario
  // useEffect(() => {
  //   if (modalDetalles && ordenes.length > 0) {
  //     // Buscar la orden actualizada usando TODAS las posibles claves de ID
  //     const ordenActualizada = ordenes.find(o => 
  //       o.id_orden === modalDetalles.id_orden ||
  //       o.id === modalDetalles.id ||
  //       o.numero_seguimiento === modalDetalles.numero_seguimiento ||
  //       (o.id_real && o.id_real === modalDetalles.id_real)
  //     );
  //     
  //     if (ordenActualizada) {
  //       // Solo actualizar si hay cambios importantes (estado, técnico, etc.)
  //       // NO reemplazar todo el objeto para no perder las fotos cargadas
  //       if (ordenActualizada.estado !== modalDetalles.estado || 
  //           ordenActualizada.tecnico_id !== modalDetalles.tecnico_id ||
  //           ordenActualizada.tecnico_nombre !== modalDetalles.tecnico_nombre) {
  //         console.log('🔄 Sincronizando modal:', {
  //           id: modalDetalles.id_orden || modalDetalles.id,
  //           estadoAnterior: modalDetalles.estado,
  //           estadoNuevo: ordenActualizada.estado
  //         });
  //         setModalDetalles(prev => ({
  //           ...prev,
  //           estado: ordenActualizada.estado,
  //           tecnico_id: ordenActualizada.tecnico_id,
  //           tecnico_nombre: ordenActualizada.tecnico_nombre,
  //           prioridad: ordenActualizada.prioridad
  //         }));
  //       }
  //     }
  //   }
  // }, [ordenes]);

  const handleCambiarEstado = async (ordenId, nuevoEstado) => {
    try {
      await cambiarEstado(ordenId, nuevoEstado);
      setModalDetalles(null); // Cerrar modal después de cambiar estado
      cargarDatos();
    } catch {
      alert('Error al cambiar el estado');
    }
  };

  const handleAsignarTecnico = async (ordenId, tecnicoId) => {
    try {
      await asignarTecnico(ordenId, tecnicoId);
      await cargarDatos();
    } catch (error) {
      console.error('Error al asignar técnico:', error);
      // Si la asignación fue exitosa pero falló la recarga, solo recargar
      if (error.response?.status === 400 || error.response?.status === 500) {
        await cargarDatos();
      }
    }
  };

  // Filtrar órdenes por búsqueda y fecha
  const ordenesFiltradas = ordenes.filter(o => {
    if (filtro) {
      const q = filtro.toLowerCase();
      const coincideTexto = (
        o.placas?.toLowerCase().includes(q) ||
        o.cliente_nombre?.toLowerCase().includes(q) ||
        o.modelo?.toLowerCase().includes(q) ||
        String(o.id).includes(q)
      );
      if (!coincideTexto) return false;
    }

    if (fechaSeleccionada) {
      const fechaOrden = o.fecha_ingreso?.split('T')[0];
      if (fechaOrden !== fechaSeleccionada) return false;
    }

    return true;
  });

  if (loading) return <div className="kanban-loading">⏳ Cargando tablero...</div>;
  if (error)   return <div className="kanban-error">❌ {error}</div>;

  return (
    <div className="kanban-page">
      {/* Header */}
      <div className="kanban-header">
        <div className="kanban-header__title">
          <h1>🗂️ Tablero de Taller</h1>
          <span className="kanban-header__total">{ordenesFiltradas.length} de {ordenes.length} órdenes</span>
        </div>
        <div className="kanban-header__actions">
          <input
            type="date"
            className="kanban-header__fecha"
            value={fechaSeleccionada}
            onChange={e => setFechaSeleccionada(e.target.value)}
            title="Filtrar por fecha de ingreso"
          />
          <input
            type="text"
            className="kanban-header__buscar"
            placeholder="🔍 Buscar por placas, cliente, modelo..."
            value={filtro}
            onChange={e => setFiltro(e.target.value)}
          />
          <button className="btn btn--primario" onClick={cargarDatos}>↻ Actualizar</button>
        </div>
      </div>

      {/* Resumen de técnicos */}
      <div className="kanban-tecnicos-bar">
        {tecnicos.map(t => (
          <div key={t.id} className={`kanban-tecnico-chip ${t.orden_activa_id ? 'kanban-tecnico-chip--ocupado' : 'kanban-tecnico-chip--libre'}`}>
            🧑‍🔧 {t.nombre}
            <span>{t.orden_activa_id ? `#${t.orden_activa_id}` : 'Libre'}</span>
          </div>
        ))}
      </div>

      {/* Tablero Kanban */}
      <div className="kanban-board">
        {COLUMNAS.map(col => {
          const tarjetas = ordenesFiltradas.filter(o => o.estado === col.key);
          return (
            <div key={col.key} className="kanban-columna">
              {/* Header de columna */}
              <div className="kanban-columna__header" style={{ borderTopColor: col.color }}>
                <span>{col.icon} {col.label}</span>
                <span className="kanban-columna__count" style={{ background: col.color }}>
                  {tarjetas.length}
                </span>
              </div>

              {/* Tarjetas */}
              <div className="kanban-columna__body">
                {tarjetas.length === 0 ? (
                  <div className="kanban-columna__vacia">Sin órdenes</div>
                ) : (
                  tarjetas.map(orden => (
                    <div key={orden.id}>
                      <TarjetaOrden
                        orden={orden}
                        columnaColor={col.color}
                        onAsignar={() => setModalOrden(orden)}
                        onClick={() => setModalDetalles(orden)}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal asignar técnico */}
      {modalOrden && (
        <ModalAsignar
          orden={modalOrden}
          tecnicos={tecnicos}
          onConfirmar={handleAsignarTecnico}
          onCerrar={() => setModalOrden(null)}
        />
      )}

      {/* Modal detalles de orden */}
      {modalDetalles && (
        <ModalDetallesOrden
          orden={modalDetalles}
          onCerrar={async () => {
            setModalDetalles(null);
            await cargarDatos(); // Recargar datos al cerrar el modal
          }}
          onCambiarEstado={handleCambiarEstado}
        />
      )}
    </div>
  );
}


