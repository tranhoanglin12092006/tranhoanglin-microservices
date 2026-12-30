import { useEffect, useState } from "react";
import VeloxIcon from "./VeloxIcons";
import VeloxFitImg from "./VeloxFitImg";
import { EU_SIZES, SHOP_CONFIG, SHOES, fmtVnd } from "../../data/veloxData";
import { promotionService } from "../../services/promotionService";
import { fetchVariantsMap } from "../../utils/variantsCache";

export default function VeloxDrawers({
  catalog = SHOES,
  activePanel,
  cart,
  cartAddons,
  addons = [],
  wishedSet,
  promoCodeApplied,
  cartSub,
  cartDisc,
  cartTotal,
  onClose,
  onChangeItemSize,
  onChangeItemQty,
  onRemoveCartItem,
  onAddAddon,
  onRemoveAddon,
  onApplyPromo,
  onRemovePromo,
  onOpenCheckout,
  onMoveWishToCart,
  onToggleWish,
}) {
  const [promoInput, setPromoInput] = useState(promoCodeApplied || "");
  const [vouchers, setVouchers] = useState([]);
  const [variantsMap, setVariantsMap] = useState({});

  useEffect(() => {
    if (activePanel !== "cartDrawer") return;
    promotionService
      .getAll()
      .then((list) => {
        if (Array.isArray(list)) {
          setVouchers(list.filter((v) => v.active !== false));
        }
      })
      .catch(() => {});
    fetchVariantsMap()
      .then((map) => setVariantsMap(map || {}))
      .catch(() => {});
  }, [activePanel]);

  const cartCount = cart.reduce((s, it) => s + it.qty, 0) + cartAddons.length;
  const rem = Math.max(0, SHOP_CONFIG.freeShipThreshold - cartTotal);
  const shipPct = Math.min(100, (cartTotal / SHOP_CONFIG.freeShipThreshold) * 100);
  const availableAddons = addons.filter((a) => !cartAddons.some((id) => Number(id) === Number(a.id)));

  const handleApply = (code) => {
    setPromoInput(code);
    onApplyPromo(code);
  };

  return (
    <>
      {/* Giỏ hàng */}
      <aside
        className={`drawer${activePanel === "cartDrawer" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Giỏ hàng"
      >
        <div className="d-head">
          <h2>
            Giỏ hàng (<span className="mono">{cartCount}</span>)
          </h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng giỏ hàng">
            <VeloxIcon name="x" />
          </button>
        </div>
        <div className="d-ship">
          <div>
            {rem === 0 && cartTotal > 0
              ? "Đơn hàng đã đạt miễn phí vận chuyển"
              : `Mua thêm ${fmtVnd(rem)} để miễn phí vận chuyển`}
          </div>
          <div className="d-ship-track">
            <div className="d-ship-fill" style={{ width: `${shipPct}%` }} />
          </div>
        </div>
        <div className="d-body">
          {cart.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 16px", color: "var(--ink-muted)", fontSize: 14 }}>
              Giỏ hàng hiện đang trống
            </div>
          ) : (
            <>
              {cart.map((it, pos) => {
                const s = catalog[it.idx] || catalog.find((x) => x.productId === it.productId) || SHOES[it.idx % SHOES.length];
                if (!s) return null;
                const pid = Number(s.productId ?? it.productId);
                const realVariants = pid && Array.isArray(variantsMap[pid]) && variantsMap[pid].length > 0
                  ? variantsMap[pid]
                  : null;
                const sizeOptions = realVariants
                  ? realVariants.map((v) => ({
                      size: String(v.size),
                      stock: Number(v.stockQuantity ?? 0),
                    }))
                  : pid
                    ? [{ size: String(it.size ?? ""), stock: null }].filter((opt) => opt.size)
                    : EU_SIZES.map((sz) => ({ size: sz, stock: null }));
                return (
                  <div key={`${it.idx}-${it.size}-${pos}`} className="cart-item">
                    <div className="c-thumb">
                      <VeloxFitImg shoe={s} width={s.type === "sheet" ? 1600 : 420} />
                    </div>
                    <div className="c-info">
                      <div className="c-name">
                        {s.model} · {it.color || it.colorName || s.colour}
                      </div>
                      <div className="c-meta">
                        Size
                        <select
                          className="size-sel"
                          aria-label="Đổi size"
                          value={it.size}
                          disabled={Boolean(pid && !realVariants)}
                          onChange={(e) => onChangeItemSize(pos, e.target.value)}
                        >
                          {sizeOptions.map((opt) => (
                            <option
                              key={opt.size}
                              value={opt.size}
                              disabled={opt.stock !== null && opt.stock <= 0 && String(it.size) !== opt.size}
                            >
                              EU {opt.size}
                              {opt.stock !== null ? (opt.stock > 0 ? ` (${opt.stock} sp)` : " (Hết hàng)") : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="c-price">{fmtVnd(s.price)}</div>
                      <div className="q-row">
                        <button
                          type="button"
                          className="q-btn"
                          aria-label="Giảm"
                          onClick={() => onChangeItemQty(pos, -1)}
                        >
                          <VeloxIcon name="minus" style={{ width: 12, height: 12 }} />
                        </button>
                        <span className="mono" style={{ fontSize: 13 }}>
                          {it.qty}
                        </span>
                        <button
                          type="button"
                          className="q-btn"
                          aria-label="Tăng"
                          onClick={() => onChangeItemQty(pos, 1)}
                        >
                          <VeloxIcon name="plus" style={{ width: 12, height: 12 }} />
                        </button>
                        <button
                          type="button"
                          className="rm-btn"
                          onClick={() => onRemoveCartItem(pos)}
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {cartAddons.map((id) => {
                const a = addons.find((x) => Number(x.id) === Number(id));
                if (!a) return null;
                return (
                  <div key={id} className="cart-item">
                    <div className="c-info">
                      <div className="c-name">{a.name}</div>
                      <div className="c-meta">{a.desc}</div>
                      <div className="c-price">{fmtVnd(a.price)}</div>
                    </div>
                    <button type="button" className="rm-btn" onClick={() => onRemoveAddon(id)}>
                      Xóa
                    </button>
                  </div>
                );
              })}

              {availableAddons.length > 0 && (
                <div className="addon-box">
                  <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-secondary)" }}>
                    Phụ kiện khuyên dùng kèm giày
                  </div>
                  {availableAddons.map((a) => (
                    <div key={a.id} className="addon-row">
                      <div>
                        <strong>{a.name}</strong>
                        <span>
                          {fmtVnd(a.price)} · {a.desc}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onAddAddon(a.id)}
                      >
                        + Thêm
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="d-foot">
          {vouchers.length > 0 && (
            <div className="voucher-chips">
              <span style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>Áp nhanh:</span>
              {vouchers.slice(0, 3).map((v) => {
                const lbl =
                  v.discountType === "PERCENT"
                    ? `-${Number(v.discountValue)}%`
                    : `-${Math.round(Number(v.discountValue) / 1000)}K`;
                return (
                  <button
                    key={v.id}
                    type="button"
                    className={`v-chip${promoCodeApplied === v.code ? " active" : ""}`}
                    onClick={() => handleApply(v.code)}
                  >
                    {v.code} ({lbl})
                  </button>
                );
              })}
            </div>
          )}
          <div className="input-row">
            <input
              type="text"
              className="text-input"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder="Nhập mã giảm giá"
              style={{ textTransform: "uppercase" }}
            />
            <button type="button" className="btn btn-secondary" onClick={() => onApplyPromo(promoInput)}>
              Áp dụng
            </button>
          </div>
          <div className="summary-row">
            <span>Tạm tính</span>
            <span className="mono">{fmtVnd(cartSub)}</span>
          </div>
          {promoCodeApplied && cartSub > 0 && (
            <div className="summary-row discount">
              <span>Giảm giá ({promoCodeApplied})</span>
              <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                <span className="mono">-{fmtVnd(cartDisc)}</span>
                <button
                  type="button"
                  onClick={() => {
                    setPromoInput("");
                    onRemovePromo();
                  }}
                  style={{ fontSize: 11, color: "var(--ink-muted)", textDecoration: "underline" }}
                >
                  Bỏ
                </button>
              </span>
            </div>
          )}
          <div className="summary-row total">
            <span>Tổng cộng</span>
            <span className="mono">{fmtVnd(cartTotal)}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ width: "100%" }}
            onClick={onOpenCheckout}
          >
            Tiến hành thanh toán
          </button>
        </div>
      </aside>

      {/* Yêu thích */}
      <aside
        className={`drawer${activePanel === "wishDrawer" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Danh sách yêu thích"
      >
        <div className="d-head">
          <h2>
            Yêu thích (<span className="mono">{wishedSet.size}</span>)
          </h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng yêu thích">
            <VeloxIcon name="x" />
          </button>
        </div>
        <div className="d-body">
          {wishedSet.size === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 16px", color: "var(--ink-muted)", fontSize: 14 }}>
              Chưa có phối màu đã lưu
            </div>
          ) : (
            Array.from(wishedSet).map((idx) => {
              const s = catalog[idx];
              if (!s) return null;
              return (
                <div key={idx} className="cart-item">
                  <div className="c-thumb">
                    <VeloxFitImg shoe={s} width={s.type === "sheet" ? 1600 : 420} />
                  </div>
                  <div className="c-info">
                    <div className="c-name">
                      {s.model} · {s.colour}
                    </div>
                    <div className="c-price" style={{ marginTop: 4 }}>
                      {fmtVnd(s.price)}
                    </div>
                    <div className="q-row">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onMoveWishToCart(idx)}
                      >
                        Chuyển vào giỏ
                      </button>
                      <button type="button" className="rm-btn" onClick={() => onToggleWish(idx)}>
                        Xóa
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
