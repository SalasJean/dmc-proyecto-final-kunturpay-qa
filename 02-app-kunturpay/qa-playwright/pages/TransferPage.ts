import type { Page } from '@playwright/test';

export class TransferPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async openFromNav() {
    await this.page.getByTestId('nav-p2p').click();
  }

  async resolveRecipient(phoneInput: string) {
    await this.page.getByTestId('input-p2p-phone').fill(phoneInput);
    await this.page.getByTestId('btn-resolve-phone').click();
  }

  async fillTransfer(wallet: string, amountPen: string) {
    await this.page.getByTestId('select-p2p-wallet').selectOption(wallet);
    await this.page.getByTestId('input-p2p-amount').fill(amountPen);
  }

  async clickSend() {
    await this.page.getByTestId('btn-send-money').click();
  }
}
