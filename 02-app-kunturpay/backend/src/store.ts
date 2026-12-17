import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID, createHash } from 'node:crypto';
import type {
  NotificationEvent,
  QrRecord,
  SessionRecord,
  TransferRecord,
  UserAccount,
  WalletName,
} from './types.ts';
import { CONFIG } from './config.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const DATASET_PATH = join(
  __dirname,
  '..',
  '..',
  '..',
  '01-proyecto',
  '04-etapa-04-implementacion-ambiente-datos',
  '05-datasets-sinteticos-kunturpay.json',
);

export function penToCents(pen: string): number {
  const [whole, dec = '00'] = pen.split('.');
  return Number(whole) * 100 + Number(dec.padEnd(2, '0').slice(0, 2));
}

export function centsToPen(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function maskFullName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

export function normalizePhone(input: string): string | null {
  if (!input || /['";<>]|--|\bor\b/i.test(input)) return null;
  const cleaned = input.trim().replace(/[\s-]/g, '');
  const withoutPrefix = cleaned.startsWith('+51') ? cleaned.slice(3) : cleaned;
  return /^9\d{8}$/.test(withoutPrefix) ? withoutPrefix : null;
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export interface OtpRecord {
  code: string;
  key: string; // phone or user_id
  issued_at_ms: number;
  used: boolean;
}

class KunturPayStore {
  usersById = new Map<string, UserAccount>();
  usersByDni = new Map<string, UserAccount>();
  usersByPhone = new Map<string, UserAccount>();
  sessionsByToken = new Map<string, SessionRecord>();
  activeSessionByUserId = new Map<string, SessionRecord>();
  qrsById = new Map<string, QrRecord>();
  qrsByPayload = new Map<string, QrRecord>();
  transfersByKey = new Map<string, TransferRecord>();
  inFlightKeys = new Set<string>();
  notifications: NotificationEvent[] = [];
  otps = new Map<string, OtpRecord>();
  private opCounter = 48291000;
  private fixedClockMs: number | null = null;
  private clockOffsetMs = 0;
  private userLocks = new Map<string, Promise<unknown>>();

  constructor() {
    this.reset();
  }

  nowMs(): number {
    if (this.fixedClockMs !== null) return this.fixedClockMs;
    return Date.now() + this.clockOffsetMs;
  }

  setClockIso(iso: string): void {
    this.fixedClockMs = new Date(iso).getTime();
    this.clockOffsetMs = 0;
  }

  advanceSeconds(seconds: number): void {
    if (this.fixedClockMs !== null) {
      this.fixedClockMs += seconds * 1000;
    } else {
      this.clockOffsetMs += seconds * 1000;
    }
  }

  resetClock(): void {
    this.fixedClockMs = null;
    this.clockOffsetMs = 0;
  }

  /** Peru (America/Lima) es UTC-5 fijo todo el anio */
  limaParts(ms = this.nowMs()): { day: string; iso: string } {
    const limaMs = ms - 5 * 3600 * 1000;
    const d = new Date(limaMs);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mi = String(d.getUTCMinutes()).padStart(2, '0');
    const ss = String(d.getUTCSeconds()).padStart(2, '0');
    return {
      day: `${yyyy}-${mm}-${dd}`,
      iso: `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}-05:00`,
    };
  }

  nextOperationCode(): string {
    this.opCounter += 1;
    return String(this.opCounter).padStart(8, '0').slice(-8);
  }

  /** Bloqueo pesimista por clave (emula SELECT ... FOR UPDATE por user_id) */
  async withLock<T>(lockKey: string, task: () => Promise<T>): Promise<T> {
    const prev = this.userLocks.get(lockKey) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((res) => {
      release = res;
    });
    const chain = prev.then(() => next);
    this.userLocks.set(lockKey, chain);
    await prev;
    try {
      return await task();
    } finally {
      release();
      if (this.userLocks.get(lockKey) === chain) {
        this.userLocks.delete(lockKey);
      }
    }
  }

  addUser(user: UserAccount): void {
    this.usersById.set(user.user_id, user);
    this.usersByDni.set(user.dni, user);
    this.usersByPhone.set(user.celular, user);
  }

  getDailyConsumedCents(userId: string, day = this.limaParts().day): number {
    let total = 0;
    for (const tx of this.transfersByKey.values()) {
      if (
        tx.user_id === userId &&
        tx.lima_day === day &&
        (tx.status === 'EXITOSA' || tx.status === 'PENDIENTE_VERIFICACION')
      ) {
        total += tx.amount_cents;
      }
    }
    return total;
  }

  getHourlyPaymentCount(userId: string, now = this.nowMs()): number {
    const cutoff = now - 3600 * 1000;
    let count = 0;
    for (const tx of this.transfersByKey.values()) {
      if (
        tx.user_id === userId &&
        tx.created_at_ms > cutoff &&
        (tx.status === 'EXITOSA' || tx.status === 'PENDIENTE_VERIFICACION')
      ) {
        count += 1;
      }
    }
    return count;
  }

  issueOtp(key: string, customCode?: string): OtpRecord {
    const rec: OtpRecord = {
      code: customCode ?? CONFIG.OTP_SANDBOX_CODE,
      key,
      issued_at_ms: this.nowMs(),
      used: false,
    };
    this.otps.set(key, rec);
    return rec;
  }

  verifyOtp(key: string, code: string): { ok: true } | { ok: false; code: 'OTP_INVALIDO' | 'OTP_EXPIRADO' } {
    const rec = this.otps.get(key);
    if (!rec) {
      if (code === CONFIG.OTP_SANDBOX_CODE) return { ok: true };
      return { ok: false, code: 'OTP_INVALIDO' };
    }
    const elapsedWholeSec = Math.floor((this.nowMs() - rec.issued_at_ms) / 1000);
    if (elapsedWholeSec > CONFIG.OTP_TTL_SECONDS) {
      return { ok: false, code: 'OTP_EXPIRADO' };
    }
    if (rec.used || rec.code !== code) {
      return { ok: false, code: 'OTP_INVALIDO' };
    }
    rec.used = true;
    return { ok: true };
  }

  recordNotifications(tx: TransferRecord, sender: UserAccount, notifProfile?: string): void {
    const failed = notifProfile === 'PROVIDER_503';
    const status = failed ? 'QUEUED_RETRY' : 'SENT';
    const roles: Array<'EMISOR' | 'RECEPTOR'> = ['EMISOR', 'RECEPTOR'];
    const channels: Array<'PUSH' | 'EMAIL'> = ['PUSH', 'EMAIL'];
    for (const role of roles) {
      for (const channel of channels) {
        this.notifications.push({
          id: randomUUID(),
          operation_code: tx.operation_code,
          channel,
          recipient_role: role,
          status,
          masked_target: role === 'EMISOR' ? sender.nombre_enmascarado : tx.recipient_display,
          timestamp_utc5: tx.timestamp_utc5,
        });
      }
    }
  }

  reset(): void {
    this.usersById.clear();
    this.usersByDni.clear();
    this.usersByPhone.clear();
    this.sessionsByToken.clear();
    this.activeSessionByUserId.clear();
    this.qrsById.clear();
    this.qrsByPayload.clear();
    this.transfersByKey.clear();
    this.inFlightKeys.clear();
    this.notifications = [];
    this.otps.clear();
    this.opCounter = 48291000;
    this.resetClock();

    const raw = JSON.parse(readFileSync(DATASET_PATH, 'utf8')) as {
      usuarios_sinteticos: Array<{
        user_id: string;
        dni: string;
        celular: string;
        nombre_completo: string;
        nombre_enmascarado: string;
        correo: string;
        device_id_autorizado: string;
        pin_qa: string;
        saldo_pen: string;
        acumulado_diario_pen: string;
        biometria_disponible: boolean;
        billeteras_interoperables?: WalletName[];
        estado: 'ACTIVO' | 'BLOQUEADO';
      }>;
      qr_emvco_fixtures: Array<{
        qr_id: string;
        tipo: 'ESTATICO' | 'DINAMICO' | 'NEGATIVO_OWASP';
        comercio: string;
        monto_pen: string | null;
        moneda_iso: string;
        estado_inicial: 'ACTIVO' | 'USADO' | 'VENCIDO' | 'INVALIDO';
        payload_emvco: string;
      }>;
    };

    for (const u of raw.usuarios_sinteticos) {
      this.addUser({
        user_id: u.user_id,
        dni: u.dni,
        celular: u.celular,
        nombre_completo: u.nombre_completo,
        nombre_enmascarado: u.nombre_enmascarado,
        correo: u.correo,
        device_id_autorizado: u.device_id_autorizado,
        pin: u.pin_qa,
        saldo_cents: penToCents(u.saldo_pen),
        saldo_retenido_cents: 0,
        biometria_disponible: u.biometria_disponible,
        billeteras_interoperables: u.billeteras_interoperables ?? ['KunturPay'],
        estado: u.estado,
        failed_auth_attempts: 0,
        locked_until_ms: null,
        failed_2fa_attempts: 0,
        ops_locked_until_ms: null,
      });

      // Si el usuario tiene acumulado diario inicial (ej. usr_003 con S/ 1,500.00), sembrarlo siempre en el dia Lima actual
      const initialDaily = penToCents(u.acumulado_diario_pen);
      if (initialDaily > 0) {
        const todayLima = this.limaParts().day;
        const seedIso = `${todayLima}T00:01:00-05:00`;
        const seedMs = new Date(seedIso).getTime();
        const key = randomUUID();
        this.transfersByKey.set(key, {
          operation_code: this.nextOperationCode(),
          idempotency_key: key,
          payload_hash: sha256(`seed:${u.user_id}`),
          user_id: u.user_id,
          device_id: u.device_id_autorizado,
          channel: 'P2P_CELULAR',
          recipient_phone: '900000002',
          recipient_display: 'Cesar M.',
          destination_wallet: 'Plin',
          qr_id: null,
          amount_cents: initialDaily,
          status: 'EXITOSA',
          created_at_ms: seedMs,
          lima_day: todayLima,
          timestamp_utc5: seedIso,
          shareable_receipt: true,
        });
      }
    }

    for (const q of raw.qr_emvco_fixtures) {
      const rec: QrRecord = {
        qr_id: q.qr_id,
        tipo: q.tipo,
        comercio: q.comercio,
        monto_cents: q.monto_pen ? penToCents(q.monto_pen) : null,
        moneda_iso: q.moneda_iso,
        estado: q.estado_inicial,
        payload_emvco: q.payload_emvco,
      };
      this.qrsById.set(rec.qr_id, rec);
      this.qrsByPayload.set(rec.payload_emvco, rec);
    }
  }
}

export const store = new KunturPayStore();
