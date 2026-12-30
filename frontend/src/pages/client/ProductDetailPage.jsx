import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { productService } from "../../services/productService";
import ProductCard, {
  formatCurrency,
  parseImageMeta,
  parseProductPalette,
} from "../../components/ProductCard";
import VeloxFitImg from "../../components/velox/VeloxFitImg";
import VeloxIcon from "../../components/velox/VeloxIcons";
import ProductReviewsSection from "../../components/ProductReviewsSection";
import { readStoredUser } from "../../components/velox/VeloxAuthModal";
import { loadWishlist, toggleWishlistItem } from "../../utils/wishlistStorage";

export default function ProductDetailPage({ onAddToCart }) {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [product, setProduct] = useState(null);
  const [productImages, setProductImages] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [qty, setQty] = useState(() => {
    const raw = Number(searchParams.get("qty"));
    return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
  });

  const updateUrlParams = (nextSize, nextQty, nextColor) => {
    const params = new URLSearchParams(searchParams);
    if (nextColor != null && String(nextColor).trim() !== "") {
      params.set("color", String(nextColor));
    }
    if (nextSize != null && String(nextSize).trim() !== "") {
      params.set("size", String(nextSize));
    }
    if (nextQty != null && Number(nextQty) >= 1) {
      params.set("qty", String(Math.floor(Number(nextQty))));
    }
    setSearchParams(params, { replace: true });
  };
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addedMsg, setAddedMsg] = useState("");
  const [wished, setWished] = useState(false);
  const [variants, setVariants] = useState([]);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedVariant, setSelectedVariant] = useState(null);

  // Gom nhóm các màu sắc RIÊNG của chính sản phẩm này từ bảng product_variants
  const variantColors = useMemo(() => {
    const map = new Map();
    for (const v of variants) {
      const name = String(v.color || product?.colorName || "Mặc định").trim();
      const key = name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name,
          hex: v.colorHex || product?.swatchHex || "#111827",
          totalStock: 0,
        });
      }
      map.get(key).totalStock += Math.max(0, Number(v.stockQuantity || 0));
    }
    return Array.from(map.values());
  }, [variants, product]);

  // Danh sách size ứng với màu sắc đang chọn (không nhảy sang sản phẩm khác)
  const visibleVariants = useMemo(() => {
    if (!selectedColor) return variants;
    const filtered = variants.filter(
      (v) => String(v.color || product?.colorName || "Mặc định").trim().toLowerCase() === selectedColor.trim().toLowerCase()
    );
    return filtered.length > 0 ? filtered : variants;
  }, [variants, selectedColor, product]);

  useEffect(() => {
    let active = true;
    productService
      .getVariants(id)
      .then((list) => {
        if (!active) return;
        const arr = Array.isArray(list) ? list : [];
        setVariants(arr);
        const urlColor = searchParams.get("color");
        const urlSize = searchParams.get("size");
        const firstColor =
          (urlColor && arr.find((v) => String(v.color || "").trim().toLowerCase() === urlColor.trim().toLowerCase())?.color) ||
          arr[0]?.color ||
          "";
        setSelectedColor(firstColor);

        const pool = firstColor
          ? arr.filter((v) => String(v.color || "").trim().toLowerCase() === firstColor.trim().toLowerCase())
          : arr;
        const matchedFromUrl = urlSize
          ? pool.find((v) => String(v.size) === String(urlSize))
          : null;
        const chosen =
          matchedFromUrl ||
          pool.find((v) => Number(v.stockQuantity || 0) > 0) ||
          pool[0] ||
          arr[0] ||
          null;
        setSelectedVariant(chosen);
        if (chosen && (!matchedFromUrl || (firstColor && !urlColor))) {
          const curQty = Math.max(1, Number(searchParams.get("qty") || 1));
          updateUrlParams(chosen.size, curQty, chosen.color || firstColor);
        }
      })
      .catch(() => {
        if (active) {
          setVariants([]);
          setSelectedColor("");
          setSelectedVariant(null);
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    const syncWish = () => {
      const list = loadWishlist(readStoredUser());
      setWished(list.some((it) => Number(it.id) === Number(id)));
    };
    syncWish();
    window.addEventListener("velox-wish-change", syncWish);
    window.addEventListener("velox-auth-change", syncWish);
    return () => {
      window.removeEventListener("velox-wish-change", syncWish);
      window.removeEventListener("velox-auth-change", syncWish);
    };
  }, [id]);

  useEffect(() => {
    let mounted = true;
    async function loadDetail() {
      try {
        setLoading(true);
        setError("");
        setActiveIdx(0);
        setQty(1);
        window.scrollTo({ top: 0, behavior: "smooth" });

        const [detailData, imagesData, allProductsData] = await Promise.all([
          productService.getById(id),
          productService.getImagesByProductId(id).catch(() => []),
          productService.getAll().catch(() => []),
        ]);

        if (!mounted) return;
        setProduct(detailData);
        setProductImages(Array.isArray(imagesData) ? imagesData : []);

        if (Array.isArray(allProductsData) && detailData) {
          // Chỉ lấy sản phẩm cùng danh mục (không bù từ danh mục khác)
          const sameCategory = allProductsData.filter(
            (p) =>
              Number(p.id) !== Number(detailData.id) &&
              Number(p.categoryId) === Number(detailData.categoryId)
          );
          setRelatedProducts(sameCategory.slice(0, 4));
        } else {
          setRelatedProducts([]);
        }
      } catch (err) {
        if (mounted) {
          setError(err.response?.data?.message || "Không tìm thấy sản phẩm.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadDetail();
    return () => {
      mounted = false;
    };
  }, [id]);

  const imgShoe = useMemo(() => (product ? parseImageMeta(product) : null), [product]);
  const palette = useMemo(() => (product ? parseProductPalette(product) : null), [product]);

  // Tổng hợp danh sách ảnh: ảnh chính đã cắt từ imageMetaJson + các ảnh phụ từ bảng product_images
  const gallery = useMemo(() => {
    const items = [];
    const seenUrls = new Set();

    if (imgShoe) {
      items.push({
        key: "main-fit",
        kind: "fit",
        shoe: imgShoe,
        alt: product?.name || "Sản phẩm",
      });
      if (imgShoe.url) seenUrls.add(imgShoe.url);
    }

    productImages.forEach((img) => {
      const url = img?.imageUrl?.trim();
      if (!url) return;
      // Tránh lặp lại đúng tấm sprite-sheet hoặc URL ảnh chính
      if (seenUrls.has(url)) return;
      seenUrls.add(url);
      items.push({
        key: `db-img-${img.id}`,
        kind: "url",
        url,
        alt: `${product?.name || "Sản phẩm"} - ảnh ${items.length + 1}`,
      });
    });

    return items;
  }, [imgShoe, productImages, product]);

  const safeActiveIdx = Math.min(activeIdx, Math.max(0, gallery.length - 1));
  const currentSlide = gallery[safeActiveIdx] || null;

  if (loading) return <div className="state-box">Đang tải chi tiết sản phẩm...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!product) return null;

  const qtyAvailable = Number(product.quantity ?? 0);
  const isOut = qtyAvailable <= 0;
  const isLow = !isOut && qtyAvailable <= 5;
  const hasSale = Number(product.salePercent || 0) > 0;

  const perfScores = [
    { label: "Độ êm", value: product.cushionScore },
    { label: "Độ nhẹ", value: product.lightweightScore },
    { label: "Độ bám", value: product.gripScore },
    { label: "Thoáng khí", value: product.breathabilityScore },
  ].filter((s) => s.value != null);

  const handleAdd = () => {
    if (isOut) return;
    const chosenSize = selectedVariant?.size || searchParams.get("size") || undefined;
    const chosenColor = selectedVariant?.color || selectedColor || product.colorName || undefined;
    const addedOk = onAddToCart(
      { ...product, size: chosenSize, color: chosenColor, colorName: chosenColor || product.colorName },
      Math.max(1, Number(qty) || 1)
    );
    if (addedOk === false) return;
    setAddedMsg("Đã thêm vào giỏ hàng!");
    setTimeout(() => setAddedMsg(""), 2200);
  };

  const stepSlide = (dir) => {
    if (gallery.length <= 1) return;
    setActiveIdx((prev) => (prev + dir + gallery.length) % gallery.length);
  };

  return (
    <div className="pd-page">
      <div className="pd-topbar">
        <Link to="/products" className="btn btn-outline btn-sm">
          &larr; Quay lại danh sách
        </Link>
        <nav className="pd-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Trang chủ</Link>
          <span>/</span>
          <Link to="/products">Sản phẩm</Link>
          <span>/</span>
          <strong>{product.name}</strong>
        </nav>
      </div>

      <section
        className="pd-card"
        style={{
          "--item-accent-light": palette?.accentInk || "var(--ink)",
          "--item-accent-dark": palette?.darkAccent || "var(--ink)",
          "--item-swatch": product.swatchHex || palette?.swatch || "var(--ink)",
        }}
      >
        {/* Cột trái: Ảnh chính + Gallery thumbnail từ product_images */}
        <div className="pd-gallery">
          <div
            className="pd-stage"
            style={{
              background: palette?.stageWell || palette?.stageBg || "var(--surface-raised)",
            }}
          >
            {hasSale ? (
              <span className="p-tag sale pd-badge">-{product.salePercent}%</span>
            ) : product.isNew ? (
              <span className="p-tag pd-badge">Mới</span>
            ) : null}

            {currentSlide ? (
              currentSlide.kind === "fit" && currentSlide.shoe.type !== "direct" ? (
                <div className="pd-fit-wrap">
                  <VeloxFitImg
                    shoe={currentSlide.shoe}
                    width={currentSlide.shoe.type === "sheet" ? 3504 : 1600}
                  />
                </div>
              ) : (
                <img
                  src={currentSlide.kind === "fit" ? currentSlide.shoe.url : currentSlide.url}
                  alt={currentSlide.alt}
                  className="pd-direct-img"
                />
              )
            ) : (
              <div className="pd-placeholder">
                <svg
                  width="64"
                  height="64"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="18" height="14" x="3" y="4" rx="2" />
                  <path d="M2 20h20" />
                </svg>
                <span>Chưa có hình ảnh</span>
              </div>
            )}

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  className="pd-stage-arrow prev"
                  onClick={() => stepSlide(-1)}
                  aria-label="Ảnh trước"
                >
                  <VeloxIcon name="chev-left" />
                </button>
                <button
                  type="button"
                  className="pd-stage-arrow next"
                  onClick={() => stepSlide(1)}
                  aria-label="Ảnh tiếp theo"
                >
                  <VeloxIcon name="chev-right" />
                </button>
                <span className="pd-counter mono">
                  {safeActiveIdx + 1} / {gallery.length}
                </span>
              </>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="pd-thumbs" role="tablist" aria-label="Bộ sưu tập ảnh sản phẩm">
              {gallery.map((item, idx) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeActiveIdx}
                  className={`pd-thumb-btn${idx === safeActiveIdx ? " active" : ""}`}
                  onClick={() => setActiveIdx(idx)}
                >
                  {item.kind === "fit" ? (
                    <div className="pd-thumb-fit">
                      <VeloxFitImg shoe={item.shoe} width={item.shoe.type === "sheet" ? 1200 : 420} />
                    </div>
                  ) : (
                    <img src={item.url} alt={item.alt} className="pd-thumb-img" />
                  )}
                </button>
              ))}
            </div>
          )}

          {productImages.length > 0 && (
            <p className="pd-gallery-note">
              Đã đồng bộ {gallery.length} hình ảnh từ bảng <code>product_images</code> &amp; dữ liệu sản phẩm.
            </p>
          )}
        </div>

        {/* Cột phải: Thông tin chi tiết */}
        <div className="pd-info">
          <div className="pd-meta-row">
            <span className="pd-meta-text">
              {product.categoryName || "Danh mục"} &middot; {product.brandName || "VÉLOX STUDIO"}
            </span>
            {product.skuCode && <span className="pd-sku mono">{product.skuCode}</span>}
          </div>

          <h1 className="pd-title">{product.name}</h1>

          {(product.colorName || product.weightGrams || product.purposeLabel) && (
            <div className="pd-spec-chips">
              {product.colorName && (
                <span className="pd-chip">
                  <span
                    className="p-dot"
                    style={{ background: product.swatchHex || palette?.swatch || "var(--ink)" }}
                  />
                  {product.colorName}
                </span>
              )}
              {product.purposeLabel && <span className="pd-chip">{product.purposeLabel}</span>}
              {product.weightGrams && <span className="pd-chip mono">{product.weightGrams}g</span>}
            </div>
          )}

          <div className="pd-price-wrap">
            <span className={`pd-price${hasSale ? " is-sale" : ""}`}>
              {formatCurrency(product.price)}
            </span>
            {hasSale && product.origPrice && (
              <span className="pd-orig">{formatCurrency(product.origPrice)}</span>
            )}
          </div>

          <p className="pd-desc">
            {product.description || "Sản phẩm chính hãng phân phối bởi VÉLOX STUDIO."}
          </p>

          <div className="pd-stock">
            <span className={`p-stock-dot${selectedVariant ? (Number(selectedVariant.stockQuantity || 0) <= 2 ? " low" : "") : (isLow || isOut ? " low" : "")}`} />
            <span>
              {selectedVariant
                ? Number(selectedVariant.stockQuantity || 0) <= 0
                  ? `${selectedVariant.color || selectedColor ? `Màu ${selectedVariant.color || selectedColor} · ` : ""}Size ${selectedVariant.size} · Tạm hết hàng`
                  : `${selectedVariant.color || selectedColor ? `Màu ${selectedVariant.color || selectedColor} · ` : ""}Size ${selectedVariant.size} · Kho còn ${selectedVariant.stockQuantity} sản phẩm`
                : isOut
                ? "Tạm hết hàng"
                : isLow
                ? `Sắp hết (còn ${qtyAvailable} sp)`
                : `Kho còn ${qtyAvailable} sản phẩm`}
            </span>
          </div>

          {variantColors.length > 0 && (
            <div style={{ margin: "14px 0 6px" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink, #111827)", marginBottom: 8 }}>
                Màu sắc <span style={{ fontWeight: 400, color: "var(--ink-muted, #64748b)" }}>(thuộc sản phẩm này · từ <code>product_variants</code>)</span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {variantColors.map((col) => {
                  const isActive = (selectedColor || variantColors[0]?.name || "").trim().toLowerCase() === col.name.trim().toLowerCase();
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => {
                        setSelectedColor(col.name);
                        const matching = variants.filter(
                          (v) => String(v.color || product?.colorName || "Mặc định").trim().toLowerCase() === col.name.trim().toLowerCase()
                        );
                        const nextVar =
                          matching.find((v) => v.size === selectedVariant?.size && Number(v.stockQuantity || 0) > 0) ||
                          matching.find((v) => Number(v.stockQuantity || 0) > 0) ||
                          matching[0] ||
                          null;
                        if (nextVar) {
                          setSelectedVariant(nextVar);
                          updateUrlParams(nextVar.size, qty, col.name);
                        } else {
                          updateUrlParams(selectedVariant?.size, qty, col.name);
                        }
                      }}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "7px 12px",
                        borderRadius: 8,
                        border: isActive ? "1.5px solid #e11d48" : "1px solid #d4d4d8",
                        background: isActive ? "#fff1f2" : "#ffffff",
                        color: isActive ? "#be123c" : "#111827",
                        fontSize: 13,
                        fontWeight: isActive ? 700 : 500,
                        cursor: "pointer",
                      }}
                    >
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: "50%",
                          background: col.hex,
                          border: "1px solid rgba(0,0,0,0.18)",
                          flexShrink: 0,
                        }}
                      />
                      <span>{col.name}</span>
                      <span style={{ fontSize: 11.5, color: isActive ? "#be123c" : "#64748b", fontWeight: 500 }}>
                        (còn {col.totalStock})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {visibleVariants.length > 0 && (
            <div style={{ margin: "12px 0 4px" }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--ink-muted, #52525b)", marginBottom: 8 }}>
                Chọn Size EU <span style={{ fontWeight: 400 }}>(dữ liệu thật từ <code>product_variants</code>)</span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {visibleVariants.map((v) => {
                  const vQty = Number(v.stockQuantity || 0);
                  const active = selectedVariant?.id === v.id;
                  const out = vQty <= 0;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={out}
                      onClick={() => {
                        setSelectedVariant(v);
                        updateUrlParams(v.size, qty, v.color || selectedColor);
                      }}
                      title={out ? `Size ${v.size} đã hết hàng` : `Còn ${vQty} sản phẩm`}
                      style={{
                        minWidth: 52,
                        height: 38,
                        padding: "0 12px",
                        borderRadius: 8,
                        border: active ? "1.5px solid #111111" : "1px solid #d4d4d8",
                        background: active ? "#111111" : out ? "#f4f4f5" : "#ffffff",
                        color: active ? "#ffffff" : out ? "#a1a1aa" : "#111111",
                        fontWeight: 600,
                        fontSize: 13,
                        cursor: out ? "not-allowed" : "pointer",
                        textDecoration: out ? "line-through" : "none",
                      }}
                    >
                      {v.size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {perfScores.length > 0 && (
            <div className="pd-scores">
              {perfScores.map((s) => (
                <div key={s.label} className="pd-score-item">
                  <div className="pd-score-top">
                    <span>{s.label}</span>
                    <span className="mono">{s.value}%</span>
                  </div>
                  <div className="pd-score-track">
                    <div className="pd-score-fill" style={{ width: `${s.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {addedMsg && <div className="alert alert-success">{addedMsg}</div>}

          <div className="pd-actions">
            <div className="pd-qty-box">
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(1, Number(qty || 1) - 1);
                  setQty(next);
                  updateUrlParams(selectedVariant?.size, next);
                }}
                disabled={qty <= 1 || isOut}
                aria-label="Giảm số lượng"
              >
                −
              </button>
              <input
                type="number"
                min="1"
                max={Math.max(1, qtyAvailable)}
                value={qty}
                onChange={(e) => {
                  const val = e.target.value;
                  setQty(val);
                  if (Number(val) >= 1) updateUrlParams(selectedVariant?.size, val);
                }}
                aria-label="Số lượng"
              />
              <button
                type="button"
                onClick={() => {
                  const next = Math.min(Math.max(1, qtyAvailable), Number(qty || 1) + 1);
                  setQty(next);
                  updateUrlParams(selectedVariant?.size, next);
                }}
                disabled={qty >= qtyAvailable || isOut}
                aria-label="Tăng số lượng"
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={handleAdd}
              disabled={isOut}
              className="btn btn-primary pd-add-btn"
            >
              <VeloxIcon name="bag" />
              <span>{isOut ? "Tạm hết hàng" : "Thêm vào giỏ hàng"}</span>
            </button>
            <button
              type="button"
              className="btn btn-outline"
              style={{
                height: 46,
                padding: "0 14px",
                color: wished ? "#dc2626" : undefined,
                borderColor: wished ? "#fca5a5" : undefined,
              }}
              aria-label={wished ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
              title={wished ? "Đã lưu yêu thích" : "Lưu vào yêu thích"}
              onClick={() => {
                const nowWished = toggleWishlistItem(readStoredUser(), product);
                setWished(nowWished);
                setAddedMsg(nowWished ? "Đã thêm vào danh sách yêu thích." : "Đã bỏ khỏi danh sách yêu thích.");
              }}
            >
              <VeloxIcon name="heart" />
            </button>
          </div>
        </div>
      </section>

      {/* Đánh giá & Nhận xét sản phẩm */}
      <ProductReviewsSection productId={product.id} />

      {/* Sản phẩm liên quan */}
      {relatedProducts.length > 0 && (
        <section className="pd-related">
          <div className="pd-related-head">
            <div>
              <div className="sec-eyebrow">Gợi ý dành cho bạn</div>
              <h2 className="pd-related-title">Sản phẩm liên quan</h2>
            </div>
            <Link to="/products" className="btn btn-outline btn-sm">
              Xem tất cả &rarr;
            </Link>
          </div>
          <div className="pd-related-grid">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} onAddToCart={onAddToCart} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
