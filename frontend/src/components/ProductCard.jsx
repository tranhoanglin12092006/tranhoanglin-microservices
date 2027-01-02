import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import VeloxFitImg from "./velox/VeloxFitImg";
import VeloxIcon from "./velox/VeloxIcons";
import { readStoredUser } from "./velox/VeloxAuthModal";
import { loadWishlist, toggleWishlistItem } from "../utils/wishlistStorage";
import { fetchVariantsMap } from "../utils/variantsCache";
import { QUICK_SIZES } from "../data/veloxData";

export function formatCurrency(amount) {
  return new Intl.NumberFormat("vi-VN").format(Number(amount || 0)) + "₫";
}

export function parseProductPalette(product) {
  if (!product?.paletteJson || typeof product.paletteJson !== "string") return null;
  try {
    return JSON.parse(product.paletteJson);
  } catch {
    return null;
  }
}

export function parseImageMeta(product) {
  if (!product?.imageMetaJson || typeof product.imageMetaJson !== "string") return null;
  try {
    const parsed = JSON.parse(product.imageMetaJson);
    if (!parsed?.url) return null;
    if (parsed.type === "direct") {
      return {
        type: "direct",
        url: parsed.url,
        model: product.name,
        colour: product.colorName || product.brandName || "",
      };
    }
    if (!Array.isArray(parsed?.bbox) || parsed.bbox.length !== 4) return null;
    const w = Number(parsed.w) || 3504;
    const h = Number(parsed.h) || 2336;
    const bw = parsed.bbox[2] - parsed.bbox[0];
    const bh = parsed.bbox[3] - parsed.bbox[1];
    if (bw <= 0 || bh <= 0) return null;
    return {
      ...parsed,
      w,
      h,
      bw,
      bh,
      ar: (bw * w) / (bh * h),
      model: product.name,
      colour: product.colorName || product.brandName || "",
    };
  } catch {
    return null;
  }
}

export default function ProductCard({ product, onAddToCart }) {
  const [added, setAdded] = useState(false);
  const [variants, setVariants] = useState([]);
  const [wished, setWished] = useState(() =>
    loadWishlist(readStoredUser()).some((it) => Number(it.id) === Number(product?.id))
  );

  useEffect(() => {
    let active = true;
    const pid = Number(product?.id);
    if (!pid) return undefined;
    fetchVariantsMap().then((map) => {
      if (active) setVariants(map[pid] || []);
    });
    return () => {
      active = false;
    };
  }, [product?.id]);

  useEffect(() => {
    const syncWish = () => {
      setWished(
        loadWishlist(readStoredUser()).some((it) => Number(it.id) === Number(product?.id))
      );
    };
    syncWish();
    window.addEventListener("velox-wish-change", syncWish);
    window.addEventListener("velox-auth-change", syncWish);
    return () => {
      window.removeEventListener("velox-wish-change", syncWish);
      window.removeEventListener("velox-auth-change", syncWish);
    };
  }, [product?.id]);

  const handleToggleWish = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const nowWished = toggleWishlistItem(readStoredUser(), product);
    setWished(nowWished);
  };
  const imgShoe = parseImageMeta(product);
  const palette = parseProductPalette(product);
  const hasSale = Number(product.salePercent || 0) > 0;
  const isNew = Boolean(product.isNew);
  const isOut = Number(product.quantity ?? 0) <= 0;
  const isLow = !isOut && Number(product.quantity ?? 0) <= 5;
  const shortNum =
    typeof product.skuCode === "string" && product.skuCode.includes("-")
      ? product.skuCode.split("-").pop()
      : "";

  const handleAdd = () => {
    const addedOk = onAddToCart(product, 1);
    if (addedOk === false) return;
    setAdded(true);
    setTimeout(() => setAdded(false), 1000);
  };

  return (
    <article
      className="p-card"
      style={{
        "--item-accent-light": palette?.accentInk || "var(--ink)",
        "--item-accent-dark": palette?.darkAccent || "var(--ink)",
        "--item-swatch": product.swatchHex || palette?.swatch || "var(--ink)",
      }}
    >
      <Link
        to={`/products/${product.id}`}
        className="p-thumb"
        style={{ display: "grid", placeItems: "center", position: "relative" }}
      >
        {hasSale ? (
          <span className="p-tag sale">-{product.salePercent}%</span>
        ) : isNew ? (
          <span className="p-tag">Mới</span>
        ) : product.purposeLabel ? (
          <span className="p-tag">{product.purposeLabel}</span>
        ) : null}

        <button
          type="button"
          onClick={handleToggleWish}
          aria-label={wished ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
          title={wished ? "Bỏ lưu yêu thích" : "Lưu vào yêu thích"}
          style={{
            position: "absolute",
            top: 10,
            right: 10,
            zIndex: 3,
            width: 34,
            height: 34,
            borderRadius: 10,
            border: wished ? "1px solid #dc2626" : "1px solid rgba(0,0,0,0.08)",
            background: wished ? "#dc2626" : "rgba(255,255,255,0.92)",
            color: wished ? "#ffffff" : "#111111",
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={wished ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
        </button>

        {imgShoe ? (
          <div className="p-thumb-in">
            <VeloxFitImg shoe={imgShoe} width={imgShoe.type === "sheet" ? 1600 : 420} />
          </div>
        ) : (
          <svg
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: "var(--ink-muted)", opacity: 0.45 }}
            aria-hidden="true"
          >
            <rect width="18" height="14" x="3" y="4" rx="2" />
            <path d="M2 20h20" />
          </svg>
        )}

        {/* Thanh chọn nhanh size EU thật từ product_variants khi di chuột vào thẻ */}
        <div
          className="p-qsize-strip"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          {variants.length > 0
            ? variants.map((v) => {
                const vQty = Number(v.stockQuantity || 0);
                const isOutVar = vQty <= 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={isOutVar}
                    className="p-qsz-btn"
                    style={
                      isOutVar
                        ? { opacity: 0.4, textDecoration: "line-through", cursor: "not-allowed" }
                        : undefined
                    }
                    title={isOutVar ? `Size EU ${v.size} tạm hết hàng` : `Thêm size EU ${v.size} (còn ${vQty} sp)`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const ok = onAddToCart?.({ ...product, size: v.size }, 1);
                      if (ok !== false) {
                        setAdded(true);
                        setTimeout(() => setAdded(false), 1000);
                      }
                    }}
                  >
                    {v.size}
                  </button>
                );
              })
            : QUICK_SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className="p-qsz-btn"
                  title={`Thêm nhanh size EU ${sz}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const ok = onAddToCart?.({ ...product, size: sz }, 1);
                    if (ok !== false) {
                      setAdded(true);
                      setTimeout(() => setAdded(false), 1000);
                    }
                  }}
                >
                  {sz}
                </button>
              ))}
        </div>
      </Link>

      <div className="p-body">
        <div className="p-meta">
          <span className="p-color-chip">
            <span
              className="p-dot"
              style={{ background: product.swatchHex || palette?.swatch || "var(--ink-muted)" }}
            />
            <span>{product.colorName || product.categoryName || "Chính hãng"}</span>
          </span>
          <span className="mono">
            {[shortNum, product.weightGrams ? `${product.weightGrams}g` : ""]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>

        <h3 className="p-title" title={product.name}>
          <Link to={`/products/${product.id}`}>{product.name}</Link>
        </h3>

        <div className="p-price-row">
          <span className={`p-price${hasSale ? " is-sale" : ""}`}>
            {formatCurrency(product.price)}
          </span>
          {hasSale && product.origPrice && (
            <span className="p-orig">{formatCurrency(product.origPrice)}</span>
          )}
        </div>

        <div className="p-stock">
          <span
            className={`p-stock-dot${isLow ? " low" : ""}`}
            style={isOut ? { background: "var(--danger)" } : undefined}
          />
          <span>
            {isOut ? "Tạm hết hàng" : product.stockLabel || `Còn ${product.quantity} sản phẩm`}
          </span>
        </div>

        <div className="p-actions">
          <Link to={`/products/${product.id}`} className="btn btn-secondary btn-sm">
            Chi tiết
          </Link>
          <button
            type="button"
            onClick={handleAdd}
            disabled={isOut}
            className={`btn btn-primary btn-sm${added ? " morphed" : ""}`}
          >
            {added ? (
              <>
                <VeloxIcon name="check" />
                <span>Đã thêm</span>
              </>
            ) : (
              "Thêm ngay"
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
