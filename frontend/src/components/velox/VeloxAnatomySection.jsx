import { useRef, useState } from "react";
import VeloxIcon from "./VeloxIcons";
import VeloxFitImg from "./VeloxFitImg";
import { ANATOMY_DATA, ANATOMY_PINS, SHOES } from "../../data/veloxData";

export default function VeloxAnatomySection({ catalog = SHOES, cur, selectedSize, onAddToCart }) {
  const [pinIdx, setPinIdx] = useState(0);
  const [morphed, setMorphed] = useState(false);
  const detailRef = useRef(null);

  const shoe = catalog[cur] || catalog[0] || SHOES[0];
  const d = ANATOMY_DATA[pinIdx];

  const selectPin = (i) => {
    setPinIdx(i);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      detailRef.current?.animate(
        [
          { opacity: 0.4, transform: "translateY(6px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 260, easing: "cubic-bezier(0.22,1,0.36,1)" }
      );
    }
  };

  const handleAdd = () => {
    onAddToCart(cur, selectedSize);
    setMorphed(true);
    setTimeout(() => setMorphed(false), 1100);
  };

  return (
    <section className="section" id="anatomy">
      <div className="container">
        <div className="sec-head reveal">
          <div>
            <div className="sec-kicker">
              <span className="sec-kicker-num">03</span>
              <span>Giải phẫu kỹ thuật</span>
            </div>
            <h2 className="sec-title">Khám phá cấu tạo từng lớp</h2>
            <p className="sec-sub">
              Đồng bộ trực tiếp với phối màu đang xem trên sân khấu. Chọn các điểm đánh số để xem thông số chi tiết.
            </p>
          </div>
          <span className="mono" style={{ fontSize: 12, color: "var(--ink-muted)" }}>
            #{shoe.num} · {shoe.model}
          </span>
        </div>

        <div className="anatomy-grid reveal">
          <div className="anatomy-stage">
            <div className="anatomy-shoe-box">
              <VeloxFitImg shoe={shoe} width={shoe.type === "sheet" ? 3504 : 1600} />
              {ANATOMY_PINS.map((pin, i) => (
                <button
                  key={pin.label}
                  type="button"
                  className={`hotspot-pin${pinIdx === i ? " active" : ""}`}
                  style={{ left: pin.left, top: pin.top }}
                  aria-label={pin.aria}
                  onClick={() => selectPin(i)}
                >
                  0{i + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="anatomy-panel">
            <div style={{ fontSize: 12, color: "var(--ink-muted)", fontFamily: "var(--font-mono)" }}>
              Lớp vật liệu · Chọn điểm soi chi tiết
            </div>
            <div className="anatomy-tabs">
              {ANATOMY_PINS.map((pin, i) => (
                <button
                  key={pin.label}
                  type="button"
                  className={`ana-tab${pinIdx === i ? " active" : ""}`}
                  onClick={() => selectPin(i)}
                >
                  <span className="mono">0{i + 1}</span>
                  <span>{pin.label}</span>
                </button>
              ))}
            </div>

            <div className="ana-detail" ref={detailRef}>
              <span className="mono" style={{ fontSize: 12, color: "var(--accent)" }}>
                {d.kicker}
              </span>
              <h3>{d.title}</h3>
              <p>{d.desc}</p>
              <div className="ana-metrics">
                <div className="ana-metric-box">
                  <span>{d.m1Lbl}</span>
                  <strong>{d.m1Val}</strong>
                </div>
                <div className="ana-metric-box">
                  <span>{d.m2Lbl}</span>
                  <strong>{d.m2Val}</strong>
                </div>
              </div>
              <button
                type="button"
                className={`btn btn-primary${morphed ? " morphed" : ""}`}
                style={{ marginTop: 8 }}
                onClick={handleAdd}
              >
                {morphed ? (
                  <>
                    <VeloxIcon name="check" />
                    <span>Đã thêm vào giỏ</span>
                  </>
                ) : (
                  "Thêm mẫu đang soi vào giỏ"
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
