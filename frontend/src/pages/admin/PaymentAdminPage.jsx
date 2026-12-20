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
  const pageSize = 10;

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
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="admin-header" style={{ marginBottom: 0 }}>
        <div>
          <h1>Quản lý thanh toán</h1>
          <p className="ad-dash-sub">Giao dịch &amp; phương thức từ Payment Service (:8085)</p>
        </div>
        <div className="ad-head-actions">
          {methods.map((m) => (
            <span key={m.id} className="ad-tag-pill">
              {m.code} · {m.name}
            </span>
          ))}
          <button type="button" className="btn btn-outline btn-sm" onClick={loadAll}>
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
            placeholder="Tìm theo mã đơn, mã giao dịch hoặc phương thức..."
            style={{ flex: 1, minWidth: 220 }}
          />
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {PAYMENT_STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="ad-empty">Đang tải lịch sử thanh toán...</div>
        ) : filteredPayments.length === 0 ? (
          <div className="ad-empty">Không có giao dịch thanh toán phù hợp.</div>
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
                    <th className="num-col">Số tiền</th>
                    <th>Trạng thái</th>
                    <th className="num-col">Cập nhật</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="mono-cell">#{p.id}</td>
                      <td className="mono-cell" style={{ fontWeight: 500 }}>#{p.orderId}</td>
                      <td className="mono-cell muted-cell">{p.transactionCode || "—"}</td>
                      <td><span className="ad-tag-pill">{p.paymentMethodName}</span></td>
                      <td className="num-col mono-cell" style={{ color: "var(--ad-ink)", fontWeight: 500 }}>
                        {formatCurrency(p.amount)}
                      </td>
                      <td><span className="status-badge">{p.status}</span></td>
                      <td className="num-col">
                        <select
                          value={p.status}
                          onChange={(e) => handleStatusChange(p, e.target.value)}
                          style={{
                            height: 28,
                            padding: "0 8px",
                            borderRadius: 6,
                            border: "1px solid var(--ad-line-strong)",
                            background: "var(--ad-bg)",
                            fontSize: 12,
                          }}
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
