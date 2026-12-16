import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { productService } from "../../services/productService";
import { categoryService } from "../../services/categoryService";
import { brandService } from "../../services/brandService";
import { orderService } from "../../services/orderService";
import { formatCurrency } from "../../components/ProductCard";

const STATUS_META = {
  PENDING: { label: "Chờ xử lý", color: "#d97706" },
  CONFIRMED: { label: "Đã xác nhận", color: "#1d4ed8" },
  PACKING: { label: "Đang đóng gói", color: "#0284c7" },
  SHIPPING: { label: "Đang giao", color: "#2563eb" },
  DELIVERED: { label: "Hoàn tất", color: "#16a34a" },
  CANCELLED: { label: "Đã hủy", color: "#dc2626" },
};

function formatCompactMoney(value) {
  const num = Number(value || 0);
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)} tỷ`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)} tr`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}k`;
  return String(num);
}

export default function DashboardPage() {
  const [stats, setStats] = useState({
    categories: 0,
    brands: 0,
    products: 0,
    orders: 0,
    revenue: 0,
  });
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSummary() {
      try {
        setLoading(true);
        const [cats, brands, prods, orderData] = await Promise.all([
          categoryService.getAll(),
          brandService.getAll(),
          productService.getAll(),
          orderService.getAll(),
        ]);
        const orderList = Array.isArray(orderData) ? orderData : [];
        const revenue = orderList.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
        setStats({
          categories: Array.isArray(cats) ? cats.length : 0,
          brands: Array.isArray(brands) ? brands.length : 0,
          products: Array.isArray(prods) ? prods.length : 0,
          orders: orderList.length,
          revenue,
        });
        setOrders(orderList);
      } catch {
        // Giữ giá trị mặc định nếu một service chưa bật
      } finally {
        setLoading(false);
      }
    }
    loadSummary();
  }, []);

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);

  const statusBreakdown = useMemo(() => {
    const counts = {};
    for (const o of orders) {
      const key = (o.status || "PENDING").toUpperCase();
      counts[key] = (counts[key] || 0) + 1;
    }
    const total = orders.length || 1;
    return Object.entries(STATUS_META).map(([key, meta]) => {
      const count = counts[key] || 0;
      return {
        key,
        label: meta.label,
        color: meta.color,
        count,
        percent: Math.round((count / total) * 100),
      };
    });
  }, [orders]);

  const chartOrders = useMemo(() => {
    const slice = orders.slice(0, 8).reverse();
    const maxVal = Math.max(...slice.map((o) => Number(o.totalAmount || 0)), 1);
    return slice.map((o) => ({
      id: o.id,
      amount: Number(o.totalAmount || 0),
      status: (o.status || "PENDING").toUpperCase(),
      ratio: Number(o.totalAmount || 0) / maxVal,
    }));
  }, [orders]);

  const deliveredCount = statusBreakdown.find((s) => s.key === "DELIVERED")?.count || 0;

  return (
    <div className="dashboard-page">
      <header className="dash-header">
        <div>
          <h1>Điều phối bán hàng</h1>
          <p className="dash-subtitle">
            Tổng hợp đơn hàng, doanh thu và danh mục từ các dịch vụ đang hoạt động
          </p>
        </div>
        <div className="dash-actions">
          <Link to="/admin/products" className="btn btn-outline">
            Sản phẩm
          </Link>
          <Link to="/admin/orders" className="btn btn-primary">
            Quản lý đơn hàng
          </Link>
        </div>
      </header>

      <section className="stats-grid" aria-label="Chỉ số chính">
        <div className="stat-card">
          <div className="stat-label">Tổng doanh thu</div>
          <div className="stat-value tabular">{formatCurrency(stats.revenue)}</div>
          <div className="stat-meta tabular">Trên {stats.orders} đơn hàng</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Đơn hàng</div>
          <div className="stat-value tabular">{stats.orders}</div>
          <div className="stat-meta tabular">{deliveredCount} đơn hoàn tất</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Sản phẩm đang bán</div>
          <div className="stat-value tabular">{stats.products}</div>
          <div className="stat-meta">Đồng bộ từ kho & danh mục</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Danh mục & Thương hiệu</div>
          <div className="stat-value tabular">{stats.categories}</div>
          <div className="stat-meta tabular">{stats.brands} thương hiệu đối tác</div>
        </div>
      </section>

      <section className="dash-split">
        <div className="admin-card dash-chart-card">
          <div className="dash-card-head">
            <div>
              <h2>Giá trị đơn hàng gần nhất</h2>
              <p className="dash-card-sub">Tối đa 8 đơn mới nhất từ Order Service</p>
            </div>
            <span className="dash-mono-tag tabular">{chartOrders.length} đơn</span>
          </div>

          {loading ? (
            <div className="dash-empty">Đang tải dữ liệu đơn hàng...</div>
          ) : chartOrders.length === 0 ? (
            <div className="dash-empty">Chưa có dữ liệu đơn hàng để hiển thị biểu đồ</div>
          ) : (
            <div className="dash-chart-wrap">
              <div className="dash-bars" role="img" aria-label="Biểu đồ giá trị đơn hàng">
                {chartOrders.map((item, idx) => {
                  const isLatest = idx === chartOrders.length - 1;
                  const heightPct = Math.max(12, Math.round(item.ratio * 100));
                  return (
                    <div key={item.id} className="dash-bar-col">
                      <div className="dash-bar-val tabular">
                        {formatCompactMoney(item.amount)}
                      </div>
                      <div className="dash-bar-track">
                        <div
                          className={isLatest ? "dash-bar-fill active" : "dash-bar-fill"}
                          style={{ height: `${heightPct}%` }}
                          title={`Đơn #${item.id}: ${formatCurrency(item.amount)}`}
                        />
                      </div>
                      <div className="dash-bar-label tabular">#{item.id}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="admin-card">
          <div className="dash-card-head">
            <div>
              <h2>Trạng thái đơn hàng</h2>
              <p className="dash-card-sub">Phân bổ theo quy trình xử lý</p>
            </div>
          </div>

          <div className="status-list">
            {statusBreakdown.map((item) => (
              <div key={item.key} className="status-row">
                <div className="status-row-top">
                  <span className="status-name">
                    <span
                      className="status-dot"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    {item.label}
                  </span>
                  <span className="status-count tabular">
                    {item.count} <span className="status-pct">({item.percent}%)</span>
                  </span>
                </div>
                <div className="status-track">
                  <div
                    className="status-track-fill"
                    style={{
                      width: `${item.percent}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="admin-card">
        <div className="dash-card-head">
          <div>
            <h2>Đơn hàng gần đây</h2>
            <p className="dash-card-sub">Cập nhật trực tiếp từ SQL Server</p>
          </div>
          <Link to="/admin/orders" className="btn btn-outline btn-sm">
            Xem tất cả
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="dash-empty">Chưa có đơn hàng nào</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>Số điện thoại</th>
                  <th className="num-col">Tổng tiền</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => {
                  const statusKey = (o.status || "PENDING").toUpperCase();
                  const meta = STATUS_META[statusKey] || { label: statusKey, color: "#6b7280" };
                  return (
                    <tr key={o.id}>
                      <td className="tabular mono-cell">#{o.id}</td>
                      <td>{o.customerName}</td>
                      <td className="tabular muted-cell">{o.phone || "—"}</td>
                      <td className="tabular num-col">{formatCurrency(o.totalAmount)}</td>
                      <td>
                        <span className={`status-badge status-${statusKey}`}>
                          <span
                            className="status-dot"
                            style={{ backgroundColor: meta.color }}
                            aria-hidden="true"
                          />
                          {meta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
