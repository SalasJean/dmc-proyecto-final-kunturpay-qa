import express from 'express';
import cors from 'cors';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, Response, NextFunction } from 'express';
import { CONFIG } from './config.ts';
import { hasSuspiciousXssOrUrl, parseEmvcoPayload } from './crc16.ts';
import { logSafe } from './logger.ts';
import { centsToPen, maskFullName, normalizePhone, penToCents, sha256, store } from './store.ts';
import type { SessionRecord, TransferRecord, UserAccount } from './types.ts';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface AuthLocals {
  user: UserAccount;
  session: SessionRecord;
  deviceId: string;
  correlationId: string;
}

function getCorrelationId(req: Request): string {
  return req.header('X-Correlation-ID') || randomUUID();
}

function sendError(
  res: Response,
  status: number,
  error_code: string,
  message: string,
  correlation_id: string,
  retry_after_seconds?: number,
) {
  return res.status(status).json({
    error_code,
    message,
    correlation_id,
    ...(retry_after_seconds !== undefined ? { retry_after_seconds } : {}),
  });
}

function toTransferDto(tx: TransferRecord) {
  return {
    operation_code: tx.operation_code,
    idempotency_key: tx.idempotency_key,
    status: tx.status,
    amount_pen: centsToPen(tx.amount_cents),
    currency: CONFIG.CURRENCY_CODE_ALPHA,
    channel: tx.channel,
    recipient_display: tx.recipient_display,
    destination_wallet: tx.destination_wallet,
    timestamp_utc5: tx.timestamp_utc5,
    shareable_receipt: tx.shareable_receipt,
  };
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const correlationId = getCorrelationId(req);
  const authHeader = req.header('Authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const deviceId = req.header('X-Device-Id') ?? '';

  if (!token) {
    return sendError(res, 401, 'CREDENCIAL_INVALIDA', 'Token de sesion requerido.', correlationId);
  }
  const session = store.sessionsByToken.get(token);
  if (!session) {
    return sendError(res, 401, 'CREDENCIAL_INVALIDA', 'Sesion invalida o cerrada.', correlationId);
  }

  const now = store.nowMs();
  // SUPUESTO-03: expiracion por inactividad (5 min)
  if ((now - session.last_activity_ms) / 1000 > CONFIG.SESSION_INACTIVITY_SECONDS) {
    store.sessionsByToken.delete(token);
    if (store.activeSessionByUserId.get(session.user_id)?.token === token) {
      store.activeSessionByUserId.delete(session.user_id);
    }
    return sendError(res, 401, 'CREDENCIAL_INVALIDA', 'Sesion expirada por inactividad.', correlationId);
  }

  // Anti-spoofing de device_id (TC-016)
  if (!deviceId || session.device_id !== deviceId) {
    return sendError(res, 403, 'ACCESO_NO_AUTORIZADO', 'El device_id no coincide con la sesion activa.', correlationId);
  }

  const user = store.usersById.get(session.user_id);
  if (!user) {
    return sendError(res, 401, 'CREDENCIAL_INVALIDA', 'Usuario no encontrado.', correlationId);
  }

  session.last_activity_ms = now;
  res.locals.auth = { user, session, deviceId, correlationId } satisfies AuthLocals;
  return next();
}

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '256kb' }));

  // SMK-01: Healthcheck + zona horaria America/Lima
  app.get('/health', (_req, res) => {
    const lima = store.limaParts();
    res.json({
      status: 'OK',
      timezone: CONFIG.TIMEZONE,
      server_time_iso: lima.iso,
      server_day_lima: lima.day,
    });
  });

  // Emision de OTP simulado (para Registro PWA React y 2FA >= S/ 300.00)
  app.post('/v1/auth/otp/request', (req, res) => {
    const correlationId = getCorrelationId(req);
    const { key } = req.body as { key?: string };
    if (!key) {
      return sendError(res, 400, 'CELULAR_FORMATO_INVALIDO', 'Clave de destino OTP requerida.', correlationId);
    }
    const normalized = normalizePhone(key) ?? key;
    const otp = store.issueOtp(normalized);
    logSafe('otp_issued', { correlation_id: correlationId, key: normalized, otp: otp.code });
    return res.status(200).json({
      ttl_seconds: CONFIG.OTP_TTL_SECONDS,
      simulated_otp_pwa: otp.code,
      issued_at_utc5: store.limaParts(otp.issued_at_ms).iso,
    });
  });

  // HU-00A / RF-07: Registro oficial (sin RENIEC, OTP simulado PWA React, vinculacion device_id)
  app.post('/v1/auth/register', async (req, res) => {
    const correlationId = getCorrelationId(req);
    const deviceId = req.header('X-Device-Id') ?? '';
    const { dni, phone_input, full_name, pin, otp_code } = req.body as {
      dni?: string;
      phone_input?: string;
      full_name?: string;
      pin?: string;
      otp_code?: string;
    };

    if (!deviceId) {
      return sendError(res, 400, 'ACCESO_NO_AUTORIZADO', 'Header X-Device-Id obligatorio.', correlationId);
    }
    if (!dni || !/^\d{8}$/.test(dni)) {
      return sendError(res, 400, 'DNI_FORMATO_INVALIDO', 'El DNI debe contener exactamente 8 digitos numericos.', correlationId);
    }
    const phoneNormalized = normalizePhone(phone_input ?? '');
    if (!phoneNormalized) {
      return sendError(res, 400, 'CELULAR_FORMATO_INVALIDO', 'Formato de celular invalido (9XXXXXXXX o +51).', correlationId);
    }
    const cleanName = (full_name ?? '').trim();
    if (cleanName.length < 3 || cleanName.length > 100 || hasSuspiciousXssOrUrl(cleanName)) {
      return sendError(res, 400, 'NOMBRE_CARACTER_INVALIDO', 'Nombre completo invalido o contiene caracteres prohibidos.', correlationId);
    }
    if (!pin || !/^\d{6}$/.test(pin)) {
      return sendError(res, 400, 'CLAVE_LONGITUD_INVALIDA', 'La clave debe contener exactamente 6 digitos numericos.', correlationId);
    }

    const otpCheck = store.verifyOtp(phoneNormalized, otp_code ?? '');
    if (!otpCheck.ok) {
      return sendError(res, 401, otpCheck.code, 'Codigo OTP invalido o expirado (> 60s).', correlationId);
    }

    // SUPUESTO-02: unicidad 1 cuenta por DNI y por celular
    if (store.usersByDni.has(dni) || store.usersByPhone.has(phoneNormalized)) {
      return sendError(res, 409, 'CUENTA_YA_REGISTRADA', 'El DNI o celular ya se encuentra registrado.', correlationId);
    }

    const user: UserAccount = {
      user_id: `usr_${randomUUID().slice(0, 8)}`,
      dni,
      celular: phoneNormalized,
      nombre_completo: cleanName,
      nombre_enmascarado: maskFullName(cleanName),
      correo: `usuario.${phoneNormalized}@kunturpay.test`,
      device_id_autorizado: deviceId,
      pin,
      saldo_cents: 50000, // Saldo inicial de bienvenida QA S/ 500.00
      saldo_retenido_cents: 0,
      biometria_disponible: true,
      billeteras_interoperables: ['KunturPay'],
      estado: 'ACTIVO',
      failed_auth_attempts: 0,
      locked_until_ms: null,
      failed_2fa_attempts: 0,
      ops_locked_until_ms: null,
    };
    store.addUser(user);
    logSafe('user_registered', { correlation_id: correlationId, dni, phone: phoneNormalized, device_id: deviceId });

    return res.status(201).json({
      user_id: user.user_id,
      dni: user.dni,
      phone_normalized: user.celular,
      full_name: user.nombre_completo,
      masked_name: user.nombre_enmascarado,
      device_id: user.device_id_autorizado,
      status: user.estado,
    });
  });

  // HU-00B / RF-08: Login en tiempo real + sesion unica estricta por device_id + bloqueo 15 min
  app.post('/v1/auth/login', async (req, res) => {
    const correlationId = getCorrelationId(req);
    const deviceId = req.header('X-Device-Id') ?? '';
    const { dni, pin } = req.body as { dni?: string; pin?: string };

    if (!deviceId || !dni || !pin) {
      return sendError(res, 400, 'CREDENCIAL_INVALIDA', 'DNI, clave y X-Device-Id son obligatorios.', correlationId);
    }

    const user = store.usersByDni.get(dni);
    if (!user) {
      return sendError(res, 401, 'CREDENCIAL_INVALIDA', 'Credenciales invalidas.', correlationId);
    }

    return store.withLock(`login:${user.user_id}`, async () => {
      const now = store.nowMs();

      // Verificar bloqueo temporal de 15 minutos y restablecimiento automatico al minuto 15:00
      if (user.locked_until_ms !== null) {
        if (now < user.locked_until_ms) {
          const remaining = Math.ceil((user.locked_until_ms - now) / 1000);
          return sendError(
            res,
            429,
            'BLOQUEO_TEMPORAL_15M',
            `Cuenta bloqueada temporalmente. Intente en ${remaining} segundos.`,
            correlationId,
            remaining,
          );
        }
        // Restablecimiento automatico exacto al cumplir 15 min
        user.locked_until_ms = null;
        user.failed_auth_attempts = 0;
      }

      // Sesion unica estricta por device_id: rechazar Dispositivo B si Dispositivo A esta activo o si no es el autorizado
      const existingSession = store.activeSessionByUserId.get(user.user_id);
      if (existingSession) {
        const sessionExpired = (now - existingSession.last_activity_ms) / 1000 > CONFIG.SESSION_INACTIVITY_SECONDS;
        if (sessionExpired) {
          store.sessionsByToken.delete(existingSession.token);
          store.activeSessionByUserId.delete(user.user_id);
        } else if (existingSession.device_id !== deviceId) {
          logSafe('login_rejected_other_device', { correlation_id: correlationId, dni, device_id: deviceId });
          return sendError(
            res,
            403,
            'SESION_ACTIVA_OTRO_DISPOSITIVO',
            'Existe una sesion activa en otro dispositivo. Acceso rechazado en tiempo real.',
            correlationId,
          );
        }
      }

      if (user.device_id_autorizado !== deviceId) {
        return sendError(
          res,
          403,
          'SESION_ACTIVA_OTRO_DISPOSITIVO',
          'Dispositivo no autorizado para esta cuenta.',
          correlationId,
        );
      }

      if (user.pin !== pin) {
        user.failed_auth_attempts += 1;
        if (user.failed_auth_attempts >= CONFIG.AUTH_MAX_FAILED_ATTEMPTS) {
          user.locked_until_ms = now + CONFIG.TEMP_LOCK_SECONDS * 1000;
          return sendError(
            res,
            429,
            'BLOQUEO_TEMPORAL_15M',
            'Cuenta bloqueada temporalmente por 15 minutos tras 3 intentos fallidos.',
            correlationId,
            CONFIG.TEMP_LOCK_SECONDS,
          );
        }
        return sendError(res, 401, 'CREDENCIAL_INVALIDA', 'Clave de 6 digitos incorrecta.', correlationId);
      }

      user.failed_auth_attempts = 0;
      user.locked_until_ms = null;

      // Reemplazar token anterior del mismo dispositivo si existia
      const prevSameDev = store.activeSessionByUserId.get(user.user_id);
      if (prevSameDev) store.sessionsByToken.delete(prevSameDev.token);

      const session: SessionRecord = {
        token: `kp_${randomUUID()}`,
        user_id: user.user_id,
        device_id: deviceId,
        created_at_ms: now,
        last_activity_ms: now,
      };
      store.sessionsByToken.set(session.token, session);
      store.activeSessionByUserId.set(user.user_id, session);
      logSafe('login_success', { correlation_id: correlationId, dni, device_id: deviceId });

      return res.status(200).json({
        access_token: session.token,
        user_id: user.user_id,
        masked_name: user.nombre_enmascarado,
        device_id: session.device_id,
        session_status: 'SESION_ACTIVA',
        inactivity_timeout_seconds: CONFIG.SESSION_INACTIVITY_SECONDS,
      });
    });
  });

  app.post('/v1/auth/logout', requireAuth, (_req, res) => {
    const { session, user } = res.locals.auth as AuthLocals;
    store.sessionsByToken.delete(session.token);
    if (store.activeSessionByUserId.get(user.user_id)?.token === session.token) {
      store.activeSessionByUserId.delete(user.user_id);
    }
    return res.status(200).json({ status: 'LOGGED_OUT' });
  });

  // Resumen de cuenta para UI PWA y verificacion QA
  app.get('/v1/account/me', requireAuth, (_req, res) => {
    const { user } = res.locals.auth as AuthLocals;
    const lima = store.limaParts();
    const dailyConsumed = store.getDailyConsumedCents(user.user_id, lima.day);
    return res.status(200).json({
      user_id: user.user_id,
      masked_name: user.nombre_enmascarado,
      phone_normalized: user.celular,
      device_id: user.device_id_autorizado,
      available_balance_pen: centsToPen(user.saldo_cents),
      retained_balance_pen: centsToPen(user.saldo_retenido_cents),
      daily_consumed_pen: centsToPen(dailyConsumed),
      daily_limit_pen: centsToPen(CONFIG.DAILY_LIMIT_CENTS),
      hourly_payments_count: store.getHourlyPaymentCount(user.user_id),
      hourly_payments_limit: CONFIG.MAX_PAYMENTS_PER_HOUR,
      biometry_available: user.biometria_disponible,
      server_time_utc5: lima.iso,
    });
  });

  // HU-01 / RF-01: Normalizacion +51 y consulta directorio interoperable
  app.post('/v1/directories/resolve', requireAuth, (req, res) => {
    const { correlationId } = res.locals.auth as AuthLocals;
    const { phone_input } = req.body as { phone_input?: string };
    const normalized = normalizePhone(phone_input ?? '');
    if (!normalized) {
      return sendError(res, 400, 'CELULAR_FORMATO_INVALIDO', 'Formato de celular invalido (debe ser 9XXXXXXXX o +51).', correlationId);
    }

    const target = store.usersByPhone.get(normalized);
    if (!target) {
      return sendError(res, 404, 'DESTINATARIO_NO_AFILIADO', 'Este numero no esta afiliado a ninguna billetera.', correlationId);
    }

    return res.status(200).json({
      phone_normalized: target.celular,
      masked_name: target.nombre_enmascarado,
      wallets: target.billeteras_interoperables,
    });
  });

  // HU-02 / RF-02 [CC-02]: Resolucion QR presencial solo camara en vivo
  app.post('/v1/qr/resolve', requireAuth, (req, res) => {
    const { correlationId } = res.locals.auth as AuthLocals;
    const { qr_payload, capture_source } = req.body as { qr_payload?: string; capture_source?: string };

    if (capture_source !== 'CAMERA_LIVE') {
      return sendError(
        res,
        403,
        'ACCESO_NO_AUTORIZADO',
        'CC-02: Solo se permite lectura de QR presencial mediante camara en vivo (galeria prohibida).',
        correlationId,
      );
    }

    const parsed = parseEmvcoPayload(qr_payload ?? '');
    if (!parsed.ok) {
      return sendError(res, 400, parsed.code, parsed.message, correlationId);
    }

    const existingQr = store.qrsByPayload.get(qr_payload ?? '');
    if (existingQr) {
      if (existingQr.estado === 'USADO') {
        return sendError(res, 422, 'QR_YA_PAGADO', 'Este codigo QR dinamico ya fue pagado.', correlationId);
      }
      if (existingQr.estado === 'VENCIDO') {
        return sendError(res, 422, 'QR_EXPIRADO', 'Este codigo QR dinamico ha expirado.', correlationId);
      }
      if (existingQr.estado === 'BLOQUEADO') {
        return sendError(res, 422, 'COMERCIO_BLOQUEADO', 'El comercio destino se encuentra bloqueado.', correlationId);
      }
      if (existingQr.tipo === 'DINAMICO') {
        existingQr.estado = 'RESERVADO';
      }
      return res.status(200).json({
        qr_id: existingQr.qr_id,
        qr_type: existingQr.tipo === 'DINAMICO' ? 'DINAMICO' : 'ESTATICO',
        merchant_name: existingQr.comercio,
        currency: CONFIG.CURRENCY_CODE_ALPHA,
        amount_pen: existingQr.monto_cents !== null ? centsToPen(existingQr.monto_cents) : null,
        amount_readonly: existingQr.tipo === 'DINAMICO',
        status: existingQr.estado,
      });
    }

    // QR EMVCo valido no pre-registrado en fixture: aceptar dinamicamente
    const dynamicQrId = `QR-${randomUUID().slice(0, 8)}`;
    const qrType = parsed.data.isDynamic ? 'DINAMICO' : 'ESTATICO';
    store.qrsById.set(dynamicQrId, {
      qr_id: dynamicQrId,
      tipo: qrType,
      comercio: parsed.data.merchantName,
      monto_cents: parsed.data.amountPen ? penToCents(parsed.data.amountPen) : null,
      moneda_iso: parsed.data.currencyIso,
      estado: qrType === 'DINAMICO' ? 'RESERVADO' : 'ACTIVO',
      payload_emvco: qr_payload ?? '',
    });

    return res.status(200).json({
      qr_id: dynamicQrId,
      qr_type: qrType,
      merchant_name: parsed.data.merchantName,
      currency: CONFIG.CURRENCY_CODE_ALPHA,
      amount_pen: parsed.data.amountPen,
      amount_readonly: parsed.data.isDynamic,
      status: qrType === 'DINAMICO' ? 'RESERVADO' : 'ACTIVO',
    });
  });

  // RF-03, RF-04, RF-05: Transferencia P2P y Pago QR con idempotencia, 2FA >= 300, limites y CCE-Stub
  app.post('/v1/transfers', requireAuth, async (req, res) => {
    const { user, deviceId, correlationId } = res.locals.auth as AuthLocals;
    const idempotencyKey = req.header('Idempotency-Key') ?? '';
    const mockCceProfile = req.header('X-Mock-CCE-Profile') ?? 'NOMINAL_OK';
    const mockNotifProfile = req.header('X-Mock-Notif-Profile') ?? 'OK';

    if (!UUID_V4_REGEX.test(idempotencyKey)) {
      return sendError(res, 400, 'IDEMPOTENCY_PAYLOAD_MISMATCH', 'Header Idempotency-Key (UUID v4) obligatorio.', correlationId);
    }

    const body = req.body as {
      channel?: 'P2P_CELULAR' | 'QR_PRESENCIAL';
      recipient_phone?: string;
      destination_wallet?: string;
      qr_id?: string;
      amount_pen?: string;
      auth_2fa_method?: 'BIOMETRIA' | 'OTP';
      auth_2fa_token?: string;
      account_origin_id?: string;
    };

    // Anti-IDOR si el cliente intenta manipular account_origin_id (TC-031)
    if (body.account_origin_id && body.account_origin_id !== user.user_id) {
      return sendError(res, 403, 'ACCESO_NO_AUTORIZADO', 'No autorizado a operar sobre otra cuenta origen.', correlationId);
    }

    // Validacion formato decimal exacto (max 2 decimales, positivo)
    const rawAmount = String(body.amount_pen ?? '').trim();
    if (!/^-?\d+(\.\d+)?$/.test(rawAmount)) {
      return sendError(res, 400, 'DECIMALES_INVALIDOS', 'Formato numerico de monto invalido.', correlationId);
    }
    if (rawAmount.startsWith('-')) {
      return sendError(res, 400, 'MONTO_MENOR_MINIMO', 'El monto no puede ser negativo.', correlationId);
    }
    const decPart = rawAmount.split('.')[1];
    if (decPart && decPart.length > 2) {
      return sendError(res, 400, 'DECIMALES_INVALIDOS', 'Solo se permiten hasta 2 decimales en PEN.', correlationId);
    }

    const amountCents = penToCents(rawAmount);
    if (amountCents < CONFIG.TX_MIN_CENTS) {
      return sendError(res, 400, 'MONTO_MENOR_MINIMO', 'El monto minimo por operacion es S/ 1.00.', correlationId);
    }
    if (amountCents > CONFIG.TX_MAX_CENTS) {
      return sendError(res, 400, 'MONTO_EXCEDE_MAXIMO_OPERACION', 'El monto maximo por operacion es S/ 500.00.', correlationId);
    }

    const payloadHash = sha256(
      JSON.stringify({
        user_id: user.user_id,
        channel: body.channel,
        recipient_phone: body.recipient_phone ?? null,
        qr_id: body.qr_id ?? null,
        amount_cents: amountCents,
      }),
    );

    // Control de Idempotencia previo + en vuelo
    const existingTx = store.transfersByKey.get(idempotencyKey);
    if (existingTx) {
      if (existingTx.payload_hash !== payloadHash) {
        return sendError(
          res,
          409,
          'IDEMPOTENCY_PAYLOAD_MISMATCH',
          'Reutilizacion de Idempotency-Key con monto o payload distinto rechazada.',
          correlationId,
        );
      }
      return res.status(409).json({
        ...toTransferDto(existingTx),
        idempotent_replay: true,
      });
    }
    if (store.inFlightKeys.has(idempotencyKey)) {
      return sendError(res, 409, 'IDEMPOTENCY_PAYLOAD_MISMATCH', 'Operacion duplicada ya en procesamiento.', correlationId);
    }

    store.inFlightKeys.add(idempotencyKey);
    try {
      return await store.withLock(`user:${user.user_id}`, async () => {
        const now = store.nowMs();

        // Doble chequeo dentro del bloqueo pesimista
        const replayInsideLock = store.transfersByKey.get(idempotencyKey);
        if (replayInsideLock) {
          if (replayInsideLock.payload_hash !== payloadHash) {
            return sendError(res, 409, 'IDEMPOTENCY_PAYLOAD_MISMATCH', 'Payload distinto para mismo Idempotency-Key.', correlationId);
          }
          return res.status(409).json({ ...toTransferDto(replayInsideLock), idempotent_replay: true });
        }

        // Bloqueo temporal de operaciones (15 min tras 3 fallos 2FA)
        if (user.ops_locked_until_ms !== null) {
          if (now < user.ops_locked_until_ms) {
            const rem = Math.ceil((user.ops_locked_until_ms - now) / 1000);
            return sendError(
              res,
              429,
              'OPERACIONES_BLOQUEADAS_15M',
              `Operaciones bloqueadas temporalmente por 15 minutos (${rem}s restantes).`,
              correlationId,
              rem,
            );
          }
          user.ops_locked_until_ms = null;
          user.failed_2fa_attempts = 0;
        }

        // Resolver destinatario o QR
        let recipientDisplay = '';
        let destinationWallet = body.destination_wallet ?? 'KunturPay';
        let normalizedRecipientPhone: string | null = null;
        let qrRecord: ReturnType<typeof store.qrsById.get> | undefined;

        if (body.channel === 'QR_PRESENCIAL') {
          qrRecord = body.qr_id ? store.qrsById.get(body.qr_id) : undefined;
          if (!qrRecord) {
            return sendError(res, 400, 'QR_CRC_INVALIDO', 'QR no resuelto o invalido.', correlationId);
          }
          if (qrRecord.estado === 'USADO') {
            return sendError(res, 422, 'QR_YA_PAGADO', 'QR dinamico ya pagado.', correlationId);
          }
          if (qrRecord.estado === 'VENCIDO') {
            return sendError(res, 422, 'QR_EXPIRADO', 'QR dinamico expirado.', correlationId);
          }
          // Anti-tampering de monto en QR dinamico (TC-024)
          if (qrRecord.tipo === 'DINAMICO' && qrRecord.monto_cents !== null && qrRecord.monto_cents !== amountCents) {
            return sendError(res, 400, 'QR_MONTO_ALTERADO', 'El monto enviado no coincide con el monto del QR dinamico.', correlationId);
          }
          recipientDisplay = qrRecord.comercio;
          destinationWallet = 'QR-EMVCo';
        } else {
          normalizedRecipientPhone = normalizePhone(body.recipient_phone ?? '');
          if (!normalizedRecipientPhone) {
            return sendError(res, 400, 'CELULAR_FORMATO_INVALIDO', 'Celular destino invalido.', correlationId);
          }
          const target = store.usersByPhone.get(normalizedRecipientPhone);
          if (!target) {
            return sendError(res, 404, 'DESTINATARIO_NO_AFILIADO', 'Destinatario no afiliado.', correlationId);
          }
          recipientDisplay = target.nombre_enmascarado;
        }

        // Validacion 2FA obligatoria >= S/ 300.00 (CC-01)
        if (amountCents >= CONFIG.BIOMETRIC_THRESHOLD_CENTS) {
          if (!body.auth_2fa_method || !body.auth_2fa_token) {
            return sendError(res, 403, '2FA_REQUERIDO', 'Se requiere biometria u OTP para montos >= S/ 300.00.', correlationId);
          }
          let authOk = false;
          let otpErrCode: 'OTP_INVALIDO' | 'OTP_EXPIRADO' = 'OTP_INVALIDO';
          if (body.auth_2fa_method === 'BIOMETRIA') {
            authOk = body.auth_2fa_token === 'BIOMETRIC_OK';
          } else {
            const check = store.verifyOtp(user.user_id, body.auth_2fa_token);
            if (check.ok) {
              authOk = true;
            } else {
              otpErrCode = check.code;
            }
          }
          if (!authOk) {
            user.failed_2fa_attempts += 1;
            if (user.failed_2fa_attempts >= CONFIG.AUTH_MAX_FAILED_ATTEMPTS) {
              user.ops_locked_until_ms = now + CONFIG.TEMP_LOCK_SECONDS * 1000;
              return sendError(
                res,
                429,
                'OPERACIONES_BLOQUEADAS_15M',
                'Operaciones bloqueadas temporalmente por 15 minutos tras 3 fallos de autenticacion.',
                correlationId,
                CONFIG.TEMP_LOCK_SECONDS,
              );
            }
            return sendError(res, 401, otpErrCode, 'Validacion 2FA fallida o OTP expirado.', correlationId);
          }
          user.failed_2fa_attempts = 0;
        }

        // Tope de frecuencia horaria <= 40 pagos/hora (TC-035)
        if (store.getHourlyPaymentCount(user.user_id, now) >= CONFIG.MAX_PAYMENTS_PER_HOUR) {
          return sendError(res, 429, 'LIMITE_FRECUENCIA_HORARIA', 'Limite de 40 pagos por hora excedido.', correlationId, 3600);
        }

        // Saldo disponible suficiente
        if (user.saldo_cents < amountCents) {
          return sendError(res, 422, 'SALDO_INSUFICIENTE', 'Saldo insuficiente para completar la operacion.', correlationId);
        }

        // Limite diario inclusivo <= S/ 2,000.00 (America/Lima UTC-5, reservando PENDIENTE_VERIFICACION)
        const lima = store.limaParts(now);
        const dailyConsumed = store.getDailyConsumedCents(user.user_id, lima.day);
        if (dailyConsumed + amountCents > CONFIG.DAILY_LIMIT_CENTS) {
          return sendError(res, 422, 'LIMITE_DIARIO_EXCEDIDO', 'Se supera el limite diario de S/ 2,000.00 (UTC-5).', correlationId);
        }

        // Simular cuenta destino bloqueada en CCE (TC-008)
        const targetAccount = normalizedRecipientPhone ? store.usersByPhone.get(normalizedRecipientPhone) : undefined;
        if (mockCceProfile === 'DEST_ACCOUNT_BLOCKED' || targetAccount?.estado === 'BLOQUEADO') {
          const failedTx: TransferRecord = {
            operation_code: store.nextOperationCode(),
            idempotency_key: idempotencyKey,
            payload_hash: payloadHash,
            user_id: user.user_id,
            device_id: deviceId,
            channel: body.channel ?? 'P2P_CELULAR',
            recipient_phone: normalizedRecipientPhone,
            recipient_display: recipientDisplay,
            destination_wallet: destinationWallet,
            qr_id: qrRecord?.qr_id ?? null,
            amount_cents: amountCents,
            status: 'FALLIDA',
            created_at_ms: now,
            lima_day: lima.day,
            timestamp_utc5: lima.iso,
            shareable_receipt: true,
          };
          store.transfersByKey.set(idempotencyKey, failedTx);
          return sendError(res, 422, 'DESTINO_BLOQUEADO', 'La cuenta destino esta bloqueada en CCE; saldo intacto.', correlationId);
        }

        // Latencia intermedia 3001..5000 ms sin falso corte (TC-052)
        if (mockCceProfile === 'SLOW_NO_CUT') {
          const delayMs = Number(req.header('X-Mock-Delay-Ms') ?? 120);
          await new Promise((r) => setTimeout(r, Math.min(delayMs, 4600)));
        }

        // Timeout CCE > 5000 ms -> PENDIENTE_VERIFICACION (HTTP 202) con retencion de saldo y cupo diario
        if (
          mockCceProfile === 'TIMEOUT_THEN_CONFIRMED' ||
          mockCceProfile === 'TIMEOUT_15M_REVERSAL' ||
          mockCceProfile === 'TIMEOUT_STILL_PENDING'
        ) {
          user.saldo_cents -= amountCents;
          user.saldo_retenido_cents += amountCents;
          const pendingTx: TransferRecord = {
            operation_code: store.nextOperationCode(),
            idempotency_key: idempotencyKey,
            payload_hash: payloadHash,
            user_id: user.user_id,
            device_id: deviceId,
            channel: body.channel ?? 'P2P_CELULAR',
            recipient_phone: normalizedRecipientPhone,
            recipient_display: recipientDisplay,
            destination_wallet: destinationWallet,
            qr_id: qrRecord?.qr_id ?? null,
            amount_cents: amountCents,
            status: 'PENDIENTE_VERIFICACION',
            created_at_ms: now,
            lima_day: lima.day,
            timestamp_utc5: lima.iso,
            shareable_receipt: true,
          };
          store.transfersByKey.set(idempotencyKey, pendingTx);
          logSafe('transfer_pending_cce_timeout', { correlation_id: correlationId, idempotency_key: idempotencyKey });
          return res.status(202).json(toTransferDto(pendingTx));
        }

        // Liquidacion atomica EXITOSA
        user.saldo_cents -= amountCents;
        if (targetAccount) targetAccount.saldo_cents += amountCents;
        if (qrRecord && qrRecord.tipo === 'DINAMICO') qrRecord.estado = 'USADO';

        const okTx: TransferRecord = {
          operation_code: store.nextOperationCode(),
          idempotency_key: idempotencyKey,
          payload_hash: payloadHash,
          user_id: user.user_id,
          device_id: deviceId,
          channel: body.channel ?? 'P2P_CELULAR',
          recipient_phone: normalizedRecipientPhone,
          recipient_display: recipientDisplay,
          destination_wallet: destinationWallet,
          qr_id: qrRecord?.qr_id ?? null,
          amount_cents: amountCents,
          status: 'EXITOSA',
          created_at_ms: now,
          lima_day: lima.day,
          timestamp_utc5: lima.iso,
          shareable_receipt: true,
        };
        store.transfersByKey.set(idempotencyKey, okTx);
        store.recordNotifications(okTx, user, mockNotifProfile);
        logSafe('transfer_completed', { correlation_id: correlationId, op: okTx.operation_code, amount_cents: amountCents });
        return res.status(200).json(toTransferDto(okTx));
      });
    } finally {
      store.inFlightKeys.delete(idempotencyKey);
    }
  });

  // HU-03B / RF-05: Consulta autoritativa de estado (anti-IDOR)
  app.get('/v1/transfers/:idempotency_key', requireAuth, (req, res) => {
    const { user, correlationId } = res.locals.auth as AuthLocals;
    const tx = store.transfersByKey.get(String(req.params.idempotency_key));
    if (!tx) {
      return sendError(res, 404, 'DESTINATARIO_NO_AFILIADO', 'Transaccion no encontrada.', correlationId);
    }
    if (tx.user_id !== user.user_id) {
      return sendError(res, 403, 'ACCESO_NO_AUTORIZADO', 'Acceso denegado (proteccion IDOR).', correlationId);
    }
    return res.status(200).json(toTransferDto(tx));
  });

  // HU-03C / RF-06 [CC-03]: Historial de los ultimos 30 dias mostrando los 4 estados
  app.get('/v1/movements/history', requireAuth, (req, res) => {
    const { user, correlationId } = res.locals.auth as AuthLocals;
    // Anti-IDOR si envian query user_id distinto (TC-050)
    const requestedUserId = typeof req.query.user_id === 'string' ? req.query.user_id : undefined;
    if (requestedUserId && requestedUserId !== user.user_id) {
      return sendError(res, 403, 'ACCESO_NO_AUTORIZADO', 'No autorizado a consultar historial de otro usuario.', correlationId);
    }

    const now = store.nowMs();
    const cutoffMs = now - CONFIG.HISTORY_WINDOW_DAYS * 24 * 3600 * 1000;
    const movements = Array.from(store.transfersByKey.values())
      .filter((tx) => tx.user_id === user.user_id && tx.created_at_ms >= cutoffMs)
      .sort((a, b) => b.created_at_ms - a.created_at_ms)
      .map(toTransferDto);

    return res.status(200).json({
      window_days: CONFIG.HISTORY_WINDOW_DAYS,
      timezone: CONFIG.TIMEZONE,
      movements,
    });
  });

  // =========================================================================
  // QA HARNESS ENDPOINTS (Determinismo para Playwright / Dobles de Prueba)
  // =========================================================================
  app.post('/qa/reset', (_req, res) => {
    store.reset();
    return res.status(200).json({ status: 'RESET_OK' });
  });

  app.post('/qa/clock', (req, res) => {
    const { set_iso, advance_seconds, reset } = req.body as {
      set_iso?: string;
      advance_seconds?: number;
      reset?: boolean;
    };
    if (reset) store.resetClock();
    else if (set_iso) store.setClockIso(set_iso);
    else if (typeof advance_seconds === 'number') store.advanceSeconds(advance_seconds);
    return res.status(200).json({ server_time_utc5: store.limaParts().iso });
  });

  app.post('/qa/reconcile/:idempotency_key', (req, res) => {
    const correlationId = getCorrelationId(req);
    const tx = store.transfersByKey.get(String(req.params.idempotency_key));
    if (!tx) return sendError(res, 404, 'DESTINATARIO_NO_AFILIADO', 'Operacion no existe.', correlationId);

    const { decision } = req.body as { decision?: 'CONFIRMED' | 'REJECTED' | 'AUTO_CHECK' };
    // Transiciones prohibidas sobre estados finales (TC-007)
    if (tx.status === 'EXITOSA' || tx.status === 'REVERSADA' || tx.status === 'FALLIDA') {
      return sendError(
        res,
        409,
        'TRANSICION_ESTADO_INVALIDA',
        `No se permite modificar una transaccion en estado terminal ${tx.status}.`,
        correlationId,
      );
    }

    const user = store.usersById.get(tx.user_id);
    if (!user) return sendError(res, 404, 'DESTINATARIO_NO_AFILIADO', 'Usuario no existe.', correlationId);

    const elapsedSec = (store.nowMs() - tx.created_at_ms) / 1000;
    if (decision === 'CONFIRMED' && elapsedSec < CONFIG.RECONCILIATION_MAX_SECONDS) {
      tx.status = 'EXITOSA';
      user.saldo_retenido_cents = Math.max(0, user.saldo_retenido_cents - tx.amount_cents);
      if (tx.recipient_phone) {
        const target = store.usersByPhone.get(tx.recipient_phone);
        if (target) target.saldo_cents += tx.amount_cents;
      }
      store.recordNotifications(tx, user);
      return res.status(200).json(toTransferDto(tx));
    }

    if (decision === 'REJECTED' || elapsedSec >= CONFIG.RECONCILIATION_MAX_SECONDS) {
      tx.status = 'REVERSADA';
      user.saldo_retenido_cents = Math.max(0, user.saldo_retenido_cents - tx.amount_cents);
      user.saldo_cents += tx.amount_cents;
      return res.status(200).json(toTransferDto(tx));
    }

    return res.status(202).json(toTransferDto(tx));
  });

  app.post('/qa/seed-history', (req, res) => {
    const { user_id, days_ago, status, amount_pen } = req.body as {
      user_id: string;
      days_ago: number;
      status: TransferRecord['status'];
      amount_pen: string;
    };
    const ts = store.nowMs() - days_ago * 24 * 3600 * 1000;
    const lima = store.limaParts(ts);
    const key = randomUUID();
    const tx: TransferRecord = {
      operation_code: store.nextOperationCode(),
      idempotency_key: key,
      payload_hash: sha256(`hist:${key}`),
      user_id,
      device_id: 'DEV-IOS-001',
      channel: 'P2P_CELULAR',
      recipient_phone: '900000002',
      recipient_display: 'Cesar M.',
      destination_wallet: 'Plin',
      qr_id: null,
      amount_cents: penToCents(amount_pen),
      status,
      created_at_ms: ts,
      lima_day: lima.day,
      timestamp_utc5: lima.iso,
      shareable_receipt: true,
    };
    store.transfersByKey.set(key, tx);
    return res.status(201).json(toTransferDto(tx));
  });

  app.get('/qa/spy/notifications', (_req, res) => {
    return res.status(200).json({ count: store.notifications.length, events: store.notifications });
  });

  // Servir build estatico de la PWA React en produccion/QA si existe dist/
  const __dir = dirname(fileURLToPath(import.meta.url));
  const frontendDist = join(__dir, '..', '..', 'frontend', 'dist');
  if (existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('/', (_req, res) => res.sendFile(join(frontendDist, 'index.html')));
  }

  return app;
}
