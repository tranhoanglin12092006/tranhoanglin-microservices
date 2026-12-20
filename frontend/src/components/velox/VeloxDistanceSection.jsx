import { useState } from "react";
import { SHOES } from "../../data/veloxData";

export default function VeloxDistanceSection({ catalog = SHOES, onJumpFilter, onFocusHero }) {
  const [weeklyKm, setWeeklyKm] = useState(30);
  const [paceSec, setPaceSec] = useState(330);

  const pm = Math.floor(paceSec / 60);
  const ps = String(paceSec % 60).padStart(2, "0");
  const kmMonth = Math.round(weeklyKm * 4.3);
  const months = (650 / Math.max(1, kmMonth)).toFixed(1);
  const totalHalfSec = Math.round(21.0975 * paceSec);
  const hh = Math.floor(totalHalfSec / 3600);
  const hm = Math.floor((totalHalfSec % 3600) / 60);
  const rawRecIdx = paceSec <= 290 ? 3 : paceSec <= 350 ? 5 : 0;
  const paceRecIdx = rawRecIdx < catalog.length ? rawRecIdx : 0;
  const recShoe = catalog[paceRecIdx] || catalog[0] || SHOES[0];

  return (
    <section className="section section-alt" id="distance">
      <div className="container">
        <div className="sec-head reveal">
          <div>
            <div className="sec-kicker">
              <span className="sec-kicker-num">04</span>
              <span>Hướng dẫn cự ly</span>
            </div>
            <h2 className="sec-title">Chọn dòng giày theo mục tiêu chạy</h2>
          </div>
        </div>
        <div className="grid-3">
          <article className="dist-card reveal" style={{ "--delay": "0ms" }}>
            <div className="dist-range">5K – 10K</div>
            <h3>Tập tốc độ &amp; Tempo</h3>
            <p>
              Ưu tiên trọng lượng siêu nhẹ dưới 215g để phản hồi nhanh ở mỗi pha đẩy mũi và giữ nhịp pace cao ổn định.
            </p>
            <div className="dist-spec"><span>Gợi ý nổi bật</span><strong>Volt Surge · Wave Shift</strong></div>
            <div className="dist-spec"><span>Trọng lượng</span><strong>208g – 214g</strong></div>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginTop: "auto" }}
              onClick={() => onJumpFilter("speed")}
            >
              Xem mẫu tốc độ
            </button>
          </article>
          <article className="dist-card reveal" style={{ "--delay": "60ms" }}>
            <div className="dist-range">21K</div>
            <h3>Bán Marathon hằng tuần</h3>
            <p>
              Cân bằng giữa độ êm đệm bọt nitơ và độ bám carbon, bảo vệ cổ chân trên các cung đường nhựa dài.
            </p>
            <div className="dist-spec"><span>Gợi ý nổi bật</span><strong>Aero Drift · Dusk Racer</strong></div>
            <div className="dist-spec"><span>Trọng lượng</span><strong>210g – 217g</strong></div>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginTop: "auto" }}
              onClick={() => onJumpFilter("sale")}
            >
              Xem mẫu ưu đãi
            </button>
          </article>
          <article className="dist-card reveal" style={{ "--delay": "120ms" }}>
            <div className="dist-range">42K</div>
            <h3>Marathon &amp; Phục hồi</h3>
            <p>
              Tăng cường độ êm gót và sự ổn định trục bàn chân, phù hợp cả chạy đường dài lẫn đi lại thường nhật.
            </p>
            <div className="dist-spec"><span>Gợi ý nổi bật</span><strong>Polar Glide · Lilac Float</strong></div>
            <div className="dist-spec"><span>Trọng lượng</span><strong>215g – 224g</strong></div>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginTop: "auto" }}
              onClick={() => onJumpFilter("long")}
            >
              Xem mẫu đường dài
            </button>
          </article>
        </div>

        {/* Công cụ ước tính pace & tuổi thọ giày */}
        <div className="pace-lab reveal">
          <div>
            <div className="sec-kicker">
              <span className="sec-kicker-num">LAB</span>
              <span>Công cụ tính toán runner</span>
            </div>
            <h3 style={{ fontSize: 22, fontWeight: 500, letterSpacing: "-0.02em", marginBottom: 6 }}>
              Ước tính nhịp pace &amp; tuổi thọ giày
            </h3>
            <p style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginBottom: 20 }}>
              Điều chỉnh quãng đường tập luyện và nhịp chạy mục tiêu để tính thời gian thay đệm Plushfoam (khuyến nghị 650 km).
            </p>
            <div className="slider-group">
              <div className="slider-top">
                <span>Quãng đường mỗi tuần</span>
                <strong>{weeklyKm} km/tuần</strong>
              </div>
              <input
                type="range"
                className="range-in"
                min="5"
                max="80"
                step="5"
                value={weeklyKm}
                onChange={(e) => setWeeklyKm(Number(e.target.value))}
              />
            </div>
            <div className="slider-group" style={{ marginBottom: 0 }}>
              <div className="slider-top">
                <span>Nhịp chạy mục tiêu (Pace)</span>
                <strong>
                  {pm}:{ps} /km
                </strong>
              </div>
              <input
                type="range"
                className="range-in"
                min="240"
                max="450"
                step="10"
                value={paceSec}
                onChange={(e) => setPaceSec(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="pace-out">
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, color: "var(--ink-muted)" }}>
              KẾT QUẢ DỰ BÁO
            </div>
            <div className="pace-stats-grid">
              <div className="pace-stat">
                <span>Mỗi tháng</span>
                <strong>{kmMonth} km</strong>
              </div>
              <div className="pace-stat">
                <span>Tuổi thọ đệm</span>
                <strong>{months} tháng</strong>
              </div>
              <div className="pace-stat">
                <span>Hoàn thành 21K</span>
                <strong>
                  {hh}g {String(hm).padStart(2, "0")}p
                </strong>
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                paddingTop: 12,
                borderTop: "1px solid var(--hairline)",
                flexWrap: "wrap",
              }}
            >
              <div>
                <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>
                  Phối màu đề xuất theo nhịp
                </div>
                <strong style={{ fontSize: 15, fontWeight: 500 }}>
                  {recShoe.model} · {recShoe.weight}
                </strong>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onFocusHero(paceRecIdx)}
              >
                Xem mẫu này
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
