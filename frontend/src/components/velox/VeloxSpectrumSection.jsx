import VeloxFitImg from "./VeloxFitImg";
import { SHOES } from "../../data/veloxData";

export default function VeloxSpectrumSection({ catalog = SHOES, cur, onFocusHero }) {
  return (
    <section className="section" id="spectrum">
      <div className="container">
        <div className="sec-head reveal">
          <div>
            <div className="sec-kicker">
              <span className="sec-kicker-num">LOOKBOOK</span>
              <span>Bảng sắc độ studio</span>
            </div>
            <h2 className="sec-title">{catalog.length} sản phẩm cạnh nhau</h2>
            <p className="sec-sub">
              Bấm vào bất kỳ ô màu nào để kích hoạt phối màu và phông nền tương ứng trên sân khấu chính.
            </p>
          </div>
        </div>
        <div className="spectrum-grid reveal">
          {catalog.map((s, i) => (
            <button
              key={s.id ?? s.num}
              type="button"
              className={`spec-tile${i === cur ? " active" : ""}`}
              style={{ background: s.palette.stageBg, color: s.palette.stageInk }}
              onClick={() => onFocusHero(i)}
            >
              <div className="spec-tile-top">
                <span>{s.num}</span>
                <span className="p-dot" style={{ background: s.palette.swatch }} />
              </div>
              <div className="spec-tile-shoe">
                <VeloxFitImg shoe={s} width={s.type === "sheet" ? 1600 : 420} />
              </div>
              <div>
                <div className="spec-tile-name">{s.model}</div>
                <div className="spec-tile-sub">{s.colour}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
