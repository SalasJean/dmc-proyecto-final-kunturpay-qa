/**
 * Log Masking estructurado — Zero PII Leak (Etapa 04 Observabilidad)
 */

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return '***';
  return `${digits.slice(0, 3)}***${digits.slice(-3)}`;
}

export function maskDni(dni: string): string {
  if (dni.length < 3) return '***';
  return `*****${dni.slice(-3)}`;
}

export function logSafe(event: string, meta: Record<string, unknown>): void {
  const sanitized: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    const lk = k.toLowerCase();
    if (lk.includes('pin') || lk.includes('otp') || lk.includes('token') || lk.includes('password') || lk.includes('secret')) {
      sanitized[k] = '[REDACTED]';
    } else if (lk.includes('phone') || lk.includes('celular')) {
      sanitized[k] = typeof v === 'string' ? maskPhone(v) : '***';
    } else if (lk.includes('dni')) {
      sanitized[k] = typeof v === 'string' ? maskDni(v) : '***';
    } else {
      sanitized[k] = v;
    }
  }
  if (process.env.SILENT_LOGS !== 'true') {
    console.log(JSON.stringify({ ts: new Date().toISOString(), event, ...sanitized }));
  }
}
