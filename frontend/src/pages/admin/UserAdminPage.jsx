import { useEffect, useState } from "react";
import { userService } from "../../services/userService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import PaginationBar from "../../components/PaginationBar";
import { readStoredUser } from "../../components/velox/VeloxAuthModal";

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
  address: "",
  active: true,
};

export default function UserAdminPage() {
  const currentAdmin = readStoredUser();
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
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
        size: 10,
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

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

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
      address: u.address || "",
      active: u.active ?? true,
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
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
        address: form.address.trim() || null,
        active: form.active,
      };
      if (editingId) {
        await userService.update(editingId, payload);
        setSuccess("Cập nhật người dùng & vai trò thành công!");
      } else {
        await userService.create(payload);
        setSuccess("Thêm người dùng mới thành công!");
      }
      closeModal();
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

  async function handleToggleActive(u) {
    const nextActive = !u.active;
    if (!nextActive && Number(currentAdmin?.id) === Number(u.id)) {
      setError("Không thể tự khóa tài khoản ADMIN đang đăng nhập.");
      return;
    }
    const actionLabel = nextActive ? "mở khóa" : "khóa";
    if (!window.confirm(`Bạn có chắc muốn ${actionLabel} tài khoản "${u.fullName}" (#${u.id})?`)) {
      return;
    }
    try {
      setError("");
      setSuccess("");
      await userService.update(u.id, {
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        role: u.role,
        tier: u.tier,
        department: u.department || null,
        address: u.address || null,
        active: nextActive,
      });
      setSuccess(
        nextActive
          ? `Đã mở khóa tài khoản #${u.id} (${u.fullName}).`
          : `Đã khóa tài khoản #${u.id} (${u.fullName}). Tài khoản này sẽ không thể đăng nhập.`
      );
      await loadAll(page);
    } catch (err) {
      setError(extractErrorMessage(err, `Không thể ${actionLabel} tài khoản.`));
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
    <div>
      <div className="admin-header">
        <div>
          <h1>Người dùng &amp; Phân quyền</h1>
          <p className="ad-dash-sub">Khách hàng, nhân viên &amp; quản trị từ User Service (:8083)</p>
        </div>
        <div className="ad-head-actions">
          <span className="ad-mono-tag tabular">{totalElements} người dùng</span>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>Thêm người dùng</span>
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
            placeholder="Tìm theo họ tên, email hoặc số điện thoại..."
            style={{ flex: 1, minWidth: 220 }}
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["ALL", ...ROLES].map((r) => (
              <button
                key={r}
                type="button"
                className={roleFilter === r ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm"}
                onClick={() => setRoleFilter(r)}
              >
                {r === "ALL" ? "Tất cả" : r}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="ad-empty">Đang tải danh sách người dùng...</div>
        ) : users.length === 0 ? (
          <div className="ad-empty">Không có người dùng phù hợp.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Họ tên</th>
                    <th>Email / SĐT</th>
                    <th>Vai trò</th>
                    <th>Hạng / Phòng ban</th>
                    <th>Trạng thái</th>
                    <th className="num-col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="mono-cell">#{u.id}</td>
                      <td style={{ fontWeight: 500, color: "var(--ad-ink)" }}>{u.fullName}</td>
                      <td>
                        <div style={{ fontSize: 13 }}>{u.email}</div>
                        <div className="mono-cell muted-cell" style={{ fontSize: 11 }}>{u.phone}</div>
                      </td>
                      <td>
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          style={{
                            height: 28,
                            padding: "0 8px",
                            borderRadius: 6,
                            border: "1px solid var(--ad-line-strong)",
                            background: "var(--ad-bg)",
                            fontSize: 11.5,
                            fontFamily: "var(--ad-mono)",
                          }}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span className="ad-tag-pill">{u.tier}</span>
                        {u.department && (
                          <div style={{ fontSize: 11, color: "var(--ad-muted)", marginTop: 3 }}>
                            {u.department}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`ad-qty-pill ${u.active ? "" : "out"}`}>
                          {u.active ? "Hoạt động" : "Đã khóa"}
                        </span>
                      </td>
                      <td className="num-col" style={{ whiteSpace: "nowrap" }}>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleToggleActive(u)}
                            disabled={u.active && Number(currentAdmin?.id) === Number(u.id)}
                            title={u.active ? "Khóa tài khoản (chặn đăng nhập)" : "Mở khóa tài khoản"}
                          >
                            {u.active ? "Khóa" : "Mở khóa"}
                          </button>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => handleEdit(u)}>
                            Sửa
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(u.id)}>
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
              totalElements={totalElements}
              unitLabel="người dùng"
              onPageChange={loadAll}
            />
          </>
        )}
      </section>

      {modalOpen && (
        <div
          className="ad-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? `Cập nhật người dùng #${editingId}` : "Thêm người dùng mới"}
          onClick={closeModal}
        >
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>{editingId ? `Cập nhật người dùng #${editingId}` : "Thêm người dùng mới"}</h2>
              <button type="button" className="ad-modal-close" onClick={closeModal} aria-label="Đóng">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form id="userModalForm" onSubmit={handleSubmit} className="ad-modal-body form-stack">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="ad-form-row-2">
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
                  <label>Số điện thoại *</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="0901234567"
                  />
                </div>
              </div>
              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Email *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="user@veloxstudio.vn"
                  />
                </div>
                <div className="form-group">
                  <label>Mật khẩu {editingId ? "(tùy chọn)" : "(mặc định 123456)"}</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="••••••"
                  />
                </div>
              </div>
              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Vai trò (Role)</label>
                  <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Hạng thành viên</label>
                  <select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
                    {TIERS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Địa chỉ giao hàng</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="VD: 88 Nguyễn Huệ, Quận 1, TP.HCM"
                />
              </div>
              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Phòng ban (nếu có)</label>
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
            </form>
            <div className="ad-modal-foot">
              <button type="button" className="btn btn-outline" onClick={closeModal}>
                Hủy
              </button>
              <button type="submit" form="userModalForm" className="btn btn-primary" disabled={saving}>
                {saving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Thêm người dùng"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
