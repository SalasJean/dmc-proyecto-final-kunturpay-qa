import { useEffect, useState } from 'react';
import { apiFetch } from '../api.ts';

interface Auth2FAModalProps {
  amountPen: string;
  biometryAvailable: boolean;
  userId: string;
  deviceId: string;
  onConfirm: (method: 'BIOMETRIA' | 'OTP', token: string) => void;
  onCancel: () => void;
}

/**
 * RF-04 / CC-01: Autenticacion reforzada obligatoria >= S/ 300.00.
 * Si el dispositivo no tiene biometria configurada, deriva directamente a OTP (6 digitos, 60s).
 */
export function Auth2FAModal({
  amountPen,
  biometryAvailable,
  userId,
  deviceId,
  onConfirm,
  onCancel,
}: Auth2FAModalProps) {
  const [mode, setMode] = useState<'BIOMETRIA' | 'OTP'>(biometryAvailable ? 'BIOMETRIA' : 'OTP');
  const [otpInput, setOtpInput] = useState('');
  const [simulatedOtp, setSimulatedOtp] = useState<string | null>(null);
  const [otpSeconds, setOtpSeconds] = useState(60);

  const requestOtp = async () => {
    const res = await apiFetch<{ simulated_otp_pwa: string; ttl_seconds: number }>('/v1/auth/otp/request', {
      method: 'POST',
      deviceId,
      body: { key: userId },
    });
    if (res.ok) {
      setSimulatedOtp(res.data.simulated_otp_pwa);
      setOtpSeconds(res.data.ttl_seconds);
    }
  };

  useEffect(() => {
    if (mode === 'OTP' && !simulatedOtp) {
      void requestOtp();
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== 'OTP' || !simulatedOtp) return;
    const t = window.setInterval(() => setOtpSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [mode, simulatedOtp]);

  return (
    <div className="modal-overlay" data-testid="modal-2fa">
      <div className="modal-box">
        <div style={{ fontWeight: 800, fontSize: 16 }}>Seguridad Reforzada (&gt;= S/ 300.00)</div>
        <div style={{ fontSize: 13, color: '#a5b4fc' }}>
          Estas confirmando una operacion por <strong>S/ {amountPen}</strong>.
        </div>

        {mode === 'BIOMETRIA' ? (
          <div data-testid="panel-2fa-biometria" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="alert alert-warn">Valida con FaceID / Huella Digital para continuar.</div>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="btn-2fa-bio-approve"
              onClick={() => onConfirm('BIOMETRIA', 'BIOMETRIC_OK')}
            >
              Aprobar con Biometria
            </button>
            <button
              type="button"
              className="btn btn-danger"
              data-testid="btn-2fa-bio-fail"
              onClick={() => onConfirm('BIOMETRIA', 'BIOMETRIC_FAIL')}
            >
              Simular fallo biometrico
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              data-testid="btn-2fa-switch-otp"
              onClick={() => setMode('OTP')}
            >
              Usar codigo OTP (6 digitos)
            </button>
          </div>
        ) : (
          <div data-testid="panel-2fa-otp" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="alert alert-success" data-testid="banner-2fa-otp-simulado">
              SMS Simulado PWA: tu codigo OTP es <strong>{simulatedOtp ?? '...'}</strong> (vigencia: {otpSeconds}s)
            </div>
            <div className="field">
              <label htmlFor="otp-2fa">Ingresa codigo OTP (6 digitos)</label>
              <input
                id="otp-2fa"
                data-testid="input-2fa-otp"
                maxLength={6}
                placeholder="654321"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="btn-2fa-otp-confirm"
              disabled={otpInput.length !== 6}
              onClick={() => onConfirm('OTP', otpInput)}
            >
              Validar OTP y confirmar pago
            </button>
          </div>
        )}

        <button type="button" className="btn btn-secondary" data-testid="btn-2fa-cancel" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
