import { useEffect, useState } from "react";
import { orderService } from "../../services/orderService";
import { formatCurrency } from "../../components/ProductCard";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";

const ORDER_STATUSES = ["PENDING", "CONFIRMED", "PACKING", "SHIPPING", "DELIVERED", "CANCELLED"];

const STATUS_LABELS = {
  PENDING: "Chờ xử lý",
  CONFIRMED: "Đã xác nhận",
  PACKING: "Đang đóng gói",
  SHIPPING: "Đang giao",
  DELIVERED: "Hoàn tất",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã hủy",
};

const ALLOWED_TRANSITIONS = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKING", "SHIPPING", "CANCELLED"],
  PACKING: ["SHIPPING", "CANCELLED"],
  SHIPPING: ["DELIVERED"],
  DELIVERED: [],
  COMPLETED: [],
  CANCELLED: [],
};

function isLockedStatus(status) {
  const s = String(status || "").toUpperCase();
  return s === "CANCELLED" || s === "DELIVERED" || s === "COMPLETED";
}

function canTransition(currentStatus, targetStatus) {
  const cur = String(currentStatus || "PENDING").toUpperCase();
  const next = String(targetStatus || "").toUpperCase();
  if (cur === next) return true;
  return (ALLOWED_TRANSITIONS[cur] || []).includes(next);
}

export default function OrderAdminPage() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [keyword, setKeyword] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  async function loadOrders(targetPage = page) {
    try {
      setLoading(true);
      setError("");
      const data = await orderService.search({
        keyword: keyword.trim() || undefined,
        status: filterStatus || undefined,
        page: targetPage,
        size: 10,
        sortBy: "createdAt",
        sortDir: "desc",
      });
      setOrders(Array.isArray(data?.content) ? data.content : []);
      setTotalPages(data?.totalPages ?? 0);
      setTotalElements(data?.totalElements ?? 0);
      setPage(data?.number ?? targetPage);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải danh sách đơn hàng."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders(0);
  }, [keyword, filterStatus]);

  useEffect(() => {
    if (!selectedOrder) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setSelectedOrder(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedOrder]);

  async function handleStatusChange(order, newStatus) {
    if (isLockedStatus(order.status)) {
      setError(`Đơn hàng #${order.id} đã ở trạng thái "${STATUS_LABELS[order.status] || order.status}" nên không thể thay đổi được nữa.`);
      return;
    }
    if (newStatus === "CANCELLED") {
      const ok = window.confirm(
        `Bạn có chắc muốn HỦY đơn hàng #${order.id}?\nSau khi hủy sẽ KHÓA vĩnh viễn không thể đổi trạng thái và hệ thống sẽ hoàn lại tồn kho.`
      );
      if (!ok) return;
    }
    try {
      setError("");
      setSuccess("");
      const updated = await orderService.update(order.id, {
        customerName: order.customerName,
        shippingAddress: order.shippingAddress,
        phone: order.phone,
        status: newStatus,
      });
      setSuccess(`Đã cập nhật trạng thái đơn #${order.id} thành ${STATUS_LABELS[newStatus] || newStatus}.`);
      if (selectedOrder?.id === order.id) {
        setSelectedOrder(updated);
      }
      await loadOrders();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể cập nhật trạng thái đơn hàng."));
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Bạn có chắc muốn xóa đơn hàng #${id}?`)) return;
    try {
      setError("");
      setSuccess("");
      await orderService.remove(id);
      setSuccess(`Đã xóa đơn hàng #${id}.`);
      if (selectedOrder?.id === id) setSelectedOrder(null);
      await loadOrders();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa đơn hàng."));
    }
  }

  async function handleExportCsv() {
    try {
      setError("");
      const all = await orderService.getAll();
      const rows = Array.isArray(all) ? all : orders;
      const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const header = ["Ma don", "Khach hang", "So dien thoai", "Dia chi", "Tong tien", "Trang thai", "Ngay tao"];
      const lines = [
        header.map(esc).join(","),
        ...rows.map((o) =>
          [
            `#${o.id}`,
            o.customerName,
            o.phone,
            o.shippingAddress,
            o.totalAmount ?? 0,
            STATUS_LABELS[o.status] || o.status,
            o.createdAt ? new Date(o.createdAt).toLocaleString("vi-VN") : "",
          ]
            .map(esc)
            .join(",")
        ),
      ];
      const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `velox-don-hang-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSuccess(`Đã xuất ${rows.length} đơn hàng ra file CSV (mở trực tiếp bằng Excel).`);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xuất file CSV đơn hàng."));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Quản lý đơn hàng</h1>
          <p className="ad-dash-sub">Theo dõi và cập nhật trạng thái từ Order Service (:8082)</p>
        </div>
        <div className="ad-head-actions">
          <span className="ad-mono-tag tabular">{totalElements} đơn hàng</span>
          <button type="button" className="btn btn-outline" onClick={handleExportCsv}>
            Xuất CSV (Excel)
          </button>
          <button type="button" className="btn btn-outline" onClick={() => loadOrders(page)}>
            Làm mới
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <section className="admin-card">
        <div className="admin-toolbar">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo tên khách hàng, SĐT hoặc địa chỉ..."
            style={{ flex: 1, minWidth: 220 }}
          />
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s] || s}
              </option>
            ))}
          </select>
          {(keyword || filterStatus) && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setKeyword("");
                setFilterStatus("");
              }}
            >
              Xóa lọc
            </button>
          )}
        </div>

        {loading ? (
          <div className="ad-empty">Đang tải danh sách đơn hàng...</div>
        ) : orders.length === 0 ? (
          <div className="ad-empty">Không có đơn hàng phù hợp.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã đơn</th>
                    <th>Khách hàng</th>
                    <th>Số điện thoại</th>
                    <th className="num-col">Tổng tiền</th>
                    <th>Trạng thái</th>
                    <th>Cập nhật</th>
                    <th className="num-col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="mono-cell" style={{ fontWeight: 500 }}>#{order.id}</td>
                      <td style={{ fontWeight: 500 }}>{order.customerName}</td>
                      <td className="mono-cell muted-cell">{order.phone || "—"}</td>
                      <td className="num-col" style={{ fontFamily: "var(--ad-mono)", whiteSpace: "nowrap" }}>
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td>
                        <span className={`status-badge status-${order.status}`}>
                          {STATUS_LABELS[order.status] || order.status}
                        </span>
                      </td>
                      <td>
                        {isLockedStatus(order.status) ? (
                          <span
                            style={{
                              fontSize: 11.5,
                              color: "var(--ad-muted)",
                              fontStyle: "italic",
                            }}
                          >
                            Đã khóa
                          </span>
                        ) : (
                          <select
                            value={order.status}
                            onChange={(e) => handleStatusChange(order, e.target.value)}
                            style={{
                              height: 28,
                              padding: "0 8px",
                              borderRadius: 6,
                              border: "1px solid var(--ad-line-strong)",
                              background: "var(--ad-bg)",
                              fontSize: 12,
                            }}
                          >
                            {ORDER_STATUSES.map((st) => {
                              const allowed = canTransition(order.status, st);
                              return (
                                <option key={st} value={st} disabled={!allowed}>
                                  {STATUS_LABELS[st] || st}
                                  {!allowed ? " (chưa tới bước)" : ""}
                                </option>
                              );
                            })}
                          </select>
                        )}
                      </td>
                      <td className="num-col" style={{ whiteSpace: "nowrap" }}>
                        <div className="table-actions">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="btn btn-outline btn-sm"
                          >
                            Chi tiết
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(order.id)}
                            disabled={order.status !== "PENDING" && order.status !== "CANCELLED"}
                            title={
                              order.status !== "PENDING" && order.status !== "CANCELLED"
                                ? "Chỉ xóa được đơn Chờ xử lý hoặc Đã hủy"
                                : "Xóa đơn hàng"
                            }
                            className="btn btn-danger btn-sm"
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination-bar">
              <span className="tabular">
                Trang {totalPages === 0 ? 0 : page + 1} / {totalPages} · Tổng {totalElements} đơn hàng
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page <= 0}
                  onClick={() => loadOrders(page - 1)}
                >
                  Trước
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page + 1 >= totalPages}
                  onClick={() => loadOrders(page + 1)}
                >
                  Sau
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Modal chi tiết đơn hàng */}
      {selectedOrder && (
        <div
          className="ad-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Chi tiết đơn hàng #${selectedOrder.id}`}
          onClick={() => setSelectedOrder(null)}
        >
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>Chi tiết đơn hàng #{selectedOrder.id}</h2>
              <button
                type="button"
                className="ad-modal-close"
                onClick={() => setSelectedOrder(null)}
                aria-label="Đóng"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="ad-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                  padding: "12px 14px",
                  borderRadius: 9,
                  background: "var(--ad-bg)",
                  border: "1px solid var(--ad-line)",
                  fontSize: 13,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: "var(--ad-muted)" }}>Khách hàng</div>
                  <strong>{selectedOrder.customerName}</strong>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "var(--ad-muted)" }}>Số điện thoại</div>
                  <strong className="mono-cell">{selectedOrder.phone || "—"}</strong>
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <div style={{ fontSize: 11, color: "var(--ad-muted)" }}>Địa chỉ giao hàng</div>
                  <div>{selectedOrder.shippingAddress || "—"}</div>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mã SP</th>
                      <th>Tên sản phẩm</th>
                      <th>Size</th>
                      <th className="num-col">Đơn giá</th>
                      <th className="num-col">SL</th>
                      <th className="num-col">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedOrder.items || []).map((item) => (
                      <tr key={item.id || item.productId}>
                        <td className="mono-cell">#{item.productId}</td>
                        <td style={{ fontWeight: 500 }}>{item.productName}</td>
                        <td className="mono-cell">{item.size || "—"}</td>
                        <td className="num-col mono-cell">{formatCurrency(item.unitPrice)}</td>
                        <td className="num-col mono-cell">{item.quantity}</td>
                        <td className="num-col mono-cell" style={{ fontWeight: 500, color: "var(--ad-ink)" }}>
                          {formatCurrency(Number(item.unitPrice) * Number(item.quantity))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 6 }}>
                <span className={`status-badge status-${selectedOrder.status}`}>
                  {STATUS_LABELS[selectedOrder.status] || selectedOrder.status}
                </span>
                <div style={{ fontFamily: "var(--ad-mono)", fontSize: 16, fontWeight: 500 }}>
                  Tổng: {formatCurrency(selectedOrder.totalAmount)}
                </div>
              </div>
            </div>
            <div className="ad-modal-foot">
              <button type="button" onClick={() => setSelectedOrder(null)} className="btn btn-outline">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
