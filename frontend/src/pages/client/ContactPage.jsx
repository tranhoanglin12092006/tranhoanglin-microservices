import { useState } from "react";
import { Link } from "react-router-dom";
import { contactService } from "../../services/contactService";
import { readStoredUser } from "../../components/velox/VeloxAuthModal";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";

const TOPIC_CHIPS = [
  "Tư vấn chọn size giày",
  "Kiểm tra đơn hàng",
  "Đổi size / Bảo hành",
  "Hợp tác đại lý",
];

const SERVICE_HIGHLIGHTS = [
  { label: "Đổi size tận nhà", value: "Miễn phí 30 ngày" },
  { label: "Vận chuyển toàn quốc", value: "Freeship từ 3.000.000₫" },
  { label: "Bảo hành chính hãng", value: "12 tháng keo & đế" },
];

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
  const [copiedKey, setCopiedKey] = useState("");

  function handleCopy(key, value) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1600);
  }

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
      <div className="news-head" style={{ paddingBottom: 10, borderBottom: "1px solid var(--hairline)" }}>
        <div>
          <div className="sec-kicker">
            <span className="sec-kicker-num">01</span>
            <span>Hỗ trợ khách hàng · VÉLOX STUDIO</span>
          </div>
          <h1 className="news-title">Liên hệ với VÉLOX STUDIO</h1>
          <p className="news-sub">
            Gửi câu hỏi về sản phẩm, đơn hàng, đổi size hoặc hợp tác — yêu cầu được tiếp nhận trực tiếp trên hệ thống.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link to="/track-order" className="news-count" style={{ textDecoration: "none", fontWeight: 500 }}>
            Tra cứu đơn hàng &rarr;
          </Link>
          <Link to="/tra-cuoc" className="news-count" style={{ textDecoration: "none", fontWeight: 500 }}>
            Tra cước ship &rarr;
          </Link>
        </div>
      </div>

      <div className="ct-grid">
        {/* Cột trái: Thông tin hỗ trợ + cam kết dịch vụ */}
        <aside className="ct-info-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <h2>Thông tin hỗ trợ</h2>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "3px 10px",
                borderRadius: 999,
                background: "rgba(16, 185, 129, 0.14)",
                border: "1px solid rgba(52, 211, 153, 0.3)",
                color: "#6ee7b7",
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#34d399" }} />
              Phản hồi &lt; 15 phút
            </span>
          </div>
          <p className="ct-info-desc">
            Đội ngũ tư vấn giày chạy và chăm sóc đơn hàng của VÉLOX luôn sẵn sàng hỗ trợ bạn mỗi ngày.
          </p>

          <div className="ct-info-list">
            <div className="ct-info-item">
              <div className="ct-icon-box" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <div>
                <span>Showroom chính</span>
                <strong>88 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP.HCM</strong>
              </div>
            </div>

            <div className="ct-info-item" style={{ alignItems: "center" }}>
              <div className="ct-icon-box" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </div>
              <div style={{ flex: 1 }}>
                <span>Hotline hỗ trợ</span>
                <strong className="mono">1900 6886</strong>
              </div>
              <button
                type="button"
                onClick={() => handleCopy("phone", "19006886")}
                style={{
                  padding: "4px 9px",
                  borderRadius: 7,
                  border: "1px solid rgba(255,255,255,0.18)",
                  background: copiedKey === "phone" ? "rgba(16,185,129,0.2)" : "rgba(255,255,255,0.06)",
                  color: copiedKey === "phone" ? "#6ee7b7" : "#e2e8f0",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {copiedKey === "phone" ? "Đã chép" : "Sao chép"}
              </button>
            </div>

            <div className="ct-info-item" style={{ alignItems: "center" }}>
              <div className="ct-icon-box" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span>Email</span>
                <strong style={{ wordBreak: "break-all" }}>hello@veloxstudio.vn</strong>
              </div>
              <button
                type="button"
                onClick={() => handleCopy("email", "hello@veloxstudio.vn")}
                style={{
                  padding: "4px 9px",
                  borderRadius: 7,
                  border: "1px solid rgba(255,255,255,0.18)",
                  background: copiedKey === "email" ? "rgba(16,185,129,0.2)" : "rgba(255,255,255,0.06)",
                  color: copiedKey === "email" ? "#6ee7b7" : "#e2e8f0",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {copiedKey === "email" ? "Đã chép" : "Sao chép"}
              </button>
            </div>

            <div className="ct-info-item">
              <div className="ct-icon-box" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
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

          <div
            style={{
              marginTop: "auto",
              paddingTop: 14,
              borderTop: "1px solid rgba(255,255,255,0.1)",
              display: "grid",
              gap: 8,
            }}
          >
            {SERVICE_HIGHLIGHTS.map((item) => (
              <div
                key={item.label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 12.5,
                  padding: "7px 10px",
                  borderRadius: 9,
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <span style={{ color: "rgba(245,245,242,0.68)" }}>{item.label}</span>
                <strong style={{ color: "#f8fafc", fontWeight: 600 }}>{item.value}</strong>
              </div>
            ))}
          </div>
        </aside>

        {/* Cột phải: Form gửi liên hệ thật */}
        <section className="ct-form-card">
          <h2>Gửi tin nhắn cho chúng tôi</h2>
          <p className="ct-form-sub">
            Mọi yêu cầu được lưu trực tiếp vào hệ thống và phản hồi qua email hoặc điện thoại của bạn.
          </p>

          {error && (
            <div className="auth-alert auth-alert-error" style={{ marginBottom: 12 }}>
              {error}
            </div>
          )}

          {submittedId && (
            <div className="auth-alert auth-alert-success" style={{ marginBottom: 12 }}>
              Gửi liên hệ thành công! Mã yêu cầu của bạn là <strong>#{submittedId}</strong>. Chúng tôi sẽ phản hồi sớm nhất.
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" style={{ gap: 12 }}>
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
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 4 }}>
                <label htmlFor="ctSubject" style={{ marginBottom: 0 }}>Chủ đề *</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {TOPIC_CHIPS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, subject: topic }))}
                      style={{
                        padding: "2px 9px",
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 500,
                        border: "1px solid",
                        borderColor: form.subject === topic ? "var(--ink)" : "var(--hairline)",
                        background: form.subject === topic ? "var(--ink)" : "var(--surface-raised)",
                        color: form.subject === topic ? "var(--bg)" : "var(--ink-secondary)",
                        cursor: "pointer",
                      }}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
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
                rows="4"
                required
                className="ct-textarea"
                value={form.message}
                onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                placeholder="Nhập chi tiết câu hỏi hoặc yêu cầu hỗ trợ của bạn..."
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <button type="submit" className="auth-submit-btn" style={{ maxWidth: 220, height: 42 }} disabled={submitting}>
                {submitting ? "Đang gửi..." : "Gửi liên hệ"}
              </button>
              <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                Hoặc kiểm tra nhanh trạng thái tại <Link to="/track-order" style={{ color: "var(--ink)", fontWeight: 600 }}>Tra cứu đơn</Link>
              </span>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
