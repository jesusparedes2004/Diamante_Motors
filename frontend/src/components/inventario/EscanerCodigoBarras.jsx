import React, { useState, useEffect, useRef } from 'react';
import Quagga from '@ericblade/quagga2';
import ResultadoEscaneo from '../refacciones/ResultadoEscaneo';
import { buscarRefaccionPorCodigoBarras } from '../../api/refacciones';
import './EscanerCodigoBarras.css';

const EscanerCodigoBarras = ({ onClose, onSelectRefaccion }) => {
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const [iniciando, setIniciando] = useState(true);
  const scannerRef = useRef(null);
  const procesandoRef = useRef(false);

  useEffect(() => {
    iniciarEscaner();

    return () => {
      // Limpiar al desmontar
      if (Quagga) {
        try {
          Quagga.stop();
        } catch (e) {
          console.log('Error al detener Quagga:', e);
        }
      }
    };
  }, []);

  const iniciarEscaner = () => {
    Quagga.init({
      inputStream: {
        type: 'LiveStream',
        target: scannerRef.current,
        constraints: {
          width: { min: 640, ideal: 1280, max: 1920 },
          height: { min: 480, ideal: 720, max: 1080 },
          facingMode: 'environment',
          aspectRatio: { min: 1, max: 2 }
        }
      },
      locator: {
        patchSize: 'medium',
        halfSample: true
      },
      numOfWorkers: navigator.hardwareConcurrency || 4,
      decoder: {
        readers: [
          'ean_reader',
          'ean_8_reader',
          'code_128_reader',
          'code_39_reader',
          'upc_reader',
          'upc_e_reader'
        ],
        multiple: false
      },
      locate: true
    }, (err) => {
      if (err) {
        console.error('Error al inicializar Quagga:', err);
        setError('No se pudo acceder a la cámara. Verifica los permisos.');
        setIniciando(false);
        return;
      }

      console.log('Quagga iniciado correctamente');
      setIniciando(false);
      Quagga.start();
    });

    Quagga.onDetected(handleDetection);
  };

  const handleDetection = async (result) => {
    if (procesandoRef.current) return;
    
    const code = result.codeResult.code;
    const confidence = result.codeResult.decodedCodes
      .reduce((sum, c) => sum + (c.error || 0), 0) / result.codeResult.decodedCodes.length;

    // Solo aceptar códigos con buena confianza
    if (confidence > 0.2) return;

    procesandoRef.current = true;

    // Vibrar al detectar
    if (navigator.vibrate) {
      navigator.vibrate(200);
    }

    console.log('Código detectado:', code);

    try {
      // Detener escáner temporalmente
      Quagga.stop();

      // Buscar en BD
      const response = await buscarRefaccionPorCodigoBarras(code);
      
      if (response.data.encontrado) {
        setResultado({
          encontrado: true,
          refaccion: response.data.refaccion,
          codigo: code
        });
      } else {
        setResultado({
          encontrado: false,
          codigo: code
        });
      }
    } catch (error) {
      console.error('Error al buscar código:', error);
      setError('Error al buscar el código en la base de datos');
      procesandoRef.current = false;
      // Reiniciar escáner si hubo error
      setTimeout(() => {
        iniciarEscaner();
      }, 1000);
    }
  };

  const handleCerrarResultado = () => {
    setResultado(null);
    procesandoRef.current = false;
    // Reiniciar escáner
    iniciarEscaner();
  };

  const handleSeleccionarRefaccion = (refaccion) => {
    Quagga.stop();
    onSelectRefaccion(refaccion);
    onClose();
  };

  const handleCancelar = () => {
    Quagga.stop();
    onClose();
  };

  return (
    <div className="escaner-modal">
      <div className="escaner-container">
        <div className="escaner-header">
          <h2>Escanear Código de Barras</h2>
          <button className="close-btn" onClick={handleCancelar}>✕</button>
        </div>

        <div className="escaner-content">
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {iniciando && !error && (
            <div className="loading-message">
              <div className="spinner"></div>
              <p>Iniciando cámara...</p>
            </div>
          )}

          <div 
            ref={scannerRef} 
            className="scanner-viewport"
            style={{ display: error ? 'none' : 'block' }}
          >
            <div className="scanner-overlay">
              <div className="scanner-frame"></div>
            </div>
          </div>

          {!error && !iniciando && (
            <div className="scanner-instructions">
              <p>📱 Centra el código de barras en el marco</p>
              <p>El escaneo es automático</p>
            </div>
          )}
        </div>

        <div className="escaner-actions">
          <button className="cancel-btn" onClick={handleCancelar}>
            Cancelar
          </button>
        </div>
      </div>

      {resultado && (
        <ResultadoEscaneo
          resultado={resultado}
          onClose={handleCerrarResultado}
          onSelectRefaccion={handleSeleccionarRefaccion}
        />
      )}
    </div>
  );
};

export default EscanerCodigoBarras;
