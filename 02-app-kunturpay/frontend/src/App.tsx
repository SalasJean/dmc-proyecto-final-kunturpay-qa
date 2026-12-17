import { useEffect, useState } from 'react';
import { apiFetch, generateIdempotencyKey } from './api.ts';
import type { AccountMe, QrResolved, TransferDto } from './api.ts';
import { RandomKeypad } from './components/RandomKeypad.tsx';
import { CameraQrScanner } from './components/CameraQrScanner.tsx';
import { Auth2FAModal } from './components/Auth2FAModal.tsx';
import { ReceiptModal } from './components/ReceiptModal.tsx';

type View = 'login' | 'register' | 'home' | 'p2p' | 'qr' | 'history';

const PENDING_KEY_STORAGE = 'kp_pending_idempotency_key';

export default function App() {
  const [platform, setPlatform] = useState<'ios' | 'android'>('ios');
  const [deviceId, setDeviceId] = useState<string>(() => localStorage.getItem('kp_device_id') ?? 'DEV-IOS-001');
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [view, setView] = useState<View>('login');
  const [token, setToken] = useState<string | null>(null);
  const [account, setAccount] = useState<AccountMe | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success' | 'warn'; text: string } | null>(null);

  // Login state (HU-00B)
  const [loginDni, setLoginDni] = useState('70000001');
  const [loginPin, setLoginPin] = useState('');

  // Register state (HU-00A)
  const [regDni, setRegDni] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regName, setRegName] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regOtpInput, setRegOtpInput] = useState('');
  const [regSimulatedOtp, setRegSimulatedOtp] = useState<string | null>(null);

  // P2P Transfer state (HU-01)
  const [p2pPhone, setP2pPhone] = useState('');
  const [resolvedRecipient, setResolvedRecipient] = useState<{
    phone_normalized: string;
    masked_name: string;
    wallets: string[];
  } | null>(null);
  const [selectedWallet, setSelectedWallet] = useState('');
  const [p2pAmount, setP2pAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // QR state (HU-02)
  const [resolvedQr, setResolvedQr] = useState<QrResolved | null>(null);
  const [qrAmount, setQrAmount] = useState('');

  // 2FA & Receipt modals
  const [pending2FA, setPending2FA] = useState<{
    channel: 'P2P_CELULAR' | 'QR_PRESENCIAL';
    amountPen: string;
    idempotencyKey: string;
  } | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<TransferDto | null>(null);

  // History state (HU-03C)
  const [history, setHistory] = useState<TransferDto[]>([]);

  // Deteccion de modo offline/online (TC-053: sin cola local)
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleChangeDevice = (nextDevice: string) => {
    setDeviceId(nextDevice);
    localStorage.setItem('kp_device_id', nextDevice);
    setPlatform(nextDevice.includes('AND') ? 'android' : 'ios');
  };

  const refreshAccount = async (authToken: string) => {
    const res = await apiFetch<AccountMe>('/v1/account/me', { token: authToken, deviceId });
    if (res.ok) setAccount(res.data);
  };

  const refreshHistory = async (authToken: string) => {
    const res = await apiFetch<{ movements: TransferDto[] }>('/v1/movements/history', { token: authToken, deviceId });
    if (res.ok) setHistory(res.data.movements);
  };

  // Recuperacion automatica de idempotency_key persistido tras cierre inesperado (TC-006)
  const checkPendingIdempotencyRecovery = async (authToken: string) => {
    const savedKey = localStorage.getItem(PENDING_KEY_STORAGE);
    if (!savedKey) return;
    const res = await apiFetch<TransferDto>(`/v1/transfers/${savedKey}`, { token: authToken, deviceId });
    if (res.ok) {
      setActiveReceipt(res.data);
      if (res.data.status !== 'PENDIENTE_VERIFICACION') {
        localStorage.removeItem(PENDING_KEY_STORAGE);
      }
    }
  };

  const handleLogin = async () => {
    setFeedback(null);
    const res = await apiFetch<{ access_token: string }>('/v1/auth/login', {
      method: 'POST',
      deviceId,
      body: { dni: loginDni.trim(), pin: loginPin },
    });
    if (!res.ok) {
      setLoginPin('');
      setFeedback({ kind: 'error', text: `[${res.error.error_code}] ${res.error.message}` });
      return;
    }
    setToken(res.data.access_token);
    setLoginPin('');
    setView('home');
    await refreshAccount(res.data.access_token);
    await refreshHistory(res.data.access_token);
    await checkPendingIdempotencyRecovery(res.data.access_token);
  };

  const handleLogout = async () => {
    if (token) {
      await apiFetch('/v1/auth/logout', { method: 'POST', token, deviceId });
    }
    setToken(null);
    setAccount(null);
    setHistory([]);
    setResolvedRecipient(null);
    setResolvedQr(null);
    setActiveReceipt(null);
    setFeedback(null);
    setView('login');
  };

  const handleRequestRegOtp = async () => {
    setFeedback(null);
    const res = await apiFetch<{ simulated_otp_pwa: string }>('/v1/auth/otp/request', {
      method: 'POST',
      deviceId,
      body: { key: regPhone },
    });
    if (!res.ok) {
      setFeedback({ kind: 'error', text: `[${res.error.error_code}] ${res.error.message}` });
      return;
    }
    setRegSimulatedOtp(res.data.simulated_otp_pwa);
  };

  const handleRegister = async () => {
    setFeedback(null);
    const res = await apiFetch<{ dni: string; phone_normalized: string }>('/v1/auth/register', {
      method: 'POST',
      deviceId,
      body: {
        dni: regDni.trim(),
        phone_input: regPhone.trim(),
        full_name: regName.trim(),
        pin: regPin.trim(),
        otp_code: regOtpInput.trim(),
      },
    });
    if (!res.ok) {
      setFeedback({ kind: 'error', text: `[${res.error.error_code}] ${res.error.message}` });
      return;
    }
    setLoginDni(res.data.dni);
    setFeedback({
      kind: 'success',
      text: `Cuenta creada para ${res.data.phone_normalized} y vinculada a ${deviceId}. Inicia sesion ahora.`,
    });
    setRegSimulatedOtp(null);
    setView('login');
  };

  const handleResolvePhone = async () => {
    setFeedback(null);
    setResolvedRecipient(null);
    const res = await apiFetch<{ phone_normalized: string; masked_name: string; wallets: string[] }>(
      '/v1/directories/resolve',
      { method: 'POST', token, deviceId, body: { phone_input: p2pPhone } },
    );
    if (!res.ok) {
      setFeedback({ kind: 'error', text: `[${res.error.error_code}] ${res.error.message}` });
      return;
    }
    setResolvedRecipient(res.data);
    setSelectedWallet(res.data.wallets[0] ?? 'KunturPay');
  };

  const handleScanQr = async (qrPayload: string) => {
    setFeedback(null);
    setResolvedQr(null);
    const res = await apiFetch<QrResolved>('/v1/qr/resolve', {
      method: 'POST',
      token,
      deviceId,
      body: { qr_payload: qrPayload, capture_source: 'CAMERA_LIVE' },
    });
    if (!res.ok) {
      setFeedback({ kind: 'error', text: `[${res.error.error_code}] ${res.error.message}` });
      return;
    }
    setResolvedQr(res.data);
    setQrAmount(res.data.amount_pen ?? '');
  };

  const executeTransfer = async (params: {
    channel: 'P2P_CELULAR' | 'QR_PRESENCIAL';
    amountPen: string;
    idempotencyKey: string;
    auth2fa?: { method: 'BIOMETRIA' | 'OTP'; token: string };
  }) => {
    if (!isOnline) {
      setFeedback({ kind: 'warn', text: 'Sin conexion a internet. No se encolan pagos offline.' });
      return;
    }
    setIsSubmitting(true);
    setFeedback(null);
    localStorage.setItem(PENDING_KEY_STORAGE, params.idempotencyKey);

    try {
      const res = await apiFetch<TransferDto>('/v1/transfers', {
        method: 'POST',
        token,
        deviceId,
        idempotencyKey: params.idempotencyKey,
        body: {
          channel: params.channel,
          recipient_phone: params.channel === 'P2P_CELULAR' ? resolvedRecipient?.phone_normalized : undefined,
          destination_wallet: params.channel === 'P2P_CELULAR' ? selectedWallet : 'QR-EMVCo',
          qr_id: params.channel === 'QR_PRESENCIAL' ? resolvedQr?.qr_id : undefined,
          amount_pen: params.amountPen,
          auth_2fa_method: params.auth2fa?.method,
          auth_2fa_token: params.auth2fa?.token,
        },
      });
      if (!res.ok) {
        localStorage.removeItem(PENDING_KEY_STORAGE);
        setFeedback({ kind: 'error', text: `[${res.error.error_code}] ${res.error.message}` });
        return;
      }
      if (res.data.status !== 'PENDIENTE_VERIFICACION') {
        localStorage.removeItem(PENDING_KEY_STORAGE);
      }
      setActiveReceipt(res.data);
      setP2pAmount('');
      setResolvedQr(null);
      setQrAmount('');
      if (token) {
        await refreshAccount(token);
        await refreshHistory(token);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const initiateTransfer = (channel: 'P2P_CELULAR' | 'QR_PRESENCIAL') => {
    const amountRaw = (channel === 'P2P_CELULAR' ? p2pAmount : qrAmount).trim();
    const numeric = Number(amountRaw);
    const idempotencyKey = generateIdempotencyKey();

    // CC-01: >= S/ 300.00 dispara modal de autenticacion reforzada (biometria o fallback OTP)
    if (!Number.isNaN(numeric) && numeric >= 300) {
      setPending2FA({ channel, amountPen: amountRaw, idempotencyKey });
      return;
    }
    void executeTransfer({ channel, amountPen: amountRaw, idempotencyKey });
  };

  return (
    <div className="simulator-stage">
      {/* Barra de simulacion de dispositivo movil real iOS 15+ / Android */}
      <div className="sim-toolbar" data-testid="device-simulator-bar">
        <span>Entorno Movil PWA:</span>
        <select
          aria-label="Seleccionar dispositivo simulado"
          data-testid="select-device-id"
          value={deviceId}
          onChange={(e) => handleChangeDevice(e.target.value)}
        >
          <option value="DEV-IOS-001">iPhone iOS 15+ (DEV-IOS-001)</option>
          <option value="DEV-AND-002">Android 14 (DEV-AND-002 — 2do Equipo)</option>
          <option value="DEV-IOS-003">iPhone Nuevo Registro (DEV-IOS-003)</option>
          <option value="DEV-AND-004">Android Sin Biometria (DEV-AND-004)</option>
        </select>
        <button
          type="button"
          data-testid="toggle-platform-os"
          onClick={() => setPlatform((p) => (p === 'ios' ? 'android' : 'ios'))}
        >
          Frame: {platform === 'ios' ? 'iOS 15+' : 'Android'}
        </button>
        <span data-testid="network-indicator" style={{ color: isOnline ? '#6ee7b7' : '#fca5a5', fontWeight: 700 }}>
          {isOnline ? '● Online 4G/WiFi' : '● Offline (Modo Avion)'}
        </span>
      </div>

      <div className={`phone-frame ${platform}`} data-testid="mobile-phone-frame">
        <div className="status-bar">
          <span>{account?.server_time_utc5.slice(11, 16) ?? '18:30'}</span>
          {platform === 'ios' ? <div className="dynamic-island" /> : <span>KunturPay PWA</span>}
          <span>5G 100%</span>
        </div>

        <div className="phone-content">
          <div className="brand-header">
            <div className="brand-logo">
              <span className="brand-badge">K</span>
              <span>KunturPay</span>
            </div>
            {token && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: 'auto', padding: '6px 12px', fontSize: 12 }}
                data-testid="btn-logout"
                onClick={() => void handleLogout()}
              >
                Salir
              </button>
            )}
          </div>

          {!isOnline && (
            <div className="alert alert-warn" data-testid="offline-banner">
              Sin conexion a internet. Los pagos quedan bloqueados (no se encolan operaciones offline).
            </div>
          )}

          {feedback && (
            <div className={`alert alert-${feedback.kind}`} data-testid="app-feedback">
              {feedback.text}
            </div>
          )}

          {/* ================= VISTA LOGIN (HU-00B) ================= */}
          {view === 'login' && (
            <div className="card" data-testid="view-login">
              <h2 style={{ margin: '0 0 10px', fontSize: 18 }}>Iniciar Sesion Segura</h2>
              <div className="field">
                <label htmlFor="login-dni">DNI (8 digitos)</label>
                <input
                  id="login-dni"
                  data-testid="input-login-dni"
                  maxLength={8}
                  value={loginDni}
                  onChange={(e) => setLoginDni(e.target.value)}
                />
              </div>

              <RandomKeypad pin={loginPin} onChange={setLoginPin} inactivitySeconds={120} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="btn-login-submit"
                  disabled={loginPin.length !== 6 || !isOnline}
                  onClick={() => void handleLogin()}
                >
                  Ingresar a KunturPay
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  data-testid="btn-go-register"
                  onClick={() => {
                    setFeedback(null);
                    setView('register');
                  }}
                >
                  Crear cuenta nueva (Registro Oficial)
                </button>
              </div>
            </div>
          )}

          {/* ================= VISTA REGISTRO OFICIAL (HU-00A) ================= */}
          {view === 'register' && (
            <div className="card" data-testid="view-register">
              <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>Registro Oficial KunturPay</h2>
              <div className="field">
                <label htmlFor="reg-dni">DNI (8 digitos)</label>
                <input
                  id="reg-dni"
                  data-testid="input-reg-dni"
                  maxLength={8}
                  placeholder="71234568"
                  value={regDni}
                  onChange={(e) => setRegDni(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="reg-phone">Celular (+51 o 9XXXXXXXX)</label>
                <input
                  id="reg-phone"
                  data-testid="input-reg-phone"
                  placeholder="900000010"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="reg-name">Nombre Completo (ingreso manual)</label>
                <input
                  id="reg-name"
                  data-testid="input-reg-name"
                  placeholder="José Ñaupari O'Connor"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="reg-pin">Crea tu clave de 6 digitos</label>
                <input
                  id="reg-pin"
                  type="password"
                  data-testid="input-reg-pin"
                  maxLength={6}
                  placeholder="482910"
                  value={regPin}
                  onChange={(e) => setRegPin(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                style={{ marginBottom: 10 }}
                data-testid="btn-reg-send-otp"
                onClick={() => void handleRequestRegOtp()}
              >
                Enviar SMS de confirmacion (Simulado PWA)
              </button>

              {regSimulatedOtp && (
                <div className="alert alert-success" style={{ marginBottom: 10 }} data-testid="banner-reg-otp">
                  SMS Simulado PWA: tu codigo de confirmacion es <strong>{regSimulatedOtp}</strong> (60s)
                </div>
              )}

              <div className="field">
                <label htmlFor="reg-otp">Codigo OTP de confirmacion (6 digitos)</label>
                <input
                  id="reg-otp"
                  data-testid="input-reg-otp"
                  maxLength={6}
                  placeholder="654321"
                  value={regOtpInput}
                  onChange={(e) => setRegOtpInput(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="btn-reg-submit"
                  onClick={() => void handleRegister()}
                >
                  Confirmar Registro y Vincular Dispositivo
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  data-testid="btn-back-login"
                  onClick={() => setView('login')}
                >
                  Volver a Login
                </button>
              </div>
            </div>
          )}

          {/* ================= VISTA HOME ================= */}
          {view === 'home' && account && (
            <div data-testid="view-home" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="balance-card">
                <div style={{ fontSize: 12, opacity: 0.9 }}>Hola, {account.masked_name}</div>
                <div className="balance-amount" data-testid="home-balance">
                  S/ {account.available_balance_pen}
                </div>
                <div style={{ fontSize: 12, opacity: 0.9 }}>
                  Retenido: S/ {account.retained_balance_pen} · Cupo diario: S/ {account.daily_consumed_pen} / S/{' '}
                  {account.daily_limit_pen}
                </div>
                <div style={{ fontSize: 11, opacity: 0.8, marginTop: 4 }}>
                  Dispositivo vinculado: {account.device_id} · Pagos/hora: {account.hourly_payments_count}/
                  {account.hourly_payments_limit}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="home-go-p2p"
                  onClick={() => {
                    setFeedback(null);
                    setView('p2p');
                  }}
                >
                  Enviar por Celular
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  data-testid="home-go-qr"
                  onClick={() => {
                    setFeedback(null);
                    setView('qr');
                  }}
                >
                  Pagar con QR
                </button>
              </div>
            </div>
          )}

          {/* ================= VISTA P2P CELULAR (HU-01) ================= */}
          {view === 'p2p' && account && (
            <div className="card" data-testid="view-p2p">
              <h2 style={{ margin: '0 0 10px', fontSize: 17 }}>Transferencia P2P por Celular</h2>
              <div className="field">
                <label htmlFor="p2p-phone">Numero de celular (+51 o 9XXXXXXXX)</label>
                <input
                  id="p2p-phone"
                  data-testid="input-p2p-phone"
                  placeholder="+51 900 000 002"
                  value={p2pPhone}
                  onChange={(e) => setP2pPhone(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  data-testid="btn-resolve-phone"
                  onClick={() => void handleResolvePhone()}
                >
                  Buscar en Directorio Interoperable
                </button>
              </div>

              {resolvedRecipient && (
                <div style={{ marginTop: 12 }} data-testid="p2p-recipient-card">
                  <div className="alert alert-success" style={{ marginBottom: 10 }}>
                    Titular: <strong data-testid="p2p-masked-name">{resolvedRecipient.masked_name}</strong> (
                    {resolvedRecipient.phone_normalized})
                  </div>
                  <div className="field">
                    <label htmlFor="p2p-wallet">Billetera destino</label>
                    <select
                      id="p2p-wallet"
                      data-testid="select-p2p-wallet"
                      value={selectedWallet}
                      onChange={(e) => setSelectedWallet(e.target.value)}
                    >
                      {resolvedRecipient.wallets.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="p2p-amount">Monto en Soles (S/ 1.00 a S/ 500.00)</label>
                    <input
                      id="p2p-amount"
                      data-testid="input-p2p-amount"
                      placeholder="120.00"
                      value={p2pAmount}
                      onChange={(e) => setP2pAmount(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    data-testid="btn-send-money"
                    disabled={isSubmitting || !isOnline || !p2pAmount.trim()}
                    onClick={() => initiateTransfer('P2P_CELULAR')}
                  >
                    {isSubmitting ? 'Procesando...' : 'Enviar plata'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================= VISTA PAGO QR PRESENCIAL (HU-02 / CC-02) ================= */}
          {view === 'qr' && account && (
            <div data-testid="view-qr" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <CameraQrScanner
                onScanPayload={(p) => void handleScanQr(p)}
                onGoToPhoneTransfer={() => setView('p2p')}
              />

              {resolvedQr && (
                <div className="card" data-testid="qr-confirm-card">
                  <div className="alert alert-success" style={{ marginBottom: 10 }}>
                    Comercio: <strong data-testid="qr-merchant-name">{resolvedQr.merchant_name}</strong> (
                    {resolvedQr.qr_type})
                  </div>
                  <div className="field">
                    <label htmlFor="qr-amount">
                      Monto a pagar ({resolvedQr.amount_readonly ? 'Solo lectura — QR Dinamico' : 'Editable — QR Estatico'})
                    </label>
                    <input
                      id="qr-amount"
                      data-testid="input-qr-amount"
                      readOnly={resolvedQr.amount_readonly}
                      value={qrAmount}
                      onChange={(e) => {
                        if (!resolvedQr.amount_readonly) setQrAmount(e.target.value);
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    data-testid="btn-confirm-qr-pay"
                    disabled={isSubmitting || !isOnline || !qrAmount.trim()}
                    onClick={() => initiateTransfer('QR_PRESENCIAL')}
                  >
                    {isSubmitting ? 'Procesando...' : 'Confirmar pago QR'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================= VISTA HISTORIAL 30 DIAS (HU-03C) ================= */}
          {view === 'history' && account && (
            <div className="card" data-testid="view-history">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ fontSize: 16 }}>Historial (Ultimos 30 dias)</strong>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: 'auto', padding: '4px 10px', fontSize: 11 }}
                  data-testid="btn-refresh-history"
                  onClick={() => token && void refreshHistory(token)}
                >
                  Actualizar
                </button>
              </div>
              {history.length === 0 ? (
                <div style={{ fontSize: 13, color: '#a5b4fc' }}>Sin movimientos en los ultimos 30 dias.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {history.map((m) => (
                    <div
                      key={m.idempotency_key}
                      className="card"
                      style={{ padding: 10, cursor: 'pointer' }}
                      data-testid={`history-item-${m.operation_code}`}
                      onClick={() => setActiveReceipt(m)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{m.recipient_display}</strong>
                        <strong>S/ {m.amount_pen}</strong>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 4,
                          fontSize: 11,
                        }}
                      >
                        <span style={{ color: '#a5b4fc' }}>
                          Op {m.operation_code} · {m.timestamp_utc5.slice(0, 16).replace('T', ' ')}
                        </span>
                        <span className={`badge badge-${m.status}`}>{m.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Barra de navegacion inferior movil */}
        {token && (
          <nav className="bottom-nav" data-testid="bottom-nav">
            <button
              type="button"
              className={`nav-item ${view === 'home' ? 'active' : ''}`}
              data-testid="nav-home"
              onClick={() => setView('home')}
            >
              Inicio
            </button>
            <button
              type="button"
              className={`nav-item ${view === 'p2p' ? 'active' : ''}`}
              data-testid="nav-p2p"
              onClick={() => setView('p2p')}
            >
              Celular
            </button>
            <button
              type="button"
              className={`nav-item ${view === 'qr' ? 'active' : ''}`}
              data-testid="nav-qr"
              onClick={() => setView('qr')}
            >
              Pagar QR
            </button>
            <button
              type="button"
              className={`nav-item ${view === 'history' ? 'active' : ''}`}
              data-testid="nav-history"
              onClick={() => {
                if (token) void refreshHistory(token);
                setView('history');
              }}
            >
              Historial
            </button>
          </nav>
        )}

        {/* Modal 2FA (>= S/ 300.00) */}
        {pending2FA && account && (
          <Auth2FAModal
            amountPen={pending2FA.amountPen}
            biometryAvailable={account.biometry_available}
            userId={account.user_id}
            deviceId={deviceId}
            onConfirm={(method, authToken) => {
              const req = pending2FA;
              setPending2FA(null);
              void executeTransfer({
                channel: req.channel,
                amountPen: req.amountPen,
                idempotencyKey: req.idempotencyKey,
                auth2fa: { method, token: authToken },
              });
            }}
            onCancel={() => setPending2FA(null)}
          />
        )}

        {/* Modal Constancia + Compartir WhatsApp/Correo en todos los estados */}
        {activeReceipt && <ReceiptModal transfer={activeReceipt} onClose={() => setActiveReceipt(null)} />}
      </div>
    </div>
  );
}
