import { useState, useRef, memo } from 'react';
import './CamaraFotos.css';

const CamaraFotos = memo(function CamaraFotos({ fotos, onAgregarFoto, onEliminarFoto }) {
  const inputRef = useRef(null);
  const canvasRef = useRef(null);
  const [fotoAmpliada, setFotoAmpliada] = useState(null);
  const [modoCaptura, setModoCaptura] = useState(false);
  const [fotosTemp, setFotosTemp] = useState([]);

  const abrirCamara = () => {
    setModoCaptura(true);
    setFotosTemp([]);
    // Pequeño delay para que se renderice el input antes de hacer click
    setTimeout(() => inputRef.current?.click(), 100);
  };

  const procesarFoto = (e) => {
    const files = Array.from(e.target.files || []);
    
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          // Crear canvas para agregar timestamp
          const canvas = canvasRef.current;
          canvas.width = img.width;
          canvas.height = img.height;
          
          const ctx = canvas.getContext('2d');
          
          // Dibujar imagen
          ctx.drawImage(img, 0, 0);
          
          // Agregar timestamp
          const ahora = new Date();
          const fecha = ahora.toLocaleDateString('es-MX', { 
            day: '2-digit', 
            month: '2-digit', 
            year: 'numeric' 
          });
          const hora = ahora.toLocaleTimeString('es-MX', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit',
            hour12: false
          });
          const timestamp = `${fecha} ${hora}`;
          
          // Configurar estilo del timestamp
          const fontSize = Math.max(24, canvas.width * 0.04);
          ctx.font = `bold ${fontSize}px Arial`;
          
          const textWidth = ctx.measureText(timestamp).width;
          const padding = 20;
          const x = 15;
          const y = canvas.height - 15;
          
          // Fondo negro semi-transparente
          ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
          ctx.fillRect(x - 5, y - fontSize - 5, textWidth + padding, fontSize + 15);
          
          // Texto amarillo dorado
          ctx.fillStyle = '#FFD700';
          ctx.fillText(timestamp, x + 5, y);
          
          // Convertir canvas a blob y crear archivo
          canvas.toBlob((blob) => {
            if (blob) {
              const nuevoFile = new File([blob], `foto_${Date.now()}.jpg`, { 
                type: 'image/jpeg' 
              });
              setFotosTemp(prev => [...prev, nuevoFile]);
            }
          }, 'image/jpeg', 1.0);
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    });
    
    // Limpiar input pero NO cerrar el modo captura
    e.target.value = '';
  };

  const tomarOtraFoto = () => {
    inputRef.current?.click();
  };

  const guardarFotos = () => {
    fotosTemp.forEach(foto => onAgregarFoto(foto));
    setFotosTemp([]);
    setModoCaptura(false);
  };

  const cancelarCaptura = () => {
    setFotosTemp([]);
    setModoCaptura(false);
  };

  const eliminarFotoTemp = (idx) => {
    setFotosTemp(prev => prev.filter((_, i) => i !== idx));
  };

  const ampliarFoto = (foto) => {
    setFotoAmpliada(foto);
  };

  const cerrarFoto = () => {
    setFotoAmpliada(null);
  };

  return (
    <div className="camara-fotos">
      <div className="camara-fotos__header">
        <span className="camara-fotos__titulo">📸 Fotos de ingreso del vehículo</span>
        <span className="camara-fotos__contador">{fotos.length} foto(s)</span>
      </div>

      {/* Input file oculto con captura de cámara */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        style={{ display: 'none' }}
        onChange={procesarFoto}
      />
      
      {/* Canvas oculto para procesar timestamps */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Modo captura: tomando fotos */}
      {modoCaptura ? (
        <div className="camara-fotos__modo-captura">
          <div className="camara-fotos__galeria-temp">
            {fotosTemp.map((foto, idx) => (
              <div key={idx} className="camara-fotos__foto-item">
                <img
                  src={URL.createObjectURL(foto)}
                  alt={`Foto temporal ${idx + 1}`}
                  className="camara-fotos__miniatura"
                  onClick={() => ampliarFoto(foto)}
                />
                <button
                  type="button"
                  className="camara-fotos__eliminar"
                  onClick={(e) => {
                    e.stopPropagation();
                    eliminarFotoTemp(idx);
                  }}
                  title="Eliminar foto"
                >
                  ✕
                </button>
                <span className="camara-fotos__numero">{idx + 1}</span>
              </div>
            ))}
          </div>

          <div className="camara-fotos__controles">
            <button 
              type="button" 
              className="btn-camara btn-camara--tomar" 
              onClick={tomarOtraFoto}
            >
              📷 Tomar Otra Foto
            </button>
            
            {fotosTemp.length > 0 && (
              <>
                <button 
                  type="button" 
                  className="btn-camara btn-camara--guardar" 
                  onClick={guardarFotos}
                >
                  ✓ Guardar {fotosTemp.length} Foto(s)
                </button>
                <button 
                  type="button" 
                  className="btn-camara btn-camara--cancelar" 
                  onClick={cancelarCaptura}
                >
                  ✕ Cancelar
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Modo normal: botón para iniciar captura */
        <button 
          type="button" 
          className="btn-camara btn-camara--iniciar" 
          onClick={abrirCamara}
        >
          📷 Tomar Fotos
        </button>
      )}

      {/* Galería de fotos guardadas */}
      {fotos.length > 0 && (
        <div className="camara-fotos__galeria">
          {fotos.map((foto, idx) => (
            <div key={idx} className="camara-fotos__foto-item">
              <img
                src={foto.url || URL.createObjectURL(foto)}
                alt={`Foto ${idx + 1}`}
                className="camara-fotos__miniatura"
                onClick={() => ampliarFoto(foto)}
              />
              <button
                type="button"
                className="camara-fotos__eliminar"
                onClick={(e) => {
                  e.stopPropagation();
                  onEliminarFoto(idx);
                }}
                title="Eliminar foto"
              >
                ✕
              </button>
              <span className="camara-fotos__numero">{idx + 1}</span>
            </div>
          ))}
        </div>
      )}

      {fotos.length === 0 && !modoCaptura && (
        <p className="camara-fotos__hint">
          💡 Toma fotos del vehículo para documentar su estado al momento del ingreso.
        </p>
      )}

      {/* Modal lightbox para ampliar foto */}
      {fotoAmpliada && (
        <div className="lightbox" onClick={cerrarFoto}>
          <button className="lightbox__cerrar" onClick={cerrarFoto}>✕</button>
          <img 
            src={fotoAmpliada.url || URL.createObjectURL(fotoAmpliada)} 
            alt="Foto ampliada"
            className="lightbox__imagen"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
});

export default CamaraFotos;
