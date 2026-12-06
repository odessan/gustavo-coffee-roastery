import type { Request, Response } from 'express';
import * as catalog from '../services/catalog.ts';
import { isStrings } from '../utils/checks.ts';
import { Problem } from '../utils/problem.ts';
import { checkCategories, checkProduct, checkStockMoves } from '../validators/product.ts';

export async function reset(_req: Request, res: Response) {
  await catalog.resetToSamples();
  res.json({ ok: true });
}

export async function shopProducts(_req: Request, res: Response) {
  res.json(await catalog.shopProducts());
}

export async function categories(_req: Request, res: Response) {
  res.json(await catalog.categories());
}

export async function adminProducts(_req: Request, res: Response) {
  res.json(await catalog.adminProducts());
}

export async function createProduct(req: Request, res: Response) {
  const p = checkProduct(req.body?.product, await catalog.categories());
  res.status(201).json(await catalog.createProduct(p, req.body?.at));
}

export async function updateProduct(req: Request, res: Response) {
  const p = checkProduct(req.body?.product, await catalog.categories());
  res.json(await catalog.updateProduct(String(req.params.slug), p));
}

export async function deleteProduct(req: Request, res: Response) {
  res.json(await catalog.deleteProduct(String(req.params.slug)));
}

export async function saveCategories(req: Request, res: Response) {
  res.json(await catalog.saveCategories(checkCategories(req.body?.categories)));
}

export async function stock(_req: Request, res: Response) {
  res.json(await catalog.stockHistory());
}

export async function adjustStock(req: Request, res: Response) {
  const { moves, reason } = checkStockMoves(req.body?.moves, req.body?.reason);
  res.json(await catalog.adjustStock(moves, reason));
}

export async function undoStock(req: Request, res: Response) {
  const ids: unknown = req.body?.ids;
  if (!isStrings(ids)) throw new Problem('Nothing to undo.');
  res.json(await catalog.undoStockMoves(ids as string[]));
}
