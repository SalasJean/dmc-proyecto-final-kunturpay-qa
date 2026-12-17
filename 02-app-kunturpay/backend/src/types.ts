export type TransferStatus =
  | 'INICIADA'
  | 'EXITOSA'
  | 'PENDIENTE_VERIFICACION'
  | 'REVERSADA'
  | 'FALLIDA';

export type WalletName = 'KunturPay' | 'Yape' | 'Plin' | 'CajaMunicipal';

export interface UserAccount {
  user_id: string;
  dni: string;
  celular: string;
  nombre_completo: string;
  nombre_enmascarado: string;
  correo: string;
  device_id_autorizado: string;
  pin: string;
  saldo_cents: number;
  saldo_retenido_cents: number;
  biometria_disponible: boolean;
  billeteras_interoperables: WalletName[];
  estado: 'ACTIVO' | 'BLOQUEADO';
  failed_auth_attempts: number;
  locked_until_ms: number | null;
  failed_2fa_attempts: number;
  ops_locked_until_ms: number | null;
}

export interface SessionRecord {
  token: string;
  user_id: string;
  device_id: string;
  created_at_ms: number;
  last_activity_ms: number;
}

export interface QrRecord {
  qr_id: string;
  tipo: 'ESTATICO' | 'DINAMICO' | 'NEGATIVO_OWASP';
  comercio: string;
  monto_cents: number | null;
  moneda_iso: string;
  estado: 'ACTIVO' | 'RESERVADO' | 'USADO' | 'VENCIDO' | 'BLOQUEADO' | 'INVALIDO';
  payload_emvco: string;
}

export interface TransferRecord {
  operation_code: string;
  idempotency_key: string;
  payload_hash: string;
  user_id: string;
  device_id: string;
  channel: 'P2P_CELULAR' | 'QR_PRESENCIAL';
  recipient_phone: string | null;
  recipient_display: string;
  destination_wallet: string;
  qr_id: string | null;
  amount_cents: number;
  status: TransferStatus;
  created_at_ms: number;
  lima_day: string; // YYYY-MM-DD in America/Lima
  timestamp_utc5: string;
  shareable_receipt: boolean;
}

export interface NotificationEvent {
  id: string;
  operation_code: string;
  channel: 'PUSH' | 'EMAIL';
  recipient_role: 'EMISOR' | 'RECEPTOR';
  status: 'SENT' | 'QUEUED_RETRY';
  masked_target: string;
  timestamp_utc5: string;
}
