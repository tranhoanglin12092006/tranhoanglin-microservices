import { useState } from "react";
import { inventoryService } from "../services/inventoryService";
import { extractErrorMessage } from "./SimpleCatalogAdmin";

const EMPTY_SUP = { name: "", phone: "", email: "", address: "", note: "" };

export default function SuppliersTab({ suppliers = [], onReload, onNotify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_SUP);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_SUP);
    setErr("");
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditingId(s.id);
    setForm({
      name: s.name || "",
      phone: s.phone || "",
      email: s.email || "",
      address: s.address || "",
      note: s.note || "",
    });
    setErr("");
    setModalOpen(true);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSaving(true);
      setErr("");
      if (editingId) {
        await inventoryService.updateSupplier(editingId, form);
        onNotify?.("Đã cập nhật nhà cung cấp thành công.");
      } else {
        await inventoryService.createSupplier(form);
        onNotify?.("Đã thêm nhà cung cấp mới thành công.");
      }
      setModalOpen(false);
      await onReload?.();
    } catch (error) {
      setErr(extractErrorMessage(error, "Không thể lưu nhà cung cấp."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(s) {
    if (!window.confirm(`Bạn có chắc muốn xóa nhà cung cấp "${s.name}"?`)) return;
    try {
      await inventoryService.removeSupplier(s.id);
      onNotify?.(`Đã xóa nhà cung cấp "${s.name}".`);
      await onReload?.();
    } catch (error) {
      onNotify?.(extractErrorMessage(error, "Không thể xóa nhà cung cấp."), "error");
    }
  }

  return (
    <section className="admin-card">
      <div className="admin-toolbar" style={{ justifyContent: "space-between" }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>
          Danh sách nhà cung cấp ({suppliers.length})
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
          + Thêm nhà cung cấp
        </button>
      </div>

      {suppliers.length === 0 ? (
        <div className="ad-empty">Chưa có nhà cung cấp nào.</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 64 }}>ID</th>
                <th>Tên nhà cung cấp</th>
                <th>Liên hệ</th>
                <th>Địa chỉ</th>
                <th className="num-col" style={{ width: 150 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td className="mono-cell">#{s.id}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: "var(--ad-ink)" }}>{s.name}</div>
                    {s.note && (
                      <div style={{ fontSize: 12, color: "var(--ad-muted)" }}>{s.note}</div>
                    )}
                  </td>
                  <td>
                    <div className="mono-cell" style={{ fontSize: 12.5 }}>{s.phone || "—"}</div>
                    <div style={{ fontSize: 12, color: "var(--ad-muted)" }}>{s.email || ""}</div>
                  </td>
                  <td style={{ fontSize: 13, color: "var(--ad-muted)" }}>{s.address || "—"}</td>
                  <td className="num-col" style={{ whiteSpace: "nowrap" }}>
                    <div className="table-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(s)}>
                        Sửa
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(s)}>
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

      {modalOpen && (
        <div className="ad-modal-overlay" role="dialog" aria-modal="true" onClick={() => setModalOpen(false)}>
          <div className="ad-modal" style={{ width: "min(520px, 96vw)" }} onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>{editingId ? `Sửa nhà cung cấp #${editingId}` : "Thêm nhà cung cấp"}</h2>
              <button type="button" className="ad-modal-close" onClick={() => setModalOpen(false)} aria-label="Đóng">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form id="supplierForm" onSubmit={handleSubmit} className="ad-modal-body form-stack">
              {err && <div className="alert alert-error">{err}</div>}
              <div className="form-group">
                <label>Tên nhà cung cấp *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="VD: Nike Vietnam Distribution"
                />
              </div>
              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Số điện thoại</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="02838221100"
                  />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="orders@supplier.vn"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Địa chỉ</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="VD: Quận 1, TP.HCM"
                />
              </div>
              <div className="form-group">
                <label>Ghi chú</label>
                <textarea
                  rows="2"
                  value={form.note}
                  onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                  placeholder="Ghi chú hợp đồng / mặt hàng cung cấp..."
                />
              </div>
            </form>
            <div className="ad-modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                Hủy
              </button>
              <button type="submit" form="supplierForm" className="btn btn-primary" disabled={saving}>
                {saving ? "Đang lưu..." : "Lưu nhà cung cấp"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
