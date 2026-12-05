import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { productService } from "../../services/productService";
import { categoryService } from "../../services/categoryService";
import { brandService } from "../../services/brandService";
import { orderService } from "../../services/orderService";
import { formatCurrency } from "../../components/ProductCard";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    categories: 0,
    brands: 0,
    products: 0,
    orders: 0,
    revenue: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);

  useEffect(() => {
    async function loadSummary() {
      try {
        const [cats, brands, prods, orders] = await Promise.all([
          categoryService.getAll(),
          brandService.getAll(),
          productService.getAll(),
          orderService.getAll(),
        ]);
        const orderList = Array.isArray(orders) ? orders : [];
        const revenue = orderList.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
        setStats({
          categories: Array.isArray(cats) ? cats.length : 0,
          brands: Array.isArray(brands) ? brands.length : 0,
          products: Array.isArray(prods) ? prods.length : 0,
          orders: orderList.length,
          revenue,
        });
        setRecentOrders(orderList.slice(0, 5));
      } catch {
        // Keep defaults if a service is offline
      }
    }
    loadSummary();
  }, []);

  return (
    <div>
      <div className="admin-header">
        <h1>Tổng quan hệ thống</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Loại sản phẩm</div>
          <div className="stat-value">{stats.categories}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Thương hiệu</div>
          <div className="stat-value">{stats.brands}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Sản phẩm</div>
          <div className="stat-value">{stats.products}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Đơn hàng</div>
          <div className="stat-value">{stats.orders}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Tổng doanh thu</div>
          <div className="stat-value" style={{ fontSize: "1.35rem" }}>{formatCurrency(stats.revenue)}</div>
        </div>
      </div>

      <section className="admin-card">
        <div className="admin-header">
          <h2>Đơn hàng gần đây</h2>
          <Link to="/admin/orders" className="btn btn-outline btn-sm">
            Xem tất cả
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p>Chưa có đơn hàng nào.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>Tổng tiền</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td>#{o.id}</td>
                    <td>{o.customerName}</td>
                    <td>{formatCurrency(o.totalAmount)}</td>
                    <td>
                      <span className={`status-badge status-${o.status}`}>{o.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
