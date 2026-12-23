import { useEffect, useRef, useState } from "react";
import VeloxIcon from "./VeloxIcons";
import VeloxFitImg from "./VeloxFitImg";
import { readStoredUser } from "./VeloxAuthModal";
import {
  EU_SIZES,
  SHOP_CONFIG,
  SHOES,
  SIZE_TABLE,
  calcEuSizeFromCm,
  fmtNum,
  fmtVnd,
} from "../../data/veloxData";

const STAT_LABELS = ["Độ êm Plushfoam", "Trọng lượng nhẹ", "Độ bám GripLock", "Thoáng khí 3D"];
const TRACK_STEPS = ["Đã đặt", "Đóng gói", "Đang giao", "Hoàn tất"];
const TIME_SLOTS = ["09:30", "13:30", "16:30", "19:30"];

export default function VeloxModals({
  catalog = SHOES,
  activePanel,
  qvIdx,
  qvSize,
  setQvIdx,
  setQvSize,
  compareList,
  orders,
  bookings,
  memberPoints,
  trackCode,
  setTrackCode,
  bookingStoreCity,
  setBookingStoreCity,
  cartTotal,
  onClose,
  onFocusHero,
  onOpenQuickView,
  onAddToCartAndOpenCart,
  onOpenTrack,
  onAdvanceOrder,
  onCancelOrder,
  onCopyText,
  onSubmitOrder,
  onSubmitBooking,
  onCancelBooking,
  onSubmitReview,
  onShowToast,
}) {
  const [searchQ, setSearchQ] = useState("");
  const searchInputRef = useRef(null);

  // Checkout state
  const [chkName, setChkName] = useState("");
  const [chkPhone, setChkPhone] = useState("");
  const [chkAddr, setChkAddr] = useState("");
  const [shipFee, setShipFee] = useState(0);
  const [shipMethodLbl, setShipMethodLbl] = useState("Tiêu chuẩn");
  const [payMethod, setPayMethod] = useState("COD");
  const [placedOrderCode, setPlacedOrderCode] = useState("");

  // Booking state
  const tomorrowIso = new Date(Date.now() + 86400000).toISOString().split("T")[0];
  const todayIso = new Date().toISOString().split("T")[0];
  const [bookName, setBookName] = useState("");
  const [bookPhone, setBookPhone] = useState("");
  const [bookDate, setBookDate] = useState(tomorrowIso);
  const [bookSlot, setBookSlot] = useState("09:30");
  const [bookingDone, setBookingDone] = useState(null);

  // Review state
  const [revName, setRevName] = useState("");
  const [revCity, setRevCity] = useState("");
  const [revModel, setRevModel] = useState((catalog[0] || SHOES[5]).model);
  const [revBody, setRevBody] = useState("");

  // Size calc state
  const [cmInput, setCmInput] = useState("");
  const [cmOut, setCmOut] = useState("");

  // Track input state
  const [trackInput, setTrackInput] = useState(trackCode || "");

  useEffect(() => {
    setTrackInput(trackCode || "");
  }, [trackCode]);

  useEffect(() => {
    if (activePanel === "searchModal") {
      setSearchQ("");
      setTimeout(() => searchInputRef.current?.focus(), 60);
    } else if (activePanel === "checkoutModal") {
      setPlacedOrderCode("");
      const u = readStoredUser();
      if (u) {
        setChkName(u.fullName || "");
        setChkPhone(u.phone || "");
        setChkAddr(u.address || "");
      }
    } else if (activePanel === "bookingModal") {
      setBookingDone(null);
      const u = readStoredUser();
      if (u) {
        setBookName((prev) => prev || u.fullName || "");
        setBookPhone((prev) => prev || u.phone || "");
      }
    }
  }, [activePanel]);

  const qvShoe = catalog[qvIdx] || catalog[0] || SHOES[5];
  const searchResults = catalog.map((s, i) => ({ s, i })).filter(({ s }) => {
    const term = searchQ.trim().toLowerCase();
    if (!term) return true;
    return (
      s.model.toLowerCase().includes(term) ||
      s.colour.toLowerCase().includes(term) ||
      s.purposeLbl.toLowerCase().includes(term)
    );
  });

  const cmpItems = compareList.map((i) => catalog[i]).filter(Boolean);
  const minW = cmpItems.length ? Math.min(...cmpItems.map((x) => x.weightNum)) : 0;
  const maxCush = cmpItems.length ? Math.max(...cmpItems.map((x) => x.stats[0])) : 0;
  const maxGrip = cmpItems.length ? Math.max(...cmpItems.map((x) => x.stats[2])) : 0;
  const maxAir = cmpItems.length ? Math.max(...cmpItems.map((x) => x.stats[3])) : 0;

  const trackedOrder = orders.find(
    (o) => o.id.toUpperCase() === (trackCode || "").trim().toUpperCase()
  );

  const effectiveShipFee =
    shipFee === 0 ? (cartTotal >= SHOP_CONFIG.freeShipThreshold ? 0 : 30000) : shipFee;
  const remPoints = Math.max(0, 3000 - memberPoints);

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    const cleanPhone = chkPhone.replace(/\s+/g, "");
    if (!/^[0-9+]{9,12}$/.test(cleanPhone)) {
      onShowToast("Số điện thoại chưa đúng định dạng");
      return;
    }
    const code = await onSubmitOrder({
      customerName: chkName.trim(),
      phone: cleanPhone,
      shippingAddress: chkAddr.trim(),
      pay: payMethod,
      ship: shipMethodLbl,
      shipFee: effectiveShipFee,
    });
    if (code) {
      setPlacedOrderCode(code);
      setChkName("");
      setChkPhone("");
      setChkAddr("");
    }
  };

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    const rec = onSubmitBooking({
      store: bookingStoreCity,
      name: bookName.trim(),
      phone: bookPhone.trim(),
      date: bookDate,
      slot: bookSlot,
    });
    setBookingDone(rec);
    setBookName("");
    setBookPhone("");
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    onSubmitReview({
      name: revName.trim(),
      city: revCity.trim(),
      model: revModel,
      text: revBody.trim(),
    });
    setRevName("");
    setRevCity("");
    setRevBody("");
  };

  const handleCalcSize = () => {
    const cm = parseFloat(cmInput);
    if (!cm || cm < 21 || cm > 30) {
      setCmOut("Vui lòng nhập chiều dài chân từ 21 đến 30 cm");
      return;
    }
    const eu = calcEuSizeFromCm(cm);
    setCmOut(
      `Gợi ý cho chân ${cm} cm: Size EU ${eu} (chân bè ngang có thể tăng lên EU ${Math.min(
        45,
        eu + 1
      )})`
    );
  };

  return (
    <>
      {/* SEARCH MODAL */}
      <div
        className={`modal${activePanel === "searchModal" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Tìm kiếm"
      >
        <div className="m-box">
          <div className="m-head">
            <h2>Tìm kiếm 12 phối màu</h2>
            <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng tìm kiếm">
              <VeloxIcon name="x" />
            </button>
          </div>
          <input
            ref={searchInputRef}
            type="text"
            className="text-input"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Tên giày, phối màu hoặc mục đích chạy"
            style={{ width: "100%" }}
          />
          <div className="search-list">
            {searchResults.length === 0 ? (
              <div style={{ textAlign: "center", padding: 24, color: "var(--ink-muted)", fontSize: 13 }}>
                Không tìm thấy mẫu giày phù hợp
              </div>
            ) : (
              searchResults.map(({ s, i }) => (
                <div key={s.num} className="search-item">
                  <div className="c-thumb">
                    <VeloxFitImg shoe={s} width={s.type === "sheet" ? 1600 : 420} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>
                      {s.model} · {s.colour}
                    </div>
                    <div className="mono" style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
                      {fmtVnd(s.price)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      onClose();
                      onFocusHero(i);
                    }}
                  >
                    Sân khấu
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenQuickView(i)}
                  >
                    Xem
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* QUICK VIEW MODAL */}
      <div
        className={`modal${activePanel === "qvModal" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Xem nhanh sản phẩm"
      >
        <div className="m-box wide">
          <div className="m-head">
            <h2>{qvShoe.model}</h2>
            <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng xem nhanh">
              <VeloxIcon name="x" />
            </button>
          </div>
          <div className="qv-grid">
            <div className="qv-preview">
              <div style={{ width: "88%" }}>
                <VeloxFitImg shoe={qvShoe} width={qvShoe.type === "sheet" ? 1600 : 420} />
              </div>
              <div className="qv-swatches" aria-label="Chuyển nhanh phối màu">
                {catalog.map((s, i) => (
                  <button
                    key={s.id ?? s.num}
                    type="button"
                    className={`qv-sw${i === qvIdx ? " active" : ""}`}
                    aria-label={`Chuyển sang ${s.model}`}
                    title={s.model}
                    onClick={() => setQvIdx(i)}
                  >
                    <span style={{ background: s.palette.swatch }} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="qv-sub">
                #{qvShoe.num} · {qvShoe.colour} · {qvShoe.weight} · {qvShoe.stock}
              </div>
              <div className="qv-price">{fmtVnd(qvShoe.price)}</div>
              <p style={{ fontSize: 13, color: "var(--ink-secondary)", marginBottom: 14, lineHeight: 1.55 }}>
                {qvShoe.desc}
              </p>
              {qvShoe.stats.map((val, i) => (
                <div key={STAT_LABELS[i]} className="meter">
                  <div className="meter-top">
                    <span>{STAT_LABELS[i]}</span>
                    <span className="mono">{val}%</span>
                  </div>
                  <div className="meter-bar">
                    <div className="meter-fill" style={{ width: `${val}%` }} />
                  </div>
                </div>
              ))}
              <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-secondary)", marginTop: 14 }}>
                Chọn size EU
              </div>
              <div className="qv-sizes">
                {EU_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`qv-sz${qvSize === sz ? " active" : ""}`}
                    onClick={() => setQvSize(sz)}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onAddToCartAndOpenCart(qvIdx, qvSize)}
                >
                  Thêm vào giỏ
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    onClose();
                    onFocusHero(qvIdx);
                  }}
                >
                  Xem trên sân khấu
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* COMPARE MODAL */}
      <div
        className={`modal${activePanel === "compareModal" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="So sánh thông số"
      >
        <div className="m-box wide">
          <div className="m-head">
            <h2>So sánh thông số trực tiếp</h2>
            <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng so sánh">
              <VeloxIcon name="x" />
            </button>
          </div>
          <div className="cmp-grid">
            {compareList.map((idx) => {
              const s = catalog[idx];
              if (!s) return null;
              return (
                <div key={idx} className="cmp-col">
                  <div
                    style={{
                      background: "var(--surface-raised)",
                      border: "1px solid var(--hairline)",
                      borderRadius: "var(--r-sm)",
                      padding: 12,
                    }}
                  >
                    <VeloxFitImg shoe={s} width={s.type === "sheet" ? 1600 : 420} />
                  </div>
                  <strong style={{ fontSize: 15, fontWeight: 500 }}>{s.model}</strong>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                    {s.colour} · {s.purposeLbl}
                  </div>
                  <div
                    className="mono"
                    style={{
                      fontSize: 15,
                      fontWeight: 500,
                      padding: "4px 0 8px",
                      borderBottom: "1px solid var(--hairline)",
                    }}
                  >
                    {fmtVnd(s.price)}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <span style={{ color: "var(--ink-muted)" }}>Trọng lượng</span>
                    <span className={`mono${s.weightNum === minW ? " cmp-best" : ""}`}>{s.weight}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <span style={{ color: "var(--ink-muted)" }}>Độ êm</span>
                    <span className={`mono${s.stats[0] === maxCush ? " cmp-best" : ""}`}>{s.stats[0]}%</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <span style={{ color: "var(--ink-muted)" }}>Độ bám</span>
                    <span className={`mono${s.stats[2] === maxGrip ? " cmp-best" : ""}`}>{s.stats[2]}%</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <span style={{ color: "var(--ink-muted)" }}>Thoáng khí</span>
                    <span className={`mono${s.stats[3] === maxAir ? " cmp-best" : ""}`}>{s.stats[3]}%</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ marginTop: 8 }}
                    onClick={() => onAddToCartAndOpenCart(idx)}
                  >
                    Thêm vào giỏ
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ORDER TRACKING MODAL */}
      <div
        className={`modal${activePanel === "trackModal" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Tra cứu đơn hàng"
      >
        <div className="m-box">
          <div className="m-head">
            <h2>Tra cứu đơn hàng</h2>
            <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng tra cứu">
              <VeloxIcon name="x" />
            </button>
          </div>
          <div className="input-row" style={{ marginBottom: 12 }}>
            <input
              type="text"
              className="text-input"
              value={trackInput}
              onChange={(e) => setTrackInput(e.target.value)}
              placeholder="Mã đơn (VD: VLX-2026-8888)"
              style={{ textTransform: "uppercase" }}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setTrackCode(trackInput)}
            >
              Tra cứu
            </button>
          </div>
          <div className="chip-row">
            {orders.slice(0, 5).map((o) => (
              <button
                key={o.id}
                type="button"
                className="order-chip"
                onClick={() => {
                  setTrackInput(o.id);
                  setTrackCode(o.id);
                }}
              >
                {o.id}
              </button>
            ))}
          </div>
          <div
            style={{
              background: "var(--bg)",
              border: "1px solid var(--hairline)",
              borderRadius: "var(--r-md)",
              padding: 16,
            }}
          >
            {!trackedOrder ? (
              <p style={{ fontSize: 13, color: "var(--danger)", fontWeight: 500 }}>
                Không tìm thấy mã đơn hàng. Thử mã VLX-2026-8888 hoặc mã bạn vừa đặt.
              </p>
            ) : (
              <>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: 13,
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <strong className="mono" style={{ fontWeight: 500 }}>
                      {trackedOrder.id}
                    </strong>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ height: 24, padding: "0 6px", fontSize: 11 }}
                      onClick={() => onCopyText(trackedOrder.id, `Đã sao chép ${trackedOrder.id}`)}
                    >
                      Chép mã
                    </button>
                  </span>
                  <span style={{ color: "var(--ink-muted)" }}>
                    {trackedOrder.date} · {trackedOrder.pay}
                    {trackedOrder.ship ? ` · ${trackedOrder.ship}` : ""}
                  </span>
                </div>
                <div className="timeline">
                  {TRACK_STEPS.map((st, i) => (
                    <div key={st} className={`t-step${i <= trackedOrder.status ? " done" : ""}`}>
                      <div className="t-dot">
                        {i <= trackedOrder.status ? (
                          <VeloxIcon name="check" style={{ width: 14, height: 14 }} />
                        ) : (
                          i + 1
                        )}
                      </div>
                      <span>{st}</span>
                    </div>
                  ))}
                </div>
                <div style={{ borderTop: "1px solid var(--hairline)", paddingTop: 12 }}>
                  {trackedOrder.items.map((it, idx) => {
                    const s = catalog[it.idx] || catalog.find((x) => x.productId === it.productId) || SHOES[5];
                    return (
                      <div
                        key={idx}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 13,
                          padding: "4px 0",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        <span>
                          {s.model} (EU {it.size}) × {it.qty}
                        </span>
                        <span className="mono" style={{ color: "var(--ink)" }}>
                          {fmtVnd(s.price * it.qty)}
                        </span>
                      </div>
                    );
                  })}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 14,
                      fontWeight: 500,
                      marginTop: 8,
                      paddingTop: 8,
                      borderTop: "1px solid var(--hairline)",
                    }}
                  >
                    <span>Tổng thanh toán</span>
                    <span className="mono">{fmtVnd(trackedOrder.total)}</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                  {trackedOrder.status < 3 && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onAdvanceOrder(trackedOrder.id)}
                    >
                      Mô phỏng cập nhật bước
                    </button>
                  )}
                  {trackedOrder.status <= 1 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: "var(--danger)" }}
                      onClick={() => onCancelOrder(trackedOrder.id)}
                    >
                      Hủy đơn hàng
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* MEMBER PROFILE MODAL */}
      <div
        className={`modal${activePanel === "memberModal" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Hồ sơ thành viên Gold"
      >
        <div className="m-box">
          <div className="m-head">
            <h2>Thành viên VÉLOX Gold</h2>
            <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng hồ sơ">
              <VeloxIcon name="x" />
            </button>
          </div>
          <div
            style={{
              background: "var(--dark)",
              color: "var(--dark-ink)",
              borderRadius: "var(--r-lg)",
              padding: 20,
              marginBottom: 16,
              border: "1px solid var(--dark-hairline)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div>
                <div style={{ fontSize: 12, color: "var(--dark-muted)" }}>Điểm tích lũy hiện tại</div>
                <div className="mono" style={{ fontSize: 28, fontWeight: 500, marginTop: 4 }}>
                  {fmtNum(memberPoints)}
                </div>
              </div>
              <span
                style={{
                  border: "1px solid rgba(245,245,242,0.24)",
                  padding: "4px 10px",
                  borderRadius: "var(--r-xs)",
                  fontSize: 12,
                  fontWeight: 500,
                }}
              >
                {remPoints === 0 ? "Hạng Platinum" : "Hạng Gold"}
              </span>
            </div>
            <div style={{ marginTop: 16, fontSize: 12, color: "var(--dark-muted)" }}>
              {remPoints === 0
                ? "Đã đạt hạng Platinum · Miễn phí vận chuyển trọn đời"
                : `Còn ${fmtNum(remPoints)} điểm để đạt hạng Platinum`}
            </div>
            <div
              style={{
                height: 4,
                borderRadius: 2,
                background: "rgba(245,245,242,0.16)",
                marginTop: 8,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  background: "var(--dark-ink)",
                  width: `${Math.min(100, (memberPoints / 3000) * 100)}%`,
                  transition: "width 360ms var(--ease)",
                }}
              />
            </div>
          </div>
          <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Mã ưu đãi hiện có</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
            <div
              style={{
                background: "var(--bg)",
                border: "1px solid var(--hairline)",
                padding: 12,
                borderRadius: "var(--r-sm)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <strong className="mono" style={{ fontSize: 13, fontWeight: 500 }}>GIAM10</strong>
                <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Giảm 10% (từ 500K)</div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onCopyText("GIAM10", "Đã sao chép mã GIAM10")}
              >
                Chép
              </button>
            </div>
            <div
              style={{
                background: "var(--bg)",
                border: "1px solid var(--hairline)",
                padding: 12,
                borderRadius: "var(--r-sm)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <strong className="mono" style={{ fontSize: 13, fontWeight: 500 }}>GIAM500K</strong>
                <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Giảm 500K (từ 5tr)</div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onCopyText("GIAM500K", "Đã sao chép mã GIAM500K")}
              >
                Chép
              </button>
            </div>
          </div>
          <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Lịch sử đơn hàng</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 140, overflowY: "auto" }}>
            {orders.map((o) => (
              <div
                key={o.id}
                style={{
                  background: "var(--bg)",
                  border: "1px solid var(--hairline)",
                  padding: "10px 12px",
                  borderRadius: "var(--r-sm)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 13,
                }}
              >
                <div>
                  <strong className="mono" style={{ fontWeight: 500 }}>{o.id}</strong>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                    {o.date} · {fmtVnd(o.total)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onOpenTrack(o.id)}
                >
                  Theo dõi
                </button>
              </div>
            ))}
          </div>
          {bookings.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Lịch hẹn đo chân 3D</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {bookings.slice(0, 5).map((bk) => (
                  <div
                    key={bk.id}
                    style={{
                      background: "var(--bg)",
                      border: "1px solid var(--hairline)",
                      padding: "10px 12px",
                      borderRadius: "var(--r-sm)",
                      fontSize: 12,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <div>
                      <strong className="mono" style={{ fontWeight: 500 }}>{bk.id}</strong> · {bk.date} {bk.slot}
                      <div style={{ color: "var(--ink-muted)" }}>{bk.store}</div>
                    </div>
                    <button
                      type="button"
                      className="rm-btn"
                      onClick={() => onCancelBooking(bk.id)}
                    >
                      Hủy lịch
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CHECKOUT MODAL */}
      <div
        className={`modal${activePanel === "checkoutModal" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Thanh toán đơn hàng"
      >
        <div className="m-box">
          <div className="m-head">
            <h2>Thanh toán đơn hàng</h2>
            <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng thanh toán">
              <VeloxIcon name="x" />
            </button>
          </div>
          {!placedOrderCode ? (
            <form onSubmit={handleCheckoutSubmit}>
              <div className="f-row-2">
                <div className="f-group">
                  <label htmlFor="chkName">Họ và tên</label>
                  <input
                    type="text"
                    id="chkName"
                    className="text-input"
                    style={{ width: "100%" }}
                    value={chkName}
                    onChange={(e) => setChkName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    required
                  />
                </div>
                <div className="f-group">
                  <label htmlFor="chkPhone">Số điện thoại</label>
                  <input
                    type="tel"
                    id="chkPhone"
                    className="text-input"
                    style={{ width: "100%" }}
                    value={chkPhone}
                    onChange={(e) => setChkPhone(e.target.value)}
                    placeholder="0901234567"
                    required
                  />
                </div>
              </div>
              <div className="f-group">
                <label htmlFor="chkAddr">Địa chỉ giao hàng</label>
                <input
                  type="text"
                  id="chkAddr"
                  className="text-input"
                  style={{ width: "100%" }}
                  value={chkAddr}
                  onChange={(e) => setChkAddr(e.target.value)}
                  placeholder="88 Nguyễn Huệ, Quận 1, TP.HCM"
                  required
                />
              </div>
              <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-secondary)", marginBottom: 6 }}>
                Phương thức vận chuyển
              </div>
              <div className="ship-opts">
                <button
                  type="button"
                  className={`ship-opt${shipFee === 0 ? " active" : ""}`}
                  onClick={() => {
                    setShipFee(0);
                    setShipMethodLbl("Tiêu chuẩn");
                  }}
                >
                  <span>Tiêu chuẩn (2–3 ngày)</span>
                  <span className="mono" style={{ fontSize: 11, color: "var(--ink-muted)" }}>
                    Miễn phí từ 3tr
                  </span>
                </button>
                <button
                  type="button"
                  className={`ship-opt${shipFee === 35000 ? " active" : ""}`}
                  onClick={() => {
                    setShipFee(35000);
                    setShipMethodLbl("Hỏa tốc 2H");
                  }}
                >
                  <span>Hỏa tốc 2H nội thành</span>
                  <span className="mono" style={{ fontSize: 11, color: "var(--ink-muted)" }}>
                    +35.000₫
                  </span>
                </button>
              </div>
              <div style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-secondary)", marginBottom: 6 }}>
                Phương thức thanh toán
              </div>
              <div className="pay-opts">
                {["COD", "VNPAY QR", "MoMo"].map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`pay-opt${payMethod === p ? " active" : ""}`}
                    onClick={() => setPayMethod(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div
                style={{
                  background: "var(--bg)",
                  border: "1px solid var(--hairline)",
                  padding: "12px 16px",
                  borderRadius: "var(--r-sm)",
                  marginBottom: 16,
                }}
              >
                <div className="summary-row" style={{ marginBottom: 4 }}>
                  <span>Phí vận chuyển</span>
                  <span className="mono">
                    {effectiveShipFee === 0 ? "Miễn phí" : fmtVnd(effectiveShipFee)}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 500 }}>
                  <span>Tổng thanh toán</span>
                  <span className="mono">{fmtVnd(cartTotal + effectiveShipFee)}</span>
                </div>
                <div style={{ fontSize: 12, color: "var(--positive)", marginTop: 4 }}>
                  Cộng 150 điểm thành viên Gold sau khi đặt
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-lg" style={{ width: "100%" }}>
                Xác nhận đặt hàng
              </button>
            </form>
          ) : (
            <div style={{ textAlign: "center", padding: "16px 8px" }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: "var(--positive-bg)",
                  color: "var(--positive)",
                  display: "grid",
                  placeItems: "center",
                  margin: "0 auto 12px",
                }}
              >
                <VeloxIcon name="check-circle" className="ico ico-lg" />
              </div>
              <h3 style={{ fontSize: 20, fontWeight: 500, marginBottom: 6 }}>Đã tiếp nhận đơn hàng</h3>
              <p style={{ fontSize: 14, color: "var(--ink-secondary)", marginBottom: 12 }}>
                Bạn nhận thêm 150 điểm Gold. Mã đơn hàng của bạn:
              </p>
              <div
                className="mono"
                style={{
                  display: "inline-block",
                  padding: "8px 16px",
                  borderRadius: "var(--r-sm)",
                  background: "var(--dark)",
                  color: "var(--dark-ink)",
                  fontSize: 14,
                  marginBottom: 20,
                }}
              >
                {placedOrderCode}
              </div>
              <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenTrack(placedOrderCode)}
                >
                  Theo dõi đơn hàng
                </button>
                <button type="button" className="btn btn-secondary" onClick={onClose}>
                  Tiếp tục xem
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BOOKING MODAL */}
      <div
        className={`modal${activePanel === "bookingModal" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Đặt lịch đo chân 3D"
      >
        <div className="m-box">
          <div className="m-head">
            <h2>Đặt lịch đo chân 3D</h2>
            <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng đặt lịch">
              <VeloxIcon name="x" />
            </button>
          </div>
          {!bookingDone ? (
            <form onSubmit={handleBookingSubmit}>
              <div className="f-group">
                <label htmlFor="bookStore">Cửa hàng</label>
                <select
                  id="bookStore"
                  className="sort-select"
                  style={{ width: "100%" }}
                  value={bookingStoreCity}
                  onChange={(e) => setBookingStoreCity(e.target.value)}
                >
                  <option>TP.HCM — 88 Nguyễn Huệ, Q.1</option>
                  <option>Hà Nội — 24 Tràng Tiền, Hoàn Kiếm</option>
                  <option>Đà Nẵng — 112 Bạch Đằng, Hải Châu</option>
                </select>
              </div>
              <div className="f-row-2">
                <div className="f-group">
                  <label htmlFor="bookName">Họ và tên</label>
                  <input
                    type="text"
                    id="bookName"
                    className="text-input"
                    style={{ width: "100%" }}
                    value={bookName}
                    onChange={(e) => setBookName(e.target.value)}
                    placeholder="Tên của bạn"
                    required
                  />
                </div>
                <div className="f-group">
                  <label htmlFor="bookPhone">Số điện thoại</label>
                  <input
                    type="tel"
                    id="bookPhone"
                    className="text-input"
                    style={{ width: "100%" }}
                    value={bookPhone}
                    onChange={(e) => setBookPhone(e.target.value)}
                    placeholder="0901234567"
                    required
                  />
                </div>
              </div>
              <div className="f-group">
                <label htmlFor="bookDate">Ngày hẹn</label>
                <input
                  type="date"
                  id="bookDate"
                  className="text-input"
                  style={{ width: "100%" }}
                  min={todayIso}
                  value={bookDate}
                  onChange={(e) => setBookDate(e.target.value)}
                  required
                />
              </div>
              <div className="f-group">
                <label>Khung giờ</label>
                <div className="slot-grid">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`slot-btn${bookSlot === slot ? " active" : ""}`}
                      onClick={() => setBookSlot(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-lg" style={{ width: "100%", marginTop: 8 }}>
                Xác nhận lịch hẹn miễn phí
              </button>
            </form>
          ) : (
            <div style={{ textAlign: "center", padding: "16px 8px" }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: "var(--positive-bg)",
                  color: "var(--positive)",
                  display: "grid",
                  placeItems: "center",
                  margin: "0 auto 12px",
                }}
              >
                <VeloxIcon name="check-circle" className="ico ico-lg" />
              </div>
              <h3 style={{ fontSize: 19, fontWeight: 500, marginBottom: 6 }}>Đã đặt lịch đo chân 3D</h3>
              <p style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginBottom: 16 }}>
                Mã hẹn {bookingDone.id} tại {bookingDone.store} lúc {bookingDone.slot}, ngày {bookingDone.date}.
              </p>
              <button type="button" className="btn btn-primary" onClick={onClose}>
                Hoàn tất
              </button>
            </div>
          )}
        </div>
      </div>

      {/* WRITE REVIEW MODAL */}
      <div
        className={`modal${activePanel === "reviewModal" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Viết đánh giá"
      >
        <div className="m-box">
          <div className="m-head">
            <h2>Gửi đánh giá của bạn</h2>
            <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng đánh giá">
              <VeloxIcon name="x" />
            </button>
          </div>
          <form onSubmit={handleReviewSubmit}>
            <div className="f-row-2">
              <div className="f-group">
                <label htmlFor="revNameIn">Họ tên</label>
                <input
                  type="text"
                  id="revNameIn"
                  className="text-input"
                  style={{ width: "100%" }}
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  required
                />
              </div>
              <div className="f-group">
                <label htmlFor="revCityIn">Thành phố</label>
                <input
                  type="text"
                  id="revCityIn"
                  className="text-input"
                  style={{ width: "100%" }}
                  value={revCity}
                  onChange={(e) => setRevCity(e.target.value)}
                  placeholder="TP. Hồ Chí Minh"
                  required
                />
              </div>
            </div>
            <div className="f-group">
              <label htmlFor="revModelIn">Phối màu đã trải nghiệm</label>
              <select
                id="revModelIn"
                className="sort-select"
                style={{ width: "100%" }}
                value={revModel}
                onChange={(e) => setRevModel(e.target.value)}
              >
                {catalog.map((s) => (
                  <option key={s.id ?? s.num} value={s.model}>
                    {s.model} — {s.colour}
                  </option>
                ))}
              </select>
            </div>
            <div className="f-group">
              <label htmlFor="revBodyIn">Nhận xét thực tế</label>
              <textarea
                id="revBodyIn"
                className="text-area"
                value={revBody}
                onChange={(e) => setRevBody(e.target.value)}
                placeholder="Chia sẻ cảm nhận về độ êm, thoáng khí và chuẩn size..."
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-lg" style={{ width: "100%" }}>
              Đăng đánh giá
            </button>
          </form>
        </div>
      </div>

      {/* SHORTCUTS MODAL */}
      <div
        className={`modal${activePanel === "shortcutModal" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Phím tắt"
      >
        <div className="m-box" style={{ width: "min(420px, 100%)" }}>
          <div className="m-head">
            <h2>Phím tắt điều khiển</h2>
            <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng phím tắt">
              <VeloxIcon name="x" />
            </button>
          </div>
          <div className="sc-list">
            <div className="sc-row"><span>Đổi phối màu trước / sau</span><span><span className="kbd">←</span> <span className="kbd">→</span></span></div>
            <div className="sc-row"><span>Tìm kiếm nhanh</span><span className="kbd">/</span></div>
            <div className="sc-row"><span>Thêm đôi đang xem vào giỏ</span><span className="kbd">B</span></div>
            <div className="sc-row"><span>Lưu vào yêu thích</span><span className="kbd">Y</span></div>
            <div className="sc-row"><span>Mở bảng quy đổi size</span><span className="kbd">X</span></div>
            <div className="sc-row"><span>Chuyển nền Sáng / Tối</span><span className="kbd">T</span></div>
            <div className="sc-row"><span>Bật / tắt bảng phím tắt</span><span className="kbd">?</span></div>
            <div className="sc-row"><span>Đóng tất cả hộp thoại</span><span className="kbd">Esc</span></div>
          </div>
        </div>
      </div>

      {/* SIZE GUIDE MODAL */}
      <div
        className={`modal${activePanel === "sizeModal" ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Bảng quy đổi size"
      >
        <div className="m-box">
          <div className="m-head">
            <h2>Bảng quy đổi size EU</h2>
            <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng bảng size">
              <VeloxIcon name="x" />
            </button>
          </div>
          <div
            style={{
              background: "var(--bg)",
              border: "1px solid var(--hairline)",
              padding: 16,
              borderRadius: "var(--r-md)",
            }}
          >
            <label htmlFor="cmInput" style={{ fontSize: 13, fontWeight: 500, display: "block", marginBottom: 8 }}>
              Chiều dài bàn chân (cm)
            </label>
            <div className="input-row">
              <input
                type="number"
                id="cmInput"
                className="text-input"
                step="0.1"
                min="21"
                max="30"
                value={cmInput}
                onChange={(e) => setCmInput(e.target.value)}
                placeholder="Ví dụ: 25.8"
              />
              <button type="button" className="btn btn-primary" onClick={handleCalcSize}>
                Tính size
              </button>
            </div>
            {cmOut && (
              <div style={{ fontSize: 13, fontWeight: 500, color: "var(--ink)", marginTop: 8 }}>
                {cmOut}
              </div>
            )}
          </div>
          <table className="m-table">
            <thead>
              <tr>
                <th>EU</th>
                <th>US Nam</th>
                <th>UK</th>
                <th>Chiều dài (cm)</th>
              </tr>
            </thead>
            <tbody>
              {SIZE_TABLE.map(([eu, us, uk, cm]) => (
                <tr key={eu}>
                  <td>{eu}</td>
                  <td>{us}</td>
                  <td>{uk}</td>
                  <td>{cm.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
