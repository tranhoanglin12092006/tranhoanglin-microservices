import { useEffect, useRef, useState } from "react";
import VeloxIcon from "./VeloxIcons";
import VeloxFitImg from "./VeloxFitImg";
import { QUICK_SIZES, SHOES, SP_EVENTS, calcEuSizeFromCm, fmtVnd } from "../../data/veloxData";

function smartReply(raw) {
  const q = raw.toLowerCase();
  if (q.includes("nhẹ")) {
    const lightest = [...SHOES].sort((a, b) => a.weightNum - b.weightNum)[0];
    return `Mẫu nhẹ nhất hiện tại là ${lightest.model} (${lightest.colour}) chỉ ${lightest.weight}, giá ${fmtVnd(
      lightest.price
    )}.`;
  }
  const cmMatch = q.match(/(\d{2}(?:[.,]\d)?)\s*cm/);
  if (cmMatch) {
    const cm = parseFloat(cmMatch[1].replace(",", "."));
    const eu = calcEuSizeFromCm(cm);
    return `Với bàn chân ${cm} cm, size phù hợp nhất là EU ${eu}. Nếu chân bè ngang, cân nhắc EU ${Math.min(
      45,
      eu + 1
    )}.`;
  }
  if (q.includes("giảm") || q.includes("mã") || q.includes("voucher") || q === "promo") {
    return "Hiện có các mã ưu đãi thật từ hệ thống: GIAM10 (giảm 10%), GIAM500K (giảm 500.000₫ đơn từ 5tr) và FREESHIP. Bạn có thể bấm áp nhanh ngay trong giỏ hàng.";
  }
  if (q.includes("size") || q.includes("cỡ")) {
    return "Form giày VÉLOX chuẩn chân Việt (EU 36–45). Bạn có thể nhập chiều dài chân dạng “chân 26cm” ngay tại đây hoặc mở mục Bảng size.";
  }
  if (q.includes("đổi") || q.includes("trả") || q === "return") {
    return "Hỗ trợ đổi size hoặc phối màu miễn phí trong 30 ngày tận nhà, bảo hành keo 12 tháng chính hãng.";
  }
  if (q.includes("ship") || q.includes("giao") || q.includes("2h")) {
    return "Miễn phí vận chuyển cho đơn từ 3.000.000₫. Nội thành TP.HCM, Hà Nội và Đà Nẵng có giao hỏa tốc 2H (+35.000₫).";
  }
  return "Mình chưa rõ ý câu hỏi này. Bạn thử hỏi về size (VD: “chân 26cm”), “đôi nhẹ nhất”, “mã giảm giá”, hoặc “đổi trả”.";
}

export default function VeloxFloatingTools({
  catalog = SHOES,
  cur,
  selectedSize,
  onSelectSize,
  onAddToCart,
  compareCount,
  onOpenCompare,
  onClearCompare,
  scrollPct,
  showStickyBuy,
  showBackTop,
  chatOpen,
  setChatOpen,
  toastMsg,
}) {
  const [spVisible, setSpVisible] = useState(false);
  const [spDismissed, setSpDismissed] = useState(false);
  const [spIdx, setSpIdx] = useState(0);
  const [sbMorphed, setSbMorphed] = useState(false);

  const [chatLog, setChatLog] = useState([
    {
      role: "bot",
      text: "Xin chào, bạn có thể bấm câu hỏi nhanh hoặc gõ trực tiếp (ví dụ: “đôi nào nhẹ nhất”, “chân 26cm”, “mã giảm giá”).",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const chatLogRef = useRef(null);

  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [chatLog]);

  // Thông báo đơn hàng gần đây
  useEffect(() => {
    if (spDismissed) return undefined;
    let hideTimer;
    let intervalTimer;
    const trigger = () => {
      setSpIdx((i) => (i + 1) % SP_EVENTS.length);
      setSpVisible(true);
      hideTimer = setTimeout(() => setSpVisible(false), 4600);
    };
    const startTimer = setTimeout(() => {
      trigger();
      intervalTimer = setInterval(trigger, 28000);
    }, 11000);
    return () => {
      clearTimeout(startTimer);
      clearTimeout(hideTimer);
      clearInterval(intervalTimer);
    };
  }, [spDismissed]);

  const shoe = catalog[cur] || catalog[0] || SHOES[0];
  const spEvent = SP_EVENTS[spIdx % SP_EVENTS.length];
  const spShoe = catalog[spEvent.idx % catalog.length] || SHOES[spEvent.idx];

  const pushChat = (text) => {
    if (!text.trim()) return;
    setChatLog((prev) => [
      ...prev,
      { role: "usr", text },
      { role: "bot", text: smartReply(text) },
    ]);
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    pushChat(chatInput);
    setChatInput("");
  };

  const handleStickyAdd = () => {
    onAddToCart(cur, selectedSize);
    setSbMorphed(true);
    setTimeout(() => setSbMorphed(false), 1100);
  };

  return (
    <>
      {/* Thanh mua nhanh khi cuộn qua Hero */}
      <div
        className={`sticky-buy${showStickyBuy && compareCount === 0 ? " show" : ""}`}
        role="region"
        aria-label="Mua nhanh mẫu đang xem"
      >
        <div className="sb-thumb">
          <VeloxFitImg shoe={shoe} width={shoe.type === "sheet" ? 1600 : 420} />
        </div>
        <div className="sb-info">
          <strong>{shoe.model}</strong>
          <span>
            {shoe.colour} · {fmtVnd(shoe.price)}
          </span>
        </div>
        <select
          className="size-sel sb-sz-sel"
          aria-label="Chọn size nhanh"
          value={selectedSize}
          onChange={(e) => onSelectSize(e.target.value)}
        >
          {QUICK_SIZES.map((sz) => (
            <option key={sz} value={sz}>
              EU {sz}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`btn btn-primary btn-sm${sbMorphed ? " morphed" : ""}`}
          style={{ height: 36 }}
          onClick={handleStickyAdd}
        >
          {sbMorphed ? (
            <>
              <VeloxIcon name="check" />
              <span>Đã thêm</span>
            </>
          ) : (
            "Thêm vào giỏ"
          )}
        </button>
      </div>

      {/* Thanh so sánh dính đáy */}
      <div
        className={`compare-bar${compareCount > 0 ? " show" : ""}`}
        role="region"
        aria-label="Thanh so sánh sản phẩm"
      >
        <span style={{ fontSize: 13 }}>
          Đã chọn so sánh <strong className="mono">{compareCount}</strong>/3 đôi
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button type="button" className="btn btn-invert btn-sm" onClick={onOpenCompare}>
            So sánh
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ color: "var(--dark-muted)" }}
            onClick={onClearCompare}
          >
            Bỏ chọn
          </button>
        </div>
      </div>

      {/* Thông báo đơn hàng gần đây */}
      <div
        className={`activity-note${spVisible && !spDismissed ? " show" : ""}`}
        role="status"
        aria-live="polite"
      >
        <div className="sp-thumb">
          <VeloxFitImg shoe={spShoe} width={spShoe.type === "sheet" ? 1600 : 420} />
        </div>
        <div style={{ fontSize: 12, lineHeight: 1.4, flex: 1, minWidth: 0 }}>
          <strong style={{ display: "block", fontWeight: 500, color: "var(--ink)" }}>
            {spEvent.name}
          </strong>
          <span style={{ color: "var(--ink-muted)" }}>
            đặt {spShoe.model} · EU {spEvent.sz}
          </span>
        </div>
        <button
          type="button"
          className="close-btn"
          style={{ width: 24, height: 24 }}
          aria-label="Đóng thông báo"
          onClick={() => {
            setSpDismissed(true);
            setSpVisible(false);
          }}
        >
          <VeloxIcon name="x" style={{ width: 14, height: 14 }} />
        </button>
      </div>

      {/* Hộp chat Stylist VÉLOX */}
      <div className={`chat-box${chatOpen ? " open" : ""}`} aria-label="Hỗ trợ Stylist VÉLOX">
        <div className="chat-head">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#4ADE80" }} />
            Stylist VÉLOX
          </span>
          <button
            type="button"
            style={{ color: "var(--dark-muted)", display: "grid", placeItems: "center" }}
            aria-label="Đóng hỗ trợ"
            onClick={() => setChatOpen(false)}
          >
            <VeloxIcon name="x" />
          </button>
        </div>
        <div className="chat-log" ref={chatLogRef}>
          {chatLog.map((m, i) => (
            <div key={i} className={`c-msg ${m.role}`}>
              {m.text}
            </div>
          ))}
        </div>
        <div className="chat-quick">
          {["Chọn size", "Mã giảm giá", "Đôi nhẹ nhất", "Đổi trả"].map((lbl) => (
            <button key={lbl} type="button" className="cq-btn" onClick={() => pushChat(lbl)}>
              {lbl}
            </button>
          ))}
        </div>
        <form className="chat-form" onSubmit={handleChatSubmit}>
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Nhập câu hỏi..."
            aria-label="Nhập câu hỏi"
          />
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            style={{ height: 34, padding: "0 10px" }}
            aria-label="Gửi"
          >
            <VeloxIcon name="send" style={{ width: 14, height: 14 }} />
          </button>
        </form>
      </div>

      {/* Công cụ nổi kèm vòng tiến độ cuộn */}
      <div className="float-tools">
        <button
          type="button"
          id="backTopBtn"
          className={`f-tool-btn${showBackTop ? " show" : ""}`}
          aria-label="Lên đầu trang"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <svg className="ring-svg" viewBox="0 0 42 42" aria-hidden="true">
            <circle className="ring-bg" cx="21" cy="21" r="19" />
            <circle
              className="ring-fg"
              cx="21"
              cy="21"
              r="19"
              style={{ strokeDashoffset: (120 - 120 * scrollPct).toFixed(1) }}
            />
          </svg>
          <VeloxIcon name="arrow-up" />
        </button>
        <button
          type="button"
          className="f-tool-btn"
          aria-label="Mở hỗ trợ"
          onClick={() => setChatOpen((o) => !o)}
        >
          <VeloxIcon name="chat" />
        </button>
      </div>

      {/* Toast */}
      <div className={`toast${toastMsg ? " show" : ""}`} role="status" aria-live="polite">
        {toastMsg}
      </div>
    </>
  );
}
