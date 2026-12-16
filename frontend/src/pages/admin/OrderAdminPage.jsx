import { useEffect, useState } from "react";
import { orderService } from "../../services/orderService";
import { formatCurrency } from "../../components/ProductCard";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";

const ORDER_STATUSES = ["PENDING", "CONFIRMED", "PACKING", "SHIPPING", "DELIVERED", "CANCELLED"];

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
        size: 5,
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

  async function handleStatusChange(order, newStatus) {
    try {
      setError("");
      setSuccess("");
      const updated = await orderService.update(order.id, {
        customerName: order.customerName,
        shippingAddress: order.shippingAddress,
        phone: order.phone,
        status: newStatus,
      });
      setSuccess(`Đã cập nhật trạng thái đơn #${order.id} thành ${newStatus}.`);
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
      if (selectedOrder?.id === id) {
        setSelectedOrder(null);
      }
      await loadOrders();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa đơn hàng."));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <h1>Quản lý đơn hàng</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <section className="admin-card" style={{ marginBottom: 20 }}>
        <h2>Danh sách đơn hàng ({totalElements})</h2>

        <div className="admin-toolbar">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo tên khách hàng, SĐT hoặc địa chỉ..."
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p>Đang tải...</p>
        ) : orders.length === 0 ? (
          <p>Không có đơn hàng phù hợp.</p>
        ) : (
          <>
            <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>SĐT</th>
                  <th>Tổng tiền</th>
                  <th>Trạng thái</th>
                  <th>Cập nhật trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>#{order.id}</strong></td>
                    <td>{order.customerName}</td>
                    <td>{order.phone}</td>
                    <td>{formatCurrency(order.totalAmount)}</td>
                    <td>
                      <span className={`status-badge status-${order.status}`}>{order.status}</span>
                    </td>
                    <td>
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order, e.target.value)}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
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

      {selectedOrder && (
        <section className="admin-card">
          <div className="admin-header">
            <h2>Chi tiết đơn hàng #{selectedOrder.id}</h2>
            <button type="button" onClick={() => setSelectedOrder(null)} className="btn btn-outline btn-sm">
              Đóng
            </button>
          </div>
          <p>
            <strong>Khách hàng:</strong> {selectedOrder.customerName} &middot;{" "}
            <strong>SĐT:</strong> {selectedOrder.phone} &middot;{" "}
            <strong>Địa chỉ:</strong> {selectedOrder.shippingAddress}
          </p>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã SP</th>
                  <th>Tên sản phẩm</th>
                  <th>Đơn giá</th>
                  <th>Số lượng</th>
                  <th>Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {(selectedOrder.items || []).map((item) => (
                  <tr key={item.id || item.productId}>
                    <td>{item.productId}</td>
                    <td>{item.productName}</td>
                    <td>{formatCurrency(item.unitPrice)}</td>
                    <td>{item.quantity}</td>
                    <td>{formatCurrency(Number(item.unitPrice) * Number(item.quantity))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
