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

  // Tab Nhật ký riêng (audit_logs_db) kèm IP thật
  const [activeTab, setActiveTab] = useState("notifications"); // "notifications" | "audit"
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditKeyword, setAuditKeyword] = useState("");
  const [auditService, setAuditService] = useState("");
  const [auditPage, setAuditPage] = useState(0);
  const [auditTotalPages, setAuditTotalPages] = useState(0);
  const [auditTotal, setAuditTotal] = useState(0);
  const [publicIp, setPublicIp] = useState("");
  const [auditBusy, setAuditBusy] = useState(false);

  async function loadAuditLogs(targetPage = auditPage) {
    try {
      setAuditLoading(true);
      const data = await notificationService.getAuditLogs({
        service: auditService || undefined,
        keyword: auditKeyword.trim() || undefined,
        page: targetPage,
        size: 15,
      });
      setAuditLogs(Array.isArray(data?.content) ? data.content : []);
      setAuditTotalPages(data?.totalPages ?? 0);
      setAuditTotal(data?.totalElements ?? 0);
      setAuditPage(data?.page ?? targetPage);
      if (data?.publicIp) setPublicIp(data.publicIp);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải nhật ký từ audit_logs_db (:8089)."));
    } finally {
      setAuditLoading(false);
    }
  }

  useEffect(() => {
    if (activeTab === "audit") {
      loadAuditLogs(0);
    }
  }, [activeTab, auditService, auditKeyword]);

  async function handleTestAuditLog() {
    try {
      setAuditBusy(true);
      setError("");
      setSuccess("");
      const res = await notificationService.createAuditLog({
        serviceName: "admin-ui",
        action: "ADMIN_CHECK_IP",
        actor: "ADMIN",
        actorRole: "ADMIN",
        targetType: "SYSTEM",
        targetId: "audit_logs_db",
        message: "Kiểm tra ghi nhật ký vào DB riêng audit_logs_db kèm IP thật hiện tại.",
        status: "SUCCESS",
      });
      setSuccess(`Đã ghi log vào audit_logs_db! Client IP: ${res?.ipAddress} · Public IP: ${res?.publicIp}`);
      await loadAuditLogs(0);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể ghi log kiểm tra."));
    } finally {
      setAuditBusy(false);
    }
  }

  async function handleExportAuditCsv() {
    try {
      const data = await notificationService.getAuditLogs({
        service: auditService || undefined,
        keyword: auditKeyword.trim() || undefined,
        page: 0,
        size: 100,
      });
      const rows = Array.isArray(data?.content) ? data.content : auditLogs;
      const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const header = ["ID", "ThoiGian", "Service", "HanhDong", "TacNhan", "Role", "IP_Client", "IP_Public", "TrangThai", "NoiDung"];
      const lines = [
        header.join(","),
        ...rows.map((r) =>
          [
            r.id,
            r.createdAt ? new Date(r.createdAt).toLocaleString("vi-VN") : "",
            r.serviceName,
            r.action,
            r.actor || "",
            r.actorRole || "",
            r.ipAddress || "",
            r.publicIp || "",
            r.status || "",
            r.message || "",
          ]
            .map(esc)
            .join(",")
        ),
      ];
      const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `velox-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSuccess(`Đã xuất ${rows.length} dòng nhật ký từ audit_logs_db ra file CSV.`);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xuất CSV nhật ký."));
    }
  }

  async function handleDeleteAuditLog(id) {
    if (!window.confirm(`Xóa dòng log #${id} khỏi audit_logs_db?`)) return;
    try {
      await notificationService.deleteAuditLog(id);
      await loadAuditLogs(auditPage);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa log (cần quyền ADMIN)."));
    }
  }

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
      setError(extractErrorMessage(err, "Không thể tải danh sách thông báo (Port 8089)."));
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
          <h1>{activeTab === "audit" ? "Nhật ký hệ thống & IP thật" : "Quản lý thông báo"}</h1>
          <p className="ad-dash-sub">
            {activeTab === "audit"
              ? "Lưu trữ tại database MySQL riêng biệt: audit_logs_db (tách khỏi notifications_db)"
              : "Lịch sử gửi từ Notification Service (:8089) · Hiển thị toàn chiều rộng"}
          </p>
        </div>
        <div className="ad-head-actions">
          {activeTab === "audit" && publicIp && (
            <span
              className="ad-mono-tag tabular"
              style={{ background: "#f0fdf4", color: "#15803d", borderColor: "#bbf7d0" }}
            >
              IP Public: {publicIp}
            </span>
          )}
          <span className="ad-mono-tag tabular">
            {activeTab === "audit" ? `${auditTotal} log` : `${filteredNotifications.length} thông báo`}
          </span>
          {activeTab === "audit" ? (
            <>
              <button type="button" className="btn btn-outline" onClick={() => loadAuditLogs(auditPage)}>
                Làm mới
              </button>
              <button type="button" className="btn btn-outline" onClick={handleExportAuditCsv}>
                Xuất CSV
              </button>
              <button type="button" className="btn btn-primary" disabled={auditBusy} onClick={handleTestAuditLog}>
                {auditBusy ? "Đang ghi..." : "Ghi log test IP"}
              </button>
            </>
          ) : (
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
          )}
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === "notifications" ? "btn-primary" : "btn-outline"}`}
          onClick={() => setActiveTab("notifications")}
        >
          Thông báo (notifications_db)
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === "audit" ? "btn-primary" : "btn-outline"}`}
          onClick={() => setActiveTab("audit")}
        >
          Nhật ký &amp; IP thật (audit_logs_db)
        </button>
      </div>

      {error && !modalOpen && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {activeTab === "audit" ? (
        <section className="admin-card">
          <div className="admin-toolbar">
            <input
              type="text"
              value={auditKeyword}
              onChange={(e) => setAuditKeyword(e.target.value)}
              placeholder="Tìm theo IP, tác nhân, mã đơn hoặc nội dung..."
              style={{ flex: 1, minWidth: 240 }}
            />
            <select value={auditService} onChange={(e) => setAuditService(e.target.value)}>
              <option value="">Tất cả service</option>
              <option value="user-service">user-service</option>
              <option value="order-service">order-service</option>
              <option value="payment-service">payment-service</option>
              <option value="notification-service">notification-service</option>
              <option value="admin-ui">admin-ui</option>
            </select>
          </div>

          {auditLoading ? (
            <div className="ad-empty">Đang tải nhật ký từ audit_logs_db...</div>
          ) : auditLogs.length === 0 ? (
            <div className="ad-empty">
              Chưa có dòng log nào trong <code>audit_logs_db</code>. Bấm <strong>Ghi log test IP</strong> để tạo bản ghi đầu tiên!
            </div>
          ) : (
            <>
              <div className="table-wrap" style={{ overflowX: "auto" }}>
                <table className="data-table" style={{ fontSize: 12.5 }}>
                  <thead>
                    <tr>
                      <th style={{ whiteSpace: "nowrap" }}>ID</th>
                      <th style={{ whiteSpace: "nowrap" }}>Thời gian</th>
                      <th style={{ whiteSpace: "nowrap" }}>Service</th>
                      <th style={{ whiteSpace: "nowrap" }}>Hành động</th>
                      <th style={{ whiteSpace: "nowrap" }}>Tác nhân</th>
                      <th style={{ whiteSpace: "nowrap" }}>IP Client</th>
                      <th style={{ whiteSpace: "nowrap" }}>IP Public thật</th>
                      <th style={{ whiteSpace: "nowrap" }}>Trạng thái</th>
                      <th>Nội dung</th>
                      <th className="num-col" style={{ whiteSpace: "nowrap" }}>Xóa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((row) => (
                      <tr key={row.id}>
                        <td className="mono-cell">#{row.id}</td>
                        <td className="mono-cell" style={{ whiteSpace: "nowrap" }}>
                          {row.createdAt ? new Date(row.createdAt).toLocaleString("vi-VN") : "—"}
                        </td>
                        <td className="mono-cell" style={{ whiteSpace: "nowrap" }}>{row.serviceName}</td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          <span style={{ padding: "2px 7px", borderRadius: 6, background: "#f1f5f9", fontSize: 11, fontWeight: 600 }}>
                            {row.action}
                          </span>
                        </td>
                        <td style={{ whiteSpace: "nowrap" }}>{row.actor || "SYSTEM"}</td>
                        <td className="mono-cell" style={{ whiteSpace: "nowrap" }}>{row.ipAddress || "—"}</td>
                        <td className="mono-cell" style={{ whiteSpace: "nowrap", color: "#15803d", fontWeight: 600 }}>
                          {row.publicIp || "—"}
                        </td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 600,
                              background: row.status === "FAILED" ? "#fee2e2" : "#dcfce7",
                              color: row.status === "FAILED" ? "#b91c1c" : "#15803d",
                            }}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td style={{ maxWidth: 320 }}>{row.message || "—"}</td>
                        <td className="num-col">
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteAuditLog(row.id)}
                          >
                            Xóa
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="pagination-bar" style={{ padding: "11px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="tabular" style={{ fontSize: 12.5 }}>
                  Trang <strong>{auditTotalPages === 0 ? 0 : auditPage + 1}</strong> / {auditTotalPages} · Tổng {auditTotal} log
                </span>
                <div className="pagination-controls" style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="btn btn-outline btn-sm" disabled={auditPage <= 0} onClick={() => loadAuditLogs(auditPage - 1)}>
                    Trước
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" disabled={auditPage + 1 >= auditTotalPages} onClick={() => loadAuditLogs(auditPage + 1)}>
                    Sau
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      ) : (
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
      )}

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
