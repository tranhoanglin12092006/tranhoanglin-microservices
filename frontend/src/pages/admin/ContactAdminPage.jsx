import { useEffect, useMemo, useState } from "react";
import { contactService } from "../../services/contactService";
import { notificationService } from "../../services/notificationService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import PaginationBar from "../../components/PaginationBar";

const STATUS_LABELS = {
  NEW: "Mới",
  IN_PROGRESS: "Đang xử lý",
  RESOLVED: "Đã phản hồi",
};

function formatDateTime(raw) {
  if (!raw) return "—";
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? String(raw) : d.toLocaleString("vi-VN");
}

export default function ContactAdminPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [keyword, setKeyword] = useState("");
  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState("NEW");
  const [editNote, setEditNote] = useState("");
  const [replyMessage, setReplyMessage] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [page, setPage] = useState(0);
  const pageSize = 10;

  async function loadContacts() {
    try {
      setLoading(true);
      setError("");
      const data = await contactService.getAll();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải danh sách liên hệ."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContacts();
  }, []);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return items.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (c.fullName || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.subject || "").toLowerCase().includes(q) ||
        (c.message || "").toLowerCase().includes(q)
      );
    });
  }, [items, keyword, statusFilter]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paged = useMemo(
    () => filtered.slice(page * pageSize, (page + 1) * pageSize),
    [filtered, page]
  );

  useEffect(() => {
    setPage(0);
  }, [keyword, statusFilter]);

  const openDetail = (c) => {
    setSelected(c);
    setEditStatus(c.status || "NEW");
    setEditNote(c.adminNote || "");
    setReplyMessage("");
  };

  async function handleSendReplyEmail() {
    if (!selected) return;
    if (!selected.email) {
      setError("Liên hệ này không có địa chỉ email để phản hồi.");
      return;
    }
    if (!replyMessage.trim()) {
      setError("Vui lòng nhập nội dung phản hồi cho khách hàng.");
      return;
    }
    try {
      setSendingReply(true);
      setError("");
      setSuccess("");
      await notificationService.sendContactReply({
        to: selected.email,
        fullName: selected.fullName || "",
        subject: selected.subject || "",
        originalMessage: selected.message || "",
        replyMessage: replyMessage.trim(),
      });
      // Ghi nhận nhật ký hoạt động gửi email phản hồi vào notification-service (:8088)
      await notificationService
        .create({
          customerId: 1,
          orderId: 0,
          type: "CONTACT_REPLY",
          channel: "EMAIL",
          title: `Đã gửi email phản hồi tới ${selected.fullName || selected.email}`,
          message: `Chủ đề "${selected.subject || "Liên hệ"}" · ${replyMessage.trim()}`,
        })
        .catch(() => {});
      const stamp = new Date().toLocaleString("vi-VN");
      const nextNote = [
        editNote.trim(),
        `[Đã gửi email lúc ${stamp}]: ${replyMessage.trim()}`,
      ]
        .filter(Boolean)
        .join("\n");
      await contactService.updateStatus(selected.id, {
        status: "RESOLVED",
        adminNote: nextNote,
      });
      setSuccess(`Đã gửi email phản hồi tới ${selected.email} và chuyển trạng thái thành Đã phản hồi.`);
      setSelected(null);
      setReplyMessage("");
      await loadContacts();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể gửi email phản hồi. Vui lòng kiểm tra Notification Service (:8088)."));
    } finally {
      setSendingReply(false);
    }
  }

  async function handleSaveStatus(e) {
    e.preventDefault();
    if (!selected) return;
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      await contactService.updateStatus(selected.id, {
        status: editStatus,
        adminNote: editNote,
      });
      setSuccess(`Đã cập nhật trạng thái liên hệ #${selected.id}.`);
      setSelected(null);
      await loadContacts();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể cập nhật trạng thái."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Bạn có chắc muốn xóa liên hệ #${id}?`)) return;
    try {
      setError("");
      setSuccess("");
      await contactService.remove(id);
      setSuccess(`Đã xóa liên hệ #${id}.`);
      if (selected?.id === id) setSelected(null);
      await loadContacts();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa liên hệ."));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Liên hệ khách hàng</h1>
          <p className="ad-dash-sub">Tin nhắn gửi từ trang /contact (Product Service :8081)</p>
        </div>
        <span className="ad-mono-tag tabular">{filtered.length} liên hệ</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <section className="admin-card">
        <div className="admin-toolbar">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm tên, email, chủ đề hoặc nội dung..."
            style={{ flex: 1, minWidth: 220 }}
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 170 }}
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="NEW">Mới</option>
            <option value="IN_PROGRESS">Đang xử lý</option>
            <option value="RESOLVED">Đã phản hồi</option>
          </select>
        </div>

        {loading ? (
          <div className="ad-empty">Đang tải danh sách liên hệ...</div>
        ) : filtered.length === 0 ? (
          <div className="ad-empty">Chưa có tin nhắn liên hệ nào.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 64 }}>ID</th>
                    <th>Người gửi</th>
                    <th>Chủ đề</th>
                    <th>Trạng thái</th>
                    <th>Ngày gửi</th>
                    <th className="num-col" style={{ width: 160 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((c) => (
                    <tr key={c.id}>
                      <td className="mono-cell">#{c.id}</td>
                      <td>
                        <div style={{ fontWeight: 500, color: "var(--ad-ink)" }}>{c.fullName}</div>
                        <div className="muted-cell" style={{ fontSize: 12 }}>
                          {c.email}
                          {c.phone ? ` · ${c.phone}` : ""}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{c.subject}</div>
                        <div
                          style={{
                            fontSize: 12,
                            color: "var(--ad-muted)",
                            maxWidth: 320,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {c.message}
                        </div>
                      </td>
                      <td>
                        <span className={`ad-qty-pill ${c.status === "RESOLVED" ? "" : "low"}`}>
                          {STATUS_LABELS[c.status] || c.status}
                        </span>
                      </td>
                      <td className="mono-cell" style={{ whiteSpace: "nowrap" }}>
                        {formatDateTime(c.createdAt)}
                      </td>
                      <td className="num-col" style={{ whiteSpace: "nowrap" }}>
                        <div className="table-actions">
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => openDetail(c)}>
                            Xem
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}>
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
              totalElements={filtered.length}
              unitLabel="liên hệ"
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      {selected && (
        <div className="ad-modal-overlay" role="dialog" aria-modal="true" onClick={() => setSelected(null)}>
          <div className="ad-modal" style={{ width: "min(560px, 100%)" }} onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>Chi tiết liên hệ #{selected.id}</h2>
              <button type="button" className="ad-modal-close" onClick={() => setSelected(null)} aria-label="Đóng">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form id="contactDetailForm" onSubmit={handleSaveStatus} className="ad-modal-body form-stack">
              <div style={{ padding: "12px 14px", borderRadius: 10, background: "var(--ad-bg)", border: "1px solid var(--ad-line)" }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{selected.subject}</div>
                <div style={{ fontSize: 12.5, color: "var(--ad-muted)", marginBottom: 10 }}>
                  {selected.fullName} · {selected.email}
                  {selected.phone ? ` · ${selected.phone}` : ""}
                </div>
                <div style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                  {selected.message}
                </div>
              </div>
              <div className="form-group">
                <label>Trạng thái xử lý</label>
                <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                  <option value="NEW">Mới</option>
                  <option value="IN_PROGRESS">Đang xử lý</option>
                  <option value="RESOLVED">Đã phản hồi</option>
                </select>
              </div>
              <div className="form-group">
                <label>Phản hồi khách hàng qua Email ({selected.email})</label>
                <textarea
                  rows="4"
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Nhập nội dung trả lời sẽ được gửi trực tiếp tới email của khách hàng..."
                />
              </div>
              <div className="form-group">
                <label>Ghi chú nội bộ (admin)</label>
                <textarea
                  rows="2"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Ghi chú nội bộ (không gửi cho khách)..."
                />
              </div>
            </form>
            <div className="ad-modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => setSelected(null)}>
                Đóng
              </button>
              <button type="submit" form="contactDetailForm" className="btn btn-outline" disabled={saving || sendingReply}>
                {saving ? "Đang lưu..." : "Lưu trạng thái"}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={sendingReply || saving}
                onClick={handleSendReplyEmail}
              >
                {sendingReply ? "Đang gửi email..." : "Gửi phản hồi email"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
