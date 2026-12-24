import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { userService } from "../../services/userService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1 = nhập email, 2 = nhập OTP + mật khẩu mới
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSendOtp(e) {
    e.preventDefault();
    try {
      setLoading(true);
      setError("");
      setSuccess("");
      const res = await userService.forgotPassword(email.trim());
      setSuccess(res?.message || "Đã gửi mã OTP 6 số tới email của bạn.");
      setStep(2);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể gửi mã OTP. Vui lòng kiểm tra lại email."));
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      setSuccess("");
      const res = await userService.resetPassword({
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      });
      setSuccess(res?.message || "Đặt lại mật khẩu thành công!");
      setTimeout(() => navigate("/login", { replace: true }), 1200);
    } catch (err) {
      setError(extractErrorMessage(err, "Mã OTP không hợp lệ hoặc đã hết hạn."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 460, margin: "48px auto", padding: "0 20px" }}>
      <div
        style={{
          background: "#ffffff",
          border: "1px solid var(--vx-line, #e4e4e7)",
          borderRadius: 18,
          padding: "32px 28px",
          boxShadow: "0 12px 32px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ marginBottom: 20 }}>
          <div className="sec-eyebrow" style={{ marginBottom: 4 }}>Khôi phục tài khoản</div>
          <h1 style={{ margin: "0 0 6px", fontSize: 24, fontWeight: 700 }}>Quên mật khẩu</h1>
          <p style={{ margin: 0, fontSize: 13.5, color: "#6b7280", lineHeight: 1.55 }}>
            {step === 1
              ? "Nhập địa chỉ email đã đăng ký. Hệ thống sẽ gửi mã OTP 6 số (hiệu lực 10 phút) qua Gmail."
              : `Nhập mã OTP 6 số đã gửi tới ${email} và mật khẩu mới của bạn.`}
          </p>
        </div>

        {error && <div className="auth-alert auth-alert-error" style={{ marginBottom: 14 }}>{error}</div>}
        {success && (
          <div
            className="auth-alert"
            style={{
              marginBottom: 14,
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              color: "#166534",
            }}
          >
            {success}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleSendOtp} className="auth-form">
            <div className="auth-field">
              <label htmlFor="fpEmail">Email tài khoản</label>
              <input
                id="fpEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>
            <button type="submit" className="auth-submit-btn" disabled={loading}>
              {loading ? "Đang gửi mã OTP..." : "Gửi mã OTP qua email"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="auth-form">
            <div className="auth-field">
              <label htmlFor="fpOtp">Mã OTP (6 chữ số)</label>
              <input
                id="fpOtp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                style={{ letterSpacing: "0.22em", fontFamily: "monospace", fontWeight: 700 }}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="fpNewPw">Mật khẩu mới</label>
              <input
                id="fpNewPw"
                type="password"
                minLength={6}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
              />
            </div>
            <div className="auth-field">
              <label htmlFor="fpConfirmPw">Xác nhận mật khẩu mới</label>
              <input
                id="fpConfirmPw"
                type="password"
                minLength={6}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
              />
            </div>
            <button type="submit" className="auth-submit-btn" disabled={loading}>
              {loading ? "Đang cập nhật..." : "Đặt lại mật khẩu"}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ marginTop: 6 }}
              onClick={() => setStep(1)}
            >
              Gửi lại mã OTP
            </button>
          </form>
        )}

        <div style={{ marginTop: 20, textAlign: "center", fontSize: 13.5 }}>
          <Link to="/login" style={{ color: "#111111", fontWeight: 600, textDecoration: "underline" }}>
            &larr; Quay lại đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}
