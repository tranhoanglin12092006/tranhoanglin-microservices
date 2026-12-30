import { useEffect, useMemo, useState } from "react";
import { orderService } from "../../services/orderService";
import { paymentService } from "../../services/paymentService";
import { shippingService } from "../../services/shippingService";
import { formatCurrency } from "../../components/ProductCard";

const DEFAULT_GHN_FEE = 20900;
const DEFAULT_GOSHIP_FEE = 32000;

export default function ShippingReconcilePage() {
  const [orders, setOrders] = useState([]);
  const [paymentsMap, setPaymentsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL"); // ALL | GHN | GOSHIP | RECONCILED | PENDING
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [msg, setMsg] = useState({ type: "", text: "" });

  async function loadData() {
    try {
      setLoading(true);
      const [allOrders, allPayments] = await Promise.all([
        orderService.getAll().catch(() => []),
        paymentService.getAll().catch(() => []),
      ]);
      const pMap = {};
      if (Array.isArray(allPayments)) {
        allPayments.forEach((p) => {
          const oid = Number(p.orderId);
          if (!oid) return;
          if (!pMap[oid] || String(p.status).toUpperCase() === "PAID") {
            pMap[oid] = p;
          }
        });
      }
      setPaymentsMap(pMap);
      setOrders(
        Array.isArray(allOrders)
          ? allOrders.slice().sort((a, b) => Number(b.id) - Number(a.id))
          : []
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Tự về trang 1 khi đổi bộ lọc / tìm kiếm / khoảng ngày
  useEffect(() => {
    setPage(1);
  }, [filter, search, fromDate, toDate, pageSize]);

  const rows = useMemo(() => {
    return orders.map((o) => {
      const p = paymentsMap[Number(o.id)];
      const total = Number(o.totalAmount || 0);
      const paidAmt = p ? Number(p.amount || 0) : 0;
      const isOnlinePaid = String(p?.status || "").toUpperCase() === "PAID";
      const isDelivered = ["DELIVERED", "COMPLETED"].includes(String(o.status || "").toUpperCase());
      const isCancelled = String(o.status || "").toUpperCase() === "CANCELLED";
      const codExpected = isCancelled || isOnlinePaid ? 0 : total;
      const shippingFee = isCancelled
        ? 0
        : o.ghnOrderCode
          ? DEFAULT_GHN_FEE
          : o.goshipOrderCode
            ? DEFAULT_GOSHIP_FEE
            : 0;
      const netReceived = isCancelled ? 0 : Math.max(0, total - shippingFee);
      const isMatched = isOnlinePaid ? Math.abs(paidAmt - total) < 1 : isDelivered;
      return {
        ...o,
        carrierLabel: o.ghnOrderCode ? "GHN" : o.goshipOrderCode ? "GOSHIP" : "",
        trackingCode: o.ghnOrderCode || o.goshipOrderCode || "",
        paymentCode: String(p?.paymentMethodCode || "COD").toUpperCase(),
        paymentStatus: String(p?.status || "UNPAID").toUpperCase(),
        codExpected,
        shippingFee,
        netReceived,
        reconcileStatus: isCancelled ? "CANCELLED" : isMatched ? "RECONCILED" : "PENDING",
      };
    });
  }, [orders, paymentsMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "GHN" && !r.ghnOrderCode) return false;
      if (filter === "GOSHIP" && !r.goshipOrderCode) return false;
      if (filter === "RECONCILED" && r.reconcileStatus !== "RECONCILED") return false;
      if (filter === "PENDING" && r.reconcileStatus !== "PENDING") return false;
      const dStr = r.createdAt ? String(r.createdAt).slice(0, 10) : "";
      if (fromDate && dStr && dStr < fromDate) return false;
      if (toDate && dStr && dStr > toDate) return false;
      if (q) {
        const hay = `#${r.id} ${r.trackingCode} ${r.customerName || ""} ${r.phone || ""} ${r.paymentCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, filter, search, fromDate, toDate]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const stats = useMemo(() => {
    const valid = filtered.filter((r) => r.status !== "CANCELLED");
    const ghnCount = filtered.filter((r) => Boolean(r.ghnOrderCode)).length;
    const goshipCount = filtered.filter((r) => Boolean(r.goshipOrderCode)).length;
    const totalRevenue = valid.reduce((s, r) => s + Number(r.totalAmount || 0), 0);
    const totalCod = valid.reduce((s, r) => s + r.codExpected, 0);
    const totalShipFee = valid.reduce((s, r) => s + r.shippingFee, 0);
    const totalNet = valid.reduce((s, r) => s + r.netReceived, 0);
    const reconciledCount = filtered.filter((r) => r.reconcileStatus === "RECONCILED").length;
    const pendingCount = filtered.filter((r) => r.reconcileStatus === "PENDING").length;
    return { ghnCount, goshipCount, totalRevenue, totalCod, totalShipFee, totalNet, reconciledCount, pendingCount };
  }, [filtered]);

  function exportCsv() {
    const headers = [
      "OrderID",
      "CreatedAt",
      "Carrier",
      "TrackingCode",
      "Customer",
      "Phone",
      "TotalAmount",
      "PaymentMethod",
      "PaymentStatus",
      "COD_Expected",
      "ShippingFee",
      "NetReceived",
      "OrderStatus",
      "ReconcileStatus",
    ];
    const lines = [headers.join(",")];
    filtered.forEach((r) => {
      lines.push(
        [
          r.id,
          r.createdAt ? String(r.createdAt).slice(0, 19).replace("T", " ") : "",
          r.carrierLabel || "",
          r.trackingCode || "",
          `"${String(r.customerName || "").replace(/"/g, '""')}"`,
          r.phone || "",
          r.totalAmount || 0,
          r.paymentCode,
          r.paymentStatus,
          r.codExpected,
          r.shippingFee,
          r.netReceived,
          r.status,
          r.reconcileStatus,
        ].join(",")
      );
    });
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bao-cao-doi-soat-cod-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg({ type: "success", text: `Đã xuất ${filtered.length} dòng đối soát ra file CSV (Excel).` });
  }

  async function handlePrint(code) {
    try {
      const res = await shippingService.getGhnPrintUrl(code);
      if (res?.ok && res.printUrl) {
        window.open(res.printUrl, "_blank", "noopener,noreferrer");
      } else {
        setMsg({ type: "error", text: res?.message || "Không lấy được link in A5." });
      }
    } catch {
      setMsg({ type: "error", text: "Lỗi kết nối API in vận đơn GHN." });
    }
  }

  const kpiCardStyle = {
    background: "#fff",
    border: "1px solid var(--ad-line, #e5e7eb)",
    borderRadius: 12,
    padding: "13px 15px",
    minWidth: 0,
  };

  return (
    <div>
      {/* Header gọn, chuẩn layout Admin (tiêu đề trái, nút phải) */}
      <div className="admin-header" style={{ marginBottom: 14 }}>
        <div>
          <h1>Đối soát COD &amp; Báo cáo doanh thu</h1>
          <p className="ad-dash-sub">
            Đối chiếu tự động từng đơn hàng, tiền thu hộ COD, phí vận chuyển GHN / Goship và thực nhận ròng.
          </p>
        </div>
        <div className="ad-head-actions">
          <span className="ad-mono-tag tabular">{filtered.length} đơn</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadData}>
            Làm mới
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={exportCsv}>
            Xuất CSV (Excel)
          </button>
        </div>
      </div>

      {msg.text && (
        <div className={`alert ${msg.type === "error" ? "alert-error" : "alert-success"}`} style={{ marginBottom: 12 }}>
          {msg.text}
        </div>
      )}

      {/* 5 thẻ KPI gọn, có viền rõ ràng */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10, marginBottom: 14 }}>
        <div style={kpiCardStyle}>
          <div style={{ fontSize: 11.5, color: "var(--ad-muted, #64748b)", fontWeight: 500 }}>Tổng doanh thu (hợp lệ)</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 4, color: "#0f172a", whiteSpace: "nowrap" }}>
            {formatCurrency(stats.totalRevenue)}
          </div>
        </div>
        <div style={kpiCardStyle}>
          <div style={{ fontSize: 11.5, color: "var(--ad-muted, #64748b)", fontWeight: 500 }}>Cần thu hộ (COD)</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 4, color: "#0f172a", whiteSpace: "nowrap" }}>
            {formatCurrency(stats.totalCod)}
          </div>
        </div>
        <div style={kpiCardStyle}>
          <div style={{ fontSize: 11.5, color: "var(--ad-muted, #64748b)", fontWeight: 500 }}>
            Phí ship ({stats.ghnCount} GHN · {stats.goshipCount} Goship)
          </div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: "#c2410c", marginTop: 4, whiteSpace: "nowrap" }}>
            −{formatCurrency(stats.totalShipFee)}
          </div>
        </div>
        <div style={{ ...kpiCardStyle, borderColor: "#86efac", background: "#f0fdf4" }}>
          <div style={{ fontSize: 11.5, color: "#166534", fontWeight: 600 }}>Thực nhận ròng</div>
          <div className="mono" style={{ fontSize: 19, fontWeight: 800, color: "#15803d", marginTop: 4, whiteSpace: "nowrap" }}>
            {formatCurrency(stats.totalNet)}
          </div>
        </div>
        <div style={kpiCardStyle}>
          <div style={{ fontSize: 11.5, color: "var(--ad-muted, #64748b)", fontWeight: 500 }}>Đã khớp / Chờ đối soát</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 4, whiteSpace: "nowrap" }}>
            <span style={{ color: "#15803d" }}>{stats.reconciledCount}</span>
            <span style={{ color: "#94a3b8", margin: "0 4px" }}>/</span>
            <span style={{ color: "#b45309" }}>{stats.pendingCount}</span>
          </div>
        </div>
      </div>

      {/* Bảng đối soát + toolbar tìm kiếm/lọc + phân trang */}
      <section className="admin-card" style={{ padding: 0, overflow: "hidden" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            padding: "12px 14px",
            borderBottom: "1px solid var(--ad-line, #e5e7eb)",
            background: "#f8fafc",
          }}
        >
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {[
              { key: "ALL", label: `Tất cả (${rows.length})` },
              { key: "GHN", label: `GHN (${rows.filter((r) => Boolean(r.ghnOrderCode)).length})` },
              { key: "GOSHIP", label: `Goship (${rows.filter((r) => Boolean(r.goshipOrderCode)).length})` },
              { key: "RECONCILED", label: `Đã khớp (${rows.filter((r) => r.reconcileStatus === "RECONCILED").length})` },
              { key: "PENDING", label: `Chờ đối soát (${rows.filter((r) => r.reconcileStatus === "PENDING").length})` },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                className={`btn btn-sm ${filter === t.key ? "btn-primary" : "btn-outline"}`}
                onClick={() => setFilter(t.key)}
                style={{ whiteSpace: "nowrap" }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 12 }}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã đơn, vận đơn, khách..."
              style={{
                height: 30,
                width: 210,
                padding: "0 10px",
                borderRadius: 7,
                border: "1px solid var(--ad-line-strong, #cbd5e1)",
                background: "#fff",
                fontSize: 12.5,
              }}
            />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              style={{ height: 30, padding: "0 8px", borderRadius: 7, border: "1px solid var(--ad-line-strong, #cbd5e1)", background: "#fff" }}
            />
            <span style={{ color: "#94a3b8" }}>→</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              style={{ height: 30, padding: "0 8px", borderRadius: 7, border: "1px solid var(--ad-line-strong, #cbd5e1)", background: "#fff" }}
            />
            {(fromDate || toDate || search) && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setFromDate("");
                  setToDate("");
                  setSearch("");
                }}
              >
                Xóa lọc
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="ad-empty" style={{ padding: 36 }}>Đang tải dữ liệu đối soát...</div>
        ) : filtered.length === 0 ? (
          <div className="ad-empty" style={{ padding: 36 }}>Không có đơn phù hợp bộ lọc.</div>
        ) : (
          <>
            <div className="table-wrap" style={{ overflowX: "auto" }}>
              <table className="data-table" style={{ fontSize: 12.5 }}>
                <thead>
                  <tr>
                    <th style={{ whiteSpace: "nowrap" }}>Đơn</th>
                    <th style={{ whiteSpace: "nowrap" }}>Vận đơn</th>
                    <th style={{ whiteSpace: "nowrap" }}>Khách hàng</th>
                    <th className="num-col" style={{ whiteSpace: "nowrap" }}>Tổng đơn</th>
                    <th style={{ whiteSpace: "nowrap" }}>Thanh toán</th>
                    <th className="num-col" style={{ whiteSpace: "nowrap" }}>Thu hộ COD</th>
                    <th className="num-col" style={{ whiteSpace: "nowrap" }}>Phí ship</th>
                    <th className="num-col" style={{ whiteSpace: "nowrap" }}>Thực nhận</th>
                    <th style={{ whiteSpace: "nowrap" }}>Đối soát</th>
                    <th className="num-col" style={{ whiteSpace: "nowrap" }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRows.map((r) => (
                    <tr key={r.id}>
                      <td className="mono-cell" style={{ fontWeight: 600, whiteSpace: "nowrap" }}>#{r.id}</td>
                      <td className="mono-cell" style={{ whiteSpace: "nowrap" }}>
                        {r.ghnOrderCode ? (
                          <span style={{ padding: "2px 7px", borderRadius: 6, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d", fontWeight: 600, fontSize: 11.5 }}>
                            GHN · {r.ghnOrderCode}
                          </span>
                        ) : r.goshipOrderCode ? (
                          <span style={{ padding: "2px 7px", borderRadius: 6, background: "#f0f9ff", border: "1px solid #bae6fd", color: "#0369a1", fontWeight: 600, fontSize: 11.5 }}>
                            Goship · {r.goshipOrderCode}
                          </span>
                        ) : (
                          <span style={{ color: "var(--ad-muted, #94a3b8)" }}>—</span>
                        )}
                      </td>
                      <td style={{ whiteSpace: "nowrap", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis" }} title={r.customerName}>
                        {r.customerName}
                      </td>
                      <td className="num-col mono-cell" style={{ whiteSpace: "nowrap" }}>{formatCurrency(r.totalAmount)}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            padding: "2px 7px",
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: r.paymentStatus === "PAID" ? "#dcfce7" : "#f1f5f9",
                            color: r.paymentStatus === "PAID" ? "#15803d" : "#475569",
                          }}
                        >
                          {r.paymentCode} · {r.paymentStatus === "PAID" ? "PAID" : "UNPAID"}
                        </span>
                      </td>
                      <td className="num-col mono-cell" style={{ whiteSpace: "nowrap" }}>{formatCurrency(r.codExpected)}</td>
                      <td className="num-col mono-cell" style={{ whiteSpace: "nowrap", color: r.shippingFee > 0 ? "#c2410c" : "var(--ad-muted, #94a3b8)" }}>
                        {r.shippingFee > 0 ? `−${formatCurrency(r.shippingFee)}` : "—"}
                      </td>
                      <td className="num-col mono-cell" style={{ whiteSpace: "nowrap", fontWeight: 700, color: "#15803d" }}>
                        {formatCurrency(r.netReceived)}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            display: "inline-block",
                            background:
                              r.reconcileStatus === "RECONCILED"
                                ? "#dcfce7"
                                : r.reconcileStatus === "CANCELLED"
                                  ? "#fee2e2"
                                  : "#fef3c7",
                            color:
                              r.reconcileStatus === "RECONCILED"
                                ? "#15803d"
                                : r.reconcileStatus === "CANCELLED"
                                  ? "#b91c1c"
                                  : "#92400e",
                          }}
                        >
                          {r.reconcileStatus === "RECONCILED"
                            ? "Đã khớp"
                            : r.reconcileStatus === "CANCELLED"
                              ? "Đã hủy"
                              : "Chờ đối soát"}
                        </span>
                      </td>
                      <td className="num-col" style={{ whiteSpace: "nowrap" }}>
                        {r.ghnOrderCode ? (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => handlePrint(r.ghnOrderCode)}>
                            In A5
                          </button>
                        ) : r.goshipOrderCode ? (
                          <span style={{ fontSize: 11.5, color: "#0369a1", fontWeight: 600 }}>Goship</span>
                        ) : (
                          <span style={{ fontSize: 11.5, color: "var(--ad-muted, #94a3b8)" }}>Chưa đẩy</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Thanh phân trang đầy đủ */}
            <div className="pagination-bar" style={{ padding: "11px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12.5 }}>
                <span className="tabular">
                  Hiển thị {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} / <strong>{filtered.length}</strong> đơn
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  style={{ height: 28, padding: "0 6px", borderRadius: 6, border: "1px solid var(--ad-line-strong, #cbd5e1)", background: "#fff", fontSize: 12 }}
                >
                  <option value={10}>10 / trang</option>
                  <option value={20}>20 / trang</option>
                  <option value={50}>50 / trang</option>
                </select>
              </div>
              <div className="pagination-controls" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Trước
                </button>
                <span className="tabular" style={{ fontSize: 12.5, padding: "0 6px", color: "#475569" }}>
                  Trang <strong>{safePage}</strong> / {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Sau
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
