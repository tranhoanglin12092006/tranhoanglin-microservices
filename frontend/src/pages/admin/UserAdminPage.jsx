import { useEffect, useState } from "react";
import { userService } from "../../services/userService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import PaginationBar from "../../components/PaginationBar";

const ROLES = ["CUSTOMER", "EMPLOYEE", "MANAGER", "ADMIN"];
const TIERS = ["STANDARD", "SILVER", "GOLD", "VIP", "INTERNAL"];

const EMPTY_FORM = {
  fullName: "",
  email: "",
  password: "",
  phone: "",
  role: "CUSTOMER",
  tier: "STANDARD",
  department: "",
  active: true,
};

export default function UserAdminPage() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  async function loadAll(targetPage = page) {
    try {
      setLoading(true);
      setError("");
      const data = await userService.search({
        keyword: keyword.trim() || undefined,
        role: roleFilter === "ALL" ? undefined : roleFilter,
        page: targetPage,
        size: 5,
        sortBy: "id",
        sortDir: "desc",
      });
      setUsers(Array.isArray(data?.content) ? data.content : []);
      setTotalPages(data?.totalPages ?? 0);
      setTotalElements(data?.totalElements ?? 0);
      setPage(data?.number ?? targetPage);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải danh sách người dùng (Port 8083)."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll(0);
  }, [roleFilter, keyword]);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleEdit = (u) => {
    setEditingId(u.id);
    setForm({
      fullName: u.fullName || "",
      email: u.email || "",
      password: "",
      phone: u.phone || "",
      role: u.role || "CUSTOMER",
      tier: u.tier || "STANDARD",
      department: u.department || "",
      active: u.active ?? true,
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
      const payload = {
        fullName: form.fullName,
        email: form.email,
        password: form.password || undefined,
        phone: form.phone,
        role: form.role,
        tier: form.tier,
        department: form.department || null,
        active: form.active,
      };
      if (editingId) {
        await userService.update(editingId, payload);
        setSuccess("Cập nhật người dùng & vai trò thành công!");
      } else {
        await userService.create(payload);
        setSuccess("Thêm người dùng mới thành công!");
      }
      resetForm();
      await loadAll(page);
    } catch (err) {
      setError(extractErrorMessage(err, "Lưu thông tin người dùng thất bại."));
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(id, newRole) {
    try {
      setError("");
      setSuccess("");
      await userService.updateRole(id, newRole);
      setSuccess(`Đã cập nhật vai trò người dùng #${id} sang ${newRole}`);
      await loadAll(page);
    } catch (err) {
      setError(extractErrorMessage(err, "Đổi vai trò thất bại."));
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Bạn có chắc muốn xóa người dùng này?")) return;
    try {
      setError("");
      setSuccess("");
      await userService.remove(id);
      setSuccess("Đã xóa người dùng.");
      await loadAll(page);
    } catch (err) {
      setError(extractErrorMessage(err, "Xóa người dùng thất bại."));
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1>Quản lý Người dùng & Phân quyền</h1>
          <p className="admin-subtitle">
            Gộp Khách hàng + Nhân viên + Quản trị viên trong User Service (Port 8083)
          </p>
        </div>
        <div className="filter-pills" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {["ALL", ...ROLES].map((r) => (
            <button
              key={r}
              type="button"
              className={roleFilter === r ? "btn btn-primary" : "btn btn-secondary"}
              onClick={() => setRoleFilter(r)}
            >
              {r === "ALL" ? "Tất cả" : r}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form className="admin-card admin-form" onSubmit={handleSubmit}>
        <h3>{editingId ? `Cập nhật người dùng #${editingId}` : "Thêm người dùng mới"}</h3>
        <div className="form-grid">
          <div className="form-group">
            <label>Họ tên *</label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Nguyễn Văn A"
            />
          </div>
          <div className="form-group">
            <label>Email *</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="user@shoponline.vn"
            />
          </div>
          <div className="form-group">
            <label>Mật khẩu {editingId ? "(để trống nếu giữ nguyên)" : "(mặc định 123456)"}</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••"
            />
          </div>
          <div className="form-group">
            <label>Số điện thoại *</label>
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="0901234567"
            />
          </div>
          <div className="form-group">
            <label>Vai trò (Role)</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Hạng thành viên (Tier)</label>
            <select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
              {TIERS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Phòng ban (nếu là nhân sự)</label>
            <input
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              placeholder="Kho Hàng / Vận Hành"
            />
          </div>
          <div className="form-group">
            <label>Trạng thái</label>
            <select
              value={String(form.active)}
              onChange={(e) => setForm({ ...form, active: e.target.value === "true" })}
            >
              <option value="true">Đang hoạt động</option>
              <option value="false">Đã khóa</option>
            </select>
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Thêm người dùng"}
          </button>
          {editingId && (
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              Hủy
            </button>
          )}
        </div>
      </form>

      <div className="admin-card">
        <h3>Danh sách người dùng ({totalElements})</h3>
        <div className="admin-toolbar">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo họ tên, email hoặc số điện thoại..."
          />
        </div>
        {loading ? (
          <p>Đang tải...</p>
        ) : users.length === 0 ? (
          <p>Không có người dùng phù hợp.</p>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Họ tên</th>
                  <th>Email / SĐT</th>
                  <th>Vai trò</th>
                  <th>Quyền hạn (Permissions)</th>
                  <th>Hạng / Phòng ban</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>#{u.id}</td>
                    <td>{u.fullName}</td>
                    <td>
                      <div>{u.email}</div>
                      <small>{u.phone}</small>
                    </td>
                    <td>
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <small>{Array.isArray(u.permissions) ? u.permissions.join(", ") : ""}</small>
                    </td>
                    <td>
                      <div>{u.tier}</div>
                      {u.department && <small>{u.department}</small>}
                    </td>
                    <td>{u.active ? "Hoạt động" : "Đã khóa"}</td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="btn btn-secondary" onClick={() => handleEdit(u)}>
                          Sửa
                        </button>
                        <button type="button" className="btn btn-danger" onClick={() => handleDelete(u.id)}>
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationBar
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              unitLabel="người dùng"
              onPageChange={loadAll}
            />
          </>
        )}
      </div>
    </div>
  );
}
