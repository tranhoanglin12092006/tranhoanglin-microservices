import { useEffect, useMemo, useState } from "react";
import PaginationBar from "./PaginationBar";

export function extractErrorMessage(error, fallback = "Có lỗi xảy ra!") {
  const data = error?.response?.data;
  if (!data) return fallback;
  if (data.errors && typeof data.errors === "object") {
    const details = Object.values(data.errors).join(" • ");
    return `${data.message || "Dữ liệu không hợp lệ"}: ${details}`;
  }
  return data.message || fallback;
}

export default function SimpleCatalogAdmin({ title, entityLabel, service }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 5;

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        (item.name || "").toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q)
    );
  }, [items, keyword]);

  const totalPages = Math.ceil(filteredItems.length / pageSize);
  const pagedItems = useMemo(
    () => filteredItems.slice(page * pageSize, (page + 1) * pageSize),
    [filteredItems, page]
  );

  useEffect(() => {
    setPage(0);
  }, [keyword]);

  async function loadItems() {
    try {
      setLoading(true);
      setError("");
      const data = await service.getAll();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, `Không thể tải danh sách ${entityLabel}.`));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({ name: "", description: "" });
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({ name: item.name || "", description: item.description || "" });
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
        await service.update(editingId, form);
        setSuccess(`Cập nhật ${entityLabel} thành công.`);
      } else {
        await service.create(form);
        setSuccess(`Thêm ${entityLabel} mới thành công.`);
      }
      resetForm();
      await loadItems();
    } catch (err) {
      setError(extractErrorMessage(err, `Không thể lưu ${entityLabel}.`));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Bạn có chắc muốn xóa ${entityLabel} #${id}?`)) return;
    try {
      setError("");
      setSuccess("");
      await service.remove(id);
      setSuccess(`Đã xóa ${entityLabel} #${id}.`);
      if (editingId === id) resetForm();
      await loadItems();
    } catch (err) {
      setError(extractErrorMessage(err, `Không thể xóa ${entityLabel} (có thể đang được sản phẩm sử dụng).`));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <h1>{title}</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="admin-grid-2">
        <section className="admin-card">
          <h2>{editingId ? `Cập nhật ${entityLabel} #${editingId}` : `Thêm ${entityLabel}`}</h2>
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label>Tên {entityLabel}</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder={`Nhập tên ${entityLabel}...`}
              />
            </div>
            <div className="form-group">
              <label>Mô tả</label>
              <textarea
                rows="3"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Nhập mô tả..."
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
          <h2>Danh sách {entityLabel} ({filteredItems.length})</h2>
          <div className="admin-toolbar">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={`Tìm tên hoặc mô tả ${entityLabel}...`}
            />
          </div>
          {loading ? (
            <p>Đang tải...</p>
          ) : filteredItems.length === 0 ? (
            <p>Không có dữ liệu phù hợp.</p>
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Tên</th>
                      <th>Mô tả</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedItems.map((item) => (
                      <tr key={item.id}>
                        <td>{item.id}</td>
                        <td><strong>{item.name}</strong></td>
                        <td>{item.description || "-"}</td>
                        <td>
                          <div className="table-actions">
                            <button type="button" onClick={() => handleEdit(item)} className="btn btn-outline btn-sm">
                              Sửa
                            </button>
                            <button type="button" onClick={() => handleDelete(item.id)} className="btn btn-danger btn-sm">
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
                totalElements={filteredItems.length}
                unitLabel={entityLabel}
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
