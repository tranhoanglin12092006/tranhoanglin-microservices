import { useEffect, useState } from "react";
import { customerService } from "../../services/customerService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";

const EMPTY_FORM = {
  fullName: "",
  email: "",
  phone: "",
  tier: "STANDARD",
  active: true,
};

export default function CustomerAdminPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  async function loadAll() {
    try {
      setLoading(true);
      setError("");
      const data = await customerService.getAll();
      setCustomers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải danh sách khách hàng (Port 8083)."));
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

  const handleEdit = (c) => {
    setEditingId(c.id);
    setForm({
      fullName: c.fullName || "",
      email: c.email || "",
      phone: c.phone || "",
      tier: c.tier || "STANDARD",
      active: c.active ?? true,
    });
    setError("");
    setSuccess("");
  };

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      if (editingId) {
        await customerService.update(editingId, form);
        setSuccess("Cập nhật khách hàng thành công.");
      } else {
        await customerService.create(form);
        setSuccess("Thêm khách hàng mới thành công.");
      }
      resetForm();
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể lưu khách hàng."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Xóa khách hàng #${id}?`)) return;
    try {
      setError("");
      setSuccess("");
      await customerService.remove(id);
      setSuccess(`Đã xóa khách hàng #${id}.`);
      if (editingId === id) resetForm();
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa khách hàng."));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <h1>Quản lý khách hàng</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="admin-grid-2">
        <section className="admin-card">
          <h2>{editingId ? `Cập nhật khách hàng #${editingId}` : "Thêm khách hàng"}</h2>
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label>Họ tên</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Nguyễn Văn A"
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="email@example.com"
              />
            </div>
            <div className="form-group">
              <label>Số điện thoại</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="0901234567"
              />
            </div>
            <div className="form-group">
              <label>Hạng khách hàng</label>
              <select
                value={form.tier}
                onChange={(e) => setForm((p) => ({ ...p, tier: e.target.value }))}
              >
                <option value="STANDARD">STANDARD</option>
                <option value="VIP">VIP</option>
              </select>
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
          <h2>Danh sách khách hàng ({customers.length})</h2>
          {loading ? (
            <p>Đang tải...</p>
          ) : customers.length === 0 ? (
            <p>Chưa có khách hàng.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Họ tên</th>
                    <th>Email</th>
                    <th>SĐT</th>
                    <th>Hạng</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td><strong>{c.fullName}</strong></td>
                      <td>{c.email}</td>
                      <td>{c.phone}</td>
                      <td><span className="status-badge">{c.tier}</span></td>
                      <td>
                        <div className="table-actions">
                          <button type="button" onClick={() => handleEdit(c)} className="btn btn-outline btn-sm">
                            Sửa
                          </button>
                          <button type="button" onClick={() => handleDelete(c.id)} className="btn btn-danger btn-sm">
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
      </div>
    </div>
  );
}
