import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { userService } from "../../services/userService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import { readStoredUser, writeStoredUser } from "../../components/velox/VeloxAuthModal";
import GoogleSignInButton from "../../components/velox/GoogleSignInButton";
import { SHOES } from "../../data/veloxData";
import VeloxFitImg from "../../components/velox/VeloxFitImg";

export default function AuthPage({ mode = "login" }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
  });

  // Nếu đã đăng nhập rồi thì hiện thông báo nhẹ hoặc chuyển về trang phù hợp
  const currentUser = readStoredUser();
  const redirectNotice = location.state?.notice || "";
  const showcaseShoe = SHOES[5] || SHOES[0]; // Aero Drift

  useEffect(() => {
    setError("");
    setSuccess("");
    setShowPassword(false);
  }, [mode, location.pathname]);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      let data;
      if (isRegister) {
        data = await userService.register({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
        });
      } else {
        data = await userService.login({
          email: form.email.trim(),
          password: form.password,
        });
      }

      writeStoredUser(data);
      setSuccess(
        data?.message ||
          (isRegister
            ? "Đăng ký tài khoản thành công! Đang chuyển hướng..."
            : "Đăng nhập thành công! Đang chuyển hướng...")
      );

      const target =
        location.state?.from ||
        (String(data?.role || "").toUpperCase() === "ADMIN" ? "/admin" : "/");

      setTimeout(() => {
        navigate(target, { replace: true });
      }, 650);
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          isRegister
            ? "Đăng ký thất bại. Vui lòng kiểm tra lại thông tin."
            : "Email hoặc mật khẩu chưa chính xác."
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-shell">
        {/* Cột trái: Visual Storytelling VÉLOX STUDIO */}
        <aside className="auth-visual">
          <div className="auth-visual-top">
            <Link to="/" className="auth-brand-link">
              <span className="auth-brand-mark" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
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
            </Link>
            <span className="auth-live-pill">
              <span className="auth-live-dot" />
              User Service :8083
            </span>
          </div>

          <div className="auth-visual-shoe">
            <div className="auth-shoe-glow" aria-hidden="true" />
            <div className="auth-shoe-frame">
              <VeloxFitImg shoe={showcaseShoe} width={1600} />
            </div>
          </div>

          <div className="auth-visual-copy">
            <h1>
              {isRegister
                ? "Bắt đầu hành trình chạy bộ cùng VÉLOX."
                : "Chào mừng bạn trở lại đường chạy."}
            </h1>
            <p>
              Đồng bộ tài khoản trực tiếp từ hệ thống microservices để theo dõi đơn hàng,
              lưu phối màu yêu thích và nhận ưu đãi thành viên.
            </p>
            <ul className="auth-perks">
              <li>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span>Theo dõi đơn hàng &amp; lịch sử mua sắm real-time</span>
              </li>
              <li>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span>Miễn phí vận chuyển cho đơn từ 3.000.000₫</span>
              </li>
              <li>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span>Đổi size tận nhà miễn phí trong 30 ngày</span>
              </li>
            </ul>
          </div>
        </aside>

        {/* Cột phải: Form Đăng nhập / Đăng ký */}
        <section className="auth-panel">
          <div className="auth-panel-inner">
            <div className="auth-panel-head">
              <h2>{isRegister ? "Tạo tài khoản mới" : "Đăng nhập tài khoản"}</h2>
              <p>
                {isRegister
                  ? "Nhập thông tin bên dưới để đăng ký tài khoản khách hàng."
                  : "Sử dụng email và mật khẩu đã đăng ký trên hệ thống."}
              </p>
            </div>

            <div className="auth-tabs" role="tablist" aria-label="Chọn đăng nhập hoặc đăng ký">
              <Link
                to="/login"
                role="tab"
                aria-selected={!isRegister}
                className={!isRegister ? "active" : ""}
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                role="tab"
                aria-selected={isRegister}
                className={isRegister ? "active" : ""}
              >
                Đăng ký
              </Link>
            </div>

            {currentUser && !success && (
              <div className="auth-notice">
                Bạn đang đăng nhập với <strong>{currentUser.fullName || currentUser.email}</strong>.{" "}
                <button
                  type="button"
                  onClick={() => {
                    writeStoredUser(null);
                    navigate(0);
                  }}
                >
                  Đăng xuất
                </button>
              </div>
            )}

            {redirectNotice && !error && !success && (
              <div className="auth-alert auth-alert-error" role="alert">
                {redirectNotice}
              </div>
            )}
            {error && (
              <div className="auth-alert auth-alert-error" role="alert">
                {error}
              </div>
            )}
            {success && (
              <div className="auth-alert auth-alert-success" role="status">
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form">
              {isRegister && (
                <div className="auth-field">
                  <label htmlFor="pageFullName">Họ và tên</label>
                  <input
                    id="pageFullName"
                    type="text"
                    autoComplete="name"
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Nguyễn Văn A"
                    required
                  />
                </div>
              )}

              <div className="auth-field">
                <label htmlFor="pageEmail">Email</label>
                <input
                  id="pageEmail"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="name@example.com"
                  required
                />
              </div>

              {isRegister && (
                <div className="auth-field">
                  <label htmlFor="pagePhone">Số điện thoại</label>
                  <input
                    id="pagePhone"
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="0912345678"
                    required
                  />
                </div>
              )}

              <div className="auth-field">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor="pagePassword">Mật khẩu</label>
                  {!isRegister && (
                    <Link
                      to="/forgot-password"
                      style={{ fontSize: 12, color: "var(--ink-muted, #6b7280)", textDecoration: "underline" }}
                    >
                      Quên mật khẩu?
                    </Link>
                  )}
                </div>
                <div className="auth-pw-wrap">
                  <input
                    id="pagePassword"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder={isRegister ? "Tối thiểu 4 ký tự" : "Nhập mật khẩu của bạn"}
                    minLength={isRegister ? 4 : 1}
                    required
                  />
                  <button
                    type="button"
                    className="auth-pw-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {showPassword ? (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19" />
                        <path d="M1 1l22 22" />
                      </svg>
                    ) : (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button type="submit" className="auth-submit-btn" disabled={submitting}>
                {submitting
                  ? isRegister
                    ? "Đang tạo tài khoản..."
                    : "Đang đăng nhập..."
                  : isRegister
                  ? "Đăng ký tài khoản"
                  : "Đăng nhập"}
              </button>
            </form>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                margin: "16px 0 14px",
                color: "var(--ink-muted, #9ca3af)",
                fontSize: 12,
              }}
            >
              <span style={{ flex: 1, height: 1, background: "rgba(15,23,42,0.12)" }} />
              <span>hoặc</span>
              <span style={{ flex: 1, height: 1, background: "rgba(15,23,42,0.12)" }} />
            </div>

            <GoogleSignInButton
              text={isRegister ? "signup_with" : "signin_with"}
              onSuccess={(data) => {
                setError("");
                writeStoredUser(data);
                setSuccess(data?.message || "Đăng nhập bằng Google thành công!");
                const target =
                  location.state?.from ||
                  (String(data?.role || "").toUpperCase() === "ADMIN" ? "/admin" : "/");
                setTimeout(() => navigate(target, { replace: true }), 500);
              }}
              onError={(msg) => {
                setSuccess("");
                setError(msg || "Đăng nhập bằng Google thất bại.");
              }}
            />

            <div className="auth-panel-foot">
              <p>
                {isRegister ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
                <Link to={isRegister ? "/login" : "/register"}>
                  {isRegister ? "Đăng nhập ngay" : "Đăng ký miễn phí"}
                </Link>
              </p>
              <Link to="/" className="auth-back-home">
                &larr; Quay lại trang chủ
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
