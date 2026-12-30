import { productApi } from "../services/api";

let cachedMap = null;
let inflightPromise = null;

/**
 * Tải toàn bộ product_variants 1 lần duy nhất và nhóm theo productId.
 */
export async function fetchVariantsMap() {
  if (cachedMap) return cachedMap;
  if (inflightPromise) return inflightPromise;

  inflightPromise = productApi
    .get("/product-variants")
    .then((res) => {
      const list = Array.isArray(res?.data) ? res.data : [];
      const map = {};
      for (const v of list) {
        const pid = Number(v.productId);
        if (!pid || v.active === false) continue;
        if (!map[pid]) map[pid] = [];
        const sz = String(v.size).trim();
        const existing = map[pid].find((x) => String(x.size).trim() === sz);
        if (existing) {
          existing.stockQuantity = Number(existing.stockQuantity || 0) + Math.max(0, Number(v.stockQuantity || 0));
        } else {
          map[pid].push({ ...v, size: sz, stockQuantity: Math.max(0, Number(v.stockQuantity || 0)) });
        }
      }
      Object.values(map).forEach((arr) =>
        arr.sort((a, b) => Number(a.size) - Number(b.size) || String(a.size).localeCompare(String(b.size)))
      );
      cachedMap = map;
      return map;
    })
    .catch(() => ({}))
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

export function clearVariantsCache() {
  cachedMap = null;
}
