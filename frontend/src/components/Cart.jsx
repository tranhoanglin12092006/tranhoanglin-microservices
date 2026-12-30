import { formatCurrency, parseImageMeta } from "./ProductCard";
import VeloxFitImg from "./velox/VeloxFitImg";
import VeloxIcon from "./velox/VeloxIcons";

const FREE_SHIP_THRESHOLD = 3000000;

export default function Cart({
  items,
  loading,
  syncStatus = "",
  customerInfo,
  onCustomerChange,
  onUpdateQuantity,
  onRemoveItem,
  onCreateOrder,
}) {
  const totalAmount = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );
  const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const remaining = Math.max(0, FREE_SHIP_THRESHOLD - totalAmount);
  const shipPct = Math.min(100, (totalAmount / FREE_SHIP_THRESHOLD) * 100);

  return (
    <aside className="cart-panel" aria-label="Giỏ hàng">
      <div className="cart-header" style={{ justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <VeloxIcon name="bag" className="ico ico-lg" />
          <h2>
            Giỏ hàng (<span className="mono">{totalQty}</span>)
          </h2>
        </div>
        {syncStatus && (
          <span
            className="mono"
            style={{
              fontSize: 10.5,
              color: syncStatus === "synced" ? "var(--positive)" : "var(--ink-muted)",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: syncStatus === "synced" ? "var(--positive)" : "var(--ink-muted)",
              }}
            />
            {syncStatus === "synced" ? "Đã đồng bộ DB" : "Cục bộ"}
          </span>
        )}
      </div>

      {/* Thanh tiến độ miễn phí vận chuyển */}
      <div
        style={{
          padding: "10px 12px",
          borderRadius: "var(--r-sm)",
          background: "var(--bg)",
          border: "1px solid var(--hairline)",
          marginBottom: 14,
          fontSize: 12,
          color: "var(--ink-secondary)",
        }}
      >
        <div>
          {remaining === 0 && totalAmount > 0
            ? "Đơn hàng đã đạt miễn phí vận chuyển"
            : `Mua thêm ${formatCurrency(remaining)} để miễn phí vận chuyển`}
        </div>
        <div className="d-ship-track">
          <div className="d-ship-fill" style={{ width: `${shipPct}%` }} />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="cart-empty" style={{ padding: "32px 12px" }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              background: "var(--surface-raised)",
              border: "1px solid var(--hairline)",
              display: "grid",
              placeItems: "center",
              margin: "0 auto 10px",
              color: "var(--ink-muted)",
            }}
          >
            <VeloxIcon name="bag" />
          </div>
          <p style={{ fontWeight: 500, fontSize: 14, marginBottom: 4 }}>Giỏ hàng đang trống</p>
          <span style={{ fontSize: 12.5 }}>Chọn sản phẩm bên trái để đồng bộ vào đơn hàng.</span>
        </div>
      ) : (
        <>
          <div className="cart-items" style={{ maxHeight: 300, gap: 10 }}>
            {items.map((item, idx) => {
              const imgShoe = parseImageMeta(item);
              const itemColor = item.color || item.colorName || "";
              return (
                <div key={`${item.id}-${item.size || ""}-${itemColor}-${idx}`} className="cart-item" style={{ alignItems: "center", gap: 10 }}>
                  <div
                    className="c-thumb"
                    style={{ width: 60, height: 48, padding: 4, flexShrink: 0 }}
                  >
                    {imgShoe ? (
                      <VeloxFitImg shoe={imgShoe} width={imgShoe.type === "sheet" ? 1600 : 420} />
                    ) : (
                      <VeloxIcon name="package" style={{ opacity: 0.4 }} />
                    )}
                  </div>

                  <div className="c-info" style={{ minWidth: 0 }}>
                    <div
                      className="c-name"
                      style={{
                        fontSize: 13.5,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {item.name}
                    </div>
                    {(itemColor || item.size) && (
                      <div style={{ fontSize: 11.5, color: "var(--ink-muted, #64748b)", marginTop: 2, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        {itemColor && (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            {item.swatchHex && (
                              <span
                                style={{
                                  width: 10,
                                  height: 10,
                                  borderRadius: "50%",
                                  background: item.swatchHex,
                                  border: "1px solid rgba(0,0,0,0.18)",
                                }}
                              />
                            )}
                            Màu: {itemColor}
                          </span>
                        )}
                        {item.size && <span>· Size EU {item.size}</span>}
                      </div>
                    )}
                    <div className="c-price" style={{ fontSize: 12.5, marginTop: 2 }}>
                      {formatCurrency(item.price)}
                    </div>
                    <div className="q-row" style={{ marginTop: 6 }}>
                      <button
                        type="button"
                        className="q-btn"
                        onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                        aria-label="Giảm số lượng"
                      >
                        <VeloxIcon name="minus" style={{ width: 12, height: 12 }} />
                      </button>
                      <span className="mono" style={{ fontSize: 12.5, minWidth: 16, textAlign: "center" }}>
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        className="q-btn"
                        onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                        aria-label="Tăng số lượng"
                      >
                        <VeloxIcon name="plus" style={{ width: 12, height: 12 }} />
                      </button>
                      <button
                        type="button"
                        className="rm-btn"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label="Xóa sản phẩm"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="customer-fields" style={{ marginTop: 12 }}>
            <input
              type="text"
              placeholder="Họ và tên người nhận"
              value={customerInfo.customerName}
              onChange={(e) => onCustomerChange("customerName", e.target.value)}
            />
            <input
              type="tel"
              placeholder="Số điện thoại"
              value={customerInfo.phone}
              onChange={(e) => onCustomerChange("phone", e.target.value)}
            />
            <input
              type="text"
              placeholder="Địa chỉ giao hàng"
              value={customerInfo.shippingAddress}
              onChange={(e) => onCustomerChange("shippingAddress", e.target.value)}
            />
          </div>

          <div className="cart-summary">
            <div className="summary-row" style={{ marginBottom: 6 }}>
              <span>Phí vận chuyển</span>
              <span className="mono">{remaining === 0 ? "Miễn phí" : formatCurrency(30000)}</span>
            </div>
            <div className="summary-row total" style={{ marginBottom: 14 }}>
              <span>Tổng cộng</span>
              <strong className="cart-total-value">
                {formatCurrency(totalAmount + (remaining === 0 ? 0 : 30000))}
              </strong>
            </div>
            <button
              type="button"
              onClick={onCreateOrder}
              disabled={loading}
              className="btn btn-success btn-block"
            >
              {loading ? "Đang xử lý đơn hàng..." : "Đặt hàng ngay"}
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
