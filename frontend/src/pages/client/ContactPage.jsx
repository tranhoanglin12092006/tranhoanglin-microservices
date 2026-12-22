import { useState } from "react";
import { contactService } from "../../services/contactService";
import { readStoredUser } from "../../components/velox/VeloxAuthModal";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";

export default function ContactPage() {
  const user = readStoredUser();
  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedId, setSubmittedId] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");
      setSubmittedId(null);
      const created = await contactService.create({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSubmittedId(created?.id || "OK");
      setForm((prev) => ({
        ...prev,
        subject: "",
        message: "",
      }));
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể gửi liên hệ. Vui lòng thử lại."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="ct-page">
      <div className="news-head">
        <div>
          <div className="sec-kicker">
            <span className="sec-kicker-num">01</span>
            <span>Dữ liệu thật · Product Service (:8081)</span>
          </div>
          <h1 className="news-title">Liên hệ với VÉLOX STUDIO</h1>
          <p className="news-sub">
            Gửi câu hỏi về sản phẩm, đơn hàng, đổi size hoặc hợp tác — tin nhắn sẽ được lưu trực tiếp lên hệ thống.
          </p>
        </div>
      </div>

      <div className="ct-grid">
        {/* Cột trái: Thông tin liên hệ */}
        <aside className="ct-info-card">
          <h2>Thông tin hỗ trợ</h2>
          <p className="ct-info-desc">
            Đội ngũ chăm sóc khách hàng của chúng tôi luôn sẵn sàng hỗ trợ trong giờ làm việc.
          </p>

          <div className="ct-info-list">
            <div className="ct-info-item">
              <div className="ct-icon-box" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <div>
                <span>Địa chỉ showroom chính</span>
                <strong>88 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP.HCM</strong>
              </div>
            </div>

            <div className="ct-info-item">
              <div className="ct-icon-box" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </div>
              <div>
                <span>Hotline hỗ trợ</span>
                <strong className="mono">1900 6886</strong>
              </div>
            </div>

            <div className="ct-info-item">
              <div className="ct-icon-box" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
              </div>
              <div>
                <span>Email</span>
                <strong>hello@veloxstudio.vn</strong>
              </div>
            </div>

            <div className="ct-info-item">
              <div className="ct-icon-box" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <div>
                <span>Giờ mở cửa</span>
                <strong>08:00 – 21:00 (Thứ 2 – Chủ nhật)</strong>
              </div>
            </div>
          </div>
        </aside>

        {/* Cột phải: Form gửi liên hệ thật */}
        <section className="ct-form-card">
          <h2>Gửi tin nhắn cho chúng tôi</h2>
          <p className="ct-form-sub">
            Mọi yêu cầu được lưu vào database và xử lý tại trang Quản trị (<code>/admin/contacts</code>).
          </p>

          {error && (
            <div className="auth-alert auth-alert-error" style={{ marginBottom: 14 }}>
              {error}
            </div>
          )}

          {submittedId && (
            <div className="auth-alert auth-alert-success" style={{ marginBottom: 14 }}>
              Gửi liên hệ thành công! Mã yêu cầu của bạn là <strong>#{submittedId}</strong>. Chúng tôi sẽ phản hồi sớm nhất qua email hoặc điện thoại.
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="ct-row-2">
              <div className="auth-field">
                <label htmlFor="ctName">Họ và tên *</label>
                <input
                  id="ctName"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="Nguyễn Văn A"
                />
              </div>
              <div className="auth-field">
                <label htmlFor="ctPhone">Số điện thoại</label>
                <input
                  id="ctPhone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="0912345678"
                />
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="ctEmail">Email *</label>
              <input
                id="ctEmail"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="name@example.com"
              />
            </div>

            <div className="auth-field">
              <label htmlFor="ctSubject">Chủ đề *</label>
              <input
                id="ctSubject"
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                placeholder="VD: Tư vấn chọn size giày / Kiểm tra đơn hàng"
              />
            </div>

            <div className="auth-field">
              <label htmlFor="ctMessage">Nội dung tin nhắn *</label>
              <textarea
                id="ctMessage"
                rows="5"
                required
                className="ct-textarea"
                value={form.message}
                onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                placeholder="Nhập chi tiết câu hỏi hoặc yêu cầu hỗ trợ của bạn..."
              />
            </div>

            <button type="submit" className="auth-submit-btn" style={{ maxWidth: 260 }} disabled={submitting}>
              {submitting ? "Đang gửi..." : "Gửi liên hệ"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
