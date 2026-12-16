import { useEffect, useMemo, useState } from "react";
import { promotionService } from "../../services/promotionService";
import { formatCurrency } from "../../components/ProductCard";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import PaginationBar from "../../components/PaginationBar";

const EMPTY_FORM = {
  code: "",
  discountType: "PERCENT",
  discountValue: "",
  minOrderAmount: "0",
  usageLimit: "100",
  active: true,
};

export default function PromotionAdminPage() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [keyword, setKeyword] = useState("");
  const [filterType, setFilterType] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 5;

  const filteredVouchers = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return vouchers.filter((v) => {
      const matchKey = !q || (v.code || "").toLowerCase().includes(q);
      const matchType = !filterType || v.discountType === filterType;
      return matchKey && matchType;
    });
  }, [vouchers, keyword, filterType]);

  const totalPages = Math.ceil(filteredVouchers.length / pageSize);
  const pagedVouchers = useMemo(
    () => filteredVouchers.slice(page * pageSize, (page + 1) * pageSize),
    [filteredVouchers, page]
  );

  useEffect(() => {
    setPage(0);
  }, [keyword, filterType]);

  async function loadAll() {
    try {
      setLoading(true);
      setError("");
      const data = await promotionService.getAll();
      setVouchers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải danh sách Voucher (Port 8087)."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleEdit = (v) => {
    setEditingId(v.id);
    setForm({
      code: v.code || "",
      discountType: v.discountType || "PERCENT",
      discountValue: v.discountValue ?? "",
      minOrderAmount: v.minOrderAmount ?? "0",
      usageLimit: v.usageLimit ?? "100",
      active: v.active ?? true,
    });
    setError("");
    setSuccess("");
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      code: form.code,
      discountType: form.discountType,
      discountValue: form.discountValue === "" ? null : Number(form.discountValue),
      minOrderAmount: form.minOrderAmount === "" ? null : Number(form.minOrderAmount),
      usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
      active: form.active,
    };

    try {
      setSaving(true);
      setError("");
      setSuccess("");
      if (editingId) {
        await promotionService.update(editingId, payload);
        setSuccess("Cập nhật Voucher thành công.");
      } else {
        await promotionService.create(payload);
        setSuccess("Thêm Voucher mới thành công.");
      }
      resetForm();
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể lưu Voucher."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Xóa Voucher #${id}?`)) return;
    try {
      setError("");
      setSuccess("");
      await promotionService.remove(id);
      setSuccess(`Đã xóa Voucher #${id}.`);
      if (editingId === id) resetForm();
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa Voucher."));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <h1>Quản lý khuyến mãi &amp; Voucher</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="admin-grid-2">
        <section className="admin-card">
          <h2>{editingId ? `Cập nhật Voucher #${editingId}` : "Thêm Voucher"}</h2>
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label>Mã Voucher</label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="Ví dụ: GIAM10"
              />
            </div>
            <div className="form-group">
              <label>Loại giảm</label>
              <select
                value={form.discountType}
                onChange={(e) => setForm((p) => ({ ...p, discountType: e.target.value }))}
              >
                <option value="PERCENT">PERCENT (%)</option>
                <option value="FIXED">FIXED (VNĐ)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Giá trị giảm</label>
              <input
                type="number"
                value={form.discountValue}
                onChange={(e) => setForm((p) => ({ ...p, discountValue: e.target.value }))}
                placeholder="10 hoặc 50000"
              />
            </div>
            <div className="form-group">
              <label>Đơn tối thiểu (VNĐ)</label>
              <input
                type="number"
                value={form.minOrderAmount}
                onChange={(e) => setForm((p) => ({ ...p, minOrderAmount: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label>Giới hạn lượt dùng</label>
              <input
                type="number"
                value={form.usageLimit}
                onChange={(e) => setForm((p) => ({ ...p, usageLimit: e.target.value }))}
              />
            </div>
            <div className="form-actions">
              <button type="submit" disabled={saving} className="btn btn-primary">
                {saving ? "Đang lưu..." : editingId ? "Cập nhật" : "Thêm mới"}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="btn btn-outline">
                  Hủy
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="admin-card">
          <h2>Danh sách Voucher ({filteredVouchers.length})</h2>
          <div className="admin-toolbar">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo mã Voucher..."
            />
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
              <option value="">Tất cả loại giảm</option>
              <option value="PERCENT">Phần trăm (%)</option>
              <option value="FIXED">Số tiền cố định</option>
            </select>
          </div>
          {loading ? (
            <p>Đang tải...</p>
          ) : filteredVouchers.length === 0 ? (
            <p>Không có Voucher phù hợp.</p>
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mã</th>
                      <th>Giảm</th>
                      <th>Đơn tối thiểu</th>
                      <th>Lượt dùng</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedVouchers.map((v) => (
                      <tr key={v.id}>
                        <td><strong>{v.code}</strong></td>
                        <td>
                          {v.discountType === "PERCENT"
                            ? `${v.discountValue}%`
                            : formatCurrency(v.discountValue)}
                        </td>
                        <td>{formatCurrency(v.minOrderAmount)}</td>
                        <td>{v.usedCount} / {v.usageLimit}</td>
                        <td>
                          <div className="table-actions">
                            <button type="button" onClick={() => handleEdit(v)} className="btn btn-outline btn-sm">
                              Sửa
                            </button>
                            <button type="button" onClick={() => handleDelete(v.id)} className="btn btn-danger btn-sm">
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={page}
                totalPages={totalPages}
                totalElements={filteredVouchers.length}
                unitLabel="voucher"
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
