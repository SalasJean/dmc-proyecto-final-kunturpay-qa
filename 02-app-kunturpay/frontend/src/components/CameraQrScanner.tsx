import { useEffect, useState } from 'react';

interface CameraQrScannerProps {
  onScanPayload: (payload: string) => void;
  onGoToPhoneTransfer: () => void;
}

// QRs EMVCo validados con CRC-16/CCITT-FALSE para simulacion en vivo de camara QA (CERO carga de galeria CC-02)
const LIVE_CAMERA_TEST_QRS = [
  {
    label: 'QR Dinamico — Cafe Nandu (S/ 85.50 solo lectura)',
    payload: '00020101021226200016PE.CCE.KUNTURPAY520454115303604540585.505802PE5910Cafe Nandu6004LIMA63048E7E',
    testId: 'sim-qr-dynamic',
  },
  {
    label: 'QR Estatico — Bodega Sol (monto editable)',
    payload: '00020101021126200016PE.CCE.KUNTURPAY5204541153036045802PE5910Bodega Sol6004LIMA6304E9E7',
    testId: 'sim-qr-static',
  },
  {
    label: 'QR Corrupto — CRC invalido',
    payload: '00020101021226200016PE.CCE.KUNTURPAY520454115303604540550.005802PE5912Comercio CRC6004LIMA63040000',
    testId: 'sim-qr-bad-crc',
  },
  {
    label: 'QR Malicioso — URL Phishing',
    payload: 'https://phishing.test/steal-session',
    testId: 'sim-qr-phishing',
  },
];

/**
 * HU-02 / RF-02 [CC-02]: Solo camara presencial en vivo.
 * PROHIBIDO <input type="file"> o boton de galeria.
 */
export function CameraQrScanner({ onScanPayload, onGoToPhoneTransfer }: CameraQrScannerProps) {
  const [cameraPermission, setCameraPermission] = useState<'GRANTED' | 'DENIED'>('GRANTED');
  const [manualLivePayload, setManualLivePayload] = useState('');

  useEffect(() => {
    // Permite a Playwright o al usuario simular permiso de camara denegado (TC-046)
    const win = window as unknown as { __QA_CAMERA_DENIED__?: boolean };
    if (win.__QA_CAMERA_DENIED__) {
      setCameraPermission('DENIED');
    }
  }, []);

  if (cameraPermission === 'DENIED') {
    return (
      <div className="card" data-testid="camera-denied-panel">
        <div className="alert alert-warn" style={{ marginBottom: 12 }}>
          <strong>Permiso de camara denegado.</strong> Para pagar con QR presencial debes habilitar la camara en los
          Ajustes de tu dispositivo (por seguridad CC-02 no se permite subir QRs desde galeria).
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary"
            data-testid="btn-retry-camera"
            onClick={() => setCameraPermission('GRANTED')}
          >
            Habilitar camara y reintentar
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-testid="btn-fallback-phone-transfer"
            onClick={onGoToPhoneTransfer}
          >
            Pagar a distancia por numero de celular
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card" data-testid="camera-live-scanner">
      <div className="qr-viewfinder">
        <div style={{ fontSize: 13, fontWeight: 700, color: '#22d3ee', marginBottom: 4 }}>
          CAMARA EN VIVO ACTIVA (SOLO PRESENCIAL)
        </div>
        <div style={{ fontSize: 11, color: '#a5b4fc' }}>
          Apunta al codigo QR EMVCo del comercio o persona presente. Galeria deshabilitada por seguridad (CC-02).
        </div>
      </div>

      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ fontSize: 11, color: '#a5b4fc', fontWeight: 700 }}>
          Simulador de enfoque en camara (Entorno QA):
        </div>
        {LIVE_CAMERA_TEST_QRS.map((item) => (
          <button
            key={item.testId}
            type="button"
            className="btn btn-secondary"
            style={{ fontSize: 12, padding: '8px 10px', textAlign: 'left' }}
            data-testid={item.testId}
            onClick={() => onScanPayload(item.payload)}
          >
            {item.label}
          </button>
        ))}

        <div className="field" style={{ marginTop: 8 }}>
          <label htmlFor="live-qr-input">Payload capturado en vivo (stream camara QA)</label>
          <input
            id="live-qr-input"
            data-testid="live-qr-payload-input"
            placeholder="000201..."
            value={manualLivePayload}
            onChange={(e) => setManualLivePayload(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-primary"
            data-testid="btn-scan-live-payload"
            disabled={!manualLivePayload.trim()}
            onClick={() => onScanPayload(manualLivePayload.trim())}
          >
            Decodificar captura en vivo
          </button>
        </div>

        <button
          type="button"
          className="btn btn-danger"
          style={{ fontSize: 11, padding: '6px 10px' }}
          data-testid="btn-simulate-camera-denied"
          onClick={() => setCameraPermission('DENIED')}
        >
          Simular permiso de camara denegado
        </button>
      </div>
    </div>
  );
}
