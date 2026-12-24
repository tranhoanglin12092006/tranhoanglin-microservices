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
        map[pid].push(v);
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
