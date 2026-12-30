import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { orderService } from "../../services/orderService";
import { cartService } from "../../services/cartService";
import { paymentService } from "../../services/paymentService";
import { promotionService } from "../../services/promotionService";
import { shippingService } from "../../services/shippingService";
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
  const [carriers, setCarriers] = useState([]);
  const [selectedCarrier, setSelectedCarrier] = useState("GHN");
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [wards, setWards] = useState([]);
  const [selectedProvince, setSelectedProvince] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedWard, setSelectedWard] = useState("");
  const [ghnLiveFee, setGhnLiveFee] = useState(null);
  const [ghnFeeLoading, setGhnFeeLoading] = useState(false);
  const [goshipCities, setGoshipCities] = useState([]);
  const [goshipRates, setGoshipRates] = useState([]);
  const [goshipLoading, setGoshipLoading] = useState(false);
  const [selectedGoshipRate, setSelectedGoshipRate] = useState(null);
  const [payMethod, setPayMethod] = useState("COD"); // "COD" | "SEPAY" | "VNPAY" | "VNPAY_NCB" | "MOMO"
  const [sepayMethod, setSepayMethod] = useState("BANK_TRANSFER"); // "BANK_TRANSFER" | "NAPAS_BANK_TRANSFER" | "CARD"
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

  // Tải danh sách 6 hãng vận chuyển & 63 tỉnh/thành thật từ GHN API (:8082)
  useEffect(() => {
    shippingService
      .getCarriers()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setCarriers(list);
      })
      .catch(() => {});
    shippingService
      .getGhnProvinces()
      .then((res) => {
        if (res?.ok && Array.isArray(res.data)) {
          setProvinces(
            res.data.slice().sort((a, b) => String(a.ProvinceName).localeCompare(String(b.ProvinceName), "vi"))
          );
        }
      })
      .catch(() => {});
    shippingService
      .getGoshipCities()
      .then((res) => {
        if (res?.ok && Array.isArray(res.data)) setGoshipCities(res.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedProvince) {
      setDistricts([]);
      setSelectedDistrict("");
      setWards([]);
      setSelectedWard("");
      setGhnLiveFee(null);
      return;
    }
    shippingService
      .getGhnDistricts(selectedProvince)
      .then((res) => {
        setDistricts(res?.ok && Array.isArray(res.data) ? res.data : []);
        setSelectedDistrict("");
        setWards([]);
        setSelectedWard("");
        setGhnLiveFee(null);
      })
      .catch(() => setDistricts([]));
  }, [selectedProvince]);

  useEffect(() => {
    if (!selectedDistrict) {
      setWards([]);
      setSelectedWard("");
      setGhnLiveFee(null);
      return;
    }
    shippingService
      .getGhnWards(selectedDistrict)
      .then((res) => {
        setWards(res?.ok && Array.isArray(res.data) ? res.data : []);
        setSelectedWard("");
        setGhnLiveFee(null);
      })
      .catch(() => setWards([]));
  }, [selectedDistrict]);

  useEffect(() => {
    if (selectedCarrier !== "GHN" || !selectedDistrict || !selectedWard) {
      setGhnLiveFee(null);
      return;
    }
    const qty = cartItems.reduce((s, it) => s + Number(it.quantity || 1), 0);
    const sub = cartItems.reduce((s, it) => s + Number(it.price || 0) * Number(it.quantity || 1), 0);
    setGhnFeeLoading(true);
    shippingService
      .calculateGhnFee({
        toDistrictId: Number(selectedDistrict),
        toWardCode: String(selectedWard),
        weight: Math.max(500, qty * 800),
        insuranceValue: Math.min(5000000, Math.round(sub)),
      })
      .then((res) => {
        if (res?.ok && res.data?.total != null) {
          setGhnLiveFee(Number(res.data.total));
        } else {
          setGhnLiveFee(null);
        }
      })
      .catch(() => setGhnLiveFee(null))
      .finally(() => setGhnFeeLoading(false));
  }, [selectedCarrier, selectedDistrict, selectedWard, cartItems]);

  // Tự động lấy báo giá đa hãng thời gian thực từ Goship API khi chọn Tỉnh/Huyện
  useEffect(() => {
    if (!selectedProvince || !selectedDistrict || goshipCities.length === 0) {
      setGoshipRates([]);
      setSelectedGoshipRate(null);
      return;
    }
    const provObj = provinces.find((p) => String(p.ProvinceID) === String(selectedProvince));
    const distObj = districts.find((d) => String(d.DistrictID) === String(selectedDistrict));
    if (!provObj || !distObj) return;

    const norm = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/^(tỉnh|thành phố|tp\.?|quận|huyện|thị xã|tx\.?)\s+/i, "")
        .trim();

    const gCity = goshipCities.find(
      (c) => norm(c.name) === norm(provObj.ProvinceName) || norm(c.name).includes(norm(provObj.ProvinceName)) || norm(provObj.ProvinceName).includes(norm(c.name))
    );
    if (!gCity) return;

    let mounted = true;
    setGoshipLoading(true);
    shippingService
      .getGoshipDistricts(gCity.id)
      .then(async (dRes) => {
        if (!mounted || !dRes?.ok || !Array.isArray(dRes.data) || dRes.data.length === 0) return;
        const gDist =
          dRes.data.find((d) => norm(d.name) === norm(distObj.DistrictName)) ||
          dRes.data.find((d) => norm(d.name).includes(norm(distObj.DistrictName)) || norm(distObj.DistrictName).includes(norm(d.name))) ||
          dRes.data[0];
        const qty = cartItems.reduce((s, it) => s + Number(it.quantity || 1), 0);
        const sub = cartItems.reduce((s, it) => s + Number(it.price || 0) * Number(it.quantity || 1), 0);
        const rRes = await shippingService.getGoshipRates({
          fromCity: "700000",
          fromDistrict: "700100",
          toCity: String(gCity.id),
          toDistrict: String(gDist.id),
          weight: Math.max(500, qty * 800),
          cod: Math.round(sub),
          amount: Math.round(sub),
          width: 22,
          height: 12,
          length: 32,
        });
        if (!mounted) return;
        if (rRes?.ok && Array.isArray(rRes.data)) {
          const sorted = rRes.data
            .slice()
            .sort((a, b) => Number(a.total_fee || 0) - Number(b.total_fee || 0));
          setGoshipRates(sorted);
        } else {
          setGoshipRates([]);
        }
      })
      .catch(() => {
        if (mounted) setGoshipRates([]);
      })
      .finally(() => {
        if (mounted) setGoshipLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [selectedProvince, selectedDistrict, goshipCities, provinces, districts, cartItems]);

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
    const activeCarrier = carriers.find((c) => c.code === selectedCarrier);
    let ship = 0;
    if (sub > 0) {
      if (shipMethod === "express") {
        ship = 35000;
      } else if (selectedGoshipRate?.total_fee != null) {
        ship = Number(selectedGoshipRate.total_fee);
      } else if (selectedCarrier === "GHN" && ghnLiveFee != null) {
        ship = ghnLiveFee;
      } else if (sub >= FREE_SHIP_THRESHOLD) {
        ship = 0;
      } else {
        ship = activeCarrier?.finalFee != null ? Number(activeCarrier.finalFee) : 30000;
      }
    }
    const disc = promoApplied ? Math.min(sub, Number(promoDiscount || 0)) : 0;
    return {
      subtotal: sub,
      shipFee: ship,
      discount: disc,
      total: Math.max(0, sub + ship - disc),
      totalQty: qty,
    };
  }, [cartItems, shipMethod, carriers, selectedCarrier, ghnLiveFee, selectedGoshipRate, promoApplied, promoDiscount]);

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

      const provObj = provinces.find((p) => String(p.ProvinceID) === String(selectedProvince));
      const distObj = districts.find((d) => String(d.DistrictID) === String(selectedDistrict));
      const wardObj = wards.find((w) => String(w.WardCode) === String(selectedWard));
      const baseAddr = form.shippingAddress.trim();
      const addrParts = [baseAddr];
      if (wardObj?.WardName && !baseAddr.toLowerCase().includes(wardObj.WardName.toLowerCase())) {
        addrParts.push(wardObj.WardName);
      }
      if (distObj?.DistrictName && !baseAddr.toLowerCase().includes(distObj.DistrictName.toLowerCase())) {
        addrParts.push(distObj.DistrictName);
      }
      if (provObj?.ProvinceName && !baseAddr.toLowerCase().includes(provObj.ProvinceName.toLowerCase())) {
        addrParts.push(provObj.ProvinceName);
      }
      const fullShippingAddress = addrParts.join(", ");

      const payload = {
        customerId: user.id,
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        shippingAddress: fullShippingAddress,
        paymentMethod: payMethod,
        shippingMethod: shipMethod === "express" ? "Hỏa tốc 2H nội thành" : `Giao hàng qua ${selectedCarrier}`,
        note: form.note.trim() || undefined,
        promoCode: promoApplied || undefined,
        items: cartItems.map((it) => ({
          productId: Number(it.id),
          quantity: Number(it.quantity || 1),
          size: it.size != null && String(it.size).trim() !== "" ? String(it.size).trim() : undefined,
          color: (it.color || it.colorName) ? String(it.color || it.colorName).trim() : undefined,
        })),
      };

      const result = await orderService.create(payload);

      // Xóa sạch giỏ hàng dùng chung + DB cart_items (và cả cache trang chủ + tồn kho biến thể size) sau khi tạo đơn
      try {
        const backendCart = await cartService.getOrCreateCart(user.id).catch(() => null);
        const detail = backendCart?.id ? await cartService.getById(backendCart.id).catch(() => backendCart) : null;
        const bcItems = Array.isArray(detail?.items)
          ? detail.items
          : Array.isArray(detail?.cartItems)
            ? detail.cartItems
            : [];
        if (bcItems.length > 0) {
          await Promise.allSettled(bcItems.map((ci) => cartService.removeItem(ci.id)));
        }
      } catch {
        // không chặn luồng đặt hàng nếu dọn giỏ DB tạm lỗi
      }
      onClearCart?.();
      saveProductsCart(user, [], true);
      saveHomeCart(user, [], []);
      clearVariantsCache();

      // Nếu chọn thanh toán online VNPAY hoặc thẻ ATM NCB (qua VNPay Sandbox): tạo link & chuyển hướng
      if (payMethod === "VNPAY" || payMethod === "VNPAY_NCB") {
        const payRes = await paymentService.createVnpayPayment({
          orderId: result.id,
          amount: Number(result?.totalAmount ?? total),
          orderInfo: `Thanh toan don hang ${result.id}`,
          bankCode: payMethod === "VNPAY_NCB" ? "NCB" : undefined,
        });
        if (payRes?.paymentUrl) {
          window.location.href = payRes.paymentUrl;
          return;
        }
        throw new Error("Không nhận được đường dẫn thanh toán từ VNPay.");
      }

      // Nếu chọn thanh toán online SEPAY: tạo form POST kèm chữ ký HMAC-SHA256 & tự động gửi sang SePay Sandbox
      if (payMethod === "SEPAY") {
        const payRes = await paymentService.createSepayPayment({
          orderId: result.id,
          amount: Number(result?.totalAmount ?? total),
          orderDescription: `Thanh toan don hang #${result.id}`,
          paymentMethod: sepayMethod,
        });
        if (payRes?.checkoutUrl && payRes?.fields) {
          const formEl = document.createElement("form");
          formEl.method = "POST";
          formEl.action = payRes.checkoutUrl;
          Object.entries(payRes.fields).forEach(([k, v]) => {
            const input = document.createElement("input");
            input.type = "hidden";
            input.name = k;
            input.value = String(v);
            formEl.appendChild(input);
          });
          document.body.appendChild(formEl);
          formEl.submit();
          return;
        }
        throw new Error("Không nhận được dữ liệu form thanh toán từ SePay.");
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
                Đơn vị vận chuyển &amp; tính phí ship thật (GHN)
              </h2>

              <div className="ct-row-2" style={{ gridTemplateColumns: "1fr 1fr 1fr", marginBottom: 14 }}>
                <div className="auth-field" style={{ marginBottom: 0 }}>
                  <label htmlFor="ghnProv">Tỉnh / Thành phố (GHN)</label>
                  <select
                    id="ghnProv"
                    value={selectedProvince}
                    onChange={(e) => setSelectedProvince(e.target.value)}
                    style={{ width: "100%", padding: "9px 10px", borderRadius: 10, border: "1px solid #d4d4d8", fontSize: 13 }}
                  >
                    <option value="">-- Chọn tỉnh/thành --</option>
                    {provinces.map((p) => (
                      <option key={p.ProvinceID} value={p.ProvinceID}>
                        {p.ProvinceName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="auth-field" style={{ marginBottom: 0 }}>
                  <label htmlFor="ghnDist">Quận / Huyện</label>
                  <select
                    id="ghnDist"
                    value={selectedDistrict}
                    disabled={!selectedProvince}
                    onChange={(e) => setSelectedDistrict(e.target.value)}
                    style={{ width: "100%", padding: "9px 10px", borderRadius: 10, border: "1px solid #d4d4d8", fontSize: 13 }}
                  >
                    <option value="">-- Chọn quận/huyện --</option>
                    {districts.map((d) => (
                      <option key={d.DistrictID} value={d.DistrictID}>
                        {d.DistrictName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="auth-field" style={{ marginBottom: 0 }}>
                  <label htmlFor="ghnWard">Phường / Xã</label>
                  <select
                    id="ghnWard"
                    value={selectedWard}
                    disabled={!selectedDistrict}
                    onChange={(e) => setSelectedWard(e.target.value)}
                    style={{ width: "100%", padding: "9px 10px", borderRadius: 10, border: "1px solid #d4d4d8", fontSize: 13 }}
                  >
                    <option value="">-- Chọn phường/xã --</option>
                    {wards.map((w) => (
                      <option key={w.WardCode} value={w.WardCode}>
                        {w.WardName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(goshipLoading || goshipRates.length > 0) && (
                <div style={{ marginBottom: 14, padding: 12, borderRadius: 12, background: "#f0fdf4", border: "1px solid #bbf7d0" }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#166534", marginBottom: 8 }}>
                    {goshipLoading
                      ? "Đang lấy báo giá đa hãng trực tiếp từ Goship..."
                      : `Báo giá trực tiếp Goship (${goshipRates.length} gói · thời gian thực)`}
                  </div>
                  {goshipRates.length > 0 && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(185px, 1fr))", gap: 8 }}>
                      {goshipRates.map((r, idx) => {
                        const isSel =
                          shipMethod === "standard" &&
                          selectedGoshipRate?.id === r.id &&
                          selectedGoshipRate?.carrier_name === r.carrier_name;
                        return (
                          <button
                            key={`${r.id || r.carrier_name}-${idx}`}
                            type="button"
                            onClick={() => {
                              setShipMethod("standard");
                              setSelectedGoshipRate(r);
                              setSelectedCarrier(r.carrier_name);
                            }}
                            style={{
                              textAlign: "left",
                              padding: "9px 11px",
                              borderRadius: 10,
                              border: isSel ? "1.5px solid #15803d" : "1px solid #86efac",
                              background: isSel ? "#dcfce7" : "#fff",
                              cursor: "pointer",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
                              <strong style={{ fontSize: 12, color: "#14532d" }}>{r.carrier_name}</strong>
                              {idx === 0 && (
                                <span style={{ fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 999, background: "#16a34a", color: "#fff" }}>
                                  Rẻ nhất
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>
                              {r.service} · {r.expected}
                            </div>
                            <div className="mono" style={{ fontSize: 13.5, fontWeight: 800, color: "#15803d", marginTop: 4 }}>
                              {formatCurrency(r.total_fee || 0)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {carriers.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))", gap: 8, marginBottom: 14 }}>
                  {carriers.map((c) => {
                    const isActive = !selectedGoshipRate && shipMethod === "standard" && selectedCarrier === c.code;
                    const displayFee =
                      c.code === "GHN" && ghnLiveFee != null ? ghnLiveFee : c.finalFee;
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => {
                          setShipMethod("standard");
                          setSelectedGoshipRate(null);
                          setSelectedCarrier(c.code);
                        }}
                        style={{
                          textAlign: "left",
                          padding: "10px 12px",
                          borderRadius: 10,
                          border: isActive ? "1.5px solid #111827" : "1px solid #e5e7eb",
                          background: isActive ? "#f8fafc" : "#fff",
                          cursor: "pointer",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
                          <strong style={{ fontSize: 12.5 }}>{c.name}</strong>
                          <span style={{ fontSize: 10.5, fontWeight: 700, padding: "1px 6px", borderRadius: 999, background: "#fef3c7", color: "#92400e" }}>
                            −{c.discountPct}%
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>
                          {c.eta}
                          {c.code === "GHN" && c.status === "CONNECTED" && (
                            <span style={{ color: "#15803d", fontWeight: 600 }}> · Live</span>
                          )}
                        </div>
                        <div className="mono" style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>
                          {c.code === "GHN" && ghnFeeLoading
                            ? "Đang tính..."
                            : formatCurrency(displayFee)}
                          {c.code === "GHN" && ghnLiveFee != null && (
                            <span style={{ fontSize: 10.5, color: "#15803d", marginLeft: 4 }}>
                              (GHN thật)
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="co-option-grid">
                <button
                  type="button"
                  className={`co-option${shipMethod === "standard" ? " active" : ""}`}
                  onClick={() => setShipMethod("standard")}
                >
                  <div>
                    <strong>Theo hãng đã chọn ({selectedCarrier})</strong>
                    <span>
                      {selectedCarrier === "GHN" && ghnLiveFee != null
                        ? "Đã tính cước trực tiếp từ GHN Production"
                        : subtotal >= FREE_SHIP_THRESHOLD
                          ? "Đơn từ 3.000.000₫ được miễn phí"
                          : "Áp dụng mức chiết khấu theo đối tác"}
                    </span>
                  </div>
                  <span className="mono co-option-price">
                    {shipFee === 0 ? "Miễn phí" : formatCurrency(shipFee)}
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
                  { key: "SEPAY", title: "SePay", desc: "VietQR / Ngân hàng (Sandbox)" },
                  { key: "VNPAY_NCB", title: "Thẻ NCB", desc: "ATM nội địa NCB (VNPay)" },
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
              {payMethod === "SEPAY" && (
                <div
                  style={{
                    marginTop: 12,
                    padding: "12px 14px",
                    borderRadius: 10,
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    color: "#065f46",
                    fontSize: 12.5,
                    lineHeight: 1.55,
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: 8 }}>
                    Chọn hình thức thanh toán qua SePay Sandbox:
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                    {[
                      { key: "BANK_TRANSFER", label: "VietQR (Chuyển khoản)" },
                      { key: "NAPAS_BANK_TRANSFER", label: "VietQR Pay (NAPAS 247)" },
                      { key: "CARD", label: "Thẻ quốc tế (Visa/Master)" },
                    ].map((sub) => (
                      <button
                        key={sub.key}
                        type="button"
                        onClick={() => setSepayMethod(sub.key)}
                        style={{
                          padding: "6px 12px",
                          borderRadius: 8,
                          border: sepayMethod === sub.key ? "1.5px solid #047857" : "1px solid #6ee7b7",
                          background: sepayMethod === sub.key ? "#047857" : "#fff",
                          color: sepayMethod === sub.key ? "#fff" : "#065f46",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                  {sepayMethod === "NAPAS_BANK_TRANSFER" && (
                    <div style={{ marginTop: 4, color: "#047857" }}>
                      Cổng <strong>VietQR Pay (NAPAS 247)</strong> dùng để quét QR chuyển khoản. Trên Sandbox,
                      bấm nút xanh <strong>Giả lập thanh toán</strong> ở cuối trang SePay để xác nhận thành công.
                    </div>
                  )}
                  {sepayMethod === "BANK_TRANSFER" && (
                    <div style={{ marginTop: 4, color: "#047857" }}>
                      <strong>Lưu ý:</strong> Mã QR trên Sandbox là <em>mã giả lập</em> —{" "}
                      <strong>không quét bằng app ngân hàng thật</strong>. Hãy dùng nút{" "}
                      <strong>mô phỏng thanh toán</strong> trên trang SePay Sandbox /{" "}
                      <span className="mono">my.sepay.vn</span>.
                    </div>
                  )}
                </div>
              )}
              {(payMethod === "VNPAY" || payMethod === "VNPAY_NCB") && (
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
                  <strong>
                    {payMethod === "VNPAY_NCB"
                      ? "Thẻ ATM nội địa NCB (qua VNPay Sandbox):"
                      : "Cổng thanh toán VNPay Sandbox:"}
                  </strong>{" "}
                  Sau khi bấm{" "}
                  <em>{payMethod === "VNPAY_NCB" ? "Thanh toán bằng thẻ NCB" : "Thanh toán qua VNPay"}</em>, bạn sẽ được chuyển sang trang nhập thẻ VNPay
                  {payMethod === "VNPAY_NCB" ? " (tự chọn sẵn ngân hàng NCB)." : "."}{" "}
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
              {cartItems.map((it, idx) => {
                const imgShoe = parseImageMeta(it);
                return (
                  <div key={`${it.id}-${it.size || ""}-${it.color || it.colorName || ""}-${idx}`} className="co-item">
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
                ? payMethod === "VNPAY" || payMethod === "VNPAY_NCB"
                  ? "Đang chuyển sang VNPay..."
                  : payMethod === "SEPAY"
                    ? "Đang chuyển sang SePay..."
                    : "Đang xử lý đơn hàng..."
                : payMethod === "VNPAY_NCB"
                  ? "Thanh toán bằng thẻ NCB"
                  : payMethod === "VNPAY"
                    ? "Thanh toán qua VNPay"
                    : payMethod === "SEPAY"
                      ? "Thanh toán qua SePay"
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
