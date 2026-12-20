import { useEffect, useMemo, useState } from "react";
import { inventoryService } from "../../services/inventoryService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import PaginationBar from "../../components/PaginationBar";

export default function InventoryAdminPage() {
  const [inventories, setInventories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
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

  const filteredInventories = useMemo(() => {
    const q = keyword.trim();
    return inventories.filter((inv) => {
      const matchKey = !q || String(inv.productId).includes(q);
      const lowStock = inv.availableQuantity <= inv.minThreshold;
      const matchStock =
        stockFilter === "ALL" ||
        (stockFilter === "LOW" && lowStock) ||
        (stockFilter === "OK" && !lowStock);
      return matchKey && matchStock;
    });
  }, [inventories, keyword, stockFilter]);

  const totalPages = Math.ceil(filteredInventories.length / pageSize);
  const pagedInventories = useMemo(
    () => filteredInventories.slice(page * pageSize, (page + 1) * pageSize),
    [filteredInventories, page]
  );

  useEffect(() => {
    setPage(0);
  }, [keyword, stockFilter]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  async function loadAll() {
    try {
      setLoading(true);
      setError("");
      const [invData, txData] = await Promise.all([
        inventoryService.getAll(),
        inventoryService.getTransactions(),
      ]);
      setInventories(Array.isArray(invData) ? invData : []);
      setTransactions(Array.isArray(txData) ? txData : []);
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
      setTxForm({ productId: "", type: "IMPORT", quantity: 1, note: "" });
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tạo giao dịch kho."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="admin-header" style={{ marginBottom: 0 }}>
        <div>
          <h1>Quản lý kho hàng</h1>
          <p className="ad-dash-sub">Dữ liệu tồn kho &amp; giao dịch từ Inventory Service (:8084)</p>
        </div>
        <div className="ad-head-actions">
          <span className="ad-mono-tag tabular">{inventories.length} mặt hàng</span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setTxForm({ productId: "", type: "IMPORT", quantity: 1, note: "" });
              setError("");
              setModalOpen(true);
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>Tạo giao dịch kho</span>
          </button>
        </div>
      </div>

      {error && !modalOpen && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <section className="admin-card">
        <div className="admin-toolbar">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo mã sản phẩm (Product ID)..."
            style={{ flex: 1, minWidth: 200 }}
          />
          <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
            <option value="ALL">Tất cả tồn kho</option>
            <option value="LOW">Sắp hết hàng</option>
            <option value="OK">Đủ hàng</option>
          </select>
        </div>

        {loading ? (
          <div className="ad-empty">Đang tải dữ liệu tồn kho...</div>
        ) : filteredInventories.length === 0 ? (
          <div className="ad-empty">Không có dữ liệu tồn kho phù hợp.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã SP</th>
                    <th className="num-col">Tổng tồn</th>
                    <th className="num-col">Đang giữ</th>
                    <th className="num-col">Khả dụng</th>
                    <th>Trạng thái</th>
                    <th className="num-col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedInventories.map((inv) => {
                    const lowStock = inv.availableQuantity <= inv.minThreshold;
                    return (
                      <tr key={inv.id}>
                        <td className="mono-cell" style={{ fontWeight: 500 }}>#{inv.productId}</td>
                        <td className="num-col mono-cell">{inv.stockQuantity}</td>
                        <td className="num-col mono-cell">{inv.reservedQuantity}</td>
                        <td className="num-col mono-cell" style={{ fontWeight: 600, color: "var(--ad-ink)" }}>
                          {inv.availableQuantity}
                        </td>
                        <td>
                          <span className={`ad-qty-pill ${lowStock ? "low" : ""}`}>
                            {lowStock ? "Sắp hết" : "Đủ hàng"}
                          </span>
                        </td>
                        <td className="num-col">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setTxForm({
                                productId: String(inv.productId),
                                type: "IMPORT",
                                quantity: 5,
                                note: "",
                              });
                              setModalOpen(true);
                            }}
                          >
                            Nhập / Xuất
                          </button>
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
              unitLabel="mặt hàng"
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      {transactions.length > 0 && (
        <section className="admin-card">
          <div className="ad-card-head">
            <div>
              <h2>Lịch sử giao dịch gần đây</h2>
              <p className="ad-card-sub">8 thao tác nhập / xuất / giữ kho mới nhất</p>
            </div>
            <span className="ad-mono-tag tabular">{transactions.length} giao dịch</span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã SP</th>
                  <th>Loại</th>
                  <th className="num-col">Số lượng</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {transactions.slice(-8).reverse().map((tx) => (
                  <tr key={tx.id}>
                    <td className="mono-cell">#{tx.productId}</td>
                    <td><span className="ad-tag-pill">{tx.type}</span></td>
                    <td className="num-col mono-cell">{tx.quantity}</td>
                    <td style={{ color: "var(--ad-ink-2)" }}>{tx.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {modalOpen && (
        <div
          className="ad-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Tạo giao dịch kho"
          onClick={() => setModalOpen(false)}
        >
          <div className="ad-modal" style={{ width: "min(480px, 100%)" }} onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>Nhập / Xuất / Giữ kho</h2>
              <button
                type="button"
                className="ad-modal-close"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form id="invModalForm" onSubmit={handleTransaction} className="ad-modal-body form-stack">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Mã sản phẩm (ID)</label>
                  <input
                    type="number"
                    value={txForm.productId}
                    onChange={(e) => setTxForm((p) => ({ ...p, productId: e.target.value }))}
                    placeholder="VD: 13"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Số lượng</label>
                  <input
                    type="number"
                    min="1"
                    value={txForm.quantity}
                    onChange={(e) => setTxForm((p) => ({ ...p, quantity: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Loại giao dịch</label>
                <select
                  value={txForm.type}
                  onChange={(e) => setTxForm((p) => ({ ...p, type: e.target.value }))}
                >
                  <option value="IMPORT">IMPORT (Nhập kho)</option>
                  <option value="EXPORT">EXPORT (Xuất kho)</option>
                  <option value="RESERVE">RESERVE (Giữ hàng)</option>
                  <option value="RELEASE">RELEASE (Hoàn giữ hàng)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Ghi chú</label>
                <input
                  type="text"
                  value={txForm.note}
                  onChange={(e) => setTxForm((p) => ({ ...p, note: e.target.value }))}
                  placeholder="Nhập lô hàng mới..."
                />
              </div>
            </form>
            <div className="ad-modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                Hủy
              </button>
              <button type="submit" form="invModalForm" disabled={saving} className="btn btn-primary">
                {saving ? "Đang xử lý..." : "Xác nhận giao dịch"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
