import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import "../styles/veloxHome.css";
import { LS_KEY } from "../data/veloxData";
import { VeloxIconSprite } from "../components/velox/VeloxIcons";
import VeloxHeader from "../components/velox/VeloxHeader";
import { readStoredUser } from "../components/velox/VeloxAuthModal";

function readStoredMeta() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        theme: parsed.theme === "dark" ? "dark" : "light",
        points: Number(parsed.points) || 2230,
        wishCount: Array.isArray(parsed.wished) ? parsed.wished.length : 0,
      };
    }
  } catch {
    // ignore
  }
  return { theme: "light", points: 2230, wishCount: 0 };
}

export default function ClientLayout({ cartCount }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isHome = pathname === "/";
  const [meta, setMeta] = useState(readStoredMeta);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    setMeta(readStoredMeta());
  }, [pathname]);

  useEffect(() => {
    if (isHome) return undefined;
    const onScroll = () => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollPct(Math.max(0, Math.min(1, window.scrollY / docH)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2400);
  };

  const toggleTheme = () => {
    setMeta((prev) => {
      const next = prev.theme === "dark" ? "light" : "dark";
      try {
        const raw = localStorage.getItem(LS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        localStorage.setItem(LS_KEY, JSON.stringify({ ...parsed, theme: next }));
      } catch {
        // ignore
      }
      return { ...prev, theme: next };
    });
  };

  const copyPromo = () => {
    navigator.clipboard?.writeText("VELOX20").catch(() => {});
    showToast("Đã sao chép mã VELOX20 (-20%)");
  };

  // Trang chủ (/) tự quản lý Header/Footer/Modals VÉLOX đầy đủ
  if (isHome) {
    return <Outlet />;
  }

  return (
    <div
      className="velox-home"
      data-theme={meta.theme}
      style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}
    >
      <VeloxIconSprite />

      {/* Dùng chung đúng component VeloxHeader với trang chủ để đồng bộ 100% */}
      <VeloxHeader
        isHome={false}
        uiTheme={meta.theme}
        activeSection=""
        scrollPct={scrollPct}
        memberPoints={meta.points}
        wishCount={meta.wishCount}
        cartCount={cartCount}
        mobileNavOpen={mobileOpen}
        onCopyPromo={copyPromo}
        onOpenMobileNav={() => setMobileOpen(true)}
        onCloseMobileNav={() => setMobileOpen(false)}
        onOpenSearch={() => navigate("/#collection")}
        onToggleTheme={toggleTheme}
        onOpenShortcuts={() => navigate("/")}
        onOpenTrack={() =>
          navigate(readStoredUser() ? "/profile?tab=orders" : "/login", {
            state: readStoredUser()
              ? undefined
              : { from: "/profile?tab=orders", notice: "Vui lòng đăng nhập để xem lịch sử đơn hàng." },
          })
        }
        onOpenMember={() => navigate("/")}
        onOpenWish={() => navigate("/")}
        onOpenCart={() => {
          if (!readStoredUser()) {
            showToast("Vui lòng đăng nhập để xem giỏ hàng.");
            navigate("/login", {
              state: { from: pathname, notice: "Vui lòng đăng nhập để sử dụng giỏ hàng." },
            });
            return;
          }
          navigate("/products");
        }}
        onOpenSize={() => navigate("/")}
      />

      <div
        className={`overlay${mobileOpen ? " open" : ""}`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Nội dung trang con */}
      <main style={{ flex: 1, background: "var(--bg)", color: "var(--ink)", padding: "40px 0 64px" }}>
        <div className="container">
          <Outlet />
        </div>
      </main>

      {/* Footer đồng bộ VÉLOX STUDIO */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-col">
              <div className="footer-brand">
                <span
                  className="brand-mark"
                  style={{ background: "var(--dark-ink)", color: "var(--dark)" }}
                  aria-hidden="true"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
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
              </div>
              <p style={{ maxWidth: "34ch" }}>
                Thương hiệu giày chạy bộ hiệu năng cao dành cho cộng đồng runner Việt Nam.
              </p>
            </div>
            <div className="footer-col">
              <h4>Sản phẩm</h4>
              <ul>
                <li><Link to="/">Sân khấu 12 phối màu</Link></li>
                <li><Link to="/#flash-sale">Flash Sale giờ vàng</Link></li>
                <li><Link to="/products">Bộ sưu tập đầy đủ</Link></li>
                <li><Link to="/#anatomy">Cấu tạo giải phẫu</Link></li>
                <li><Link to="/#finder">Tư vấn chọn giày</Link></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Hỗ trợ khách hàng</h4>
              <ul>
                <li><Link to="/#stores">Hệ thống cửa hàng</Link></li>
                <li><Link to="/#faq">Câu hỏi thường gặp</Link></li>
                <li><Link to="/admin">Trang Quản trị hệ thống</Link></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Liên hệ &amp; Thanh toán</h4>
              <p>
                88 Nguyễn Huệ, Quận 1, TP.HCM
                <br />
                Hotline: <span className="mono">1900 6886</span> (08:00 – 21:00)
                <br />
                hello@veloxstudio.vn
              </p>
              <div className="pay-row">
                <span className="pay-chip">COD</span>
                <span className="pay-chip">VNPAY</span>
                <span className="pay-chip">MOMO</span>
                <span className="pay-chip">VISA</span>
                <span className="pay-chip">MC</span>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 VÉLOX STUDIO Vietnam</span>
            <span>Điều khoản sử dụng · Chính sách bảo mật</span>
          </div>
        </div>
      </footer>

      <div className={`toast${toastMsg ? " show" : ""}`} role="status" aria-live="polite">
        {toastMsg}
      </div>
    </div>
  );
}
