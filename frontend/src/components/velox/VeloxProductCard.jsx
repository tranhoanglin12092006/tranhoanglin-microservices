import { useEffect, useState } from "react";
import VeloxIcon from "./VeloxIcons";
import VeloxFitImg from "./VeloxFitImg";
import { QUICK_SIZES, fmtVnd } from "../../data/veloxData";
import { fetchVariantsMap } from "../../utils/variantsCache";

export default function VeloxProductCard({
  shoe,
  idx,
  isFlash = false,
  isWished,
  isCompared,
  selectedSize,
  onOpenQuickView,
  onToggleWish,
  onQuickAddAndOpenCart,
  onAddToCart,
  onFocusHero,
  onToggleCompare,
}) {
  const [morphed, setMorphed] = useState(false);
  const [variants, setVariants] = useState([]);

  useEffect(() => {
    let active = true;
    const pid = Number(shoe?.productId ?? shoe?.id);
    if (!pid) return undefined;
    fetchVariantsMap().then((map) => {
      if (active) setVariants(map[pid] || []);
    });
    return () => {
      active = false;
    };
  }, [shoe?.productId, shoe?.id]);

  const handleAdd = () => {
    onAddToCart(idx, selectedSize);
    setMorphed(true);
    setTimeout(() => setMorphed(false), 1100);
  };

  return (
    <article
      className="p-card"
      style={{
        "--item-accent-light": shoe.palette.accentInk,
        "--item-accent-dark": shoe.palette.darkAccent,
        "--item-swatch": shoe.palette.swatch,
      }}
    >
      <div className="p-thumb" onClick={() => onOpenQuickView(idx)}>
        {shoe.salePct > 0 ? (
          <span className="p-tag sale">-{shoe.salePct}%</span>
        ) : shoe.isNew ? (
          <span className="p-tag">Mới</span>
        ) : null}

        <button
          type="button"
          className={`p-heart${isWished ? " active" : ""}`}
          aria-label={`Lưu ${shoe.model}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWish(idx);
          }}
        >
          <VeloxIcon name="heart" />
        </button>

        <div className="p-thumb-in">
          <VeloxFitImg shoe={shoe} width={shoe.type === "sheet" ? 1600 : 420} />
        </div>

        {/* Thanh chọn nhanh size EU thật từ bảng product_variants */}
        <div className="p-qsize-strip" onClick={(e) => e.stopPropagation()}>
          {variants.length > 0
            ? variants.map((v) => {
                const vQty = Number(v.stockQuantity || 0);
                const isOut = vQty <= 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={isOut}
                    className="p-qsz-btn"
                    style={isOut ? { opacity: 0.4, textDecoration: "line-through", cursor: "not-allowed" } : undefined}
                    title={isOut ? `Size EU ${v.size} tạm hết hàng` : `Size EU ${v.size} (còn ${vQty} sp)`}
                    onClick={() => onQuickAddAndOpenCart(idx, Number(v.size) || v.size)}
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
                  onClick={() => onQuickAddAndOpenCart(idx, sz)}
                >
                  {sz}
                </button>
              ))}
        </div>
      </div>

      <div className="p-body">
        <div className="p-meta">
          <span className="p-color-chip">
            <span className="p-dot" style={{ background: shoe.palette.swatch }} />
            {shoe.colour}
          </span>
          <span className="mono">
            {shoe.num} · {shoe.weight}
          </span>
        </div>

        <h3 className="p-title" onClick={() => onFocusHero(idx)}>
          {shoe.model}
        </h3>

        <div className="p-price-row">
          <span className={`p-price${shoe.salePct > 0 ? " is-sale" : ""}`}>
            {fmtVnd(shoe.price)}
          </span>
          {shoe.salePct > 0 && <span className="p-orig">{fmtVnd(shoe.origPrice)}</span>}
        </div>

        <div className="p-stock">
          <span className={`p-stock-dot${shoe.lowStock ? " low" : ""}`} />
          <span>{shoe.stock}</span>
        </div>

        {isFlash && shoe.soldPct && (
          <div className="p-sold">
            <div className="p-sold-top">
              <span>Đã bán</span>
              <span className="mono">{shoe.soldPct}%</span>
            </div>
            <div className="p-sold-track">
              <div className="p-sold-fill" style={{ width: `${shoe.soldPct}%` }} />
            </div>
          </div>
        )}

        <div className="p-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onOpenQuickView(idx)}
          >
            Xem nhanh
          </button>
          <button
            type="button"
            className={`btn btn-primary btn-sm${morphed ? " morphed" : ""}`}
            disabled={shoe.stockQty === 0}
            onClick={handleAdd}
          >
            {shoe.stockQty === 0 ? (
              "Hết hàng"
            ) : morphed ? (
              <>
                <VeloxIcon name="check" />
                <span>Đã thêm</span>
              </>
            ) : (
              "Thêm ngay"
            )}
          </button>

          {!isFlash && (
            <button
              type="button"
              className={`p-compare-row${isCompared ? " active" : ""}`}
              onClick={() => onToggleCompare(idx)}
            >
              <VeloxIcon name={isCompared ? "check" : "compare"} style={{ width: 14, height: 14 }} />
              <span>{isCompared ? "Đang chọn so sánh" : "So sánh thông số"}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
