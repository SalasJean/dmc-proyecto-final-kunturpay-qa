import type { Page } from '@playwright/test';

export class QrPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async openFromNav() {
    await this.page.getByTestId('nav-qr').click();
  }

  async scanPreset(presetTestId: 'sim-qr-dynamic' | 'sim-qr-static' | 'sim-qr-bad-crc' | 'sim-qr-phishing') {
    await this.page.getByTestId(presetTestId).click();
  }

  async scanLivePayload(payload: string) {
    await this.page.getByTestId('live-qr-payload-input').fill(payload);
    await this.page.getByTestId('btn-scan-live-payload').click();
  }

  async enterStaticAmountAndConfirm(amountPen: string) {
    await this.page.getByTestId('input-qr-amount').fill(amountPen);
    await this.page.getByTestId('btn-confirm-qr-pay').click();
  }

  async confirmDynamic() {
    await this.page.getByTestId('btn-confirm-qr-pay').click();
  }
}
