import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Problem } from '../utils/problem.ts';

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Not found.' });
};

export const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof Problem) return void res.status(err.status).json({ error: err.message });
  if (err?.code === 11000) return void res.status(409).json({ error: 'That web address is already used by another coffee.' });
  if (err?.type === 'entity.parse.failed') return void res.status(400).json({ error: 'The request body is not valid JSON.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server. Try again.' });
};
