import { formatCurrency } from "./ProductCard";

export default function Cart({
  items,
  loading,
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

  return (
    <aside className="cart-panel">
      <div className="cart-header">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="8" cy="21" r="1" />
          <circle cx="19" cy="21" r="1" />
          <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
        </svg>
        <h2>Giỏ hàng ({items.length})</h2>
      </div>

      {items.length === 0 ? (
        <div className="cart-empty">
          <p>Chưa có sản phẩm nào trong giỏ hàng.</p>
          <span>Chọn sản phẩm bên trái để thêm vào đơn hàng.</span>
        </div>
      ) : (
        <>
          <div className="cart-items">
            {items.map((item) => (
              <div key={item.id} className="cart-item">
                <div className="cart-item-info">
                  <div className="cart-item-name">{item.name}</div>
                  <div className="cart-item-price">{formatCurrency(item.price)}</div>
                </div>

                <div className="cart-item-controls">
                  <div className="stepper">
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                      aria-label="Giảm số lượng"
                    >
                      -
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                      aria-label="Tăng số lượng"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn-icon-danger"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label="Xóa sản phẩm"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 6h18" />
                      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="customer-fields">
            <input
              type="text"
              placeholder="Tên khách hàng (tùy chọn)"
              value={customerInfo.customerName}
              onChange={(e) => onCustomerChange("customerName", e.target.value)}
            />
            <input
              type="text"
              placeholder="Số điện thoại (tùy chọn)"
              value={customerInfo.phone}
              onChange={(e) => onCustomerChange("phone", e.target.value)}
            />
            <input
              type="text"
              placeholder="Địa chỉ giao hàng (tùy chọn)"
              value={customerInfo.shippingAddress}
              onChange={(e) => onCustomerChange("shippingAddress", e.target.value)}
            />
          </div>

          <div className="cart-summary">
            <div className="cart-total-row">
              <span>Tổng tiền:</span>
              <strong className="cart-total-value">{formatCurrency(totalAmount)}</strong>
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
