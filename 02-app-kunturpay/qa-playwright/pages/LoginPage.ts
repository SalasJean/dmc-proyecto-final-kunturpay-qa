import type { Page } from '@playwright/test';

export class LoginPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto('/');
  }

  async selectDevice(deviceId: string) {
    await this.page.getByTestId('select-device-id').selectOption(deviceId);
  }

  async getKeypadOrder(): Promise<string> {
    return (await this.page.getByTestId('random-keypad').getAttribute('data-order')) ?? '';
  }

  async enterPinViaRandomKeypad(pin: string) {
    for (const digit of pin) {
      await this.page.getByTestId(`keypad-digit-${digit}`).click();
    }
  }

  async login(dni: string, pin: string, deviceId?: string) {
    if (deviceId) await this.selectDevice(deviceId);
    await this.page.getByTestId('input-login-dni').fill(dni);
    await this.enterPinViaRandomKeypad(pin);
    await this.page.getByTestId('btn-login-submit').click();
  }

  async goToRegister() {
    await this.page.getByTestId('btn-go-register').click();
  }
}
