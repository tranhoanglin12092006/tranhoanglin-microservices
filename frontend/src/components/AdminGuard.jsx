import { Link, Navigate, useLocation } from "react-router-dom";
import { readStoredUser, writeStoredUser } from "./velox/VeloxAuthModal";

export default function AdminGuard({ children }) {
  const location = useLocation();
  const user = readStoredUser();

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          notice: "Vui lòng đăng nhập bằng tài khoản ADMIN để truy cập trang quản trị.",
        }}
      />
    );
  }

  const role = String(user.role || "").toUpperCase();
  if (role !== "ADMIN") {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background: "#f5f5f3",
          color: "#161615",
          fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
        }}
      >
        <div
          style={{
            width: "min(460px, 100%)",
            background: "#fff",
            border: "1px solid rgba(22,22,21,0.1)",
            borderRadius: 20,
            padding: "36px 32px",
            textAlign: "center",
            boxShadow: "0 18px 50px rgba(0,0,0,0.08)",
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              margin: "0 auto 16px",
              borderRadius: 14,
              background: "rgba(220,38,38,0.1)",
              color: "#b91c1c",
              display: "grid",
              placeItems: "center",
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <rect x="3" y="11" width="18" height="10" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h1 style={{ margin: "0 0 8px", fontSize: 22, fontWeight: 600 }}>
            Không có quyền truy cập
          </h1>
          <p style={{ margin: "0 0 22px", fontSize: 14, lineHeight: 1.6, color: "#575753" }}>
            Tài khoản <strong>{user.fullName || user.email}</strong> ({role || "USER"}) không có quyền
            vào trang Quản trị. Vui lòng đăng nhập bằng tài khoản <strong>ADMIN</strong>.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <Link
              to="/"
              style={{
                height: 40,
                padding: "0 18px",
                borderRadius: 999,
                border: "1px solid rgba(22,22,21,0.16)",
                color: "#161615",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                fontSize: 13.5,
                fontWeight: 500,
              }}
            >
              Về trang chủ
            </Link>
            <Link
              to="/login"
              onClick={() => writeStoredUser(null)}
              style={{
                height: 40,
                padding: "0 18px",
                borderRadius: 999,
                background: "#161615",
                color: "#fff",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                fontSize: 13.5,
                fontWeight: 600,
              }}
            >
              Đăng nhập tài khoản ADMIN
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
