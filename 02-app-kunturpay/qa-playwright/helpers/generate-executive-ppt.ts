import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PptxGenJSImport from 'pptxgenjs';

const PptxGenJS: typeof PptxGenJSImport =
  (PptxGenJSImport as unknown as { default?: typeof PptxGenJSImport }).default ?? PptxGenJSImport;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..', '..', '..');
const EVIDENCE_DIR = path.join(
  WORKSPACE_ROOT,
  '01-proyecto',
  '05-etapa-05-ejecucion-defectos-evidencias',
  'evidencias',
);
const OUTPUT_PPT = path.join(
  WORKSPACE_ROOT,
  '01-proyecto',
  '06-etapa-06-cierre-y-presentacion',
  '02-presentacion-ejecutiva-qa.pptx',
);

// Corporate Fintech Palette
const C = {
  navy: '0B1F3A',
  navyLight: '16325B',
  teal: '0D9488',
  tealSoft: 'E6F6F4',
  green: '059669',
  greenSoft: 'DCFCE7',
  amber: 'D97706',
  amberSoft: 'FEF3C7',
  red: 'DC2626',
  redSoft: 'FEE2E2',
  slateBg: 'F4F7FA',
  white: 'FFFFFF',
  border: 'CBD5E1',
  textDark: '0F172A',
  textMuted: '475569',
  purple: '6366F1',
  purpleSoft: 'EEF2FF',
};

const FONT = 'Segoe UI';
const TOTAL_SLIDES = 13;

function evidenceImg(relPath: string): string {
  const full = path.join(EVIDENCE_DIR, relPath);
  if (!fs.existsSync(full)) {
    throw new Error(`No se encontró la captura real requerida: ${full}`);
  }
  return full;
}

function addChrome(
  slide: PptxGenJSImport.Slide,
  title: string,
  badge: string,
  badgeColor: string,
  slideNum: number,
) {
  slide.background = { color: C.slateBg };

  // Top header bar
  slide.addShape('rect', { x: 0, y: 0, w: 13.333, h: 0.78, fill: { color: C.navy }, line: { color: C.navy } });
  slide.addShape('rect', { x: 0, y: 0.78, w: 13.333, h: 0.05, fill: { color: C.teal }, line: { color: C.teal } });

  // Title
  slide.addText(title, {
    x: 0.45,
    y: 0.14,
    w: 9.2,
    h: 0.5,
    fontFace: FONT,
    fontSize: 19,
    bold: true,
    color: C.white,
    valign: 'middle',
  });

  // Right Pill Badge
  slide.addShape('roundRect', {
    x: 9.85,
    y: 0.2,
    w: 3.05,
    h: 0.38,
    fill: { color: badgeColor },
    line: { color: badgeColor },
    rectRadius: 0.08,
  });
  slide.addText(badge, {
    x: 9.85,
    y: 0.2,
    w: 3.05,
    h: 0.38,
    fontFace: FONT,
    fontSize: 9.5,
    bold: true,
    color: C.white,
    align: 'center',
    valign: 'middle',
  });

  // Footer
  slide.addShape('line', {
    x: 0.45,
    y: 7.05,
    w: 12.43,
    h: 0,
    line: { color: C.border, width: 0.75 },
  });
  slide.addText('KunturPay QA · STLC ISTQB CTFL v4.0 · Jean Salas Yupanqui (DMC)', {
    x: 0.45,
    y: 7.1,
    w: 9.5,
    h: 0.3,
    fontFace: FONT,
    fontSize: 9,
    color: C.textMuted,
  });
  slide.addText(`${slideNum} / ${TOTAL_SLIDES}`, {
    x: 11.8,
    y: 7.1,
    w: 1.08,
    h: 0.3,
    fontFace: FONT,
    fontSize: 9,
    bold: true,
    color: C.navy,
    align: 'right',
  });
}

function addKpiCard(
  slide: PptxGenJSImport.Slide,
  x: number,
  y: number,
  w: number,
  h: number,
  value: string,
  label: string,
  accent: string,
  sub?: string,
) {
  slide.addShape('roundRect', {
    x,
    y,
    w,
    h,
    fill: { color: C.white },
    line: { color: C.border, width: 1 },
    rectRadius: 0.08,
  });
  slide.addShape('rect', {
    x,
    y,
    w,
    h: 0.08,
    fill: { color: accent },
    line: { color: accent },
  });
  slide.addText(value, {
    x: x + 0.12,
    y: y + 0.18,
    w: w - 0.24,
    h: 0.55,
    fontFace: FONT,
    fontSize: 25,
    bold: true,
    color: accent,
    align: 'center',
    valign: 'middle',
  });
  slide.addText(label, {
    x: x + 0.1,
    y: y + 0.74,
    w: w - 0.2,
    h: 0.36,
    fontFace: FONT,
    fontSize: 10.5,
    bold: true,
    color: C.textDark,
    align: 'center',
    valign: 'top',
  });
  if (sub) {
    slide.addText(sub, {
      x: x + 0.1,
      y: y + 1.08,
      w: w - 0.2,
      h: 0.3,
      fontFace: FONT,
      fontSize: 8.8,
      color: C.textMuted,
      align: 'center',
    });
  }
}

function addCard(
  slide: PptxGenJSImport.Slide,
  x: number,
  y: number,
  w: number,
  h: number,
  header: string,
  accent: string,
) {
  slide.addShape('roundRect', {
    x,
    y,
    w,
    h,
    fill: { color: C.white },
    line: { color: C.border, width: 1 },
    rectRadius: 0.08,
  });
  slide.addShape('rect', {
    x,
    y,
    w,
    h: 0.42,
    fill: { color: accent },
    line: { color: accent },
  });
  slide.addText(header, {
    x: x + 0.14,
    y: y + 0.04,
    w: w - 0.28,
    h: 0.34,
    fontFace: FONT,
    fontSize: 11.5,
    bold: true,
    color: C.white,
    valign: 'middle',
  });
}

function addPhoneFrame(
  slide: PptxGenJSImport.Slide,
  x: number,
  y: number,
  w: number,
  h: number,
  imgPath: string,
  caption: string,
) {
  slide.addShape('roundRect', {
    x,
    y,
    w,
    h,
    fill: { color: C.white },
    line: { color: C.navyLight, width: 1.5 },
    rectRadius: 0.12,
  });
  slide.addImage({
    path: imgPath,
    x: x + 0.08,
    y: y + 0.08,
    w: w - 0.16,
    h: h - 0.56,
    sizing: { type: 'contain', w: w - 0.16, h: h - 0.56 },
  });
  slide.addText(caption, {
    x: x + 0.08,
    y: y + h - 0.44,
    w: w - 0.16,
    h: 0.38,
    fontFace: FONT,
    fontSize: 8.5,
    bold: true,
    color: C.navy,
    align: 'center',
    valign: 'middle',
  });
}

async function buildDeck() {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'Jean Salas Yupanqui';
  pptx.company = 'DMC';
  pptx.subject = 'Proyecto Final QA — KunturPay (ISTQB CTFL v4.0 + Playwright/TS)';
  pptx.title = 'KunturPay — Informe Ejecutivo y Técnico de Calidad QA';

  // =========================================================================
  // SLIDE 1 — PORTADA EJECUTIVA (Rúbrica #1a)
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.navy };

    // Left vertical accent stripe
    s.addShape('rect', { x: 0, y: 0, w: 0.28, h: 7.5, fill: { color: C.teal }, line: { color: C.teal } });
    // Decorative right panel
    s.addShape('rect', { x: 8.85, y: 0, w: 4.483, h: 7.5, fill: { color: C.navyLight }, line: { color: C.navyLight } });

    // Program Pill
    s.addShape('roundRect', {
      x: 0.75,
      y: 0.75,
      w: 5.2,
      h: 0.42,
      fill: { color: C.teal },
      line: { color: C.teal },
      rectRadius: 0.08,
    });
    s.addText('PROYECTO FINAL · ESPECIALIZACIÓN QA — DMC', {
      x: 0.75,
      y: 0.75,
      w: 5.2,
      h: 0.42,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: C.white,
      align: 'center',
      valign: 'middle',
    });

    // Main Title
    s.addText('KunturPay', {
      x: 0.75,
      y: 1.45,
      w: 7.8,
      h: 0.85,
      fontFace: FONT,
      fontSize: 44,
      bold: true,
      color: C.white,
    });
    s.addText('Pago Inmediato Interoperable P2P y QR + Acceso Seguro', {
      x: 0.75,
      y: 2.32,
      w: 7.8,
      h: 0.8,
      fontFace: FONT,
      fontSize: 22,
      bold: true,
      color: '5EEAD4',
    });
    s.addText(
      'Aseguramiento de la Calidad End-to-End (STLC ISTQB CTFL v4.0 · ISO 29119 · ISO 25010)\nOrquestado con Skills IA, App Fullstack Node 24/React PWA y Automatización Playwright TypeScript',
      {
        x: 0.75,
        y: 3.25,
        w: 7.8,
        h: 0.95,
        fontFace: FONT,
        fontSize: 12.5,
        color: 'E2E8F0',
        lineSpacingMultiple: 1.25,
      },
    );

    // Student & Repo Box
    s.addShape('roundRect', {
      x: 0.75,
      y: 4.65,
      w: 7.65,
      h: 2.1,
      fill: { color: '102A4C' },
      line: { color: C.teal, width: 1.2 },
      rectRadius: 0.1,
    });
    s.addText(
      [
        { text: 'Alumno: ', options: { bold: true, color: '5EEAD4' } },
        { text: 'Jean Salas Yupanqui\n', options: { bold: true, color: C.white } },
        { text: 'Institución: ', options: { bold: true, color: '5EEAD4' } },
        { text: 'DMC — Especialización en Quality Assurance\n', options: { color: C.white } },
        { text: 'Build Certificado: ', options: { bold: true, color: '5EEAD4' } },
        { text: 'v2.0.1-local  |  Fecha: 17/12/2026\n', options: { color: 'E2E8F0' } },
        { text: 'Repositorio GitHub: ', options: { bold: true, color: '5EEAD4' } },
        { text: 'https://github.com/SalasJean/dmc-proyecto-final-kunturpay-qa', options: { color: '93C5FD', underline: { style: 'sng' } } },
      ],
      {
        x: 1.0,
        y: 4.82,
        w: 7.2,
        h: 1.75,
        fontFace: FONT,
        fontSize: 13,
        lineSpacingMultiple: 1.4,
      },
    );

    // Right Panel: Executive Stamp + Phone preview
    s.addShape('roundRect', {
      x: 9.25,
      y: 0.7,
      w: 3.65,
      h: 1.35,
      fill: { color: C.green },
      line: { color: C.green },
      rectRadius: 0.12,
    });
    s.addText('VEREDICTO OFICIAL: GO', {
      x: 9.25,
      y: 0.82,
      w: 3.65,
      h: 0.45,
      fontFace: FONT,
      fontSize: 17,
      bold: true,
      color: C.white,
      align: 'center',
    });
    s.addText('53/53 Casos Formales + 4/4 SBTM\n100.0% PASSED · 0 Defectos Abiertos', {
      x: 9.25,
      y: 1.3,
      w: 3.65,
      h: 0.65,
      fontFace: FONT,
      fontSize: 11,
      color: C.white,
      align: 'center',
    });

    addPhoneFrame(
      s,
      9.75,
      2.3,
      2.65,
      4.65,
      evidenceImg('TC-009/captura_ui.png'),
      'PWA KunturPay Real · Evidencia TC-009',
    );
  }

  // =========================================================================
  // SLIDE 2 — CASO DE NEGOCIO Y DESAFÍO DE CALIDAD (Rúbrica #1b)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(s, 'Caso de Negocio y Desafío de Calidad (KunturPay Q3)', 'CASO DE NEGOCIO', C.teal, 2);

    // Top 4 KPI Cards (Business context)
    addKpiCard(s, 0.45, 1.05, 2.95, 1.45, '800,000+', 'Usuarios Activos', C.navy, 'Billetera interoperable CCE Perú');
    addKpiCard(s, 3.62, 1.05, 2.95, 1.45, '3.2% ($45k)', 'Dolor Histórico', C.red, 'Cobros duplicados y multas SBS/INDECOPI');
    addKpiCard(s, 6.79, 1.05, 2.95, 1.45, '250k / <=3.0s', 'Meta Escala & SLA', C.teal, 'Pico usuarios · >= 99.5% éxito · 0% dup.');
    addKpiCard(s, 9.96, 1.05, 2.92, 1.45, '24.0 h QA', 'Ventana Asignada', C.amber, 'Priorización estricta basada en RBT');

    // Left Card: Dolor y Deuda Inicial
    addCard(s, 0.45, 2.75, 6.05, 4.05, 'Situación Inicial: Deuda de Calidad Detectada en Shift-Left', C.red);
    s.addText(
      [
        { text: '• Contradicción bloqueante en 2FA (RF-04): ', options: { bold: true, color: C.textDark } },
        { text: 'regla original ambigua en S/ 300.00 resuelta en Gate 1 como >= S/ 300.00 (CC-01).\n', options: { color: C.textMuted } },
        { text: '• Brechas de fraude y seguridad: ', options: { bold: true, color: C.textDark } },
        { text: 'no existían HUs formales de Registro ni Login seguro, ni bloqueo a carga de QR por galería.\n', options: { color: C.textMuted } },
        { text: '• Ambigüedad ante timeouts CCE (> 5s): ', options: { bold: true, color: C.textDark } },
        { text: 'riesgo de doble cobro por reintentos del cliente sin idempotency_key ligado al dispositivo.\n', options: { color: C.textMuted } },
        { text: '• Límite diario y zona horaria sin definir: ', options: { bold: true, color: C.textDark } },
        { text: 'riesgo de evasión de tope S/ 2,000.00 cambiando el reloj móvil.', options: { color: C.textMuted } },
      ],
      { x: 0.65, y: 3.3, w: 5.65, h: 3.35, fontFace: FONT, fontSize: 11.5, lineSpacingMultiple: 1.35 },
    );

    // Right Card: Intervención QA + IA (Shift-Left)
    addCard(s, 6.8, 2.75, 6.08, 4.05, 'Valor Entregado por el Enfoque QA Senior + Skills IA', C.green);
    s.addText(
      [
        { text: '• 40 hallazgos cerrados antes de programar (Etapa 01): ', options: { bold: true, color: C.textDark } },
        { text: 'auditoría INVEST, Edge Cases y RNF congelados con Three Amigos (CC-01..CC-05).\n', options: { color: C.textMuted } },
        { text: '• 95.2% de prevención temprana (Shift-Left): ', options: { bold: true, color: C.textDark } },
        { text: '40 ambigüedades prevenidas en requisitos vs. solo 2 hallazgos en ejecución dinámica.\n', options: { color: C.textMuted } },
        { text: '• 0% cobros duplicados verificado en sistema real: ', options: { bold: true, color: C.textDark } },
        { text: 'idempotencia UUID v4, locks atómicos y reversa automática a los 15 minutos.\n', options: { color: C.textMuted } },
        { text: '• Evidencia auditable ante SBS / INDECOPI: ', options: { bold: true, color: C.textDark } },
        { text: 'trazabilidad 100% RTM y 53 carpetas individuales anonimizadas (Zero-PII).', options: { color: C.textMuted } },
      ],
      { x: 7.0, y: 3.3, w: 5.68, h: 3.35, fontFace: FONT, fontSize: 11.5, lineSpacingMultiple: 1.35 },
    );
  }

  // =========================================================================
  // SLIDE 3 — RESUMEN DEL SISTEMA TESTEADO Y ARQUITECTURA (Rúbrica #1c)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(s, 'Resumen del Sistema Testeado y Flujo STLC End-to-End', 'SISTEMA A TESTEAR', C.navyLight, 3);

    // Architecture 3 boxes
    addCard(s, 0.45, 1.05, 3.95, 3.15, 'Frontend: React 19 PWA Móvil', C.teal);
    s.addText(
      '• Emulación real móvil iOS 15+ / Android\n• Teclado numérico aleatorio (reshuffle 120s)\n• Lector QR EMVCo solo cámara en vivo\n• Modal 2FA (Biometría + Fallback OTP 60s)\n• Constancias 8 dígitos + Historial 30 días\n• Service Worker Zero-PII (sin caché de saldo)',
      { x: 0.62, y: 1.6, w: 3.6, h: 2.45, fontFace: FONT, fontSize: 11, color: C.textDark, lineSpacingMultiple: 1.35 },
    );

    addCard(s, 4.68, 1.05, 3.95, 3.15, 'Backend: Node.js v24 + Express 5 TS', C.navy);
    s.addText(
      '• 9 endpoints REST (OpenAPI 3.0.3)\n• Sesión única estricta por X-Device-Id\n• Validador CRC-16/CCITT-FALSE real\n• Stub CCE determinista (> 5s y reversa 15m)\n• Reloj virtual QA (/qa/clock, America/Lima)\n• Log masking automático (Zero-PII / ***)',
      { x: 4.85, y: 1.6, w: 3.6, h: 2.45, fontFace: FONT, fontSize: 11, color: C.textDark, lineSpacingMultiple: 1.35 },
    );

    addCard(s, 8.91, 1.05, 3.97, 3.15, 'QA Automation: Playwright + TS', C.purple);
    s.addText(
      '• Pila 100% TypeScript (cero Python)\n• 5 Page Objects (POM) + APIRequestContext\n• 6 specs automatizadas (53 TC + 4 SBTM)\n• Datasets sintéticos 900000001–900000099\n• Evidencia automática MD + JSON + PNG\n• Regresión completa ejecutable en 47.6 s',
      { x: 9.08, y: 1.6, w: 3.65, h: 2.45, fontFace: FONT, fontSize: 11, color: C.textDark, lineSpacingMultiple: 1.35 },
    );

    // STLC 6-Stage Flow Strip at Bottom
    s.addText('Flujo STLC ISTQB CTFL v4.0 Aplicado con 10 Skills IA + 3 Quality Gates Humanos (HITL)', {
      x: 0.45,
      y: 4.42,
      w: 12.4,
      h: 0.35,
      fontFace: FONT,
      fontSize: 12.5,
      bold: true,
      color: C.navy,
    });

    const stages = [
      { n: 'E01', t: 'Análisis HU\nINVEST + RNF', sub: 'Gate 1 · 40/40', col: C.navy },
      { n: 'E02', t: 'Plan RBT\nR = I x P', sub: '24.0 h · R-01..10', col: C.navyLight },
      { n: 'E03', t: 'Diseño + SBTM\nGherkin + RTM', sub: 'Gate 2 · 53 TC', col: C.teal },
      { n: 'E04', t: 'Entorno/Datos\nOpenAPI + Stub', sub: 'Gate 3 · 8/8 Smk', col: C.purple },
      { n: 'E05', t: 'Ejecución\nPlaywright TS', sub: '57/57 PASS', col: C.amber },
      { n: 'E06', t: 'Cierre QA\nRTM + PPT', sub: 'Veredicto GO', col: C.green },
    ];
    stages.forEach((st, idx) => {
      const bx = 0.45 + idx * 2.11;
      s.addShape('roundRect', {
        x: bx,
        y: 4.88,
        w: 1.92,
        h: 1.85,
        fill: { color: C.white },
        line: { color: st.col, width: 1.5 },
        rectRadius: 0.1,
      });
      s.addShape('rect', { x: bx, y: 4.88, w: 1.92, h: 0.42, fill: { color: st.col }, line: { color: st.col } });
      s.addText(st.n, {
        x: bx,
        y: 4.88,
        w: 1.92,
        h: 0.42,
        fontFace: FONT,
        fontSize: 13,
        bold: true,
        color: C.white,
        align: 'center',
        valign: 'middle',
      });
      s.addText(st.t, {
        x: bx + 0.08,
        y: 5.42,
        w: 1.76,
        h: 0.72,
        fontFace: FONT,
        fontSize: 10.5,
        bold: true,
        color: C.textDark,
        align: 'center',
        valign: 'middle',
      });
      s.addText(st.sub, {
        x: bx + 0.08,
        y: 6.22,
        w: 1.76,
        h: 0.36,
        fontFace: FONT,
        fontSize: 9.5,
        bold: true,
        color: st.col,
        align: 'center',
      });
    });
  }

  // =========================================================================
  // SLIDE 4 — PRINCIPALES FUNCIONALIDADES DEL SISTEMA (Rúbrica #1d)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(s, 'Principales Funcionalidades Certificadas (7 HUs · 8 RFs · 5 RNFs)', 'FUNCIONALIDADES', C.teal, 4);

    addCard(s, 0.45, 1.05, 3.98, 5.75, '1. Acceso Seguro (HU-00A · HU-00B)', C.navy);
    s.addText(
      [
        { text: 'RF-07 · Registro Oficial:\n', options: { bold: true, color: C.navy } },
        { text: '• DNI (8 dígitos), celular (+51/9 dígitos) con OTP simulado en PWA (TTL 60s), nombre manual Unicode y clave de 6 dígitos.\n• Unicidad estricta (HTTP 409) y vinculación inmediata a device_id.\n\n', options: { color: C.textDark } },
        { text: 'RF-08 · Login Blindado:\n', options: { bold: true, color: C.navy } },
        { text: '• Teclado numérico aleatorio en cada carga y reorganización automática cada 2 min (120s).\n• Sesión única estricta: Dispositivo B rechazado en tiempo real (HTTP 403).\n• Bloqueo temporal de 15 min al 3er fallo con restablecimiento automático.', options: { color: C.textDark } },
      ],
      { x: 0.62, y: 1.62, w: 3.64, h: 5.0, fontFace: FONT, fontSize: 10.8, lineSpacingMultiple: 1.3 },
    );

    addCard(s, 4.68, 1.05, 3.98, 5.75, '2. Pagos P2P y QR (HU-01 · HU-02)', C.teal);
    s.addText(
      [
        { text: 'RF-01 · Transferencia P2P Celular:\n', options: { bold: true, color: C.teal } },
        { text: '• Normalización +51/espacios, directorio CCE con nombre enmascarado ("César M.") y selección de billetera (Yape/Plin).\n• Montos S/ 1.00–S/ 500.00 (exactitud decimal).\n\n', options: { color: C.textDark } },
        { text: 'RF-02 [CC-02] · Pago QR Presencial:\n', options: { bold: true, color: C.teal } },
        { text: '• Exclusivamente cámara en vivo (0 input[type=file], prohibida galería/WhatsApp).\n• Validación CRC-16 EMVCo y bloqueo readonly en monto de QR dinámico.\n\n', options: { color: C.textDark } },
        { text: 'RF-04 [CC-01] · 2FA Obligatorio:\n', options: { bold: true, color: C.teal } },
        { text: '• Exigido para >= S/ 300.00; fallback directo a OTP 60s; 3 fallos bloquean 15 min.', options: { color: C.textDark } },
      ],
      { x: 4.85, y: 1.62, w: 3.64, h: 5.0, fontFace: FONT, fontSize: 10.8, lineSpacingMultiple: 1.25 },
    );

    addCard(s, 8.91, 1.05, 3.97, 5.75, '3. Control y Constancias (HU-03A/B/C)', C.purple);
    s.addText(
      [
        { text: 'RF-03 · Límites Regulatorios:\n', options: { bold: true, color: C.purple } },
        { text: '• Tope acumulado <= S/ 2,000.00 diarios (reinicio 00:00:00 America/Lima UTC-5).\n• Tope operativo <= 40 pagos/hora (HTTP 429 en #41) y reserva/liberación en pendientes.\n\n', options: { color: C.textDark } },
        { text: 'RF-05 · Idempotencia y Resiliencia:\n', options: { bold: true, color: C.purple } },
        { text: '• idempotency_key UUID v4 ligado al móvil.\n• Timeout CCE > 5s → PENDIENTE_VERIFICACION (HTTP 202) → reconciliación o reversa 15 min.\n\n', options: { color: C.textDark } },
        { text: 'RF-06 [CC-03] · Constancias e Historial:\n', options: { bold: true, color: C.purple } },
        { text: '• Código de 8 dígitos, Push/Email asíncrono, historial 30 días en los 4 estados y compartir por WhatsApp/Correo.', options: { color: C.textDark } },
      ],
      { x: 9.08, y: 1.62, w: 3.63, h: 5.0, fontFace: FONT, fontSize: 10.8, lineSpacingMultiple: 1.25 },
    );
  }

  // =========================================================================
  // SLIDE 5 — ESTRATEGIA BASADA EN RIESGOS — RBT (Rúbrica #1e)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(s, 'Estrategia Basada en Riesgos (RBT — Presupuesto 24.0 h)', 'ESTRATEGIA RBT', C.red, 5);

    // Left: RBT Table (R-01..R-10)
    const rbtRows: PptxGenJSImport.TableRow[] = [
      [
        { text: 'ID', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
        { text: 'Módulo / Riesgo Clave', options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: 'R', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
        { text: 'Prio', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
        { text: 'Horas', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
      ],
      ['R-01', 'HU-03B: Idempotencia UUID v4, CCE >5s y reversa 15m', '25', 'P1', '4.5 h'],
      ['R-02', 'HU-00B: Teclado aleatorio 2m y sesión única device_id', '20', 'P1', '3.0 h'],
      ['R-03', 'HU-02: QR solo cámara, CRC, dinámico y 2FA >=300', '20', 'P1', '3.0 h'],
      ['R-04', 'HU-01: P2P celular +51, directorio PII y 2FA >=300', '20', 'P1', '2.5 h'],
      ['R-05', 'HU-03A: Tope diario S/ 2,000 (UTC-5) y 40 pagos/h', '16', 'P1', '2.0 h'],
      ['R-06', 'HU-00A: Registro DNI, OTP React, unicidad 409', '12', 'P2', '2.0 h'],
      ['R-07', 'RNF-01/04: SLA P95 <=3.0s y PWA iOS 15+ / Android', '12', 'P2', '2.0 h'],
      ['R-08', 'HU-03C: Constancia 8 dígitos, Push/Email e historial 30d', '9', 'P3', '2.0 h'],
      ['R-09', 'ALT-01/03: UX No afiliado y permiso cámara denegado', '6', 'P3', '1.5 h'],
      ['R-10', 'HU-03C (CC-03): Smoke compartir comprobante 4 estados', '4', 'P4', '1.5 h'],
    ].map((r, i) => {
      if (i === 0) return r as PptxGenJSImport.TableRow;
      const arr = r as string[];
      const bg = i % 2 === 1 ? C.white : 'F8FAFC';
      const prioCol = arr[3] === 'P1' ? C.red : arr[3] === 'P2' ? C.amber : arr[3] === 'P3' ? C.teal : C.textMuted;
      return [
        { text: arr[0], options: { bold: true, fill: { color: bg }, align: 'center', color: C.navy } },
        { text: arr[1], options: { fill: { color: bg }, color: C.textDark } },
        { text: arr[2], options: { bold: true, fill: { color: bg }, align: 'center', color: C.textDark } },
        { text: arr[3], options: { bold: true, fill: { color: bg }, align: 'center', color: prioCol } },
        { text: arr[4], options: { fill: { color: bg }, align: 'center', color: C.textDark } },
      ];
    });

    s.addTable(rbtRows, {
      x: 0.45,
      y: 1.05,
      w: 7.75,
      colW: [0.7, 4.75, 0.65, 0.75, 0.9],
      fontFace: FONT,
      fontSize: 9.5,
      border: { pt: 0.6, color: C.border },
      margin: [4, 5, 4, 5],
    });

    // Right Top: Native Bar Chart of Effort Distribution
    s.addShape('roundRect', {
      x: 8.45,
      y: 1.05,
      w: 4.43,
      h: 3.3,
      fill: { color: C.white },
      line: { color: C.border, width: 1 },
      rectRadius: 0.08,
    });
    s.addText('Distribución del Esfuerzo QA (24.0 h)', {
      x: 8.6,
      y: 1.15,
      w: 4.1,
      h: 0.32,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: C.navy,
    });
    s.addChart('bar', [
      {
        name: 'Horas QA',
        labels: ['P1 (Crítico)', 'P2 (Alto)', 'P3 (Medio)', 'P4 (Bajo)'],
        values: [15.0, 4.0, 3.5, 1.5],
      },
    ], {
      x: 8.58,
      y: 1.5,
      w: 4.18,
      h: 2.75,
      barDir: 'bar',
      showLegend: false,
      showValue: true,
      dataLabelColor: C.textDark,
      dataLabelFontSize: 10,
      chartColors: [C.red, C.amber, C.teal, C.textMuted],
      valAxisMaxVal: 18,
      catAxisLabelFontSize: 9.5,
      valAxisLabelFontSize: 8.5,
    });

    // Right Bottom: Key Strategy Box
    addCard(s, 8.45, 4.55, 4.43, 2.25, 'Regla de Oro RBT & Criterios Go/No-Go', C.navy);
    s.addText(
      '• Concentración P1 + P2: 19.0 h = 79.2%\n  (estándar ISTQB 65%–80% cumplido).\n• Pirámide de pruebas: 40% Unit / 30% API /\n  20% E2E PWA / 10% Exploratorio SBTM.\n• Regla GO: 0 defectos críticos, 100% P1 PASS,\n  >= 95% P2 PASS y 0% cobros duplicados.',
      { x: 8.62, y: 5.08, w: 4.1, h: 1.65, fontFace: FONT, fontSize: 10, color: C.textDark, lineSpacingMultiple: 1.3 },
    );
  }

  // =========================================================================
  // SLIDE 6 — ESCENARIOS EXPLORATORIOS SBTM (Rúbrica #1f)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(s, 'Escenarios Exploratorios — SBTM, SFDPOT y Error Guessing', 'EXPLORATORIO SBTM', C.purple, 6);

    // Left: 4 Charters Table
    const sbtmRows: PptxGenJSImport.TableRow[] = [
      [
        { text: 'Charter', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
        { text: 'Misión Exploratoria & Hipótesis Clave (SFDPOT / EG)', options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: 'Riesgo', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
        { text: 'Estado', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
      ],
      [
        'CH-01\n(SBTM-001)',
        'Resiliencia transaccional y concurrencia: 2 pendientes simultáneas por S/ 200.00 + reversa selectiva y conservación del cupo.',
        'R-01',
        'PASSED',
      ],
      [
        'CH-02\n(SBTM-002)',
        'Integridad de acceso: limpieza de dígitos parciales al reorganizar teclado tras 120s + rechazo de token clonado en otro device_id.',
        'R-02\nR-06',
        'PASSED',
      ],
      [
        'CH-03\n(SBTM-003)',
        'Ataque presencial QR: rechazo de moneda extranjera (USD 840) + remoción del atributo readonly en DOM bloqueada server-side (400).',
        'R-03\nR-04',
        'PASSED',
      ],
      [
        'CH-04\n(SBTM-004)',
        'PWA móvil y Zero-PII: usabilidad en viewport compacto 375x667 + borrado total de saldo/tokens en localStorage/DOM tras logout.',
        'R-05\nR-07',
        'PASSED',
      ],
    ].map((r, i) => {
      if (i === 0) return r as PptxGenJSImport.TableRow;
      const arr = r as string[];
      const bg = i % 2 === 1 ? C.white : 'F8FAFC';
      return [
        { text: arr[0], options: { bold: true, fill: { color: bg }, align: 'center', color: C.purple } },
        { text: arr[1], options: { fill: { color: bg }, color: C.textDark } },
        { text: arr[2], options: { bold: true, fill: { color: bg }, align: 'center', color: C.navy } },
        { text: arr[3], options: { bold: true, fill: { color: C.greenSoft }, align: 'center', color: C.green } },
      ];
    });

    s.addTable(sbtmRows, {
      x: 0.45,
      y: 1.05,
      w: 8.85,
      colW: [1.3, 5.6, 0.9, 1.05],
      fontFace: FONT,
      fontSize: 10,
      border: { pt: 0.6, color: C.border },
      margin: [6, 6, 6, 6],
    });

    // Bottom Summary Cards under table
    addKpiCard(s, 0.45, 5.35, 2.8, 1.45, '4 / 4', 'Charters Time-Boxed', C.green, 'TBS ~75% Test / 15% Bug / 10% Setup');
    addKpiCard(s, 3.47, 5.35, 2.8, 1.45, '20', 'Hipótesis SFDPOT', C.purple, 'Structure · Function · Data · Platform · Ops · Time');
    addKpiCard(s, 6.49, 5.35, 2.8, 1.45, '8', 'Heurísticas Error Guessing', C.teal, 'Tampering DOM, USD 840, Zero-PII cache');

    // Right Real Screenshot from SBTM-003
    addPhoneFrame(
      s,
      9.6,
      1.05,
      3.25,
      5.75,
      evidenceImg('SBTM-003/captura_hyp11.png'),
      'Evidencia Real SBTM-003 · QR USD 840 Bloqueado',
    );
  }

  // =========================================================================
  // SLIDE 7 — RESUMEN DE CASOS DE PRUEBA Y COBERTURA RTM (Rúbrica #1g)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(s, 'Resumen de Casos de Prueba y Trazabilidad RTM (100%)', 'DISEÑO Y RTM', C.teal, 7);

    // Top 4 KPI Cards
    addKpiCard(s, 0.45, 1.05, 2.95, 1.42, '53 + 4', 'Casos Formales + SBTM', C.navy, '57 pruebas automatizadas en Playwright');
    addKpiCard(s, 3.62, 1.05, 2.95, 1.42, '90.6%', 'Casos en P1 + P2', C.red, '39 P1 (73.6%) + 9 P2 (17.0%)');
    addKpiCard(s, 6.79, 1.05, 2.95, 1.42, '100%', 'Cobertura RTM Cerrada', C.green, '7 HUs · 8 RFs · 5 RNFs · 22 COND');
    addKpiCard(s, 9.96, 1.05, 2.92, 1.42, '81 → 9', 'Optimización Pairwise', C.purple, 'Reducción 88.9% en combinaciones P2P/QR');

    // Left: Native Column Chart by Priority
    s.addShape('roundRect', {
      x: 0.45,
      y: 2.7,
      w: 5.5,
      h: 4.1,
      fill: { color: C.white },
      line: { color: C.border, width: 1 },
      rectRadius: 0.08,
    });
    s.addText('Distribución de los 53 Casos por Prioridad RBT', {
      x: 0.62,
      y: 2.82,
      w: 5.15,
      h: 0.35,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: C.navy,
    });
    s.addChart('bar', [
      {
        name: 'Casos Formales',
        labels: ['P1 (Crítico)', 'P2 (Alto)', 'P3 (Medio)', 'P4 (Bajo)'],
        values: [39, 9, 4, 1],
      },
    ], {
      x: 0.6,
      y: 3.22,
      w: 5.2,
      h: 3.45,
      barDir: 'col',
      showLegend: false,
      showValue: true,
      dataLabelFontSize: 11,
      dataLabelColor: C.textDark,
      chartColors: [C.red, C.amber, C.teal, C.textMuted],
      valAxisMaxVal: 45,
      catAxisLabelFontSize: 10,
    });

    // Right: Techniques & Traceability Card
    addCard(s, 6.2, 2.7, 6.68, 4.1, 'Técnicas ISTQB Aplicadas y Calidad del Diseño', C.navy);
    s.addText(
      [
        { text: '• Partición de Equivalencia (EP) y BVA 2/3 puntos: ', options: { bold: true, color: C.textDark } },
        { text: 'montos (0.99/1.00/1.01, 299.99/300.00/300.01, 499.99/500.00/500.01), tope diario (2,000.00), 40 pagos/h, OTP (59/60/61s), teclado (119/120s) y bloqueo (14:59/15:00).\n', options: { color: C.textMuted } },
        { text: '• Tablas de Decisión y Transición de Estados: ', options: { bold: true, color: C.textDark } },
        { text: 'matriz de sesión única A/B, QR estático vs. dinámico y ciclo de vida de pago (incluye transiciones prohibidas HTTP 409).\n', options: { color: C.textMuted } },
        { text: '• Seguridad OWASP + Concurrencia Real: ', options: { bold: true, color: C.textDark } },
        { text: 'triple-tap paralelo, 2 UUIDs simultáneos sobre saldo exacto, bypass 2FA, IDOR, SQLi, XSS y tampering de monto/device_id.\n', options: { color: C.textMuted } },
        { text: '• Criterios Gherkin (# language: es) y Cero PII: ', options: { bold: true, color: C.textDark } },
        { text: '14 escenarios AC-01..AC-14 sincronizados 1:1 con CSV (53 filas) y teléfonos sintéticos 900000001–900000099.', options: { color: C.textMuted } },
      ],
      { x: 6.4, y: 3.25, w: 6.3, h: 3.4, fontFace: FONT, fontSize: 10.6, lineSpacingMultiple: 1.3 },
    );
  }

  // =========================================================================
  // SLIDE 8 — DASHBOARD GENERAL DE EJECUCIÓN Y DICTAMEN GO (Skill E06 + #1h)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(s, 'Dashboard General de Ejecución y Evaluación de Salida (GO)', 'DICTAMEN: GO', C.green, 8);

    // 5 KPI Cards
    addKpiCard(s, 0.45, 1.05, 2.35, 1.4, '53 / 53', 'Formales PASSED', C.green, '100.0% · 0 FAILED / 0 BLOCKED');
    addKpiCard(s, 2.97, 1.05, 2.35, 1.4, '4 / 4', 'SBTM PASSED', C.green, 'CH-01..CH-04 completos');
    addKpiCard(s, 5.49, 1.05, 2.35, 1.4, '2 → 0', 'Defectos Abiertos', C.teal, 'DEF-001 y DEF-002 cerrados');
    addKpiCard(s, 8.01, 1.05, 2.35, 1.4, '47.6 s', 'Regresión Total', C.purple, '57 pruebas Playwright TS');
    addKpiCard(s, 10.53, 1.05, 2.35, 1.4, '0% / 0', 'Duplicidad / PII', C.navy, '53 carpetas + 20 PNGs');

    // Left: Ronda 1 -> Ronda 2 Evolution Chart
    s.addShape('roundRect', {
      x: 0.45,
      y: 2.68,
      w: 5.2,
      h: 4.12,
      fill: { color: C.white },
      line: { color: C.border, width: 1 },
      rectRadius: 0.08,
    });
    s.addText('Evolución del Ciclo de Ejecución (Ronda 1 → Ronda 2)', {
      x: 0.6,
      y: 2.8,
      w: 4.9,
      h: 0.35,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: C.navy,
    });
    s.addChart('bar', [
      { name: 'PASSED', labels: ['Ronda 1\n(v2.0.0-local)', 'Ronda 2 Final\n(v2.0.1-local)'], values: [51, 53] },
      { name: 'FAILED', labels: ['Ronda 1\n(v2.0.0-local)', 'Ronda 2 Final\n(v2.0.1-local)'], values: [2, 0] },
    ], {
      x: 0.6,
      y: 3.22,
      w: 4.9,
      h: 3.45,
      barDir: 'col',
      barGrouping: 'stacked',
      showLegend: true,
      legendPos: 'b',
      showValue: true,
      dataLabelColor: C.white,
      dataLabelFontSize: 11,
      chartColors: [C.green, C.red],
      valAxisMaxVal: 60,
    });

    // Right: Exit Criteria Table
    const exitRows: PptxGenJSImport.TableRow[] = [
      [
        { text: 'ID', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
        { text: 'Criterio de Salida (Plan Etapa 02)', options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: 'Obtenido', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
        { text: 'Estado', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
      ],
      ['EC-OUT-01', '0 Defectos Bloqueantes / Críticos abiertos', '0', 'CUMPLE'],
      ['EC-OUT-02', '100% casos P1 ejecutados y PASSED (0% dup.)', '39 / 39 (100%)', 'CUMPLE'],
      ['EC-OUT-03', '>= 95% casos P2 PASSED y 0 fallos seguridad', '9 / 9 (100%)', 'CUMPLE'],
      ['EC-OUT-04', '100% Retest cerrados + Regresión P1 verde', '2/2 + 53/53', 'CUMPLE'],
      ['EC-OUT-05', 'Sesiones exploratorias SBTM ejecutadas', '4 / 4 (100%)', 'CUMPLE'],
      ['EC-OUT-06', 'Evidencias individuales TC-XXX y Zero-PII', '53/53 · 0 fugas', 'CUMPLE'],
    ].map((r, i) => {
      if (i === 0) return r as PptxGenJSImport.TableRow;
      const arr = r as string[];
      const bg = i % 2 === 1 ? C.white : 'F8FAFC';
      return [
        { text: arr[0], options: { bold: true, fill: { color: bg }, align: 'center', color: C.navy } },
        { text: arr[1], options: { fill: { color: bg }, color: C.textDark } },
        { text: arr[2], options: { bold: true, fill: { color: bg }, align: 'center', color: C.textDark } },
        { text: arr[3], options: { bold: true, fill: { color: C.greenSoft }, align: 'center', color: C.green } },
      ];
    });

    s.addTable(exitRows, {
      x: 5.9,
      y: 2.68,
      w: 6.98,
      colW: [1.15, 3.38, 1.35, 1.1],
      fontFace: FONT,
      fontSize: 9.8,
      border: { pt: 0.6, color: C.border },
      margin: [5, 5, 5, 5],
    });

    // GO Banner bottom right
    s.addShape('roundRect', {
      x: 5.9,
      y: 5.92,
      w: 6.98,
      h: 0.88,
      fill: { color: C.greenSoft },
      line: { color: C.green, width: 1.5 },
      rectRadius: 0.08,
    });
    s.addText('VEREDICTO FINAL: GO — Aprobado para Pre-Producción / Canary Rollout\nTodos los criterios obligatorios cumplidos al 100%; riesgos residuales de escala bajo plan controlado.', {
      x: 6.08,
      y: 6.0,
      w: 6.62,
      h: 0.72,
      fontFace: FONT,
      fontSize: 10.5,
      bold: true,
      color: C.green,
      valign: 'middle',
    });
  }

  // =========================================================================
  // SLIDE 9 — PARTE 1 (EJECUTIVA): CASOS CRÍTICOS FINANCIEROS Y ACCESO (#1h)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      'PARTE 1 (Ejecutiva): Integridad Financiera, Acceso y Fraude',
      'PARTE 1 · EJECUTIVO',
      C.teal,
      9,
    );

    const execRows: PptxGenJSImport.TableRow[] = [
      [
        { text: 'Capacidad Crítica Validada', options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: 'Impacto para el Negocio y el Cliente', options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: 'Semáforo', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
      ],
      [
        'Cero Cobros Duplicados y Reversa Automática\n(TC-002, TC-005, TC-006)',
        'Elimina el 3.2% histórico ($45k) de cobros dobles por clics repetidos o cortes de red; devuelve el dinero automáticamente si CCE no confirma en 15 min.',
        'VERDE\n(Mitigado)',
      ],
      [
        'Cuenta Blindada en Dispositivo Único\n(TC-009, TC-010, TC-012, TC-014)',
        'Evita robo de sesión desde un segundo teléfono en tiempo real, protege la clave con teclado aleatorio y bloquea ataques de fuerza bruta (15 min).',
        'VERDE\n(Mitigado)',
      ],
      [
        'Pagos Presenciales QR Seguros y 2FA >= S/ 300\n(TC-018, TC-019, TC-020)',
        'Impide fraudes por QRs reenviados por WhatsApp o montos alterados en comercios; refuerza compras altas con biometría o clave temporal OTP.',
        'VERDE\n(Mitigado)',
      ],
      [
        'Cumplimiento Normativo Diario S/ 2,000 y 40/h\n(TC-032, TC-033, TC-035)',
        'Protege topes antifraude SBS según hora oficial de Perú (UTC-5) y libera inmediatamente el cupo del usuario cuando una operación se revierte.',
        'VERDE\n(Mitigado)',
      ],
    ].map((r, i) => {
      if (i === 0) return r as PptxGenJSImport.TableRow;
      const arr = r as string[];
      const bg = i % 2 === 1 ? C.white : 'F8FAFC';
      return [
        { text: arr[0], options: { bold: true, fill: { color: bg }, color: C.navy } },
        { text: arr[1], options: { fill: { color: bg }, color: C.textDark } },
        { text: arr[2], options: { bold: true, fill: { color: C.greenSoft }, align: 'center', color: C.green } },
      ];
    });

    s.addTable(execRows, {
      x: 0.45,
      y: 1.05,
      w: 9.2,
      colW: [3.0, 4.95, 1.25],
      fontFace: FONT,
      fontSize: 10.5,
      border: { pt: 0.6, color: C.border },
      margin: [7, 7, 7, 7],
    });

    addPhoneFrame(
      s,
      9.9,
      1.05,
      2.98,
      5.75,
      evidenceImg('TC-025/captura_ui.png'),
      'Pago P2P Interoperable · TC-025',
    );
  }

  // =========================================================================
  // SLIDE 10 — PARTE 1 (EJECUTIVA): EXPERIENCIA CLIENTE Y HALLAZGO RESUELTO
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      'PARTE 1 (Ejecutiva): Experiencia Cliente y Hallazgo Resuelto',
      'PARTE 1 · EJECUTIVO',
      C.teal,
      10,
    );

    // Left top card: Business translation of DEF-001
    addCard(s, 0.45, 1.05, 6.45, 2.7, 'Valor del Defecto Corregido Pre-Salida (DEF-001 · Cerrado)', C.amber);
    s.addText(
      [
        { text: '• Qué se encontró antes de salir a producción: ', options: { bold: true, color: C.textDark } },
        { text: 'un cliente sin biometría que ingresaba su clave OTP exactamente en el segundo 60 para pagar >= S/ 300.00 recibía un rechazo erróneo.\n', options: { color: C.textMuted } },
        { text: '• Impacto evitado al negocio: ', options: { bold: true, color: C.textDark } },
        { text: 'fricción comercial en ventas de ticket alto y caída de conversión en usuarios con celulares de gama media.\n', options: { color: C.textMuted } },
        { text: '• Estado actual: ', options: { bold: true, color: C.green } },
        { text: 'corregido y verificado al 100% en v2.0.1-local sin afectar otros flujos.', options: { bold: true, color: C.green } },
      ],
      { x: 0.62, y: 1.6, w: 6.1, h: 2.05, fontFace: FONT, fontSize: 10.8, lineSpacingMultiple: 1.3 },
    );

    // Left bottom card: UX & Transparency highlights
    addCard(s, 0.45, 3.98, 6.45, 2.82, 'Confianza y Transparencia para el Usuario Final', C.navy);
    s.addText(
      [
        { text: '• Comprobantes claros y auditables (TC-043, TC-047): ', options: { bold: true, color: C.textDark } },
        { text: 'historial de 30 días mostrando el estado real (Exitosa, Pendiente, Reversada o Fallida) compartible por WhatsApp/Correo sin riesgo de falsificación.\n', options: { color: C.textMuted } },
        { text: '• Protección en baja señal o modo avión (TC-053): ', options: { bold: true, color: C.textDark } },
        { text: 'la app bloquea envíos sin internet y garantiza 0 cobros sorpresa al recuperar conexión.\n', options: { color: C.textMuted } },
        { text: '• Continuidad operativa (TC-044, TC-046): ', options: { bold: true, color: C.textDark } },
        { text: 'un fallo de Push/Email nunca revierte un pago exitoso y la cámara denegada guía al pago por celular.', options: { color: C.textMuted } },
      ],
      { x: 0.62, y: 4.52, w: 6.1, h: 2.15, fontFace: FONT, fontSize: 10.5, lineSpacingMultiple: 1.28 },
    );

    // Right: Two real side-by-side PWA screenshots
    addPhoneFrame(
      s,
      7.15,
      1.05,
      2.75,
      5.75,
      evidenceImg('TC-018/captura_ui.png'),
      'QR Dinámico Readonly · TC-018',
    );
    addPhoneFrame(
      s,
      10.12,
      1.05,
      2.75,
      5.75,
      evidenceImg('TC-047/captura_ui.png'),
      'Constancia 4 Estados · TC-047',
    );
  }

  // =========================================================================
  // SLIDE 11 — PARTE 2 (TÉCNICA): CASOS P1 CRÍTICOS DE INGENIERÍA (#1i)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      'PARTE 2 (Técnica): Evidencia de Ingeniería — Concurrencia y Seguridad',
      'PARTE 2 · TÉCNICO',
      C.navyLight,
      11,
    );

    const techRows: PptxGenJSImport.TableRow[] = [
      [
        { text: 'Caso', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
        { text: 'Endpoint / Componente', options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: 'Técnica & Vector (Anonimizado)', options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: 'Resultado Real Verificado', options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: 'Evidencia', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
      ],
      [
        'TC-002\n(P1)',
        'POST /v1/transfers\n(Idempotencia + Lock)',
        'Concurrencia: 3x paralelo <300ms, mismo UUID v4, S/ 250.00',
        '1x HTTP 200 + 2x HTTP 409; 1 solo débito (saldo exacto S/ 750.00)',
        'evidencias/\nTC-002/',
      ],
      [
        'TC-003\nTC-005',
        'POST /v1/transfers +\nGET /v1/transfers/{key}',
        'Estados + BVA 3-pt: CCE >5s, reloj 14m59s vs 15m00s',
        'HTTP 202 PENDIENTE; 14:59 retiene; 15:00 REVERSADA (saldo S/ 1,000)',
        'evidencias/\nTC-005/',
      ],
      [
        'TC-011\nTC-012',
        'RandomKeypad.tsx +\nPOST /v1/auth/login',
        'BVA 119s/120s + Sesión Única DEV-IOS-001 vs DEV-AND-002',
        't119s mismo orden, t121s reshuffle=1; DEV-B HTTP 403 SESION_ACTIVA',
        'evidencias/\nTC-011, 012/',
      ],
      [
        'TC-019\nTC-024',
        'CameraQrScanner.tsx +\nPOST /v1/qr/validate',
        'OWASP + CC-02: DOM input[type=file], GALLERY, XSS, tamper 85.50→1.00',
        'input[type=file]=0; GALLERY 403; XSS bloqueado; tamper HTTP 400',
        'evidencias/\nTC-019, 024/',
      ],
      [
        'TC-031\nTC-050',
        'POST /v1/transfers +\nGET /v1/directory & history',
        'OWASP API: Bypass 2FA S/ 450, IDOR cuenta/tx ajena, SQLi OR 1=1',
        'Bypass 2FA=403; IDOR=403; SQLi=400 (nunca 500); 0 exposición PII',
        'evidencias/\nTC-031, 050/',
      ],
      [
        'TC-034\nTC-036',
        'POST /v1/transfers +\n/qa/clock (UTC-5)',
        'BVA 23:59:59 vs 00:00:01 UTC-5 + 2 UUIDs paralelos S/ 400 (saldo 500)',
        '23:59:59=422; 00:00:01=200; Paralelo: 1x 200 + 1x 422 (saldo 100.00)',
        'evidencias/\nTC-034, 036/',
      ],
    ].map((r, i) => {
      if (i === 0) return r as PptxGenJSImport.TableRow;
      const arr = r as string[];
      const bg = i % 2 === 1 ? C.white : 'F8FAFC';
      return [
        { text: arr[0], options: { bold: true, fill: { color: bg }, align: 'center', color: C.red } },
        { text: arr[1], options: { bold: true, fill: { color: bg }, color: C.navy } },
        { text: arr[2], options: { fill: { color: bg }, color: C.textDark } },
        { text: arr[3], options: { fill: { color: bg }, color: C.green, bold: true } },
        { text: arr[4], options: { fill: { color: bg }, align: 'center', color: C.purple, bold: true } },
      ];
    });

    s.addTable(techRows, {
      x: 0.45,
      y: 1.02,
      w: 12.43,
      colW: [1.0, 2.45, 3.65, 3.88, 1.45],
      fontFace: FONT,
      fontSize: 9.2,
      border: { pt: 0.6, color: C.border },
      margin: [5, 5, 5, 5],
    });

    s.addText(
      'Política Zero-PII verificada por script automatizado: 0 tokens sin enmascarar (Authorization: Bearer ***) y 100% teléfonos en rango sintético 900000001–900000099.',
      {
        x: 0.45,
        y: 6.52,
        w: 12.43,
        h: 0.38,
        fontFace: FONT,
        fontSize: 9.5,
        italic: true,
        color: C.textMuted,
      },
    );
  }

  // =========================================================================
  // SLIDE 12 — PARTE 2 (TÉCNICA): ANÁLISIS DE DEFECTOS Y RENDIMIENTO (#1i)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      'PARTE 2 (Técnica): Causa Raíz de Defectos (R1→R2) y Rendimiento',
      'PARTE 2 · TÉCNICO',
      C.navyLight,
      12,
    );

    // Left Card: DEF-001 Root Cause
    addCard(s, 0.45, 1.05, 6.08, 3.35, 'DEF-001 [Alta/Urgente] · Producto Backend (RF-04 · Cerrado)', C.red);
    s.addText(
      [
        { text: '• Caso afectado: ', options: { bold: true, color: C.textDark } },
        { text: 'TC-021 (BVA 3-pt expiración OTP 59s / 60s / 61s).\n', options: { color: C.textMuted } },
        { text: '• Fallo Ronda 1 (v2.0.0-local): ', options: { bold: true, color: C.red } },
        { text: 'HTTP 401 OTP_EXPIRADO exactamente a los 60s.\n', options: { color: C.textDark } },
        { text: '• Causa raíz (backend/src/store.ts): ', options: { bold: true, color: C.textDark } },
        { text: '(nowMs() - issued_at_ms) / 1000 > 60 evaluaba 60.012 > 60 por 12 ms de latencia de red.\n', options: { color: C.textMuted } },
        { text: '• Fix (v2.0.1-local) y Retest: ', options: { bold: true, color: C.green } },
        { text: 'Math.floor((nowMs() - issued_at_ms) / 1000) > 60 → 59s=200, 60s=200, 61s=401 (evidencias/TC-021/).', options: { color: C.green, bold: true } },
      ],
      { x: 0.62, y: 1.58, w: 5.74, h: 2.72, fontFace: FONT, fontSize: 10.3, lineSpacingMultiple: 1.28 },
    );

    // Right Card: DEF-002 Root Cause
    addCard(s, 6.8, 1.05, 6.08, 3.35, 'DEF-002 [Baja/Alta] · Testware / Sesión (SUPUESTO-03 · Cerrado)', C.amber);
    s.addText(
      [
        { text: '• Caso afectado: ', options: { bold: true, color: C.textDark } },
        { text: 'TC-005 (reversa automática a los 15 min).\n', options: { color: C.textMuted } },
        { text: '• Fallo Ronda 1: ', options: { bold: true, color: C.amber } },
        { text: 'GET /v1/account/me devolvió HTTP 401 tras avanzar el reloj 15 min.\n', options: { color: C.textDark } },
        { text: '• Diagnóstico ISTQB §5.5: ', options: { bold: true, color: C.textDark } },
        { text: 'el servidor aplicó correctamente el timeout de sesión inactiva de 5 min (SUPUESTO-03); defecto clasificado en testware.\n', options: { color: C.textMuted } },
        { text: '• Fix y Retest: ', options: { bold: true, color: C.green } },
        { text: 're-autenticación tras 15m en TC-005 confirmando REVERSADA y saldo S/ 1,000.00 (evidencias/TC-005/).', options: { color: C.green, bold: true } },
      ],
      { x: 6.97, y: 1.58, w: 5.74, h: 2.72, fontFace: FONT, fontSize: 10.3, lineSpacingMultiple: 1.28 },
    );

    // Bottom Full Width: Performance, Precision & Resilience Technical Metrics
    addCard(s, 0.45, 4.62, 12.43, 2.2, 'Métricas Técnicas Complementarias Certificadas (RNF-01 · RNF-02 · Exactitud Contable)', C.navy);
    const perfRows: PptxGenJSImport.TableRow[] = [
      [
        { text: 'TC-041 · Carga Controlada API\nP95 = 6 ms (Meta <= 3,000 ms)\nÉxito: 100.0% · Duplicados: 0\n(evidencias/TC-041/)', options: { fill: { color: C.tealSoft }, color: C.navy, bold: true } },
        { text: 'TC-051 · Exactitud Decimal\nS/ 100.10 - (3 x S/ 33.33)\nSaldo final exacto: S/ 0.11\n(evidencias/TC-051/)', options: { fill: { color: C.greenSoft }, color: C.navy, bold: true } },
        { text: 'TC-052 · Latencia CCE 3.3 s\nCruza SLA 3.0s sin falso corte\nHTTP 200 EXITOSA (3,317 ms)\n(evidencias/TC-052/)', options: { fill: { color: C.purpleSoft }, color: C.navy, bold: true } },
        { text: 'TC-053 · Modo Avión PWA\nBotón disabled offline\n0 envíos encolados al reconectar\n(evidencias/TC-053/)', options: { fill: { color: C.amberSoft }, color: C.navy, bold: true } },
      ],
    ];
    s.addTable(perfRows, {
      x: 0.62,
      y: 5.18,
      w: 12.1,
      colW: [3.025, 3.025, 3.025, 3.025],
      fontFace: FONT,
      fontSize: 9.8,
      border: { pt: 1, color: C.white },
      margin: [8, 8, 8, 8],
    });
  }

  // =========================================================================
  // SLIDE 13 — CONCLUSIONES, RIESGOS RESIDUALES Y RECOMENDACIONES (#1j)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addChrome(s, 'Conclusiones, Riesgos Residuales y Recomendaciones', 'CIERRE Y NEXT STEPS', C.green, 13);

    // Top Left: Conclusions
    addCard(s, 0.45, 1.05, 6.08, 2.75, 'Conclusiones Clave del Proyecto QA', C.navy);
    s.addText(
      '• Calidad certificada (GO): 57/57 pruebas en verde (100%), 0% duplicidad financiera y 0 defectos abiertos en build v2.0.1-local.\n• Alto ROI del enfoque Shift-Left con Skills IA: 95.2% de defectos/ambigüedades prevenidos antes del desarrollo (40 en Etapa 01 vs. 2 en Etapa 05).\n• Testware sostenible y reproducible: pila unificada 100% TypeScript (App + Contratos + Playwright + PPTX) ejecutable en 47.6 segundos.',
      { x: 0.62, y: 1.6, w: 5.74, h: 2.1, fontFace: FONT, fontSize: 10.6, color: C.textDark, lineSpacingMultiple: 1.3 },
    );

    // Top Right: Recommendations / Action Plan
    addCard(s, 6.8, 1.05, 6.08, 2.75, 'Recomendaciones para Pase a Producción', C.teal);
    s.addText(
      '1. Activar Pipeline CI/CD en GitHub Actions para correr las 57 pruebas Playwright y el validador de contratos en cada Pull Request.\n2. Ejecutar prueba de estrés k6 en Pre-Producción espejado previo al despliegue masivo y aplicar Canary Rollout (5% → 25% → 100%).\n3. Mantener el endpoint /qa/clock deshabilitado en producción (env guard) y ejecutar smoke en 2 equipos físicos iOS/Android antes del Go-Live.',
      { x: 6.97, y: 1.6, w: 5.74, h: 2.1, fontFace: FONT, fontSize: 10.6, color: C.textDark, lineSpacingMultiple: 1.3 },
    );

    // Bottom: Residual Risks Table
    s.addText('Registro Formal de Riesgos Residuales Aceptados (Pre-Acordados en Plan RBT)', {
      x: 0.45,
      y: 4.02,
      w: 12.4,
      h: 0.34,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: C.navy,
    });

    const rrRows: PptxGenJSImport.TableRow[] = [
      [
        { text: 'ID', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
        { text: 'Riesgo Residual Documentado', options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: 'Sev.', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
        { text: 'Plan de Mitigación / Control', options: { bold: true, color: C.white, fill: { color: C.navy } } },
        { text: 'Dueño / Hito', options: { bold: true, color: C.white, fill: { color: C.navy }, align: 'center' } },
      ],
      [
        'RR-01',
        'Escala física masiva de 250,000 usuarios concurrentes (RP-04)',
        'Alta',
        'Prueba de carga k6 en Pre-Prod + Canary Rollout progresivo con alertas APM en P95',
        'Tech Lead / DevOps\nPre-Prod',
      ],
      [
        'RR-02',
        'Latencia real de operadores SMS para OTP de registro (RP-05)',
        'Media',
        'Lógica OTP 100% certificada; smoke con gateway SMS real y botón de reenvío',
        'Backend / SRE\nPre-Prod',
      ],
      [
        'RR-03',
        'Hardware biométrico físico y dispositivos minoritarios (RP-03)',
        'Baja',
        'Fallback automático a OTP 60s verificado + checklist en 2 equipos físicos iOS/Android',
        'QA Lead / Mobile\nGo-Live',
      ],
    ].map((r, i) => {
      if (i === 0) return r as PptxGenJSImport.TableRow;
      const arr = r as string[];
      const bg = i % 2 === 1 ? C.white : 'F8FAFC';
      const sevCol = arr[2] === 'Alta' ? C.red : arr[2] === 'Media' ? C.amber : C.teal;
      return [
        { text: arr[0], options: { bold: true, fill: { color: bg }, align: 'center', color: C.navy } },
        { text: arr[1], options: { fill: { color: bg }, color: C.textDark } },
        { text: arr[2], options: { bold: true, fill: { color: bg }, align: 'center', color: sevCol } },
        { text: arr[3], options: { fill: { color: bg }, color: C.textDark } },
        { text: arr[4], options: { bold: true, fill: { color: bg }, align: 'center', color: C.navy } },
      ];
    });

    s.addTable(rrRows, {
      x: 0.45,
      y: 4.42,
      w: 12.43,
      colW: [0.85, 3.65, 0.85, 4.98, 2.1],
      fontFace: FONT,
      fontSize: 9.6,
      border: { pt: 0.6, color: C.border },
      margin: [5, 5, 5, 5],
    });
  }

  fs.mkdirSync(path.dirname(OUTPUT_PPT), { recursive: true });
  await pptx.writeFile({ fileName: OUTPUT_PPT });
  const stat = fs.statSync(OUTPUT_PPT);
  console.log(`PPTX generado exitosamente: ${OUTPUT_PPT} (${(stat.size / 1024).toFixed(1)} KB, ${TOTAL_SLIDES} diapositivas)`);
}

buildDeck().catch((err) => {
  console.error('Error generando PPTX:', err);
  process.exit(1);
});
