import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { orderService } from "../../services/orderService";
import { paymentService } from "../../services/paymentService";
import { promotionService } from "../../services/promotionService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import { readStoredUser } from "../../components/velox/VeloxAuthModal";
import { formatCurrency, parseImageMeta } from "../../components/ProductCard";
import { saveHomeCart, saveProductsCart } from "../../utils/cartStorage";
import { clearVariantsCache } from "../../utils/variantsCache";
import VeloxFitImg from "../../components/velox/VeloxFitImg";
import VeloxIcon from "../../components/velox/VeloxIcons";

const FREE_SHIP_THRESHOLD = 3000000;

export default function CheckoutPage({ cartItems = [], onClearCart }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user] = useState(readStoredUser);
  const userId = user?.id;

  const [form, setForm] = useState({
    customerName: user?.fullName || "",
    phone: user?.phone || "",
    email: user?.email || "",
    shippingAddress: user?.address || "",
    note: "",
  });
  const [shipMethod, setShipMethod] = useState("standard"); // "standard" | "express"
  const [payMethod, setPayMethod] = useState("COD"); // "COD" | "VNPAY" | "MOMO"
  const [vouchers, setVouchers] = useState([]);
  const [promoInput, setPromoInput] = useState(location.state?.voucherCode || "");
  const [promoApplied, setPromoApplied] = useState("");
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoMsg, setPromoMsg] = useState({ type: "", text: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!userId) {
      navigate("/login", {
        replace: true,
        state: { from: "/checkout", notice: "Vui lòng đăng nhập để tiến hành thanh toán." },
      });
    }
  }, [userId, navigate]);

  // Tải danh sách voucher thật từ Promotion Service (:8087)
  useEffect(() => {
    promotionService
      .getAll()
      .then((list) => {
        if (Array.isArray(list)) {
          setVouchers(list.filter((v) => v.active !== false));
        }
      })
      .catch(() => {});
  }, []);

  // Tự động áp dụng mã voucher chuyển sang từ Drawer Giỏ hàng
  useEffect(() => {
    const incoming = location.state?.voucherCode;
    const sub = cartItems.reduce(
      (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1),
      0
    );
    if (!incoming || sub <= 0 || promoApplied) return;
    promotionService
      .apply({ code: String(incoming).trim().toUpperCase(), orderAmount: sub })
      .then((res) => {
        setPromoApplied(res.code || incoming);
        setPromoInput(res.code || incoming);
        setPromoDiscount(Number(res.discountAmount || 0));
        setPromoMsg({
          type: "success",
          text: `Đã tự động áp dụng mã ${res.code || incoming} (−${formatCurrency(res.discountAmount || 0)}).`,
        });
      })
      .catch(() => {});
  }, [location.state?.voucherCode]);

  const { subtotal, shipFee, discount, total, totalQty } = useMemo(() => {
    const sub = cartItems.reduce(
      (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1),
      0
    );
    const qty = cartItems.reduce((sum, it) => sum + Number(it.quantity || 1), 0);
    const ship =
      sub === 0 ? 0 : shipMethod === "express" ? 35000 : sub >= FREE_SHIP_THRESHOLD ? 0 : 30000;
    const disc = promoApplied ? Math.min(sub, Number(promoDiscount || 0)) : 0;
    return {
      subtotal: sub,
      shipFee: ship,
      discount: disc,
      total: Math.max(0, sub + ship - disc),
      totalQty: qty,
    };
  }, [cartItems, shipMethod, promoApplied, promoDiscount]);

  const applyPromo = async (codeRaw) => {
    const code = String(codeRaw ?? promoInput).trim().toUpperCase();
    if (!code) {
      setPromoApplied("");
      setPromoDiscount(0);
      setPromoMsg({ type: "", text: "" });
      return;
    }
    if (subtotal <= 0) {
      setPromoMsg({ type: "error", text: "Giỏ hàng đang trống." });
      return;
    }
    try {
      const res = await promotionService.apply({ code, orderAmount: subtotal });
      setPromoApplied(res.code || code);
      setPromoInput(res.code || code);
      setPromoDiscount(Number(res.discountAmount || 0));
      setPromoMsg({
        type: "success",
        text: `Đã áp dụng mã ${res.code || code} (−${formatCurrency(res.discountAmount || 0)}).`,
      });
    } catch (err) {
      setPromoApplied("");
      setPromoDiscount(0);
      setPromoMsg({
        type: "error",
        text: extractErrorMessage(err, "Mã voucher không hợp lệ hoặc chưa đủ điều kiện."),
      });
    }
  };

  async function handleSubmitOrder(e) {
    e.preventDefault();
    if (!user) {
      navigate("/login", {
        state: { from: "/checkout", notice: "Vui lòng đăng nhập để đặt hàng." },
      });
      return;
    }
    if (cartItems.length === 0) {
      setError("Giỏ hàng đang trống. Vui lòng thêm sản phẩm trước khi thanh toán.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const payload = {
        customerId: user.id,
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        shippingAddress: form.shippingAddress.trim(),
        paymentMethod: payMethod,
        shippingMethod: shipMethod === "express" ? "Hỏa tốc 2H nội thành" : "Tiêu chuẩn (2–3 ngày)",
        note: form.note.trim() || undefined,
        promoCode: promoApplied || undefined,
        items: cartItems.map((it) => ({
          productId: Number(it.id),
          quantity: Number(it.quantity || 1),
          size: it.size != null && String(it.size).trim() !== "" ? String(it.size).trim() : undefined,
        })),
      };

      const result = await orderService.create(payload);

      // Xóa sạch giỏ hàng dùng chung (và cả cache trang chủ + tồn kho biến thể size) sau khi tạo đơn
      onClearCart?.();
      saveProductsCart(user, [], true);
      saveHomeCart(user, [], []);
      clearVariantsCache();

      // Nếu chọn thanh toán online VNPAY: tạo link VNPay Sandbox & chuyển hướng
      if (payMethod === "VNPAY") {
        const payRes = await paymentService.createVnpayPayment({
          orderId: result.id,
          amount: Number(result?.totalAmount ?? total),
          orderInfo: `Thanh toan don hang ${result.id}`,
        });
        if (payRes?.paymentUrl) {
          window.location.href = payRes.paymentUrl;
          return;
        }
        throw new Error("Không nhận được đường dẫn thanh toán từ VNPay.");
      }

      navigate("/order-success", {
        replace: true,
        state: {
          order: {
            ...result,
            customerName: result?.customerName || form.customerName.trim(),
            shippingPhone: form.phone.trim(),
            shippingAddress: result?.shippingAddress || form.shippingAddress.trim(),
            paymentMethod: result?.paymentMethod || payMethod,
            shippingMethod: payload.shippingMethod,
            shippingFee: shipFee,
            discountAmount: discount,
            totalAmount: result?.totalAmount ?? total,
            orderItems:
              Array.isArray(result?.orderItems) && result.orderItems.length > 0
                ? result.orderItems
                : cartItems.map((it) => ({
                    productId: it.id,
                    productName: it.name,
                    quantity: it.quantity,
                    unitPrice: it.price,
                    size: it.size,
                  })),
          },
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể đặt hàng! Vui lòng kiểm tra Order Service (:8082) và SQL Server."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) return null;

  return (
    <div className="co-page">
      <div className="pd-topbar">
        <Link to="/products" className="btn btn-outline btn-sm">
          &larr; Tiếp tục mua sắm
        </Link>
        <div className="co-steps" aria-label="Tiến trình đặt hàng">
          <span className="co-step done">1. Giỏ hàng</span>
          <span className="co-step-sep">/</span>
          <span className="co-step active">2. Thanh toán</span>
          <span className="co-step-sep">/</span>
          <span className="co-step">3. Hoàn tất</span>
        </div>
      </div>

      <div className="co-head">
        <h1>Thanh toán đơn hàng</h1>
        <p>Hoàn tất thông tin giao hàng và phương thức thanh toán để xác nhận đơn.</p>
      </div>

      {cartItems.length === 0 ? (
        <div className="prof-empty">
          <p>Giỏ hàng của bạn đang trống.</p>
          <Link to="/products" className="btn btn-primary btn-sm">
            Khám phá sản phẩm
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmitOrder} className="co-grid">
          {/* Cột trái: Thông tin giao hàng, Vận chuyển, Thanh toán */}
          <div className="co-left">
            {error && <div className="auth-alert auth-alert-error">{error}</div>}

            <section className="co-card">
              <h2>
                <span className="co-sec-num">01</span>
                Thông tin người nhận
              </h2>
              <div className="ct-row-2">
                <div className="auth-field">
                  <label htmlFor="coName">Họ và tên *</label>
                  <input
                    id="coName"
                    type="text"
                    required
                    value={form.customerName}
                    onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
                    placeholder="Nguyễn Văn A"
                  />
                </div>
                <div className="auth-field">
                  <label htmlFor="coPhone">Số điện thoại *</label>
                  <input
                    id="coPhone"
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="0912345678"
                  />
                </div>
              </div>
              <div className="auth-field">
                <label htmlFor="coEmail">Email nhận thông báo</label>
                <input
                  id="coEmail"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="name@example.com"
                />
              </div>
              <div className="auth-field">
                <label htmlFor="coAddr">Địa chỉ giao hàng *</label>
                <input
                  id="coAddr"
                  type="text"
                  required
                  value={form.shippingAddress}
                  onChange={(e) => setForm((p) => ({ ...p, shippingAddress: e.target.value }))}
                  placeholder="VD: 88 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP.HCM"
                />
              </div>
              <div className="auth-field">
                <label htmlFor="coNote">Ghi chú đơn hàng (tùy chọn)</label>
                <textarea
                  id="coNote"
                  rows="2"
                  className="ct-textarea"
                  value={form.note}
                  onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                  placeholder="VD: Giao giờ hành chính, gọi trước khi giao..."
                />
              </div>
            </section>

            <section className="co-card">
              <h2>
                <span className="co-sec-num">02</span>
                Phương thức vận chuyển
              </h2>
              <div className="co-option-grid">
                <button
                  type="button"
                  className={`co-option${shipMethod === "standard" ? " active" : ""}`}
                  onClick={() => setShipMethod("standard")}
                >
                  <div>
                    <strong>Tiêu chuẩn (2–3 ngày)</strong>
                    <span>
                      {subtotal >= FREE_SHIP_THRESHOLD
                        ? "Đơn từ 3.000.000₫ được miễn phí"
                        : "Phí giao hàng 30.000₫"}
                    </span>
                  </div>
                  <span className="mono co-option-price">
                    {subtotal >= FREE_SHIP_THRESHOLD ? "Miễn phí" : "30.000₫"}
                  </span>
                </button>
                <button
                  type="button"
                  className={`co-option${shipMethod === "express" ? " active" : ""}`}
                  onClick={() => setShipMethod("express")}
                >
                  <div>
                    <strong>Hỏa tốc 2H nội thành</strong>
                    <span>Áp dụng TP.HCM, Hà Nội &amp; Đà Nẵng</span>
                  </div>
                  <span className="mono co-option-price">+35.000₫</span>
                </button>
              </div>
            </section>

            <section className="co-card">
              <h2>
                <span className="co-sec-num">03</span>
                Phương thức thanh toán
              </h2>
              <div className="co-pay-grid">
                {[
                  { key: "COD", title: "COD", desc: "Thanh toán khi nhận hàng" },
                  { key: "VNPAY", title: "VNPAY", desc: "ATM / QR / Thẻ nội địa (Sandbox)" },
                  { key: "MOMO", title: "MoMo", desc: "Ví điện tử MoMo" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`co-pay-opt${payMethod === opt.key ? " active" : ""}`}
                    onClick={() => setPayMethod(opt.key)}
                  >
                    <strong>{opt.title}</strong>
                    <span>{opt.desc}</span>
                  </button>
                ))}
              </div>
              {payMethod === "VNPAY" && (
                <div
                  style={{
                    marginTop: 12,
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    color: "#1e3a8a",
                    fontSize: 12.5,
                    lineHeight: 1.5,
                  }}
                >
                  <strong>Cổng thanh toán VNPay Sandbox:</strong> Sau khi bấm{" "}
                  <em>Thanh toán qua VNPay</em>, bạn sẽ được chuyển sang trang VNPay.
                  Thẻ test: Ngân hàng <strong>NCB</strong> · Số thẻ{" "}
                  <span className="mono">9704198526191432198</span> · Tên{" "}
                  <strong>NGUYEN VAN A</strong> · Ngày PH <strong>07/15</strong> · OTP{" "}
                  <strong>123456</strong>.
                </div>
              )}
            </section>
          </div>

          {/* Cột phải: Tóm tắt đơn hàng */}
          <aside className="co-summary">
            <h2>
              Đơn hàng của bạn (<span className="mono">{totalQty}</span>)
            </h2>

            <div className="co-items">
              {cartItems.map((it) => {
                const imgShoe = parseImageMeta(it);
                return (
                  <div key={it.id} className="co-item">
                    <div className="co-item-thumb">
                      {imgShoe?.type === "direct" ? (
                        <img src={imgShoe.url} alt={it.name} />
                      ) : imgShoe ? (
                        <div style={{ width: 52 }}>
                          <VeloxFitImg shoe={imgShoe} width={1200} />
                        </div>
                      ) : (
                        <VeloxIcon name="bag" />
                      )}
                    </div>
                    <div className="co-item-meta">
                      <strong>{it.name}</strong>
                      <span>
                        {it.colorName ? `${it.colorName} · ` : ""}
                        {it.size ? `EU ${it.size} · ` : ""}SL: {it.quantity}
                      </span>
                    </div>
                    <span className="mono co-item-price">
                      {formatCurrency(Number(it.price || 0) * Number(it.quantity || 1))}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Mã giảm giá thật từ Promotion Service (:8087) */}
            <div className="co-promo">
              {vouchers.length > 0 && (
                <div className="co-promo-quick">
                  <span>Áp nhanh:</span>
                  {vouchers.slice(0, 4).map((v) => {
                    const lbl =
                      v.discountType === "PERCENT"
                        ? `-${Number(v.discountValue)}%`
                        : `-${Math.round(Number(v.discountValue) / 1000)}K`;
                    return (
                      <button key={v.id} type="button" onClick={() => applyPromo(v.code)}>
                        {v.code} ({lbl})
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="co-promo-row">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Nhập mã giảm giá"
                />
                <button type="button" className="btn btn-outline btn-sm" onClick={() => applyPromo()}>
                  Áp dụng
                </button>
              </div>
              {promoMsg.text && (
                <div className={`co-promo-msg ${promoMsg.type}`}>{promoMsg.text}</div>
              )}
            </div>

            <div className="co-totals">
              <div>
                <span>Tạm tính</span>
                <span className="mono">{formatCurrency(subtotal)}</span>
              </div>
              <div>
                <span>Phí vận chuyển</span>
                <span className="mono">{shipFee === 0 ? "Miễn phí" : formatCurrency(shipFee)}</span>
              </div>
              {discount > 0 && (
                <div className="co-disc">
                  <span>Giảm giá ({promoApplied})</span>
                  <span className="mono">−{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="co-grand">
                <span>Tổng thanh toán</span>
                <strong className="mono">{formatCurrency(total)}</strong>
              </div>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={submitting}>
              {submitting
                ? payMethod === "VNPAY"
                  ? "Đang chuyển sang VNPay..."
                  : "Đang xử lý đơn hàng..."
                : payMethod === "VNPAY"
                  ? "Thanh toán qua VNPay"
                  : "Xác nhận đặt hàng"}
            </button>
            <p className="co-secure-note">
              Đơn hàng được xác thực &amp; lưu trữ trực tiếp qua Order Service (:8082).
            </p>
          </aside>
        </form>
      )}
    </div>
  );
}
