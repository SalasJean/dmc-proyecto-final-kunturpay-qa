import type { Page } from '@playwright/test';

export class RegisterPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async fillForm(data: { dni: string; phone: string; fullName: string; pin: string }) {
    await this.page.getByTestId('input-reg-dni').fill(data.dni);
    await this.page.getByTestId('input-reg-phone').fill(data.phone);
    await this.page.getByTestId('input-reg-name').fill(data.fullName);
    await this.page.getByTestId('input-reg-pin').fill(data.pin);
  }

  async requestSimulatedOtp(): Promise<string> {
    await this.page.getByTestId('btn-reg-send-otp').click();
    const banner = this.page.getByTestId('banner-reg-otp');
    await banner.waitFor({ state: 'visible' });
    const text = (await banner.textContent()) ?? '';
    const match = text.match(/\b(\d{6})\b/);
    return match ? match[1] : '';
  }

  async submitWithOtp(otp: string) {
    await this.page.getByTestId('input-reg-otp').fill(otp);
    await this.page.getByTestId('btn-reg-submit').click();
  }
}
