import { useEffect, useState } from "react";
import { productService } from "../../services/productService";
import { categoryService } from "../../services/categoryService";
import { brandService } from "../../services/brandService";
import { formatCurrency } from "../../components/ProductCard";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";

const EMPTY_FORM = {
  name: "",
  price: "",
  quantity: "",
  description: "",
  categoryId: "",
  brandId: "",
};

export default function ProductAdminPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [keyword, setKeyword] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("");
  const [filterBrandId, setFilterBrandId] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  async function loadProducts(targetPage = page) {
    try {
      setLoading(true);
      setError("");
      const data = await productService.search({
        keyword: keyword.trim() || undefined,
        categoryId: filterCategoryId || undefined,
        brandId: filterBrandId || undefined,
        page: targetPage,
        size: 5,
        sortBy: "id",
        sortDir: "desc",
      });
      setProducts(Array.isArray(data?.content) ? data.content : []);
      setTotalPages(data?.totalPages ?? 0);
      setTotalElements(data?.totalElements ?? 0);
      setPage(data?.number ?? targetPage);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải dữ liệu sản phẩm."));
    } finally {
      setLoading(false);
    }
  }

  async function loadMeta() {
    try {
      const [catData, brandData] = await Promise.all([
        categoryService.getAll(),
        brandService.getAll(),
      ]);
      setCategories(Array.isArray(catData) ? catData : []);
      setBrands(Array.isArray(brandData) ? brandData : []);
    } catch {
      // Keep empty selects if catalog service unavailable
    }
  }

  useEffect(() => {
    loadMeta();
  }, []);

  useEffect(() => {
    loadProducts(0);
  }, [keyword, filterCategoryId, filterBrandId]);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleEdit = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name || "",
      price: p.price ?? "",
      quantity: p.quantity ?? "",
      description: p.description || "",
      categoryId: p.categoryId ?? "",
      brandId: p.brandId ?? "",
    });
    setError("");
    setSuccess("");
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      name: form.name,
      price: form.price === "" ? null : Number(form.price),
      quantity: form.quantity === "" ? null : Number(form.quantity),
      description: form.description,
      categoryId: form.categoryId === "" ? null : Number(form.categoryId),
      brandId: form.brandId === "" ? null : Number(form.brandId),
    };

    try {
      setSaving(true);
      setError("");
      setSuccess("");
      if (editingId) {
        await productService.update(editingId, payload);
        setSuccess("Cập nhật sản phẩm thành công.");
      } else {
        await productService.create(payload);
        setSuccess("Thêm sản phẩm mới thành công.");
      }
      resetForm();
      await loadProducts(page);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể lưu sản phẩm."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm #${id}?`)) return;
    try {
      setError("");
      setSuccess("");
      await productService.remove(id);
      setSuccess(`Đã xóa sản phẩm #${id}.`);
      if (editingId === id) resetForm();
      await loadProducts(page);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa sản phẩm."));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <h1>Quản lý sản phẩm</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="admin-grid-2">
        <section className="admin-card">
          <h2>{editingId ? `Cập nhật sản phẩm #${editingId}` : "Thêm sản phẩm"}</h2>
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label>Tên sản phẩm</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Nhập tên sản phẩm..."
              />
            </div>

            <div className="form-group">
              <label>Giá bán (VNĐ)</label>
              <input
                type="number"
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                placeholder="Ví dụ: 15990000"
              />
            </div>

            <div className="form-group">
              <label>Số lượng tồn</label>
              <input
                type="number"
                value={form.quantity}
                onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                placeholder="Ví dụ: 10"
              />
            </div>

            <div className="form-group">
              <label>Loại sản phẩm</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
              >
                <option value="">-- Chọn loại sản phẩm --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Thương hiệu</label>
              <select
                value={form.brandId}
                onChange={(e) => setForm((p) => ({ ...p, brandId: e.target.value }))}
              >
                <option value="">-- Chọn thương hiệu --</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Mô tả</label>
              <textarea
                rows="3"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Mô tả chi tiết..."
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
          <h2>Danh sách sản phẩm ({totalElements})</h2>

          <div className="admin-toolbar">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm tên hoặc mô tả sản phẩm..."
            />
            <select
              value={filterCategoryId}
              onChange={(e) => setFilterCategoryId(e.target.value)}
            >
              <option value="">Tất cả loại</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={filterBrandId}
              onChange={(e) => setFilterBrandId(e.target.value)}
            >
              <option value="">Tất cả hãng</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p>Đang tải...</p>
          ) : products.length === 0 ? (
            <p>Không có sản phẩm phù hợp.</p>
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Sản phẩm</th>
                      <th>Loại / Hãng</th>
                      <th>Giá</th>
                      <th>SL</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td>{p.id}</td>
                        <td><strong>{p.name}</strong></td>
                        <td>{p.categoryName} / {p.brandName}</td>
                        <td>{formatCurrency(p.price)}</td>
                        <td>{p.quantity}</td>
                        <td>
                          <div className="table-actions">
                            <button type="button" onClick={() => handleEdit(p)} className="btn btn-outline btn-sm">
                              Sửa
                            </button>
                            <button type="button" onClick={() => handleDelete(p.id)} className="btn btn-danger btn-sm">
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pagination-bar">
                <span className="tabular">
                  Trang {totalPages === 0 ? 0 : page + 1} / {totalPages} · Tổng {totalElements} sản phẩm
                </span>
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={page <= 0}
                    onClick={() => loadProducts(page - 1)}
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={page + 1 >= totalPages}
                    onClick={() => loadProducts(page + 1)}
                  >
                    Sau
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
