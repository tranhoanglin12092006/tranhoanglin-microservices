import { Link } from "react-router-dom";

export default function HomePage() {
  return (
    <section className="hero-card">
      <div className="hero-badge">Lab 03 &middot; Spring Boot Microservices + ReactJS</div>
      <h1>Hệ thống bán hàng trực tuyến ShopOnline</h1>
      <p>
        Kết nối đồng bộ giữa <strong>Product Service (:8081)</strong> và{" "}
        <strong>Order Service (:8082)</strong> qua RESTful API &amp; RestClient.
      </p>
      <div className="hero-actions">
        <Link to="/products" className="btn btn-primary">
          Xem danh sách sản phẩm &amp; Đặt hàng
        </Link>
        <Link to="/admin" className="btn btn-outline">
          Vào trang Quản trị
        </Link>
      </div>
    </section>
  );
}
