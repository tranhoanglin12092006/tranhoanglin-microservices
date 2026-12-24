import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { readStoredUser } from "../../components/velox/VeloxAuthModal";
import { loadWishlist, saveWishlist } from "../../utils/wishlistStorage";
import { formatCurrency, parseImageMeta } from "../../components/ProductCard";
import VeloxFitImg from "../../components/velox/VeloxFitImg";
import VeloxIcon from "../../components/velox/VeloxIcons";

export default function WishlistPage({ onAddToCart }) {
  const [user, setUser] = useState(readStoredUser);
  const [items, setItems] = useState(() => loadWishlist(readStoredUser()));
  const [toast, setToast] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const sync = () => {
      const nextUser = readStoredUser();
      setUser(nextUser);
      setItems(loadWishlist(nextUser));
    };
    window.addEventListener("velox-auth-change", sync);
    window.addEventListener("velox-wish-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("velox-auth-change", sync);
      window.removeEventListener("velox-wish-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const flashToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2000);
  };

  const handleRemove = (id) => {
    const next = items.filter((it) => Number(it.id) !== Number(id));
    setItems(next);
    saveWishlist(user, next);
  };

  const handleClearAll = () => {
    if (!window.confirm("Bạn có chắc muốn xóa toàn bộ sản phẩm yêu thích?")) return;
    setItems([]);
    saveWishlist(user, []);
  };

  const handleAddAllToCart = () => {
    let added = 0;
    for (const item of items) {
      const ok = onAddToCart?.(item, 1);
      if (ok === false) return;
      added += 1;
    }
    if (added > 0) flashToast(`Đã thêm ${added} sản phẩm vào giỏ hàng.`);
  };

  return (
    <div style={{ width: "100%", padding: "20px 28px 44px", minHeight: "62vh" }}>
      {/* Header gọn, full-width đồng bộ với /products */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: 12,
          paddingBottom: 16,
          marginBottom: 18,
          borderBottom: "1px solid var(--vx-line, #e4e4e7)",
        }}
      >
        <div>
          <div className="sec-eyebrow" style={{ marginBottom: 4 }}>
            Bộ sưu tập đã lưu
          </div>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>
            Sản phẩm yêu thích{" "}
            <span className="mono" style={{ fontSize: 22, color: "var(--ink-muted, #71717a)" }}>
              ({items.length})
            </span>
          </h1>
          <p style={{ margin: "4px 0 0", color: "var(--ink-muted, #71717a)", fontSize: 13.5 }}>
            {user
              ? `Lưu riêng cho tài khoản ${user.fullName || user.email}.`
              : "Danh sách đang lưu cục bộ trên trình duyệt này."}
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {items.length > 0 && (
            <>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleAddAllToCart}>
                Thêm tất cả vào giỏ
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleClearAll}>
                Xóa tất cả
              </button>
            </>
          )}
          <Link to="/products" className="btn btn-outline btn-sm">
            Khám phá thêm &rarr;
          </Link>
        </div>
      </div>

      {toast && (
        <div
          style={{
            marginBottom: 16,
            padding: "10px 14px",
            borderRadius: 10,
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            color: "#166534",
            fontSize: 13.5,
            fontWeight: 500,
          }}
        >
          {toast}
        </div>
      )}

      {items.length === 0 ? (
        <div
          style={{
            border: "1px dashed #d4d4d8",
            borderRadius: 14,
            padding: "48px 20px",
            textAlign: "center",
            background: "#ffffff",
          }}
        >
          <p style={{ fontSize: 14.5, color: "#52525b", margin: "0 0 14px" }}>
            Bạn chưa lưu sản phẩm yêu thích nào.
          </p>
          <Link to="/products" className="btn btn-primary btn-sm">
            Xem danh sách sản phẩm
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
            gap: 16,
          }}
        >
          {items.map((item) => {
            const imgShoe = parseImageMeta(item);
            const hasOrig = Number(item.origPrice || 0) > Number(item.price || 0);
            return (
              <article key={item.id} className="p-card">
                <Link
                  to={`/products/${item.id}`}
                  className="p-thumb"
                  style={{ display: "grid", placeItems: "center", position: "relative" }}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleRemove(item.id);
                    }}
                    aria-label="Bỏ yêu thích"
                    title="Bỏ khỏi yêu thích"
                    style={{
                      position: "absolute",
                      top: 10,
                      right: 10,
                      zIndex: 3,
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      border: "1px solid #dc2626",
                      background: "#dc2626",
                      color: "#ffffff",
                      display: "grid",
                      placeItems: "center",
                      cursor: "pointer",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                    </svg>
                  </button>

                  {imgShoe ? (
                    <div className="p-thumb-in">
                      <VeloxFitImg shoe={imgShoe} width={imgShoe.type === "sheet" ? 1600 : 420} />
                    </div>
                  ) : (
                    <VeloxIcon name="bag" style={{ color: "var(--ink-muted)", opacity: 0.45 }} />
                  )}
                </Link>

                <div className="p-body">
                  {(item.colorName || item.brandName) && (
                    <div className="p-meta">
                      <span>{item.colorName || item.brandName}</span>
                    </div>
                  )}

                  <h3 className="p-title" title={item.name}>
                    <Link to={`/products/${item.id}`}>{item.name}</Link>
                  </h3>

                  <div className="p-price-row">
                    <span className={`p-price${hasOrig ? " is-sale" : ""}`}>
                      {formatCurrency(item.price || 0)}
                    </span>
                    {hasOrig && (
                      <span className="p-orig">{formatCurrency(item.origPrice)}</span>
                    )}
                  </div>

                  <div className="p-actions">
                    <Link to={`/products/${item.id}`} className="btn btn-secondary btn-sm">
                      Chi tiết
                    </Link>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        const ok = onAddToCart?.(item, 1);
                        if (ok !== false) flashToast(`Đã thêm ${item.name} vào giỏ hàng.`);
                      }}
                    >
                      Thêm ngay
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
