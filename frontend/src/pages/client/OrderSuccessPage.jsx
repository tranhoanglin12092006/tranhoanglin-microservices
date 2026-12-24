import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { formatCurrency } from "../../components/ProductCard";
import VeloxIcon from "../../components/velox/VeloxIcons";

const STATUS_MAP = {
  PENDING: { label: "Chờ xác nhận", step: 0 },
  CONFIRMED: { label: "Đã xác nhận", step: 1 },
  PACKING: { label: "Đang đóng gói", step: 1 },
  SHIPPING: { label: "Đang giao hàng", step: 2 },
  COMPLETED: { label: "Hoàn tất", step: 3 },
  CANCELLED: { label: "Đã hủy", step: -1 },
};

const TIMELINE_STEPS = ["Đã đặt", "Đóng gói", "Đang giao", "Hoàn tất"];

export default function OrderSuccessPage() {
  const location = useLocation();
  const order = location.state?.order;
  const [copied, setCopied] = useState(false);

  const items = Array.isArray(order?.items)
    ? order.items
    : Array.isArray(order?.orderItems)
    ? order.orderItems
    : [];

  const statusKey = String(order?.status || "PENDING").toUpperCase();
  const statusInfo = STATUS_MAP[statusKey] || { label: order?.status || "Đã tiếp nhận", step: 0 };
  const orderCode = order?.id != null ? `#${order.id}` : "";

  const handleCopy = () => {
    if (!orderCode) return;
    navigator.clipboard?.writeText(orderCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div style={{ maxWidth: 660, margin: "12px auto 24px" }}>
      <section
        style={{
          background: "var(--surface)",
          border: "1px solid var(--hairline)",
          borderRadius: "var(--r-xl)",
          padding: "40px 36px",
          boxShadow: "var(--shadow-card)",
        }}
      >
        {/* Header xác nhận */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: "var(--positive-bg)",
              color: "var(--positive)",
              display: "grid",
              placeItems: "center",
              margin: "0 auto 16px",
            }}
          >
            <VeloxIcon name="check-circle" style={{ width: 28, height: 28, strokeWidth: 1.8 }} />
          </div>
          <div className="sec-kicker" style={{ justifyContent: "center", marginBottom: 6 }}>
            <span className="sec-kicker-num">XÁC NHẬN</span>
            <span>Order Service (:8082)</span>
          </div>
          <h1
            style={{
              fontSize: "clamp(26px, 3vw, 32px)",
              fontWeight: 500,
              letterSpacing: "-0.025em",
              color: "var(--ink)",
              marginBottom: 8,
            }}
          >
            Đặt hàng thành công
          </h1>
          <p style={{ fontSize: 14.5, color: "var(--ink-secondary)", maxWidth: "46ch", margin: "0 auto" }}>
            Cảm ơn bạn đã mua sắm tại VÉLOX STUDIO. Đơn hàng đã được lưu vào hệ thống và đang chờ xử lý.
          </p>

          {orderCode && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                marginTop: 18,
                padding: "8px 10px 8px 16px",
                borderRadius: "var(--r-sm)",
                background: "var(--dark)",
                color: "var(--dark-ink)",
              }}
            >
              <span style={{ fontSize: 12, color: "var(--dark-muted)" }}>Mã đơn</span>
              <strong className="mono" style={{ fontSize: 15, fontWeight: 500 }}>
                {orderCode}
              </strong>
              <button
                type="button"
                onClick={handleCopy}
                style={{
                  height: 28,
                  padding: "0 10px",
                  borderRadius: "var(--r-xs)",
                  background: "rgba(255,255,255,0.12)",
                  color: "var(--dark-ink)",
                  fontSize: 12,
                  fontWeight: 500,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <VeloxIcon name={copied ? "check" : "copy"} style={{ width: 13, height: 13 }} />
                <span>{copied ? "Đã chép" : "Sao chép"}</span>
              </button>
            </div>
          )}
        </div>

        {order ? (
          <>
            {/* Tiến trình đơn hàng */}
            {statusInfo.step >= 0 && (
              <div
                style={{
                  padding: "18px 20px",
                  borderRadius: "var(--r-lg)",
                  background: "var(--bg)",
                  border: "1px solid var(--hairline)",
                  marginBottom: 20,
                }}
              >
                <div className="timeline" style={{ margin: 0 }}>
                  {TIMELINE_STEPS.map((label, idx) => {
                    const done = idx <= statusInfo.step;
                    return (
                      <div key={label} className={`t-step${done ? " done" : ""}`}>
                        <div className="t-dot">
                          {done ? (
                            <VeloxIcon name="check" style={{ width: 14, height: 14 }} />
                          ) : (
                            idx + 1
                          )}
                        </div>
                        <span>{label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Thông tin đơn hàng & người nhận */}
            <div
              style={{
                borderRadius: "var(--r-lg)",
                background: "var(--bg)",
                border: "1px solid var(--hairline)",
                padding: "20px 22px",
                marginBottom: 24,
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: 16,
                  paddingBottom: 16,
                  borderBottom: "1px solid var(--hairline)",
                }}
              >
                <div>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)", marginBottom: 3 }}>
                    Trạng thái đơn
                  </div>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "3px 10px",
                      borderRadius: "var(--r-xs)",
                      background: "var(--positive-bg)",
                      color: "var(--positive)",
                      fontSize: 12.5,
                      fontWeight: 500,
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: "var(--positive)",
                      }}
                    />
                    {statusInfo.label}
                  </span>
                </div>

                <div>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)", marginBottom: 3 }}>
                    Người nhận
                  </div>
                  <strong style={{ fontSize: 14, fontWeight: 500, color: "var(--ink)" }}>
                    {order.customerName || "Khách hàng"}
                  </strong>
                </div>

                {order.phone && (
                  <div>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)", marginBottom: 3 }}>
                      Số điện thoại
                    </div>
                    <strong className="mono" style={{ fontSize: 13.5, fontWeight: 500, color: "var(--ink)" }}>
                      {order.phone}
                    </strong>
                  </div>
                )}

                {order.shippingAddress && (
                  <div style={{ gridColumn: "1 / -1" }}>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)", marginBottom: 3 }}>
                      Địa chỉ giao hàng
                    </div>
                    <div style={{ fontSize: 13.5, color: "var(--ink-secondary)" }}>
                      {order.shippingAddress}
                    </div>
                  </div>
                )}
              </div>

              {/* Chi tiết sản phẩm */}
              {items.length > 0 && (
                <div style={{ paddingTop: 16 }}>
                  <div
                    className="mono"
                    style={{ fontSize: 11.5, color: "var(--ink-muted)", marginBottom: 12 }}
                  >
                    CHI TIẾT SẢN PHẨM ({items.length})
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {items.map((item) => (
                      <div
                        key={item.id || item.productId}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 12,
                          padding: "10px 14px",
                          borderRadius: "var(--r-sm)",
                          background: "var(--surface)",
                          border: "1px solid var(--hairline)",
                          fontSize: 14,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 500, color: "var(--ink)" }}>
                            {item.productName}
                          </div>
                          {item.size != null && String(item.size).trim() !== "" && (
                            <div style={{ fontSize: 12, color: "var(--ink-secondary)", marginTop: 3 }}>
                              Size EU {item.size}
                            </div>
                          )}
                          <div className="mono" style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
                            {formatCurrency(item.unitPrice)} × {item.quantity}
                          </div>
                        </div>
                        <span className="mono" style={{ fontWeight: 500, color: "var(--ink)" }}>
                          {formatCurrency(Number(item.unitPrice) * Number(item.quantity))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tổng tiền */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  marginTop: 18,
                  paddingTop: 16,
                  borderTop: "1px solid var(--hairline-strong)",
                }}
              >
                <span style={{ fontSize: 14.5, fontWeight: 500, color: "var(--ink)" }}>
                  Tổng thanh toán
                </span>
                <strong
                  className="mono"
                  style={{ fontSize: 22, fontWeight: 500, color: "var(--ink)" }}
                >
                  {formatCurrency(order.totalAmount)}
                </strong>
              </div>
            </div>
          </>
        ) : (
          <div
            style={{
              padding: "24px",
              borderRadius: "var(--r-lg)",
              background: "var(--bg)",
              border: "1px solid var(--hairline)",
              textAlign: "center",
              color: "var(--ink-secondary)",
              marginBottom: 24,
            }}
          >
            Đơn hàng của bạn đã được ghi nhận vào hệ thống.
          </div>
        )}

        {/* Hành động */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Link to="/products" className="btn btn-primary btn-lg">
            <VeloxIcon name="bag" />
            <span>Tiếp tục mua sắm</span>
          </Link>
          <Link to="/" className="btn btn-secondary btn-lg">
            <span>Về trang chủ</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
