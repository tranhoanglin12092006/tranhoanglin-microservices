import { useState } from "react";
import { Link } from "react-router-dom";
import VeloxIcon from "./VeloxIcons";
import { FAQS, STORES } from "../../data/veloxData";

export default function VeloxStoresAndFaq({
  onOpenBooking,
  onOpenSize,
  onOpenTrack,
  onOpenMember,
  onOpenShortcuts,
}) {
  const [openFaq, setOpenFaq] = useState(0);
  const nowH = new Date().getHours() + new Date().getMinutes() / 60;

  return (
    <>
      {/* Hệ thống cửa hàng */}
      <section className="section section-alt" id="stores">
        <div className="container">
          <div className="sec-head reveal">
            <div>
              <div className="sec-kicker">
                <span className="sec-kicker-num">08</span>
                <span>Hệ thống cửa hàng</span>
              </div>
              <h2 className="sec-title">Trải nghiệm trực tiếp</h2>
              <p className="sec-sub">
                Đặt lịch đo bàn chân 3D miễn phí và chạy thử trực tiếp trên máy chạy tại 3 showroom chính thức.
              </p>
            </div>
          </div>
          <div className="grid-3">
            {STORES.map((st) => {
              const isOpen = nowH >= st.open && nowH < st.close;
              return (
                <article key={st.city} className="store-card reveal">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <span className="store-tag">
                      <VeloxIcon name="map-pin" style={{ width: 13, height: 13 }} />
                      Đo chân 3D miễn phí
                    </span>
                    <span className={`store-status${isOpen ? "" : " closed"}`}>
                      <span className="s-dot" />
                      <span>{isOpen ? "Đang mở cửa" : "Đã đóng cửa"}</span>
                    </span>
                  </div>
                  <h3>{st.title}</h3>
                  <div className="store-info">
                    <div>{st.address}</div>
                    <div>
                      Giờ mở cửa: <span className="mono">{st.hours}</span> (T2 – CN)
                    </div>
                    <div>
                      Hotline: <span className="mono">{st.hotline}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ marginTop: "auto" }}
                    onClick={() => onOpenBooking(st.city)}
                  >
                    <VeloxIcon name="calendar" />
                    <span>Đặt lịch thử giày</span>
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section" id="faq">
        <div className="container">
          <div className="sec-head reveal" style={{ justifyContent: "center", textAlign: "center" }}>
            <div>
              <div className="sec-kicker" style={{ justifyContent: "center" }}>
                <span className="sec-kicker-num">09</span>
                <span>Hỗ trợ</span>
              </div>
              <h2 className="sec-title">Câu hỏi thường gặp</h2>
            </div>
          </div>
          <div className="faq-list reveal">
            {FAQS.map((item, idx) => (
              <div key={item.q} className={`faq-item${openFaq === idx ? " open" : ""}`}>
                <button
                  type="button"
                  className="faq-q"
                  onClick={() => setOpenFaq((prev) => (prev === idx ? -1 : idx))}
                >
                  <span>{item.q}</span>
                  <span className="faq-ico">
                    <VeloxIcon name="plus" />
                  </span>
                </button>
                <div className="faq-a-wrap">
                  <div className="faq-a-inner">
                    <p>{item.a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-col">
              <div className="footer-brand">
                <span
                  className="brand-mark"
                  style={{ background: "var(--dark-ink)", color: "var(--dark)" }}
                  aria-hidden="true"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 5L12 19L20 5"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span>VÉLOX STUDIO</span>
              </div>
              <p style={{ maxWidth: "34ch" }}>
                Thương hiệu giày chạy bộ hiệu năng cao dành cho cộng đồng runner Việt Nam.
              </p>
            </div>
            <div className="footer-col">
              <h4>Sản phẩm</h4>
              <ul>
                <li><a href="#stage">Sân khấu 12 phối màu</a></li>
                <li><a href="#flash-sale">Flash Sale giờ vàng</a></li>
                <li><a href="#collection">Bộ sưu tập đầy đủ</a></li>
                <li><a href="#anatomy">Cấu tạo giải phẫu</a></li>
                <li><a href="#finder">Tư vấn chọn giày</a></li>
                <li><Link to="/products">Cửa hàng API (ShopOnline)</Link></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Hỗ trợ khách hàng</h4>
              <ul>
                <li><button type="button" onClick={onOpenSize}>Bảng quy đổi size EU 36–45</button></li>
                <li><button type="button" onClick={() => onOpenTrack()}>Tra cứu đơn hàng</button></li>
                <li><button type="button" onClick={onOpenMember}>Hồ sơ thành viên Gold</button></li>
                <li><button type="button" onClick={onOpenShortcuts}>Phím tắt điều khiển</button></li>
                <li><Link to="/admin">Trang Quản trị hệ thống</Link></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Liên hệ &amp; Thanh toán</h4>
              <p>
                88 Nguyễn Huệ, Quận 1, TP.HCM
                <br />
                Hotline: <span className="mono">1900 6886</span> (08:00 – 21:00)
                <br />
                hello@veloxstudio.vn
              </p>
              <div className="pay-row">
                <span className="pay-chip">COD</span>
                <span className="pay-chip">VNPAY</span>
                <span className="pay-chip">MOMO</span>
                <span className="pay-chip">VISA</span>
                <span className="pay-chip">MC</span>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 VÉLOX STUDIO Vietnam</span>
            <span>Điều khoản sử dụng · Chính sách bảo mật</span>
          </div>
        </div>
      </footer>
    </>
  );
}
