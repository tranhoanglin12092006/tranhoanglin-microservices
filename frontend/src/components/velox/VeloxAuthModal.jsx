import { useEffect, useState } from "react";
import { userService } from "../../services/userService";
import { extractErrorMessage } from "../SimpleCatalogAdmin";
import GoogleSignInButton from "./GoogleSignInButton";

export const VELOX_USER_KEY = "velox_user";

export function readStoredUser() {
  try {
    const raw = localStorage.getItem(VELOX_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeStoredUser(user) {
  try {
    if (user) {
      localStorage.setItem(VELOX_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(VELOX_USER_KEY);
    }
    window.dispatchEvent(new Event("velox-auth-change"));
  } catch {
    // ignore storage errors
  }
}

export default function VeloxAuthModal({
  open,
  initialMode = "login",
  onClose,
  onAuthSuccess,
}) {
  const [mode, setMode] = useState(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
  });

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError("");
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isRegister = mode === "register";

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");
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
      onAuthSuccess?.(data, isRegister ? "register" : "login");
      setForm({ fullName: "", email: "", phone: "", password: "" });
      onClose?.();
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
    <div
      className="velox-auth-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={isRegister ? "Đăng ký tài khoản" : "Đăng nhập tài khoản"}
      onClick={onClose}
    >
      <div className="velox-auth-modal" onClick={(e) => e.stopPropagation()}>
        <div className="velox-auth-head">
          <div>
            <h2>{isRegister ? "Tạo tài khoản mới" : "Đăng nhập VÉLOX"}</h2>
            <p>
              {isRegister
                ? "Đăng ký để theo dõi đơn hàng và tích điểm thành viên."
                : "Chào mừng bạn quay lại VÉLOX STUDIO."}
            </p>
          </div>
          <button
            type="button"
            className="velox-auth-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="velox-auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={!isRegister ? "active" : ""}
            onClick={() => switchMode("login")}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={isRegister ? "active" : ""}
            onClick={() => switchMode("register")}
          >
            Đăng ký
          </button>
        </div>

        <form onSubmit={handleSubmit} className="velox-auth-form">
          {error && <div className="velox-auth-error">{error}</div>}

          {isRegister && (
            <div className="velox-auth-field">
              <label htmlFor="authFullName">Họ và tên</label>
              <input
                id="authFullName"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Nguyễn Văn A"
                required
              />
            </div>
          )}

          <div className="velox-auth-field">
            <label htmlFor="authEmail">Email</label>
            <input
              id="authEmail"
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="name@example.com"
              required
            />
          </div>

          {isRegister && (
            <div className="velox-auth-field">
              <label htmlFor="authPhone">Số điện thoại</label>
              <input
                id="authPhone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="0912345678"
                required
              />
            </div>
          )}

          <div className="velox-auth-field">
            <label htmlFor="authPassword">Mật khẩu</label>
            <input
              id="authPassword"
              type="password"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Tối thiểu 4 ký tự"
              minLength={isRegister ? 4 : 1}
              required
            />
          </div>

          <button type="submit" className="velox-auth-submit" disabled={submitting}>
            {submitting
              ? "Đang xử lý..."
              : isRegister
              ? "Đăng ký tài khoản"
              : "Đăng nhập"}
          </button>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              margin: "12px 0",
              color: "#9ca3af",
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
              onAuthSuccess?.(data, isRegister ? "register" : "login");
              onClose?.();
            }}
            onError={(msg) => setError(msg || "Đăng nhập bằng Google thất bại.")}
          />

          <p className="velox-auth-switch">
            {isRegister ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
            <button
              type="button"
              onClick={() => switchMode(isRegister ? "login" : "register")}
            >
              {isRegister ? "Đăng nhập ngay" : "Đăng ký miễn phí"}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
