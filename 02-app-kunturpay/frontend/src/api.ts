const API_BASE = '';

export interface ApiError {
  status: number;
  error_code: string;
  message: string;
  retry_after_seconds?: number;
}

export interface AccountMe {
  user_id: string;
  masked_name: string;
  phone_normalized: string;
  device_id: string;
  available_balance_pen: string;
  retained_balance_pen: string;
  daily_consumed_pen: string;
  daily_limit_pen: string;
  hourly_payments_count: number;
  hourly_payments_limit: number;
  biometry_available: boolean;
  server_time_utc5: string;
}

export interface TransferDto {
  operation_code: string;
  idempotency_key: string;
  status: 'INICIADA' | 'EXITOSA' | 'PENDIENTE_VERIFICACION' | 'REVERSADA' | 'FALLIDA';
  amount_pen: string;
  currency: string;
  channel: 'P2P_CELULAR' | 'QR_PRESENCIAL';
  recipient_display: string;
  destination_wallet: string;
  timestamp_utc5: string;
  shareable_receipt: boolean;
}

export interface QrResolved {
  qr_id: string;
  qr_type: 'ESTATICO' | 'DINAMICO';
  merchant_name: string;
  currency: string;
  amount_pen: string | null;
  amount_readonly: boolean;
  status: string;
}

function makeUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function generateIdempotencyKey(): string {
  return makeUuidV4();
}

export async function apiFetch<T>(
  path: string,
  options: {
    method?: string;
    token?: string | null;
    deviceId: string;
    idempotencyKey?: string;
    mockCceProfile?: string;
    body?: unknown;
  },
): Promise<{ ok: true; status: number; data: T } | { ok: false; error: ApiError }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Correlation-ID': makeUuidV4(),
    'X-Device-Id': options.deviceId,
  };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;
  if (options.mockCceProfile) headers['X-Mock-CCE-Profile'] = options.mockCceProfile;

  const res = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      error: {
        status: res.status,
        error_code: payload.error_code ?? 'HTTP_ERROR',
        message: payload.message ?? 'Error inesperado en el servidor.',
        retry_after_seconds: payload.retry_after_seconds,
      },
    };
  }
  return { ok: true, status: res.status, data: payload as T };
}
