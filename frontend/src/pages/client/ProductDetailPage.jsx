import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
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
  const [product, setProduct] = useState(null);
  const [productImages, setProductImages] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addedMsg, setAddedMsg] = useState("");
  const [wished, setWished] = useState(false);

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
    const addedOk = onAddToCart(product, Math.max(1, Number(qty) || 1));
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
            <span className={`p-stock-dot${isLow || isOut ? " low" : ""}`} />
            <span>
              {isOut
                ? "Tạm hết hàng"
                : isLow
                ? `Sắp hết (còn ${qtyAvailable} sp)`
                : `Còn ${qtyAvailable} sản phẩm`}
            </span>
          </div>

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
                onClick={() => setQty((q) => Math.max(1, Number(q || 1) - 1))}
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
                onChange={(e) => setQty(e.target.value)}
                aria-label="Số lượng"
              />
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, qtyAvailable), Number(q || 1) + 1))}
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
