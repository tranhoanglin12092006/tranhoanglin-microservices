import { useEffect, useMemo, useRef, useState } from "react";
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

function toSlug(input = "") {
  return String(input)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function createEmptyForm(isBrand) {
  return {
    name: "",
    slug: "",
    description: "",
    mediaUrl: "",
    parentId: "",
    country: isBrand ? "Việt Nam" : "",
    websiteUrl: "",
    sortOrder: 0,
    active: true,
  };
}

export default function SimpleCatalogAdmin({ title, entityLabel, service, mode = "category" }) {
  const isBrand = mode === "brand";
  const mediaLabel = isBrand ? "Logo thương hiệu" : "Ảnh đại diện danh mục";

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => createEmptyForm(isBrand));
  const [slugTouched, setSlugTouched] = useState(false);
  const [mediaTab, setMediaTab] = useState("upload");
  const [uploadError, setUploadError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(0);
  const fileInputRef = useRef(null);
  const pageSize = 10;

  const parentMap = useMemo(() => {
    const map = {};
    items.forEach((it) => {
      map[it.id] = it.name;
    });
    return map;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return items.filter((item) => {
      const isActive = item.active !== false;
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "hidden" && isActive) return false;
      if (!q) return true;
      return (
        (item.name || "").toLowerCase().includes(q) ||
        (item.slug || "").toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q) ||
        (item.country || "").toLowerCase().includes(q) ||
        (item.websiteUrl || "").toLowerCase().includes(q)
      );
    });
  }, [items, keyword, statusFilter]);

  const totalPages = Math.ceil(filteredItems.length / pageSize);
  const pagedItems = useMemo(
    () => filteredItems.slice(page * pageSize, (page + 1) * pageSize),
    [filteredItems, page]
  );

  useEffect(() => {
    setPage(0);
  }, [keyword, statusFilter]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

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
    setForm(createEmptyForm(isBrand));
    setSlugTouched(false);
    setUploadError("");
    setMediaTab("upload");
    if (fileInputRef.current) fileInputRef.current.value = "";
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

  const handleEdit = (item) => {
    const existingMedia = isBrand ? item.logoUrl || "" : item.imageUrl || "";
    setEditingId(item.id);
    setForm({
      name: item.name || "",
      slug: item.slug || "",
      description: item.description || "",
      mediaUrl: existingMedia,
      parentId: item.parentId ? String(item.parentId) : "",
      country: item.country || "",
      websiteUrl: item.websiteUrl || "",
      sortOrder: item.sortOrder ?? 0,
      active: item.active !== false,
    });
    setSlugTouched(Boolean(item.slug));
    setMediaTab(existingMedia.startsWith("data:") ? "upload" : "url");
    setUploadError("");
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const handleNameChange = (value) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: slugTouched ? prev.slug : toSlug(value),
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setUploadError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP, SVG).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Dung lượng ảnh gốc tối đa 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = String(reader.result || "");
      if (file.type === "image/svg+xml" || rawDataUrl.length < 160000) {
        setForm((prev) => ({ ...prev, mediaUrl: rawDataUrl }));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/webp", 0.82);
        const finalUrl =
          compressed && compressed.startsWith("data:image/webp")
            ? compressed
            : canvas.toDataURL("image/jpeg", 0.82);
        setForm((prev) => ({ ...prev, mediaUrl: finalUrl }));
      };
      img.onerror = () => {
        setUploadError("Không thể xử lý tệp ảnh, vui lòng thử lại.");
      };
      img.src = rawDataUrl;
    };
    reader.onerror = () => {
      setUploadError("Không thể đọc tệp ảnh, vui lòng thử lại.");
    };
    reader.readAsDataURL(file);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const basePayload = {
        name: form.name.trim(),
        slug: (form.slug || toSlug(form.name)).trim() || null,
        description: form.description.trim() || null,
        sortOrder: Number.isFinite(Number(form.sortOrder)) ? Number(form.sortOrder) : 0,
        active: Boolean(form.active),
      };

      const payload = isBrand
        ? {
            ...basePayload,
            logoUrl: form.mediaUrl.trim() || null,
            country: form.country.trim() || null,
            websiteUrl: form.websiteUrl.trim() || null,
          }
        : {
            ...basePayload,
            imageUrl: form.mediaUrl.trim() || null,
            parentId: form.parentId ? Number(form.parentId) : null,
          };

      if (editingId) {
        await service.update(editingId, payload);
        setSuccess(`Cập nhật ${entityLabel} thành công.`);
      } else {
        await service.create(payload);
        setSuccess(`Thêm ${entityLabel} mới thành công.`);
      }
      closeModal();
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
      if (editingId === id) closeModal();
      await loadItems();
    } catch (err) {
      setError(
        extractErrorMessage(err, `Không thể xóa ${entityLabel} (có thể đang được sản phẩm sử dụng).`)
      );
    }
  }

  const parentOptions = items.filter((it) => it.id !== editingId);

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>{title}</h1>
          <p className="ad-dash-sub">
            Dữ liệu trực tiếp từ Product Service (:8081) · Đầy đủ slug, {isBrand ? "logo, xuất xứ, website" : "ảnh, danh mục cha"}, thứ tự và trạng thái
          </p>
        </div>
        <div className="ad-head-actions">
          <span className="ad-mono-tag tabular">{filteredItems.length} {entityLabel}</span>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>Thêm {entityLabel}</span>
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
            placeholder={
              isBrand
                ? "Tìm tên, slug, quốc gia, website..."
                : "Tìm tên, slug hoặc mô tả..."
            }
            style={{ flex: 1, minWidth: 220 }}
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 170 }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hiển thị</option>
            <option value="hidden">Tạm ẩn</option>
          </select>
          {(keyword || statusFilter !== "all") && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setKeyword("");
                setStatusFilter("all");
              }}
            >
              Xóa lọc
            </button>
          )}
        </div>

        {loading ? (
          <div className="ad-empty">Đang tải danh sách {entityLabel}...</div>
        ) : filteredItems.length === 0 ? (
          <div className="ad-empty">
            Không có {entityLabel} phù hợp.{" "}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginLeft: 8 }}
              onClick={openCreateModal}
            >
              + Thêm {entityLabel}
            </button>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 64 }}>ID</th>
                    <th style={{ minWidth: 240 }}>{isBrand ? "Thương hiệu" : "Loại sản phẩm"}</th>
                    <th style={{ minWidth: 160 }}>{isBrand ? "Quốc gia / Website" : "Danh mục cha"}</th>
                    <th style={{ width: 110, textAlign: "center" }}>Số SP</th>
                    <th style={{ width: 84, textAlign: "center" }}>Thứ tự</th>
                    <th style={{ width: 128 }}>Trạng thái</th>
                    <th className="num-col" style={{ width: 148 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedItems.map((item) => {
                    const media = isBrand ? item.logoUrl : item.imageUrl;
                    const isActive = item.active !== false;
                    const initial = (item.name || "?").trim().charAt(0).toUpperCase();
                    return (
                      <tr key={item.id}>
                        <td className="mono-cell">#{item.id}</td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <div
                              style={{
                                width: 44,
                                height: 44,
                                borderRadius: 10,
                                border: "1px solid var(--ad-line)",
                                background: "var(--ad-bg)",
                                overflow: "hidden",
                                display: "grid",
                                placeItems: "center",
                                flexShrink: 0,
                                fontWeight: 600,
                                fontSize: 15,
                                color: "var(--ad-ink-2)",
                              }}
                            >
                              {media ? (
                                <img
                                  src={media}
                                  alt={item.name}
                                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                />
                              ) : (
                                initial
                              )}
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 500, color: "var(--ad-ink)" }}>{item.name}</div>
                              <div className="mono-cell" style={{ fontSize: 11.5, color: "var(--ad-muted)" }}>
                                /{item.slug || toSlug(item.name) || "chua-co-slug"}
                              </div>
                              {item.description && (
                                <div
                                  style={{
                                    fontSize: 12,
                                    color: "var(--ad-ink-2)",
                                    maxWidth: 320,
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                  }}
                                >
                                  {item.description}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          {isBrand ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                              <span style={{ color: "var(--ad-ink)", fontSize: 13 }}>
                                {item.country || "—"}
                              </span>
                              {item.websiteUrl ? (
                                <a
                                  href={item.websiteUrl.startsWith("http") ? item.websiteUrl : `https://${item.websiteUrl}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ fontSize: 12, color: "var(--ad-accent-ink, #4f46e5)" }}
                                >
                                  {item.websiteUrl}
                                </a>
                              ) : (
                                <span style={{ fontSize: 12, color: "var(--ad-muted)" }}>Chưa có website</span>
                              )}
                            </div>
                          ) : item.parentId ? (
                            <span className="ad-mono-tag">
                              {parentMap[item.parentId] || `#${item.parentId}`}
                            </span>
                          ) : (
                            <span style={{ fontSize: 12.5, color: "var(--ad-muted)" }}>Danh mục gốc</span>
                          )}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="ad-mono-tag tabular">{item.productCount ?? 0} SP</span>
                        </td>
                        <td className="mono-cell" style={{ textAlign: "center" }}>
                          {item.sortOrder ?? 0}
                        </td>
                        <td>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              padding: "4px 10px",
                              borderRadius: 999,
                              fontSize: 12,
                              fontWeight: 500,
                              whiteSpace: "nowrap",
                              background: isActive ? "rgba(22, 163, 74, 0.12)" : "rgba(100, 116, 139, 0.14)",
                              color: isActive ? "#15803d" : "#475569",
                            }}
                          >
                            <span
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: "50%",
                                background: isActive ? "#16a34a" : "#64748b",
                              }}
                            />
                            {isActive ? "Hiển thị" : "Tạm ẩn"}
                          </span>
                        </td>
                        <td className="num-col" style={{ whiteSpace: "nowrap" }}>
                          <div className="table-actions">
                            <button
                              type="button"
                              onClick={() => handleEdit(item)}
                              className="btn btn-outline btn-sm"
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="btn btn-danger btn-sm"
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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

      {modalOpen && (
        <div
          className="ad-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? `Cập nhật ${entityLabel} #${editingId}` : `Thêm ${entityLabel}`}
          onClick={closeModal}
        >
          <div className="ad-modal" style={{ width: "min(620px, 100%)" }} onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>{editingId ? `Cập nhật ${entityLabel} #${editingId}` : `Thêm ${entityLabel} mới`}</h2>
              <button type="button" className="ad-modal-close" onClick={closeModal} aria-label="Đóng">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form id="catalogModalForm" onSubmit={handleSubmit} className="ad-modal-body form-stack">
              {error && <div className="alert alert-error">{error}</div>}

              {/* Upload ảnh / logo hoặc dán HTTP URL */}
              <div className="form-group">
                <label>{mediaLabel}</label>
                <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${mediaTab === "upload" ? "btn-primary" : "btn-outline"}`}
                    onClick={() => setMediaTab("upload")}
                  >
                    Tải ảnh từ máy
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${mediaTab === "url" ? "btn-primary" : "btn-outline"}`}
                    onClick={() => setMediaTab("url")}
                  >
                    Dán link HTTP
                  </button>
                  {form.mediaUrl && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ marginLeft: "auto" }}
                      onClick={() => {
                        setForm((p) => ({ ...p, mediaUrl: "" }));
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>

                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div
                    style={{
                      width: 68,
                      height: 68,
                      borderRadius: 12,
                      border: "1px dashed var(--ad-line)",
                      background: "var(--ad-bg)",
                      overflow: "hidden",
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                      color: "var(--ad-muted)",
                      fontSize: 11,
                    }}
                  >
                    {form.mediaUrl ? (
                      <img
                        src={form.mediaUrl}
                        alt="Preview"
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      "Chưa có"
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {mediaTab === "upload" ? (
                      <>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                        />
                        <div style={{ fontSize: 11.5, color: "var(--ad-muted)", marginTop: 4 }}>
                          Hỗ trợ PNG, JPG, WebP, SVG · Tối đa 2MB
                        </div>
                      </>
                    ) : (
                      <input
                        type="url"
                        value={form.mediaUrl.startsWith("data:") ? "" : form.mediaUrl}
                        onChange={(e) => setForm((p) => ({ ...p, mediaUrl: e.target.value }))}
                        placeholder="https://example.com/logo.png"
                      />
                    )}
                    {uploadError && (
                      <div style={{ fontSize: 12, color: "#dc2626", marginTop: 4 }}>{uploadError}</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Tên {entityLabel} *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder={isBrand ? "VD: VÉLOX STUDIO" : "VD: Giày chạy bộ"}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Slug (URL thân thiện)</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm((p) => ({ ...p, slug: e.target.value }));
                    }}
                    placeholder={isBrand ? "velox-studio" : "giay-chay-bo"}
                  />
                </div>
              </div>

              {isBrand ? (
                <div className="ad-form-row-2">
                  <div className="form-group">
                    <label>Quốc gia / Xuất xứ</label>
                    <input
                      type="text"
                      value={form.country}
                      onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                      placeholder="VD: Việt Nam, Nhật Bản, Mỹ..."
                    />
                  </div>
                  <div className="form-group">
                    <label>Website chính thức</label>
                    <input
                      type="text"
                      value={form.websiteUrl}
                      onChange={(e) => setForm((p) => ({ ...p, websiteUrl: e.target.value }))}
                      placeholder="https://veloxstudio.vn"
                    />
                  </div>
                </div>
              ) : (
                <div className="form-group">
                  <label>Danh mục cha (tùy chọn)</label>
                  <select
                    value={form.parentId}
                    onChange={(e) => setForm((p) => ({ ...p, parentId: e.target.value }))}
                  >
                    <option value="">-- Không có (Danh mục gốc) --</option>
                    {parentOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.name} (#{opt.id})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Thứ tự hiển thị</label>
                  <input
                    type="number"
                    min="0"
                    value={form.sortOrder}
                    onChange={(e) => setForm((p) => ({ ...p, sortOrder: e.target.value }))}
                  />
                </div>
                <div className="form-group" style={{ justifyContent: "center" }}>
                  <label>Trạng thái hiển thị</label>
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      cursor: "pointer",
                      fontWeight: 500,
                      marginTop: 6,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
                      style={{ width: 16, height: 16 }}
                    />
                    <span>{form.active ? "Đang hiển thị trên cửa hàng" : "Tạm ẩn"}</span>
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label>Mô tả</label>
                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder={`Nhập mô tả chi tiết cho ${entityLabel}...`}
                />
              </div>
            </form>
            <div className="ad-modal-foot">
              <button type="button" onClick={closeModal} className="btn btn-outline">
                Hủy
              </button>
              <button type="submit" form="catalogModalForm" disabled={saving} className="btn btn-primary">
                {saving ? "Đang lưu..." : editingId ? "Lưu cập nhật" : `Thêm ${entityLabel}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
