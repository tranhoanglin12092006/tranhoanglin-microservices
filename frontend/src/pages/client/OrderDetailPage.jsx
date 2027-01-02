import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { orderService } from "../../services/orderService";
import { productService } from "../../services/productService";
import { paymentService } from "../../services/paymentService";
import { shippingService } from "../../services/shippingService";
import { formatCurrency, parseImageMeta } from "../../components/ProductCard";
import { readStoredUser } from "../../components/velox/VeloxAuthModal";
import VeloxFitImg from "../../components/velox/VeloxFitImg";
import VeloxIcon from "../../components/velox/VeloxIcons";

const STATUS_META = {
  PENDING: { label: "Chờ xác nhận", tone: "warn", step: 1, desc: "Đơn hàng đã được ghi nhận và đang chờ cửa hàng xác nhận." },
  CONFIRMED: { label: "Đã xác nhận", tone: "info", step: 2, desc: "Cửa hàng đã xác nhận đơn và đang chuẩn bị đóng gói." },
  PAID: { label: "Đã thanh toán", tone: "info", step: 2, desc: "Thanh toán đã hoàn tất, đơn hàng đang chờ giao." },
  SHIPPING: { label: "Đang giao hàng", tone: "info", step: 3, desc: "Đơn hàng đang trên đường giao đến địa chỉ của bạn." },
  COMPLETED: { label: "Hoàn thành", tone: "ok", step: 4, desc: "Đơn hàng đã giao thành công. Cảm ơn bạn đã tin chọn VÉLOX STUDIO!" },
  DELIVERED: { label: "Đã giao hàng", tone: "ok", step: 4, desc: "Đơn hàng đã được giao thành công." },
  CANCELLED: { label: "Đã hủy", tone: "bad", step: 0, desc: "Đơn hàng này đã bị hủy." },
};

const TIMELINE_STEPS = [
  { key: 1, label: "Đặt hàng", sub: "Ghi nhận đơn" },
  { key: 2, label: "Xác nhận", sub: "Đóng gói chuẩn bị" },
  { key: 3, label: "Đang giao", sub: "Đơn vị vận chuyển" },
  { key: 4, label: "Hoàn tất", sub: "Giao thành công" },
];

function getStatusInfo(raw) {
  const key = String(raw || "PENDING").toUpperCase();
  return STATUS_META[key] || { label: raw || "Đang xử lý", tone: "info", step: 1, desc: "" };
}

function formatDateTime(raw) {
  if (!raw) return "—";
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? String(raw) : d.toLocaleString("vi-VN");
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [user] = useState(readStoredUser);
  const userId = user?.id;

  const [order, setOrder] = useState(location.state?.order || null);
  const [productsMap, setProductsMap] = useState({});
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [invoiceInfo, setInvoiceInfo] = useState(null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [actionMsg, setActionMsg] = useState({ type: "", text: "" });
  const [carrierTracking, setCarrierTracking] = useState({ loading: false, carrier: "", code: "", data: null });

  // Chỉ cuộn lên đầu 1 lần duy nhất khi mở đơn hàng mới
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    if (!userId) {
      navigate("/login", {
        replace: true,
        state: { from: `/orders/${id}`, notice: "Vui lòng đăng nhập để xem chi tiết đơn hàng." },
      });
      return;
    }

    let mounted = true;
    const hasInitialOrder = Boolean(location.state?.order);
    async function load() {
      try {
        if (!hasInitialOrder) setLoading(true);
        setError("");
        const [orderRes, allProducts, allPayments, invoiceRes] = await Promise.all([
          orderService.getById(id),
          productService.getAll().catch(() => []),
          paymentService.getAll().catch(() => []),
          orderService.getInvoice(id).catch(() => null),
        ]);
        if (!mounted) return;
        if (orderRes) setOrder(orderRes);
        setInvoiceInfo(invoiceRes || null);
        if (Array.isArray(allPayments)) {
          const matches = allPayments.filter((p) => Number(p.orderId) === Number(id));
          const picked =
            matches.find((p) => String(p.status || "").toUpperCase() === "PAID") ||
            matches.sort((a, b) => Number(b.id) - Number(a.id))[0] ||
            null;
          setPaymentInfo(picked);
        }
        if (Array.isArray(allProducts)) {
          const map = {};
          allProducts.forEach((p) => {
            map[Number(p.id)] = p;
          });
          setProductsMap(map);
        }
      } catch (err) {
        if (mounted && !hasInitialOrder) {
          setError(err.response?.data?.message || `Không tìm thấy đơn hàng #${id}.`);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [id, userId, navigate]);

  // Tự động làm mới trạng thái đơn hàng mỗi 30 giây khi đơn chưa kết thúc
  useEffect(() => {
    const oid = order?.id;
    const st = String(order?.status || "").toUpperCase();
    if (!oid || st === "CANCELLED" || st === "DELIVERED" || st === "COMPLETED") return undefined;
    const timer = setInterval(() => {
      orderService
        .getById(oid)
        .then((fresh) => {
          if (fresh?.id) setOrder(fresh);
        })
        .catch(() => {});
    }, 30000);
    return () => clearInterval(timer);
  }, [order?.id, order?.status]);

  // Tải hành trình giao hàng live từ Goship / GHN
  useEffect(() => {
    const gsCode = order?.goshipOrderCode;
    const ghnCode = order?.ghnOrderCode;
    if (!gsCode && !ghnCode) {
      setCarrierTracking({ loading: false, carrier: "", code: "", data: null });
      return undefined;
    }
    let mounted = true;
    const carrier = gsCode ? "GOSHIP" : "GHN";
    const code = gsCode || ghnCode;
    setCarrierTracking({ loading: true, carrier, code, data: null });
    const req = gsCode
      ? shippingService.getGoshipTracking(gsCode)
      : shippingService.getGhnTracking(ghnCode);
    req
      .then((res) => {
        if (!mounted) return;
        const d = gsCode ? (Array.isArray(res?.data) ? res.data[0] : res?.data) : res?.data;
        setCarrierTracking({ loading: false, carrier, code, data: res?.ok && d ? d : null });
      })
      .catch(() => {
        if (mounted) setCarrierTracking({ loading: false, carrier, code, data: null });
      });
    return () => {
      mounted = false;
    };
  }, [order?.goshipOrderCode, order?.ghnOrderCode]);

  const items = useMemo(() => {
    if (Array.isArray(order?.items)) return order.items;
    if (Array.isArray(order?.orderItems)) return order.orderItems;
    return [];
  }, [order]);

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, it) => sum + Number(it.unitPrice ?? it.price ?? 0) * Number(it.quantity ?? it.qty ?? 1),
        0
      ),
    [items]
  );

  if (!user) return null;
  if (loading) return <div className="state-box">Đang tải chi tiết đơn hàng #{id}...</div>;
  if (error) {
    return (
      <div className="od-page">
        <div className="alert alert-error">{error}</div>
        <Link to="/profile?tab=orders" className="btn btn-outline btn-sm" style={{ alignSelf: "flex-start" }}>
          &larr; Quay lại lịch sử đơn hàng
        </Link>
      </div>
    );
  }
  if (!order) return null;

  const statusInfo = getStatusInfo(order.status);
  const orderCode = String(order.id).startsWith("VLX-") ? order.id : `#${order.id}`;
  const grandTotal = Number(order.totalAmount ?? order.total ?? subtotal);
  const discountDiff = subtotal > grandTotal ? subtotal - grandTotal : 0;
  const shipDiff = grandTotal > subtotal ? grandTotal - subtotal : 0;
  const progressPct = statusInfo.step <= 1 ? 0 : ((statusInfo.step - 1) / (TIMELINE_STEPS.length - 1)) * 100;

  const copyCode = () => {
    navigator.clipboard?.writeText(String(orderCode)).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const canCancel = String(order.status || "").toUpperCase() === "PENDING";

  async function handleCancelOrder() {
    if (!canCancel || cancelling) return;
    const ok = window.confirm(
      `Bạn có chắc muốn hủy đơn hàng ${orderCode}?\nSau khi hủy sẽ không thể khôi phục và số lượng tồn kho sẽ được hoàn lại.`
    );
    if (!ok) return;
    try {
      setCancelling(true);
      setActionMsg({ type: "", text: "" });
      const updated = await orderService.update(order.id, {
        customerName: order.customerName,
        shippingAddress: order.shippingAddress,
        phone: order.phone,
        status: "CANCELLED",
      });
      setOrder(updated);
      setActionMsg({
        type: "success",
        text: `Đã hủy đơn hàng ${orderCode} thành công. Tồn kho đã được hoàn lại.`,
      });
    } catch (err) {
      setActionMsg({
        type: "error",
        text: err.response?.data?.message || "Không thể hủy đơn hàng lúc này.",
      });
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="od-page">
      <div className="pd-topbar od-no-print">
        <Link to="/profile?tab=orders" className="btn btn-outline btn-sm">
          &larr; Quay lại lịch sử đơn hàng
        </Link>
        <nav className="pd-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Trang chủ</Link>
          <span>/</span>
          <Link to="/profile?tab=orders">Lịch sử đơn hàng</Link>
          <span>/</span>
          <strong className="mono">{orderCode}</strong>
        </nav>
      </div>

      {/* Hero header hóa đơn */}
      <section className="od-hero">
        <div className="od-hero-left">
          <div className="od-code-row">
            <span className="od-eyebrow">Chi tiết đơn hàng</span>
            <span className={`prof-status tone-${statusInfo.tone}`}>{statusInfo.label}</span>
          </div>
          <div className="od-title-row">
            <h1 className="mono">{orderCode}</h1>
            <button type="button" className="od-copy-btn od-no-print" onClick={copyCode}>
              <VeloxIcon name="copy" style={{ width: 13, height: 13 }} />
              <span>{copied ? "Đã sao chép" : "Sao chép mã"}</span>
            </button>
          </div>
          <p className="od-sub">
            Đặt lúc: <span className="mono">{formatDateTime(order.createdAt)}</span>
            {statusInfo.desc ? ` · ${statusInfo.desc}` : ""}
          </p>
        </div>

        <div className="od-hero-actions od-no-print">
          {canCancel && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ borderColor: "#fca5a5", color: "#b91c1c" }}
              onClick={handleCancelOrder}
              disabled={cancelling}
            >
              {cancelling ? "Đang hủy..." : "Hủy đơn hàng"}
            </button>
          )}
          <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
            In hóa đơn
          </button>
          <Link to="/products" className="btn btn-primary btn-sm">
            Tiếp tục mua sắm
          </Link>
        </div>
      </section>

      {actionMsg.text && (
        <div
          className={`auth-alert ${actionMsg.type === "error" ? "auth-alert-error" : "auth-alert-success"}`}
          style={
            actionMsg.type === "success"
              ? { background: "#f0fdf4", borderColor: "#bbf7d0", color: "#166534" }
              : undefined
          }
        >
          {actionMsg.text}
        </div>
      )}

      {/* Thanh tiến trình 4 bước */}
      {statusInfo.step > 0 ? (
        <section className="od-timeline-card" aria-label="Tiến trình giao hàng">
          <div className="od-timeline-track">
            <div className="od-timeline-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="od-timeline-grid">
            {TIMELINE_STEPS.map((st) => {
              const reached = statusInfo.step >= st.key;
              const current = statusInfo.step === st.key;
              return (
                <div
                  key={st.key}
                  className={`od-tstep${reached ? " reached" : ""}${current ? " current" : ""}`}
                >
                  <div className="od-tstep-dot">{reached ? "✓" : st.key}</div>
                  <strong>{st.label}</strong>
                  <span>{st.sub}</span>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="auth-alert auth-alert-error">
          Đơn hàng này đã bị hủy. Vui lòng liên hệ VÉLOX STUDIO nếu bạn cần hỗ trợ thêm.
        </div>
      )}

      {(order?.goshipOrderCode || order?.ghnOrderCode) && (
        <section
          className="od-card"
          style={{
            marginTop: 14,
            background: carrierTracking.carrier === "GOSHIP" ? "#f0f9ff" : "#f0fdf4",
            borderColor: carrierTracking.carrier === "GOSHIP" ? "#bae6fd" : "#bbf7d0",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
            <strong style={{ fontSize: 14 }}>
              Hành trình {order?.goshipOrderCode ? "Goship" : "GHN"} trực tiếp · Mã vận đơn:{" "}
              <span className="mono">{order?.goshipOrderCode || order?.ghnOrderCode}</span>
            </strong>
            {(carrierTracking.data?.status_text || carrierTracking.data?.status) && (
              <span
                style={{
                  padding: "2px 10px",
                  borderRadius: 999,
                  background: order?.goshipOrderCode ? "#0284c7" : "#16a34a",
                  color: "#fff",
                  fontSize: 11.5,
                  fontWeight: 700,
                }}
              >
                {carrierTracking.data.status_text || String(carrierTracking.data.status).toUpperCase()}
              </span>
            )}
          </div>
          {carrierTracking.loading ? (
            <div style={{ fontSize: 13, color: "#475569" }}>Đang tải hành trình từ hãng vận chuyển...</div>
          ) : carrierTracking.data ? (
            <div style={{ fontSize: 13, color: "#334155", display: "grid", gap: 4 }}>
              {carrierTracking.data.carrier_name && (
                <div>Đơn vị vận chuyển: <strong>{carrierTracking.data.carrier_name}</strong></div>
              )}
              {carrierTracking.data.expected_delivery_date && (
                <div>Dự kiến giao: <strong>{carrierTracking.data.expected_delivery_date}</strong></div>
              )}
              {Array.isArray(carrierTracking.data.history) && carrierTracking.data.history.length > 0 && (
                <div style={{ marginTop: 6, borderTop: "1px solid #bae6fd", paddingTop: 6, display: "grid", gap: 4 }}>
                  {carrierTracking.data.history.map((h, i) => (
                    <div key={i} style={{ fontSize: 12.5 }}>
                      • <strong>{h.status_text || h.status}</strong> {h.updated_at ? `— ${h.updated_at}` : ""}
                    </div>
                  ))}
                </div>
              )}
              {Array.isArray(carrierTracking.data.log) && carrierTracking.data.log.length > 0 && (
                <div style={{ marginTop: 6, borderTop: "1px solid #bbf7d0", paddingTop: 6, display: "grid", gap: 4 }}>
                  {carrierTracking.data.log.map((h, i) => (
                    <div key={i} style={{ fontSize: 12.5 }}>
                      • <strong>{String(h.status || "").toUpperCase()}</strong>{" "}
                      {h.updated_date ? `— ${new Date(h.updated_date).toLocaleString("vi-VN")}` : ""}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: "#475569" }}>
              Đơn đã được đẩy sang đơn vị vận chuyển. Hệ thống tự động cập nhật trạng thái mỗi 30 giây.
            </div>
          )}
        </section>
      )}

      {/* Bố cục 2 cột: Sản phẩm & Thông tin / Tổng tiền */}
      <div className="od-grid">
        <section className="od-card">
          <h2>
            Sản phẩm trong đơn (<span className="mono">{items.length}</span>)
          </h2>
          {items.length === 0 ? (
            <div className="prof-empty">Không có chi tiết sản phẩm trong đơn này.</div>
          ) : (
            <div className="od-items">
              {items.map((it, idx) => {
                const prod = productsMap[Number(it.productId)];
                const imgShoe = prod ? parseImageMeta(prod) : null;
                const name = it.productName || prod?.name || it.name || `Sản phẩm #${it.productId}`;
                const unitPrice = Number(it.unitPrice ?? it.price ?? prod?.price ?? 0);
                const qty = Number(it.quantity ?? it.qty ?? 1);
                return (
                  <div key={it.id ?? idx} className="od-item">
                    <Link
                      to={it.productId ? `/products/${it.productId}` : "/products"}
                      className="od-item-thumb"
                    >
                      {imgShoe?.type === "direct" ? (
                        <img src={imgShoe.url} alt={name} />
                      ) : imgShoe ? (
                        <div style={{ width: 64 }}>
                          <VeloxFitImg shoe={imgShoe} width={1200} />
                        </div>
                      ) : (
                        <VeloxIcon name="bag" />
                      )}
                    </Link>
                    <div className="od-item-info">
                      <Link
                        to={it.productId ? `/products/${it.productId}` : "/products"}
                        className="od-item-name"
                      >
                        {name}
                      </Link>
                      <div className="od-item-meta">
                        {prod?.colorName && <span>{prod.colorName}</span>}
                        {it.size && <span>Size EU {it.size}</span>}
                        <span className="mono">
                          {formatCurrency(unitPrice)} × {qty}
                        </span>
                      </div>
                    </div>
                    <div className="od-item-total mono">{formatCurrency(unitPrice * qty)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <aside className="od-side">
          <section className="od-card">
            <h2>Thông tin giao hàng</h2>
            <div className="od-info-list">
              <div>
                <span>Người nhận</span>
                <strong>{order.customerName || user.fullName || "—"}</strong>
              </div>
              <div>
                <span>Số điện thoại</span>
                <strong className="mono">{order.phone || order.shippingPhone || user.phone || "—"}</strong>
              </div>
              <div>
                <span>Địa chỉ giao hàng</span>
                <strong>{order.shippingAddress || order.address || "—"}</strong>
              </div>
              <div>
                <span>Phương thức thanh toán</span>
                <strong>
                  {(() => {
                    const code = String(paymentInfo?.paymentMethodCode || order.paymentMethod || "").toUpperCase();
                    if (code === "SEPAY") return "SePay (VietQR / Ngân hàng)";
                    if (code === "VNPAY") return "VNPay (ATM / QR / Thẻ nội địa)";
                    if (code === "MOMO") return "Ví điện tử MoMo";
                    if (code === "BANK_TRANSFER") return "Chuyển khoản ngân hàng";
                    return paymentInfo?.paymentMethodName || order.paymentMethod || "COD (Thanh toán khi nhận hàng)";
                  })()}
                  {paymentInfo?.status && (
                    <span
                      style={{
                        marginLeft: 8,
                        fontSize: 11,
                        padding: "2px 8px",
                        borderRadius: 999,
                        fontWeight: 600,
                        background: String(paymentInfo.status).toUpperCase() === "PAID" ? "#dcfce7" : "#fef3c7",
                        color: String(paymentInfo.status).toUpperCase() === "PAID" ? "#15803d" : "#92400e",
                      }}
                    >
                      {String(paymentInfo.status).toUpperCase() === "PAID"
                        ? "Đã thanh toán"
                        : String(paymentInfo.status).toUpperCase() === "CANCELLED"
                          ? "Đã hủy"
                          : String(paymentInfo.status).toUpperCase() === "FAILED"
                            ? "Thất bại"
                            : "Chờ thanh toán"}
                    </span>
                  )}
                </strong>
                {paymentInfo?.transactionCode && (
                  <div className="mono" style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                    Mã GD: {paymentInfo.transactionCode}
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="od-card">
            <h2>Tóm tắt thanh toán</h2>
            <div className="od-summary-list">
              <div>
                <span>Tạm tính ({items.reduce((s, x) => s + Number(x.quantity ?? x.qty ?? 1), 0)} sản phẩm)</span>
                <span className="mono">{formatCurrency(subtotal)}</span>
              </div>
              <div>
                <span>Phí vận chuyển</span>
                <span className="mono">{shipDiff > 0 ? formatCurrency(shipDiff) : "Miễn phí"}</span>
              </div>
              {discountDiff > 0 && (
                <div className="co-disc">
                  <span>Giảm giá / Voucher</span>
                  <span className="mono">−{formatCurrency(discountDiff)}</span>
                </div>
              )}
              <div className="od-grand">
                <span>Tổng thanh toán</span>
                <strong className="mono">{formatCurrency(grandTotal)}</strong>
              </div>
            </div>
          </section>

          {invoiceInfo && invoiceInfo.status === "ISSUED" && (
            <section className="od-card od-no-print" style={{ borderColor: "#bbf7d0", background: "#f0fdf4" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <h2 style={{ margin: 0, fontSize: 15, color: "#14532d" }}>Hóa đơn điện tử (GTGT)</h2>
                <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: "#dcfce7", color: "#166534" }}>
                  Đã phát hành
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "#1e293b", marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#475569" }}>Ký hiệu / Số HĐ</span>
                  <strong className="mono">{invoiceInfo.invSeries} · {invoiceInfo.invNo}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#475569" }}>Mã tra cứu</span>
                  <strong className="mono">{invoiceInfo.transactionId}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#475569" }}>Thuế VAT ({invoiceInfo.vatRate}%)</span>
                  <strong className="mono">{formatCurrency(invoiceInfo.vatAmount)}</strong>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <a
                  href={orderService.getInvoiceHtmlUrl(order.id)}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    flex: 1,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "9px 12px",
                    borderRadius: 8,
                    background: "#15803d",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 600,
                    textDecoration: "none",
                    border: "1px solid #15803d",
                  }}
                >
                  Xem / In PDF hóa đơn
                </a>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
