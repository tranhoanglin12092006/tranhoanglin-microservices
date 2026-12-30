import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { shippingService } from "../../services/shippingService";
import { formatCurrency } from "../../components/ProductCard";

const WEIGHT_PRESETS = [500, 800, 1200, 2000];

const CARRIER_CHIPS = [
  "GHN",
  "GHTK",
  "Vietnam Post",
  "BEST Express",
  "J&T Express",
  "SPX Express",
];

function parseEtaDays(expected = "") {
  const m = String(expected).match(/(\d+)/);
  return m ? Number(m[1]) : 99;
}

export default function ShippingRatePage() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith("/admin");
  const [cities, setCities] = useState([]);
  const [fromDistricts, setFromDistricts] = useState([]);
  const [toDistricts, setToDistricts] = useState([]);

  const [fromCity, setFromCity] = useState("");
  const [fromDistrict, setFromDistrict] = useState("");
  const [toCity, setToCity] = useState("");
  const [toDistrict, setToDistrict] = useState("");

  const [weight, setWeight] = useState(800);
  const [cod, setCod] = useState(500000);
  const [length, setLength] = useState(32);
  const [width, setWidth] = useState(22);
  const [height, setHeight] = useState(12);

  const [rates, setRates] = useState([]);
  const [sortBy, setSortBy] = useState("price"); // "price" | "speed"
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    shippingService
      .getGoshipCities()
      .then((res) => {
        if (res?.ok && Array.isArray(res.data)) {
          const sorted = res.data
            .slice()
            .sort((a, b) => String(a.name).localeCompare(String(b.name), "vi"));
          setCities(sorted);
          const hcm = sorted.find((c) => String(c.name).includes("Hồ Chí Minh"));
          const hn = sorted.find((c) => String(c.name).includes("Hà Nội"));
          if (hcm) setFromCity(String(hcm.id));
          if (hn) setToCity(String(hn.id));
        }
      })
      .catch(() => setError("Không thể tải danh sách tỉnh/thành từ Goship API (:8082)."));
  }, []);

  useEffect(() => {
    if (!fromCity) {
      setFromDistricts([]);
      setFromDistrict("");
      return;
    }
    shippingService
      .getGoshipDistricts(fromCity)
      .then((res) => {
        const list = res?.ok && Array.isArray(res.data) ? res.data : [];
        setFromDistricts(list);
        setFromDistrict((prev) => (list.some((d) => String(d.id) === String(prev)) ? prev : list[0] ? String(list[0].id) : ""));
      })
      .catch(() => setFromDistricts([]));
  }, [fromCity]);

  useEffect(() => {
    if (!toCity) {
      setToDistricts([]);
      setToDistrict("");
      return;
    }
    shippingService
      .getGoshipDistricts(toCity)
      .then((res) => {
        const list = res?.ok && Array.isArray(res.data) ? res.data : [];
        setToDistricts(list);
        setToDistrict((prev) => (list.some((d) => String(d.id) === String(prev)) ? prev : list[0] ? String(list[0].id) : ""));
      })
      .catch(() => setToDistricts([]));
  }, [toCity]);

  const sortedRates = useMemo(() => {
    const list = rates.slice();
    if (sortBy === "speed") {
      list.sort(
        (a, b) =>
          parseEtaDays(a.expected) - parseEtaDays(b.expected) ||
          Number(a.total_fee || 0) - Number(b.total_fee || 0)
      );
    } else {
      list.sort((a, b) => Number(a.total_fee || 0) - Number(b.total_fee || 0));
    }
    return list;
  }, [rates, sortBy]);

  const priceStats = useMemo(() => {
    if (rates.length === 0) return null;
    const fees = rates.map((r) => Number(r.total_fee || 0));
    const min = Math.min(...fees);
    const max = Math.max(...fees);
    const minEta = Math.min(...rates.map((r) => parseEtaDays(r.expected)));
    return { min, max, spread: Math.max(0, max - min), minEta: minEta < 99 ? minEta : null };
  }, [rates]);

  const fromCityName = cities.find((c) => String(c.id) === String(fromCity))?.name || "";
  const toCityName = cities.find((c) => String(c.id) === String(toCity))?.name || "";

  function handleSwapRoute() {
    const prevFromC = fromCity;
    const prevFromD = fromDistrict;
    setFromCity(toCity);
    setFromDistrict(toDistrict);
    setToCity(prevFromC);
    setToDistrict(prevFromD);
  }

  async function handleCheckRates(e) {
    e.preventDefault();
    if (!fromCity || !fromDistrict || !toCity || !toDistrict) {
      setError("Vui lòng chọn đầy đủ Tỉnh/Thành và Quận/Huyện cho cả Nơi gửi và Nơi nhận.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      setSearched(true);
      const res = await shippingService.getGoshipRates({
        fromCity: String(fromCity),
        fromDistrict: String(fromDistrict),
        toCity: String(toCity),
        toDistrict: String(toDistrict),
        weight: Math.max(50, Number(weight) || 800),
        cod: Math.max(0, Number(cod) || 0),
        amount: Math.max(0, Number(cod) || 0),
        width: Math.max(1, Number(width) || 22),
        height: Math.max(1, Number(height) || 12),
        length: Math.max(1, Number(length) || 32),
      });
      if (res?.ok && Array.isArray(res.data)) {
        setRates(res.data);
      } else {
        setRates([]);
        setError(res?.message || "Không nhận được bảng giá từ Goship.");
      }
    } catch (err) {
      setRates([]);
      setError(err.response?.data?.message || "Không thể kết nối Order Service (:8082).");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    width: "100%",
    height: 38,
    padding: "0 11px",
    borderRadius: 9,
    border: "1px solid #d1d5db",
    fontSize: 13.5,
    background: "#fff",
    color: "#0f172a",
    outline: "none",
  };

  return (
    <div
      style={
        isAdmin
          ? { width: "100%", maxWidth: "none", margin: 0, padding: 0 }
          : { width: "100%", maxWidth: 1320, margin: "-16px auto 0", padding: "0 24px 28px" }
      }
    >
      {/* Hero Banner gọn, sắc nét theo ngôn ngữ VÉLOX STUDIO */}
      <section
        style={{
          background: "#111111",
          color: "#fff",
          borderRadius: 16,
          padding: "20px 26px",
          marginBottom: 18,
          position: "relative",
          overflow: "hidden",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "radial-gradient(circle at 92% 20%, rgba(16,185,129,0.22), transparent 45%), radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "auto, 18px 18px",
            pointerEvents: "none",
          }}
        />
        <div style={{ position: "relative", maxWidth: 740 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#34d399", marginBottom: 6 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#34d399", boxShadow: "0 0 0 4px rgba(52,211,153,0.18)" }} />
            Goship Live API · Báo giá thời gian thực
          </div>
          <h1 style={{ fontSize: "clamp(22px, 2.6vw, 30px)", fontWeight: 700, margin: 0, lineHeight: 1.18, letterSpacing: "-0.02em" }}>
            Tra cước đa hãng, nhanh chóng &amp; chính xác
          </h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
            {CARRIER_CHIPS.map((c) => (
              <span
                key={c}
                style={{
                  fontSize: 11.5,
                  fontWeight: 500,
                  padding: "3px 9px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.09)",
                  border: "1px solid rgba(255,255,255,0.14)",
                  color: "#e2e8f0",
                }}
              >
                {c}
              </span>
            ))}
          </div>
        </div>
        <div style={{ position: "relative", display: "flex", gap: 8 }}>
          <Link
            to="/track-order"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,0.22)",
              background: "rgba(255,255,255,0.06)",
              color: "#fff",
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            Tra cứu đơn hàng
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </section>

      {/* Bố cục 2 cột tận dụng chiều ngang, không còn margin thừa */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(310px, 380px) minmax(0, 1fr)",
          gap: 18,
          alignItems: "start",
        }}
      >
        {/* Cột trái: Bộ lọc tính cước */}
        <form
          onSubmit={handleCheckRates}
          style={{
            background: "#fff",
            border: "1px solid #e5e7eb",
            borderRadius: 16,
            padding: 18,
            display: "grid",
            gap: 14,
            boxShadow: "0 4px 18px rgba(15,23,42,0.04)",
          }}
        >
          <div style={{ padding: 12, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0", display: "grid", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: "#334155" }}>
                1. NƠI GỬI HÀNG
              </span>
              <span style={{ fontSize: 11, color: "#059669", fontWeight: 600 }}>Điểm lấy</span>
            </div>
            <select value={fromCity} onChange={(e) => setFromCity(e.target.value)} style={inputStyle}>
              <option value="">-- Chọn tỉnh/thành gửi --</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select value={fromDistrict} disabled={!fromCity} onChange={(e) => setFromDistrict(e.target.value)} style={inputStyle}>
              <option value="">-- Chọn quận/huyện gửi --</option>
              {fromDistricts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", margin: "-6px 0" }}>
            <button
              type="button"
              onClick={handleSwapRoute}
              title="Đảo chiều nơi gửi & nơi nhận"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 12px",
                borderRadius: 999,
                border: "1px solid #cbd5e1",
                background: "#fff",
                color: "#334155",
                fontSize: 11.5,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" />
              </svg>
              Đảo tuyến
            </button>
          </div>

          <div style={{ padding: 12, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0", display: "grid", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: "#334155" }}>
                2. NƠI NHẬN HÀNG
              </span>
              <span style={{ fontSize: 11, color: "#0284c7", fontWeight: 600 }}>Điểm giao</span>
            </div>
            <select value={toCity} onChange={(e) => setToCity(e.target.value)} style={inputStyle}>
              <option value="">-- Chọn tỉnh/thành nhận --</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select value={toDistrict} disabled={!toCity} onChange={(e) => setToDistrict(e.target.value)} style={inputStyle}>
              <option value="">-- Chọn quận/huyện nhận --</option>
              {toDistricts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#1e293b" }}>Cân nặng (gram)</label>
                <div style={{ display: "flex", gap: 4 }}>
                  {WEIGHT_PRESETS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWeight(w)}
                      style={{
                        padding: "2px 6px",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 600,
                        border: "1px solid",
                        borderColor: Number(weight) === w ? "#111111" : "#cbd5e1",
                        background: Number(weight) === w ? "#111111" : "#fff",
                        color: Number(weight) === w ? "#fff" : "#475569",
                        cursor: "pointer",
                      }}
                    >
                      {w >= 1000 ? `${w / 1000}kg` : `${w}g`}
                    </button>
                  ))}
                </div>
              </div>
              <input type="number" min="50" step="50" value={weight} onChange={(e) => setWeight(e.target.value)} style={inputStyle} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#1e293b", marginBottom: 5 }}>
                Thu hộ COD (₫)
              </label>
              <input type="number" min="0" step="10000" value={cod} onChange={(e) => setCod(e.target.value)} style={inputStyle} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              <div>
                <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#475569", marginBottom: 4 }}>Dài (cm)</label>
                <input type="number" min="1" value={length} onChange={(e) => setLength(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#475569", marginBottom: 4 }}>Rộng (cm)</label>
                <input type="number" min="1" value={width} onChange={(e) => setWidth(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#475569", marginBottom: 4 }}>Cao (cm)</label>
                <input type="number" min="1" value={height} onChange={(e) => setHeight(e.target.value)} style={inputStyle} />
              </div>
            </div>
          </div>

          {error && (
            <div style={{ padding: "9px 12px", borderRadius: 9, background: "#fee2e2", color: "#991b1b", fontSize: 12.5 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              height: 44,
              borderRadius: 11,
              border: "none",
              background: "#111111",
              color: "#fff",
              fontSize: 14,
              fontWeight: 700,
              cursor: loading ? "wait" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
            {loading ? "Đang lấy báo giá..." : "So sánh giá cước"}
          </button>
        </form>

        {/* Cột phải: Bảng kết quả thời gian thực */}
        <section style={{ display: "grid", gap: 14 }}>
          {/* Thanh KPI tóm tắt */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 }}>
            <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 13, padding: "12px 16px" }}>
              <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 500 }}>Số gói khả dụng</div>
              <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>
                {rates.length}
              </div>
            </div>
            <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 13, padding: "12px 16px" }}>
              <div style={{ fontSize: 11.5, color: "#166534", fontWeight: 600 }}>Cước thấp nhất</div>
              <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: "#15803d", marginTop: 2 }}>
                {priceStats ? formatCurrency(priceStats.min) : "—"}
              </div>
            </div>
            <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 13, padding: "12px 16px" }}>
              <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 500 }}>Giao nhanh nhất</div>
              <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 2 }}>
                {priceStats?.minEta != null ? `${priceStats.minEta} ngày` : "—"}
              </div>
            </div>
          </div>

          <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 16, overflow: "hidden", boxShadow: "0 4px 18px rgba(15,23,42,0.03)" }}>
            <div
              style={{
                padding: "13px 18px",
                borderBottom: "1px solid #e5e7eb",
                background: "#f8fafc",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <div>
                <h2 style={{ fontSize: 15.5, margin: 0, color: "#0f172a" }}>
                  Bảng báo giá theo thời gian thực
                </h2>
                {fromCityName && toCityName && (
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                    Tuyến: <strong>{fromCityName}</strong> → <strong>{toCityName}</strong> · {weight}g · COD {formatCurrency(cod)}
                  </div>
                )}
              </div>
              <div style={{ display: "inline-flex", background: "#e2e8f0", borderRadius: 9, padding: 3 }}>
                <button
                  type="button"
                  onClick={() => setSortBy("price")}
                  style={{
                    padding: "5px 11px",
                    borderRadius: 7,
                    border: "none",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    background: sortBy === "price" ? "#fff" : "transparent",
                    color: sortBy === "price" ? "#0f172a" : "#475569",
                  }}
                >
                  Rẻ nhất
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy("speed")}
                  style={{
                    padding: "5px 11px",
                    borderRadius: 7,
                    border: "none",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    background: sortBy === "speed" ? "#fff" : "transparent",
                    color: sortBy === "speed" ? "#0f172a" : "#475569",
                  }}
                >
                  Nhanh nhất
                </button>
              </div>
            </div>

            {loading ? (
              <div style={{ padding: 20, display: "grid", gap: 10 }}>
                {[1, 2, 3].map((k) => (
                  <div key={k} style={{ height: 64, borderRadius: 12, background: "linear-gradient(90deg,#f1f5f9,#e2e8f0,#f1f5f9)", opacity: 0.7 }} />
                ))}
              </div>
            ) : sortedRates.length === 0 ? (
              <div style={{ padding: "48px 20px", textAlign: "center", color: "#64748b" }}>
                <div style={{ display: "inline-flex", width: 46, height: 46, borderRadius: "50%", background: "#f1f5f9", alignItems: "center", justifyContent: "center", marginBottom: 10, color: "#475569" }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" />
                    <circle cx="5.5" cy="18.5" r="2.5" />
                    <circle cx="18.5" cy="18.5" r="2.5" />
                  </svg>
                </div>
                <div style={{ fontSize: 14.5, fontWeight: 600, color: "#334155" }}>
                  {searched ? "Không có gói cước khả dụng cho tuyến này" : "Sẵn sàng so sánh cước vận chuyển"}
                </div>
                <div style={{ fontSize: 13, marginTop: 4 }}>
                  {searched
                    ? "Hãy thử chọn lại Quận/Huyện hoặc thay đổi cân nặng kiện hàng."
                    : "Chọn Nơi gửi, Nơi nhận bên trái rồi bấm \"So sánh giá cước\" để xem báo giá trực tiếp từ Goship."}
                </div>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 0 }}>
                {sortedRates.map((r, idx) => {
                  const fee = Number(r.total_fee || 0);
                  const isCheapest = priceStats && fee === priceStats.min;
                  const isFastest = priceStats?.minEta != null && parseEtaDays(r.expected) === priceStats.minEta;
                  return (
                    <div
                      key={`${r.id || r.carrier_name}-${idx}`}
                      style={{
                        padding: "14px 18px",
                        borderBottom: idx < sortedRates.length - 1 ? "1px solid #f1f5f9" : "none",
                        background: isCheapest ? "#f0fdf4" : "#fff",
                        display: "grid",
                        gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 1fr) auto",
                        gap: 14,
                        alignItems: "center",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                        <div style={{ width: 42, height: 42, borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, overflow: "hidden" }}>
                          {r.carrier_logo ? (
                            <img src={r.carrier_logo} alt={r.carrier_name} style={{ width: 32, height: 32, objectFit: "contain" }} />
                          ) : (
                            <span style={{ fontSize: 11, fontWeight: 800, color: "#334155" }}>
                              {String(r.carrier_short_name || r.carrier_name || "VC").slice(0, 4).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                            <strong style={{ fontSize: 14.5, color: "#0f172a" }}>{r.carrier_name}</strong>
                            {isCheapest && (
                              <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 7px", borderRadius: 999, background: "#16a34a", color: "#fff" }}>
                                Rẻ nhất
                              </span>
                            )}
                            {isFastest && (
                              <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 7px", borderRadius: 999, background: "#0284c7", color: "#fff" }}>
                                Nhanh nhất
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 12.5, color: "#64748b", marginTop: 2 }}>
                            Gói: <strong style={{ color: "#334155" }}>{r.service}</strong>
                            {r.cod_fee ? ` · Phí COD ${formatCurrency(r.cod_fee)}` : ""}
                            {r.insurrance_fee ? ` · BH ${formatCurrency(r.insurrance_fee)}` : ""}
                          </div>
                        </div>
                      </div>

                      <div style={{ fontSize: 13, color: "#334155" }}>
                        <div style={{ fontWeight: 600 }}>{r.expected || "Liên hệ hãng"}</div>
                        {r.report?.success_percent != null && (
                          <div style={{ fontSize: 11.5, color: "#059669", marginTop: 2 }}>
                            Tỷ lệ giao thành công: <strong>{r.report.success_percent}%</strong>
                          </div>
                        )}
                      </div>

                      <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <div className="mono" style={{ fontSize: 18, fontWeight: 800, color: isCheapest ? "#15803d" : "#0f172a" }}>
                          {formatCurrency(fee)}
                        </div>
                        <div className="mono" style={{ fontSize: 11.5, color: "#64748b", marginTop: 1 }}>
                          Tổng thu: {formatCurrency(r.total_amount || 0)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
