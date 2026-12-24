import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { notificationService } from "../../services/notificationService";
import { readStoredUser } from "./VeloxAuthModal";

function formatRelativeTime(raw) {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return "Vừa xong";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  return d.toLocaleDateString("vi-VN");
}

function isReadStatus(n) {
  return String(n?.status || "").toUpperCase() === "READ";
}

function getChannelBadge(channel, type) {
  const ch = String(channel || "").toUpperCase();
  const tp = String(type || "").toUpperCase();
  if (ch === "EMAIL") return { label: "Email", bg: "#dbeafe", color: "#1d4ed8" };
  if (tp.includes("ORDER")) return { label: "Đơn hàng", bg: "#fef3c7", color: "#92400e" };
  return { label: "Hệ thống", bg: "#f4f4f5", color: "#3f3f46" };
}

export default function HeaderActivityBell() {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(readStoredUser);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("ALL"); // ALL | UNREAD
  const wrapRef = useRef(null);

  const isStaff = user && ["ADMIN", "MANAGER", "EMPLOYEE"].includes(String(user.role || "").toUpperCase());

  async function fetchLogs() {
    if (!user) {
      setItems([]);
      return;
    }
    try {
      setLoading(true);
      const data = await notificationService.getAll();
      const list = Array.isArray(data) ? data : [];
      const filtered = isStaff
        ? list
        : list.filter((n) => n.customerId != null && Number(n.customerId) === Number(user.id));
      filtered.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
      setItems(filtered.slice(0, 30));
    } catch {
      // giữ danh sách cũ nếu notification-service tạm bận
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const syncAuth = () => setUser(readStoredUser());
    window.addEventListener("velox-auth-change", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("velox-auth-change", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  useEffect(() => {
    fetchLogs();
    if (!user) return undefined;
    const timer = setInterval(fetchLogs, 30000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const unreadCount = useMemo(
    () => items.filter((n) => !isReadStatus(n)).length,
    [items]
  );

  const visibleItems = useMemo(
    () => (tab === "UNREAD" ? items.filter((n) => !isReadStatus(n)) : items),
    [items, tab]
  );

  async function handleMarkRead(n) {
    if (isReadStatus(n)) return;
    try {
      await notificationService.markAsRead(n.id);
      setItems((prev) =>
        prev.map((x) => (x.id === n.id ? { ...x, status: "READ" } : x))
      );
    } catch {
      // ignore
    }
  }

  async function handleMarkAllRead() {
    const unread = items.filter((n) => !isReadStatus(n));
    for (const n of unread.slice(0, 15)) {
      try {
        await notificationService.markAsRead(n.id);
      } catch {
        // ignore
      }
    }
    setItems((prev) => prev.map((x) => ({ ...x, status: "READ" })));
  }

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button
        type="button"
        className="nav-tool"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) fetchLogs();
        }}
        aria-label="Nhật ký thông báo"
        title="Nhật ký hoạt động & thông báo"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        <span className={`nav-count${unreadCount > 0 ? " has-items" : ""}`}>
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 10px)",
            right: 0,
            width: "min(380px, 92vw)",
            background: "#ffffff",
            color: "#111827",
            border: "1px solid #e4e4e7",
            borderRadius: 16,
            boxShadow: "0 18px 44px rgba(0,0,0,0.14)",
            zIndex: 200,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "14px 16px 10px",
              borderBottom: "1px solid #f4f4f5",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: 14.5 }}>Nhật ký &amp; Thông báo</div>
              <div style={{ fontSize: 11.5, color: "#71717a" }}>
                {isStaff ? "Hoạt động toàn hệ thống (:8088)" : "Cập nhật đơn hàng & email của bạn"}
              </div>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#111111",
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  textDecoration: "underline",
                  whiteSpace: "nowrap",
                }}
              >
                Đọc tất cả
              </button>
            )}
          </div>

          <div
            style={{
              display: "flex",
              gap: 6,
              padding: "8px 14px",
              borderBottom: "1px solid #f4f4f5",
              background: "#fafafa",
            }}
          >
            {[
              { key: "ALL", label: `Tất cả (${items.length})` },
              { key: "UNREAD", label: `Chưa đọc (${unreadCount})` },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                style={{
                  border: "none",
                  borderRadius: 999,
                  padding: "4px 12px",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  background: tab === t.key ? "#111111" : "#e4e4e7",
                  color: tab === t.key ? "#ffffff" : "#3f3f46",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ maxHeight: 360, overflowY: "auto" }}>
            {!user ? (
              <div style={{ padding: "28px 18px", textAlign: "center", fontSize: 13, color: "#71717a" }}>
                Vui lòng{" "}
                <Link to="/login" onClick={() => setOpen(false)} style={{ color: "#111111", fontWeight: 600, textDecoration: "underline" }}>
                  đăng nhập
                </Link>{" "}
                để xem nhật ký đơn hàng &amp; email của bạn.
              </div>
            ) : loading && items.length === 0 ? (
              <div style={{ padding: "28px 18px", textAlign: "center", fontSize: 13, color: "#71717a" }}>
                Đang tải nhật ký...
              </div>
            ) : visibleItems.length === 0 ? (
              <div style={{ padding: "28px 18px", textAlign: "center", fontSize: 13, color: "#71717a" }}>
                {tab === "UNREAD" ? "Không có thông báo chưa đọc." : "Chưa có nhật ký hoạt động nào."}
              </div>
            ) : (
              visibleItems.map((n) => {
                const unread = !isReadStatus(n);
                const badge = getChannelBadge(n.channel, n.type);
                const content = (
                  <div
                    onClick={() => handleMarkRead(n)}
                    style={{
                      padding: "12px 16px",
                      borderBottom: "1px solid #f4f4f5",
                      background: unread ? "#f8fafc" : "#ffffff",
                      cursor: "pointer",
                      display: "grid",
                      gap: 4,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        {unread && (
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              background: "#2563eb",
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 600,
                            padding: "1px 7px",
                            borderRadius: 999,
                            background: badge.bg,
                            color: badge.color,
                          }}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <span style={{ fontSize: 11, color: "#9ca3af", whiteSpace: "nowrap" }}>
                        {formatRelativeTime(n.createdAt)}
                      </span>
                    </div>
                    <div style={{ fontWeight: unread ? 700 : 600, fontSize: 13, color: "#111827" }}>
                      {n.title || "Thông báo hệ thống"}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: "#52525b",
                        lineHeight: 1.45,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {n.message}
                    </div>
                  </div>
                );

                return n.orderId ? (
                  <Link
                    key={n.id}
                    to={`/orders/${n.orderId}`}
                    onClick={() => {
                      handleMarkRead(n);
                      setOpen(false);
                    }}
                    style={{ textDecoration: "none", display: "block" }}
                  >
                    {content}
                  </Link>
                ) : (
                  <div key={n.id}>{content}</div>
                );
              })
            )}
          </div>

          <div
            style={{
              padding: "10px 16px",
              background: "#fafafa",
              borderTop: "1px solid #f4f4f5",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: 12,
            }}
          >
            <button
              type="button"
              onClick={fetchLogs}
              style={{ border: "none", background: "transparent", color: "#52525b", cursor: "pointer", fontWeight: 500 }}
            >
              Làm mới
            </button>
            <Link
              to={isStaff ? "/admin/notifications" : "/profile?tab=orders"}
              onClick={() => setOpen(false)}
              style={{ color: "#111111", fontWeight: 600, textDecoration: "none" }}
            >
              {isStaff ? "Mở quản lý nhật ký →" : "Xem lịch sử đơn →"}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
