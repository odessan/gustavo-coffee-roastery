import type { StockMove } from '@/api/admin';
import { RECIPE_FIELDS, RECIPE_METHODS } from '@/lib/brew';
import { SIZES, categoryProblem, categorySlug, slugify } from '@/lib/admin-products';
import { FLAVORS } from '@/lib/flavors';
import { GRINDS } from '@/lib/options';
import type { AdminCategory, AdminProduct, BrewRecipes, Size } from '@/types';
import { isCount, isObj, isStrings } from '../utils/checks.ts';
import { Problem } from '../utils/problem.ts';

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
  if (!SIZES.every(s => isCount(p.sizes[s].price) && isCount(p.sizes[s].stock)))
    throw bad('prices and stock');
  if (p.discount !== undefined && !(Number.isInteger(p.discount) && p.discount >= 0 && p.discount <= 90))
    throw new Problem('Enter a discount from 0 to 90, or leave it empty.');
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
      SIZES.map(s => [s, { on: p.sizes[s].on, price: p.sizes[s].price, stock: p.sizes[s].stock }]),
    ) as AdminProduct['sizes'],
    discount: p.discount,
    listed: p.listed,
    grinds: p.grinds,
    status: p.status,
    isNew: p.isNew,
    lowStockEmail: p.lowStockEmail,
    lowStockAlert: p.lowStockAlert,
    image: p.image,
  };
}

export function checkCategories(list: unknown): AdminCategory[] {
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
  if (categories.some(c => c.description.trim().length > 160 || [c.name, c.pill, c.slug].some(t => t.trim().length > 100)))
    throw new Problem('Category names can be 100 characters at most, descriptions 160.');
  return categories.map(c => ({
    id: c.id,
    name: c.name.trim(),
    pill: c.pill.trim(),
    slug: categorySlug(c),
    description: c.description.trim(),
    show: c.show,
  }));
}

export function checkStockMoves(moves: unknown, reason: unknown) {
  if (typeof reason !== 'string') throw new Problem('Give a reason for the stock change.');
  if (
    !Array.isArray(moves) ||
    !moves.length ||
    !moves.every(m => isObj(m) && typeof m.slug === 'string' && isSize(m.size) && Number.isSafeInteger(m.delta) && m.delta !== 0)
  )
    throw new Problem('Pick a coffee and a whole number of bags.');
  return { moves: moves as StockMove[], reason };
}
