import { useEffect, useRef, useState } from "react";
import VeloxIcon from "./VeloxIcons";
import VeloxFitImg from "./VeloxFitImg";
import { BOX_AR, QUICK_SIZES, SHOP_CONFIG, SHOES, fmtVnd } from "../../data/veloxData";
import { fetchVariantsMap } from "../../utils/variantsCache";

export default function VeloxHeroStage({
  catalog = SHOES,
  cur,
  selectedSize,
  wishedSet,
  autoplayPlaying,
  cartTotal,
  onSelectColor,
  onToggleAutoplay,
  onSelectSize,
  onAddToBagFromHero,
  onOpenSize,
  onToggleWish,
  onShareColor,
  shoeWrapRef,
}) {
  const safeCur = Math.min(cur, Math.max(0, catalog.length - 1));
  const shoe = catalog[safeCur] || SHOES[0];
  const stageRef = useRef(null);
  const visualRef = useRef(null);
  const shadowRef = useRef(null);
  const watermarkRef = useRef(null);
  const railRef = useRef(null);
  const railBtnRefs = useRef([]);
  const touchRef = useRef({ x: 0, y: 0 });
  const titleRef = useRef(null);
  const [heroBagTxt, setHeroBagTxt] = useState("Thêm vào giỏ");
  const [displayedPrice, setDisplayedPrice] = useState(shoe.price);
  const [railScroll, setRailScroll] = useState({ left: false, right: false });
  const [variantsMap, setVariantsMap] = useState({});
  const displayedPriceRef = useRef(shoe.price);

  useEffect(() => {
    let active = true;
    fetchVariantsMap().then((map) => {
      if (active) setVariantsMap(map);
    });
    return () => {
      active = false;
    };
  }, []);

  const currentVariants = variantsMap[Number(shoe?.productId ?? shoe?.id)] || [];
  const selectedVariantObj = currentVariants.find((v) => String(v.size) === String(selectedSize));
  const prevCurRef = useRef(cur);

  // Theo dõi trạng thái cuộn của thanh thumbnail để bật/tắt nút < >
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;
    const updateRailScroll = () => {
      setRailScroll({
        left: rail.scrollLeft > 4,
        right: rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 4,
      });
    };
    updateRailScroll();
    rail.addEventListener("scroll", updateRailScroll, { passive: true });
    window.addEventListener("resize", updateRailScroll);
    return () => {
      rail.removeEventListener("scroll", updateRailScroll);
      window.removeEventListener("resize", updateRailScroll);
    };
  }, [catalog.length]);

  const scrollRailBy = (direction) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: direction * 280, behavior: "smooth" });
  };

  // Hiệu ứng tween giá khi đổi phối màu
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = displayedPriceRef.current;
    const target = shoe.price;
    if (reduced || from === target) {
      displayedPriceRef.current = target;
      setDisplayedPrice(target);
      return;
    }
    let rafId;
    const start = performance.now();
    const dur = 340;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const val = Math.round(from + (target - from) * ease);
      setDisplayedPrice(val);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        displayedPriceRef.current = target;
        setDisplayedPrice(target);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [shoe.price]);

  // Hoạt ảnh chuyển tiêu đề & bóng đổ khi đổi phối màu
  useEffect(() => {
    if (prevCurRef.current === cur) return;
    prevCurRef.current = cur;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      titleRef.current?.animate(
        [
          { transform: "translateY(105%)", opacity: 0 },
          { transform: "translateY(0)", opacity: 1 },
        ],
        { duration: 380, easing: "cubic-bezier(0.22,1,0.36,1)", fill: "both" }
      );
      shadowRef.current?.animate([{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }], {
        duration: 460,
      });
    }
    const activeBtn = railBtnRefs.current[cur];
    const rail = railRef.current;
    if (activeBtn && rail && rail.scrollWidth > rail.clientWidth) {
      rail.scrollTo({
        left: Math.max(0, activeBtn.offsetLeft - rail.clientWidth / 2 + activeBtn.offsetWidth / 2),
        behavior: reduced ? "auto" : "smooth",
      });
    }
  }, [cur]);

  // Hiệu ứng 3D tilt khi di chuột + spotlight theo con trỏ
  useEffect(() => {
    const isFine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isFine || reduced) return;

    const stage = stageRef.current;
    const visual = visualRef.current;
    const wrap = shoeWrapRef?.current;
    const shadow = shadowRef.current;
    const wm = watermarkRef.current;
    if (!stage || !visual || !wrap || !shadow || !wm) return;

    const onStageMove = (e) => {
      const sr = stage.getBoundingClientRect();
      const sx = ((e.clientX - sr.left) / sr.width) * 100;
      const sy = ((e.clientY - sr.top) / sr.height) * 100;
      stage.style.setProperty("--spot-x", `${sx.toFixed(1)}%`);
      stage.style.setProperty("--spot-y", `${sy.toFixed(1)}%`);
    };
    const onVisualMove = (e) => {
      const r = visual.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      wrap.classList.add("tilting");
      wrap.style.transform = `translate3d(${(nx * 10).toFixed(1)}px, ${(ny * -8).toFixed(
        1
      )}px, 24px) rotateY(${(nx * 14).toFixed(2)}deg) rotateX(${(-ny * 8).toFixed(2)}deg)`;
      shadow.style.transform = `translateX(${(-nx * 14).toFixed(1)}px) scale(${(
        1 -
        Math.abs(ny) * 0.06
      ).toFixed(3)})`;
      wm.style.transform = `translate(calc(-50% + ${(-nx * 18).toFixed(
        1
      )}px), calc(-54% + ${(-ny * 10).toFixed(1)}px))`;
    };
    const onVisualLeave = () => {
      wrap.classList.remove("tilting");
      wrap.style.transform = "";
      shadow.style.transform = "";
      wm.style.transform = "translate(-50%, -54%)";
    };

    stage.addEventListener("pointermove", onStageMove, { passive: true });
    visual.addEventListener("pointermove", onVisualMove, { passive: true });
    visual.addEventListener("pointerleave", onVisualLeave);
    return () => {
      stage.removeEventListener("pointermove", onStageMove);
      visual.removeEventListener("pointermove", onVisualMove);
      visual.removeEventListener("pointerleave", onVisualLeave);
    };
  }, [shoeWrapRef]);

  const handleBagClick = () => {
    onAddToBagFromHero(() => {
      setHeroBagTxt("Đã thêm vào giỏ");
      setTimeout(() => setHeroBagTxt("Thêm vào giỏ"), 1200);
    });
  };

  const handleTouchStart = (e) => {
    touchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const handleTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touchRef.current.x;
    const dy = e.changedTouches[0].clientY - touchRef.current.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      const next = cur + (dx < 0 ? 1 : -1);
      if (next >= 0 && next < catalog.length) onSelectColor(next, true);
    }
  };

  const shipPct = Math.min(100, (cartTotal / SHOP_CONFIG.freeShipThreshold) * 100);
  const shipReached = cartTotal >= SHOP_CONFIG.freeShipThreshold;

  return (
    <main
      className="hero-stage"
      id="stage"
      ref={stageRef}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="hero-spotlight" aria-hidden="true" />
      <div className="hero-inner">
        <div className="hero-main">
          <div className="hero-copy">
            <div className="hero-index-row">
              <span className="hero-index-num">
                <span className="hero-pigment-bar" aria-hidden="true" />
                <span>{shoe.num}</span>
                <span style={{ opacity: 0.45 }}>/ {String(catalog.length).padStart(2, "0")}</span>
              </span>
              <span className="hero-sep" aria-hidden="true" />
              <span>
                {shoe.purposeLbl} · {shoe.colour}
              </span>
              <button
                type="button"
                className={`hero-autoplay-btn${autoplayPlaying ? " playing" : ""}`}
                onClick={onToggleAutoplay}
                aria-pressed={autoplayPlaying}
                title={`Tự động trình chiếu ${catalog.length} sản phẩm`}
              >
                <VeloxIcon name={autoplayPlaying ? "pause" : "play"} />
                <span>{autoplayPlaying ? "Đang chạy" : "Trình chiếu"}</span>
              </button>
            </div>

            <div className="hero-title-clip">
              <h1 className="hero-title" ref={titleRef}>
                {shoe.model}
              </h1>
            </div>
            <p className="hero-desc">{shoe.desc}</p>

            <div className="hero-specs">
              <div className="hero-spec-item">
                <span className="hero-spec-label">Thương hiệu</span>
                <span className="hero-spec-val">{shoe.brandName || shoe.categoryName || "—"}</span>
              </div>
              <div className="hero-spec-item">
                <span className="hero-spec-label">
                  {shoe.weightGrams != null ? "Trọng lượng" : "Danh mục"}
                </span>
                <span className="hero-spec-val">
                  {shoe.weightGrams != null ? `${shoe.weightGrams}g` : shoe.categoryName || "—"}
                </span>
              </div>
              <div className="hero-spec-item">
                <span className="hero-spec-label">
                  {shoe.cushionScore != null ? "Độ êm" : "Tồn kho"}
                </span>
                <span className="hero-spec-val mono">
                  {shoe.cushionScore != null
                    ? `${shoe.cushionScore}%`
                    : `${shoe.stockQty ?? 0} sp`}
                </span>
              </div>
            </div>

            <div className="hero-size-row">
              <span className="hero-size-label">Size EU</span>
              <div className="hero-size-group" role="group" aria-label="Chọn size nhanh">
                {currentVariants.length > 0
                  ? currentVariants.map((v) => {
                      const vQty = Number(v.stockQuantity || 0);
                      const isOut = vQty <= 0;
                      const isActive = String(selectedSize) === String(v.size);
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={isOut}
                          title={isOut ? `Size ${v.size} tạm hết hàng` : `Size ${v.size} còn ${vQty} sp`}
                          className={`qs-btn${isActive ? " active" : ""}`}
                          style={isOut ? { opacity: 0.4, textDecoration: "line-through", cursor: "not-allowed" } : undefined}
                          onClick={() => onSelectSize(Number(v.size) || v.size)}
                        >
                          {v.size}
                        </button>
                      );
                    })
                  : QUICK_SIZES.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={`qs-btn${selectedSize === sz ? " active" : ""}`}
                        onClick={() => onSelectSize(sz)}
                      >
                        {sz}
                      </button>
                    ))}
              </div>
              {selectedVariantObj && (
                <span style={{ fontSize: 11.5, color: "var(--ink-muted)", marginLeft: 8 }}>
                  ({Number(selectedVariantObj.stockQuantity || 0)} sp)
                </span>
              )}
            </div>

            <div className="hero-actions">
              <button type="button" className="hero-btn-primary" onClick={handleBagClick}>
                <VeloxIcon name="bag" />
                <span>{heroBagTxt}</span>
                <span className="price-mono">{fmtVnd(displayedPrice)}</span>
              </button>
              <button type="button" className="hero-btn-secondary" onClick={onOpenSize}>
                <VeloxIcon name="ruler" />
                <span>Bảng size</span>
              </button>
              <button
                type="button"
                className={`hero-wish-btn${wishedSet.has(cur) ? " wished" : ""}`}
                onClick={() => onToggleWish(cur)}
                aria-label="Lưu vào yêu thích"
                title="Yêu thích (Y)"
              >
                <VeloxIcon name="heart" />
              </button>
              <button
                type="button"
                className="hero-wish-btn"
                onClick={onShareColor}
                aria-label="Chia sẻ phối màu"
                title="Sao chép link phối màu này"
              >
                <VeloxIcon name="share" />
              </button>
            </div>
          </div>

          <div className="hero-visual" ref={visualRef}>
            <div className="hero-floor" aria-hidden="true" />
            <span className="crosshair ch-tl" aria-hidden="true" />
            <span className="crosshair ch-tr" aria-hidden="true" />
            <span className="crosshair ch-bl" aria-hidden="true" />
            <span className="crosshair ch-br" aria-hidden="true" />
            <div className="hero-ring" aria-hidden="true" />
            <div className="hero-watermark" ref={watermarkRef} aria-hidden="true">
              {shoe.num}
            </div>
            <button
              type="button"
              className="stage-nav-btn stage-prev"
              disabled={cur === 0}
              onClick={() => onSelectColor(cur - 1, true)}
              aria-label="Phối màu trước"
            >
              <VeloxIcon name="chev-left" className="ico ico-lg" />
            </button>
            <div className="shoe-wrap" ref={shoeWrapRef}>
              <div className="shoe-stage-inner">
                {catalog.map((s, i) => (
                  <div
                    key={s.id ?? s.num}
                    className={`shoe-layer${i === safeCur ? " active" : ""}`}
                    style={{
                      transition: "opacity 320ms cubic-bezier(0.22,1,0.36,1), transform 380ms cubic-bezier(0.22,1,0.36,1)",
                      transform: i === safeCur ? "translateX(0) rotate(0deg)" : i < safeCur ? "translateX(-34px) rotate(-3deg)" : "translateX(34px) rotate(3deg)",
                    }}
                  >
                    <VeloxFitImg
                      shoe={s}
                      width={s.type === "sheet" ? 3504 : 1600}
                      sharedBoxAr={BOX_AR}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="shoe-shadow" ref={shadowRef} aria-hidden="true" />
            <span className="stage-hint">Di chuột để xoay góc 3D · Phím ← / → đổi phối màu</span>
            <button
              type="button"
              className="stage-nav-btn stage-next"
              disabled={safeCur === catalog.length - 1}
              onClick={() => onSelectColor(safeCur + 1, true)}
              aria-label="Phối màu tiếp theo"
            >
              <VeloxIcon name="chev-right" className="ico ico-lg" />
            </button>
          </div>
        </div>

        <div className="hero-bottom">
          <div className="color-rail-shell">
            {(railScroll.left || railScroll.right) && (
              <button
                type="button"
                className="rail-nav-btn"
                onClick={() => scrollRailBy(-1)}
                disabled={!railScroll.left}
                aria-label="Cuộn danh sách sản phẩm sang trái"
              >
                <VeloxIcon name="chev-left" />
              </button>
            )}
            <div className="color-rail-wrap" ref={railRef} role="tablist" aria-label="Chọn sản phẩm">
              {catalog.map((s, i) => {
                const active = i === safeCur;
                return (
                  <button
                    key={s.id ?? s.num}
                    ref={(el) => {
                      railBtnRefs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`${s.num} ${s.model} — ${s.colour}`}
                    className={`color-thumb${active ? " active" : ""}`}
                    onClick={() => onSelectColor(i, true)}
                  >
                    <div className="color-thumb-img">
                      <VeloxFitImg shoe={s} width={s.type === "sheet" ? 1600 : 420} />
                    </div>
                    <span className="color-thumb-meta">
                      <span className="color-thumb-dot" style={{ background: s.palette.swatch }} />
                      <span>{s.num}</span>
                    </span>
                    <span className="color-thumb-bar" />
                  </button>
                );
              })}
            </div>
            {(railScroll.left || railScroll.right) && (
              <button
                type="button"
                className="rail-nav-btn"
                onClick={() => scrollRailBy(1)}
                disabled={!railScroll.right}
                aria-label="Cuộn danh sách sản phẩm sang phải"
              >
                <VeloxIcon name="chev-right" />
              </button>
            )}
          </div>
          <div className="hero-ship-block">
            <div className="hero-ship-top">
              <span>{shipReached ? "Đã đạt miễn phí vận chuyển" : "Miễn phí vận chuyển"}</span>
              <span className="mono">
                {fmtVnd(Math.min(cartTotal, SHOP_CONFIG.freeShipThreshold))} /{" "}
                {fmtVnd(SHOP_CONFIG.freeShipThreshold)}
              </span>
            </div>
            <div className="hero-ship-track">
              <div className="hero-ship-fill" style={{ width: `${shipPct}%` }} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
