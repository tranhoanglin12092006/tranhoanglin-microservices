import { useEffect, useRef, useState } from "react";
import { productService } from "../../services/productService";
import { categoryService } from "../../services/categoryService";
import { brandService } from "../../services/brandService";
import { inventoryService } from "../../services/inventoryService";
import ProductVariantsManager from "../../components/ProductVariantsManager";
import { formatCurrency, parseImageMeta } from "../../components/ProductCard";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import VeloxFitImg from "../../components/velox/VeloxFitImg";

const EMPTY_FORM = {
  name: "",
  price: "",
  origPrice: "",
  salePercent: "",
  quantity: "",
  description: "",
  categoryId: "",
  brandId: "",
  skuCode: "",
  colorName: "",
  purpose: "speed",
  purposeLabel: "Tốc độ",
  weightGrams: "",
  swatchHex: "#161615",
  isNew: false,
  cushionScore: "",
  lightweightScore: "",
  gripScore: "",
  breathabilityScore: "",
  imageMetaJson: "",
  paletteJson: "",
  imageUrlInput: "",
};

const QUICK_SIZES = ["38", "39", "40", "41", "42", "43", "44"];
const DEFAULT_QUICK_SIZES = ["39", "40", "41", "42", "43"];

export default function ProductAdminPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [stockMap, setStockMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imgMode, setImgMode] = useState("upload"); // "upload" | "url"
  const [dragOver, setDragOver] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [gallerySaving, setGallerySaving] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState(DEFAULT_QUICK_SIZES);
  const galleryFileRef = useRef(null);

  const [keyword, setKeyword] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("");
  const [filterBrandId, setFilterBrandId] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const fileInputRef = useRef(null);

  async function loadProducts(targetPage = page) {
    try {
      setLoading(true);
      setError("");
      const [data, invData] = await Promise.all([
        productService.search({
          keyword: keyword.trim() || undefined,
          categoryId: filterCategoryId || undefined,
          brandId: filterBrandId || undefined,
          page: targetPage,
          size: 10,
          sortBy: "id",
          sortDir: "desc",
        }),
        inventoryService.getAll().catch(() => null),
      ]);
      if (Array.isArray(invData)) {
        const nextMap = {};
        invData.forEach((inv) => {
          if (inv?.productId != null) nextMap[inv.productId] = inv;
        });
        setStockMap(nextMap);
      }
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
      // ignore
    }
  }

  useEffect(() => {
    loadMeta();
  }, []);

  useEffect(() => {
    loadProducts(0);
  }, [keyword, filterCategoryId, filterBrandId]);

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
    setImgMode("upload");
    setGallery([]);
    setGalleryUrlInput("");
    setSelectedSizes(DEFAULT_QUICK_SIZES);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (galleryFileRef.current) galleryFileRef.current.value = "";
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

  const loadGallery = async (productId) => {
    try {
      setGalleryLoading(true);
      const list = await productService.getImagesByProductId(productId);
      setGallery(Array.isArray(list) ? list : []);
    } catch {
      setGallery([]);
    } finally {
      setGalleryLoading(false);
    }
  };

  const handleEdit = (p) => {
    const parsedImg = parseImageMeta(p);
    setEditingId(p.id);
    setGalleryUrlInput("");
    loadGallery(p.id);
    setForm({
      name: p.name || "",
      price: p.price ?? "",
      origPrice: p.origPrice ?? "",
      salePercent: p.salePercent ?? "",
      quantity: p.quantity ?? "",
      description: p.description || "",
      categoryId: p.categoryId ?? "",
      brandId: p.brandId ?? "",
      skuCode: p.skuCode || "",
      colorName: p.colorName || "",
      purpose: p.purpose || "speed",
      purposeLabel: p.purposeLabel || "Tốc độ",
      weightGrams: p.weightGrams ?? "",
      swatchHex: p.swatchHex || "#161615",
      isNew: Boolean(p.isNew),
      cushionScore: p.cushionScore ?? "",
      lightweightScore: p.lightweightScore ?? "",
      gripScore: p.gripScore ?? "",
      breathabilityScore: p.breathabilityScore ?? "",
      imageMetaJson: p.imageMetaJson || "",
      paletteJson: p.paletteJson || "",
      imageUrlInput: parsedImg?.type === "direct" ? parsedImg.url : "",
    });
    setImgMode(
      parsedImg?.type === "direct" && /^https?:\/\//i.test(parsedImg.url) ? "url" : "upload"
    );
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const processImageFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Vui lòng chọn đúng định dạng file ảnh (PNG, JPG, WebP...).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Dung lượng ảnh gốc tối đa 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = String(reader.result || "");
      // Nếu là SVG hoặc ảnh nhỏ (< 120KB) thì giữ nguyên
      if (file.type === "image/svg+xml" || rawDataUrl.length < 160000) {
        setForm((prev) => ({
          ...prev,
          imageUrlInput: "",
          imageMetaJson: JSON.stringify({ type: "direct", url: rawDataUrl }),
        }));
        setError("");
        return;
      }
      // Tự động nén và resize về tối đa 1000px để lưu DB nhanh & không vượt max_allowed_packet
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
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/webp", 0.82);
        const finalUrl =
          compressed && compressed.startsWith("data:image/webp")
            ? compressed
            : canvas.toDataURL("image/jpeg", 0.82);
        setForm((prev) => ({
          ...prev,
          imageUrlInput: "",
          imageMetaJson: JSON.stringify({ type: "direct", url: finalUrl }),
        }));
        setError("");
      };
      img.onerror = () => {
        setError("Không thể xử lý file ảnh này, vui lòng chọn ảnh khác.");
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleHttpUrlChange = (url) => {
    const trimmed = url.trim();
    setForm((prev) => ({
      ...prev,
      imageUrlInput: url,
      imageMetaJson: trimmed ? JSON.stringify({ type: "direct", url: trimmed }) : "",
    }));
  };

  const handleClearImage = () => {
    setForm((prev) => ({
      ...prev,
      imageUrlInput: "",
      imageMetaJson: "",
    }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const compressFileToDataUrl = (file, maxDim = 1000) =>
    new Promise((resolve, reject) => {
      if (!file.type.startsWith("image/")) {
        reject(new Error("Chỉ chấp nhận tệp hình ảnh (PNG, JPG, WebP...)."));
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        reject(new Error("Dung lượng ảnh gốc tối đa 5MB."));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const raw = String(reader.result || "");
        if (file.type === "image/svg+xml" || raw.length < 160000) {
          resolve(raw);
          return;
        }
        const img = new Image();
        img.onload = () => {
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
          const webp = canvas.toDataURL("image/webp", 0.82);
          resolve(webp && webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = () => reject(new Error("Không thể xử lý tệp ảnh."));
        img.src = raw;
      };
      reader.onerror = () => reject(new Error("Không thể đọc tệp ảnh."));
      reader.readAsDataURL(file);
    });

  const handleAddGalleryFiles = async (fileList) => {
    if (!editingId || !fileList?.length) return;
    try {
      setGallerySaving(true);
      setError("");
      for (const file of Array.from(fileList)) {
        const dataUrl = await compressFileToDataUrl(file, 1000);
        await productService.createImage({ productId: editingId, imageUrl: dataUrl });
      }
      await loadGallery(editingId);
      setSuccess("Đã thêm ảnh phụ vào product_images.");
    } catch (err) {
      setError(extractErrorMessage(err, err.message || "Không thể tải ảnh phụ lên."));
    } finally {
      setGallerySaving(false);
      if (galleryFileRef.current) galleryFileRef.current.value = "";
    }
  };

  const handleAddGalleryUrl = async () => {
    const clean = galleryUrlInput.trim();
    if (!editingId || !clean) return;
    try {
      setGallerySaving(true);
      setError("");
      await productService.createImage({ productId: editingId, imageUrl: clean });
      setGalleryUrlInput("");
      await loadGallery(editingId);
      setSuccess("Đã thêm link ảnh phụ vào product_images.");
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể lưu link ảnh phụ."));
    } finally {
      setGallerySaving(false);
    }
  };

  const handleDeleteGalleryImage = async (imgId) => {
    if (!editingId) return;
    try {
      setGallerySaving(true);
      setError("");
      await productService.removeImage(imgId);
      await loadGallery(editingId);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa ảnh phụ."));
    } finally {
      setGallerySaving(false);
    }
  };

  const previewShoe = parseImageMeta({
    name: form.name || "Xem trước",
    colorName: form.colorName,
    imageMetaJson: form.imageMetaJson,
  });

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      price: form.price === "" ? null : Number(form.price),
      origPrice: form.origPrice === "" ? null : Number(form.origPrice),
      salePercent: form.salePercent === "" ? null : Number(form.salePercent),
      quantity: form.quantity === "" ? null : Number(form.quantity),
      description: form.description,
      categoryId: form.categoryId === "" ? null : Number(form.categoryId),
      brandId: form.brandId === "" ? null : Number(form.brandId),
      skuCode: form.skuCode.trim() || null,
      colorName: form.colorName.trim() || null,
      purpose: form.purpose || null,
      purposeLabel: form.purpose === "long" ? "Đường dài" : "Tốc độ",
      weightGrams: form.weightGrams === "" ? null : Number(form.weightGrams),
      swatchHex: form.swatchHex || null,
      isNew: Boolean(form.isNew),
      cushionScore: form.cushionScore === "" ? null : Number(form.cushionScore),
      lightweightScore: form.lightweightScore === "" ? null : Number(form.lightweightScore),
      gripScore: form.gripScore === "" ? null : Number(form.gripScore),
      breathabilityScore: form.breathabilityScore === "" ? null : Number(form.breathabilityScore),
      imageMetaJson: form.imageMetaJson || null,
      paletteJson: form.paletteJson || null,
    };

    try {
      setSaving(true);
      setError("");
      setSuccess("");
      if (editingId) {
        await productService.update(editingId, payload);
        setSuccess(`Cập nhật sản phẩm #${editingId} thành công.`);
      } else {
        const created = await productService.create(payload);
        // Tự động tạo bản ghi tồn kho tổng bên inventory-service (:8084)
        let invSynced = false;
        let variantsCreated = 0;
        if (created?.id) {
          const totalQty = Math.max(0, Number(payload.quantity || 0));
          try {
            await inventoryService.create({
              productId: created.id,
              stockQuantity: totalQty,
              reservedQuantity: 0,
              minThreshold: 5,
            });
            invSynced = true;
          } catch {
            invSynced = false;
          }

          // Tự động tạo các biến thể size (product_variants) & chia đều tồn kho từ quantity
          if (selectedSizes.length > 0) {
            const baseQty = Math.floor(totalQty / selectedSizes.length);
            const rem = totalQty % selectedSizes.length;
            for (let i = 0; i < selectedSizes.length; i++) {
              const sz = selectedSizes[i];
              const szQty = baseQty + (i < rem ? 1 : 0);
              try {
                await productService.createVariant(created.id, {
                  size: sz,
                  color: form.colorName.trim() || undefined,
                  colorHex: form.swatchHex || undefined,
                  stockQuantity: szQty,
                  active: true,
                });
                variantsCreated += 1;
              } catch {
                // bỏ qua nếu trùng hoặc lỗi đơn lẻ
              }
            }
          }
        }
        setSuccess(
          invSynced
            ? `Thêm sản phẩm mới (#${created.id})${variantsCreated > 0 ? `, tạo ${variantsCreated} size` : ""} & đồng bộ tồn kho thành công.`
            : `Thêm sản phẩm mới (#${created.id})${variantsCreated > 0 ? ` (${variantsCreated} size)` : ""} thành công (chưa đồng bộ được Inventory Service :8084).`
        );
      }
      closeModal();
      await loadProducts(editingId ? page : 0);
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
      if (editingId === id) closeModal();
      await loadProducts(page);
    } catch (err) {
      setError(extractErrorMessage(err, "Không thể xóa sản phẩm."));
    }
  }

  return (
    <div>
      {/* Header gọn, nút Thêm sản phẩm nổi bật bên phải */}
      <div className="admin-header">
        <div>
          <h1>Quản lý sản phẩm</h1>
          <p className="ad-dash-sub">
            Dữ liệu trực tiếp từ Product Service (:8081) · Hiển thị toàn chiều rộng
          </p>
        </div>
        <div className="ad-head-actions">
          <span className="ad-mono-tag tabular">{totalElements} sản phẩm</span>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>Thêm sản phẩm</span>
          </button>
        </div>
      </div>

      {error && !modalOpen && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Bảng danh sách sản phẩm FULL-WIDTH */}
      <section className="admin-card">
        <div className="admin-toolbar">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo tên, mô tả..."
            style={{ flex: 1, minWidth: 220 }}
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
          {(keyword || filterCategoryId || filterBrandId) && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setKeyword("");
                setFilterCategoryId("");
                setFilterBrandId("");
              }}
            >
              Xóa lọc
            </button>
          )}
        </div>

        {loading ? (
          <div className="ad-empty">Đang tải danh sách sản phẩm...</div>
        ) : products.length === 0 ? (
          <div className="ad-empty">
            Chưa có sản phẩm phù hợp.{" "}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginLeft: 8 }}
              onClick={openCreateModal}
            >
              + Thêm sản phẩm đầu tiên
            </button>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Mã SKU</th>
                    <th>Danh mục</th>
                    <th>Thương hiệu</th>
                    <th>Trọng lượng</th>
                    <th className="num-col">Giá bán</th>
                    <th>Tồn kho</th>
                    <th className="num-col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const imgShoe = parseImageMeta(p);
                    const inv = stockMap[p.id];
                    const qty = inv
                      ? Number(
                          inv.availableQuantity ??
                            Math.max(0, Number(inv.stockQuantity || 0) - Number(inv.reservedQuantity || 0))
                        )
                      : Number(p.quantity ?? 0);
                    const reservedQty = inv ? Number(inv.reservedQuantity || 0) : 0;
                    const stockQty = inv ? Number(inv.stockQuantity || 0) : qty;
                    const qtyCls = qty <= 0 ? "out" : qty <= 5 ? "low" : "";
                    const hasSale = Number(p.salePercent || 0) > 0;
                    return (
                      <tr key={p.id}>
                        <td>
                          <div className="ad-prod-cell">
                            <div className="ad-stock-thumb" style={{ width: 64, height: 48 }}>
                              {imgShoe ? (
                                <VeloxFitImg
                                  shoe={imgShoe}
                                  width={imgShoe.type === "sheet" ? 1600 : 420}
                                  sharedBoxAr={imgShoe.type === "direct" ? null : 1.333}
                                />
                              ) : (
                                <span style={{ fontSize: 10, color: "var(--ad-muted)" }}>N/A</span>
                              )}
                            </div>
                            <div>
                              <div className="ad-prod-title">
                                {p.name}{" "}
                                {hasSale && (
                                  <span className="ad-tag-pill sale" style={{ marginLeft: 4 }}>
                                    -{p.salePercent}%
                                  </span>
                                )}
                                {p.isNew && (
                                  <span className="ad-tag-pill" style={{ marginLeft: 4 }}>
                                    Mới
                                  </span>
                                )}
                              </div>
                              <div className="ad-prod-meta">
                                {p.swatchHex && (
                                  <span
                                    className="ad-dot"
                                    style={{
                                      background: p.swatchHex,
                                      border: "1px solid rgba(0,0,0,0.15)",
                                    }}
                                  />
                                )}
                                <span>{p.colorName || "Tiêu chuẩn"}</span>
                                {p.purposeLabel && <span>· {p.purposeLabel}</span>}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="mono-cell">{p.skuCode || `#${p.id}`}</td>
                        <td><span className="ad-tag-pill">{p.categoryName}</span></td>
                        <td><span className="ad-tag-pill">{p.brandName}</span></td>
                        <td className="mono-cell">{p.weightGrams ? `${p.weightGrams}g` : "—"}</td>
                        <td className="num-col" style={{ fontFamily: "var(--ad-mono)", whiteSpace: "nowrap" }}>
                          <div style={{ fontWeight: 500, color: "var(--ad-ink)" }}>
                            {formatCurrency(p.price)}
                          </div>
                          {hasSale && p.origPrice && (
                            <div
                              style={{
                                fontSize: 11,
                                color: "var(--ad-muted)",
                                textDecoration: "line-through",
                              }}
                            >
                              {formatCurrency(p.origPrice)}
                            </div>
                          )}
                        </td>
                        <td>
                          <span className={`ad-qty-pill ${qtyCls}`}>
                            {qty <= 0 ? "Hết hàng" : `Còn ${qty}`}
                          </span>
                          {reservedQty > 0 && (
                            <div style={{ fontSize: 10.5, color: "var(--ad-muted)", marginTop: 3, whiteSpace: "nowrap" }}>
                              Kho: {stockQty} · Giữ: {reservedQty}
                            </div>
                          )}
                        </td>
                        <td className="num-col" style={{ whiteSpace: "nowrap" }}>
                          <div className="table-actions">
                            <button
                              type="button"
                              onClick={() => handleEdit(p)}
                              className="btn btn-outline btn-sm"
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(p.id)}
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

      {/* Modal Thêm / Cập nhật sản phẩm */}
      {modalOpen && (
        <div
          className="ad-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? `Cập nhật sản phẩm #${editingId}` : "Thêm sản phẩm mới"}
          onClick={closeModal}
        >
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-head">
              <h2>{editingId ? `Cập nhật sản phẩm #${editingId}` : "Thêm sản phẩm mới"}</h2>
              <button
                type="button"
                className="ad-modal-close"
                onClick={closeModal}
                aria-label="Đóng"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form id="productModalForm" onSubmit={handleSubmit} className="ad-modal-body form-stack">
              {error && <div className="alert alert-error">{error}</div>}

              {/* Upload ảnh / Link HTTP */}
              <div className="form-group">
                <label>Hình ảnh sản phẩm</label>
                <div className="ad-img-mode-tabs">
                  <button
                    type="button"
                    className={`ad-img-mode-btn${imgMode === "upload" ? " active" : ""}`}
                    onClick={() => setImgMode("upload")}
                  >
                    Tải ảnh từ máy
                  </button>
                  <button
                    type="button"
                    className={`ad-img-mode-btn${imgMode === "url" ? " active" : ""}`}
                    onClick={() => setImgMode("url")}
                  >
                    Dán link HTTP
                  </button>
                </div>

                {imgMode === "upload" ? (
                  <div
                    className={`ad-upload-zone${dragOver ? " dragover" : ""}`}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      processImageFile(e.dataTransfer.files?.[0]);
                    }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    <span>Kéo thả hoặc bấm chọn ảnh</span>
                    <small>PNG, JPG, WebP · Tối đa 2MB</small>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) => processImageFile(e.target.files?.[0])}
                    />
                  </div>
                ) : (
                  <input
                    type="url"
                    value={form.imageUrlInput}
                    onChange={(e) => handleHttpUrlChange(e.target.value)}
                    placeholder="https://example.com/giay-chay-bo.png"
                  />
                )}

                {previewShoe && (
                  <div className="ad-img-preview-box" style={{ height: 148 }}>
                    {previewShoe.type === "direct" ? (
                      <img src={previewShoe.url} alt="Xem trước ảnh sản phẩm" />
                    ) : (
                      <div style={{ width: 170, height: 120, position: "relative" }}>
                        <VeloxFitImg
                          shoe={previewShoe}
                          width={previewShoe.type === "sheet" ? 1600 : 420}
                          sharedBoxAr={1.416}
                        />
                      </div>
                    )}
                    <button type="button" className="ad-img-clear" onClick={handleClearImage}>
                      Xóa ảnh
                    </button>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Tên sản phẩm</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="VD: Aero Drift"
                  required
                />
              </div>

              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Mã SKU</label>
                  <input
                    type="text"
                    value={form.skuCode}
                    onChange={(e) => setForm((p) => ({ ...p, skuCode: e.target.value }))}
                    placeholder="VD: VLX-13"
                  />
                </div>
                <div className="form-group">
                  <label>Màu sắc &amp; mã màu</label>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input
                      type="text"
                      value={form.colorName}
                      onChange={(e) => setForm((p) => ({ ...p, colorName: e.target.value }))}
                      placeholder="VD: Kem, Đỏ Crimson, Lửa Hồng..."
                      style={{ flex: 1 }}
                    />
                    <input
                      type="color"
                      value={form.swatchHex || "#161615"}
                      onChange={(e) => setForm((p) => ({ ...p, swatchHex: e.target.value }))}
                      title="Chọn mã màu hiển thị"
                      style={{
                        width: 40,
                        height: 38,
                        padding: 2,
                        borderRadius: 8,
                        border: "1px solid var(--ad-line-strong, #d4d4d8)",
                        background: "#fff",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Giá bán (VNĐ)</label>
                  <input
                    type="number"
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="2990000"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Giá gốc (tùy chọn)</label>
                  <input
                    type="number"
                    value={form.origPrice}
                    onChange={(e) => setForm((p) => ({ ...p, origPrice: e.target.value }))}
                    placeholder="3790000"
                  />
                </div>
              </div>

              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Số lượng tồn</label>
                  <input
                    type="number"
                    value={form.quantity}
                    onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                    placeholder="15"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Trọng lượng (g)</label>
                  <input
                    type="number"
                    value={form.weightGrams}
                    onChange={(e) => setForm((p) => ({ ...p, weightGrams: e.target.value }))}
                    placeholder="215"
                  />
                </div>
              </div>

              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Loại sản phẩm</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                    required
                  >
                    <option value="">-- Chọn loại --</option>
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
                    required
                  >
                    <option value="">-- Chọn hãng --</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="ad-form-row-2">
                <div className="form-group">
                  <label>Giảm giá (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.salePercent}
                    onChange={(e) => setForm((p) => ({ ...p, salePercent: e.target.value }))}
                    placeholder="0"
                  />
                </div>
                <div className="form-group">
                  <label>Mục đích</label>
                  <select
                    value={form.purpose}
                    onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
                  >
                    <option value="speed">Tốc độ</option>
                    <option value="long">Đường dài</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Mô tả</label>
                <textarea
                  rows="2"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Mô tả chi tiết sản phẩm..."
                />
              </div>

              {/* Quản lý nhiều ảnh phụ (product_images) */}
              <div
                style={{
                  border: "1px solid var(--ad-line)",
                  borderRadius: 10,
                  padding: "10px 12px",
                  background: "var(--ad-bg)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--ad-ink)" }}>
                    Bộ sưu tập ảnh phụ (<code>product_images</code>)
                  </span>
                  {editingId && (
                    <span style={{ fontSize: 11.5, color: "var(--ad-muted)" }}>
                      {gallery.length} ảnh
                    </span>
                  )}
                </div>

                {!editingId ? (
                  <small style={{ fontSize: 11.5, color: "var(--ad-muted)" }}>
                    Lưu sản phẩm mới trước, sau đó bấm <strong>Sửa</strong> để tải lên nhiều ảnh phụ (hiển thị dạng gallery ở trang chi tiết).
                  </small>
                ) : (
                  <>
                    {galleryLoading ? (
                      <small style={{ fontSize: 12, color: "var(--ad-muted)" }}>Đang tải danh sách ảnh phụ...</small>
                    ) : gallery.length > 0 ? (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        {gallery.map((img) => (
                          <div
                            key={img.id}
                            style={{
                              position: "relative",
                              width: 72,
                              height: 58,
                              borderRadius: 8,
                              overflow: "hidden",
                              border: "1px solid var(--ad-line)",
                              background: "#fff",
                            }}
                          >
                            <img
                              src={img.imageUrl}
                              alt={`Ảnh phụ #${img.id}`}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                            <button
                              type="button"
                              disabled={gallerySaving}
                              onClick={() => handleDeleteGalleryImage(img.id)}
                              title="Xóa ảnh này"
                              style={{
                                position: "absolute",
                                top: 3,
                                right: 3,
                                width: 20,
                                height: 20,
                                borderRadius: "50%",
                                border: "none",
                                background: "rgba(22,22,21,0.78)",
                                color: "#fff",
                                fontSize: 12,
                                lineHeight: 1,
                                cursor: "pointer",
                                display: "grid",
                                placeItems: "center",
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <small style={{ fontSize: 11.5, color: "var(--ad-muted)" }}>
                        Chưa có ảnh phụ nào cho sản phẩm này.
                      </small>
                    )}

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <input
                        type="url"
                        value={galleryUrlInput}
                        onChange={(e) => setGalleryUrlInput(e.target.value)}
                        placeholder="Dán link HTTP ảnh phụ..."
                        style={{ flex: 1, minWidth: 160 }}
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={gallerySaving || !galleryUrlInput.trim()}
                        onClick={handleAddGalleryUrl}
                      >
                        + Thêm link
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={gallerySaving}
                        onClick={() => galleryFileRef.current?.click()}
                      >
                        {gallerySaving ? "Đang tải..." : "+ Tải nhiều ảnh"}
                      </button>
                      <input
                        ref={galleryFileRef}
                        type="file"
                        accept="image/*"
                        multiple
                        style={{ display: "none" }}
                        onChange={(e) => handleAddGalleryFiles(e.target.files)}
                      />
                    </div>
                  </>
                )}
              </div>

              {editingId ? (
                <ProductVariantsManager
                  productId={editingId}
                  onTotalChanged={() => loadProducts(page)}
                />
              ) : (
                <div
                  style={{
                    marginTop: 14,
                    padding: "12px 14px",
                    borderRadius: 10,
                    border: "1px solid var(--ad-line)",
                    background: "var(--ad-bg)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--ad-ink)" }}>
                      Tạo nhanh Size EU (<code>product_variants</code>)
                    </span>
                    <span style={{ fontSize: 11.5, color: "var(--ad-muted)" }}>
                      Đã chọn {selectedSizes.length} size · Tự chia đều tồn kho
                    </span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {QUICK_SIZES.map((sz) => {
                      const active = selectedSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setSelectedSizes((prev) =>
                              prev.includes(sz) ? prev.filter((x) => x !== sz) : [...prev, sz].sort()
                            )
                          }
                          style={{
                            minWidth: 44,
                            height: 32,
                            padding: "0 10px",
                            borderRadius: 8,
                            border: active ? "1.5px solid #111111" : "1px solid var(--ad-line-strong)",
                            background: active ? "#111111" : "#ffffff",
                            color: active ? "#ffffff" : "var(--ad-ink)",
                            fontWeight: 600,
                            fontSize: 12.5,
                            cursor: "pointer",
                          }}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <details
                style={{
                  border: "1px solid var(--ad-line)",
                  borderRadius: 10,
                  padding: "10px 12px",
                  background: "var(--ad-bg)",
                }}
                open={
                  form.cushionScore !== "" ||
                  form.lightweightScore !== "" ||
                  form.gripScore !== "" ||
                  form.breathabilityScore !== ""
                }
              >
                <summary
                  style={{
                    cursor: "pointer",
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: "var(--ad-ink)",
                    userSelect: "none",
                  }}
                >
                  Chỉ số hiệu năng (tùy chọn, 0–100%)
                </summary>
                <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 10 }}>
                  <div className="ad-form-row-2">
                    <div className="form-group">
                      <label>Độ êm (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={form.cushionScore}
                        onChange={(e) => setForm((p) => ({ ...p, cushionScore: e.target.value }))}
                        placeholder="VD: 93"
                      />
                    </div>
                    <div className="form-group">
                      <label>Độ nhẹ (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={form.lightweightScore}
                        onChange={(e) => setForm((p) => ({ ...p, lightweightScore: e.target.value }))}
                        placeholder="VD: 95"
                      />
                    </div>
                  </div>
                  <div className="ad-form-row-2">
                    <div className="form-group">
                      <label>Độ bám (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={form.gripScore}
                        onChange={(e) => setForm((p) => ({ ...p, gripScore: e.target.value }))}
                        placeholder="VD: 91"
                      />
                    </div>
                    <div className="form-group">
                      <label>Thoáng khí (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={form.breathabilityScore}
                        onChange={(e) => setForm((p) => ({ ...p, breathabilityScore: e.target.value }))}
                        placeholder="VD: 96"
                      />
                    </div>
                  </div>
                  <small style={{ fontSize: 11.5, color: "var(--ad-muted)" }}>
                    Để trống nếu sản phẩm không phải giày (khối chỉ số sẽ tự ẩn trên trang chi tiết).
                  </small>
                </div>
              </details>

              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 12.5,
                  color: "var(--ad-ink-2)",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={form.isNew}
                  onChange={(e) => setForm((p) => ({ ...p, isNew: e.target.checked }))}
                />
                Gắn nhãn “Mới ra mắt”
              </label>
            </form>

            <div className="ad-modal-foot">
              <button type="button" onClick={closeModal} className="btn btn-outline">
                Hủy
              </button>
              <button type="submit" form="productModalForm" disabled={saving} className="btn btn-primary">
                {saving ? "Đang lưu..." : editingId ? "Lưu cập nhật" : "Thêm sản phẩm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
