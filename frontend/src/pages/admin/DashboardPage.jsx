import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { productService } from "../../services/productService";
import { categoryService } from "../../services/categoryService";
import { brandService } from "../../services/brandService";
import { orderService } from "../../services/orderService";
import { formatCurrency, parseImageMeta } from "../../components/ProductCard";
import VeloxFitImg from "../../components/velox/VeloxFitImg";

const STATUS_META = {
  PENDING: { label: "Chờ xử lý", color: "#d97706" },
  CONFIRMED: { label: "Đã xác nhận", color: "#2563eb" },
  PACKING: { label: "Đang đóng gói", color: "#0284c7" },
  SHIPPING: { label: "Đang giao", color: "#4f46e5" },
  DELIVERED: { label: "Hoàn tất", color: "#15803d" },
  COMPLETED: { label: "Hoàn tất", color: "#15803d" },
  CANCELLED: { label: "Đã hủy", color: "#b91c1c" },
};

const DISPLAY_STATUSES = ["PENDING", "CONFIRMED", "PACKING", "SHIPPING", "DELIVERED", "CANCELLED"];

function formatCompactMoney(value) {
  const num = Number(value || 0);
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)} tỷ`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)} tr`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}k`;
  return String(num);
}

function KpiIcon({ name }) {
  const props = {
    width: 15,
    height: 15,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };
  switch (name) {
    case "revenue":
      return (
        <svg {...props}>
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      );
    case "orders":
      return (
        <svg {...props}>
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
        </svg>
      );
    case "products":
      return (
        <svg {...props}>
          <path d="M21 8l-9-5-9 5v8l9 5 9-5z" />
          <path d="M3.3 7.3L12 12l8.7-4.7M12 22V12" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      );
  }
}

export default function DashboardPage() {
  const [stats, setStats] = useState({
    categories: 0,
    brands: 0,
    products: 0,
    totalStock: 0,
    lowStockCount: 0,
    orders: 0,
    revenue: 0,
  });
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState("");

  const loadSummary = useCallback(async () => {
    try {
      setLoading(true);
      const [catsRes, brandsRes, prodsRes, orderRes] = await Promise.allSettled([
        categoryService.getAll(),
        brandService.getAll(),
        productService.getAll(),
        orderService.getAll(),
      ]);

      const cats = catsRes.status === "fulfilled" && Array.isArray(catsRes.value) ? catsRes.value : [];
      const brands = brandsRes.status === "fulfilled" && Array.isArray(brandsRes.value) ? brandsRes.value : [];
      const prods = prodsRes.status === "fulfilled" && Array.isArray(prodsRes.value) ? prodsRes.value : [];
      const orderList = orderRes.status === "fulfilled" && Array.isArray(orderRes.value) ? orderRes.value : [];

      const revenue = orderList.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
      const totalStock = prods.reduce((sum, p) => sum + Number(p.quantity || 0), 0);
      const lowStockCount = prods.filter((p) => Number(p.quantity ?? 0) <= 5).length;

      setStats({
        categories: cats.length,
        brands: brands.length,
        products: prods.length,
        totalStock,
        lowStockCount,
        orders: orderList.length,
        revenue,
      });
      setProducts(prods);
      setOrders(orderList);
      setLastUpdated(new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const recentOrders = useMemo(() => [...orders].reverse().slice(0, 7), [orders]);

  const statusBreakdown = useMemo(() => {
    const counts = {};
    for (const o of orders) {
      let key = (o.status || "PENDING").toUpperCase();
      if (key === "COMPLETED") key = "DELIVERED";
      counts[key] = (counts[key] || 0) + 1;
    }
    const total = orders.length || 1;
    return DISPLAY_STATUSES.map((key) => {
      const meta = STATUS_META[key];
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
    const slice = [...orders].reverse().slice(0, 10).reverse();
    const maxVal = Math.max(...slice.map((o) => Number(o.totalAmount || 0)), 1);
    return slice.map((o) => ({
      id: o.id,
      amount: Number(o.totalAmount || 0),
      ratio: Number(o.totalAmount || 0) / maxVal,
    }));
  }, [orders]);

  const watchProducts = useMemo(() => {
    return [...products]
      .sort((a, b) => Number(a.quantity ?? 0) - Number(b.quantity ?? 0))
      .slice(0, 6);
  }, [products]);

  const avgOrderValue = stats.orders > 0 ? Math.round(stats.revenue / stats.orders) : 0;
  const completedCount = statusBreakdown.find((s) => s.key === "DELIVERED")?.count || 0;
  const pendingCount = statusBreakdown.find((s) => s.key === "PENDING")?.count || 0;

  return (
    <div className="ad-dash">
      {/* Header gọn, sát lề */}
      <header className="ad-dash-head">
        <div>
          <h1>Điều phối bán hàng</h1>
          <p className="ad-dash-sub">
            Tổng hợp doanh thu, đơn hàng và tồn kho thời gian thực từ các microservices
            {lastUpdated ? ` · Cập nhật lúc ${lastUpdated}` : ""}
          </p>
        </div>
        <div className="ad-head-actions">
          <button type="button" className="btn btn-outline" onClick={loadSummary} disabled={loading}>
            {loading ? "Đang tải..." : "Làm mới"}
          </button>
          <Link to="/admin/products" className="btn btn-outline">
            Sản phẩm
          </Link>
          <Link to="/admin/orders" className="btn btn-primary">
            Quản lý đơn hàng
          </Link>
        </div>
      </header>

      {/* 4 KPI cards dàn đều 100% chiều ngang */}
      <section className="ad-kpi-grid" aria-label="Chỉ số chính">
        <div className="ad-kpi">
          <div className="ad-kpi-top">
            <span className="ad-kpi-label">Tổng doanh thu</span>
            <span className="ad-kpi-ico"><KpiIcon name="revenue" /></span>
          </div>
          <div className="ad-kpi-val">{formatCurrency(stats.revenue)}</div>
          <div className="ad-kpi-meta">
            <span className="tabular">TB {formatCompactMoney(avgOrderValue)} / đơn</span>
            <span className="ad-kpi-chip">{stats.orders} đơn</span>
          </div>
        </div>

        <div className="ad-kpi">
          <div className="ad-kpi-top">
            <span className="ad-kpi-label">Đơn hàng</span>
            <span className="ad-kpi-ico"><KpiIcon name="orders" /></span>
          </div>
          <div className="ad-kpi-val">{stats.orders}</div>
          <div className="ad-kpi-meta">
            <span className="tabular">{completedCount} hoàn tất</span>
            {pendingCount > 0 ? (
              <span className="ad-kpi-chip warn">{pendingCount} chờ xử lý</span>
            ) : (
              <span className="ad-kpi-chip">Ổn định</span>
            )}
          </div>
        </div>

        <div className="ad-kpi">
          <div className="ad-kpi-top">
            <span className="ad-kpi-label">Sản phẩm đang bán</span>
            <span className="ad-kpi-ico"><KpiIcon name="products" /></span>
          </div>
          <div className="ad-kpi-val">{stats.products}</div>
          <div className="ad-kpi-meta">
            <span className="tabular">Tổng tồn: {stats.totalStock}</span>
            {stats.lowStockCount > 0 ? (
              <span className="ad-kpi-chip warn">{stats.lowStockCount} sắp hết</span>
            ) : (
              <span className="ad-kpi-chip">Đủ hàng</span>
            )}
          </div>
        </div>

        <div className="ad-kpi">
          <div className="ad-kpi-top">
            <span className="ad-kpi-label">Danh mục &amp; Thương hiệu</span>
            <span className="ad-kpi-ico"><KpiIcon name="catalog" /></span>
          </div>
          <div className="ad-kpi-val">{stats.categories}</div>
          <div className="ad-kpi-meta">
            <span className="tabular">{stats.brands} thương hiệu đối tác</span>
            <span className="ad-mono-tag">MySQL</span>
          </div>
        </div>
      </section>

      {/* Hàng 2: Biểu đồ + Trạng thái đơn hàng */}
      <section className="ad-split">
        <div className="admin-card">
          <div className="ad-card-head">
            <div>
              <h2>Giá trị đơn hàng gần nhất</h2>
              <p className="ad-card-sub">Tối đa 10 đơn mới nhất từ Order Service (:8082)</p>
            </div>
            <span className="ad-mono-tag tabular">{chartOrders.length} đơn</span>
          </div>

          {loading ? (
            <div className="ad-empty">Đang tải dữ liệu đơn hàng...</div>
          ) : chartOrders.length === 0 ? (
            <div className="ad-empty">Chưa có dữ liệu đơn hàng để hiển thị biểu đồ</div>
          ) : (
            <div className="ad-bars" role="img" aria-label="Biểu đồ giá trị đơn hàng">
              {chartOrders.map((item, idx) => {
                const isLatest = idx === chartOrders.length - 1;
                const heightPct = Math.max(14, Math.round(item.ratio * 100));
                return (
                  <div key={item.id} className="ad-bar-col">
                    <div className="ad-bar-val tabular">{formatCompactMoney(item.amount)}</div>
                    <div className="ad-bar-track">
                      <div
                        className={`ad-bar-fill${isLatest ? " active" : ""}`}
                        style={{ height: `${heightPct}%` }}
                        title={`Đơn #${item.id}: ${formatCurrency(item.amount)}`}
                      />
                    </div>
                    <div className="ad-bar-lbl tabular">#{item.id}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="admin-card">
          <div className="ad-card-head">
            <div>
              <h2>Trạng thái đơn hàng</h2>
              <p className="ad-card-sub">Phân bổ theo quy trình xử lý</p>
            </div>
            <span className="ad-mono-tag tabular">{orders.length} tổng</span>
          </div>

          {/* Thanh phân bổ tổng hợp */}
          <div className="ad-seg-bar" aria-hidden="true">
            {statusBreakdown
              .filter((s) => s.count > 0)
              .map((s) => (
                <div
                  key={s.key}
                  style={{ width: `${s.percent}%`, background: s.color }}
                  title={`${s.label}: ${s.count}`}
                />
              ))}
          </div>

          <div className="ad-status-list">
            {statusBreakdown.map((item) => (
              <div key={item.key} className="ad-status-row">
                <div className="ad-status-top">
                  <span className="ad-status-name">
                    <span className="ad-dot" style={{ backgroundColor: item.color }} />
                    {item.label}
                  </span>
                  <span className="tabular" style={{ fontFamily: "var(--ad-mono)", fontSize: 12 }}>
                    <strong>{item.count}</strong>{" "}
                    <span style={{ color: "var(--ad-muted)" }}>({item.percent}%)</span>
                  </span>
                </div>
                <div className="ad-status-track">
                  <div
                    className="ad-status-fill"
                    style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hàng 3: Đơn hàng gần đây + Cảnh báo tồn kho */}
      <section className="ad-split">
        <div className="admin-card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="ad-card-head" style={{ padding: "16px 18px 10px", marginBottom: 0 }}>
            <div>
              <h2>Đơn hàng gần đây</h2>
              <p className="ad-card-sub">Cập nhật trực tiếp từ MySQL (Order Service :8082)</p>
            </div>
            <Link to="/admin/orders" className="btn btn-outline btn-sm">
              Xem tất cả
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="ad-empty">Chưa có đơn hàng nào</div>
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
                        <td style={{ fontWeight: 500 }}>{o.customerName}</td>
                        <td className="tabular muted-cell">{o.phone || "—"}</td>
                        <td className="tabular num-col" style={{ fontFamily: "var(--ad-mono)" }}>
                          {formatCurrency(o.totalAmount)}
                        </td>
                        <td>
                          <span className={`status-badge status-${statusKey === "COMPLETED" ? "DELIVERED" : statusKey}`}>
                            <span className="ad-dot" style={{ backgroundColor: meta.color }} />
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
        </div>

        <div className="admin-card">
          <div className="ad-card-head">
            <div>
              <h2>Theo dõi tồn kho</h2>
              <p className="ad-card-sub">Sản phẩm có số lượng thấp nhất trong kho</p>
            </div>
            <Link to="/admin/inventories" className="btn btn-outline btn-sm">
              Kho hàng
            </Link>
          </div>

          {watchProducts.length === 0 ? (
            <div className="ad-empty">Chưa có dữ liệu sản phẩm</div>
          ) : (
            <div className="ad-stock-list">
              {watchProducts.map((p) => {
                const imgShoe = parseImageMeta(p);
                const qty = Number(p.quantity ?? 0);
                const cls = qty <= 0 ? "out" : qty <= 5 ? "low" : "";
                return (
                  <div key={p.id} className="ad-stock-item">
                    <div className="ad-stock-thumb">
                      {imgShoe ? (
                        <VeloxFitImg shoe={imgShoe} width={imgShoe.type === "sheet" ? 1600 : 420} />
                      ) : (
                        <KpiIcon name="products" />
                      )}
                    </div>
                    <div className="ad-stock-info">
                      <div className="ad-stock-name">{p.name}</div>
                      <div className="ad-stock-sub">
                        {p.skuCode || `#${p.id}`} · {formatCurrency(p.price)}
                      </div>
                    </div>
                    <span className={`ad-qty-pill ${cls}`}>
                      {qty <= 0 ? "Hết hàng" : `Còn ${qty}`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
