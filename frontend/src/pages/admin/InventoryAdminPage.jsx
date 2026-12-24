import { useEffect, useMemo, useState } from "react";
import { inventoryService } from "../../services/inventoryService";
import { productService } from "../../services/productService";
import { productApi } from "../../services/api";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import { formatCurrency } from "../../components/ProductCard";
import PaginationBar from "../../components/PaginationBar";
import ImportReceiptModal from "../../components/ImportReceiptModal";
import SuppliersTab from "../../components/SuppliersTab";

export default function InventoryAdminPage() {
  const [activeTab, setActiveTab] = useState("stock"); // stock | receipts | suppliers
  const [inventories, setInventories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [products, setProducts] = useState([]);
  const [variantsByProduct, setVariantsByProduct] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState(null);

  const [txForm, setTxForm] = useState({
    productId: "",
    type: "IMPORT",
    quantity: 1,
    note: "",
  });
  const [keyword, setKeyword] = useState("");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const productsMap = useMemo(() => {
    const m = {};
    products.forEach((p) => {
      m[Number(p.id)] = p;
    });
    return m;
  }, [products]);

  const filteredInventories = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return inventories.filter((inv) => {
      const prod = productsMap[Number(inv.productId)];
      const matchKey =
        !q ||
        String(inv.productId).includes(q) ||
        (prod?.name || "").toLowerCase().includes(q) ||
        (prod?.skuCode || "").toLowerCase().includes(q);
      const lowStock = inv.availableQuantity <= inv.minThreshold;
      const matchStock =
        stockFilter === "ALL" ||
        (stockFilter === "LOW" && lowStock) ||
        (stockFilter === "OK" && !lowStock);
      return matchKey && matchStock;
    });
  }, [inventories, keyword, stockFilter, productsMap]);

  const totalPages = Math.ceil(filteredInventories.length / pageSize);
  const pagedInventories = useMemo(
    () => filteredInventories.slice(page * pageSize, (page + 1) * pageSize),
    [filteredInventories, page]
  );

  useEffect(() => {
    setPage(0);
  }, [keyword, stockFilter]);

  async function loadAll() {
    try {
      setLoading(true);
      setError("");
      const [invData, txData, supData, recData, prodData, varRes] = await Promise.all([
        inventoryService.getAll(),
        inventoryService.getTransactions(),
        inventoryService.getSuppliers().catch(() => []),
        inventoryService.getImportReceipts().catch(() => []),
        productService.getAll().catch(() => []),
        productApi.get("/product-variants").catch(() => ({ data: [] })),
      ]);

      setInventories(Array.isArray(invData) ? invData : []);
      setTransactions(Array.isArray(txData) ? txData : []);
      setSuppliers(Array.isArray(supData) ? supData : []);
      setReceipts(Array.isArray(recData) ? recData : []);
      setProducts(Array.isArray(prodData) ? prodData : []);

      const vMap = {};
      const vList = Array.isArray(varRes?.data) ? varRes.data : [];
      vList.forEach((v) => {
        const pid = Number(v.productId);
        if (!pid) return;
        if (!vMap[pid]) vMap[pid] = [];
        vMap[pid].push(v);
      });
      Object.values(vMap).forEach((arr) =>
        arr.sort((a, b) => Number(a.size) - Number(b.size) || String(a.size).localeCompare(String(b.size)))
      );
      setVariantsByProduct(vMap);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải dữ liệu kho (Port 8084)."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleTransaction(e) {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      await inventoryService.createTransaction({
        productId: Number(txForm.productId),
        type: txForm.type,
        quantity: Number(txForm.quantity),
        note: txForm.note,
      });
      setSuccess(`Thực hiện ${txForm.type} cho sản phẩm #${txForm.productId} thành công.`);
      setModalOpen(false);
      setTxForm({ productId: "", type: "IMPORT", quantity: 1, note: "" });
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể thực hiện giao dịch kho."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteReceipt(rec) {
    if (!window.confirm(`Bạn có chắc muốn xóa lịch sử phiếu nhập ${rec.code}?`)) return;
    try {
      await inventoryService.removeImportReceipt(rec.id);
      setSuccess(`Đã xóa phiếu nhập ${rec.code}.`);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa phiếu nhập."));
    }
  }

  const notify = (msg, type = "success") => {
    if (type === "error") {
      setError(msg);
      setSuccess("");
    } else {
      setSuccess(msg);
      setError("");
    }
  };

  const kpi = useMemo(() => {
    const totalSku = inventories.length;
    const totalAvailable = inventories.reduce((s, i) => s + Number(i.availableQuantity || 0), 0);
    const lowCount = inventories.filter((i) => Number(i.availableQuantity || 0) <= Number(i.minThreshold || 0)).length;
    const totalImportedValue = receipts.reduce((s, r) => s + Number(r.totalAmount || 0), 0);
    return { totalSku, totalAvailable, lowCount, totalImportedValue };
  }, [inventories, receipts]);

  function exportStockCsv() {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["Ma SP", "Ten san pham", "SKU", "Ton thuc", "Dang giu", "Kha dung", "Nguong canh bao"];
    const lines = [
      header.map(esc).join(","),
      ...inventories.map((inv) => {
        const prod = productsMap[Number(inv.productId)];
        return [
          inv.productId,
          prod?.name || `San pham #${inv.productId}`,
          prod?.skuCode || "",
          inv.stockQuantity,
          inv.reservedQuantity,
          inv.availableQuantity,
          inv.minThreshold,
        ]
          .map(esc)
          .join(",");
      }),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `velox-ton-kho-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify(`Đã xuất ${inventories.length} dòng tồn kho ra file CSV (Excel).`);
  }

  async function handleUpdateThreshold(inv) {
    const raw = window.prompt(
      `Nhập ngưỡng cảnh báo sắp hết mới cho sản phẩm #${inv.productId}:`,
      String(inv.minThreshold ?? 5)
    );
    if (raw === null) return;
    const nextMin = Math.max(0, Number(raw));
    if (Number.isNaN(nextMin)) {
      notify("Ngưỡng cảnh báo phải là số >= 0.", "error");
      return;
    }
    try {
      await inventoryService.update(inv.id, {
        productId: inv.productId,
        variantId: inv.variantId ?? null,
        stockQuantity: inv.stockQuantity,
        reservedQuantity: inv.reservedQuantity,
        minThreshold: nextMin,
      });
      notify(`Đã cập nhật ngưỡng cảnh báo SP #${inv.productId} thành ${nextMin}.`);
      await loadAll();
    } catch (err) {
      notify(extractErrorMessage(err, "Không thể cập nhật ngưỡng cảnh báo."), "error");
    }
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Quản lý kho hàng &amp; Nhập hàng</h1>
          <p className="ad-dash-sub">
            Tồn kho theo thời gian thực, phiếu nhập nhiều sản phẩm/size và nhà cung cấp (Inventory Service :8084)
          </p>
        </div>
        <div className="ad-head-actions">
          <button type="button" className="btn btn-outline" onClick={exportStockCsv}>
            Xuất CSV (Excel)
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setError("");
              setSuccess("");
              setModalOpen(true);
            }}
          >
            Nhập / Xuất nhanh
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setError("");
              setSuccess("");
              setReceiptModalOpen(true);
            }}
          >
            + Tạo phiếu nhập kho
          </button>
        </div>
      </div>

      {/* KPI tổng quan kho hàng */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        {[
          { label: "Tổng SKU trong kho", value: kpi.totalSku },
          { label: "Tổng tồn khả dụng", value: `${kpi.totalAvailable} sp` },
          { label: "Sản phẩm sắp hết", value: kpi.lowCount, warn: kpi.lowCount > 0 },
          { label: "Tổng giá trị đã nhập", value: formatCurrency(kpi.totalImportedValue) },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: "#ffffff",
              border: card.warn ? "1px solid #fecaca" : "1px solid var(--ad-line)",
              borderRadius: 12,
              padding: "12px 14px",
            }}
          >
            <div style={{ fontSize: 11.5, color: "var(--ad-muted)" }}>{card.label}</div>
            <div
              className="mono-cell"
              style={{
                fontSize: 20,
                fontWeight: 700,
                marginTop: 4,
                color: card.warn ? "#b91c1c" : "var(--ad-ink)",
              }}
            >
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs điều hướng */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {[
          { key: "stock", label: `Tồn kho sản phẩm (${inventories.length})` },
          { key: "receipts", label: `Phiếu nhập kho (${receipts.length})` },
          { key: "suppliers", label: `Nhà cung cấp (${suppliers.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`btn btn-sm ${activeTab === t.key ? "btn-primary" : "btn-outline"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* TAB 1: TỒN KHO */}
      {activeTab === "stock" && (
        <>
          <section className="admin-card">
            <div className="admin-toolbar">
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm theo mã SP, tên sản phẩm hoặc SKU..."
                style={{ flex: 1, minWidth: 220 }}
              />
              <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
                <option value="ALL">Tất cả mức tồn</option>
                <option value="LOW">Sắp hết hàng</option>
                <option value="OK">Đủ hàng</option>
              </select>
            </div>

            {loading ? (
              <div className="ad-empty">Đang tải dữ liệu tồn kho...</div>
            ) : filteredInventories.length === 0 ? (
              <div className="ad-empty">Không tìm thấy bản ghi tồn kho nào.</div>
            ) : (
              <>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Sản phẩm</th>
                        <th className="num-col">Tồn thực</th>
                        <th className="num-col">Đang giữ</th>
                        <th className="num-col">Khả dụng</th>
                        <th className="num-col">Ngưỡng CB</th>
                        <th>Trạng thái</th>
                        <th className="num-col">Cập nhật</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedInventories.map((inv) => {
                        const prod = productsMap[Number(inv.productId)];
                        const low = inv.availableQuantity <= inv.minThreshold;
                        return (
                          <tr key={inv.id}>
                            <td>
                              <div style={{ fontWeight: 600, color: "var(--ad-ink)" }}>
                                {prod?.name || `Sản phẩm #${inv.productId}`}
                              </div>
                              <div className="mono-cell" style={{ fontSize: 11.5, color: "var(--ad-muted)" }}>
                                #{inv.productId}
                                {prod?.skuCode ? ` · ${prod.skuCode}` : ""}
                              </div>
                            </td>
                            <td className="num-col mono-cell">{inv.stockQuantity}</td>
                            <td className="num-col mono-cell">{inv.reservedQuantity}</td>
                            <td className="num-col mono-cell" style={{ fontWeight: 700 }}>
                              {inv.availableQuantity}
                            </td>
                            <td className="num-col mono-cell">
                              <button
                                type="button"
                                onClick={() => handleUpdateThreshold(inv)}
                                title="Bấm để sửa ngưỡng cảnh báo"
                                style={{
                                  border: "none",
                                  background: "transparent",
                                  cursor: "pointer",
                                  textDecoration: "underline dotted",
                                  fontFamily: "inherit",
                                  fontSize: "inherit",
                                }}
                              >
                                {inv.minThreshold}
                              </button>
                            </td>
                            <td>
                              <span className={`ad-qty-pill ${low ? "low" : ""}`}>
                                {inv.availableQuantity <= 0 ? "Hết hàng" : low ? "Sắp hết" : "Đủ hàng"}
                              </span>
                            </td>
                            <td className="num-col mono-cell" style={{ fontSize: 12 }}>
                              {inv.updatedAt ? new Date(inv.updatedAt).toLocaleString("vi-VN") : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={page}
                  totalPages={totalPages}
                  totalElements={filteredInventories.length}
                  unitLabel="bản ghi"
                  onPageChange={setPage}
                />
              </>
            )}
          </section>

          <section className="admin-card" style={{ marginTop: 16 }}>
            <div className="admin-toolbar" style={{ justifyContent: "space-between" }}>
              <strong style={{ fontSize: 14 }}>Lịch sử giao dịch kho gần đây ({transactions.length})</strong>
            </div>
            {transactions.length === 0 ? (
              <div className="ad-empty">Chưa có giao dịch kho nào.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 64 }}>ID</th>
                      <th>Sản phẩm</th>
                      <th>Loại</th>
                      <th className="num-col">Số lượng</th>
                      <th>Ghi chú</th>
                      <th className="num-col">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...transactions]
                      .sort((a, b) => Number(b.id) - Number(a.id))
                      .slice(0, 15)
                      .map((tx) => {
                        const prod = productsMap[Number(tx.productId)];
                        return (
                          <tr key={tx.id}>
                            <td className="mono-cell">#{tx.id}</td>
                            <td>{prod?.name || `Sản phẩm #${tx.productId}`}</td>
                            <td>
                              <span className="ad-tag-pill">{tx.type}</span>
                            </td>
                            <td className="num-col mono-cell">{tx.quantity}</td>
                            <td style={{ fontSize: 12.5, color: "var(--ad-muted)" }}>{tx.note || "—"}</td>
                            <td className="num-col mono-cell" style={{ fontSize: 12 }}>
                              {tx.createdAt ? new Date(tx.createdAt).toLocaleString("vi-VN") : "—"}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* TAB 2: PHIẾU NHẬP KHO */}
      {activeTab === "receipts" && (
        <section className="admin-card">
          <div className="admin-toolbar" style={{ justifyContent: "space-between" }}>
            <strong style={{ fontSize: 14 }}>
              Danh sách phiếu nhập kho ({receipts.length})
            </strong>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setReceiptModalOpen(true)}>
              + Tạo phiếu nhập kho
            </button>
          </div>
          {receipts.length === 0 ? (
            <div className="ad-empty">
              Chưa có phiếu nhập kho nào. Bấm <strong>+ Tạo phiếu nhập kho</strong> để nhập nhiều sản phẩm &amp; size cùng lúc.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã phiếu</th>
                    <th>Nhà cung cấp</th>
                    <th className="num-col">Số dòng</th>
                    <th className="num-col">Tổng SL</th>
                    <th className="num-col">Tổng tiền nhập</th>
                    <th>Ngày nhập</th>
                    <th className="num-col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((rec) => (
                    <tr key={rec.id}>
                      <td className="mono-cell" style={{ fontWeight: 700 }}>{rec.code}</td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{rec.supplierName || "Nhà cung cấp lẻ"}</div>
                        {rec.note && (
                          <div style={{ fontSize: 12, color: "var(--ad-muted)" }}>{rec.note}</div>
                        )}
                      </td>
                      <td className="num-col mono-cell">{Array.isArray(rec.items) ? rec.items.length : 0}</td>
                      <td className="num-col mono-cell">{rec.totalQuantity ?? 0}</td>
                      <td className="num-col mono-cell" style={{ fontWeight: 600 }}>
                        {formatCurrency(rec.totalAmount || 0)}
                      </td>
                      <td className="mono-cell" style={{ fontSize: 12 }}>
                        {rec.createdAt ? new Date(rec.createdAt).toLocaleString("vi-VN") : "—"}
                      </td>
                      <td className="num-col" style={{ whiteSpace: "nowrap" }}>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setViewingReceipt(rec)}
                          >
                            Chi tiết
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteReceipt(rec)}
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
          )}
        </section>
      )}

      {/* TAB 3: NHÀ CUNG CẤP */}
      {activeTab === "suppliers" && (
        <SuppliersTab suppliers={suppliers} onReload={loadAll} onNotify={notify} />
      )}

      {/* Modal tạo phiếu nhập kho nhiều dòng */}
      <ImportReceiptModal
        open={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        suppliers={suppliers}
        products={products}
        variantsByProduct={variantsByProduct}
        onCreated={async (rec) => {
          setSuccess(`Đã tạo phiếu nhập ${rec?.code || ""} thành công & đồng bộ tồn kho + size.`);
          setActiveTab("receipts");
          await loadAll();
        }}
      />

      {/* Modal xem chi tiết phiếu nhập */}
      {viewingReceipt && (
        <div className="ad-modal-overlay" role="dialog" aria-modal="true" onClick={() => setViewingReceipt(null)}>
          <div className="ad-modal" style={{ width: "min(680px, 96vw)" }} onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>Chi tiết phiếu nhập {viewingReceipt.code}</h2>
              <button type="button" className="ad-modal-close" onClick={() => setViewingReceipt(null)} aria-label="Đóng">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="ad-modal-body form-stack">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 13 }}>
                <div>
                  <span style={{ color: "var(--ad-muted)" }}>Nhà cung cấp: </span>
                  <strong>{viewingReceipt.supplierName || "—"}</strong>
                </div>
                <div>
                  <span style={{ color: "var(--ad-muted)" }}>Ngày nhập: </span>
                  <span className="mono-cell">
                    {viewingReceipt.createdAt ? new Date(viewingReceipt.createdAt).toLocaleString("vi-VN") : "—"}
                  </span>
                </div>
                {viewingReceipt.note && (
                  <div style={{ gridColumn: "1 / -1" }}>
                    <span style={{ color: "var(--ad-muted)" }}>Ghi chú: </span>
                    <span>{viewingReceipt.note}</span>
                  </div>
                )}
              </div>

              <div className="table-wrap" style={{ border: "1px solid var(--ad-line)", borderRadius: 10 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Sản phẩm</th>
                      <th>Size</th>
                      <th className="num-col">SL</th>
                      <th className="num-col">Đơn giá</th>
                      <th className="num-col">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(viewingReceipt.items || []).map((it) => (
                      <tr key={it.id}>
                        <td>{it.productName || `SP #${it.productId}`}</td>
                        <td className="mono-cell">{it.size ? `EU ${it.size}` : "—"}</td>
                        <td className="num-col mono-cell">{it.quantity}</td>
                        <td className="num-col mono-cell">{formatCurrency(it.unitCost || 0)}</td>
                        <td className="num-col mono-cell" style={{ fontWeight: 600 }}>
                          {formatCurrency(it.lineTotal || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ textAlign: "right", fontSize: 15, fontWeight: 700 }} className="mono-cell">
                Tổng cộng ({viewingReceipt.totalQuantity} sp): {formatCurrency(viewingReceipt.totalAmount || 0)}
              </div>
            </div>
            <div className="ad-modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => window.print()}>
                In phiếu nhập
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setViewingReceipt(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal nhập / xuất nhanh 1 sản phẩm */}
      {modalOpen && (
        <div className="ad-modal-overlay" role="dialog" aria-modal="true" onClick={() => setModalOpen(false)}>
          <div className="ad-modal" style={{ width: "min(460px, 96vw)" }} onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>Nhập / Xuất nhanh</h2>
              <button type="button" className="ad-modal-close" onClick={() => setModalOpen(false)} aria-label="Đóng">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form id="quickTxForm" onSubmit={handleTransaction} className="ad-modal-body form-stack">
              <div className="form-group">
                <label>Sản phẩm</label>
                <select
                  required
                  value={txForm.productId}
                  onChange={(e) => setTxForm((p) => ({ ...p, productId: e.target.value }))}
                >
                  <option value="">-- Chọn sản phẩm --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} · {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Loại giao dịch</label>
                  <select
                    value={txForm.type}
                    onChange={(e) => setTxForm((p) => ({ ...p, type: e.target.value }))}
                  >
                    <option value="IMPORT">IMPORT (Nhập kho)</option>
                    <option value="EXPORT">EXPORT (Xuất kho)</option>
                    <option value="RESERVE">RESERVE (Giữ chỗ)</option>
                    <option value="RELEASE">RELEASE (Hoàn giữ chỗ)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Số lượng</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={txForm.quantity}
                    onChange={(e) => setTxForm((p) => ({ ...p, quantity: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Ghi chú</label>
                <input
                  type="text"
                  value={txForm.note}
                  onChange={(e) => setTxForm((p) => ({ ...p, note: e.target.value }))}
                  placeholder="Ghi chú giao dịch..."
                />
              </div>
            </form>
            <div className="ad-modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                Hủy
              </button>
              <button type="submit" form="quickTxForm" className="btn btn-primary" disabled={saving}>
                {saving ? "Đang xử lý..." : "Xác nhận"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
