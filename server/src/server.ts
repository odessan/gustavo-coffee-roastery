import { app } from './app.ts';
import { ensureIndexes } from './models/index.ts';
import { startRoastSheetTimer } from './services/roast-sheet.ts';

if (process.env.NODE_ENV === 'production') {
  const required = ['TRUST_PROXY', 'LINK_SECRET', 'SITE_URL', 'ADMIN_URL', 'MIDTRANS_SERVER_KEY', 'MIDTRANS_CLIENT_KEY', 'MIDTRANS_SIGNATURE_KEY', 'BREVO_API_KEY', 'MAIL_FROM', 'RAJAONGKIR_KEY', 'RAJAONGKIR_ORIGIN'];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) {
    console.error(`Not starting: set ${missing.join(', ')} before running in production.`);
    process.exit(1);
  }
  const plain = ['SITE_URL', 'ADMIN_URL'].filter((name) => !process.env[name]!.startsWith('https://'));
  if (plain.length) {
    console.error(`Not starting: ${plain.join(' and ')} must start with https:// in production.`);
    process.exit(1);
  }
}

const port = Number(process.env.PORT ?? 3001);
await ensureIndexes();
app.listen(port, '127.0.0.1', () => console.log(`API on http://127.0.0.1:${port}/api`));
startRoastSheetTimer();
