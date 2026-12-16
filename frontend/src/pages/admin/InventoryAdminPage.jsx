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
  const [txForm, setTxForm] = useState({
    productId: "",
    type: "IMPORT",
    quantity: 1,
    note: "",
  });
  const [keyword, setKeyword] = useState("");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const pageSize = 5;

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
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tạo giao dịch kho."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="admin-header">
        <h1>Quản lý kho hàng</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="admin-grid-2">
        <section className="admin-card">
          <h2>Nhập / Xuất / Giữ kho</h2>
          <form onSubmit={handleTransaction} className="form-stack">
            <div className="form-group">
              <label>Mã sản phẩm (Product ID)</label>
              <input
                type="number"
                value={txForm.productId}
                onChange={(e) => setTxForm((p) => ({ ...p, productId: e.target.value }))}
                placeholder="Ví dụ: 1"
              />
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
              <label>Số lượng</label>
              <input
                type="number"
                min="1"
                value={txForm.quantity}
                onChange={(e) => setTxForm((p) => ({ ...p, quantity: e.target.value }))}
              />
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
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? "Đang xử lý..." : "Xác nhận giao dịch"}
            </button>
          </form>
        </section>

        <section className="admin-card">
          <h2>Tồn kho hiện tại ({filteredInventories.length})</h2>
          <div className="admin-toolbar">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo mã sản phẩm (Product ID)..."
            />
            <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
              <option value="ALL">Tất cả tồn kho</option>
              <option value="LOW">Sắp hết hàng</option>
              <option value="OK">Đủ hàng</option>
            </select>
          </div>
          {loading ? (
            <p>Đang tải...</p>
          ) : filteredInventories.length === 0 ? (
            <p>Không có dữ liệu tồn kho phù hợp.</p>
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mã SP</th>
                      <th>Tổng tồn</th>
                      <th>Đang giữ</th>
                      <th>Khả dụng</th>
                      <th>Cảnh báo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedInventories.map((inv) => {
                      const lowStock = inv.availableQuantity <= inv.minThreshold;
                      return (
                        <tr key={inv.id}>
                          <td><strong>#{inv.productId}</strong></td>
                          <td>{inv.stockQuantity}</td>
                          <td>{inv.reservedQuantity}</td>
                          <td><strong>{inv.availableQuantity}</strong></td>
                          <td>
                            <span className={`status-badge ${lowStock ? "status-CANCELLED" : "status-DELIVERED"}`}>
                              {lowStock ? "Sắp hết" : "Đủ hàng"}
                            </span>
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

          {transactions.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <h3>Lịch sử giao dịch gần đây ({transactions.length})</h3>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mã SP</th>
                      <th>Loại</th>
                      <th>SL</th>
                      <th>Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.slice(-8).reverse().map((tx) => (
                      <tr key={tx.id}>
                        <td>#{tx.productId}</td>
                        <td><span className="status-badge">{tx.type}</span></td>
                        <td>{tx.quantity}</td>
                        <td>{tx.note || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
