import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { orderService } from "../../services/orderService";
import { productService } from "../../services/productService";
import { shippingService } from "../../services/shippingService";
import { formatCurrency, parseImageMeta } from "../../components/ProductCard";
import { readStoredUser } from "../../components/velox/VeloxAuthModal";
import VeloxFitImg from "../../components/velox/VeloxFitImg";
import VeloxIcon from "../../components/velox/VeloxIcons";

const STEPS = [
  { key: "PENDING", step: 1, label: "Chờ xử lý", desc: "Đã tiếp nhận đơn hàng" },
  { key: "CONFIRMED", step: 2, label: "Đã xác nhận", desc: "Đang kiểm tra đơn" },
  { key: "PACKING", step: 3, label: "Đang đóng gói", desc: "Chuẩn bị bàn giao" },
  { key: "SHIPPING", step: 4, label: "Đang giao hàng", desc: "Đơn vị vận chuyển" },
  { key: "DELIVERED", step: 5, label: "Hoàn tất", desc: "Giao hàng thành công" },
];

const STATUS_META = {
  PENDING: { label: "Chờ xử lý", bg: "#fef3c7", color: "#92400e", border: "#fde68a", step: 1 },
  CONFIRMED: { label: "Đã xác nhận", bg: "#dbeafe", color: "#1d4ed8", border: "#bfdbfe", step: 2 },
  PAID: { label: "Đã thanh toán", bg: "#dbeafe", color: "#1d4ed8", border: "#bfdbfe", step: 2 },
  PACKING: { label: "Đang đóng gói", bg: "#ede9fe", color: "#6d28d9", border: "#ddd6fe", step: 3 },
  SHIPPING: { label: "Đang giao hàng", bg: "#e0f2fe", color: "#0369a1", border: "#bae6fd", step: 4 },
  DELIVERED: { label: "Hoàn tất", bg: "#dcfce7", color: "#15803d", border: "#bbf7d0", step: 5 },
  COMPLETED: { label: "Hoàn tất", bg: "#dcfce7", color: "#15803d", border: "#bbf7d0", step: 5 },
  CANCELLED: { label: "Đã hủy", bg: "#fee2e2", color: "#b91c1c", border: "#fecaca", step: 0 },
};

function getStatusMeta(raw) {
  const key = String(raw || "PENDING").toUpperCase();
  return STATUS_META[key] || { label: raw || "Đang xử lý", bg: "#f3f4f6", color: "#374151", border: "#e5e7eb", step: 1 };
}

function formatDateTime(raw) {
  if (!raw) return "—";
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? String(raw) : d.toLocaleString("vi-VN");
}

function normalizePhone(raw) {
  return String(raw || "").replace(/\D+/g, "").replace(/^84/, "0");
}

export default function OrderTrackingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [user] = useState(readStoredUser);

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [productsMap, setProductsMap] = useState({});
  const [recentOrders, setRecentOrders] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Tải map sản phẩm thật (để lấy ảnh thumbnail) và gợi ý đơn gần nhất của user đang đăng nhập
  useEffect(() => {
    productService
      .getAll()
      .then((list) => {
        if (!Array.isArray(list)) return;
        const map = {};
        list.forEach((p) => {
          map[Number(p.id)] = p;
        });
        setProductsMap(map);
      })
      .catch(() => {});

    if (user) {
      orderService
        .getAll()
        .then((list) => {
          if (!Array.isArray(list)) return;
          const uPhone = normalizePhone(user.phone);
          const uName = String(user.fullName || "").trim().toLowerCase();
          const mine = list
            .filter((o) => {
              if (o.customerId != null && Number(o.customerId) === Number(user.id)) return true;
              if (uPhone && normalizePhone(o.phone) === uPhone) return true;
              if (uName && String(o.customerName || "").trim().toLowerCase() === uName) return true;
              return false;
            })
            .sort((a, b) => Number(b.id) - Number(a.id))
            .slice(0, 5);
          setRecentOrders(mine);
        })
        .catch(() => {});
    }
  }, [user]);

  async function runSearch(rawInput) {
    const cleaned = String(rawInput ?? query).trim();
    if (!cleaned) {
      setError("Vui lòng nhập mã đơn hàng (VD: 25) hoặc số điện thoại đặt hàng.");
      return;
    }

    setSearching(true);
    setError("");
    setHasSearched(true);
    setResults([]);
    setActiveOrder(null);
    setSearchParams({ q: cleaned }, { replace: true });

    try {
      const strippedId = cleaned.replace(/^#/, "");
      const isShortNumericId = /^\d{1,6}$/.test(strippedId);

      if (isShortNumericId) {
        try {
          const single = await orderService.getById(Number(strippedId));
          if (single && single.id) {
            setResults([single]);
            setActiveOrder(single);
            return;
          }
        } catch {
          // nếu không khớp ID thì tiếp tục tìm theo SĐT/tên
        }
      }

      const allOrders = await orderService.getAll();
      const targetPhone = normalizePhone(cleaned);
      const lower = cleaned.toLowerCase();

      const matched = (Array.isArray(allOrders) ? allOrders : [])
        .filter((o) => {
          if (String(o.id) === strippedId) return true;
          if (targetPhone.length >= 6 && normalizePhone(o.phone).includes(targetPhone)) return true;
          if (lower.length >= 3 && String(o.customerName || "").toLowerCase().includes(lower)) return true;
          return false;
        })
        .sort((a, b) => Number(b.id) - Number(a.id));

      if (matched.length === 0) {
        setError(`Không tìm thấy đơn hàng nào khớp với "${cleaned}". Vui lòng kiểm tra lại mã đơn hoặc số điện thoại.`);
      } else {
        setResults(matched);
        setActiveOrder(matched[0]);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể kết nối tới Order Service (:8082). Vui lòng thử lại sau."
      );
    } finally {
      setSearching(false);
    }
  }

  // Tự động tra cứu nếu URL có ?q=...
  useEffect(() => {
    const initialQ = searchParams.get("q");
    if (initialQ) {
      setQuery(initialQ);
      runSearch(initialQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCopyId = (id) => {
    navigator.clipboard?.writeText(`#${id}`).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  async function handleCancelActiveOrder() {
    if (!activeOrder || String(activeOrder.status || "").toUpperCase() !== "PENDING" || cancelling) return;
    const ok = window.confirm(
      `Bạn có chắc muốn hủy đơn hàng #${activeOrder.id}?\nSau khi hủy sẽ không thể khôi phục và tồn kho sẽ được hoàn lại.`
    );
    if (!ok) return;
    try {
      setCancelling(true);
      setError("");
      const updated = await orderService.update(activeOrder.id, {
        customerName: activeOrder.customerName,
        shippingAddress: activeOrder.shippingAddress,
        phone: activeOrder.phone,
        status: "CANCELLED",
      });
      setActiveOrder(updated);
      setResults((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err) {
      setError(err.response?.data?.message || "Không thể hủy đơn hàng lúc này.");
    } finally {
      setCancelling(false);
    }
  }

  const activeItems = useMemo(() => {
    if (!activeOrder) return [];
    if (Array.isArray(activeOrder.items)) return activeOrder.items;
    if (Array.isArray(activeOrder.orderItems)) return activeOrder.orderItems;
    return [];
  }, [activeOrder]);

  const activeMeta = activeOrder ? getStatusMeta(activeOrder.status) : null;
  const isCancelled = activeOrder && String(activeOrder.status || "").toUpperCase() === "CANCELLED";
  const [ghnTracking, setGhnTracking] = useState(null);
  const [ghnLoading, setGhnLoading] = useState(false);
  const [goshipTracking, setGoshipTracking] = useState(null);
  const [goshipLoading, setGoshipLoading] = useState(false);

  useEffect(() => {
    const code = activeOrder?.ghnOrderCode;
    if (!code) {
      setGhnTracking(null);
      return;
    }
    let mounted = true;
    setGhnLoading(true);
    shippingService
      .getGhnTracking(code)
      .then((res) => {
        if (!mounted) return;
        setGhnTracking(res?.ok ? res.data : null);
      })
      .catch(() => {
        if (mounted) setGhnTracking(null);
      })
      .finally(() => {
        if (mounted) setGhnLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeOrder?.ghnOrderCode]);

  useEffect(() => {
    const code = activeOrder?.goshipOrderCode;
    if (!code) {
      setGoshipTracking(null);
      return;
    }
    let mounted = true;
    setGoshipLoading(true);
    shippingService
      .getGoshipTracking(code)
      .then((res) => {
        if (!mounted) return;
        const d = Array.isArray(res?.data) ? res.data[0] : res?.data;
        setGoshipTracking(res?.ok && d ? d : null);
      })
      .catch(() => {
        if (mounted) setGoshipTracking(null);
      })
      .finally(() => {
        if (mounted) setGoshipLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeOrder?.goshipOrderCode]);

  // Tự động làm mới trạng thái đơn hàng mỗi 30 giây khi đơn chưa kết thúc (không cần bấm F5)
  useEffect(() => {
    const id = activeOrder?.id;
    const st = String(activeOrder?.status || "").toUpperCase();
    if (!id || st === "CANCELLED" || st === "DELIVERED" || st === "COMPLETED") return undefined;
    const timer = setInterval(() => {
      orderService
        .getById(id)
        .then((fresh) => {
          if (!fresh || !fresh.id) return;
          setActiveOrder((prev) => (prev && prev.id === fresh.id ? fresh : prev));
          setResults((prev) => prev.map((o) => (o.id === fresh.id ? fresh : o)));
        })
        .catch(() => {});
    }, 30000);
    return () => clearInterval(timer);
  }, [activeOrder?.id, activeOrder?.status]);

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 1320,
        margin: "-16px auto 0",
        padding: "0 24px 36px",
        minHeight: "70vh",
      }}
    >
      {/* Hero Header & Search Box */}
      <section
        style={{
          background: "#111111",
          color: "#ffffff",
          borderRadius: 16,
          padding: "26px 28px",
          marginBottom: 18,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "radial-gradient(circle at 90% 20%, rgba(16,185,129,0.2), transparent 44%), radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)",
            backgroundSize: "auto, 18px 18px",
            pointerEvents: "none",
          }}
        />
        <div style={{ position: "relative", maxWidth: 760 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#34d399",
              marginBottom: 8,
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#34d399", boxShadow: "0 0 0 4px rgba(52,211,153,0.18)" }} />
            <span>Theo dõi vận chuyển trực tiếp · Tự làm mới 30s</span>
          </div>
          <h1
            style={{
              margin: "0 0 8px",
              fontSize: "clamp(24px, 3vw, 34px)",
              fontWeight: 700,
              letterSpacing: "-0.025em",
              lineHeight: 1.15,
            }}
          >
            Tra cứu đơn hàng
          </h1>
          <p style={{ margin: "0 0 24px", fontSize: 14.5, color: "#d4d4d8", lineHeight: 1.6 }}>
            Nhập <strong>mã đơn hàng</strong> (ví dụ <span className="mono">#25</span>) hoặc{" "}
            <strong>số điện thoại đặt hàng</strong> để kiểm tra hành trình giao hàng thời gian thực từ hệ thống.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(query);
            }}
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div style={{ position: "relative", flex: 1, minWidth: 240 }}>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nhập mã đơn (#25) hoặc số điện thoại (0385...)"
                aria-label="Mã đơn hàng hoặc số điện thoại"
                style={{
                  width: "100%",
                  height: 48,
                  padding: "0 16px 0 42px",
                  borderRadius: 12,
                  border: "1px solid rgba(255,255,255,0.22)",
                  background: "rgba(255,255,255,0.08)",
                  color: "#ffffff",
                  fontSize: 14.5,
                  outline: "none",
                }}
              />
              <span
                style={{
                  position: "absolute",
                  left: 14,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#a1a1aa",
                  display: "flex",
                  pointerEvents: "none",
                }}
              >
                <VeloxIcon name="search" style={{ width: 17, height: 17 }} />
              </span>
            </div>
            <button
              type="submit"
              disabled={searching}
              style={{
                height: 48,
                padding: "0 26px",
                borderRadius: 12,
                border: "none",
                background: "#ffffff",
                color: "#111111",
                fontWeight: 700,
                fontSize: 14,
                cursor: searching ? "wait" : "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {searching ? "Đang tra cứu..." : "Tra cứu ngay"}
            </button>
          </form>

          {recentOrders.length > 0 && (
            <div
              style={{
                marginTop: 18,
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontSize: 12, color: "#a1a1aa" }}>Đơn gần đây của bạn:</span>
              {recentOrders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setQuery(String(o.id));
                    runSearch(String(o.id));
                  }}
                  style={{
                    border: "1px solid rgba(255,255,255,0.2)",
                    background:
                      activeOrder?.id === o.id ? "#ffffff" : "rgba(255,255,255,0.08)",
                    color: activeOrder?.id === o.id ? "#111111" : "#f4f4f5",
                    borderRadius: 999,
                    padding: "4px 12px",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "var(--mono, monospace)",
                  }}
                >
                  #{o.id}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Thông báo lỗi */}
      {error && (
        <div
          style={{
            padding: "16px 20px",
            borderRadius: 12,
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#991b1b",
            fontSize: 14,
            marginBottom: 24,
          }}
        >
          {error}
        </div>
      )}

      {/* Khi có nhiều đơn khớp */}
      {results.length > 1 && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#52525b", marginBottom: 10 }}>
            Tìm thấy {results.length} đơn hàng phù hợp — chọn một đơn để xem chi tiết:
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {results.map((o) => {
              const st = getStatusMeta(o.status);
              const isSelected = activeOrder?.id === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setActiveOrder(o)}
                  style={{
                    textAlign: "left",
                    padding: "10px 16px",
                    borderRadius: 12,
                    border: isSelected ? "1.5px solid #111111" : "1px solid #e4e4e7",
                    background: isSelected ? "#111111" : "#ffffff",
                    color: isSelected ? "#ffffff" : "#111111",
                    cursor: "pointer",
                    minWidth: 168,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 14 }} className="mono">
                    Đơn #{o.id}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: isSelected ? "#d4d4d8" : "#71717a",
                      marginTop: 2,
                    }}
                  >
                    {st.label} · {formatCurrency(o.totalAmount || 0)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Chi tiết hành trình đơn hàng */}
      {activeOrder && activeMeta && (
        <div style={{ display: "grid", gap: 20 }}>
          {/* Card Timeline */}
          <section
            style={{
              background: "#ffffff",
              border: "1px solid #e4e4e7",
              borderRadius: 18,
              padding: "28px 28px 24px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 16,
                flexWrap: "wrap",
                paddingBottom: 20,
                borderBottom: "1px solid #f4f4f5",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700 }} className="mono">
                    Đơn hàng #{activeOrder.id}
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleCopyId(activeOrder.id)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      padding: "4px 10px",
                      borderRadius: 8,
                      border: "1px solid #e4e4e7",
                      background: "#fafafa",
                      fontSize: 12,
                      cursor: "pointer",
                      color: "#3f3f46",
                    }}
                  >
                    <VeloxIcon name="copy" style={{ width: 12, height: 12 }} />
                    <span>{copiedId === activeOrder.id ? "Đã sao chép" : "Sao chép"}</span>
                  </button>
                </div>
                <div style={{ fontSize: 13, color: "#71717a", marginTop: 6 }}>
                  Ngày đặt: <span className="mono">{formatDateTime(activeOrder.createdAt)}</span>
                </div>
              </div>

              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "6px 14px",
                  borderRadius: 999,
                  fontSize: 13,
                  fontWeight: 600,
                  background: activeMeta.bg,
                  color: activeMeta.color,
                  border: `1px solid ${activeMeta.border}`,
                }}
              >
                {activeMeta.label}
              </span>
            </div>

            {activeOrder?.ghnOrderCode && (
              <div
                style={{
                  marginTop: 18,
                  padding: "16px 18px",
                  borderRadius: 12,
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  fontSize: 13.5,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                  <strong style={{ color: "#14532d" }}>
                    Hành trình GHN trực tiếp · Mã vận đơn:{" "}
                    <span className="mono">{activeOrder.ghnOrderCode}</span>
                  </strong>
                  {ghnTracking?.status && (
                    <span style={{ padding: "2px 10px", borderRadius: 999, background: "#16a34a", color: "#fff", fontSize: 11.5, fontWeight: 700 }}>
                      {String(ghnTracking.status).toUpperCase()}
                    </span>
                  )}
                </div>
                {ghnLoading ? (
                  <div style={{ color: "#166534" }}>Đang tải hành trình trực tiếp từ GHN Sandbox...</div>
                ) : ghnTracking ? (
                  <div style={{ color: "#166534", display: "grid", gap: 4 }}>
                    {ghnTracking.to_address && (
                      <div>Địa chỉ giao GHN: <strong>{ghnTracking.to_address}</strong></div>
                    )}
                    {(ghnTracking.leadtime || ghnTracking.expected_delivery_time) && (
                      <div>
                        Dự kiến giao:{" "}
                        <strong className="mono">
                          {new Date(ghnTracking.leadtime || ghnTracking.expected_delivery_time).toLocaleString("vi-VN")}
                        </strong>
                      </div>
                    )}
                    {Array.isArray(ghnTracking.log) && ghnTracking.log.length > 0 && (
                      <div style={{ marginTop: 8, borderTop: "1px solid #bbf7d0", paddingTop: 8, display: "grid", gap: 4 }}>
                        {ghnTracking.log.map((entry, idx) => (
                          <div key={idx} style={{ fontSize: 12.5 }}>
                            • <strong>{String(entry.status || "").toUpperCase()}</strong>{" "}
                            {entry.updated_date ? `— ${new Date(entry.updated_date).toLocaleString("vi-VN")}` : ""}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ color: "#166534" }}>
                    Đã tạo vận đơn trên GHN Sandbox (đang chờ shipper lấy hàng).
                  </div>
                )}
              </div>
            )}

            {activeOrder?.goshipOrderCode && (
              <div
                style={{
                  marginTop: 14,
                  padding: "16px 18px",
                  borderRadius: 12,
                  background: "#f0f9ff",
                  border: "1px solid #bae6fd",
                  fontSize: 13.5,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                  <strong style={{ color: "#0c4a6e" }}>
                    Hành trình Goship trực tiếp · Mã vận đơn:{" "}
                    <span className="mono">{activeOrder.goshipOrderCode}</span>
                  </strong>
                  {goshipTracking?.status_text && (
                    <span style={{ padding: "2px 10px", borderRadius: 999, background: "#0284c7", color: "#fff", fontSize: 11.5, fontWeight: 700 }}>
                      {goshipTracking.status_text}
                    </span>
                  )}
                </div>
                {goshipLoading ? (
                  <div style={{ color: "#0369a1" }}>Đang tải hành trình trực tiếp từ Goship Sandbox...</div>
                ) : goshipTracking ? (
                  <div style={{ color: "#0369a1", display: "grid", gap: 4 }}>
                    {goshipTracking.carrier_name && (
                      <div>Đơn vị vận chuyển: <strong>{goshipTracking.carrier_name}</strong></div>
                    )}
                    {goshipTracking.expected_delivery_date && (
                      <div>Dự kiến giao: <strong>{goshipTracking.expected_delivery_date}</strong></div>
                    )}
                    {goshipTracking.total_fee != null && (
                      <div>Phí vận chuyển: <strong>{formatCurrency(goshipTracking.total_fee)}</strong></div>
                    )}
                    {Array.isArray(goshipTracking.history) && goshipTracking.history.length > 0 && (
                      <div style={{ marginTop: 8, borderTop: "1px solid #bae6fd", paddingTop: 8, display: "grid", gap: 4 }}>
                        {goshipTracking.history.map((entry, idx) => (
                          <div key={idx} style={{ fontSize: 12.5 }}>
                            • <strong>{entry.status_text || entry.status}</strong>{" "}
                            {entry.updated_at ? `— ${entry.updated_at}` : ""}
                            {entry.status_desc ? <div style={{ color: "#0284c7", fontSize: 11.5, paddingLeft: 10 }}>{entry.status_desc}</div> : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ color: "#0369a1" }}>
                    Đã tạo vận đơn trên Goship Sandbox ({activeOrder.goshipOrderCode}).
                  </div>
                )}
              </div>
            )}

            {isCancelled ? (
              <div
                style={{
                  marginTop: 22,
                  padding: "16px 18px",
                  borderRadius: 12,
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  fontSize: 14,
                }}
              >
                <strong>Đơn hàng này đã bị hủy.</strong> Nếu bạn cần hỗ trợ hoặc đặt lại sản phẩm,
                vui lòng liên hệ VÉLOX STUDIO.
              </div>
            ) : (
              <div
                style={{
                  marginTop: 26,
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: 14,
                }}
              >
                {STEPS.map((st) => {
                  const done = activeMeta.step >= st.step;
                  const current = activeMeta.step === st.step;
                  return (
                    <div
                      key={st.key}
                      style={{
                        padding: "14px 14px",
                        borderRadius: 12,
                        border: current
                          ? "1.5px solid #111111"
                          : done
                            ? "1px solid #18181b"
                            : "1px solid #e4e4e7",
                        background: current ? "#111111" : done ? "#f4f4f5" : "#fafafa",
                        color: current ? "#ffffff" : done ? "#111111" : "#a1a1aa",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          marginBottom: 8,
                        }}
                      >
                        <span
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: "50%",
                            display: "inline-grid",
                            placeItems: "center",
                            fontSize: 12,
                            fontWeight: 700,
                            background: current
                              ? "#ffffff"
                              : done
                                ? "#111111"
                                : "#e4e4e7",
                            color: current
                              ? "#111111"
                              : done
                                ? "#ffffff"
                                : "#71717a",
                          }}
                        >
                          {done && !current ? "✓" : st.step}
                        </span>
                        <span style={{ fontSize: 11, fontWeight: 600, opacity: 0.75 }}>
                          BƯỚC {st.step}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{st.label}</div>
                      <div
                        style={{
                          fontSize: 12,
                          marginTop: 2,
                          color: current ? "#d4d4d8" : done ? "#52525b" : "#a1a1aa",
                        }}
                      >
                        {st.desc}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Grid: Thông tin giao hàng + Sản phẩm */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: 20,
              alignItems: "start",
            }}
          >
            {/* Sản phẩm trong đơn */}
            <section
              style={{
                background: "#ffffff",
                border: "1px solid #e4e4e7",
                borderRadius: 18,
                padding: "24px",
              }}
            >
              <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 700 }}>
                Sản phẩm trong đơn ({activeItems.length})
              </h3>
              {activeItems.length === 0 ? (
                <p style={{ color: "#71717a", fontSize: 14 }}>Chưa có danh sách sản phẩm.</p>
              ) : (
                <div style={{ display: "grid", gap: 14 }}>
                  {activeItems.map((it, idx) => {
                    const prod = productsMap[Number(it.productId)];
                    const imgShoe = prod ? parseImageMeta(prod) : null;
                    const unit = Number(it.unitPrice ?? it.price ?? 0);
                    const qty = Number(it.quantity ?? it.qty ?? 1);
                    return (
                      <div
                        key={it.id || `${it.productId}-${idx}`}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 14,
                          paddingBottom: idx < activeItems.length - 1 ? 14 : 0,
                          borderBottom: idx < activeItems.length - 1 ? "1px solid #f4f4f5" : "none",
                        }}
                      >
                        <div
                          style={{
                            width: 64,
                            height: 64,
                            borderRadius: 10,
                            overflow: "hidden",
                            background: "#f4f4f5",
                            border: "1px solid #e4e4e7",
                            flexShrink: 0,
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          {imgShoe?.type === "direct" ? (
                            <img
                              src={imgShoe.url}
                              alt={it.productName}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          ) : imgShoe ? (
                            <div style={{ width: 58 }}>
                              <VeloxFitImg shoe={imgShoe} width={1200} />
                            </div>
                          ) : (
                            <VeloxIcon name="bag" style={{ color: "#71717a" }} />
                          )}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 14, color: "#111111" }}>
                            {it.productName || prod?.name || `Sản phẩm #${it.productId}`}
                          </div>
                          <div style={{ fontSize: 12.5, color: "#71717a", marginTop: 3 }}>
                            SL: {qty} × {formatCurrency(unit)}
                          </div>
                        </div>
                        <div
                          className="mono"
                          style={{ fontWeight: 700, fontSize: 14, whiteSpace: "nowrap" }}
                        >
                          {formatCurrency(unit * qty)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div
                style={{
                  marginTop: 18,
                  paddingTop: 14,
                  borderTop: "1px solid #e4e4e7",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontWeight: 600, fontSize: 14 }}>Tổng thanh toán</span>
                <strong className="mono" style={{ fontSize: 20 }}>
                  {formatCurrency(activeOrder.totalAmount || 0)}
                </strong>
              </div>
            </section>

            {/* Thông tin người nhận */}
            <section
              style={{
                background: "#ffffff",
                border: "1px solid #e4e4e7",
                borderRadius: 18,
                padding: "24px",
              }}
            >
              <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 700 }}>
                Thông tin giao hàng
              </h3>
              <div style={{ display: "grid", gap: 12, fontSize: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <span style={{ color: "#71717a" }}>Người nhận</span>
                  <strong style={{ textAlign: "right" }}>{activeOrder.customerName || "—"}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <span style={{ color: "#71717a" }}>Số điện thoại</span>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {activeOrder.phone || "—"}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <span style={{ color: "#71717a", flexShrink: 0 }}>Địa chỉ</span>
                  <span style={{ textAlign: "right", color: "#27272a" }}>
                    {activeOrder.shippingAddress || "—"}
                  </span>
                </div>
              </div>

              <div
                style={{
                  marginTop: 22,
                  display: "flex",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                {String(activeOrder.status || "").toUpperCase() === "PENDING" && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ borderColor: "#fca5a5", color: "#b91c1c" }}
                    onClick={handleCancelActiveOrder}
                    disabled={cancelling}
                  >
                    {cancelling ? "Đang hủy..." : "Hủy đơn hàng"}
                  </button>
                )}
                <Link to={`/orders/${activeOrder.id}`} className="btn btn-primary btn-sm">
                  Xem trang chi tiết
                </Link>
                <Link to="/contact" className="btn btn-outline btn-sm">
                  Cần hỗ trợ?
                </Link>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Trạng thái chưa tra cứu */}
      {!hasSearched && !activeOrder && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16,
          }}
        >
          {[
            {
              step: "01",
              title: "Nhập mã hoặc SĐT",
              desc: "Dùng mã đơn hàng trong email xác nhận hoặc số điện thoại bạn đã đặt.",
            },
            {
              step: "02",
              title: "Cập nhật trực tiếp",
              desc: "Trạng thái lấy trực tiếp từ Order Service (:8082) theo thời gian thực.",
            },
            {
              step: "03",
              title: "Hỗ trợ nhanh chóng",
              desc: "Gặp sự cố vận chuyển? Nhắn tin tại trang Liên hệ để được phản hồi qua email.",
            },
          ].map((card) => (
            <div
              key={card.step}
              style={{
                background: "#ffffff",
                border: "1px solid #e4e4e7",
                borderRadius: 16,
                padding: "22px 20px",
              }}
            >
              <div
                className="mono"
                style={{ fontSize: 12, fontWeight: 700, color: "#a1a1aa", marginBottom: 8 }}
              >
                {card.step}
              </div>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>{card.title}</div>
              <div style={{ fontSize: 13.5, color: "#52525b", lineHeight: 1.55 }}>{card.desc}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
