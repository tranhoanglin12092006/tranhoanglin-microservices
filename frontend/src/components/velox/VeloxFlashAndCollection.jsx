import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import VeloxIcon from "./VeloxIcons";
import VeloxFitImg from "./VeloxFitImg";
import VeloxProductCard from "./VeloxProductCard";
import { SHOES, fmtVnd } from "../../data/veloxData";

const FILTER_TABS = [
  { f: "all", label: "Tất cả (12)" },
  { f: "new", label: "Mới ra mắt" },
  { f: "sale", label: "Đang giảm" },
  { f: "speed", label: "Tốc độ" },
  { f: "long", label: "Đường dài" },
];

const pad = (n) => String(n).padStart(2, "0");

export default function VeloxFlashAndCollection({
  catalog = SHOES,
  dataSource = "local",
  loadingProducts = false,
  curFilter,
  onChangeFilter,
  wishedSet,
  compareList,
  selectedSize,
  recent,
  onClearRecent,
  onOpenQuickView,
  onToggleWish,
  onQuickAddAndOpenCart,
  onAddToCart,
  onFocusHero,
  onToggleCompare,
}) {
  const [secs, setSecs] = useState(3 * 3600 + 48 * 60 + 25);
  const [curSearch, setCurSearch] = useState("");
  const [curSort, setCurSort] = useState("featured");
  const [curPriceRange, setCurPriceRange] = useState("all");
  const [curView, setCurView] = useState("grid");
  const [tableSortKey, setTableSortKey] = useState("num");
  const [tableSortDir, setTableSortDir] = useState(1);
  const [morphedRow, setMorphedRow] = useState(null);

  useEffect(() => {
    const id = setInterval(() => {
      setSecs((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const flashList = useMemo(() => {
    const onSale = catalog.map((s, i) => ({ s, i })).filter(({ s }) => s.salePct > 0);
    return onSale.length > 0 ? onSale : catalog.slice(0, 4).map((s, i) => ({ s, i }));
  }, [catalog]);

  const filteredList = useMemo(() => {
    const term = curSearch.trim().toLowerCase();
    const list = catalog.map((s, i) => ({ s, i })).filter(({ s }) => {
      if (curFilter === "new" && !s.isNew) return false;
      if (curFilter === "sale" && s.salePct <= 0) return false;
      if ((curFilter === "speed" || curFilter === "long") && s.purpose !== curFilter) return false;
      if (curPriceRange === "under3" && s.price >= 3000000) return false;
      if (curPriceRange === "over3" && s.price < 3000000) return false;
      if (
        term &&
        !s.model.toLowerCase().includes(term) &&
        !s.colour.toLowerCase().includes(term) &&
        !s.purposeLbl.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });

    if (curView === "table") {
      const valOf = (x) => {
        if (tableSortKey === "num") return Number(x.s.num);
        if (tableSortKey === "model") return x.s.model;
        if (tableSortKey === "purpose") return x.s.purposeLbl;
        if (tableSortKey === "weight") return x.s.weightNum;
        if (tableSortKey === "cush") return x.s.stats[0];
        if (tableSortKey === "grip") return x.s.stats[2];
        if (tableSortKey === "air") return x.s.stats[3];
        return x.s.price;
      };
      list.sort((a, b) => {
        const va = valOf(a);
        const vb = valOf(b);
        return (typeof va === "string" ? va.localeCompare(vb) : va - vb) * tableSortDir;
      });
    } else {
      if (curSort === "asc") list.sort((a, b) => a.s.price - b.s.price);
      else if (curSort === "desc") list.sort((a, b) => b.s.price - a.s.price);
      else if (curSort === "light") list.sort((a, b) => a.s.weightNum - b.s.weightNum);
    }
    return list;
  }, [catalog, curFilter, curPriceRange, curSearch, curSort, curView, tableSortKey, tableSortDir]);

  const handleSortCol = (key) => {
    if (tableSortKey === key) setTableSortDir((d) => d * -1);
    else {
      setTableSortKey(key);
      setTableSortDir(1);
    }
  };

  const resetFilters = () => {
    onChangeFilter("all");
    setCurSearch("");
    setCurSort("featured");
    setCurPriceRange("all");
  };

  const handleTableAdd = (idx) => {
    onAddToCart(idx, selectedSize);
    setMorphedRow(idx);
    setTimeout(() => setMorphedRow((v) => (v === idx ? null : v)), 1100);
  };

  const tickerGroup = (
    <div className="ticker-group">
      <span>Plushfoam 208g–224g</span><span className="ticker-dot" />
      <span>AeroKnit 3D +40% thoáng khí</span><span className="ticker-dot" />
      <span>Đổi size tận nhà 30 ngày</span><span className="ticker-dot" />
      <span>Giao nhanh 2H tại TP.HCM, Hà Nội &amp; Đà Nẵng</span><span className="ticker-dot" />
      <span>Mã VELOX20 giảm 20%</span><span className="ticker-dot" />
    </div>
  );

  return (
    <>
      {/* Dải ticker chạy ngang */}
      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {tickerGroup}
          {tickerGroup}
        </div>
      </div>

      {/* KPI strip */}
      <section className="kpi-strip" aria-label="Chỉ số hiệu năng VÉLOX">
        <div className="container">
          <div className="kpi-grid reveal">
            <div className="kpi-item">
              <span className="kpi-num" data-count="208" data-suffix="g">208g</span>
              <span className="kpi-lbl">Trọng lượng nhẹ nhất</span>
              <span className="kpi-sub">Phiên bản Volt Surge</span>
            </div>
            <div className="kpi-item">
              <span className="kpi-num" data-count="86" data-suffix="%">86%</span>
              <span className="kpi-lbl">Hoàn trả năng lượng</span>
              <span className="kpi-sub">Đệm bọt nitơ Plushfoam</span>
            </div>
            <div className="kpi-item">
              <span className="kpi-num" data-count="2140" data-suffix="+">2.140+</span>
              <span className="kpi-lbl">Runner đồng hành</span>
              <span className="kpi-sub">Đánh giá trung bình 4.9/5</span>
            </div>
            <div className="kpi-item">
              <span className="kpi-num" data-count="30" data-suffix=" ngày">30 ngày</span>
              <span className="kpi-lbl">Đổi size miễn phí</span>
              <span className="kpi-sub">Thu hồi tận nơi toàn quốc</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4 trụ cột uy tín */}
      <section className="trust-strip">
        <div className="container">
          <div className="trust-grid reveal">
            <div className="trust-item">
              <div className="trust-ico"><VeloxIcon name="refresh" className="ico ico-lg" /></div>
              <div><strong>Đổi size 30 ngày miễn phí</strong><span>Shipper thu hồi và đổi tận nhà</span></div>
            </div>
            <div className="trust-item">
              <div className="trust-ico"><VeloxIcon name="shield" className="ico ico-lg" /></div>
              <div><strong>Bảo hành keo 12 tháng</strong><span>Tra cứu chính hãng qua số điện thoại</span></div>
            </div>
            <div className="trust-item">
              <div className="trust-ico"><VeloxIcon name="clock" className="ico ico-lg" /></div>
              <div><strong>Giao nhanh 2H nội thành</strong><span>TP.HCM, Hà Nội và Đà Nẵng</span></div>
            </div>
            <div className="trust-item">
              <div className="trust-ico"><VeloxIcon name="card" className="ico ico-lg" /></div>
              <div><strong>COD · VNPAY · Trả góp 0%</strong><span>Kiểm tra hàng trước khi thanh toán</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* FLASH SALE */}
      <section className="section" id="flash-sale">
        <div className="container">
          <div className="sec-head reveal">
            <div>
              <div className="sec-kicker">
                <span className="sec-kicker-num">01</span>
                <span>Ưu đãi giới hạn</span>
              </div>
              <h2 className="sec-title">Flash Sale giờ vàng</h2>
              <p className="sec-sub">
                4 phối màu hiệu năng cao đang giảm sâu hôm nay. Di chuột vào từng thẻ để chọn nhanh size EU.
              </p>
            </div>
            <div className="countdown" aria-live="polite">
              <span>Kết thúc sau</span>
              <span className="cd-digit">{pad(Math.floor(secs / 3600))}</span>
              <span>:</span>
              <span className="cd-digit">{pad(Math.floor((secs % 3600) / 60))}</span>
              <span>:</span>
              <span className="cd-digit">{pad(secs % 60)}</span>
            </div>
          </div>
          <div className="grid-4">
            {flashList.map(({ s, i }) => (
              <VeloxProductCard
                key={s.num}
                shoe={s}
                idx={i}
                isFlash
                isWished={wishedSet.has(i)}
                isCompared={compareList.includes(i)}
                selectedSize={selectedSize}
                onOpenQuickView={onOpenQuickView}
                onToggleWish={onToggleWish}
                onQuickAddAndOpenCart={onQuickAddAndOpenCart}
                onAddToCart={onAddToCart}
                onFocusHero={onFocusHero}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>
        </div>
      </section>

      {/* COLLECTION + SPEC TABLE + RECENTLY VIEWED */}
      <section className="section section-alt" id="collection">
        <div className="container">
          <div className="sec-head reveal">
            <div>
              <div className="sec-kicker">
                <span className="sec-kicker-num">02</span>
                <span>
                  {loadingProducts
                    ? "Đang tải từ Product Service..."
                    : dataSource === "api"
                    ? "Dữ liệu thật · Product Service (:8081)"
                    : "Danh mục đầy đủ"}
                </span>
              </div>
              <h2 className="sec-title">Bộ sưu tập {catalog.length} sản phẩm</h2>
              <p className="sec-sub">
                Tìm theo tên, lọc mục đích chạy bộ và chọn tối đa 3 đôi để so sánh thông số trực tiếp.
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
              <span className="mono" style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                Hiển thị {filteredList.length} / {catalog.length} mẫu
              </span>
              <Link to="/products" className="btn btn-secondary btn-sm">
                <span>Xem trang /products</span>
                <VeloxIcon name="arrow-right" style={{ width: 14, height: 14 }} />
              </Link>
            </div>
          </div>

          <div className="col-toolbar reveal">
            <div className="filter-tabs" role="tablist" aria-label="Bộ lọc sản phẩm">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.f}
                  type="button"
                  className={`f-tab${curFilter === tab.f ? " active" : ""}`}
                  onClick={() => onChangeFilter(tab.f)}
                >
                  {tab.f === "all" ? `Tất cả (${catalog.length})` : tab.label}
                </button>
              ))}
            </div>
            <div className="col-right-tools">
              <div className="col-search-wrap">
                <VeloxIcon name="search" />
                <input
                  type="text"
                  className="col-search-input"
                  value={curSearch}
                  onChange={(e) => setCurSearch(e.target.value)}
                  placeholder="Lọc theo tên hoặc màu"
                  aria-label="Lọc bộ sưu tập"
                />
              </div>
              <select
                className="sort-select"
                value={curSort}
                onChange={(e) => setCurSort(e.target.value)}
                aria-label="Sắp xếp theo giá"
              >
                <option value="featured">Sắp xếp: Mặc định</option>
                <option value="asc">Giá tăng dần</option>
                <option value="desc">Giá giảm dần</option>
                <option value="light">Trọng lượng nhẹ nhất</option>
              </select>
              <div className="view-toggle" role="group" aria-label="Chế độ hiển thị">
                <button
                  type="button"
                  className={`vt-btn${curView === "grid" ? " active" : ""}`}
                  onClick={() => setCurView("grid")}
                  aria-label="Dạng lưới"
                  title="Dạng lưới"
                >
                  <VeloxIcon name="grid" />
                </button>
                <button
                  type="button"
                  className={`vt-btn${curView === "table" ? " active" : ""}`}
                  onClick={() => setCurView("table")}
                  aria-label="Dạng bảng thông số"
                  title="Bảng thông số"
                >
                  <VeloxIcon name="list" />
                </button>
              </div>
            </div>
          </div>

          <div className="price-filter-row">
            <span style={{ fontSize: 12, color: "var(--ink-muted)", marginRight: 4 }}>Mức giá:</span>
            {[
              { p: "all", label: "Tất cả giá" },
              { p: "under3", label: "Dưới 3.000.000₫" },
              { p: "over3", label: "Từ 3.000.000₫" },
            ].map((item) => (
              <button
                key={item.p}
                type="button"
                className={`pf-chip${curPriceRange === item.p ? " active" : ""}`}
                onClick={() => setCurPriceRange(item.p)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {filteredList.length === 0 ? (
            <div className="grid-4">
              <div className="empty-state">
                <div style={{ fontSize: 15, fontWeight: 500 }}>Không tìm thấy phối màu phù hợp</div>
                <p style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                  Hãy thử từ khóa khác hoặc đặt lại bộ lọc.
                </p>
                <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                  Xóa bộ lọc
                </button>
              </div>
            </div>
          ) : curView === "grid" ? (
            <div className="grid-4">
              {filteredList.map(({ s, i }) => (
                <VeloxProductCard
                  key={s.num}
                  shoe={s}
                  idx={i}
                  isWished={wishedSet.has(i)}
                  isCompared={compareList.includes(i)}
                  selectedSize={selectedSize}
                  onOpenQuickView={onOpenQuickView}
                  onToggleWish={onToggleWish}
                  onQuickAddAndOpenCart={onQuickAddAndOpenCart}
                  onAddToCart={onAddToCart}
                  onFocusHero={onFocusHero}
                  onToggleCompare={onToggleCompare}
                />
              ))}
            </div>
          ) : (
            <div className="spec-table-wrap show">
              <table className="spec-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSortCol("num")}>Mã #</th>
                    <th onClick={() => handleSortCol("model")}>Mẫu &amp; Phối màu</th>
                    <th onClick={() => handleSortCol("purpose")}>Mục đích</th>
                    <th onClick={() => handleSortCol("weight")}>Trọng lượng</th>
                    <th onClick={() => handleSortCol("cush")}>Độ êm</th>
                    <th onClick={() => handleSortCol("grip")}>Độ bám</th>
                    <th onClick={() => handleSortCol("air")}>Thoáng khí</th>
                    <th onClick={() => handleSortCol("price")}>Giá bán</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filteredList.map(({ s, i }) => (
                    <tr key={s.num}>
                      <td className="mono" style={{ color: "var(--ink-muted)" }}>{s.num}</td>
                      <td>
                        <div className="st-cell-shoe" onClick={() => onOpenQuickView(i)}>
                          <div className="st-thumb">
                            <VeloxFitImg shoe={s} width={s.type === "sheet" ? 1600 : 420} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 500 }}>{s.model}</div>
                            <div
                              style={{
                                fontSize: 11.5,
                                color: "var(--ink-muted)",
                                display: "flex",
                                alignItems: "center",
                                gap: 5,
                              }}
                            >
                              <span className="p-dot" style={{ background: s.palette.swatch }} />
                              {s.colour}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{s.purposeLbl}</td>
                      <td className="mono">{s.weight}</td>
                      <td className="mono">{s.stats[0]}%</td>
                      <td className="mono">{s.stats[2]}%</td>
                      <td className="mono">{s.stats[3]}%</td>
                      <td className="mono" style={{ fontWeight: 500 }}>{fmtVnd(s.price)}</td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-primary btn-sm${morphedRow === i ? " morphed" : ""}`}
                          onClick={() => handleTableAdd(i)}
                        >
                          {morphedRow === i ? (
                            <>
                              <VeloxIcon name="check" />
                              <span>OK</span>
                            </>
                          ) : (
                            "Thêm"
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Đã xem gần đây */}
          {recent.length > 0 && (
            <div className="recent-wrap show">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-secondary)" }}>
                  Bạn đã xem gần đây
                </span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={onClearRecent}>
                  Xóa lịch sử
                </button>
              </div>
              <div className="recent-row">
                {recent.map((idx) => {
                  const s = catalog[idx];
                  if (!s) return null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className="recent-chip"
                      onClick={() => onOpenQuickView(idx)}
                    >
                      <div className="recent-thumb">
                        <VeloxFitImg shoe={s} width={s.type === "sheet" ? 1600 : 420} />
                      </div>
                      <div style={{ textAlign: "left" }}>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{s.model}</div>
                        <div className="mono" style={{ fontSize: 11, color: "var(--ink-muted)" }}>
                          {fmtVnd(s.price)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
