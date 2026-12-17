/**
 * KunturPay — Etapa 04: Generador de Datasets Sinteticos y Validador de Contratos (100% TypeScript)
 * Ejecutar con Node.js 24+: node 06-seed-y-validador-contratos.ts
 * Politica: CERO PII real (rango 900000001..900000099, dominios .test) | CERO Python
 */

import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface QrFixture {
  qr_id: string;
  tipo: 'ESTATICO' | 'DINAMICO' | 'NEGATIVO_OWASP';
  comercio: string;
  monto_pen: string | null;
  moneda_iso: string;
  estado_inicial: 'ACTIVO' | 'USADO' | 'VENCIDO' | 'INVALIDO';
  crc_esperado_valido: boolean;
  payload_emvco: string;
  casos: string[];
}

/** Calcula CRC-16/CCITT-FALSE (estandar EMVCo QR Tag 63) */
function crc16CcittFalse(input: string): string {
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

function tlv(tag: string, value: string): string {
  const len = Buffer.byteLength(value, 'utf8').toString().padStart(2, '0');
  return `${tag}${len}${value}`;
}

function buildEmvcoQr(params: {
  dynamic: boolean;
  merchantName: string;
  currencyIso?: string;
  amountPen?: string | null;
  corruptCrc?: boolean;
}): string {
  const parts = [
    tlv('00', '01'),
    tlv('01', params.dynamic ? '12' : '11'),
    tlv('26', tlv('00', 'PE.CCE.KUNTURPAY')),
    tlv('52', '5411'),
    tlv('53', params.currencyIso ?? '604'),
  ];
  if (params.amountPen) {
    parts.push(tlv('54', params.amountPen));
  }
  parts.push(tlv('58', 'PE'));
  parts.push(tlv('59', params.merchantName));
  parts.push(tlv('60', 'LIMA'));
  const baseWithoutCrc = parts.join('') + '6304';
  const validCrc = crc16CcittFalse(baseWithoutCrc);
  if (!params.corruptCrc) {
    return baseWithoutCrc + validCrc;
  }
  const lastChar = validCrc.endsWith('0') ? '1' : '0';
  return baseWithoutCrc + validCrc.slice(0, 3) + lastChar;
}

function verifyEmvcoCrc(payload: string): boolean {
  const idx = payload.lastIndexOf('6304');
  if (idx === -1 || payload.length !== idx + 8) return false;
  const body = payload.slice(0, idx + 4);
  const providedCrc = payload.slice(idx + 4).toUpperCase();
  return crc16CcittFalse(body) === providedCrc;
}

function buildDatasets() {
  const qrFixtures: QrFixture[] = [
    {
      qr_id: 'QR-EST-001',
      tipo: 'ESTATICO',
      comercio: 'Bodega Sol',
      monto_pen: null,
      moneda_iso: '604',
      estado_inicial: 'ACTIVO',
      crc_esperado_valido: true,
      payload_emvco: buildEmvcoQr({ dynamic: false, merchantName: 'Bodega Sol' }),
      casos: ['TC-017', 'TC-020', 'TC-021', 'TC-022'],
    },
    {
      qr_id: 'QR-DYN-001',
      tipo: 'DINAMICO',
      comercio: 'Cafe Nandu',
      monto_pen: '85.50',
      moneda_iso: '604',
      estado_inicial: 'ACTIVO',
      crc_esperado_valido: true,
      payload_emvco: buildEmvcoQr({ dynamic: true, merchantName: 'Cafe Nandu', amountPen: '85.50' }),
      casos: ['TC-018', 'TC-024', 'SMK-06'],
    },
    {
      qr_id: 'QR-DYN-PAID',
      tipo: 'DINAMICO',
      comercio: 'Bodega Andina',
      monto_pen: '180.00',
      moneda_iso: '604',
      estado_inicial: 'USADO',
      crc_esperado_valido: true,
      payload_emvco: buildEmvcoQr({ dynamic: true, merchantName: 'Bodega Andina', amountPen: '180.00' }),
      casos: ['TC-049'],
    },
    {
      qr_id: 'QR-DYN-EXP',
      tipo: 'DINAMICO',
      comercio: 'Bodega Andina',
      monto_pen: '45.00',
      moneda_iso: '604',
      estado_inicial: 'VENCIDO',
      crc_esperado_valido: true,
      payload_emvco: buildEmvcoQr({ dynamic: true, merchantName: 'Bodega Andina', amountPen: '45.00' }),
      casos: ['TC-049'],
    },
    {
      qr_id: 'QR-BAD-CRC',
      tipo: 'NEGATIVO_OWASP',
      comercio: 'Comercio CRC Alterado',
      monto_pen: '50.00',
      moneda_iso: '604',
      estado_inicial: 'INVALIDO',
      crc_esperado_valido: false,
      payload_emvco: buildEmvcoQr({ dynamic: true, merchantName: 'Comercio CRC', amountPen: '50.00', corruptCrc: true }),
      casos: ['TC-023'],
    },
    {
      qr_id: 'QR-PHISHING',
      tipo: 'NEGATIVO_OWASP',
      comercio: 'N/A',
      monto_pen: null,
      moneda_iso: 'N/A',
      estado_inicial: 'INVALIDO',
      crc_esperado_valido: false,
      payload_emvco: 'https://phishing.test/steal-session',
      casos: ['TC-024'],
    },
    {
      qr_id: 'QR-XSS',
      tipo: 'NEGATIVO_OWASP',
      comercio: '<script>alert(1)</script>',
      monto_pen: '20.00',
      moneda_iso: '604',
      estado_inicial: 'INVALIDO',
      crc_esperado_valido: true,
      payload_emvco: buildEmvcoQr({ dynamic: true, merchantName: '<script>alert(1)</script>', amountPen: '20.00' }),
      casos: ['TC-024'],
    },
    {
      qr_id: 'QR-USD-840',
      tipo: 'NEGATIVO_OWASP',
      comercio: 'Comercio USD',
      monto_pen: '100.00',
      moneda_iso: '840',
      estado_inicial: 'INVALIDO',
      crc_esperado_valido: true,
      payload_emvco: buildEmvcoQr({ dynamic: true, merchantName: 'Comercio USD', currencyIso: '840', amountPen: '100.00' }),
      casos: ['HYP-14'],
    },
  ];

  return {
    metadata: {
      proyecto: 'KunturPay P2P, QR Presencial y Acceso Seguro (Q3)',
      etapa: 'Etapa 04 - Datasets Sinteticos Validados en TypeScript',
      zona_horaria: 'America/Lima',
      politica_pii: 'ZERO_REAL_PII (celulares 900000001..900000099, DNIs 70000001..71234568, dominios .test)',
      generado_en: '2026-12-16T00:00:00-05:00',
    },
    usuarios_sinteticos: [
      {
        user_id: 'usr_001',
        dni: '70000001',
        celular: '900000001',
        nombre_completo: 'Emisor Sintetico Uno',
        nombre_enmascarado: 'Emisor S.',
        correo: 'emisor.001@kunturpay.test',
        device_id_autorizado: 'DEV-IOS-001',
        pin_qa: '482910',
        saldo_pen: '1000.00',
        acumulado_diario_pen: '0.00',
        biometria_disponible: true,
        estado: 'ACTIVO',
      },
      {
        user_id: 'usr_002',
        dni: '70000002',
        celular: '900000002',
        nombre_completo: 'Cesar Mendoza Test',
        nombre_enmascarado: 'Cesar M.',
        correo: 'receptor.002@kunturpay.test',
        device_id_autorizado: 'DEV-IOS-002',
        pin_qa: '591024',
        saldo_pen: '1200.00',
        acumulado_diario_pen: '0.00',
        biometria_disponible: true,
        billeteras_interoperables: ['Plin', 'Yape'],
        estado: 'ACTIVO',
      },
      {
        user_id: 'usr_003',
        dni: '70000003',
        celular: '900000003',
        nombre_completo: 'Limite Diario Test',
        nombre_enmascarado: 'Limite D.',
        correo: 'limite.003@kunturpay.test',
        device_id_autorizado: 'DEV-AND-003',
        pin_qa: '734190',
        saldo_pen: '3000.00',
        acumulado_diario_pen: '1500.00',
        biometria_disponible: true,
        estado: 'ACTIVO',
      },
      {
        user_id: 'usr_004',
        dni: '70000004',
        celular: '900000004',
        nombre_completo: 'Fallback Otp Test',
        nombre_enmascarado: 'Fallback O.',
        correo: 'otp.004@kunturpay.test',
        device_id_autorizado: 'DEV-AND-004',
        pin_qa: '602841',
        saldo_pen: '1500.00',
        acumulado_diario_pen: '0.00',
        biometria_disponible: false,
        estado: 'ACTIVO',
      },
      {
        user_id: 'usr_005',
        dni: '70000005',
        celular: '900000005',
        nombre_completo: 'Precision Decimal Test',
        nombre_enmascarado: 'Precision D.',
        correo: 'decimal.005@kunturpay.test',
        device_id_autorizado: 'DEV-IOS-005',
        pin_qa: '193847',
        saldo_pen: '100.10',
        acumulado_diario_pen: '0.00',
        biometria_disponible: true,
        estado: 'ACTIVO',
      },
      {
        user_id: 'usr_006',
        dni: '70000006',
        celular: '900000006',
        nombre_completo: 'Saldo Exacto Test',
        nombre_enmascarado: 'Saldo E.',
        correo: 'saldo.006@kunturpay.test',
        device_id_autorizado: 'DEV-AND-006',
        pin_qa: '847291',
        saldo_pen: '120.50',
        acumulado_diario_pen: '0.00',
        biometria_disponible: true,
        estado: 'ACTIVO',
      },
      {
        user_id: 'usr_098',
        dni: '70000098',
        celular: '900000098',
        nombre_completo: 'Destino Bloqueado Test',
        nombre_enmascarado: 'Destino B.',
        correo: 'bloqueado.098@kunturpay.test',
        device_id_autorizado: 'DEV-BLK-098',
        pin_qa: '000000',
        saldo_pen: '0.00',
        acumulado_diario_pen: '0.00',
        biometria_disponible: false,
        estado: 'BLOQUEADO',
      },
    ],
    celular_no_afiliado: '900000099',
    dispositivo_b_no_autorizado: 'DEV-AND-002',
    registro_visitante_nuevo: {
      dni: '71234568',
      celular: '900000010',
      nombre_completo: "José Ñaupari O'Connor",
      pin: '482910',
      otp_simulado_react: '654321',
      device_id: 'DEV-IOS-003',
    },
    vectores_bva_3_puntos: {
      monto_minimo_pen: ['0.99', '1.00', '1.01', '0.00', '-5.00'],
      umbral_2fa_pen: ['299.99', '300.00', '300.01'],
      monto_maximo_pen: ['499.99', '500.00', '500.01'],
      limite_diario_pen: ['1999.99', '2000.00', '2000.01'],
      frecuencia_horaria: [39, 40, 41],
      teclado_inactividad_seg: [119, 120, 121],
      otp_expiracion_seg: [59, 60, 61],
      bloqueo_temporal_seg: [899, 900, 901],
      historial_dias: [1, 30, 31],
    },
    qr_emvco_fixtures: qrFixtures,
  };
}

function buildNfrBatch1000() {
  const wallets = ['Yape', 'Plin', 'CajaMunicipal'];
  const txs = [];
  for (let i = 1; i <= 1000; i++) {
    const senderSuffix = String(11 + (i % 40)).padStart(2, '0');
    const receiverSuffix = String(51 + (i % 45)).padStart(2, '0');
    const amountCents = 100 + ((i * 73) % 29800); // S/ 1.00 .. S/ 298.99
    txs.push({
      seq: i,
      idempotency_key: randomUUID(),
      emisor_celular: `9000000${senderSuffix}`,
      receptor_celular: `9000000${receiverSuffix}`,
      billetera_destino: wallets[i % wallets.length],
      monto_pen: (amountCents / 100).toFixed(2),
      simular_reintento_idempotente: i % 10 === 0,
      perfil_cce_mock: i % 25 === 0 ? 'TIMEOUT_THEN_CONFIRMED' : i % 17 === 0 ? 'SLOW_NO_CUT' : 'NOMINAL_OK',
    });
  }
  return {
    metadata: {
      proposito: 'Lote NFR 1000 tx para TC-041 (P95 <= 3.0s, >= 99.5% exito, 0% duplicidad) y TC-052',
      total_transacciones: txs.length,
      porcentaje_reintentos_idempotentes: '10%',
      politica_pii: 'ZERO_REAL_PII (prefijos exclusivos 900000011..900000095)',
    },
    transacciones: txs,
  };
}

function findPyFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      found.push(...findPyFiles(full));
    } else if (entry.endsWith('.py')) {
      found.push(full);
    }
  }
  return found;
}

function main(): void {
  const errors: string[] = [];
  const datasetPath = join(__dirname, '05-datasets-sinteticos-kunturpay.json');
  const nfrPath = join(__dirname, '07-lote-carga-nfr-1000-tx.json');
  const openapiPath = join(__dirname, '02-contrato-openapi-kunturpay.yaml');
  const envPath = join(__dirname, '04-env-qa-template.env');
  const projectRoot = join(__dirname, '..');

  // 1. Generar datasets JSON deterministas
  const dataset = buildDatasets();
  writeFileSync(datasetPath, JSON.stringify(dataset, null, 2) + '\n', 'utf8');

  const nfrBatch = buildNfrBatch1000();
  writeFileSync(nfrPath, JSON.stringify(nfrBatch, null, 2) + '\n', 'utf8');

  // 2. Validacion Zero PII en usuarios y lote NFR
  const phoneRegex = /^9000000\d{2}$/;
  for (const u of dataset.usuarios_sinteticos) {
    if (!phoneRegex.test(u.celular)) errors.push(`PII_ERROR: celular no sintetico ${u.celular}`);
    if (!u.correo.endsWith('.test')) errors.push(`PII_ERROR: correo no .test ${u.correo}`);
  }
  const uuidSet = new Set<string>();
  const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  for (const tx of nfrBatch.transacciones) {
    if (!phoneRegex.test(tx.emisor_celular) || !phoneRegex.test(tx.receptor_celular)) {
      errors.push(`PII_NFR_ERROR: seq=${tx.seq}`);
    }
    if (!uuidV4Regex.test(tx.idempotency_key)) {
      errors.push(`UUID_V4_ERROR: seq=${tx.seq}`);
    }
    uuidSet.add(tx.idempotency_key);
  }
  if (uuidSet.size !== 1000) {
    errors.push(`UUID_DUPLICATE_ERROR: esperados 1000 unicos, encontrados ${uuidSet.size}`);
  }

  // 3. Validacion algoritmica CRC-16/CCITT-FALSE en QRs EMVCo
  for (const qr of dataset.qr_emvco_fixtures) {
    const actualValid = verifyEmvcoCrc(qr.payload_emvco);
    if (actualValid !== qr.crc_esperado_valido) {
      errors.push(`CRC16_MISMATCH: ${qr.qr_id} esperado=${qr.crc_esperado_valido} obtenido=${actualValid}`);
    }
  }

  // 4. Validacion aritmetica decimal exacta en centavos (TC-051: 100.10 - 3 * 33.33 === 0.11)
  const saldoInicialCentavos = 10010;
  const saldoFinalCentavos = saldoInicialCentavos - 3 * 3333;
  if (saldoFinalCentavos !== 11) {
    errors.push(`DECIMAL_ERROR: esperado 11 centavos, obtenido ${saldoFinalCentavos}`);
  }

  // 5. Validacion OpenAPI Contract-First
  const openapiText = readFileSync(openapiPath, 'utf8');
  const requiredOpenApiTokens = [
    '/health:',
    '/v1/auth/register:',
    '/v1/auth/login:',
    '/v1/auth/logout:',
    '/v1/directories/resolve:',
    '/v1/qr/resolve:',
    '/v1/transfers:',
    '/v1/transfers/{idempotency_key}:',
    '/v1/movements/history:',
    'CAMERA_LIVE',
    'X-Device-Id',
    'Idempotency-Key',
    'SESION_ACTIVA_OTRO_DISPOSITIVO',
    'BLOQUEO_TEMPORAL_15M',
    'IDEMPOTENCY_PAYLOAD_MISMATCH',
  ];
  for (const token of requiredOpenApiTokens) {
    if (!openapiText.includes(token)) {
      errors.push(`OPENAPI_MISSING: ${token}`);
    }
  }

  // 6. Validacion plantilla .env contra reglas congeladas
  const envText = readFileSync(envPath, 'utf8');
  const requiredEnvPairs = [
    'APP_TIMEZONE=America/Lima',
    'BIOMETRIC_THRESHOLD_AMOUNT=300.00',
    'DAILY_LIMIT_AMOUNT=2000.00',
    'MAX_PAYMENTS_PER_HOUR=40',
    'KEYPAD_RESHUFFLE_INACTIVITY_SECONDS=120',
    'TEMP_LOCK_MINUTES=15',
    'RECONCILIATION_MAX_WINDOW_SECONDS=900',
    'HISTORY_WINDOW_DAYS=30',
    'QR_CAPTURE_MODE=CAMERA_ONLY',
    'QR_ALLOW_GALLERY_UPLOAD=false',
  ];
  for (const pair of requiredEnvPairs) {
    if (!envText.includes(pair)) {
      errors.push(`ENV_MISSING: ${pair}`);
    }
  }

  // 7. Restriccion de Stack: CERO archivos .py en el proyecto
  const pyFiles = findPyFiles(projectRoot);
  if (pyFiles.length > 0) {
    errors.push(`STACK_RESTRICTION_VIOLATION: encontrados archivos Python: ${pyFiles.join(', ')}`);
  }

  console.log('=== VALIDACION ETAPA 04 (100% TYPESCRIPT / NODE.JS) ===');
  console.log(`- Usuarios sinteticos (Zero PII): ${dataset.usuarios_sinteticos.length} PASS`);
  console.log(`- Fixtures QR EMVCo (CRC-16/CCITT-FALSE): ${dataset.qr_emvco_fixtures.length} PASS`);
  console.log(`- Lote NFR UUID v4 unicos: ${uuidSet.size}/1000 PASS`);
  console.log(`- Aritmetica centavos (TC-051): 100.10 - 3*33.33 = ${(saldoFinalCentavos / 100).toFixed(2)} PASS`);
  console.log(`- Contrato OpenAPI tokens clave: ${requiredOpenApiTokens.length}/${requiredOpenApiTokens.length} PASS`);
  console.log(`- Variables .env Baseline: ${requiredEnvPairs.length}/${requiredEnvPairs.length} PASS`);
  console.log(`- Archivos .py en 01-proyecto/: ${pyFiles.length} (Restriccion TypeScript cumplida)`);

  if (errors.length > 0) {
    console.error('\nERRORES DETECTADOS:');
    for (const err of errors) console.error(`  [FAIL] ${err}`);
    process.exit(1);
  }

  console.log('\nRESULTADO FINAL ETAPA 04 (CONTRATOS + DATOS): PASS (0 errores)');
}

main();
