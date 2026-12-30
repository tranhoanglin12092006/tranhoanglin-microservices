import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import VeloxIcon from "./VeloxIcons";
import HeaderActivityBell from "./HeaderActivityBell";
import { readStoredUser, writeStoredUser } from "./VeloxAuthModal";
import { loadWishlist } from "../../utils/wishlistStorage";

export default function VeloxHeader({
  isHome = true,
  uiTheme,
  scrollPct = 0,
  wishCount = 0,
  cartCount = 0,
  cartBump = false,
  mobileNavOpen = false,
  onCopyPromo,
  onOpenMobileNav,
  onCloseMobileNav,
  onOpenSearch,
  onToggleTheme,
  onOpenShortcuts,
  onOpenTrack,
  onOpenWish,
  onOpenCart,
  onOpenSize,
  cartBtnRef,
}) {
  const [user, setUser] = useState(readStoredUser);
  const [liveWishCount, setLiveWishCount] = useState(() => loadWishlist(readStoredUser()).length);

  useEffect(() => {
    const syncUser = () => {
      const next = readStoredUser();
      setUser(next);
      setLiveWishCount(loadWishlist(next).length);
    };
    const syncWish = () => setLiveWishCount(loadWishlist(readStoredUser()).length);
    window.addEventListener("velox-auth-change", syncUser);
    window.addEventListener("velox-wish-change", syncWish);
    window.addEventListener("storage", syncUser);
    return () => {
      window.removeEventListener("velox-auth-change", syncUser);
      window.removeEventListener("velox-wish-change", syncWish);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  const handleLogout = () => {
    writeStoredUser(null);
    setUser(null);
    onCloseMobileNav?.();
  };

  return (
    <>
      {/* Thanh thông báo khuyến mãi */}
      <div className="promo-bar">
        <span className="promo-msg">
          Ưu đãi cuối năm — Nhập mã <strong>GIAM10</strong> giảm 10%, miễn phí vận chuyển từ{" "}
          <span className="mono">3.000.000₫</span>
        </span>
        <button type="button" className="promo-copy" onClick={onCopyPromo}>
          <VeloxIcon name="copy" style={{ width: 12, height: 12 }} />
          <span>GIAM10</span>
        </button>
        <Link to="/products" className="promo-link">
          Xem sản phẩm <VeloxIcon name="arrow-right" style={{ width: 12, height: 12 }} />
        </Link>
      </div>

      {/* Header chính dính trên cùng */}
      <header className="site-header">
        <div className="header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={onOpenMobileNav}
              aria-label="Mở menu"
            >
              <VeloxIcon name="menu" className="ico ico-lg" />
            </button>
            <Link to="/" className="brand">
              <span className="brand-mark" aria-hidden="true">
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
          </div>

          <nav className="nav-links" aria-label="Điều hướng chính">
            <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>
              Trang chủ
            </NavLink>
            <NavLink to="/products" className={({ isActive }) => (isActive ? "active" : "")}>
              Sản phẩm
            </NavLink>
            <NavLink to="/track-order" className={({ isActive }) => (isActive ? "active" : "")}>
              Tra cứu đơn
            </NavLink>
            <NavLink to="/tra-cuoc" className={({ isActive }) => (isActive ? "active" : "")}>
              Tra cước
            </NavLink>
            <NavLink to="/news" className={({ isActive }) => (isActive ? "active" : "")}>
              Tin tức
            </NavLink>
            <NavLink to="/contact" className={({ isActive }) => (isActive ? "active" : "")}>
              Liên hệ
            </NavLink>
            <NavLink to="/admin" className={({ isActive }) => (isActive ? "active" : "")}>
              Quản trị
            </NavLink>
          </nav>

          <div className="header-actions">
            <button type="button" className="nav-tool" onClick={onOpenSearch} aria-label="Tìm kiếm">
              <VeloxIcon name="search" />
              <span className="kbd kbd-hide-sm">/</span>
            </button>
            <button
              type="button"
              className="nav-tool nav-icon-only"
              onClick={onToggleTheme}
              aria-label="Chuyển giao diện sáng tối"
              title="Đổi nền Sáng/Tối (T)"
            >
              <VeloxIcon name={uiTheme === "dark" ? "sun" : "moon"} />
            </button>
            {isHome && (
              <button
                type="button"
                className="nav-tool nav-icon-only kbd-hide-sm"
                onClick={onOpenShortcuts}
                aria-label="Phím tắt"
                title="Phím tắt (?)"
              >
                <VeloxIcon name="keyboard" />
              </button>
            )}
            <Link
              to="/track-order"
              className="nav-tool nav-icon-only"
              aria-label="Tra cứu đơn hàng"
              title="Tra cứu đơn hàng"
            >
              <VeloxIcon name="package" />
            </Link>
            <HeaderActivityBell />
            <Link
              to="/wishlist"
              className="nav-tool"
              aria-label="Yêu thích"
              title="Sản phẩm yêu thích"
            >
              <VeloxIcon name="heart" />
              <span className={`nav-count${liveWishCount > 0 ? " has-items" : ""}`}>{liveWishCount}</span>
            </Link>
            <button
              ref={cartBtnRef}
              type="button"
              className="nav-tool"
              onClick={onOpenCart}
              aria-label="Giỏ hàng"
              title="Giỏ hàng"
            >
              <VeloxIcon name="bag" />
              <span
                className={`nav-count${cartCount > 0 ? " has-items" : ""}${cartBump ? " bump" : ""}`}
              >
                {cartCount}
              </span>
            </button>

            <span className="nav-divider" aria-hidden="true" />

            {user ? (
              <div className="nav-auth-user">
                <Link
                  to="/profile"
                  className="nav-user-pill"
                  title="Xem hồ sơ, đổi mật khẩu & lịch sử đơn hàng"
                  style={{ textDecoration: "none" }}
                >
                  <span className="nav-user-avatar">
                    {(user.fullName || user.email || "U").trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="nav-user-name">{user.fullName || user.email}</span>
                </Link>
                <button type="button" className="nav-auth-btn" onClick={handleLogout}>
                  Đăng xuất
                </button>
              </div>
            ) : (
              <div className="nav-auth-group">
                <Link to="/login" className="nav-auth-btn" onClick={onCloseMobileNav}>
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="nav-auth-btn nav-auth-btn-primary"
                  onClick={onCloseMobileNav}
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
        <div
          className="scroll-progress"
          aria-hidden="true"
          style={{ transform: `scaleX(${scrollPct.toFixed(4)})` }}
        />
      </header>

      {/* Mobile Nav Drawer */}
      <aside className={`mobile-nav${mobileNavOpen ? " open" : ""}`} aria-label="Menu di động">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span className="brand">VÉLOX STUDIO</span>
          <button
            type="button"
            className="close-btn"
            onClick={onCloseMobileNav}
            aria-label="Đóng menu"
          >
            <VeloxIcon name="x" />
          </button>
        </div>
        <nav className="mobile-nav-links">
          <Link to="/" onClick={onCloseMobileNav}>Trang chủ</Link>
          <Link to="/products" onClick={onCloseMobileNav}>Sản phẩm</Link>
          <Link to="/news" onClick={onCloseMobileNav}>Tin tức</Link>
          <Link to="/contact" onClick={onCloseMobileNav}>Liên hệ</Link>
          <Link to="/admin" onClick={onCloseMobileNav}>Trang Quản trị</Link>
          <button type="button" onClick={() => onOpenTrack?.()}>
            <VeloxIcon name="package" />
            Tra cứu đơn hàng
          </button>
          <button type="button" onClick={() => onOpenSize?.()}>
            <VeloxIcon name="ruler" />
            Bảng quy đổi size
          </button>
          {user ? (
            <>
              <Link to="/profile" onClick={onCloseMobileNav}>Hồ sơ &amp; Đổi mật khẩu</Link>
              <Link to="/profile?tab=orders" onClick={onCloseMobileNav}>Lịch sử đơn hàng</Link>
              <button type="button" onClick={handleLogout}>
                Đăng xuất ({user.fullName || user.email})
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={onCloseMobileNav}>Đăng nhập</Link>
              <Link to="/register" onClick={onCloseMobileNav}>Đăng ký</Link>
            </>
          )}
        </nav>
      </aside>
    </>
  );
}
