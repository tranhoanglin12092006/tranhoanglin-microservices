import { useState } from "react";
import VeloxIcon from "./VeloxIcons";
import { fmtNum } from "../../data/veloxData";

const REV_FILTERS = ["all", "Aero Drift", "Volt Surge", "Wave Shift"];

export default function VeloxTechAndReviews({
  reviews,
  revVotes,
  onToggleVote,
  onOpenReviewModal,
  onCopyVip,
  onUnlockVip,
}) {
  const [curRevFilter, setCurRevFilter] = useState("all");
  const [vipEmail, setVipEmail] = useState("");
  const [vipUnlocked, setVipUnlocked] = useState(false);

  const visibleReviews = reviews
    .filter((r) => curRevFilter === "all" || r.model === curRevFilter)
    .slice(0, 6);

  const handleVipSubmit = (e) => {
    e.preventDefault();
    if (!vipEmail.trim()) return;
    setVipUnlocked(true);
    onUnlockVip();
  };

  return (
    <>
      {/* Công nghệ vật liệu (Bento Grid) */}
      <section className="section section-alt" id="tech">
        <div className="container">
          <div className="sec-head reveal">
            <div>
              <div className="sec-kicker">
                <span className="sec-kicker-num">06</span>
                <span>Vật liệu cốt lõi</span>
              </div>
              <h2 className="sec-title">Bốn trụ cột công nghệ</h2>
            </div>
          </div>
          <div className="bento">
            <article className="b-card wide dark reveal" style={{ "--delay": "0ms" }}>
              <div className="b-top">
                <div className="b-ico"><VeloxIcon name="cloud" className="ico ico-lg" /></div>
                <span className="b-idx">01 / Đệm đế</span>
              </div>
              <h3>Plushfoam (215g siêu nhẹ)</h3>
              <p>
                Lớp đệm bọt nitơ siêu tới hạn hoàn trả năng lượng sau mỗi cú tiếp đất, bảo vệ cổ chân và đầu gối trên mọi cự ly từ 5K đến Marathon 42K.
              </p>
              <div className="stat-row">
                <div className="stat-top"><span>Hoàn trả năng lượng</span><span className="mono">86%</span></div>
                <div className="stat-track"><div className="stat-fill" style={{ "--val": "86%" }} /></div>
              </div>
            </article>
            <article className="b-card narrow reveal" style={{ "--delay": "60ms" }}>
              <div className="b-top">
                <div className="b-ico"><VeloxIcon name="wind" className="ico ico-lg" /></div>
                <span className="b-idx">02 / Thân giày</span>
              </div>
              <h3>AeroKnit 3D (+40% thoáng khí)</h3>
              <p>
                Cấu trúc lưới đan vi điểm ôm gọn bàn chân như tất, giúp lưu thông khí tối đa trong khí hậu nóng ẩm.
              </p>
              <div className="stat-row">
                <div className="stat-top"><span>Độ thoáng khí 3D</span><span className="mono">94%</span></div>
                <div className="stat-track"><div className="stat-fill" style={{ "--val": "94%" }} /></div>
              </div>
            </article>
            <article className="b-card narrow reveal" style={{ "--delay": "100ms" }}>
              <div className="b-top">
                <div className="b-ico"><VeloxIcon name="layers" className="ico ico-lg" /></div>
                <span className="b-idx">03 / Mặt đế ngoài</span>
              </div>
              <h3>GripLock Carbon</h3>
              <p>
                Cao su carbon cắt rãnh đa hướng giữ độ bám ổn định trên mặt đường nhựa ướt và các đoạn cua gắt.
              </p>
              <div className="stat-row">
                <div className="stat-top"><span>Độ bám đường ướt</span><span className="mono">96%</span></div>
                <div className="stat-track"><div className="stat-fill" style={{ "--val": "96%" }} /></div>
              </div>
            </article>
            <article className="b-card wide reveal" style={{ "--delay": "140ms" }}>
              <div className="b-top">
                <div className="b-ico"><VeloxIcon name="leaf" className="ico ico-lg" /></div>
                <span className="b-idx">04 / Bền vững</span>
              </div>
              <h3>EcoWeave (68% vật liệu tái chế)</h3>
              <p>
                Dây giày và lớp lót cổ chân dệt từ sợi nhựa đại dương tái chế, giảm phát thải carbon nhưng vẫn giữ độ bền kéo cao.
              </p>
              <div className="stat-row">
                <div className="stat-top"><span>Tỷ lệ vật liệu sinh thái</span><span className="mono">68%</span></div>
                <div className="stat-track"><div className="stat-fill" style={{ "--val": "68%" }} /></div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Đánh giá runner & banner voucher */}
      <section className="section" id="reviews">
        <div className="container">
          <div className="sec-head reveal">
            <div>
              <div className="sec-kicker">
                <span className="sec-kicker-num">07</span>
                <span>Đánh giá thực tế</span>
              </div>
              <h2 className="sec-title">Cảm nhận từ người chạy</h2>
            </div>
            <button type="button" className="btn btn-secondary" onClick={onOpenReviewModal}>
              <VeloxIcon name="edit" />
              <span>Viết đánh giá</span>
            </button>
          </div>

          <div className="rev-summary reveal">
            <div>
              <div className="rev-score-big">4.9</div>
              <div className="rev-stars" style={{ margin: "6px 0" }}>
                {[0, 1, 2, 3, 4].map((k) => (
                  <VeloxIcon key={k} name="star" />
                ))}
              </div>
              <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                Dựa trên {fmtNum(2137 + reviews.length)} đánh giá
              </div>
            </div>
            <div className="rev-bars">
              <div className="rev-bar-row">
                <span className="mono">5 sao</span>
                <div className="rev-bar-track"><div className="rev-bar-fill" style={{ width: "91%" }} /></div>
                <span className="mono">91%</span>
              </div>
              <div className="rev-bar-row">
                <span className="mono">4 sao</span>
                <div className="rev-bar-track"><div className="rev-bar-fill" style={{ width: "7%" }} /></div>
                <span className="mono">7%</span>
              </div>
              <div className="rev-bar-row">
                <span className="mono">3 sao</span>
                <div className="rev-bar-track"><div className="rev-bar-fill" style={{ width: "2%" }} /></div>
                <span className="mono">2%</span>
              </div>
            </div>
            <div style={{ fontSize: 13, color: "var(--ink-secondary)", maxWidth: "22ch" }}>
              Tỷ lệ hài lòng về độ êm &amp; chuẩn form size EU đạt{" "}
              <strong className="mono" style={{ color: "var(--ink)" }}>98%</strong>.
            </div>
          </div>

          <div className="rev-filter-row">
            {REV_FILTERS.map((rm) => (
              <button
                key={rm}
                type="button"
                className={`pf-chip${curRevFilter === rm ? " active" : ""}`}
                onClick={() => setCurRevFilter(rm)}
              >
                {rm === "all" ? "Tất cả mẫu" : rm}
              </button>
            ))}
          </div>

          <div className="grid-3">
            {visibleReviews.map((r, idx) => {
              const vKey = `${r.name}_${r.model}`;
              const baseVotes = 14 - (idx % 5) * 2;
              const voted = Boolean(revVotes[vKey]);
              const count = baseVotes + (voted ? 1 : 0);
              return (
                <article key={`${vKey}_${idx}`} className="rev-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div className="rev-stars" aria-label="5 sao">
                      {[0, 1, 2, 3, 4].map((k) => (
                        <VeloxIcon key={k} name="star" />
                      ))}
                    </div>
                    <span className="rev-verified">
                      <VeloxIcon name="check" style={{ width: 12, height: 12 }} />
                      Đã mua
                    </span>
                  </div>
                  <p>“{r.text}”</p>
                  <div className="rev-author">
                    <div>
                      <strong>{r.name}</strong>
                      {r.city} · {r.model}
                    </div>
                    <button
                      type="button"
                      className={`rev-help-btn${voted ? " voted" : ""}`}
                      onClick={() => onToggleVote(vKey)}
                    >
                      <VeloxIcon name="thumbs-up" />
                      <span>{count}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="voucher-banner reveal">
            <div>
              <h3>Nhận voucher 500.000₫ cho đơn từ 5.000.000₫</h3>
              <p>
                Đăng ký nhận bản tin từ VÉLOX STUDIO để mở khóa mã{" "}
                <strong style={{ color: "var(--dark-ink)" }}>GIAM500K</strong> và thông tin sớm về các phối màu mới.
              </p>
            </div>
            {!vipUnlocked ? (
              <form className="v-form" onSubmit={handleVipSubmit}>
                <input
                  type="email"
                  className="v-input"
                  value={vipEmail}
                  onChange={(e) => setVipEmail(e.target.value)}
                  placeholder="Email của bạn"
                  aria-label="Email của bạn"
                  required
                />
                <button type="submit" className="btn btn-invert btn-lg">
                  Nhận mã
                </button>
              </form>
            ) : (
              <div className="v-reveal" style={{ display: "inline-flex" }}>
                <span>
                  Mã ưu đãi: <strong className="mono">GIAM500K</strong>
                </span>
                <button type="button" className="promo-copy" onClick={onCopyVip}>
                  Sao chép
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
