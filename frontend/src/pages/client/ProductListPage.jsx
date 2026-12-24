import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { clearVariantsCache } from "../../utils/variantsCache";
import ProductCard from "../../components/ProductCard";
import Cart from "../../components/Cart";
import VeloxIcon from "../../components/velox/VeloxIcons";
import { productService } from "../../services/productService";
import { categoryService } from "../../services/categoryService";
import { brandService } from "../../services/brandService";
import { cartService } from "../../services/cartService";
import { orderService } from "../../services/orderService";
import { readStoredUser } from "../../components/velox/VeloxAuthModal";

const PURPOSE_TABS = [
  { key: "all", label: "Tất cả" },
  { key: "new", label: "Mới ra mắt" },
  { key: "sale", label: "Đang giảm" },
  { key: "speed", label: "Tốc độ" },
  { key: "long", label: "Đường dài" },
];

const PAGE_SIZE = 12;

const PRICE_PRESETS = [
  { key: "all", label: "Tất cả giá", min: "", max: "" },
  { key: "under2", label: "Dưới 2tr", min: "", max: "2000000" },
  { key: "2to3", label: "2tr – 3tr", min: "2000000", max: "3000000" },
  { key: "3to4", label: "3tr – 4tr", min: "3000000", max: "4000000" },
  { key: "over4", label: "Trên 4tr", min: "4000000", max: "" },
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
  const currentUser = useMemo(() => readStoredUser(), []);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [backendCartId, setBackendCartId] = useState(null);
  const [syncedItems, setSyncedItems] = useState([]);
  const [syncStatus, setSyncStatus] = useState("");
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [purposeFilter, setPurposeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [priceFilter, setPriceFilter] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [page, setPage] = useState(0);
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
      const [data, catData, brandData] = await Promise.all([
        productService.getAll(),
        categoryService.getAll().catch(() => []),
        brandService.getAll().catch(() => []),
      ]);
      loadedProducts = Array.isArray(data) ? data : [];
      setProducts(loadedProducts);
      setCategories(Array.isArray(catData) ? catData.filter((c) => c.active !== false) : []);
      setBrands(Array.isArray(brandData) ? brandData.filter((b) => b.active !== false) : []);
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

    if (!currentUser?.id) return;
    try {
      const backendCart = await cartService.getOrCreateCart(currentUser.id);
      if (backendCart?.id) {
        // The shared client cart is authoritative. Do not hydrate old cart_items
        // from Order Service into a newly empty cart.
        const backendItems = Array.isArray(backendCart.cartItems) ? backendCart.cartItems : [];
        const synced = selectedProducts.map((item) => {
          const backendItem = backendItems.find(
            (ci) => Number(ci.productId) === Number(item.id)
          );
          return backendItem ? { ...item, cartItemId: backendItem.id } : item;
        });
        setBackendCartId(selectedProducts.length > 0 ? backendCart.id : null);
        setSyncStatus(selectedProducts.length > 0 ? "synced" : "local");
        setSyncedItems(synced);
      }
    } catch {
      setSyncStatus("local");
    }
  }, [currentUser?.id]);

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
        size: product.size != null && String(product.size).trim() !== "" ? String(product.size).trim() : undefined,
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
      clearVariantsCache();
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
    const minVal = minPrice !== "" && Number.isFinite(Number(minPrice)) ? Number(minPrice) : null;
    const maxVal = maxPrice !== "" && Number.isFinite(Number(maxPrice)) ? Number(maxPrice) : null;

    const list = products.filter((p) => {
      if (purposeFilter === "new" && !p.isNew) return false;
      if (purposeFilter === "sale" && Number(p.salePercent || 0) <= 0) return false;
      if ((purposeFilter === "speed" || purposeFilter === "long") && p.purpose !== purposeFilter) {
        return false;
      }
      if (categoryFilter && Number(p.categoryId) !== Number(categoryFilter)) return false;
      if (brandFilter && Number(p.brandId) !== Number(brandFilter)) return false;
      const priceNum = Number(p.price || 0);
      if (minVal != null && priceNum < minVal) return false;
      if (maxVal != null && priceNum > maxVal) return false;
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
  }, [products, searchTerm, purposeFilter, categoryFilter, brandFilter, minPrice, maxPrice, sortBy]);

  const totalPages = Math.ceil(filteredProducts.length / PAGE_SIZE);
  const safePage = totalPages === 0 ? 0 : Math.min(page, totalPages - 1);
  const pagedProducts = useMemo(
    () => filteredProducts.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [filteredProducts, safePage]
  );

  useEffect(() => {
    setPage(0);
  }, [searchTerm, purposeFilter, categoryFilter, brandFilter, minPrice, maxPrice, sortBy]);

  const hasActiveFilters = Boolean(
    searchTerm || purposeFilter !== "all" || categoryFilter || brandFilter || minPrice !== "" || maxPrice !== ""
  );

  const handleResetFilters = () => {
    setSearchTerm("");
    setPurposeFilter("all");
    setCategoryFilter("");
    setBrandFilter("");
    setPriceFilter("all");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("default");
    setPage(0);
  };

  const applyPricePreset = (preset) => {
    setPriceFilter(preset.key);
    setMinPrice(preset.min);
    setMaxPrice(preset.max);
  };

  const goToPage = (nextPage) => {
    const clamped = Math.max(0, Math.min(nextPage, Math.max(0, totalPages - 1)));
    setPage(clamped);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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

      <div className="shop-layout" style={{ gridTemplateColumns: "1fr", gap: 24 }}>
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

          <div className="pl-advanced-filters">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="sort-select"
              aria-label="Lọc theo danh mục"
            >
              <option value="">Tất cả danh mục ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="sort-select"
              aria-label="Lọc theo thương hiệu"
            >
              <option value="">Tất cả thương hiệu ({brands.length})</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <div className="pl-price-inputs">
              <input
                type="number"
                min="0"
                step="100000"
                value={minPrice}
                onChange={(e) => {
                  setPriceFilter("custom");
                  setMinPrice(e.target.value);
                }}
                placeholder="Giá từ (₫)"
                className="pl-price-input"
                aria-label="Giá tối thiểu"
              />
              <span style={{ color: "var(--ink-muted)" }}>–</span>
              <input
                type="number"
                min="0"
                step="100000"
                value={maxPrice}
                onChange={(e) => {
                  setPriceFilter("custom");
                  setMaxPrice(e.target.value);
                }}
                placeholder="Đến giá (₫)"
                className="pl-price-input"
                aria-label="Giá tối đa"
              />
            </div>

            {hasActiveFilters && (
              <button type="button" className="btn btn-outline btn-sm" onClick={handleResetFilters}>
                Xóa lọc
              </button>
            )}
          </div>

          <div className="price-filter-row" style={{ marginBottom: 18 }}>
            <span style={{ fontSize: 12, color: "var(--ink-muted)", marginRight: 4 }}>Khoảng giá nhanh:</span>
            {PRICE_PRESETS.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => applyPricePreset(chip)}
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
                onClick={handleResetFilters}
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <>
              <div className="velox-products-grid pl-full-grid">
                {pagedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} onAddToCart={handleAdd} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="pl-pagination">
                  <span className="pl-page-info mono">
                    Trang {safePage + 1} / {totalPages} · {filteredProducts.length} sản phẩm
                  </span>
                  <div className="pl-page-btns">
                    <button
                      type="button"
                      className="pl-page-btn"
                      disabled={safePage <= 0}
                      onClick={() => goToPage(safePage - 1)}
                    >
                      &larr; Trước
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`pl-page-btn mono${idx === safePage ? " active" : ""}`}
                        onClick={() => goToPage(idx)}
                      >
                        {idx + 1}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="pl-page-btn"
                      disabled={safePage + 1 >= totalPages}
                      onClick={() => goToPage(safePage + 1)}
                    >
                      Sau &rarr;
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
