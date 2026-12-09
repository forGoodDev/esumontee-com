import { mkdir, writeFile } from "node:fs/promises";

const source = "https://esumontee.com";
const cdn = "https://cdn.zochil.shop";
const now = new Date();

function extractJsonArray(text, key) {
  const marker = `"${key}":[`;
  const start = text.indexOf(marker);
  if (start === -1) return [];
  let i = start + marker.length - 1;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
    } else {
      if (ch === '"') inStr = true;
      else if (ch === "[" || ch === "{") depth++;
      else if (ch === "]" || ch === "}") {
        depth--;
        if (depth === 0) {
          return JSON.parse(text.slice(start + marker.length - 1, i + 1));
        }
      }
    }
  }
  return [];
}

async function fetchRsc(path) {
  const res = await fetch(source + path, { signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
  const html = await res.text();
  return [...html.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)/g)]
    .map((m) => {
      try {
        return JSON.parse('"' + m[1] + '"');
      } catch {
        return "";
      }
    })
    .join("");
}

function parseArr(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const p = JSON.parse(value);
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  }
  return [];
}

function cleanImg(value) {
  if (typeof value !== "string" || !value) return null;
  try {
    const u = new URL(value);
    return u.origin === cdn ? u.href : null;
  } catch {
    return null;
  }
}

function money(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const productsMap = new Map();
const categoriesMap = new Map();

function walkCat(c, parent = null) {
  if (!c || !Number.isSafeInteger(c.id) || !c.name?.trim()) return;
  categoriesMap.set(c.id, {
    id: c.id,
    name: c.name.trim(),
    parent: c.parent_id ?? parent,
    order: c.ordering ?? 0,
  });
  for (const child of c.children ?? []) walkCat(child, c.id);
}

for (let page = 1; page <= 20; page++) {
  const rsc = await fetchRsc(page === 1 ? "/products" : `/products?page=${page}`);
  const rawCats = extractJsonArray(rsc, "categories");
  for (const c of rawCats) walkCat(c);
  const rawProds = extractJsonArray(rsc, "products");
  let added = 0;
  for (const raw of rawProds) {
    if (!raw || !Number.isSafeInteger(raw.id) || !raw.name?.trim()) continue;
    if (!productsMap.has(raw.id)) {
      const price = money(raw.price);
      const saleRaw = money(raw.sale_price);
      const imgs = [
        ...new Set(
          [...parseArr(raw.images).map((x) => x?.url ?? x), raw.image]
            .map(cleanImg)
            .filter(Boolean)
        ),
      ];
      productsMap.set(raw.id, {
        id: raw.id,
        name: raw.name.trim(),
        sku: typeof raw.sku === "string" ? raw.sku.trim() : "",
        path: `/products/${raw.id}`,
        createdAt: raw.created_at ?? null,
        shortDescription: typeof raw.short_description === "string" ? raw.short_description.trim() : "",
        categories: [
          ...new Set(
            [raw.category_id, ...parseArr(raw.category_ids)].filter(Number.isSafeInteger)
          ),
        ],
        price,
        sale: price && saleRaw && saleRaw < price ? saleRaw : null,
        featured: Boolean(raw.featured),
        images: imgs,
      });
      added++;
    }
  }
  if (rawProds.length === 0 || added === 0) break;
}

const snapshot = {
  source,
  capturedAt: now.toISOString(),
  sourceTotal: productsMap.size,
  categories: [...categoriesMap.values()].sort((a, b) => a.order - b.order || a.id - b.id),
  products: [...productsMap.values()],
};

const dir = new URL("../data/", import.meta.url);
await mkdir(dir, { recursive: true });
await writeFile(new URL("catalog.json", dir), JSON.stringify(snapshot, null, 2) + "\n");
console.log(`Imported ${snapshot.products.length} EsumonteE products and ${snapshot.categories.length} categories. Sale items: ${snapshot.products.filter(p => p.sale).length}`);
