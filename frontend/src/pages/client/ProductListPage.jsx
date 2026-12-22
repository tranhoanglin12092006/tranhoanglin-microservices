import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import ProductCard from "../../components/ProductCard";
import Cart from "../../components/Cart";
import VeloxIcon from "../../components/velox/VeloxIcons";
import { productService } from "../../services/productService";
import { cartService } from "../../services/cartService";
import { orderService } from "../../services/orderService";
import { getCurrentUser } from "../../services/authService";
import { readStoredUser } from "../../components/velox/VeloxAuthModal";

const PURPOSE_TABS = [
  { key: "all", label: "Tất cả" },
  { key: "new", label: "Mới ra mắt" },
  { key: "sale", label: "Đang giảm" },
  { key: "speed", label: "Tốc độ" },
  { key: "long", label: "Đường dài" },
];

export default function ProductListPage({
  selectedProducts,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onReplaceCart,
}) {
  const navigate = useNavigate();
  const currentUser = useMemo(() => readStoredUser() || getCurrentUser(), []);

  const [products, setProducts] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [backendCartId, setBackendCartId] = useState(null);
  const [syncedItems, setSyncedItems] = useState([]);
  const [syncStatus, setSyncStatus] = useState("");
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [purposeFilter, setPurposeFilter] = useState("all");
  const [priceFilter, setPriceFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [customerInfo, setCustomerInfo] = useState(() => {
    const u = readStoredUser();
    return {
      customerName: u?.fullName || "",
      phone: u?.phone || "",
      shippingAddress: u?.address || "",
    };
  });

  // Tải sản phẩm thật + đồng bộ giỏ hàng thật từ Order Service (:8082)
  const loadData = useCallback(async () => {
    let loadedProducts = [];
    try {
      setFetching(true);
      setFetchError("");
      const data = await productService.getAll();
      loadedProducts = Array.isArray(data) ? data : [];
      setProducts(loadedProducts);
    } catch (error) {
      setProducts([]);
      setFetchError(
        error.response?.data?.message ||
          "Không thể tải danh sách sản phẩm từ Product Service (http://localhost:8081)."
      );
      setFetching(false);
      return;
    } finally {
      setFetching(false);
    }

    try {
      const backendCart = await cartService.getOrCreateCart(currentUser.id);
      if (backendCart?.id) {
        setBackendCartId(backendCart.id);
        setSyncStatus("synced");
        const hydrated = (backendCart.cartItems || [])
          .map((ci) => {
            const p = loadedProducts.find((item) => Number(item.id) === Number(ci.productId));
            if (!p) return null;
            return {
              ...p,
              cartItemId: ci.id,
              quantity: Number(ci.quantity) || 1,
            };
          })
          .filter(Boolean);
        setSyncedItems(hydrated);
        if (onReplaceCart) onReplaceCart(hydrated);
      }
    } catch {
      setSyncStatus("local");
    }
  }, [currentUser.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Chọn nguồn giỏ hàng hiển thị: ưu tiên giỏ hàng thật từ backend
  const activeCartItems = backendCartId ? syncedItems : selectedProducts;

  const handleAdd = async (product, qty = 1) => {
    const validQty = Math.max(1, Number(qty) || 1);
    onAddToCart(product, validQty);

    if (backendCartId) {
      const existing = syncedItems.find((it) => Number(it.id) === Number(product.id));
      const nextQty = existing ? existing.quantity + validQty : validQty;
      setSyncedItems((prev) =>
        existing
          ? prev.map((it) =>
              Number(it.id) === Number(product.id) ? { ...it, quantity: nextQty } : it
            )
          : [...prev, { ...product, quantity: validQty }]
      );

      try {
        if (existing?.cartItemId) {
          await cartService.updateItem(
            existing.cartItemId,
            backendCartId,
            product.id,
            nextQty,
            product.price
          );
        } else {
          const created = await cartService.addItem(
            backendCartId,
            product.id,
            nextQty,
            product.price
          );
          if (created?.id) {
            setSyncedItems((prev) =>
              prev.map((it) =>
                Number(it.id) === Number(product.id) && !it.cartItemId
                  ? { ...it, cartItemId: created.id }
                  : it
              )
            );
          }
        }
        setSyncStatus("synced");
      } catch {
        setSyncStatus("local");
      }
    }
  };

  const handleUpdateQty = async (productId, newQuantity) => {
    if (newQuantity <= 0) {
      handleRemove(productId);
      return;
    }
    onUpdateQuantity(productId, newQuantity);

    if (backendCartId) {
      const target = syncedItems.find((it) => Number(it.id) === Number(productId));
      setSyncedItems((prev) =>
        prev.map((it) =>
          Number(it.id) === Number(productId) ? { ...it, quantity: newQuantity } : it
        )
      );
      if (target?.cartItemId) {
        try {
          await cartService.updateItem(
            target.cartItemId,
            backendCartId,
            productId,
            newQuantity,
            target.price
          );
          setSyncStatus("synced");
        } catch {
          setSyncStatus("local");
        }
      }
    }
  };

  const handleRemove = async (productId) => {
    onRemoveItem(productId);

    if (backendCartId) {
      const target = syncedItems.find((it) => Number(it.id) === Number(productId));
      setSyncedItems((prev) => prev.filter((it) => Number(it.id) !== Number(productId)));
      if (target?.cartItemId) {
        try {
          await cartService.removeItem(target.cartItemId);
          setSyncStatus("synced");
        } catch {
          setSyncStatus("local");
        }
      }
    }
  };

  const handleCustomerChange = (field, value) => {
    setCustomerInfo((prev) => ({ ...prev, [field]: value }));
  };

  async function handleCreateOrder() {
    if (activeCartItems.length === 0) {
      setOrderError("Vui lòng chọn ít nhất một sản phẩm!");
      return;
    }

    const orderData = {
      customerId: currentUser.id,
      customerName: customerInfo.customerName.trim() || currentUser.fullName,
      phone: customerInfo.phone.trim() || undefined,
      shippingAddress: customerInfo.shippingAddress.trim() || undefined,
      items: activeCartItems.map((product) => ({
        productId: product.id,
        quantity: Number(product.quantity),
      })),
    };

    try {
      setOrderLoading(true);
      setOrderError("");
      const result = await orderService.create(orderData);
      if (backendCartId) {
        await Promise.allSettled(
          syncedItems
            .filter((it) => it.cartItemId)
            .map((it) => cartService.removeItem(it.cartItemId))
        );
        setSyncedItems([]);
      }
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

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = products.filter((p) => {
      if (purposeFilter === "new" && !p.isNew) return false;
      if (purposeFilter === "sale" && Number(p.salePercent || 0) <= 0) return false;
      if ((purposeFilter === "speed" || purposeFilter === "long") && p.purpose !== purposeFilter) {
        return false;
      }
      if (priceFilter === "under3" && Number(p.price || 0) >= 3000000) return false;
      if (priceFilter === "over3" && Number(p.price || 0) < 3000000) return false;
      if (!q) return true;
      return (
        p.name?.toLowerCase().includes(q) ||
        p.categoryName?.toLowerCase().includes(q) ||
        p.brandName?.toLowerCase().includes(q) ||
        p.colorName?.toLowerCase().includes(q) ||
        p.skuCode?.toLowerCase().includes(q)
      );
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    if (sortBy === "weight-asc") {
      return [...list].sort(
        (a, b) => Number(a.weightGrams || 9999) - Number(b.weightGrams || 9999)
      );
    }
    return list;
  }, [products, searchTerm, purposeFilter, priceFilter, sortBy]);

  return (
    <div>
      <div className="sec-head" style={{ marginBottom: 28 }}>
        <div>
          <div className="sec-kicker">
            <span className="sec-kicker-num">01</span>
            <span>Dữ liệu thật · Product Service (:8081)</span>
          </div>
          <h1 className="sec-title">Bộ sưu tập VÉLOX STUDIO</h1>
          <p className="sec-sub">
            {fetching
              ? "Đang tải danh sách sản phẩm từ MySQL..."
              : `Khám phá ${products.length} phối màu chính hãng — giỏ hàng đồng bộ trực tiếp với Order Service (:8082).`}
          </p>
        </div>
        <span className="mono" style={{ fontSize: 12, color: "var(--ink-muted)" }}>
          Hiển thị {filteredProducts.length} / {products.length} mẫu
        </span>
      </div>

      <div className="shop-layout" style={{ gridTemplateColumns: "minmax(0, 1fr) 348px", gap: 24 }}>
        <section>
          <div className="col-toolbar" style={{ marginBottom: 14 }}>
            <div className="filter-tabs" role="tablist" aria-label="Bộ lọc mục đích">
              {PURPOSE_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPurposeFilter(tab.key)}
                  className={`f-tab${purposeFilter === tab.key ? " active" : ""}`}
                >
                  {tab.key === "all" ? `Tất cả (${products.length})` : tab.label}
                </button>
              ))}
            </div>

            <div className="col-right-tools">
              <div className="col-search-wrap">
                <VeloxIcon name="search" />
                <input
                  type="search"
                  placeholder="Tìm theo tên hoặc màu..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="col-search-input"
                  aria-label="Tìm sản phẩm"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="sort-select"
                aria-label="Sắp xếp sản phẩm"
              >
                <option value="default">Sắp xếp: Mặc định</option>
                <option value="price-asc">Giá tăng dần</option>
                <option value="price-desc">Giá giảm dần</option>
                <option value="weight-asc">Trọng lượng nhẹ nhất</option>
              </select>
            </div>
          </div>

          <div className="price-filter-row" style={{ marginBottom: 20 }}>
            <span style={{ fontSize: 12, color: "var(--ink-muted)", marginRight: 4 }}>Mức giá:</span>
            {[
              { key: "all", label: "Tất cả giá" },
              { key: "under3", label: "Dưới 3.000.000₫" },
              { key: "over3", label: "Từ 3.000.000₫" },
            ].map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => setPriceFilter(chip.key)}
                className={`pf-chip${priceFilter === chip.key ? " active" : ""}`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {orderError && <div className="alert alert-error">{orderError}</div>}

          {fetching ? (
            <div className="empty-state">Đang tải danh sách sản phẩm từ database...</div>
          ) : fetchError ? (
            <div className="empty-state">
              <div style={{ fontSize: 15, fontWeight: 500, color: "var(--danger)" }}>
                {fetchError}
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={loadData}>
                Thử tải lại
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 15, fontWeight: 500 }}>Không có sản phẩm phù hợp</div>
              <p style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                Hãy thử từ khóa khác hoặc đặt lại bộ lọc.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSearchTerm("");
                  setPurposeFilter("all");
                  setPriceFilter("all");
                }}
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <div className="velox-products-grid">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} onAddToCart={handleAdd} />
              ))}
            </div>
          )}
        </section>

        <div style={{ position: "sticky", top: 76 }}>
          <Cart
            items={activeCartItems}
            loading={orderLoading}
            syncStatus={syncStatus}
            customerInfo={customerInfo}
            onCustomerChange={handleCustomerChange}
            onUpdateQuantity={handleUpdateQty}
            onRemoveItem={handleRemove}
            onCreateOrder={handleCreateOrder}
          />
        </div>
      </div>
    </div>
  );
}
