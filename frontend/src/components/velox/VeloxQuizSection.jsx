import { useState } from "react";
import VeloxFitImg from "./VeloxFitImg";
import { QUIZ_STEPS, SHOES, fmtVnd } from "../../data/veloxData";

export default function VeloxQuizSection({ catalog = SHOES, onFocusHero, onOpenQuickView }) {
  const [step, setStep] = useState(0);
  const [ans, setAns] = useState({});

  const pickOption = (key) => {
    setAns((prev) => ({ ...prev, [step]: key }));
    setStep((s) => s + 1);
  };

  let rawRecIdx = 5;
  if (ans[2] === "min") rawRecIdx = ans[0] === "daily" ? 11 : 4;
  else if (ans[2] === "cool") rawRecIdx = ans[0] === "race" ? 10 : 1;
  else if (ans[0] === "race") rawRecIdx = 3;
  const recIdx = rawRecIdx < catalog.length ? rawRecIdx : 0;
  const recShoe = catalog[recIdx] || catalog[0] || SHOES[0];

  return (
    <section className="section" id="finder">
      <div className="container">
        <div className="sec-head reveal">
          <div>
            <div className="sec-kicker">
              <span className="sec-kicker-num">05</span>
              <span>Tư vấn chọn giày</span>
            </div>
            <h2 className="sec-title">Tìm đôi giày chuẩn chân bạn</h2>
            <p className="sec-sub">
              Trả lời 3 câu hỏi ngắn về cự ly, dáng bàn chân và tông màu để nhận đề xuất phù hợp nhất.
            </p>
          </div>
        </div>

        <div className="quiz-card reveal">
          {step < 3 ? (
            <>
              <div className="quiz-head-row">
                <span className="mono">Bước {step + 1} / 3</span>
                {step > 0 ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setStep((s) => s - 1)}
                  >
                    Quay lại
                  </button>
                ) : (
                  <span />
                )}
              </div>
              <div className="quiz-prog-track">
                <div className="quiz-prog-fill" style={{ width: `${((step + 1) / 3) * 100}%` }} />
              </div>
              <h3 className="quiz-question">{QUIZ_STEPS[step].q}</h3>
              <div className="quiz-opts">
                {QUIZ_STEPS[step].opts.map((o) => (
                  <button
                    key={o.k}
                    type="button"
                    className="q-opt"
                    onClick={() => pickOption(o.k)}
                  >
                    <strong>{o.t}</strong>
                    <span>{o.d}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="quiz-head-row">
                <span className="mono">Kết quả gợi ý · Phù hợp 96%</span>
                <span />
              </div>
              <div className="quiz-prog-track">
                <div className="quiz-prog-fill" style={{ width: "100%" }} />
              </div>
              <div className="quiz-result">
                <div className="quiz-res-img">
                  <div style={{ width: "100%" }}>
                    <VeloxFitImg
                      shoe={recShoe}
                      width={recShoe.type === "sheet" ? 1600 : 420}
                    />
                  </div>
                </div>
                <div>
                  <div
                    className="mono"
                    style={{ fontSize: 12, color: "var(--ink-muted)", marginBottom: 6 }}
                  >
                    #{recShoe.num} · {recShoe.purposeLbl} · {recShoe.weight}
                  </div>
                  <h3
                    style={{
                      fontSize: 28,
                      fontWeight: 500,
                      letterSpacing: "-0.02em",
                      marginBottom: 8,
                    }}
                  >
                    {recShoe.model} · {recShoe.colour}
                  </h3>
                  <p
                    style={{
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: "var(--ink-secondary)",
                      marginBottom: 16,
                      maxWidth: "48ch",
                    }}
                  >
                    {recShoe.desc}
                  </p>
                  <div className="mono" style={{ fontSize: 20, fontWeight: 500, marginBottom: 20 }}>
                    {fmtVnd(recShoe.price)}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onFocusHero(recIdx)}
                    >
                      Xem trên sân khấu
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => onOpenQuickView(recIdx)}
                    >
                      Xem nhanh
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        setStep(0);
                        setAns({});
                      }}
                    >
                      Làm lại
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
