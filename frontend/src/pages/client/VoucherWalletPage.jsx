import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { promotionService } from "../../services/promotionService";
import { formatCurrency } from "../../components/ProductCard";

function getVoucherState(v) {
  const now = Date.now();
  const startMs = v.startDate ? new Date(v.startDate).getTime() : null;
  const endMs = v.endDate ? new Date(v.endDate).getTime() : null;
  const used = Number(v.usedCount ?? 0);
  const limit = Number(v.usageLimit ?? 0);
  const soldOut = limit > 0 && used >= limit;
  const disabled = v.active === false;
  const notStarted = Boolean(startMs && now < startMs);
  const expired = Boolean(endMs && now > endMs);

  let hoursLeft = null;
  if (endMs && !expired) {
    hoursLeft = Math.max(1, Math.floor((endMs - now) / (1000 * 60 * 60)));
  }
  const expiringSoon = Boolean(hoursLeft !== null && hoursLeft <= 72 && !soldOut && !disabled && !notStarted);
  const usable = !disabled && !soldOut && !expired && !notStarted;

  let expiryText = "Không giới hạn thời gian";
  if (notStarted) {
    expiryText = `Bắt đầu: ${new Date(v.startDate).toLocaleString("vi-VN")}`;
  } else if (expired) {
    expiryText = `Đã hết hạn: ${new Date(v.endDate).toLocaleDateString("vi-VN")}`;
  } else if (hoursLeft !== null) {
    if (hoursLeft < 24) {
      expiryText = `Sắp hết hạn · Còn ${hoursLeft} giờ`;
    } else if (hoursLeft <= 72) {
      expiryText = `Sắp hết hạn · Còn ${Math.ceil(hoursLeft / 24)} ngày`;
    } else {
      expiryText = `HSD: ${new Date(v.endDate).toLocaleDateString("vi-VN")} · còn ${Math.ceil(hoursLeft / 24)} ngày`;
    }
  }

  return { used, limit, soldOut, disabled, notStarted, expired, expiringSoon, usable, expiryText };
}

export default function VoucherWalletPage() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("USABLE");
  const [keyword, setKeyword] = useState("");
  const [copiedCode, setCopiedCode] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
    let mounted = true;
    promotionService
      .getAll()
      .then((list) => {
        if (mounted) setVouchers(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (mounted) setError("Không thể tải kho voucher lúc này. Vui lòng thử lại sau.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const enriched = useMemo(
    () => vouchers.map((v) => ({ ...v, _meta: getVoucherState(v) })),
    [vouchers]
  );

  const counts = useMemo(() => ({
    all: enriched.length,
    usable: enriched.filter((v) => v._meta.usable).length,
    soon: enriched.filter((v) => v._meta.expiringSoon).length,
    expired: enriched.filter((v) => !v._meta.usable).length,
  }), [enriched]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return enriched.filter((v) => {
      if (tab === "USABLE" && !v._meta.usable) return false;
      if (tab === "SOON" && !v._meta.expiringSoon) return false;
      if (tab === "EXPIRED" && v._meta.usable) return false;
      if (!q) return true;
      return (v.code || "").toLowerCase().includes(q) || (v.description || "").toLowerCase().includes(q);
    });
  }, [enriched, tab, keyword]);

  function handleCopy(code) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(""), 1800);
  }

  return (
    <div style={{ maxWidth: 1380, margin: "-16px auto 0", padding: "0 20px 44px" }}>
      {/* Hero Banner */}
      <section
        style={{
          position: "relative",
          overflow: "hidden",
          background: "linear-gradient(125deg, #0b1220 0%, #162033 55%, #1e293b 100%)",
          color: "#ffffff",
          borderRadius: 16,
          padding: "22px 26px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 14,
          boxShadow: "0 8px 24px rgba(15, 23, 42, 0.12)",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            right: -60,
            top: -80,
            width: 260,
            height: 260,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(234,88,12,0.28) 0%, rgba(234,88,12,0) 70%)",
            pointerEvents: "none",
          }}
        />
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase", color: "#fbbf24", fontWeight: 700 }}>
            Kho Voucher · VÉLOX STUDIO
          </div>
          <h1 style={{ margin: "4px 0 6px", fontSize: 26, fontWeight: 800, letterSpacing: -0.3 }}>
            Săn mã giảm giá &amp; theo dõi hạn dùng
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", maxWidth: 560 }}>
            Lưu mã nhanh, kiểm tra điều kiện đơn tối thiểu, số lượt còn lại và thời hạn sử dụng trước khi thanh toán.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", position: "relative", zIndex: 1 }}>
          {[
            { label: "Có thể dùng", value: counts.usable, color: "#4ade80" },
            { label: "Sắp hết hạn", value: counts.soon, color: "#fbbf24" },
            { label: "Tổng voucher", value: counts.all, color: "#ffffff" },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: "rgba(255,255,255,0.09)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 12,
                padding: "10px 16px",
                minWidth: 108,
                backdropFilter: "blur(6px)",
              }}
            >
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>{stat.label}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: stat.color, lineHeight: 1.25 }}>{stat.value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Toolbar: Tabs + Search */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: "10px 14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 14,
        }}
      >
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[
            { key: "USABLE", label: `Có thể dùng (${counts.usable})` },
            { key: "SOON", label: `Sắp hết hạn (${counts.soon})` },
            { key: "ALL", label: `Tất cả (${counts.all})` },
            { key: "EXPIRED", label: `Hết hạn / Hết lượt (${counts.expired})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              style={{
                padding: "7px 14px",
                borderRadius: 999,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
                border: tab === t.key ? "1px solid #0f172a" : "1px solid #e2e8f0",
                background: tab === t.key ? "#0f172a" : "#f8fafc",
                color: tab === t.key ? "#ffffff" : "#334155",
                transition: "all 140ms ease",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div style={{ position: "relative", minWidth: 260, flex: "0 1 320px" }}>
          <input
            type="text"
            placeholder="Tìm mã voucher hoặc mô tả..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "7px 12px",
              borderRadius: 999,
              border: "1px solid #cbd5e1",
              fontSize: 12.5,
              background: "#f8fafc",
              color: "#0f172a",
              outline: "none",
            }}
          />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="state-box">Đang tải kho voucher...</div>}

      {!loading && filtered.length === 0 && (
        <div
          style={{
            background: "#ffffff",
            border: "1px dashed #cbd5e1",
            borderRadius: 14,
            padding: 36,
            textAlign: "center",
            color: "#64748b",
          }}
        >
          Chưa có voucher nào phù hợp.
        </div>
      )}

      {/* Shopee-style Perforated Ticket Grid (2 balanced columns on desktop) */}
      {!loading && filtered.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(430px, 1fr))",
            gap: 14,
          }}
        >
          {filtered.map((v) => {
            const m = v._meta;
            const pct = m.limit > 0 ? Math.min(100, Math.round((m.used / m.limit) * 100)) : 0;
            const isFreeship = String(v.code || "").toUpperCase().includes("FREESHIP");
            const stubBg = !m.usable
              ? "linear-gradient(160deg, #94a3b8 0%, #64748b 100%)"
              : isFreeship
                ? "linear-gradient(160deg, #059669 0%, #047857 100%)"
                : v.scope === "SPECIFIC"
                  ? "linear-gradient(160deg, #d97706 0%, #b45309 100%)"
                  : "linear-gradient(160deg, #ea580c 0%, #c2410c 100%)";
            const accentColor = !m.usable ? "#64748b" : isFreeship ? "#059669" : "#ea580c";
            const bigLabel = v.discountType === "PERCENT"
              ? `-${v.discountValue}%`
              : `-${Math.round(Number(v.discountValue || 0) / 1000)}K`;

            return (
              <article
                key={v.id}
                style={{
                  position: "relative",
                  display: "flex",
                  background: "#ffffff",
                  borderRadius: 14,
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 3px 12px rgba(15,23,42,0.05)",
                  overflow: "hidden",
                  opacity: m.usable ? 1 : 0.68,
                  transition: "transform 160ms ease, box-shadow 160ms ease",
                }}
              >
                {/* Semicircular ticket notches */}
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: 125,
                    top: -7,
                    width: 14,
                    height: 14,
                    borderRadius: "50%",
                    background: "var(--bg, #f7f7f5)",
                    border: "1px solid #e2e8f0",
                    zIndex: 2,
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: 125,
                    bottom: -7,
                    width: 14,
                    height: 14,
                    borderRadius: "50%",
                    background: "var(--bg, #f7f7f5)",
                    border: "1px solid #e2e8f0",
                    zIndex: 2,
                  }}
                />

                {/* Left coupon stub */}
                <div
                  style={{
                    width: 132,
                    flexShrink: 0,
                    background: stubBg,
                    color: "#ffffff",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "16px 12px",
                    textAlign: "center",
                    borderRight: "2px dashed rgba(255,255,255,0.65)",
                  }}
                >
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 0.9, textTransform: "uppercase", opacity: 0.92 }}>
                    {isFreeship ? "Miễn phí ship" : v.scope === "SPECIFIC" ? "Giảm riêng" : "Toàn shop"}
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 800, margin: "4px 0", letterSpacing: -0.5 }}>{bigLabel}</div>
                  <div style={{ fontSize: 10.5, opacity: 0.92, fontWeight: 500 }}>
                    {v.discountType === "PERCENT" ? "Giảm theo %" : "Giảm trực tiếp"}
                  </div>
                </div>

                {/* Right coupon body */}
                <div
                  style={{
                    flex: 1,
                    padding: "14px 18px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 10,
                    minWidth: 0,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                        <strong className="mono" style={{ fontSize: 16, color: "#0f172a" }}>{v.code}</strong>
                        {m.expiringSoon && (
                          <span style={{ fontSize: 10, fontWeight: 700, background: "#fef3c7", color: "#b45309", padding: "2px 7px", borderRadius: 999 }}>
                            Sắp hết hạn
                          </span>
                        )}
                        {m.soldOut && (
                          <span style={{ fontSize: 10, fontWeight: 700, background: "#fee2e2", color: "#b91c1c", padding: "2px 7px", borderRadius: 999 }}>
                            Hết lượt
                          </span>
                        )}
                        {m.expired && (
                          <span style={{ fontSize: 10, fontWeight: 700, background: "#fee2e2", color: "#b91c1c", padding: "2px 7px", borderRadius: 999 }}>
                            Hết hạn
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 13, color: "#334155", marginTop: 3 }}>
                        {v.description || (v.discountType === "PERCENT" ? `Giảm ${v.discountValue}% giá trị đơn hàng` : `Giảm ${formatCurrency(v.discountValue)} cho đơn hàng`)}
                      </div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                        Đơn tối thiểu: <strong style={{ color: "#0f172a" }}>{formatCurrency(v.minOrderAmount || 0)}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Usage progress + expiry */}
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#64748b", marginBottom: 4 }}>
                      <span>Đã dùng <strong style={{ color: "#0f172a" }}>{m.used}/{m.limit}</strong> ({pct}%)</span>
                      <span>Còn <strong style={{ color: accentColor }}>{Math.max(0, m.limit - m.used)}</strong> lượt</span>
                    </div>
                    <div style={{ height: 6, background: "#f1f5f9", borderRadius: 999, overflow: "hidden" }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          background: pct >= 85 ? "#dc2626" : accentColor,
                          borderRadius: 999,
                        }}
                      />
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 8,
                        marginTop: 10,
                      }}
                    >
                      <span style={{ fontSize: 11.5, color: m.expiringSoon ? "#b45309" : m.expired ? "#b91c1c" : "#475569", fontWeight: m.expiringSoon ? 600 : 500 }}>
                        {m.expiryText}
                      </span>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          disabled={!m.usable}
                          onClick={() => handleCopy(v.code)}
                          style={{
                            padding: "6px 12px",
                            borderRadius: 7,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: m.usable ? "pointer" : "not-allowed",
                            border: "1px solid #cbd5e1",
                            background: copiedCode === v.code ? "#dcfce7" : "#ffffff",
                            color: copiedCode === v.code ? "#166534" : "#0f172a",
                          }}
                        >
                          {copiedCode === v.code ? "Đã sao chép!" : "Sao chép mã"}
                        </button>
                        {m.usable && (
                          <Link
                            to="/products"
                            style={{
                              padding: "6px 14px",
                              borderRadius: 7,
                              fontSize: 12,
                              fontWeight: 600,
                              textDecoration: "none",
                              background: "#0f172a",
                              color: "#ffffff",
                            }}
                          >
                            Dùng ngay
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
