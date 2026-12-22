import { useState } from "react";
import { Link } from "react-router-dom";
import VeloxFitImg from "./velox/VeloxFitImg";
import VeloxIcon from "./velox/VeloxIcons";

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
        style={{ display: "grid", placeItems: "center" }}
      >
        {hasSale ? (
          <span className="p-tag sale">-{product.salePercent}%</span>
        ) : isNew ? (
          <span className="p-tag">Mới</span>
        ) : product.purposeLabel ? (
          <span className="p-tag">{product.purposeLabel}</span>
        ) : null}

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
