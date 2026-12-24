// Lưu danh sách sản phẩm yêu thích tách riêng theo từng tài khoản userId
export function getWishlistKey(user) {
  const uid = user?.id ?? "guest";
  return `velox_wishlist_user_${uid}`;
}

export function loadWishlist(user) {
  try {
    const raw = localStorage.getItem(getWishlistKey(user));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWishlist(user, items) {
  try {
    localStorage.setItem(getWishlistKey(user), JSON.stringify(Array.isArray(items) ? items : []));
    window.dispatchEvent(new Event("velox-wish-change"));
  } catch {
    // ignore storage quota errors
  }
}

export function toggleWishlistItem(user, product) {
  const list = loadWishlist(user);
  const id = Number(product?.id);
  const exists = list.some((it) => Number(it.id) === id);
  const next = exists
    ? list.filter((it) => Number(it.id) !== id)
    : [
        ...list,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          origPrice: product.origPrice,
          imageMetaJson: product.imageMetaJson,
          colorName: product.colorName,
          brandName: product.brandName,
        },
      ];
  saveWishlist(user, next);
  return !exists;
}
