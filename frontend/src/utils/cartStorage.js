import { readStoredUser } from "../components/velox/VeloxAuthModal";

function getUserSuffix(user) {
  const target = user !== undefined ? user : readStoredUser();
  if (!target) return null;
  if (target.id != null && target.id !== "") return `id_${target.id}`;
  if (target.email) return `email_${String(target.email).toLowerCase().trim()}`;
  return null;
}

export function getProductsCartKey(user) {
  const suffix = getUserSuffix(user);
  return suffix ? `velox_cart_products_${suffix}` : null;
}

export function getHomeCartKey(user) {
  const suffix = getUserSuffix(user);
  return suffix ? `velox_cart_home_${suffix}` : null;
}

export function loadProductsCart(user) {
  const key = getProductsCartKey(user);
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProductsCart(user, items) {
  const key = getProductsCartKey(user);
  if (!key) return; // Chưa đăng nhập thì không ghi đè giỏ của ai
  try {
    localStorage.setItem(key, JSON.stringify(Array.isArray(items) ? items : []));
  } catch {
    // ignore storage errors
  }
}

export function loadHomeCart(user) {
  const key = getHomeCartKey(user);
  if (!key) return { cart: [], addons: [] };
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { cart: [], addons: [] };
    const parsed = JSON.parse(raw);
    return {
      cart: Array.isArray(parsed?.cart) ? parsed.cart : [],
      addons: Array.isArray(parsed?.addons) ? parsed.addons : [],
    };
  } catch {
    return { cart: [], addons: [] };
  }
}

export function saveHomeCart(user, cart, addons = []) {
  const key = getHomeCartKey(user);
  if (!key) return; // Giữ nguyên dữ liệu trong localStorage khi đăng xuất
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        cart: Array.isArray(cart) ? cart : [],
        addons: Array.isArray(addons) ? addons : [],
      })
    );
  } catch {
    // ignore storage errors
  }
}
