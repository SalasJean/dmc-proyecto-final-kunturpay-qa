import { useState } from 'react';
import type { TransferDto } from '../api.ts';

interface ReceiptModalProps {
  transfer: TransferDto;
  onClose: () => void;
}

/**
 * HU-03C / RF-06 [CC-03]: Constancia con codigo de 8 digitos, fecha/hora UTC-5 y estado real visible.
 * Permite compartir comprobante por WhatsApp o correo en CUALQUIER estado exhibiendo siempre el estado real.
 */
export function ReceiptModal({ transfer, onClose }: ReceiptModalProps) {
  const [sharedFeedback, setSharedFeedback] = useState<string | null>(null);

  const receiptText = [
    `KunturPay - Comprobante Oficial`,
    `Estado: ${transfer.status}`,
    `Codigo de Operacion: ${transfer.operation_code}`,
    `Monto: S/ ${transfer.amount_pen} ${transfer.currency}`,
    `Destino: ${transfer.recipient_display} (${transfer.destination_wallet})`,
    `Fecha/Hora (UTC-5): ${transfer.timestamp_utc5}`,
  ].join('\n');

  const handleShare = (channel: 'WhatsApp' | 'Correo') => {
    setSharedFeedback(`Comprobante listo para ${channel} (Estado visible: ${transfer.status} | Op: ${transfer.operation_code})`);
  };

  return (
    <div className="modal-overlay" data-testid="modal-receipt">
      <div className="modal-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 16 }}>Constancia de Operacion</strong>
          <span className={`badge badge-${transfer.status}`} data-testid="receipt-status-badge">
            {transfer.status}
          </span>
        </div>

        <div className="card" style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div>
            <strong>Codigo de Operacion:</strong>{' '}
            <span data-testid="receipt-op-code">{transfer.operation_code}</span>
          </div>
          <div>
            <strong>Monto:</strong> <span data-testid="receipt-amount">S/ {transfer.amount_pen}</span>
          </div>
          <div>
            <strong>Destino:</strong> {transfer.recipient_display} ({transfer.destination_wallet})
          </div>
          <div>
            <strong>Fecha/Hora (UTC-5):</strong> {transfer.timestamp_utc5}
          </div>
          <div>
            <strong>Estado Real:</strong> <strong data-testid="receipt-real-status">{transfer.status}</strong>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ fontSize: 13 }}
            data-testid="btn-share-whatsapp"
            onClick={() => handleShare('WhatsApp')}
          >
            Compartir WhatsApp
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ fontSize: 13 }}
            data-testid="btn-share-email"
            onClick={() => handleShare('Correo')}
          >
            Enviar por Correo
          </button>
        </div>

        {sharedFeedback && (
          <div className="alert alert-success" data-testid="receipt-share-feedback">
            <div>{sharedFeedback}</div>
            <pre style={{ margin: '6px 0 0', fontSize: 11, whiteSpace: 'pre-wrap' }} data-testid="receipt-share-text">
              {receiptText}
            </pre>
          </div>
        )}

        <button type="button" className="btn btn-secondary" data-testid="btn-close-receipt" onClick={onClose}>
          Cerrar
        </button>
      </div>
    </div>
  );
}
