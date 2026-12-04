import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { defaultSettings, sampleCategories, sampleHistory, sampleOrders, sampleProducts, type StockMove } from '@/api/admin';
import { RECIPE_FIELDS, RECIPE_METHODS } from '@/lib/brew';
import { SIZES, categoryProblem, categorySlug, slugify } from '@/lib/admin-products';
import { FLAVORS } from '@/lib/flavors';
import { GRINDS } from '@/lib/options';
import type { AdminCategory, AdminProduct, BrewRecipes, Size, StockEntry } from '@/types';
import { ensureIndexes, lists, orders, products, stock } from './db.ts';
import { Problem } from './http.ts';

const TEXT = [
  'name',
  'category',
  'description',
  'country',
  'region',
  'altitude',
  'variety',
  'producer',
  'harvest',
  'process',
  'roast',
] as const;
const FAMILIES: string[] = FLAVORS.map(f => f.family);
const GRIND_IDS: string[] = ['whole-bean', ...GRINDS.map(g => g.id)];
const STATUSES = ['live', 'hidden', 'draft'];

export const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const isCount = (v: unknown) => v === undefined || (Number.isSafeInteger(v) && (v as number) >= 0);
export const isStrings = (v: unknown, allowed?: string[]) =>
  Array.isArray(v) && v.every(x => typeof x === 'string' && (!allowed || allowed.includes(x)));
const isSize = (v: unknown): v is Size => SIZES.includes(v as Size);
const RECIPE_KEYS: string[] = RECIPE_FIELDS.map(([k]) => k);
const isRecipes = (v: unknown): v is BrewRecipes =>
  isObj(v) &&
  Object.entries(v).every(
    ([m, r]) =>
      (RECIPE_METHODS as string[]).includes(m) &&
      isObj(r) &&
      Object.entries(r).every(([k, x]) => RECIPE_KEYS.includes(k) && (x === undefined || typeof x === 'string')),
  );
const cleanRecipes = (v: BrewRecipes) =>
  Object.fromEntries(
    RECIPE_METHODS.flatMap(m => {
      const r = Object.fromEntries(
        RECIPE_FIELDS.flatMap(([k]) => {
          const x = v[m]?.[k]?.trim();
          return x ? [[k, x]] : [];
        }),
      );
      return Object.keys(r).length ? [[m, r]] : [];
    }),
  ) as BrewRecipes;

export function checkProduct(v: unknown, categories: AdminCategory[]): AdminProduct {
  const bad = (what: string) => new Problem(`Check the ${what} and save again.`);
  if (!isObj(v)) throw bad('product');
  for (const k of TEXT) if (typeof v[k] !== 'string') throw bad(k);
  const p = v as unknown as AdminProduct;
  if (!p.name.trim()) throw new Problem('Enter the product name.');
  if (typeof p.slug !== 'string' || !p.slug || slugify(p.slug) !== p.slug)
    throw new Problem('Use lowercase letters, numbers and dashes for the web address.');
  if (!STATUSES.includes(p.status) || !isSize(p.listed)) throw bad('status');
  if (!isStrings(p.notes)) throw bad('tasting notes');
  if (!isStrings(p.flavorFamilies, FAMILIES)) throw bad('flavour families');
  if (!isStrings(p.grinds, GRIND_IDS)) throw bad('grinds');
  if (!isObj(v.profile) || !['acidity', 'sweetness', 'body'].every(k => isCount((v.profile as Record<string, unknown>)[k])))
    throw bad('flavour profile');
  const sizes = v.sizes;
  if (!isObj(sizes) || !SIZES.every(s => isObj(sizes[s]) && typeof (sizes[s] as Record<string, unknown>).on === 'boolean'))
    throw bad('sizes');
  if (!SIZES.every(s => isCount(p.sizes[s].price) && isCount(p.sizes[s].oldPrice) && isCount(p.sizes[s].stock)))
    throw bad('prices and stock');
  if (typeof p.isNew !== 'boolean' || typeof p.lowStockEmail !== 'boolean' || !isCount(p.lowStockAlert)) throw bad('stock alert');
  if (p.image !== undefined && typeof p.image !== 'string') throw bad('label image');
  if (p.roastedOn !== undefined && typeof p.roastedOn !== 'string') throw bad('roast date');
  if (p.recipes !== undefined && !isRecipes(p.recipes)) throw bad('brew recipes');
  if (p.category && !categories.some(c => c.id === p.category)) throw new Problem('Pick a category that exists.');
  if (p.status === 'live' && (!p.category || !SIZES.some(s => p.sizes[s].on && p.sizes[s].price)))
    throw new Problem('A live coffee needs a category and a price for at least one size.');

  const { acidity, sweetness, body } = p.profile;
  return {
    ...(Object.fromEntries(TEXT.map(k => [k, p[k]])) as Pick<AdminProduct, (typeof TEXT)[number]>),
    slug: p.slug,
    notes: p.notes,
    flavorFamilies: p.flavorFamilies,
    roastedOn: p.roastedOn?.trim() || undefined,
    profile: { acidity, sweetness, body },
    recipes: p.recipes && cleanRecipes(p.recipes),
    sizes: Object.fromEntries(
      SIZES.map(s => [s, { on: p.sizes[s].on, price: p.sizes[s].price, oldPrice: p.sizes[s].oldPrice, stock: p.sizes[s].stock }]),
    ) as AdminProduct['sizes'],
    listed: p.listed,
    grinds: p.grinds,
    status: p.status,
    isNew: p.isNew,
    lowStockEmail: p.lowStockEmail,
    lowStockAlert: p.lowStockAlert,
    image: p.image,
  };
}

const HIDE = { projection: { _id: 0, position: 0 } };
const allProducts = () => products.find({}, HIDE).sort({ position: 1 }).toArray() as Promise<AdminProduct[]>;
const allCategories = async () => (await lists.findOne({ _id: 'categories' }))?.list ?? [];
const history = () =>
  stock
    .find({}, { projection: { _id: 0 } })
    .sort({ at: -1 })
    .toArray() as Promise<StockEntry[]>;
const incStock = (slug: string, size: Size, delta: number) =>
  products.updateOne({ slug }, { $inc: { [`sizes.${size}.stock`]: delta } });

export async function moveStock(moves: StockMove[], reason: string, allowNegative = false) {
  const done: StockMove[] = [];
  try {
    for (const m of moves) {
      const path = `sizes.${m.size}.stock`;
      const enough = m.delta < 0 && !allowNegative ? { [path]: { $gte: -m.delta } } : {};
      const r = await products.updateOne({ slug: m.slug, ...enough }, { $inc: { [path]: m.delta } });
      if (!r.modifiedCount) {
        const p = await products.findOne({ slug: m.slug });
        throw new Problem(
          p ? `Only ${p.sizes[m.size].stock ?? 0} bags of ${m.size} on hand.` : 'Pick a coffee and a whole number of bags.',
        );
      }
      done.push(m);
    }
  } catch (e) {
    await Promise.all(done.map(m => incStock(m.slug, m.size, -m.delta)));
    throw e;
  }

  const names = new Map((await products.find({ slug: { $in: done.map(m => m.slug) } }).toArray()).map(p => [p.slug, p.name]));
  const at = new Date().toISOString();
  const entries = done.map(m => ({
    id: randomUUID(),
    at,
    slug: m.slug,
    name: names.get(m.slug) ?? m.slug,
    size: m.size,
    delta: m.delta,
    reason,
  }));
  if (entries.length) await stock.insertMany(entries);
  return entries.map(e => e.id);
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

export const catalog = Router();

catalog.post('/admin/reset', async (_req, res) => {
  await loadSamples();
  res.json({ ok: true });
});

catalog.get('/products', async (_req, res) => {
  res.json(
    await products
      .find({ status: 'live', category: { $ne: '' } }, HIDE)
      .sort({ position: 1 })
      .toArray(),
  );
});

catalog.get('/categories', async (_req, res) => {
  res.json(await allCategories());
});

catalog.get('/admin/products', async (_req, res) => {
  res.json(await allProducts());
});

catalog.post('/admin/products', async (req, res) => {
  const p = checkProduct(req.body?.product, await allCategories());
  const at = req.body?.at;
  const byPosition = () => products.find({}, { projection: { position: 1 } });
  const [next] = Number.isSafeInteger(at) && at >= 0 ? await byPosition().sort({ position: 1 }).skip(at).limit(1).toArray() : [];
  const [last] = await byPosition().sort({ position: -1 }).limit(1).toArray();
  const position = next?.position ?? (last?.position ?? -1) + 1;
  if (next) await products.updateMany({ position: { $gte: position } }, { $inc: { position: 1 } });
  await products.insertOne({ ...p, position });
  res.status(201).json(await allProducts());
});

catalog.put('/admin/products/:slug', async (req, res) => {
  const p = checkProduct(req.body?.product, await allCategories());
  const old = await products.findOne({ slug: req.params.slug });
  if (!old) throw new Problem('That coffee no longer exists. Reload the page.', 404);
  await products.replaceOne({ _id: old._id }, { ...p, position: old.position });
  res.json(await allProducts());
});

catalog.delete('/admin/products/:slug', async (req, res) => {
  await products.deleteOne({ slug: req.params.slug });
  res.json(await allProducts());
});

catalog.get('/admin/categories', async (_req, res) => {
  res.json(await allCategories());
});

catalog.put('/admin/categories', async (req, res) => {
  const list: unknown = req.body?.categories;
  const fields = ['id', 'name', 'pill', 'slug', 'description'];
  if (
    !Array.isArray(list) ||
    !list.every(c => isObj(c) && fields.every(k => typeof c[k] === 'string') && typeof c.show === 'boolean')
  )
    throw new Problem('Check the categories and save again.');
  const categories = list as AdminCategory[];
  const ids = categories.map(c => c.id);
  if (new Set(ids).size !== ids.length || categories.some(c => categoryProblem(c, categories)))
    throw new Problem('Every category needs a name and its own web address.');
  if (await products.countDocuments({ category: { $nin: [...ids, ''] } }))
    throw new Problem('A deleted category still has coffees. Move them first.');
  const next = categories.map(c => ({
    id: c.id,
    name: c.name.trim(),
    pill: c.pill.trim(),
    slug: categorySlug(c),
    description: c.description.trim(),
    show: c.show,
  }));
  await lists.replaceOne({ _id: 'categories' }, { list: next }, { upsert: true });
  res.json(next);
});

catalog.get('/admin/stock', async (_req, res) => {
  res.json(await history());
});

catalog.post('/admin/stock', async (req, res) => {
  const moves: unknown = req.body?.moves;
  const reason: unknown = req.body?.reason;
  if (typeof reason !== 'string') throw new Problem('Give a reason for the stock change.');
  if (
    !Array.isArray(moves) ||
    !moves.length ||
    !moves.every(m => isObj(m) && typeof m.slug === 'string' && isSize(m.size) && Number.isSafeInteger(m.delta) && m.delta !== 0)
  )
    throw new Problem('Pick a coffee and a whole number of bags.');

  const ids = await moveStock(moves as StockMove[], reason);
  res.json({ products: await allProducts(), history: await history(), ids });
});

catalog.post('/admin/stock/undo', async (req, res) => {
  const ids: unknown = req.body?.ids;
  if (!isStrings(ids)) throw new Problem('Nothing to undo.');
  for (const id of ids as string[]) {
    const e = await stock.findOneAndDelete({ id });
    if (e) await incStock(e.slug, e.size, -e.delta);
  }
  res.json({ products: await allProducts(), history: await history() });
});
