import { defaultSettings, sampleCategories, sampleHistory, sampleOrders, sampleProducts, type StockMove } from '@/api/admin';
import { salePrice } from '@/lib/format';
import type { AdminCategory, AdminProduct, Size } from '@/types';
import { ensureIndexes } from '../models/index.ts';
import { allCategories, lists } from '../models/list.ts';
import { orders } from '../models/order.ts';
import { allProducts, liveProducts, products } from '../models/product.ts';
import { reviews } from '../models/review.ts';
import { stock, stockHistory } from '../models/stock.ts';
import { Problem } from '../utils/problem.ts';
import { checkProduct } from '../validators/product.ts';
import { getSettings } from './settings.ts';
import { moveStock, undoStock } from './stock.ts';

export async function resetToSamples() {
  if (process.env.NODE_ENV === 'production') throw new Problem('Sample data can’t be reset on the live shop.', 403);
  return loadSamples();
}

export async function loadSamples() {
  const items = sampleProducts().map((p, position) => ({ ...checkProduct(p, sampleCategories), position }));
  await Promise.all([products.deleteMany({}), stock.deleteMany({}), lists.deleteMany({}), orders.deleteMany({ sample: true })]);
  await ensureIndexes();
  await products.insertMany(items);
  await stock.insertMany(sampleHistory());
  await lists.insertMany([
    { _id: 'categories', list: sampleCategories },
    { _id: 'settings', settings: defaultSettings },
  ]);
  await orders.insertMany(sampleOrders());
  return items.length;
}

export async function shopProducts() {
  const [list, { discount }] = await Promise.all([liveProducts(), getSettings()]);
  return list.map(({ discount: own, ...p }) => ({
    ...p,
    sizes: Object.fromEntries(
      Object.entries(p.sizes).map(([s, z]) => [s, { ...z, price: z.price && salePrice(z.price, own ?? discount), oldPrice: (own ?? discount) && z.price ? z.price : undefined }]),
    ) as Record<Size, AdminProduct['sizes'][Size]>,
  }));
}

export { allCategories as categories, allProducts as adminProducts, stockHistory };

export async function createProduct(p: AdminProduct, at: unknown) {
  const byPosition = () => products.find({}, { projection: { position: 1 } });
  const [next] = Number.isSafeInteger(at) && (at as number) >= 0 ? await byPosition().sort({ position: 1 }).skip(at as number).limit(1).toArray() : [];
  const [last] = await byPosition().sort({ position: -1 }).limit(1).toArray();
  const position = next?.position ?? (last?.position ?? -1) + 1;
  if (next) await products.updateMany({ position: { $gte: position } }, { $inc: { position: 1 } });
  await products.insertOne({ ...p, position });
  return allProducts();
}

export async function updateProduct(slug: string, p: AdminProduct) {
  const old = await products.findOne({ slug });
  if (!old) throw new Problem('That coffee no longer exists. Reload the page.', 404);
  await products.replaceOne({ _id: old._id }, { ...p, position: old.position });
  if (p.slug !== slug) await reviews.updateMany({ slug }, { $set: { slug: p.slug } });
  return allProducts();
}

export async function deleteProduct(slug: string) {
  await products.deleteOne({ slug });
  return allProducts();
}

export async function saveCategories(next: AdminCategory[]) {
  if (await products.countDocuments({ category: { $nin: [...next.map(c => c.id), ''] } }))
    throw new Problem('A deleted category still has coffees. Move them first.');
  await lists.replaceOne({ _id: 'categories' }, { list: next }, { upsert: true });
  return next;
}

export async function adjustStock(moves: StockMove[], reason: string) {
  const ids = await moveStock(moves, reason);
  return { products: await allProducts(), history: await stockHistory(), ids };
}

export async function undoStockMoves(ids: string[]) {
  await undoStock(ids);
  return { products: await allProducts(), history: await stockHistory() };
}
