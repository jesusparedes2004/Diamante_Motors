import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import './EscanerCodigoBarras.css';

export default function EscanerCodigoBarras({ onDetectado, onCerrar }) {
  const scannerRef = useRef(null);
  const [escaneando, setEscaneando] = useState(false);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner('scanner-container', {
      qrbox: {
        width: 250,
        height: 150,
      },
      fps: 10,
      formatsToSupport: [
        0,  // CODE_128
        1,  // CODE_39
        2,  // CODE_93
        3,  // CODABAR
        4,  // EAN_13
        5,  // EAN_8
        6,  // ITF
        7,  // UPC_A
        8,  // UPC_E
        13, // QR_CODE
      ],
      aspectRatio: 1.777778,
      showTorchButtonIfSupported: true,
      useBarCodeDetectorIfSupported: true,
    });

    scannerRef.current = scanner;

    const onScanSuccess = (decodedText) => {
      console.log('✅ Código detectado:', decodedText);
      scanner.clear();
      setEscaneando(false);
      onDetectado(decodedText);
    };

    const onScanError = (errorMessage) => {
      // No mostrar errores continuos de escaneo
      if (!errorMessage.includes('No code found')) {
        console.warn('⚠️ Error de escaneo:', errorMessage);
      }
    };

    scanner.render(onScanSuccess, onScanError);
    setEscaneando(true);

    return () => {
      if (scannerRef.current) {
        try {
          scanner.clear();
        } catch (err) {
          console.warn('Error al limpiar escáner:', err);
        }
      }
    };
  }, [onDetectado]);

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-container scanner-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">📷 Escanear Código de Barras</h2>
          <button className="modal-close" onClick={onCerrar}>✕</button>
        </div>

        <div className="modal-body">
          <div className="scanner-instructions">
            <p>📌 Coloca el código de barras dentro del cuadro</p>
            <p>💡 Asegúrate de tener buena iluminación</p>
          </div>

          <div id="scanner-container" style={{ width: '100%' }}></div>

          {escaneando && (
            <div className="scanner-status">
              <div className="spinner"></div>
              <p>Esperando código de barras...</p>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn-secundario" onClick={onCerrar}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
