import { createApp } from './app.ts';
import { CONFIG } from './config.ts';

const app = createApp();
app.listen(CONFIG.PORT, '127.0.0.1', () => {
  console.log(`[KunturPay Backend] Node ${process.version} escuchando en http://127.0.0.1:${CONFIG.PORT} (${CONFIG.TIMEZONE})`);
});
