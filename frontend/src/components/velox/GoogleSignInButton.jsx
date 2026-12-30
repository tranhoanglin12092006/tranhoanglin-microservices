import { useEffect, useRef, useState } from "react";
import { userService } from "../../services/userService";
import { extractErrorMessage } from "../SimpleCatalogAdmin";

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  "59708232645-9nd0lvjrh8j5bl2haflnf6jr1ulv1956.apps.googleusercontent.com";

/**
 * Nút Đăng nhập / Đăng ký chính thức bằng Google Identity Services (OAuth 2.0 ID Token).
 * Backend user-service (:8083) tự kiểm tra token với Google và tự tạo tài khoản nếu email chưa tồn tại.
 */
export default function GoogleSignInButton({
  text = "signin_with", // "signin_with" | "signup_with" | "continue_with"
  onSuccess,
  onError,
}) {
  const btnRef = useRef(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer = null;

    function renderGoogleBtn() {
      if (cancelled || !btnRef.current) return;
      if (!window.google?.accounts?.id) {
        timer = setTimeout(renderGoogleBtn, 250);
        return;
      }

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) {
            onError?.("Không nhận được thông tin xác thực từ Google.");
            return;
          }
          try {
            setBusy(true);
            const data = await userService.googleLogin(response.credential);
            onSuccess?.(data);
          } catch (err) {
            onError?.(extractErrorMessage(err, "Đăng nhập bằng Google thất bại."));
          } finally {
            setBusy(false);
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      btnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(btnRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        shape: "pill",
        text,
        locale: "vi",
        width: Math.min(360, btnRef.current.parentElement?.clientWidth || 320),
      });
    }

    renderGoogleBtn();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [text]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: "100%",
        opacity: busy ? 0.65 : 1,
        pointerEvents: busy ? "none" : "auto",
      }}
    >
      <div
        ref={btnRef}
        style={{
          display: "flex",
          justifyContent: "center",
          width: "100%",
          minHeight: 42,
        }}
      />
      {busy && (
        <span style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
          Đang xác thực tài khoản Google...
        </span>
      )}
    </div>
  );
}
