import { useEffect, useState } from "react";
import { employeeService } from "../../services/employeeService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";

const EMPTY_FORM = {
  fullName: "",
  email: "",
  phone: "",
  role: "STAFF",
  active: true,
};

export default function EmployeeAdminPage() {
  const [employees, setEmployees] = useState([]);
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
      const data = await employeeService.getAll();
      setEmployees(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải danh sách nhân viên (Port 8086)."));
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

  const handleEdit = (emp) => {
    setEditingId(emp.id);
    setForm({
      fullName: emp.fullName || "",
      email: emp.email || "",
      phone: emp.phone || "",
      role: emp.role || "STAFF",
      active: emp.active ?? true,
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
        await employeeService.update(editingId, form);
        setSuccess("Cập nhật nhân viên thành công.");
      } else {
        await employeeService.create(form);
        setSuccess("Thêm nhân viên mới thành công.");
      }
      resetForm();
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể lưu nhân viên."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Xóa nhân viên #${id}?`)) return;
    try {
      setError("");
      setSuccess("");
      await employeeService.remove(id);
      setSuccess(`Đã xóa nhân viên #${id}.`);
      if (editingId === id) resetForm();
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa nhân viên."));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <h1>Quản lý nhân viên</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="admin-grid-2">
        <section className="admin-card">
          <h2>{editingId ? `Cập nhật nhân viên #${editingId}` : "Thêm nhân viên"}</h2>
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label>Họ tên</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Nguyễn Văn B"
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="staff@shoponline.vn"
              />
            </div>
            <div className="form-group">
              <label>Số điện thoại</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="0909000001"
              />
            </div>
            <div className="form-group">
              <label>Vai trò</label>
              <select
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              >
                <option value="ADMIN">ADMIN</option>
                <option value="STAFF">STAFF</option>
                <option value="WAREHOUSE">WAREHOUSE</option>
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
          <h2>Danh sách nhân viên ({employees.length})</h2>
          {loading ? (
            <p>Đang tải...</p>
          ) : employees.length === 0 ? (
            <p>Chưa có nhân viên.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Họ tên</th>
                    <th>Email</th>
                    <th>Vai trò</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp.id}>
                      <td>{emp.id}</td>
                      <td><strong>{emp.fullName}</strong></td>
                      <td>{emp.email}</td>
                      <td><span className="status-badge status-CONFIRMED">{emp.role}</span></td>
                      <td>
                        <div className="table-actions">
                          <button type="button" onClick={() => handleEdit(emp)} className="btn btn-outline btn-sm">
                            Sửa
                          </button>
                          <button type="button" onClick={() => handleDelete(emp.id)} className="btn btn-danger btn-sm">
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
