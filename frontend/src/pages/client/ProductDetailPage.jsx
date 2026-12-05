import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { productService } from "../../services/productService";
import { formatCurrency } from "../../components/ProductCard";

export default function ProductDetailPage({ onAddToCart }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addedMsg, setAddedMsg] = useState("");

  useEffect(() => {
    let mounted = true;
    async function loadDetail() {
      try {
        setLoading(true);
        setError("");
        const data = await productService.getById(id);
        if (mounted) setProduct(data);
      } catch (err) {
        if (mounted) {
          setError(err.response?.data?.message || "Không tìm thấy sản phẩm.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadDetail();
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) return <div className="state-box">Đang tải chi tiết sản phẩm...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!product) return null;

  const handleAdd = () => {
    onAddToCart(product, Math.max(1, Number(qty) || 1));
    setAddedMsg("Đã thêm vào giỏ hàng!");
    setTimeout(() => setAddedMsg(""), 2000);
  };

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Link to="/products" className="btn btn-outline btn-sm">
          &larr; Quay lại danh sách
        </Link>
      </div>

      <section className="detail-card">
        <div className="detail-thumb">
          <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect width="18" height="14" x="3" y="4" rx="2" />
            <path d="M2 20h20" />
          </svg>
        </div>

        <div>
          <div style={{ color: "var(--muted)", fontSize: "0.9rem", marginBottom: 6 }}>
            {product.categoryName} &middot; {product.brandName}
          </div>
          <h1 style={{ margin: "0 0 12px" }}>{product.name}</h1>
          <div className="product-price" style={{ fontSize: "1.5rem", marginBottom: 12 }}>
            {formatCurrency(product.price)}
          </div>
          <p style={{ color: "var(--muted)", marginBottom: 16 }}>
            {product.description || "Sản phẩm công nghệ chính hãng."}
          </p>
          <p style={{ fontSize: "0.92rem", marginBottom: 20 }}>
            <strong>Tình trạng:</strong>{" "}
            {product.quantity > 0 ? `Còn ${product.quantity} sản phẩm` : "Hết hàng"}
          </p>

          {addedMsg && <div className="alert alert-success">{addedMsg}</div>}

          <div className="product-actions" style={{ maxWidth: 320 }}>
            <label className="qty-label">
              <span>Số lượng:</span>
              <input
                type="number"
                min="1"
                max={Math.max(1, product.quantity || 99)}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="qty-input"
              />
            </label>
            <button
              type="button"
              onClick={handleAdd}
              disabled={product.quantity === 0}
              className="btn btn-primary"
            >
              Thêm vào giỏ
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
