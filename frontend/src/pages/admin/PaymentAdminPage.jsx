import { useEffect, useMemo, useState } from "react";
import { paymentService } from "../../services/paymentService";
import { formatCurrency } from "../../components/ProductCard";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import PaginationBar from "../../components/PaginationBar";

const PAYMENT_STATUSES = ["PENDING", "PAID", "FAILED", "REFUNDED"];

export default function PaymentAdminPage() {
  const [payments, setPayments] = useState([]);
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [keyword, setKeyword] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 5;

  const filteredPayments = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return payments.filter((p) => {
      const matchKey =
        !q ||
        String(p.orderId).includes(q) ||
        (p.transactionCode || "").toLowerCase().includes(q) ||
        (p.paymentMethodName || "").toLowerCase().includes(q);
      const matchStatus = !filterStatus || p.status === filterStatus;
      return matchKey && matchStatus;
    });
  }, [payments, keyword, filterStatus]);

  const totalPages = Math.ceil(filteredPayments.length / pageSize);
  const pagedPayments = useMemo(
    () => filteredPayments.slice(page * pageSize, (page + 1) * pageSize),
    [filteredPayments, page]
  );

  useEffect(() => {
    setPage(0);
  }, [keyword, filterStatus]);

  async function loadAll() {
    try {
      setLoading(true);
      setError("");
      const [payData, methodData] = await Promise.all([
        paymentService.getAll(),
        paymentService.getMethods(),
      ]);
      setPayments(Array.isArray(payData) ? payData : []);
      setMethods(Array.isArray(methodData) ? methodData : []);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải dữ liệu thanh toán (Port 8085)."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleStatusChange(p, newStatus) {
    try {
      setError("");
      setSuccess("");
      await paymentService.update(p.id, {
        orderId: p.orderId,
        paymentMethodId: p.paymentMethodId,
        amount: p.amount,
        status: newStatus,
        transactionCode: p.transactionCode,
      });
      setSuccess(`Đã cập nhật giao dịch #${p.id} thành ${newStatus}.`);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể cập nhật trạng thái thanh toán."));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <h1>Quản lý thanh toán</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <section className="admin-card" style={{ marginBottom: 20 }}>
        <h2>Phương thức thanh toán ({methods.length})</h2>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {methods.map((m) => (
            <span key={m.id} className="status-badge status-CONFIRMED">
              {m.code} &ndash; {m.name}
            </span>
          ))}
        </div>
      </section>

      <section className="admin-card">
        <h2>Lịch sử giao dịch ({filteredPayments.length})</h2>
        <div className="admin-toolbar">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo mã đơn, mã giao dịch hoặc phương thức..."
          />
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {PAYMENT_STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>
        {loading ? (
          <p>Đang tải...</p>
        ) : filteredPayments.length === 0 ? (
          <p>Không có giao dịch thanh toán phù hợp.</p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Mã đơn</th>
                    <th>Mã GD</th>
                    <th>Phương thức</th>
                    <th>Số tiền</th>
                    <th>Trạng thái</th>
                    <th>Cập nhật</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedPayments.map((p) => (
                    <tr key={p.id}>
                      <td>{p.id}</td>
                      <td><strong>#{p.orderId}</strong></td>
                      <td>{p.transactionCode}</td>
                      <td>{p.paymentMethodName}</td>
                      <td>{formatCurrency(p.amount)}</td>
                      <td><span className="status-badge">{p.status}</span></td>
                      <td>
                        <select
                          value={p.status}
                          onChange={(e) => handleStatusChange(p, e.target.value)}
                        >
                          {PAYMENT_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={page}
              totalPages={totalPages}
              totalElements={filteredPayments.length}
              unitLabel="giao dịch"
              onPageChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
