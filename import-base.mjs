import { readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const API = 'https://apiv2.thebase.com';
const SCHEMA = 'ojapp-products-v1';
const LIMIT = 100;

function httpsUrl(value, field) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password)
    throw new Error(`${field}: HTTPS URL required`);
  return url;
}

export function normalizeProduct(item, shop) {
  if (item.type !== 'normal' || item.visible !== true) return null;
  if (!Number.isSafeInteger(item.id) || item.id <= 0 || typeof item.name !== 'string'
      || typeof item.detail !== 'string' || !Array.isArray(item.images)
      || !Number.isSafeInteger(item.stock) || item.stock < 0
      || !(item.price === null || (Number.isSafeInteger(item.price) && item.price >= 0))) {
    throw new Error('Unexpected product format; import stopped.');
  }
  const id = String(item.id);
  const shopUrl = httpsUrl(shop.shop_url, 'shop_url');
  const state = item.sales_status;
  const status = state === 'item_end_of_sale' ? 'archived'
    : state === 'item_waiting_for_sale' ? 'coming_soon'
    : state === 'item_now_on_sale' ? (item.stock > 0 ? 'available' : 'sold_out')
    : 'unavailable';
  return {
    id: `base-${id}`,
    title: item.name,
    description: item.detail,
    permalink: `base-${id}`,
    categories: (item.categories ?? []).map(c => c.name).filter(n => typeof n === 'string'),
    images: item.images.map(image => httpsUrl(image.url, 'image.url').href),
    thumbnail: item.images.length ? httpsUrl(item.images[0].square_url || item.images[0].url, 'thumbnail').href : null,
    price: item.price,
    currency: 'JPY',
    stock: item.stock,
    status,
    shop_url: new URL(`/items/${id}`, shopUrl).href,
    source: 'base',
    source_id: id,
    updated: item.modified_at ?? null,
  };
}

export async function fetchCatalog(token, fetchImpl = fetch) {
  async function get(path) {
    const response = await fetchImpl(API + path, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`BASE API HTTP ${response.status}: ${path.split('?')[0]}`);
    // JSON response is decoded as UTF-8.
    return response.json();
  }
  const shop = await get('/api/user');
  if (shop.able_to_business !== true || shop.using_only_cart !== false)
    throw new Error('Shop is not public or is in cart-only mode.');
  if (typeof shop.shop_id !== 'string' || !shop.shop_id) throw new Error('Missing shop ID.');
  const shopUrl = httpsUrl(shop.shop_url, 'shop_url').href;
  const products = [];
  const seen = new Set();
  let skipped = 0;
  for (let offset = 0; offset <= 1000000; offset += LIMIT) {
    const data = await get(`/api/items?visible=true&order=list_order&sort=asc&limit=${LIMIT}&offset=${offset}`);
    if (!Array.isArray(data) || data.length > LIMIT) throw new Error('Unexpected item list format.');
    for (const item of data) {
      if (!Number.isSafeInteger(item.id) || seen.has(item.id))
        throw new Error('Invalid or repeated item ID; retry after shop updates finish.');
      seen.add(item.id);
      const product = normalizeProduct(item, shop);
      if (product) products.push(product);
      else skipped++;
    }
    console.log(`Fetched ${seen.size} items...`);
    if (data.length < LIMIT) {
      return { schema: SCHEMA, source: 'base', shop: {
        id: shop.shop_id,
        title: typeof shop.shop_name === 'string' ? shop.shop_name : '',
        url: shopUrl,
      }, imported_at: new Date().toISOString(), skipped, products };
    }
  }
  throw new Error('Pagination limit exceeded.');
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some(a => a !== '--refresh')) throw new Error('Usage: node import-base.mjs [--refresh]');
  const token = process.env.BASE_API_TOKEN?.trim();
  if (!token) throw new Error('Set BASE_API_TOKEN first (do not put the token in source code).');
  const output = resolve(dirname(fileURLToPath(import.meta.url)), 'products.json');
  let previous;
  try { previous = JSON.parse(await readFile(output, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (previous && !args.includes('--refresh'))
    throw new Error('products.json already exists. Use --refresh to replace the generated catalog.');
  if (previous && (previous.schema !== SCHEMA || previous.source !== 'base' || !Array.isArray(previous.products)))
    throw new Error('Existing products.json is not an importer-generated catalog.');
  const catalog = await fetchCatalog(token);
  if (previous && previous.shop.id !== catalog.shop.id)
    throw new Error('Different BASE shop; existing catalog was not overwritten.');
  const temp = resolve(dirname(output), `.${basename(output)}.${randomUUID()}.tmp`);
  try {
    await writeFile(temp, JSON.stringify(catalog, null, 2) + '\n', { encoding: 'utf8', flag: 'wx' });
    await rename(temp, output);
  } finally {
    await unlink(temp).catch(() => {});
  }
  console.log(`Saved products.json: ${catalog.products.length} products (${catalog.skipped} skipped).`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
