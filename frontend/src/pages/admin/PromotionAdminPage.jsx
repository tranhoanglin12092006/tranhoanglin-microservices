import { useEffect, useMemo, useState } from "react";
import { promotionService } from "../../services/promotionService";
import { productService } from "../../services/productService";
import { formatCurrency } from "../../components/ProductCard";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import PaginationBar from "../../components/PaginationBar";

function toDatetimeLocal(val) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val).slice(0, 16);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getDefaultDates() {
  const start = new Date();
  const end = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
  end.setHours(23, 59, 0, 0);
  return { startDate: toDatetimeLocal(start), endDate: toDatetimeLocal(end) };
}

function getExpiryMeta(v) {
  const now = Date.now();
  const startMs = v.startDate ? new Date(v.startDate).getTime() : null;
  const endMs = v.endDate ? new Date(v.endDate).getTime() : null;
  if (startMs && now < startMs) {
    return { label: "Chưa đến hạn", bg: "#e0f2fe", color: "#0369a1" };
  }
  if (endMs && now > endMs) {
    return { label: "Đã hết hạn", bg: "#fee2e2", color: "#b91c1c" };
  }
  if (endMs) {
    const hoursLeft = Math.floor((endMs - now) / (1000 * 60 * 60));
    if (hoursLeft <= 72) {
      const text = hoursLeft >= 24 ? `Còn ${Math.ceil(hoursLeft / 24)} ngày` : `Còn ${Math.max(1, hoursLeft)} giờ`;
      return { label: `Sắp hết hạn · ${text}`, bg: "#fef3c7", color: "#92400e" };
    }
    const daysLeft = Math.ceil(hoursLeft / 24);
    return { label: `Còn ${daysLeft} ngày`, bg: "#dcfce7", color: "#166534" };
  }
  return { label: "Không giới hạn", bg: "#f1f5f9", color: "#475569" };
}

const EMPTY_FORM = {
  code: "",
  discountType: "PERCENT",
  discountValue: "",
  minOrderAmount: "0",
  usageLimit: "100",
  active: true,
  startDate: "",
  endDate: "",
  scope: "GLOBAL", // GLOBAL (giảm chung) | SPECIFIC (giảm riêng)
  targetProductIds: "",
  targetUserId: "",
  description: "",
};

export default function PromotionAdminPage() {
  const [vouchers, setVouchers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [keyword, setKeyword] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterScope, setFilterScope] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const filteredVouchers = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return vouchers.filter((v) => {
      const matchKey = !q || (v.code || "").toLowerCase().includes(q) || (v.description || "").toLowerCase().includes(q);
      const matchType = !filterType || v.discountType === filterType;
      const scope = v.scope || "GLOBAL";
      const matchScope = !filterScope || scope === filterScope;
      return matchKey && matchType && matchScope;
    });
  }, [vouchers, keyword, filterType, filterScope]);

  const totalPages = Math.ceil(filteredVouchers.length / pageSize);
  const pagedVouchers = useMemo(
    () => filteredVouchers.slice(page * pageSize, (page + 1) * pageSize),
    [filteredVouchers, page]
  );

  useEffect(() => {
    setPage(0);
  }, [keyword, filterType, filterScope]);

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
      const [data, prodData] = await Promise.all([
        promotionService.getAll(),
        productService.getAll().catch(() => []),
      ]);
      setVouchers(Array.isArray(data) ? data : []);
      setProducts(Array.isArray(prodData) ? prodData : []);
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
    setEditingId(null);
    const { startDate, endDate } = getDefaultDates();
    setForm({ ...EMPTY_FORM, startDate, endDate });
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
      startDate: toDatetimeLocal(v.startDate),
      endDate: toDatetimeLocal(v.endDate),
      scope: v.scope || "GLOBAL",
      targetProductIds: v.targetProductIds || "",
      targetUserId: v.targetUserId ?? "",
      description: v.description || "",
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
      startDate: form.startDate ? (form.startDate.length === 16 ? `${form.startDate}:00` : form.startDate) : null,
      endDate: form.endDate ? (form.endDate.length === 16 ? `${form.endDate}:00` : form.endDate) : null,
      scope: form.scope || "GLOBAL",
      targetProductIds: form.scope === "SPECIFIC" ? (form.targetProductIds || "").trim() || null : null,
      targetUserId: form.scope === "SPECIFIC" && form.targetUserId !== "" ? Number(form.targetUserId) : null,
      description: (form.description || "").trim() || null,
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
          <select value={filterScope} onChange={(e) => setFilterScope(e.target.value)}>
            <option value="">Tất cả phạm vi</option>
            <option value="GLOBAL">Giảm chung</option>
            <option value="SPECIFIC">Giảm riêng</option>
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
                    <th>Phạm vi</th>
                    <th>Loại</th>
                    <th className="num-col">Mức giảm</th>
                    <th className="num-col">Đơn tối thiểu</th>
                    <th className="num-col">Lượt dùng</th>
                    <th>Hạn sử dụng</th>
                    <th>Trạng thái</th>
                    <th className="num-col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedVouchers.map((v) => (
                    <tr key={v.id}>
                      <td className="mono-cell" style={{ fontWeight: 600, color: "var(--ad-ink)" }}>
                        <div>{v.code}</div>
                        {v.description && (
                          <div style={{ fontSize: 11, fontWeight: 400, color: "var(--ad-muted)", fontFamily: "inherit" }}>
                            {v.description}
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          className="ad-tag-pill"
                          style={
                            v.scope === "SPECIFIC"
                              ? { background: "#fef3c7", color: "#92400e", borderColor: "#fde68a" }
                              : { background: "#e0f2fe", color: "#0369a1", borderColor: "#bae6fd" }
                          }
                        >
                          {v.scope === "SPECIFIC" ? "Giảm riêng" : "Giảm chung"}
                        </span>
                        {v.scope === "SPECIFIC" && (v.targetProductIds || v.targetUserId) && (
                          <div style={{ fontSize: 10.5, color: "var(--ad-muted)", marginTop: 2 }}>
                            {v.targetProductIds ? `SP: ${v.targetProductIds}` : ""}
                            {v.targetProductIds && v.targetUserId ? " · " : ""}
                            {v.targetUserId ? `User #${v.targetUserId}` : ""}
                          </div>
                        )}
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
                      <td style={{ fontSize: 11.5, whiteSpace: "nowrap" }}>
                        {(() => {
                          const meta = getExpiryMeta(v);
                          return (
                            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                              <span
                                style={{
                                  display: "inline-block",
                                  width: "fit-content",
                                  padding: "2px 7px",
                                  borderRadius: 999,
                                  fontWeight: 600,
                                  fontSize: 10.5,
                                  background: meta.bg,
                                  color: meta.color,
                                }}
                              >
                                {meta.label}
                              </span>
                              <span className="mono-cell" style={{ color: "var(--ad-muted)", fontSize: 11 }}>
                                {v.endDate ? `HSD: ${new Date(v.endDate).toLocaleDateString("vi-VN")}` : "—"}
                              </span>
                            </div>
                          );
                        })()}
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
              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Ngày bắt đầu</label>
                  <input
                    type="datetime-local"
                    value={form.startDate}
                    onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Hạn sử dụng (Kết thúc)</label>
                  <input
                    type="datetime-local"
                    value={form.endDate}
                    onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                  />
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: -4 }}>
                <span style={{ fontSize: 11, color: "var(--ad-muted)", alignSelf: "center" }}>Chọn nhanh HSD:</span>
                {[
                  { label: "+1 ngày", days: 1 },
                  { label: "+7 ngày", days: 7 },
                  { label: "+30 ngày", days: 30 },
                  { label: "+90 ngày", days: 90 },
                ].map((preset) => (
                  <button
                    key={preset.days}
                    type="button"
                    onClick={() => {
                      const base = form.startDate ? new Date(form.startDate) : new Date();
                      const end = new Date(base.getTime() + preset.days * 24 * 60 * 60 * 1000);
                      end.setHours(23, 59, 0, 0);
                      setForm((p) => ({ ...p, endDate: toDatetimeLocal(end) }));
                    }}
                    style={{
                      fontSize: 11,
                      padding: "2px 9px",
                      borderRadius: 999,
                      border: "1px solid var(--ad-line-strong)",
                      background: "#ffffff",
                      color: "var(--ad-ink)",
                      cursor: "pointer",
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="form-group">
                <label>Phạm vi áp dụng</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {[
                    { value: "GLOBAL", title: "Giảm chung", desc: "Toàn bộ sản phẩm & đơn hàng" },
                    { value: "SPECIFIC", title: "Giảm riêng", desc: "Theo sản phẩm / khách hàng" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, scope: opt.value }))}
                      style={{
                        textAlign: "left",
                        padding: "9px 12px",
                        borderRadius: 10,
                        border: form.scope === opt.value ? "1.5px solid #111111" : "1px solid var(--ad-line-strong)",
                        background: form.scope === opt.value ? "#111111" : "#ffffff",
                        color: form.scope === opt.value ? "#ffffff" : "var(--ad-ink)",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 12.5 }}>{opt.title}</div>
                      <div style={{ fontSize: 11, opacity: 0.78 }}>{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {form.scope === "SPECIFIC" && (
                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid #fde68a",
                    background: "#fffbeb",
                    display: "grid",
                    gap: 10,
                  }}
                >
                  <div className="form-group">
                    <label>Mã sản phẩm áp dụng (chọn nhanh hoặc nhập ID cách dấu phẩy)</label>
                    <input
                      type="text"
                      value={form.targetProductIds}
                      onChange={(e) => setForm((p) => ({ ...p, targetProductIds: e.target.value }))}
                      placeholder="VD: 32,33,34"
                    />
                    {products.length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6, maxHeight: 84, overflowY: "auto" }}>
                        {products.slice(0, 12).map((prod) => {
                          const ids = String(form.targetProductIds || "")
                            .split(",")
                            .map((x) => x.trim())
                            .filter(Boolean);
                          const selected = ids.includes(String(prod.id));
                          return (
                            <button
                              key={prod.id}
                              type="button"
                              onClick={() => {
                                const next = selected
                                  ? ids.filter((x) => x !== String(prod.id))
                                  : [...ids, String(prod.id)];
                                setForm((p) => ({ ...p, targetProductIds: next.join(",") }));
                              }}
                              style={{
                                fontSize: 11,
                                padding: "2px 8px",
                                borderRadius: 999,
                                border: selected ? "1px solid #92400e" : "1px solid #d4d4d8",
                                background: selected ? "#92400e" : "#ffffff",
                                color: selected ? "#ffffff" : "#374151",
                                cursor: "pointer",
                              }}
                            >
                              #{prod.id} {prod.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label>Áp dụng riêng cho User ID (tùy chọn)</label>
                    <input
                      type="number"
                      min="1"
                      value={form.targetUserId}
                      onChange={(e) => setForm((p) => ({ ...p, targetUserId: e.target.value }))}
                      placeholder="Bỏ trống nếu mọi khách đều dùng được"
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label>Mô tả ngắn (tùy chọn)</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="VD: Giảm riêng dòng Nike Pegasus mới ra mắt"
                />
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
