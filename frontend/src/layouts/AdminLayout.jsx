import { Link, NavLink, Outlet } from "react-router-dom";

export default function AdminLayout() {
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">ShopOnline Admin</div>
        <nav className="admin-nav">
          <NavLink to="/admin" end className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}>
            Dashboard
          </NavLink>
          <NavLink to="/admin/categories" className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}>
            Quản lý loại sản phẩm
          </NavLink>
          <NavLink to="/admin/brands" className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}>
            Quản lý thương hiệu
          </NavLink>
          <NavLink to="/admin/products" className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}>
            Quản lý sản phẩm
          </NavLink>
          <NavLink to="/admin/orders" className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}>
            Quản lý đơn hàng
          </NavLink>
          <NavLink to="/admin/customers" className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}>
            Quản lý khách hàng
          </NavLink>
          <NavLink to="/admin/inventories" className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}>
            Quản lý kho hàng
          </NavLink>
          <NavLink to="/admin/payments" className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}>
            Quản lý thanh toán
          </NavLink>
          <NavLink to="/admin/employees" className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}>
            Quản lý nhân viên
          </NavLink>
          <NavLink to="/admin/promotions" className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}>
            Quản lý khuyến mãi
          </NavLink>
          <NavLink to="/admin/notifications" className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}>
            Quản lý thông báo
          </NavLink>
          <hr className="admin-divider" />
          <Link to="/products" className="admin-link">
            &larr; Về trang Client
          </Link>
        </nav>
      </aside>
      <div className="admin-main">
        <Outlet />
      </div>
    </div>
  );
}
