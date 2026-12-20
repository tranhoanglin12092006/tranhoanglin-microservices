import { useEffect, useMemo, useState } from "react";
import { notificationService } from "../../services/notificationService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import PaginationBar from "../../components/PaginationBar";

export default function NotificationAdminPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    customerId: "4",
    type: "PROMOTION",
    channel: "EMAIL",
    title: "",
    message: "",
  });
  const [keyword, setKeyword] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const filteredNotifications = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return notifications.filter((n) => {
      const matchKey =
        !q ||
        (n.title || "").toLowerCase().includes(q) ||
        (n.message || "").toLowerCase().includes(q) ||
        String(n.orderId || "").includes(q);
      const matchType = !filterType || n.type === filterType;
      const matchStatus = !filterStatus || n.status === filterStatus;
      return matchKey && matchType && matchStatus;
    });
  }, [notifications, keyword, filterType, filterStatus]);

  const totalPages = Math.ceil(filteredNotifications.length / pageSize);
  const pagedNotifications = useMemo(
    () => filteredNotifications.slice(page * pageSize, (page + 1) * pageSize),
    [filteredNotifications, page]
  );

  useEffect(() => {
    setPage(0);
  }, [keyword, filterType, filterStatus]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  async function loadAll() {
    try {
      setLoading(true);
      setError("");
      const data = await notificationService.getAll();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải danh sách thông báo (Port 8088)."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      await notificationService.create({
        customerId: form.customerId ? Number(form.customerId) : null,
        orderId: null,
        type: form.type,
        channel: form.channel,
        title: form.title,
        message: form.message,
      });
      setSuccess("Đã gửi thông báo thành công.");
      setForm((p) => ({ ...p, title: "", message: "" }));
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể gửi thông báo."));
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkRead(id) {
    try {
      await notificationService.markAsRead(id);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể cập nhật trạng thái."));
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Xóa thông báo #${id}?`)) return;
    try {
      await notificationService.remove(id);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa thông báo."));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Quản lý thông báo</h1>
          <p className="ad-dash-sub">Lịch sử gửi từ Notification Service (:8088) · Hiển thị toàn chiều rộng</p>
        </div>
        <div className="ad-head-actions">
          <span className="ad-mono-tag tabular">{filteredNotifications.length} thông báo</span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setError("");
              setSuccess("");
              setModalOpen(true);
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>Gửi thông báo</span>
          </button>
        </div>
      </div>

      {error && !modalOpen && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <section className="admin-card">
        <div className="admin-toolbar">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm tiêu đề, nội dung hoặc mã đơn..."
            style={{ flex: 1, minWidth: 220 }}
          />
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="">Tất cả loại</option>
            <option value="ORDER_STATUS">ORDER_STATUS</option>
            <option value="PAYMENT">PAYMENT</option>
            <option value="PROMOTION">PROMOTION</option>
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="SENT">SENT</option>
            <option value="READ">READ</option>
          </select>
        </div>

        {loading ? (
          <div className="ad-empty">Đang tải lịch sử thông báo...</div>
        ) : filteredNotifications.length === 0 ? (
          <div className="ad-empty">Không có thông báo phù hợp.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Loại / Kênh</th>
                    <th>Tiêu đề &amp; Nội dung</th>
                    <th>Trạng thái</th>
                    <th className="num-col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedNotifications.map((n) => (
                    <tr key={n.id}>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span className="ad-tag-pill">{n.type}</span>
                        <div className="mono-cell muted-cell" style={{ fontSize: 11, marginTop: 3 }}>
                          {n.channel}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500, color: "var(--ad-ink)" }}>{n.title}</div>
                        <div style={{ fontSize: 12.5, color: "var(--ad-ink-2)", marginTop: 2 }}>
                          {n.message}
                        </div>
                      </td>
                      <td>
                        <span className={`ad-qty-pill ${n.status === "READ" ? "" : "low"}`}>
                          {n.status}
                        </span>
                      </td>
                      <td className="num-col" style={{ whiteSpace: "nowrap" }}>
                        <div className="table-actions">
                          {n.status !== "READ" && (
                            <button
                              type="button"
                              onClick={() => handleMarkRead(n.id)}
                              className="btn btn-outline btn-sm"
                            >
                              Đã đọc
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(n.id)}
                            className="btn btn-danger btn-sm"
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={page}
              totalPages={totalPages}
              totalElements={filteredNotifications.length}
              unitLabel="thông báo"
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      {modalOpen && (
        <div
          className="ad-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Gửi thông báo mới"
          onClick={() => setModalOpen(false)}
        >
          <div className="ad-modal" style={{ width: "min(520px, 100%)" }} onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>Gửi thông báo mới</h2>
              <button
                type="button"
                className="ad-modal-close"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form id="notifModalForm" onSubmit={handleSubmit} className="ad-modal-body form-stack">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Mã khách hàng (ID)</label>
                  <input
                    type="number"
                    value={form.customerId}
                    onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Kênh gửi</label>
                  <select
                    value={form.channel}
                    onChange={(e) => setForm((p) => ({ ...p, channel: e.target.value }))}
                  >
                    <option value="EMAIL">EMAIL</option>
                    <option value="IN_APP">IN_APP</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Loại thông báo</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                >
                  <option value="PROMOTION">PROMOTION</option>
                  <option value="ORDER_STATUS">ORDER_STATUS</option>
                  <option value="PAYMENT">PAYMENT</option>
                </select>
              </div>
              <div className="form-group">
                <label>Tiêu đề</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Nhập tiêu đề..."
                  required
                />
              </div>
              <div className="form-group">
                <label>Nội dung</label>
                <textarea
                  rows="3"
                  value={form.message}
                  onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                  placeholder="Nhập nội dung thông báo..."
                  required
                />
              </div>
            </form>
            <div className="ad-modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                Hủy
              </button>
              <button type="submit" form="notifModalForm" disabled={saving} className="btn btn-primary">
                {saving ? "Đang gửi..." : "Gửi thông báo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
