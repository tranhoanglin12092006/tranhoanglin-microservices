import { useState } from "react";
import { Link } from "react-router-dom";

export function formatCurrency(amount) {
  return new Intl.NumberFormat("vi-VN").format(Number(amount || 0)) + " đ";
}

export default function ProductCard({ product, onAddToCart }) {
  const [qty, setQty] = useState(1);

  const handleAdd = () => {
    const validQty = Math.max(1, Number(qty) || 1);
    onAddToCart(product, validQty);
    setQty(1);
  };

  return (
    <article className="product-card">
      <div className="product-thumb">
        <span className="product-category-tag">{product.categoryName || "Sản phẩm"}</span>
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect width="18" height="14" x="3" y="4" rx="2" />
          <path d="M2 20h20" />
        </svg>
        <span className="product-brand-tag">{product.brandName || "Chính hãng"}</span>
      </div>

      <div className="product-body">
        <h3 className="product-title" title={product.name}>
          <Link to={`/products/${product.id}`}>{product.name}</Link>
        </h3>
        <p className="product-desc">{product.description || "Sản phẩm công nghệ chính hãng"}</p>
        <div className="product-meta">
          <span className="product-price">{formatCurrency(product.price)}</span>
          <span className="product-stock">Còn: {product.quantity ?? 0}</span>
        </div>

        <div className="product-actions">
          <label className="qty-label">
            <span>SL:</span>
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
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="8" cy="21" r="1" />
              <circle cx="19" cy="21" r="1" />
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
            </svg>
            <span>Thêm vào giỏ</span>
          </button>
        </div>
      </div>
    </article>
  );
}
