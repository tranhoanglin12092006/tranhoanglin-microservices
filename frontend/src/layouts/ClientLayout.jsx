import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import "../styles/veloxHome.css";
import { LS_KEY } from "../data/veloxData";
import { VeloxIconSprite } from "../components/velox/VeloxIcons";
import VeloxIcon from "../components/velox/VeloxIcons";
import VeloxHeader from "../components/velox/VeloxHeader";
import { formatCurrency, parseImageMeta } from "../components/ProductCard";
import VeloxFitImg from "../components/velox/VeloxFitImg";
import { readStoredUser } from "../components/velox/VeloxAuthModal";
import { clearVariantsCache, fetchVariantsMap } from "../utils/variantsCache";
import { promotionService } from "../services/promotionService";
import { extractErrorMessage } from "../components/SimpleCatalogAdmin";

function readStoredMeta() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        theme: parsed.theme === "dark" ? "dark" : "light",
        points: Number(parsed.points) || 2230,
        wishCount: Array.isArray(parsed.wished) ? parsed.wished.length : 0,
      };
    }
  } catch {
    // ignore
  }
  return { theme: "light", points: 2230, wishCount: 0 };
}

export default function ClientLayout({
  cartCount,
  cartItems = [],
  onUpdateQuantity,
  onUpdateSize,
  onRemoveItem,
  onClearCart,
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isHome = pathname === "/";
  const [meta, setMeta] = useState(readStoredMeta);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [customerInfo, setCustomerInfo] = useState(() => {
    const u = readStoredUser();
    return {
      customerName: u?.fullName || "",
      phone: u?.phone || "",
      shippingAddress: u?.address || "",
    };
  });
  const [toastMsg, setToastMsg] = useState("");
  const [scrollPct, setScrollPct] = useState(0);
  const [vouchers, setVouchers] = useState([]);
  const [promoInput, setPromoInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [promoError, setPromoError] = useState("");
  const [variantsMap, setVariantsMap] = useState({});

  useEffect(() => {
    if (!cartDrawerOpen) return;
    fetchVariantsMap()
      .then((map) => setVariantsMap(map || {}))
      .catch(() => {});
    promotionService
      .getAll()
      .then((list) => {
        if (Array.isArray(list)) {
          setVouchers(list.filter((v) => v.active !== false));
        }
      })
      .catch(() => {
        // giữ trống nếu promotion-service (:8087) chưa chạy
      });
  }, [cartDrawerOpen]);

  async function handleApplyVoucher(rawCode) {
    const code = String(rawCode ?? promoInput).trim().toUpperCase();
    const subtotal = cartItems.reduce(
      (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1),
      0
    );
    if (!code) {
      setAppliedVoucher(null);
      setPromoError("");
      return;
    }
    if (subtotal <= 0) {
      setPromoError("Giỏ hàng đang trống.");
      return;
    }
    try {
      setPromoError("");
      const res = await promotionService.apply({ code, orderAmount: subtotal });
      setPromoInput(code);
      setAppliedVoucher({
        code: res.code || code,
        discountAmount: Number(res.discountAmount || 0),
      });
      showToast(`Đã áp dụng mã ${res.code || code}`);
    } catch (err) {
      setAppliedVoucher(null);
      setPromoError(extractErrorMessage(err, "Mã voucher không hợp lệ hoặc chưa đủ điều kiện."));
    }
  }

  // Tự cập nhật thông tin người nhận mỗi khi mở drawer giỏ hàng
  useEffect(() => {
    if (!cartDrawerOpen) return undefined;
    const u = readStoredUser();
    if (u) {
      setCustomerInfo({
        customerName: u.fullName || "",
        phone: u.phone || "",
        shippingAddress: u.address || "",
      });
    }
    const onKey = (e) => {
      if (e.key === "Escape") setCartDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cartDrawerOpen]);

  const handleCustomerChange = (field, value) => {
    setCustomerInfo((prev) => ({ ...prev, [field]: value }));
  };

  async function handleCreateOrderFromDrawer() {
    const u = readStoredUser();
    if (!u) {
      setCartDrawerOpen(false);
      navigate("/login", {
        state: { from: pathname, notice: "Vui lòng đăng nhập để đặt hàng." },
      });
      return;
    }
    if (!cartItems.length) return;
    try {
      setOrderLoading(true);
      setOrderError("");
      const result = await orderService.create({
        customerId: u.id,
        customerName: customerInfo.customerName.trim() || u.fullName,
        phone: customerInfo.phone.trim() || undefined,
        shippingAddress: customerInfo.shippingAddress.trim() || undefined,
        items: cartItems.map((product) => ({
          productId: product.id,
          quantity: Number(product.quantity),
          size: product.size != null && String(product.size).trim() !== "" ? String(product.size).trim() : undefined,
          color: (product.color || product.colorName) ? String(product.color || product.colorName).trim() : undefined,
        })),
      });
      onClearCart?.();
      clearVariantsCache();
      setCartDrawerOpen(false);
      navigate("/order-success", { state: { order: result } });
    } catch (err) {
      setOrderError(
        err.response?.data?.message ||
          "Không thể đặt hàng! Vui lòng kiểm tra Order Service (8082)."
      );
    } finally {
      setOrderLoading(false);
    }
  }

  useEffect(() => {
    setMeta(readStoredMeta());
  }, [pathname]);

  useEffect(() => {
    if (isHome) return undefined;
    const onScroll = () => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollPct(Math.max(0, Math.min(1, window.scrollY / docH)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2400);
  };

  const toggleTheme = () => {
    setMeta((prev) => {
      const next = prev.theme === "dark" ? "light" : "dark";
      try {
        const raw = localStorage.getItem(LS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        localStorage.setItem(LS_KEY, JSON.stringify({ ...parsed, theme: next }));
      } catch {
        // ignore
      }
      return { ...prev, theme: next };
    });
  };

  const copyPromo = () => {
    navigator.clipboard?.writeText("GIAM10").catch(() => {});
    showToast("Đã sao chép mã GIAM10 (-10%)");
  };

  // Trang chủ (/) tự quản lý Header/Footer/Modals VÉLOX đầy đủ
  if (isHome) {
    return <Outlet />;
  }

  return (
    <div
      className="velox-home"
      data-theme={meta.theme}
      style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}
    >
      <VeloxIconSprite />

      {/* Dùng chung đúng component VeloxHeader với trang chủ để đồng bộ 100% */}
      <VeloxHeader
        isHome={false}
        uiTheme={meta.theme}
        activeSection=""
        scrollPct={scrollPct}
        memberPoints={meta.points}
        wishCount={meta.wishCount}
        cartCount={cartCount}
        mobileNavOpen={mobileOpen}
        onCopyPromo={copyPromo}
        onOpenMobileNav={() => setMobileOpen(true)}
        onCloseMobileNav={() => setMobileOpen(false)}
        onOpenSearch={() => navigate("/#collection")}
        onToggleTheme={toggleTheme}
        onOpenShortcuts={() => navigate("/")}
        onOpenTrack={() =>
          navigate(readStoredUser() ? "/profile?tab=orders" : "/login", {
            state: readStoredUser()
              ? undefined
              : { from: "/profile?tab=orders", notice: "Vui lòng đăng nhập để xem lịch sử đơn hàng." },
          })
        }
        onOpenMember={() => navigate("/")}
        onOpenWish={() => navigate("/")}
        onOpenCart={() => {
          if (!readStoredUser()) {
            showToast("Vui lòng đăng nhập để xem giỏ hàng.");
            navigate("/login", {
              state: { from: pathname, notice: "Vui lòng đăng nhập để sử dụng giỏ hàng." },
            });
            return;
          }
          setOrderError("");
          setCartDrawerOpen(true);
        }}
        onOpenSize={() => navigate("/")}
      />

      <div
        className={`overlay${mobileOpen || cartDrawerOpen ? " open" : ""}`}
        onClick={() => {
          setMobileOpen(false);
          setCartDrawerOpen(false);
        }}
      />

      {/* Drawer Giỏ hàng đồng bộ 100% giao diện với VeloxDrawers trang chủ */}
      <aside
        className={`drawer${cartDrawerOpen ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Giỏ hàng"
        style={{ zIndex: 110 }}
      >
        <div className="d-head">
          <h2>
            Giỏ hàng (<span className="mono">{cartCount}</span>)
          </h2>
          <button
            type="button"
            className="close-btn"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Đóng giỏ hàng"
          >
            <VeloxIcon name="x" />
          </button>
        </div>

        {(() => {
          const totalAmount = cartItems.reduce(
            (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1),
            0
          );
          const discountAmt = appliedVoucher ? Math.min(totalAmount, appliedVoucher.discountAmount) : 0;
          const grandTotal = Math.max(0, totalAmount - discountAmt);
          const remaining = Math.max(0, 3000000 - totalAmount);
          const shipPct = Math.min(100, (totalAmount / 3000000) * 100);
          return (
            <>
              <div className="d-ship">
                <div>
                  {remaining === 0 && totalAmount > 0
                    ? "Đơn hàng đã đạt miễn phí vận chuyển"
                    : `Mua thêm ${formatCurrency(remaining)} để miễn phí vận chuyển`}
                </div>
                <div className="d-ship-track">
                  <div className="d-ship-fill" style={{ width: `${shipPct}%` }} />
                </div>
              </div>

              <div className="d-body">
                {cartItems.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "48px 16px", color: "var(--ink-muted)", fontSize: 14 }}>
                    Giỏ hàng hiện đang trống
                  </div>
                ) : (
                  cartItems.map((item) => {
                    const imgShoe = parseImageMeta(item);
                    return (
                      <div key={item.id} className="cart-item">
                        <div className="c-thumb">
                          {imgShoe?.type === "direct" ? (
                            <img
                              src={imgShoe.url}
                              alt={item.name}
                              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 6 }}
                            />
                          ) : imgShoe ? (
                            <VeloxFitImg shoe={imgShoe} width={imgShoe.type === "sheet" ? 1600 : 420} />
                          ) : null}
                        </div>
                        <div className="c-info">
                          <div className="c-name">
                            {item.name}
                            {item.colorName ? ` · ${item.colorName}` : ""}
                          </div>
                          {(Array.isArray(variantsMap[Number(item.id)]) && variantsMap[Number(item.id)].length > 0) || item.size ? (
                            <div className="c-meta">
                              {Array.isArray(variantsMap[Number(item.id)]) && variantsMap[Number(item.id)].length > 0 ? (
                                <>
                                  Size{" "}
                                  <select
                                    className="size-sel"
                                    aria-label={`Đổi size ${item.name}`}
                                    value={item.size ? String(item.size) : ""}
                                    onChange={(event) => onUpdateSize?.(item.id, event.target.value)}
                                  >
                                    {!item.size && <option value="" disabled>Chọn size</option>}
                                    {variantsMap[Number(item.id)].map((variant) => {
                                      const size = String(variant.size);
                                      const stock = Number(variant.stockQuantity || 0);
                                      return (
                                        <option
                                          key={variant.id || size}
                                          value={size}
                                          disabled={stock <= 0 && size !== String(item.size)}
                                        >
                                          EU {size}{stock > 0 ? ` (${stock} sp)` : " (Hết hàng)"}
                                        </option>
                                      );
                                    })}
                                  </select>
                                </>
                              ) : (
                                <>Size <span className="mono">EU {item.size}</span></>
                              )}
                            </div>
                          ) : null}
                          <div className="c-price">{formatCurrency(item.price)}</div>
                          <div className="q-row">
                            <button
                              type="button"
                              className="q-btn"
                              aria-label="Giảm"
                              onClick={() => onUpdateQuantity?.(item.id, Number(item.quantity || 1) - 1)}
                            >
                              <VeloxIcon name="minus" style={{ width: 12, height: 12 }} />
                            </button>
                            <span className="mono" style={{ fontSize: 13 }}>
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              className="q-btn"
                              aria-label="Tăng"
                              onClick={() => onUpdateQuantity?.(item.id, Number(item.quantity || 1) + 1)}
                            >
                              <VeloxIcon name="plus" style={{ width: 12, height: 12 }} />
                            </button>
                            <button
                              type="button"
                              className="rm-btn"
                              onClick={() => onRemoveItem?.(item.id)}
                            >
                              Xóa
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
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
                          className={`v-chip${appliedVoucher?.code === v.code ? " active" : ""}`}
                          onClick={() => handleApplyVoucher(v.code)}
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
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => handleApplyVoucher()}
                  >
                    Áp dụng
                  </button>
                </div>
                {promoError && (
                  <div style={{ fontSize: 12, color: "#b91c1c", marginBottom: 6 }}>{promoError}</div>
                )}
                <div className="summary-row">
                  <span>Tạm tính</span>
                  <span className="mono">{formatCurrency(totalAmount)}</span>
                </div>
                {discountAmt > 0 && (
                  <div className="summary-row discount">
                    <span>Giảm giá ({appliedVoucher.code})</span>
                    <span className="mono">−{formatCurrency(discountAmt)}</span>
                  </div>
                )}
                <div className="summary-row total">
                  <span>Tổng cộng</span>
                  <span className="mono">{formatCurrency(grandTotal)}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: "100%", marginTop: 10 }}
                  disabled={cartItems.length === 0}
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate("/checkout", {
                      state: appliedVoucher ? { voucherCode: appliedVoucher.code } : undefined,
                    });
                  }}
                >
                  Tiến hành thanh toán
                </button>
              </div>
            </>
          );
        })()}
      </aside>

      {/* Nội dung trang con */}
      <main style={{ flex: 1, background: "var(--bg)", color: "var(--ink)", padding: "40px 0 64px" }}>
        <div className="container">
          <Outlet />
        </div>
      </main>

      {/* Footer đồng bộ VÉLOX STUDIO */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-col">
              <div className="footer-brand">
                <span
                  className="brand-mark"
                  style={{ background: "var(--dark-ink)", color: "var(--dark)" }}
                  aria-hidden="true"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 5L12 19L20 5"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span>VÉLOX STUDIO</span>
              </div>
              <p style={{ maxWidth: "34ch" }}>
                Thương hiệu giày chạy bộ hiệu năng cao dành cho cộng đồng runner Việt Nam.
              </p>
            </div>
            <div className="footer-col">
              <h4>Sản phẩm</h4>
              <ul>
                <li><Link to="/">Sân khấu 12 phối màu</Link></li>
                <li><Link to="/#flash-sale">Flash Sale giờ vàng</Link></li>
                <li><Link to="/products">Bộ sưu tập đầy đủ</Link></li>
                <li><Link to="/#anatomy">Cấu tạo giải phẫu</Link></li>
                <li><Link to="/#finder">Tư vấn chọn giày</Link></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Hỗ trợ khách hàng</h4>
              <ul>
                <li><Link to="/#stores">Hệ thống cửa hàng</Link></li>
                <li><Link to="/#faq">Câu hỏi thường gặp</Link></li>
                <li><Link to="/admin">Trang Quản trị hệ thống</Link></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Liên hệ &amp; Thanh toán</h4>
              <p>
                88 Nguyễn Huệ, Quận 1, TP.HCM
                <br />
                Hotline: <span className="mono">1900 6886</span> (08:00 – 21:00)
                <br />
                hello@veloxstudio.vn
              </p>
              <div className="pay-row">
                <span className="pay-chip">COD</span>
                <span className="pay-chip">VNPAY</span>
                <span className="pay-chip">MOMO</span>
                <span className="pay-chip">VISA</span>
                <span className="pay-chip">MC</span>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 VÉLOX STUDIO Vietnam</span>
            <span>Điều khoản sử dụng · Chính sách bảo mật</span>
          </div>
        </div>
      </footer>

      <div className={`toast${toastMsg ? " show" : ""}`} role="status" aria-live="polite">
        {toastMsg}
      </div>
    </div>
  );
}
