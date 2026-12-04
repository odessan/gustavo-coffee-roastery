import { app } from './app.ts';
import { ensureIndexes } from './models/index.ts';

const port = Number(process.env.PORT ?? 3001);
await ensureIndexes();
app.listen(port, '127.0.0.1', () => console.log(`API on http://127.0.0.1:${port}/api`));
