import { useEffect, useState } from "react";
import { orderService } from "../../services/orderService";
import { paymentService } from "../../services/paymentService";
import { shippingService } from "../../services/shippingService";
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
  const [ghnPushingId, setGhnPushingId] = useState(null);
  const [ghnCodes, setGhnCodes] = useState({});
  const [goshipPushingId, setGoshipPushingId] = useState(null);
  const [goshipCodes, setGoshipCodes] = useState({});
  const [syncingId, setSyncingId] = useState(null);
  const [bulkSyncing, setBulkSyncing] = useState(false);
  const [carrierCancelling, setCarrierCancelling] = useState(false);
  const [carrierStatuses, setCarrierStatuses] = useState({});
  const [modalInvoice, setModalInvoice] = useState({ loading: false, data: null, error: "", busy: false });
  const [invoiceForm, setInvoiceForm] = useState({ buyerCompanyName: "", buyerTaxCode: "", buyerEmail: "", vatRate: 8 });

  async function handleCancelCarrier(order, carrier) {
    if (!order || carrierCancelling) return;
    const label = carrier === "GOSHIP" ? "Goship" : "GHN";
    const ok = window.confirm(
      `Hủy riêng vận đơn ${label} của đơn #${order.id}?\n(Đơn hàng nội bộ sẽ được giữ nguyên để bạn đẩy sang hãng khác nếu muốn.)`
    );
    if (!ok) return;
    try {
      setCarrierCancelling(true);
      setError("");
      setSuccess("");
      const res = await shippingService.cancelCarrierShipment({ orderId: order.id, carrier });
      if (res?.ok) {
        if (carrier === "GHN") {
          setGhnCodes((prev) => {
            const next = { ...prev };
            delete next[order.id];
            return next;
          });
        } else {
          setGoshipCodes((prev) => {
            const next = { ...prev };
            delete next[order.id];
            return next;
          });
        }
        setSuccess(res.message || `Đã hủy vận đơn ${label} cho đơn #${order.id}.`);
        setSelectedOrder((prev) =>
          prev && prev.id === order.id
            ? {
                ...prev,
                ghnOrderCode: carrier === "GHN" ? null : prev.ghnOrderCode,
                goshipOrderCode: carrier === "GOSHIP" ? null : prev.goshipOrderCode,
              }
            : prev
        );
        await loadOrders(page);
      } else {
        setError(res?.message || `${label} từ chối hủy vận đơn này.`);
      }
    } catch (err) {
      setError(extractErrorMessage(err, `Không thể hủy vận đơn ${label}.`));
    } finally {
      setCarrierCancelling(false);
    }
  }
  const [modalTracking, setModalTracking] = useState({ loading: false, carrier: "", data: null, error: "" });

  async function handleSyncStatus(order) {
    if (!order || syncingId === order.id) return;
    try {
      setSyncingId(order.id);
      setError("");
      setSuccess("");
      const res = await shippingService.syncOrderShippingStatus(order.id);
      if (res?.ok) {
        if (res.carrierStatus) {
          setCarrierStatuses((prev) => ({
            ...prev,
            [order.id]: { carrier: res.carrier, status: res.carrierStatus },
          }));
        }
        setSuccess(res.message || `Đã đồng bộ trạng thái đơn #${order.id}.`);
        await loadOrders(page);
      } else {
        const msg = String(res?.message || "");
        setError(
          msg.toLowerCase().includes("<html") || msg.toLowerCase().includes("<!doctype")
            ? "Goship Sandbox trả về lỗi máy chủ. Vui lòng thử lại sau."
            : msg || `Không thể đồng bộ trạng thái đơn #${order.id}.`
        );
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể đồng bộ trạng thái vận đơn."));
    } finally {
      setSyncingId(null);
    }
  }

  async function handleSyncAll() {
    if (bulkSyncing) return;
    try {
      setBulkSyncing(true);
      setError("");
      setSuccess("");
      const res = await shippingService.syncAllShippingStatuses();
      if (Array.isArray(res?.results)) {
        setCarrierStatuses((prev) => {
          const next = { ...prev };
          res.results.forEach((r) => {
            if (r?.orderId && r?.carrierStatus) {
              next[r.orderId] = { carrier: r.carrier, status: r.carrierStatus };
            }
          });
          return next;
        });
      }
      setSuccess(res?.message || "Đã đồng bộ tất cả đơn vận chuyển đang mở.");
      await loadOrders(page);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể đồng bộ hàng loạt."));
    } finally {
      setBulkSyncing(false);
    }
  }

  useEffect(() => {
    if (!selectedOrder) {
      setModalTracking({ loading: false, carrier: "", data: null, error: "" });
      setModalInvoice({ loading: false, data: null, error: "", busy: false });
      return;
    }
    let invoiceCancelled = false;
    setModalInvoice({ loading: true, data: null, error: "", busy: false });
    orderService.getInvoice(selectedOrder.id)
      .then((inv) => {
        if (!invoiceCancelled) {
          setModalInvoice({ loading: false, data: inv || null, error: "", busy: false });
        }
      })
      .catch(() => {
        if (!invoiceCancelled) {
          setModalInvoice({ loading: false, data: null, error: "", busy: false });
        }
      });
    const gCode = ghnCodes[selectedOrder.id] || selectedOrder.ghnOrderCode;
    const gsCode = goshipCodes[selectedOrder.id] || selectedOrder.goshipOrderCode;
    if (!gCode && !gsCode) {
      setModalTracking({ loading: false, carrier: "", data: null, error: "" });
      return;
    }
    let cancelled = false;
    setModalTracking({ loading: true, carrier: gCode ? "GHN" : "GOSHIP", data: null, error: "" });
    const req = gsCode
      ? shippingService.getGoshipTracking(gsCode)
      : shippingService.getGhnTracking(gCode);
    req
      .then((res) => {
        if (cancelled) return;
        const d = gsCode
          ? (Array.isArray(res?.data) ? res.data[0] : res?.data)
          : res?.data;
        if (res?.ok && d) {
          setModalTracking({ loading: false, carrier: gsCode ? "GOSHIP" : "GHN", data: d, error: "" });
        } else {
          setModalTracking({
            loading: false,
            carrier: gsCode ? "GOSHIP" : "GHN",
            data: null,
            error: res?.message || "Không lấy được hành trình từ hãng vận chuyển.",
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setModalTracking({ loading: false, carrier: gsCode ? "GOSHIP" : "GHN", data: null, error: "Lỗi kết nối hãng vận chuyển." });
        }
      });
    return () => {
      cancelled = true;
      invoiceCancelled = true;
    };
  }, [selectedOrder]);

  async function handleIssueInvoice(order) {
    if (!order || modalInvoice.busy) return;
    setModalInvoice((prev) => ({ ...prev, busy: true, error: "" }));
    try {
      const saved = await orderService.issueInvoice(order.id, {
        buyerCompanyName: invoiceForm.buyerCompanyName.trim(),
        buyerTaxCode: invoiceForm.buyerTaxCode.trim(),
        buyerEmail: invoiceForm.buyerEmail.trim(),
        vatRate: Number(invoiceForm.vatRate) || 8,
      });
      setModalInvoice({ loading: false, data: saved, error: "", busy: false });
      if (saved?.status === "ISSUED") {
        setSuccess(`Đã phát hành hóa đơn điện tử ${saved.invSeries || ""}-${saved.invNo || ""} (${saved.mode}) cho đơn #${order.id}.`);
      } else {
        setModalInvoice({ loading: false, data: saved, error: saved?.errorMessage || "Phát hành hóa đơn thất bại.", busy: false });
      }
    } catch (err) {
      setModalInvoice((prev) => ({
        ...prev,
        busy: false,
        error: extractErrorMessage(err, "Không thể phát hành hóa đơn điện tử."),
      }));
    }
  }

  async function handleCancelInvoice(order) {
    if (!order || modalInvoice.busy) return;
    if (!window.confirm(`Hủy hóa đơn điện tử của đơn hàng #${order.id}?`)) return;
    setModalInvoice((prev) => ({ ...prev, busy: true, error: "" }));
    try {
      const updated = await orderService.cancelInvoice(order.id);
      setModalInvoice({ loading: false, data: updated, error: "", busy: false });
      setSuccess(`Đã hủy hóa đơn điện tử đơn hàng #${order.id}.`);
    } catch (err) {
      setModalInvoice((prev) => ({
        ...prev,
        busy: false,
        error: extractErrorMessage(err, "Không thể hủy hóa đơn điện tử."),
      }));
    }
  }

  async function handlePushGoship(order) {
    if (!order || goshipPushingId === order.id) return;
    try {
      setGoshipPushingId(order.id);
      setError("");
      setSuccess("");
      const res = await shippingService.createGoshipShipment({ orderId: order.id });
      const rawTrack = String(res?.tracking_number || res?.data?.tracking_number || "").trim();
      const validTrack = rawTrack && rawTrack.toUpperCase() !== "NULL" ? rawTrack : "";
      const code = validTrack || res?.id || res?.data?.id;
      if (res?.ok && code) {
        setGoshipCodes((prev) => ({ ...prev, [order.id]: String(code) }));
        const extra = [
          res?.carrier ? `Hãng: ${res.carrier}` : "",
          res?.fee ? `Phí: ${formatCurrency(res.fee)}` : "",
          res?.resolvedAddress ? `Tuyến: ${res.resolvedAddress}` : "",
        ]
          .filter(Boolean)
          .join(" · ");
        setSuccess(
          `Đã đẩy đơn #${order.id} sang Goship Sandbox thành công! Mã vận đơn: ${code}` +
            (extra ? ` · ${extra}` : "")
        );
      } else {
        setError(res?.message || "Goship Sandbox từ chối tạo vận đơn. Vui lòng kiểm tra địa chỉ/tuyến.");
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể đẩy đơn sang Goship Sandbox."));
    } finally {
      setGoshipPushingId(null);
    }
  }
  const [paymentsMap, setPaymentsMap] = useState({});

  useEffect(() => {
    paymentService
      .getAll()
      .then((list) => {
        if (!Array.isArray(list)) return;
        const map = {};
        list.forEach((p) => {
          const oid = Number(p.orderId);
          if (!oid) return;
          const cur = map[oid];
          if (!cur || String(p.status).toUpperCase() === "PAID") {
            map[oid] = p;
          }
        });
        setPaymentsMap(map);
      })
      .catch(() => {});
  }, []);

  async function handlePushGhn(order) {
    if (!order || ghnPushingId === order.id) return;
    try {
      setGhnPushingId(order.id);
      setError("");
      setSuccess("");
      const res = await shippingService.createGhnOrder({ orderId: order.id });
      if (res?.ok && res?.data?.order_code) {
        const code = res.data.order_code;
        setGhnCodes((prev) => ({ ...prev, [order.id]: code }));
        setSuccess(
          `Đã đẩy đơn #${order.id} sang GHN Sandbox thành công! Mã vận đơn: ${code}` +
            (res.data.total_fee ? ` · Phí ship: ${formatCurrency(res.data.total_fee)}` : "")
        );
      } else {
        setError(res?.message || "GHN Sandbox từ chối tạo vận đơn. Vui lòng kiểm tra địa chỉ/shop.");
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể đẩy đơn sang GHN Sandbox."));
    } finally {
      setGhnPushingId(null);
    }
  }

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

  async function handlePrintGhn(orderCode) {
    if (!orderCode) return;
    try {
      setError("");
      const res = await shippingService.getGhnPrintUrl(orderCode);
      if (res?.ok && res.printUrl) {
        window.open(res.printUrl, "_blank", "noopener,noreferrer");
      } else {
        setError(res?.message || "Không thể lấy phiếu in vận đơn GHN.");
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể mở phiếu in vận đơn GHN."));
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
          <button
            type="button"
            className="btn btn-outline"
            disabled={bulkSyncing}
            onClick={handleSyncAll}
            style={{ borderColor: "#6366f1", color: "#4338ca" }}
          >
            {bulkSyncing ? "Đang đồng bộ..." : "Đồng bộ tất cả"}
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
                    <th>Thanh toán</th>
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
                      <td style={{ whiteSpace: "nowrap", fontSize: 12 }}>
                        {(() => {
                          const p = paymentsMap[Number(order.id)];
                          const code = String(p?.paymentMethodCode || order.paymentMethod || "COD").toUpperCase();
                          const isPaid = String(p?.status || "").toUpperCase() === "PAID";
                          return (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                padding: "2px 8px",
                                borderRadius: 999,
                                fontWeight: 600,
                                background: isPaid ? "#dcfce7" : code === "SEPAY" || code === "VNPAY" ? "#dbeafe" : "#f1f5f9",
                                color: isPaid ? "#15803d" : code === "SEPAY" || code === "VNPAY" ? "#1d4ed8" : "#475569",
                              }}
                            >
                              {code}
                              {isPaid ? " · PAID" : ""}
                            </span>
                          );
                        })()}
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
                          {(() => {
                            const code = ghnCodes[order.id] || order.ghnOrderCode;
                            return code ? (
                              <button
                                type="button"
                                onClick={() => handlePrintGhn(code)}
                                title={`In phiếu giao hàng A5 — GHN ${code}`}
                                className="btn btn-outline btn-sm"
                                style={{ borderColor: "#16a34a", color: "#15803d" }}
                              >
                                In GHN ({code})
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handlePushGhn(order)}
                                disabled={ghnPushingId === order.id || order.status === "CANCELLED"}
                                title="Đẩy đơn hàng sang GHN Sandbox"
                                className="btn btn-outline btn-sm"
                                style={{ borderColor: "#f97316", color: "#c2410c" }}
                              >
                                {ghnPushingId === order.id ? "Đang đẩy..." : "Đẩy GHN"}
                              </button>
                            );
                          })()}
                          {(() => {
                            const gCode = goshipCodes[order.id] || order.goshipOrderCode;
                            return (
                              <button
                                type="button"
                                onClick={() => handlePushGoship(order)}
                                disabled={goshipPushingId === order.id || order.status === "CANCELLED" || Boolean(gCode)}
                                title={gCode ? `Đã đẩy Goship: ${gCode} (đã lưu DB)` : "Đẩy đơn sang Goship Sandbox"}
                                className="btn btn-outline btn-sm"
                                style={{
                                  borderColor: gCode ? "#059669" : "#0ea5e9",
                                  color: gCode ? "#047857" : "#0369a1",
                                }}
                              >
                                {goshipPushingId === order.id
                                  ? "Đang đẩy..."
                                  : gCode
                                    ? `Goship: ${gCode}`
                                    : "Đẩy Goship"}
                              </button>
                            );
                          })()}
                          {(ghnCodes[order.id] || order.ghnOrderCode || goshipCodes[order.id] || order.goshipOrderCode) && (
                            <button
                              type="button"
                              onClick={() => handleSyncStatus(order)}
                              disabled={syncingId === order.id}
                              title={
                                carrierStatuses[order.id]
                                  ? `${carrierStatuses[order.id].carrier}: ${carrierStatuses[order.id].status}`
                                  : "Kéo trạng thái mới nhất từ GHN / Goship về đồng bộ đơn hàng"
                              }
                              className="btn btn-outline btn-sm"
                              style={{ borderColor: "#6366f1", color: "#4338ca" }}
                            >
                              {syncingId === order.id ? "Đang đồng bộ..." : "Đồng bộ"}
                            </button>
                          )}
                          {carrierStatuses[order.id]?.status && (
                            <span
                              style={{
                                fontSize: 10.5,
                                padding: "2px 6px",
                                borderRadius: 999,
                                background: "#eef2ff",
                                color: "#4338ca",
                                border: "1px solid #c7d2fe",
                                fontWeight: 500,
                              }}
                              title={`Trạng thái live từ ${carrierStatuses[order.id].carrier}`}
                            >
                              {carrierStatuses[order.id].status}
                            </span>
                          )}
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

              {(ghnCodes[selectedOrder.id] || selectedOrder.ghnOrderCode || goshipCodes[selectedOrder.id] || selectedOrder.goshipOrderCode) && (
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: 9,
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    fontSize: 12.5,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <strong style={{ color: "#0f172a" }}>
                      Hành trình {modalTracking.carrier === "GOSHIP" ? "Goship" : "GHN"} live
                    </strong>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={syncingId === selectedOrder.id}
                        onClick={() => handleSyncStatus(selectedOrder)}
                        style={{ borderColor: "#6366f1", color: "#4338ca", fontSize: 11.5 }}
                      >
                        {syncingId === selectedOrder.id ? "Đang đồng bộ..." : "Đồng bộ ngay"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={carrierCancelling}
                        onClick={() => handleCancelCarrier(selectedOrder, modalTracking.carrier || (selectedOrder.goshipOrderCode ? "GOSHIP" : "GHN"))}
                        style={{ borderColor: "#ef4444", color: "#b91c1c", fontSize: 11.5 }}
                      >
                        {carrierCancelling ? "Đang hủy..." : "Hủy vận đơn"}
                      </button>
                    </div>
                  </div>
                  {modalTracking.loading && <div style={{ color: "#64748b" }}>Đang tải hành trình từ hãng vận chuyển...</div>}
                  {!modalTracking.loading && modalTracking.error && (
                    <div style={{ color: "#b91c1c" }}>{modalTracking.error}</div>
                  )}
                  {!modalTracking.loading && modalTracking.data && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", color: "#334155" }}>
                        <span>
                          Trạng thái hãng:{" "}
                          <strong style={{ color: "#4338ca" }}>
                            {modalTracking.data.status_text || modalTracking.data.status || "—"}
                          </strong>
                        </span>
                        {(modalTracking.data.carrier_name || modalTracking.carrier) && (
                          <span>Hãng: <strong>{modalTracking.data.carrier_name || modalTracking.carrier}</strong></span>
                        )}
                        {(modalTracking.data.total_fee ?? modalTracking.data.fee) != null && (
                          <span>Phí ship: <strong>{formatCurrency(modalTracking.data.total_fee ?? modalTracking.data.fee)}</strong></span>
                        )}
                      </div>
                      {Array.isArray(modalTracking.data.history) && modalTracking.data.history.length > 0 && (
                        <div style={{ marginTop: 6, borderLeft: "2px solid #cbd5e1", paddingLeft: 10, display: "flex", flexDirection: "column", gap: 5 }}>
                          {modalTracking.data.history.map((h, idx) => (
                            <div key={idx} style={{ fontSize: 12 }}>
                              <strong>{h.status_text || h.status}</strong>
                              {h.updated_at ? <span style={{ color: "#64748b", marginLeft: 8 }}>{h.updated_at}</span> : null}
                              {h.status_desc ? <div style={{ color: "#64748b", fontSize: 11.5 }}>{h.status_desc}</div> : null}
                            </div>
                          ))}
                        </div>
                      )}
                      {Array.isArray(modalTracking.data.log) && modalTracking.data.log.length > 0 && (
                        <div style={{ marginTop: 6, borderLeft: "2px solid #cbd5e1", paddingLeft: 10, display: "flex", flexDirection: "column", gap: 5 }}>
                          {modalTracking.data.log.map((h, idx) => (
                            <div key={idx} style={{ fontSize: 12 }}>
                              <strong>{h.status}</strong>
                              {h.updated_date ? <span style={{ color: "#64748b", marginLeft: 8 }}>{new Date(h.updated_date).toLocaleString("vi-VN")}</span> : null}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: 9,
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  fontSize: 12.5,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <strong style={{ color: "#0f172a" }}>Hóa đơn điện tử (MISA meInvoice Sandbox)</strong>
                    {modalInvoice.data && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: modalInvoice.data.status === "ISSUED" ? "#dcfce7" : modalInvoice.data.status === "CANCELLED" ? "#fee2e2" : "#fef3c7",
                          color: modalInvoice.data.status === "ISSUED" ? "#166534" : modalInvoice.data.status === "CANCELLED" ? "#991b1b" : "#92400e",
                        }}
                      >
                        {modalInvoice.data.status === "ISSUED"
                          ? `Đã phát hành · ${modalInvoice.data.mode}`
                          : modalInvoice.data.status === "CANCELLED"
                            ? "Đã hủy"
                            : modalInvoice.data.status}
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    {modalInvoice.data?.status === "ISSUED" && (
                      <>
                        <a
                          href={orderService.getInvoiceHtmlUrl(selectedOrder.id)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline btn-sm"
                          style={{ borderColor: "#0f172a", color: "#0f172a", fontSize: 11.5, textDecoration: "none" }}
                        >
                          Xem / In hóa đơn
                        </a>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={modalInvoice.busy}
                          onClick={() => handleCancelInvoice(selectedOrder)}
                          style={{ borderColor: "#ef4444", color: "#b91c1c", fontSize: 11.5 }}
                        >
                          Hủy HĐ
                        </button>
                      </>
                    )}
                    {(!modalInvoice.data || modalInvoice.data.status !== "ISSUED") && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={modalInvoice.busy}
                        onClick={() => handleIssueInvoice(selectedOrder)}
                        style={{ fontSize: 11.5 }}
                      >
                        {modalInvoice.busy ? "Đang xuất HĐ..." : "Xuất HĐ điện tử"}
                      </button>
                    )}
                  </div>
                </div>
                {modalInvoice.error && <div style={{ color: "#b91c1c", marginBottom: 6 }}>{modalInvoice.error}</div>}
                {modalInvoice.loading && <div style={{ color: "#64748b" }}>Đang tải thông tin hóa đơn...</div>}
                {!modalInvoice.loading && modalInvoice.data && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                      gap: 10,
                      padding: "10px 12px",
                      borderRadius: 8,
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      color: "#334155",
                      fontSize: 12.5,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 2 }}>Ký hiệu</div>
                      <strong>{modalInvoice.data.invSeries || "—"}</strong>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 2 }}>Số hóa đơn</div>
                      <strong className="mono-cell">{modalInvoice.data.invNo || "—"}</strong>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 2 }}>Mã tra cứu</div>
                      <strong className="mono-cell" style={{ wordBreak: "break-all" }}>{modalInvoice.data.transactionId || "—"}</strong>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 2 }}>Thuế VAT ({modalInvoice.data.vatRate}%)</div>
                      <strong>{formatCurrency(modalInvoice.data.vatAmount)}</strong>
                    </div>
                  </div>
                )}
                {!modalInvoice.loading && (!modalInvoice.data || modalInvoice.data.status !== "ISSUED") && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                      gap: 10,
                      marginTop: 8,
                    }}
                  >
                    <label style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                      <span style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>Tên công ty (tùy chọn)</span>
                      <input
                        type="text"
                        placeholder="VD: Công ty TNHH ABC"
                        value={invoiceForm.buyerCompanyName}
                        onChange={(e) => setInvoiceForm((p) => ({ ...p, buyerCompanyName: e.target.value }))}
                        style={{
                          width: "100%",
                          boxSizing: "border-box",
                          padding: "8px 10px",
                          borderRadius: 7,
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: 12.5,
                          color: "#0f172a",
                        }}
                      />
                    </label>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                      <span style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>Mã số thuế (tùy chọn)</span>
                      <input
                        type="text"
                        placeholder="VD: 0101243150"
                        value={invoiceForm.buyerTaxCode}
                        onChange={(e) => setInvoiceForm((p) => ({ ...p, buyerTaxCode: e.target.value }))}
                        style={{
                          width: "100%",
                          boxSizing: "border-box",
                          padding: "8px 10px",
                          borderRadius: 7,
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: 12.5,
                          color: "#0f172a",
                        }}
                      />
                    </label>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                      <span style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>Email nhận hóa đơn (tùy chọn)</span>
                      <input
                        type="email"
                        placeholder="VD: ketoan@congty.vn"
                        value={invoiceForm.buyerEmail}
                        onChange={(e) => setInvoiceForm((p) => ({ ...p, buyerEmail: e.target.value }))}
                        style={{
                          width: "100%",
                          boxSizing: "border-box",
                          padding: "8px 10px",
                          borderRadius: 7,
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: 12.5,
                          color: "#0f172a",
                        }}
                      />
                    </label>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                      <span style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>Thuế suất VAT</span>
                      <select
                        value={invoiceForm.vatRate}
                        onChange={(e) => setInvoiceForm((p) => ({ ...p, vatRate: Number(e.target.value) }))}
                        style={{
                          width: "100%",
                          boxSizing: "border-box",
                          padding: "8px 10px",
                          borderRadius: 7,
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: 12.5,
                          color: "#0f172a",
                        }}
                      >
                        <option value={8}>VAT 8% (phổ thông)</option>
                        <option value={10}>VAT 10%</option>
                        <option value={5}>VAT 5%</option>
                        <option value={0}>VAT 0% (không chịu thuế)</option>
                      </select>
                    </label>
                  </div>
                )}
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mã SP</th>
                      <th>Tên sản phẩm</th>
                      <th>Màu sắc</th>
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
                        <td>{item.color || "—"}</td>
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
