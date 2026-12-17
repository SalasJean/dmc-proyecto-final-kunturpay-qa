/**
 * Parser EMVCo QR y validador CRC-16/CCITT-FALSE + proteccion anti-phishing/XSS (RF-02, CC-02)
 */

export function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  const bytes = Buffer.from(input, 'utf8');
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function verifyEmvcoCrc(payload: string): boolean {
  const idx = payload.lastIndexOf('6304');
  if (idx === -1 || payload.length !== idx + 8) return false;
  const body = payload.slice(0, idx + 4);
  const providedCrc = payload.slice(idx + 4).toUpperCase();
  return crc16CcittFalse(body) === providedCrc;
}

export interface ParsedEmvco {
  isDynamic: boolean;
  currencyIso: string;
  amountPen: string | null;
  merchantName: string;
}

export function hasSuspiciousXssOrUrl(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.includes('<script') ||
    lower.includes('javascript:') ||
    lower.includes('onerror=') ||
    lower.includes('\u202e') // RTL override spoofing
  );
}

export function parseEmvcoPayload(payload: string): { ok: true; data: ParsedEmvco } | { ok: false; code: string; message: string } {
  if (!payload || payload.length > 1024) {
    return { ok: false, code: 'QR_NO_EMVCO_SIN_REDIRECCION', message: 'Payload QR invalido o excede longitud maxima.' };
  }
  if (/^https?:\/\//i.test(payload.trim())) {
    return { ok: false, code: 'QR_NO_EMVCO_SIN_REDIRECCION', message: 'URL externa detectada; redireccion bloqueada por seguridad.' };
  }
  if (!verifyEmvcoCrc(payload)) {
    return { ok: false, code: 'QR_CRC_INVALIDO', message: 'Checksum CRC-16 EMVCo invalido o corrupto.' };
  }

  // Parse top-level TLV tags
  const tags = new Map<string, string>();
  let cursor = 0;
  while (cursor + 4 <= payload.length) {
    const tag = payload.slice(cursor, cursor + 2);
    const len = Number(payload.slice(cursor + 2, cursor + 4));
    if (Number.isNaN(len) || cursor + 4 + len > payload.length) {
      return { ok: false, code: 'QR_CRC_INVALIDO', message: 'Estructura TLV EMVCo mal formada.' };
    }
    const val = payload.slice(cursor + 4, cursor + 4 + len);
    tags.set(tag, val);
    cursor += 4 + len;
    if (tag === '63') break;
  }

  const currencyIso = tags.get('53') ?? '';
  if (currencyIso !== '604') {
    return { ok: false, code: 'QR_CRC_INVALIDO', message: `Moneda no soportada (${currencyIso}); solo PEN (604).` };
  }

  const merchantName = tags.get('59') ?? '';
  if (!merchantName || hasSuspiciousXssOrUrl(merchantName)) {
    return { ok: false, code: 'QR_NO_EMVCO_SIN_REDIRECCION', message: 'Nombre de comercio invalido o contiene payload malicioso.' };
  }

  const pointOfInitiation = tags.get('01') ?? '11';
  const isDynamic = pointOfInitiation === '12';
  const amountPen = tags.get('54') ?? null;

  return {
    ok: true,
    data: {
      isDynamic,
      currencyIso,
      amountPen,
      merchantName,
    },
  };
}
