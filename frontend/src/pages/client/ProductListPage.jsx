import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ProductCard from "../../components/ProductCard";
import Cart from "../../components/Cart";
import { productService } from "../../services/productService";
import { orderService } from "../../services/orderService";

export default function ProductListPage({
  selectedProducts,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [customerInfo, setCustomerInfo] = useState({
    customerName: "",
    phone: "",
    shippingAddress: "",
  });

  useEffect(() => {
    let mounted = true;
    async function loadProducts() {
      try {
        setFetching(true);
        setFetchError("");
        const data = await productService.getAll();
        if (mounted) {
          setProducts(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        if (mounted) {
          setFetchError(
            error.response?.data?.message ||
              "Không thể tải danh sách sản phẩm từ Product Service (8081)."
          );
        }
      } finally {
        if (mounted) {
          setFetching(false);
        }
      }
    }
    loadProducts();
    return () => {
      mounted = false;
    };
  }, []);

  const handleCustomerChange = (field, value) => {
    setCustomerInfo((prev) => ({ ...prev, [field]: value }));
  };

  async function handleCreateOrder() {
    if (selectedProducts.length === 0) {
      setOrderError("Vui lòng chọn ít nhất một sản phẩm!");
      return;
    }

    const orderData = {
      customerName: customerInfo.customerName.trim() || undefined,
      phone: customerInfo.phone.trim() || undefined,
      shippingAddress: customerInfo.shippingAddress.trim() || undefined,
      items: selectedProducts.map((product) => ({
        productId: product.id,
        quantity: Number(product.quantity),
      })),
    };

    try {
      setOrderLoading(true);
      setOrderError("");
      const result = await orderService.create(orderData);
      onClearCart();
      navigate("/order-success", { state: { order: result } });
    } catch (error) {
      setOrderError(
        error.response?.data?.message ||
          "Không thể đặt hàng! Vui lòng kiểm tra Order Service (8082)."
      );
    } finally {
      setOrderLoading(false);
    }
  }

  const filteredProducts = products.filter((p) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name?.toLowerCase().includes(q) ||
      p.categoryName?.toLowerCase().includes(q) ||
      p.brandName?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="shop-layout">
      <section className="products-section">
        <div className="section-header">
          <div>
            <h1>Danh sách sản phẩm</h1>
            <p className="section-subtitle">Chọn sản phẩm và số lượng để đặt hàng trực tuyến</p>
          </div>
          <input
            type="search"
            placeholder="Tìm theo tên, loại, thương hiệu..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        {orderError && <div className="alert alert-error">{orderError}</div>}

        {fetching ? (
          <div className="state-box">Đang tải danh sách sản phẩm...</div>
        ) : fetchError ? (
          <div className="alert alert-error">{fetchError}</div>
        ) : filteredProducts.length === 0 ? (
          <div className="state-box">Không có sản phẩm phù hợp.</div>
        ) : (
          <div className="products-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        )}
      </section>

      <Cart
        items={selectedProducts}
        loading={orderLoading}
        customerInfo={customerInfo}
        onCustomerChange={handleCustomerChange}
        onUpdateQuantity={onUpdateQuantity}
        onRemoveItem={onRemoveItem}
        onCreateOrder={handleCreateOrder}
      />
    </div>
  );
}
