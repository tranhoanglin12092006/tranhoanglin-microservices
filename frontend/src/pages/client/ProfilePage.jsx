import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { userService } from "../../services/userService";
import { orderService } from "../../services/orderService";
import { paymentService } from "../../services/paymentService";
import { readStoredUser, writeStoredUser } from "../../components/velox/VeloxAuthModal";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import { formatCurrency } from "../../components/ProductCard";
import { LS_KEY } from "../../data/veloxData";

const STATUS_META = {
  PENDING: { label: "Chờ xác nhận", tone: "warn", step: 1 },
  CONFIRMED: { label: "Đã xác nhận", tone: "info", step: 2 },
  PAID: { label: "Đã thanh toán", tone: "info", step: 2 },
  SHIPPING: { label: "Đang giao hàng", tone: "info", step: 3 },
  COMPLETED: { label: "Hoàn thành", tone: "ok", step: 4 },
  DELIVERED: { label: "Đã giao hàng", tone: "ok", step: 4 },
  CANCELLED: { label: "Đã hủy", tone: "bad", step: 0 },
};

function getStatusInfo(rawStatus) {
  const key = String(rawStatus || "PENDING").toUpperCase();
  return STATUS_META[key] || { label: rawStatus || "Đang xử lý", tone: "info", step: 1 };
}

function readLocalOrders() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed?.orders) ? parsed.orders : [];
  } catch {
    return [];
  }
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = ["profile", "password", "orders"].includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : "profile";

  const [tab, setTab] = useState(initialTab);
  const [user, setUser] = useState(readStoredUser);

  // State tab Hồ sơ
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    address: user?.address || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: "", text: "" });

  // State tab Đổi mật khẩu
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState({ type: "", text: "" });

  // State tab Lịch sử đơn hàng
  const [orders, setOrders] = useState([]);
  const [paymentsMap, setPaymentsMap] = useState({});

  useEffect(() => {
    paymentService
      .getAll()
      .then((list) => {
        if (!Array.isArray(list)) return;
        const map = {};
        list.forEach((p) => {
          const oid = Number(p.orderId);
          if (!oid) return;
          if (!map[oid] || String(p.status).toUpperCase() === "PAID") {
            map[oid] = p;
          }
        });
        setPaymentsMap(map);
      })
      .catch(() => {});
  }, []);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersSource, setOrdersSource] = useState("api"); // "api" | "local"
  const [ordersNote, setOrdersNote] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Nếu chưa đăng nhập thì chuyển về /login kèm thông báo
  useEffect(() => {
    if (!user) {
      navigate("/login", {
        replace: true,
        state: { from: "/profile", notice: "Vui lòng đăng nhập để xem hồ sơ tài khoản." },
      });
    }
  }, [user, navigate]);

  // Đồng bộ tab với query param ?tab=
  useEffect(() => {
    const qTab = searchParams.get("tab");
    if (["profile", "password", "orders"].includes(qTab) && qTab !== tab) {
      setTab(qTab);
    }
  }, [searchParams, tab]);

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setSearchParams(nextTab === "profile" ? {} : { tab: nextTab });
  };

  // Tải thông tin tài khoản mới nhất từ user-service (:8083)
  useEffect(() => {
    if (!user?.id) return;
    let mounted = true;
    userService
      .getById(user.id)
      .then((fresh) => {
        if (!mounted || !fresh) return;
        setProfileForm({
          fullName: fresh.fullName || "",
          email: fresh.email || "",
          phone: fresh.phone || "",
          address: fresh.address || "",
        });
      })
      .catch(() => {
        // giữ dữ liệu localStorage nếu tạm mất kết nối
      });
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  // Tải lịch sử đơn hàng từ order-service (:8082)
  useEffect(() => {
    if (tab !== "orders" || !user?.id) return;
    let mounted = true;
    async function loadOrders() {
      try {
        setOrdersLoading(true);
        setOrdersNote("");
        const data = await orderService.getAll();
        if (!mounted) return;
        const all = Array.isArray(data) ? data : [];
        const normalizePhone = (s) => String(s || "").replace(/\D+/g, "");
        const userPhoneNorm = normalizePhone(user.phone);
        const userNameNorm = String(user.fullName || "").trim().toLowerCase();
        const mine = all
          .filter((o) => {
            if (o.customerId != null && Number(o.customerId) === Number(user.id)) return true;
            if (userPhoneNorm && normalizePhone(o.phone) === userPhoneNorm) return true;
            if (
              userNameNorm &&
              String(o.customerName || "").trim().toLowerCase() === userNameNorm
            ) {
              return true;
            }
            return false;
          })
          .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
        setOrders(mine);
        setOrdersSource("api");
      } catch {
        if (!mounted) return;
        const local = readLocalOrders();
        setOrders(local);
        setOrdersSource("local");
        setOrdersNote(
          "Order Service (:8082) hiện chưa kết nối (SQL Server chưa bật) — đang hiển thị lịch sử đơn đã lưu cục bộ trên trình duyệt."
        );
      } finally {
        if (mounted) setOrdersLoading(false);
      }
    }
    loadOrders();
    const timer = setInterval(() => {
      if (mounted) loadOrders();
    }, 30000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [tab, user?.id]);

  useEffect(() => {
    if (!selectedOrder) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setSelectedOrder(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedOrder]);

  const avatarChar = useMemo(
    () => (user?.fullName || user?.email || "U").trim().charAt(0).toUpperCase(),
    [user]
  );

  if (!user) return null;

  async function handleUpdateProfile(e) {
    e.preventDefault();
    try {
      setSavingProfile(true);
      setProfileMsg({ type: "", text: "" });
      const updated = await userService.update(user.id, {
        fullName: profileForm.fullName.trim(),
        email: profileForm.email.trim(),
        phone: profileForm.phone.trim(),
        address: profileForm.address.trim(),
        role: user.role,
        tier: user.tier,
      });
      const merged = { ...user, ...updated };
      writeStoredUser(merged);
      setUser(merged);
      setProfileMsg({ type: "success", text: "Cập nhật thông tin cá nhân thành công!" });
    } catch (err) {
      setProfileMsg({
        type: "error",
        text: extractErrorMessage(err, "Không thể cập nhật thông tin. Vui lòng thử lại."),
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (pwForm.newPassword.length < 4) {
      setPwMsg({ type: "error", text: "Mật khẩu mới phải có ít nhất 4 ký tự." });
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMsg({ type: "error", text: "Xác nhận mật khẩu mới chưa khớp." });
      return;
    }
    try {
      setSavingPw(true);
      setPwMsg({ type: "", text: "" });
      const res = await userService.changePassword(user.id, {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPwMsg({ type: "success", text: res?.message || "Đổi mật khẩu thành công!" });
    } catch (err) {
      setPwMsg({
        type: "error",
        text: extractErrorMessage(err, "Không thể đổi mật khẩu. Kiểm tra lại mật khẩu hiện tại."),
      });
    } finally {
      setSavingPw(false);
    }
  }

  const handleLogout = () => {
    writeStoredUser(null);
    navigate("/", { replace: true });
  };

  const handleOpenOrderDetail = (order) => {
    if (!order?.id) return;
    navigate(`/orders/${order.id}`, { state: { order } });
  };

  const copyOrderCode = (code) => {
    navigator.clipboard?.writeText(String(code)).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const orderItemsOf = (o) => {
    if (Array.isArray(o?.orderItems)) return o.orderItems;
    if (Array.isArray(o?.items)) return o.items;
    return [];
  };

  const orderTotalOf = (o) => Number(o?.totalAmount ?? o?.total ?? 0);
  const orderCodeOf = (o) => (o?.id ? (String(o.id).startsWith("VLX-") ? o.id : `#${o.id}`) : "—");
  const orderDateOf = (o) => {
    const raw = o?.createdAt || o?.orderDate || o?.date;
    if (!raw) return "—";
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? String(raw) : d.toLocaleString("vi-VN");
  };

  return (
    <div className="prof-page">
      <div className="prof-head">
        <div className="prof-identity">
          <div className="prof-avatar">{avatarChar}</div>
          <div>
            <h1>{user.fullName || user.email}</h1>
            <p>
              <span>{user.email}</span>
              {user.role && <span className="prof-role-chip">{user.role}</span>}
              {user.tier && <span className="prof-tier-chip">{user.tier}</span>}
            </p>
          </div>
        </div>
        <div className="prof-head-actions">
          <Link to="/products" className="btn btn-outline btn-sm">
            Tiếp tục mua sắm
          </Link>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
            Đăng xuất
          </button>
        </div>
      </div>

      <div className="prof-layout">
        {/* Sidebar tabs */}
        <aside className="prof-sidebar" role="tablist" aria-label="Quản lý tài khoản">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "profile"}
            className={`prof-nav-btn${tab === "profile" ? " active" : ""}`}
            onClick={() => switchTab("profile")}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
            </svg>
            <span>Thông tin cá nhân</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "password"}
            className={`prof-nav-btn${tab === "password" ? " active" : ""}`}
            onClick={() => switchTab("password")}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="11" width="18" height="10" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span>Đổi mật khẩu</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "orders"}
            className={`prof-nav-btn${tab === "orders" ? " active" : ""}`}
            onClick={() => switchTab("orders")}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
            </svg>
            <span>Lịch sử đơn hàng</span>
          </button>
        </aside>

        {/* Main content card */}
        <section className="prof-card">
          {tab === "profile" && (
            <div>
              <div className="prof-card-head">
                <h2>Cập nhật hồ sơ cá nhân</h2>
                <p>Thay đổi được lưu trực tiếp lên User Service (:8083).</p>
              </div>
              {profileMsg.text && (
                <div className={`auth-alert auth-alert-${profileMsg.type}`}>{profileMsg.text}</div>
              )}
              <form onSubmit={handleUpdateProfile} className="auth-form" style={{ gap: 14 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
                  <div className="auth-field">
                    <label htmlFor="profFullName">Họ và tên</label>
                    <input
                      id="profFullName"
                      type="text"
                      value={profileForm.fullName}
                      onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                      placeholder="Nguyễn Văn A"
                      required
                    />
                  </div>
                  <div className="auth-field">
                    <label htmlFor="profPhone">Số điện thoại</label>
                    <input
                      id="profPhone"
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="0912345678"
                      required
                    />
                  </div>
                </div>
                <div className="auth-field">
                  <label htmlFor="profEmail">Email</label>
                  <input
                    id="profEmail"
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="name@example.com"
                    required
                  />
                </div>
                <div className="auth-field">
                  <label htmlFor="profAddress">Địa chỉ giao hàng mặc định (tùy chọn)</label>
                  <input
                    id="profAddress"
                    type="text"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                    placeholder="VD: 88 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP.HCM"
                  />
                </div>
                <button type="submit" className="auth-submit-btn" style={{ maxWidth: 220, height: 42 }} disabled={savingProfile}>
                  {savingProfile ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
              </form>
            </div>
          )}

          {tab === "password" && (
            <div>
              <div className="prof-card-head">
                <h2>Đổi mật khẩu</h2>
                <p>Nhập đúng mật khẩu hiện tại để thiết lập mật khẩu mới an toàn hơn.</p>
              </div>
              {pwMsg.text && (
                <div className={`auth-alert auth-alert-${pwMsg.type}`}>{pwMsg.text}</div>
              )}
              <form onSubmit={handleChangePassword} className="auth-form" style={{ maxWidth: 460 }}>
                <div className="auth-field">
                  <label htmlFor="pwCurrent">Mật khẩu hiện tại</label>
                  <input
                    id="pwCurrent"
                    type="password"
                    autoComplete="current-password"
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                    placeholder="Nhập mật khẩu hiện tại"
                    required
                  />
                </div>
                <div className="auth-field">
                  <label htmlFor="pwNew">Mật khẩu mới</label>
                  <input
                    id="pwNew"
                    type="password"
                    autoComplete="new-password"
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                    placeholder="Tối thiểu 4 ký tự"
                    minLength={4}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label htmlFor="pwConfirm">Xác nhận mật khẩu mới</label>
                  <input
                    id="pwConfirm"
                    type="password"
                    autoComplete="new-password"
                    value={pwForm.confirmPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                    placeholder="Nhập lại mật khẩu mới"
                    minLength={4}
                    required
                  />
                </div>
                <button type="submit" className="auth-submit-btn" style={{ maxWidth: 240 }} disabled={savingPw}>
                  {savingPw ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
                </button>
              </form>
            </div>
          )}

          {tab === "orders" && (
            <div>
              <div className="prof-card-head">
                <h2>Lịch sử đặt đơn hàng</h2>
                <p>Bấm vào từng đơn hàng để xem chi tiết sản phẩm, địa chỉ giao và tiến trình.</p>
              </div>
              {ordersNote && (
                <div className="auth-notice" style={{ marginBottom: 14 }}>
                  {ordersNote}
                </div>
              )}

              {ordersLoading ? (
                <div className="prof-empty">Đang tải lịch sử đơn hàng...</div>
              ) : orders.length === 0 ? (
                <div className="prof-empty">
                  <p>Bạn chưa có đơn hàng nào.</p>
                  <Link to="/products" className="btn btn-primary btn-sm">
                    Khám phá sản phẩm
                  </Link>
                </div>
              ) : (
                <div className="prof-order-list">
                  {orders.map((order) => {
                    const st = getStatusInfo(order.status);
                    const items = orderItemsOf(order);
                    return (
                      <button
                        key={order.id}
                        type="button"
                        className="prof-order-row"
                        onClick={() => handleOpenOrderDetail(order)}
                      >
                        <div className="prof-order-left">
                          <div className="prof-order-top">
                            <strong className="mono">{orderCodeOf(order)}</strong>
                            <span className={`prof-status tone-${st.tone}`}>{st.label}</span>
                            {order.ghnOrderCode && (
                              <span
                                className="mono"
                                style={{
                                  fontSize: 11,
                                  padding: "2px 7px",
                                  borderRadius: 999,
                                  background: "#f0fdf4",
                                  color: "#15803d",
                                  border: "1px solid #bbf7d0",
                                  fontWeight: 600,
                                }}
                              >
                                GHN: {order.ghnOrderCode}
                              </span>
                            )}
                            {order.goshipOrderCode && (
                              <span
                                className="mono"
                                style={{
                                  fontSize: 11,
                                  padding: "2px 7px",
                                  borderRadius: 999,
                                  background: "#f0f9ff",
                                  color: "#0369a1",
                                  border: "1px solid #bae6fd",
                                  fontWeight: 600,
                                }}
                              >
                                Goship: {order.goshipOrderCode}
                              </span>
                            )}
                          </div>
                          <div className="prof-order-meta">
                            <span>{orderDateOf(order)}</span>
                            <span>·</span>
                            <span>{items.length} sản phẩm</span>
                            {(() => {
                              const p = paymentsMap[Number(order.id)];
                              const code = String(p?.paymentMethodCode || order.paymentMethod || "").toUpperCase();
                              if (!code) return null;
                              const isPaid = String(p?.status || "").toUpperCase() === "PAID";
                              return (
                                <>
                                  <span>·</span>
                                  <span style={{ fontWeight: 600, color: isPaid ? "#15803d" : "inherit" }}>
                                    {code}
                                    {isPaid ? " (Đã thanh toán)" : ""}
                                  </span>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                        <div className="prof-order-right">
                          <span className="prof-order-total mono">
                            {formatCurrency(orderTotalOf(order))}
                          </span>
                          <span className="prof-order-link">Xem chi tiết &rarr;</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Modal chi tiết đơn hàng */}
      {selectedOrder && (
        <div
          className="velox-auth-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Chi tiết đơn hàng ${orderCodeOf(selectedOrder)}`}
          onClick={() => setSelectedOrder(null)}
        >
          <div className="prof-modal" onClick={(e) => e.stopPropagation()}>
            <div className="prof-modal-head">
              <div>
                <div className="prof-modal-code-row">
                  <h3 className="mono">Đơn hàng {orderCodeOf(selectedOrder)}</h3>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => copyOrderCode(orderCodeOf(selectedOrder))}
                  >
                    {copiedCode ? "Đã sao chép" : "Sao chép mã"}
                  </button>
                </div>
                <p>Đặt lúc: {orderDateOf(selectedOrder)}</p>
              </div>
              <button
                type="button"
                className="velox-auth-close"
                onClick={() => setSelectedOrder(null)}
                aria-label="Đóng"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="prof-modal-body">
              {(() => {
                const st = getStatusInfo(selectedOrder.status);
                const steps = ["Chờ xác nhận", "Đã xác nhận", "Đang giao", "Hoàn thành"];
                return (
                  <div className="prof-timeline">
                    {steps.map((label, idx) => {
                      const done = st.step > 0 && idx + 1 <= st.step;
                      return (
                        <div key={label} className={`prof-step${done ? " done" : ""}`}>
                          <span className="prof-step-dot" />
                          <span>{label}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              <div className="prof-detail-grid">
                <div>
                  <span className="prof-detail-label">Người nhận</span>
                  <strong>{selectedOrder.customerName || user.fullName || "—"}</strong>
                </div>
                <div>
                  <span className="prof-detail-label">Số điện thoại</span>
                  <strong>{selectedOrder.shippingPhone || selectedOrder.phone || user.phone || "—"}</strong>
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <span className="prof-detail-label">Địa chỉ giao hàng</span>
                  <strong>{selectedOrder.shippingAddress || selectedOrder.address || "—"}</strong>
                </div>
                <div>
                  <span className="prof-detail-label">Thanh toán</span>
                  <strong>{selectedOrder.paymentMethod || "COD"}</strong>
                </div>
                <div>
                  <span className="prof-detail-label">Trạng thái</span>
                  <span className={`prof-status tone-${getStatusInfo(selectedOrder.status).tone}`}>
                    {getStatusInfo(selectedOrder.status).label}
                  </span>
                </div>
              </div>

              <div className="prof-items-box">
                <h4>Sản phẩm trong đơn</h4>
                {orderItemsOf(selectedOrder).length === 0 ? (
                  <p style={{ color: "var(--ink-muted)", fontSize: 13 }}>Không có chi tiết sản phẩm.</p>
                ) : (
                  orderItemsOf(selectedOrder).map((it, idx) => {
                    const name = it.productName || it.name || `Sản phẩm #${it.productId || idx + 1}`;
                    const qty = Number(it.quantity ?? it.qty ?? 1);
                    const price = Number(it.price ?? it.unitPrice ?? 0);
                    return (
                      <div key={it.id ?? idx} className="prof-item-line">
                        <div>
                          <strong>{name}</strong>
                          <span className="prof-item-sub">
                            {it.size ? `Size EU ${it.size} · ` : ""}SL: {qty}
                          </span>
                        </div>
                        <span className="mono">{formatCurrency(price * qty)}</span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="prof-modal-total">
                <span>Tổng thanh toán</span>
                <strong className="mono">{formatCurrency(orderTotalOf(selectedOrder))}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
