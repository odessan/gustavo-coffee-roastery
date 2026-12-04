import express from 'express';
import { onError } from './middlewares/error.ts';
import { api } from './routes/index.ts';

export const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));
app.use('/api', api);
app.use(onError);
