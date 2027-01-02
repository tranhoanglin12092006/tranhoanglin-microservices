import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import "../styles/adminVelox.css";
import { getCurrentUser, MOCK_USERS, switchMockRole } from "../services/authService";
import { readStoredUser } from "../components/velox/VeloxAuthModal";

function NavIcon({ name }) {
  const props = {
    width: 15,
    height: 15,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    className: "ad-nav-ico",
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "categories":
      return (
        <svg {...props}>
          <path d="M4 6h16M4 12h16M4 18h10" />
        </svg>
      );
    case "brands":
      return (
        <svg {...props}>
          <path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z" />
        </svg>
      );
    case "products":
      return (
        <svg {...props}>
          <path d="M21 8l-9-5-9 5v8l9 5 9-5z" />
          <path d="M3.3 7.3L12 12l8.7-4.7M12 22V12" />
        </svg>
      );
    case "orders":
      return (
        <svg {...props}>
          <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <path d="M9 12h6M9 16h4" />
        </svg>
      );
    case "inventories":
      return (
        <svg {...props}>
          <path d="M3 9l9-6 9 6v11a1 1 0 01-1 1H4a1 1 0 01-1-1z" />
          <path d="M9 21V12h6v9" />
        </svg>
      );
    case "payments":
      return (
        <svg {...props}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
        </svg>
      );
    case "promotions":
      return (
        <svg {...props}>
          <path d="M20 12l-8 8-9-9V4h7z" />
          <circle cx="7.5" cy="7.5" r="1.2" />
        </svg>
      );
    case "users":
      return (
        <svg {...props}>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 20a6.5 6.5 0 0113 0" />
          <path d="M16 11a3 3 0 100-6M21.5 20a5.5 5.5 0 00-4-5.3" />
        </svg>
      );
    case "notifications":
      return (
        <svg {...props}>
          <path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
          <path d="M10.3 20a2 2 0 003.4 0" />
        </svg>
      );
    case "home":
      return (
        <svg {...props}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M15 18l-6-6 6-6" />
        </svg>
      );
  }
}

const NAV_GROUPS = [
  {
    label: "Tổng quan",
    items: [{ to: "/admin", end: true, icon: "dashboard", text: "Điều phối bán hàng" }],
  },
  {
    label: "Danh mục & Kho",
    items: [
      { to: "/admin/products", icon: "products", text: "Sản phẩm" },
      { to: "/admin/categories", icon: "categories", text: "Loại sản phẩm" },
      { to: "/admin/brands", icon: "brands", text: "Thương hiệu" },
      { to: "/admin/inventories", icon: "inventories", text: "Kho hàng" },
    ],
  },
  {
    label: "Vận hành & Hệ thống",
    items: [
      { to: "/admin/orders", icon: "orders", text: "Đơn hàng" },
      { to: "/admin/invoices", icon: "orders", text: "Hóa đơn điện tử" },
      { to: "/admin/tra-cuoc", icon: "orders", text: "Tra cước đa hãng" },
      { to: "/admin/shipping", icon: "orders", text: "Đối soát COD" },
      { to: "/admin/payments", icon: "payments", text: "Thanh toán" },
      { to: "/admin/promotions", icon: "promotions", text: "Khuyến mãi" },
      { to: "/admin/users", icon: "users", text: "Người dùng & Quyền" },
      { to: "/admin/notifications", icon: "notifications", text: "Thông báo" },
      { to: "/admin/news", icon: "orders", text: "Tin tức" },
      { to: "/admin/contacts", icon: "notifications", text: "Liên hệ" },
    ],
  },
];

const PAGE_TITLES = {
  "/admin": "Điều phối bán hàng",
  "/admin/products": "Quản lý sản phẩm",
  "/admin/categories": "Loại sản phẩm",
  "/admin/brands": "Thương hiệu",
  "/admin/inventories": "Kho hàng",
  "/admin/orders": "Quản lý đơn hàng",
  "/admin/invoices": "Hóa đơn điện tử",
  "/admin/tra-cuoc": "Tra cước đa hãng",
  "/admin/shipping": "Vận chuyển & Đối soát COD",
  "/admin/payments": "Thanh toán",
  "/admin/promotions": "Khuyến mãi",
  "/admin/users": "Người dùng & Quyền",
  "/admin/notifications": "Thông báo",
  "/admin/news": "Tin tức",
  "/admin/contacts": "Liên hệ",
};

export default function AdminLayout() {
  const { pathname } = useLocation();
  const [currentUser, setCurrentUser] = useState(() => readStoredUser() || getCurrentUser());
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleRoleSwitch = (e) => {
    const nextUser = switchMockRole(e.target.value);
    setCurrentUser(nextUser);
  };

  const pageTitle = PAGE_TITLES[pathname] || "Bảng điều khiển";

  return (
    <div className="velox-admin">
      <aside className={`ad-sidebar${sidebarOpen ? " open" : ""}`}>
        <Link to="/admin" className="ad-brand" onClick={() => setSidebarOpen(false)}>
          <span className="ad-brand-mark" aria-hidden="true">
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
          <span className="ad-brand-tag">ADMIN</span>
        </Link>

        <nav className="ad-nav" aria-label="Quản trị">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="ad-nav-group">
              <div className="ad-nav-label">{group.label}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => (isActive ? "ad-link active" : "ad-link")}
                >
                  <NavIcon name={item.icon} />
                  <span>{item.text}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="ad-sidebar-foot">
          <div className="ad-user-card">
            <div className="ad-user-name">{currentUser.fullName}</div>
            <select
              className="ad-role-sel"
              value={currentUser.role}
              onChange={handleRoleSwitch}
              aria-label="Vai trò giả lập"
            >
              {Object.keys(MOCK_USERS).map((r) => (
                <option key={r} value={r}>
                  Role: {r}
                </option>
              ))}
            </select>
          </div>
          <Link to="/" className="ad-link">
            <NavIcon name="home" />
            <span>Trang chủ VÉLOX</span>
          </Link>
          <Link to="/products" className="ad-link">
            <NavIcon name="back" />
            <span>Về trang bán hàng</span>
          </Link>
        </div>
      </aside>

      <div className="ad-main">
        <header className="ad-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              className="ad-mob-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Mở menu quản trị"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="ad-breadcrumb">
              <span>Admin</span>
              <span>/</span>
              <strong>{pageTitle}</strong>
            </div>
          </div>

          <div className="ad-topbar-actions">
            <span className="ad-live-pill">
              <span className="ad-live-dot" />
              Microservices
            </span>
            <Link to="/products" className="ad-pill-link">
              Xem cửa hàng
            </Link>
          </div>
        </header>

        <main className="ad-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
