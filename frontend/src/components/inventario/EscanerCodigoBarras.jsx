import { useEffect, useRef, useState } from 'react';
import Quagga from 'quagga';
import './EscanerCodigoBarras.css';

const EscanerCodigoBarras = ({ abierto, onCerrar, onDetectado }) => {
  const scannerRef = useRef(null);
  const [linternaEncendida, setLinternaEncendida] = useState(false);
  const videoTrackRef = useRef(null);

  useEffect(() => {
    if (!abierto) return;

    const iniciarScanner = () => {
      Quagga.init({
        inputStream: {
          name: 'Live',
          type: 'LiveStream',
          target: scannerRef.current,
          constraints: {
            facingMode: 'environment', // Cámara trasera
            aspectRatio: { min: 1, max: 2 }
          }
        },
        decoder: {
          readers: [
            'code_128_reader',
            'ean_reader',
            'ean_8_reader',
            'code_39_reader',
            'code_39_vin_reader',
            'codabar_reader',
            'upc_reader',
            'upc_e_reader'
          ],
          debug: {
            drawBoundingBox: true,
            showFrequency: false,
            drawScanline: true,
            showPattern: false
          }
        },
        locator: {
          patchSize: 'medium',
          halfSample: true
        },
        numOfWorkers: 2,
        frequency: 10,
        locate: true
      }, (err) => {
        if (err) {
          console.error('❌ Error al iniciar Quagga:', err);
          alert('No se pudo acceder a la cámara: ' + err.message);
          return;
        }
        console.log('✅ Quagga iniciado correctamente');
        Quagga.start();

        // Guardar referencia del video track para controlar linterna
        const videoElement = scannerRef.current.querySelector('video');
        if (videoElement && videoElement.srcObject) {
          const tracks = videoElement.srcObject.getVideoTracks();
          if (tracks.length > 0) {
            videoTrackRef.current = tracks[0];
          }
        }
      });

      Quagga.onDetected((result) => {
        const code = result.codeResult.code;
        console.log('✅ Código detectado:', code);
        console.log('📊 Formato:', result.codeResult.format);
        
        Quagga.stop();
        onDetectado(code);
        onCerrar();
      });
    };

    iniciarScanner();

    return () => {
      Quagga.stop();
      videoTrackRef.current = null;
    };
  }, [abierto, onDetectado, onCerrar]);

  const toggleLinterna = async () => {
    if (!videoTrackRef.current) {
      alert('No se puede controlar la linterna en este momento');
      return;
    }

    try {
      const capabilities = videoTrackRef.current.getCapabilities();
      
      if (capabilities.torch) {
        await videoTrackRef.current.applyConstraints({
          advanced: [{ torch: !linternaEncendida }]
        });
        setLinternaEncendida(!linternaEncendida);
        console.log('🔦 Linterna:', !linternaEncendida ? 'encendida' : 'apagada');
      } else {
        alert('Tu dispositivo no soporta control de linterna');
      }
    } catch (err) {
      console.error('Error al controlar linterna:', err);
      alert('No se pudo controlar la linterna');
    }
  };

  if (!abierto) return null;

  return (
    <div className="escaner-modal-overlay">
      <div className="escaner-modal">
        <div className="escaner-header">
          <h3>📷 Escanear Código de Barras</h3>
          <button className="btn-cerrar" onClick={onCerrar}>✕</button>
        </div>

        <div className="escaner-content">
          <div className="escaner-instrucciones">
            <p>📍 Coloca el código dentro del cuadro</p>
            <p>💡 Asegúrate de tener buena iluminación</p>
          </div>

          <div ref={scannerRef} className="scanner-container"></div>

          <div className="escaner-controles">
            <button 
              className={`btn-linterna ${linternaEncendida ? 'activa' : ''}`}
              onClick={toggleLinterna}
            >
              {linternaEncendida ? '🔦 Apagar Linterna' : '🔦 Encender Linterna'}
            </button>
          </div>
        </div>

        <div className="escaner-footer">
          <button className="btn-cancelar" onClick={onCerrar}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};

export default EscanerCodigoBarras;
