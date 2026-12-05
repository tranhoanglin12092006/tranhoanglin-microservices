import { Link, useLocation } from "react-router-dom";
import { formatCurrency } from "../../components/ProductCard";

export default function OrderSuccessPage() {
  const location = useLocation();
  const order = location.state?.order;

  return (
    <section className="success-card">
      <div className="success-icon">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <path d="m9 11 3 3L22 4" />
        </svg>
      </div>
      <h1>Đặt hàng thành công!</h1>
      {order ? (
        <div className="order-receipt">
          <div className="receipt-row">
            <span>Mã đơn hàng:</span>
            <strong>#{order.id}</strong>
          </div>
          <div className="receipt-row">
            <span>Trạng thái:</span>
            <strong>{order.status}</strong>
          </div>
          <div className="receipt-row">
            <span>Khách hàng:</span>
            <strong>{order.customerName}</strong>
          </div>
          <div className="receipt-row">
            <span>Tổng tiền:</span>
            <strong className="receipt-total">{formatCurrency(order.totalAmount)}</strong>
          </div>

          {Array.isArray(order.items) && order.items.length > 0 && (
            <div className="receipt-items">
              <h3>Chi tiết sản phẩm</h3>
              <ul>
                {order.items.map((item) => (
                  <li key={item.id || item.productId}>
                    <span>
                      {item.productName} &times; {item.quantity}
                    </span>
                    <span>{formatCurrency(Number(item.unitPrice) * Number(item.quantity))}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p>Đơn hàng của bạn đã được ghi nhận vào hệ thống.</p>
      )}

      <div className="hero-actions" style={{ justifyContent: "center" }}>
        <Link to="/products" className="btn btn-primary">
          Tiếp tục mua hàng
        </Link>
        <Link to="/" className="btn btn-outline">
          Về trang chủ
        </Link>
      </div>
    </section>
  );
}
