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
  const [form, setForm] = useState({
    customerId: "1",
    type: "PROMOTION",
    channel: "EMAIL",
    title: "",
    message: "",
  });
  const [keyword, setKeyword] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 5;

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
        <h1>Quản lý thông báo</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="admin-grid-2">
        <section className="admin-card">
          <h2>Gửi thông báo mới</h2>
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label>Mã khách hàng (Customer ID)</label>
              <input
                type="number"
                value={form.customerId}
                onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))}
              />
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
              <label>Kênh gửi</label>
              <select
                value={form.channel}
                onChange={(e) => setForm((p) => ({ ...p, channel: e.target.value }))}
              >
                <option value="EMAIL">EMAIL</option>
                <option value="IN_APP">IN_APP</option>
              </select>
            </div>
            <div className="form-group">
              <label>Tiêu đề</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Nhập tiêu đề..."
              />
            </div>
            <div className="form-group">
              <label>Nội dung</label>
              <textarea
                rows="3"
                value={form.message}
                onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                placeholder="Nhập nội dung thông báo..."
              />
            </div>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? "Đang gửi..." : "Gửi thông báo"}
            </button>
          </form>
        </section>

        <section className="admin-card">
          <h2>Lịch sử thông báo ({filteredNotifications.length})</h2>
          <div className="admin-toolbar">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm tiêu đề, nội dung hoặc mã đơn..."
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
            <p>Đang tải...</p>
          ) : filteredNotifications.length === 0 ? (
            <p>Không có thông báo phù hợp.</p>
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Loại / Kênh</th>
                      <th>Tiêu đề &amp; Nội dung</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedNotifications.map((n) => (
                      <tr key={n.id}>
                        <td>
                          <span className="status-badge">{n.type}</span>
                          <div style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: 4 }}>{n.channel}</div>
                        </td>
                        <td>
                          <strong>{n.title}</strong>
                          <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>{n.message}</div>
                        </td>
                        <td>
                          <span className={`status-badge ${n.status === "READ" ? "status-DELIVERED" : "status-PENDING"}`}>
                            {n.status}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            {n.status !== "READ" && (
                              <button type="button" onClick={() => handleMarkRead(n.id)} className="btn btn-outline btn-sm">
                                Đã đọc
                              </button>
                            )}
                            <button type="button" onClick={() => handleDelete(n.id)} className="btn btn-danger btn-sm">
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
      </div>
    </div>
  );
}
