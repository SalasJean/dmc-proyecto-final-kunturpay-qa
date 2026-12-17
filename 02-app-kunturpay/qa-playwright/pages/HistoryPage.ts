import type { Page } from '@playwright/test';

export class HistoryPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async openFromNav() {
    await this.page.getByTestId('nav-history').click();
  }

  async refresh() {
    await this.page.getByTestId('btn-refresh-history').click();
  }

  async openReceiptByOpCode(opCode: string) {
    await this.page.getByTestId(`history-item-${opCode}`).click();
  }

  async shareViaWhatsApp() {
    await this.page.getByTestId('btn-share-whatsapp').click();
  }

  async shareViaEmail() {
    await this.page.getByTestId('btn-share-email').click();
  }
}
