import { useEffect, useMemo, useState } from "react";
import { orderService } from "../../services/orderService";
import { formatCurrency } from "../../components/ProductCard";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";

function formatDateTime(raw) {
  if (!raw) return "—";
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? String(raw) : d.toLocaleString("vi-VN");
}

function escapeCsv(val) {
  const s = String(val ?? "");
  return `"${s.replaceAll('"', '""')}"`;
}

export default function InvoiceAdminPage() {
  const [invoices, setInvoices] = useState([]);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busyId, setBusyId] = useState(null);

  async function loadAll() {
    try {
      setLoading(true);
      setError("");
      const [list, status] = await Promise.all([
        orderService.listInvoices(),
        orderService.getInvoiceStatus().catch(() => null),
      ]);
      setInvoices(Array.isArray(list) ? list : []);
      setConfig(status);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải danh sách hóa đơn điện tử."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== "ALL" && String(inv.status || "").toUpperCase() !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return [
        inv.orderId,
        inv.invSeries,
        inv.invNo,
        inv.transactionId,
        inv.buyerName,
        inv.buyerCompanyName,
        inv.buyerTaxCode,
        inv.buyerEmail,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [invoices, keyword, statusFilter]);

  const stats = useMemo(() => {
    const issued = invoices.filter((i) => i.status === "ISSUED");
    const cancelled = invoices.filter((i) => i.status === "CANCELLED");
    const totalAmount = issued.reduce((s, i) => s + Number(i.totalAmount || 0), 0);
    const totalVat = issued.reduce((s, i) => s + Number(i.vatAmount || 0), 0);
    return { total: invoices.length, issued: issued.length, cancelled: cancelled.length, totalAmount, totalVat };
  }, [invoices]);

  async function handleCancel(inv) {
    if (!window.confirm(`Hủy hóa đơn ${inv.invSeries}-${inv.invNo} của đơn hàng #${inv.orderId}?`)) return;
    try {
      setBusyId(inv.orderId);
      setError("");
      setSuccess("");
      await orderService.cancelInvoice(inv.orderId);
      setSuccess(`Đã hủy hóa đơn ${inv.invSeries}-${inv.invNo} (Đơn #${inv.orderId}).`);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể hủy hóa đơn điện tử."));
    } finally {
      setBusyId(null);
    }
  }

  function handleExportCsv() {
    const header = [
      "ID",
      "Đơn hàng",
      "Ký hiệu",
      "Số HĐ",
      "Mã tra cứu",
      "Khách hàng",
      "Công ty",
      "MST",
      "Email",
      "Thuế suất (%)",
      "Tiền chưa VAT",
      "Tiền VAT",
      "Tổng cộng",
      "Chế độ",
      "Trạng thái",
      "Ngày phát hành",
    ];
    const rows = filtered.map((i) => [
      i.id,
      `#${i.orderId}`,
      i.invSeries,
      i.invNo,
      i.transactionId,
      i.buyerName,
      i.buyerCompanyName || "",
      i.buyerTaxCode || "",
      i.buyerEmail || "",
      i.vatRate,
      i.netAmount,
      i.vatAmount,
      i.totalAmount,
      i.mode,
      i.status,
      formatDateTime(i.issuedAt),
    ]);
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hoa-don-dien-tu-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1>Hóa đơn điện tử (MISA meInvoice Sandbox)</h1>
          <p className="muted">
            Quản lý, tra cứu, in PDF và xuất báo cáo kế toán các hóa đơn GTGT đã phát hành.
            {config && (
              <span
                style={{
                  marginLeft: 8,
                  padding: "2px 8px",
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 600,
                  background: config.mode === "SANDBOX_LIVE" ? "#dcfce7" : "#fef3c7",
                  color: config.mode === "SANDBOX_LIVE" ? "#166534" : "#92400e",
                }}
              >
                {config.mode} · Ký hiệu {config.invSeries}
              </span>
            )}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadAll} disabled={loading}>
            Làm mới
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleExportCsv} disabled={filtered.length === 0}>
            Xuất CSV (Excel)
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div className="admin-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--ad-muted)" }}>Tổng số hóa đơn</div>
          <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{stats.total}</div>
        </div>
        <div className="admin-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--ad-muted)" }}>Đã phát hành / Đã hủy</div>
          <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>
            <span style={{ color: "#15803d" }}>{stats.issued}</span>
            <span style={{ color: "#94a3b8", margin: "0 6px" }}>/</span>
            <span style={{ color: "#b91c1c" }}>{stats.cancelled}</span>
          </div>
        </div>
        <div className="admin-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--ad-muted)" }}>Doanh số hóa đơn (đã xuất)</div>
          <div style={{ fontSize: 20, fontWeight: 700, marginTop: 4, color: "#0f172a" }}>
            {formatCurrency(stats.totalAmount)}
          </div>
        </div>
        <div className="admin-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--ad-muted)" }}>Tổng thuế GTGT (VAT)</div>
          <div style={{ fontSize: 20, fontWeight: 700, marginTop: 4, color: "#1d4ed8" }}>
            {formatCurrency(stats.totalVat)}
          </div>
        </div>
      </div>

      <div className="admin-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[
              { key: "ALL", label: `Tất cả (${stats.total})` },
              { key: "ISSUED", label: `Đã phát hành (${stats.issued})` },
              { key: "CANCELLED", label: `Đã hủy (${stats.cancelled})` },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                className={statusFilter === t.key ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm"}
                onClick={() => setStatusFilter(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <input
            type="text"
            placeholder="Tìm số HĐ, mã đơn, khách hàng, MST, mã tra cứu..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            style={{
              minWidth: 260,
              padding: "7px 10px",
              borderRadius: 7,
              border: "1px solid var(--ad-line)",
              fontSize: 12.5,
            }}
          />
        </div>

        {loading ? (
          <div className="state-box">Đang tải danh sách hóa đơn điện tử...</div>
        ) : filtered.length === 0 ? (
          <div className="state-box">
            Chưa có hóa đơn điện tử nào. Bạn vào mục <strong>Đơn hàng</strong> → bấm <strong>Chi tiết</strong> → <strong>Xuất HĐ điện tử</strong> để tạo hóa đơn đầu tiên.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Đơn</th>
                  <th>Ký hiệu / Số HĐ</th>
                  <th>Mã tra cứu</th>
                  <th>Người mua / MST</th>
                  <th className="num-col">Chưa VAT</th>
                  <th className="num-col">VAT</th>
                  <th className="num-col">Tổng tiền</th>
                  <th>Trạng thái</th>
                  <th>Ngày phát hành</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => (
                  <tr key={inv.id}>
                    <td className="mono-cell">#{inv.orderId}</td>
                    <td>
                      <strong className="mono-cell">{inv.invSeries}</strong>
                      <div className="mono-cell" style={{ fontSize: 11.5, color: "#64748b" }}>{inv.invNo}</div>
                    </td>
                    <td className="mono-cell" style={{ fontSize: 12 }}>{inv.transactionId || "—"}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{inv.buyerCompanyName || inv.buyerName || "—"}</div>
                      {inv.buyerTaxCode && (
                        <div className="mono-cell" style={{ fontSize: 11.5, color: "#64748b" }}>MST: {inv.buyerTaxCode}</div>
                      )}
                    </td>
                    <td className="num-col mono-cell">{formatCurrency(inv.netAmount)}</td>
                    <td className="num-col mono-cell">
                      {formatCurrency(inv.vatAmount)}
                      <div style={{ fontSize: 11, color: "#64748b" }}>{inv.vatRate}%</div>
                    </td>
                    <td className="num-col mono-cell" style={{ fontWeight: 600 }}>{formatCurrency(inv.totalAmount)}</td>
                    <td>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: "3px 8px",
                          borderRadius: 999,
                          background: inv.status === "ISSUED" ? "#dcfce7" : inv.status === "CANCELLED" ? "#fee2e2" : "#fef3c7",
                          color: inv.status === "ISSUED" ? "#166534" : inv.status === "CANCELLED" ? "#991b1b" : "#92400e",
                        }}
                      >
                        {inv.status === "ISSUED" ? "Đã phát hành" : inv.status === "CANCELLED" ? "Đã hủy" : inv.status}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, whiteSpace: "nowrap" }}>{formatDateTime(inv.issuedAt)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <a
                          href={orderService.getInvoiceHtmlUrl(inv.orderId)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline btn-sm"
                          style={{ fontSize: 11.5, textDecoration: "none" }}
                        >
                          Xem / In
                        </a>
                        {inv.status === "ISSUED" && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={busyId === inv.orderId}
                            onClick={() => handleCancel(inv)}
                            style={{ fontSize: 11.5, borderColor: "#ef4444", color: "#b91c1c" }}
                          >
                            {busyId === inv.orderId ? "..." : "Hủy"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
