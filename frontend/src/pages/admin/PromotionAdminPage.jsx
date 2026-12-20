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
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [keyword, setKeyword] = useState("");
  const [filterType, setFilterType] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 10;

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

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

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

  const openCreateModal = () => {
    resetForm();
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    resetForm();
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
    setModalOpen(true);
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
      closeModal();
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
      if (editingId === id) closeModal();
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa Voucher."));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Quản lý khuyến mãi &amp; Voucher</h1>
          <p className="ad-dash-sub">Mã giảm giá từ Promotion Service (:8087) · Hiển thị toàn chiều rộng</p>
        </div>
        <div className="ad-head-actions">
          <span className="ad-mono-tag tabular">{filteredVouchers.length} voucher</span>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>Thêm voucher</span>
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
            placeholder="Tìm theo mã Voucher..."
            style={{ flex: 1, minWidth: 200 }}
          />
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="">Tất cả loại giảm</option>
            <option value="PERCENT">Phần trăm (%)</option>
            <option value="FIXED">Số tiền cố định</option>
          </select>
        </div>

        {loading ? (
          <div className="ad-empty">Đang tải danh sách Voucher...</div>
        ) : filteredVouchers.length === 0 ? (
          <div className="ad-empty">
            Không có Voucher phù hợp.{" "}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginLeft: 8 }}
              onClick={openCreateModal}
            >
              + Thêm voucher
            </button>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã Voucher</th>
                    <th>Loại</th>
                    <th className="num-col">Mức giảm</th>
                    <th className="num-col">Đơn tối thiểu</th>
                    <th className="num-col">Lượt dùng</th>
                    <th>Trạng thái</th>
                    <th className="num-col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedVouchers.map((v) => (
                    <tr key={v.id}>
                      <td className="mono-cell" style={{ fontWeight: 600, color: "var(--ad-ink)" }}>
                        {v.code}
                      </td>
                      <td><span className="ad-tag-pill">{v.discountType}</span></td>
                      <td className="num-col mono-cell" style={{ fontWeight: 500, color: "var(--ad-ink)" }}>
                        {v.discountType === "PERCENT"
                          ? `${v.discountValue}%`
                          : formatCurrency(v.discountValue)}
                      </td>
                      <td className="num-col mono-cell">{formatCurrency(v.minOrderAmount)}</td>
                      <td className="num-col mono-cell">
                        {v.usedCount ?? 0} / {v.usageLimit}
                      </td>
                      <td>
                        <span className={`ad-qty-pill ${v.active ? "" : "out"}`}>
                          {v.active ? "Đang bật" : "Đã tắt"}
                        </span>
                      </td>
                      <td className="num-col" style={{ whiteSpace: "nowrap" }}>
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

      {modalOpen && (
        <div
          className="ad-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? `Cập nhật Voucher #${editingId}` : "Thêm Voucher mới"}
          onClick={closeModal}
        >
          <div className="ad-modal" style={{ width: "min(520px, 100%)" }} onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>{editingId ? `Cập nhật Voucher #${editingId}` : "Thêm Voucher mới"}</h2>
              <button type="button" className="ad-modal-close" onClick={closeModal} aria-label="Đóng">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form id="promoModalForm" onSubmit={handleSubmit} className="ad-modal-body form-stack">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="form-group">
                <label>Mã Voucher</label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                  placeholder="VD: VELOX20"
                  required
                />
              </div>
              <div className="ad-form-row-2">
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
                    placeholder="20 hoặc 200000"
                    required
                  />
                </div>
              </div>
              <div className="ad-form-row-2">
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
              </div>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={Boolean(form.active)}
                  onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
                />
                Kích hoạt mã giảm giá ngay
              </label>
            </form>
            <div className="ad-modal-foot">
              <button type="button" onClick={closeModal} className="btn btn-outline">
                Hủy
              </button>
              <button type="submit" form="promoModalForm" disabled={saving} className="btn btn-primary">
                {saving ? "Đang lưu..." : editingId ? "Lưu cập nhật" : "Thêm voucher"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
