import { useEffect, useMemo, useRef, useState } from "react";
import { newsService } from "../../services/newsService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import PaginationBar from "../../components/PaginationBar";

const EMPTY_FORM = {
  title: "",
  category: "Tin tức",
  author: "VÉLOX Editorial",
  summary: "",
  content: "",
  thumbnailUrl: "",
  published: true,
};

function formatDate(raw) {
  if (!raw) return "—";
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? String(raw) : d.toLocaleDateString("vi-VN");
}

export default function NewsAdminPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imgTab, setImgTab] = useState("upload");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const fileRef = useRef(null);
  const pageSize = 10;

  async function loadNews() {
    try {
      setLoading(true);
      setError("");
      const data = await newsService.getAll(false);
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể tải danh sách tin tức."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNews();
  }, []);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (n) =>
        (n.title || "").toLowerCase().includes(q) ||
        (n.category || "").toLowerCase().includes(q) ||
        (n.author || "").toLowerCase().includes(q)
    );
  }, [items, keyword]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paged = useMemo(
    () => filtered.slice(page * pageSize, (page + 1) * pageSize),
    [filtered, page]
  );

  useEffect(() => {
    setPage(0);
  }, [keyword]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setImgTab("upload");
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleEdit = (n) => {
    setEditingId(n.id);
    setForm({
      title: n.title || "",
      category: n.category || "Tin tức",
      author: n.author || "VÉLOX Editorial",
      summary: n.summary || "",
      content: n.content || "",
      thumbnailUrl: n.thumbnailUrl || "",
      published: n.published !== false,
    });
    setImgTab((n.thumbnailUrl || "").startsWith("data:") ? "upload" : "url");
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const handleUploadFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Vui lòng chọn tệp hình ảnh.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || "");
      if (raw.length < 160000) {
        setForm((p) => ({ ...p, thumbnailUrl: raw }));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 1000;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/webp", 0.82);
        setForm((p) => ({
          ...p,
          thumbnailUrl: compressed.startsWith("data:image/webp")
            ? compressed
            : canvas.toDataURL("image/jpeg", 0.82),
        }));
      };
      img.src = raw;
    };
    reader.readAsDataURL(file);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      const payload = {
        title: form.title.trim(),
        category: form.category.trim() || "Tin tức",
        author: form.author.trim() || "VÉLOX Editorial",
        summary: form.summary.trim() || null,
        content: form.content.trim(),
        thumbnailUrl: form.thumbnailUrl.trim() || null,
        published: Boolean(form.published),
      };
      if (editingId) {
        await newsService.update(editingId, payload);
        setSuccess(`Đã cập nhật bài viết #${editingId}.`);
      } else {
        await newsService.create(payload);
        setSuccess("Đã đăng bài viết mới.");
      }
      closeModal();
      await loadNews();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể lưu bài viết."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Bạn có chắc muốn xóa bài viết #${id}?`)) return;
    try {
      setError("");
      setSuccess("");
      await newsService.remove(id);
      setSuccess(`Đã xóa bài viết #${id}.`);
      await loadNews();
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa bài viết."));
    }
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Quản lý Tin tức</h1>
          <p className="ad-dash-sub">Bài viết hiển thị trực tiếp tại trang /news (Product Service :8081)</p>
        </div>
        <div className="ad-head-actions">
          <span className="ad-mono-tag tabular">{filtered.length} bài viết</span>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>Thêm bài viết</span>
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
            placeholder="Tìm theo tiêu đề, danh mục hoặc tác giả..."
            style={{ flex: 1, minWidth: 220 }}
          />
        </div>

        {loading ? (
          <div className="ad-empty">Đang tải danh sách bài viết...</div>
        ) : filtered.length === 0 ? (
          <div className="ad-empty">Chưa có bài viết nào.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 64 }}>ID</th>
                    <th style={{ minWidth: 260 }}>Bài viết</th>
                    <th>Danh mục</th>
                    <th>Tác giả</th>
                    <th style={{ textAlign: "center" }}>Lượt xem</th>
                    <th>Trạng thái</th>
                    <th>Ngày đăng</th>
                    <th className="num-col" style={{ width: 148 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((n) => (
                    <tr key={n.id}>
                      <td className="mono-cell">#{n.id}</td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div
                            style={{
                              width: 58,
                              height: 40,
                              borderRadius: 7,
                              overflow: "hidden",
                              background: "var(--ad-bg)",
                              border: "1px solid var(--ad-line)",
                              flexShrink: 0,
                              display: "grid",
                              placeItems: "center",
                              fontSize: 10,
                              color: "var(--ad-muted)",
                            }}
                          >
                            {n.thumbnailUrl ? (
                              <img
                                src={n.thumbnailUrl}
                                alt={n.title}
                                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                              />
                            ) : (
                              "N/A"
                            )}
                          </div>
                          <strong style={{ fontWeight: 500, color: "var(--ad-ink)" }}>{n.title}</strong>
                        </div>
                      </td>
                      <td>
                        <span className="ad-tag-pill">{n.category || "Tin tức"}</span>
                      </td>
                      <td style={{ color: "var(--ad-ink-2)" }}>{n.author || "VÉLOX Editorial"}</td>
                      <td className="mono-cell" style={{ textAlign: "center" }}>{n.views ?? 0}</td>
                      <td>
                        <span className={`ad-qty-pill ${n.published ? "" : "out"}`}>
                          {n.published ? "Đã đăng" : "Bản nháp"}
                        </span>
                      </td>
                      <td className="mono-cell" style={{ whiteSpace: "nowrap" }}>
                        {formatDate(n.createdAt)}
                      </td>
                      <td className="num-col" style={{ whiteSpace: "nowrap" }}>
                        <div className="table-actions">
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => handleEdit(n)}>
                            Sửa
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(n.id)}>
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
              totalElements={filtered.length}
              unitLabel="bài viết"
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      {modalOpen && (
        <div className="ad-modal-overlay" role="dialog" aria-modal="true" onClick={closeModal}>
          <div className="ad-modal" style={{ width: "min(680px, 100%)" }} onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>{editingId ? `Cập nhật bài viết #${editingId}` : "Thêm bài viết mới"}</h2>
              <button type="button" className="ad-modal-close" onClick={closeModal} aria-label="Đóng">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form id="newsModalForm" onSubmit={handleSubmit} className="ad-modal-body form-stack">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="form-group">
                <label>Tiêu đề *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Nhập tiêu đề bài viết..."
                />
              </div>
              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Danh mục</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="Tin tức">Tin tức</option>
                    <option value="Công nghệ">Công nghệ</option>
                    <option value="Hướng dẫn">Hướng dẫn</option>
                    <option value="Sự kiện">Sự kiện</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Tác giả</label>
                  <input
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    placeholder="VÉLOX Editorial"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Ảnh bìa</label>
                <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${imgTab === "upload" ? "btn-primary" : "btn-outline"}`}
                    onClick={() => setImgTab("upload")}
                  >
                    Tải ảnh từ máy
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${imgTab === "url" ? "btn-primary" : "btn-outline"}`}
                    onClick={() => setImgTab("url")}
                  >
                    Dán link HTTP
                  </button>
                </div>
                {imgTab === "upload" ? (
                  <input ref={fileRef} type="file" accept="image/*" onChange={handleUploadFile} />
                ) : (
                  <input
                    type="url"
                    value={form.thumbnailUrl.startsWith("data:") ? "" : form.thumbnailUrl}
                    onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                    placeholder="https://example.com/news-cover.jpg"
                  />
                )}
              </div>
              <div className="form-group">
                <label>Tóm tắt ngắn</label>
                <textarea
                  rows="2"
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  placeholder="Mô tả ngắn hiển thị ngoài danh sách tin tức..."
                />
              </div>
              <div className="form-group">
                <label>Nội dung chi tiết *</label>
                <textarea
                  rows="6"
                  required
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Nhập nội dung bài viết (ngăn cách đoạn bằng 1 dòng trống)..."
                />
              </div>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm({ ...form, published: e.target.checked })}
                />
                <span>Xuất bản công khai trên trang /news</span>
              </label>
            </form>
            <div className="ad-modal-foot">
              <button type="button" className="btn btn-outline" onClick={closeModal}>
                Hủy
              </button>
              <button type="submit" form="newsModalForm" className="btn btn-primary" disabled={saving}>
                {saving ? "Đang lưu..." : editingId ? "Lưu cập nhật" : "Đăng bài viết"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
