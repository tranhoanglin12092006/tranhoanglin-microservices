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

  const saleCount = useMemo(
    () => products.filter((p) => Number(p.salePercent || 0) > 0).length,
    [products]
  );

  return (
    <div style={{ marginTop: -14 }}>
      {/* Hero Banner gọn & sang đồng bộ ngôn ngữ VÉLOX STUDIO */}
      <section
        style={{
          background:
            "radial-gradient(circle at 92% 18%, rgba(223, 125, 87, 0.22), transparent 44%), radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), #141413",
          backgroundSize: "auto, 18px 18px, auto",
          color: "#f5f5f2",
          borderRadius: 18,
          padding: "20px 26px",
          marginBottom: 16,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          border: "1px solid #242422",
        }}
      >
        <div style={{ maxWidth: 680 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "#f0a98d",
              marginBottom: 6,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: "#34d399",
                boxShadow: "0 0 0 4px rgba(52,211,153,0.18)",
              }}
            />
            Bộ sưu tập chính hãng · Tồn kho &amp; size thật
          </div>
          <h1
            style={{
              margin: 0,
              fontSize: "clamp(24px, 2.8vw, 32px)",
              fontWeight: 700,
              letterSpacing: "-0.025em",
              lineHeight: 1.15,
              color: "#f5f5f2",
            }}
          >
            Bộ sưu tập VÉLOX STUDIO
          </h1>
          <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "rgba(245,245,242,0.72)", lineHeight: 1.5 }}>
            {fetching
              ? "Đang tải danh sách sản phẩm từ cơ sở dữ liệu..."
              : `Di chuột vào từng đôi giày để chọn nhanh size EU thật từ kho — freeship toàn quốc cho đơn từ 3.000.000₫.`}
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <div
            style={{
              padding: "9px 14px",
              borderRadius: 12,
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              minWidth: 92,
              textAlign: "center",
            }}
          >
            <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: "#fff" }}>
              {filteredProducts.length}/{products.length}
            </div>
            <div style={{ fontSize: 11, color: "rgba(245,245,242,0.62)" }}>Đang hiển thị</div>
          </div>
          <div
            style={{
              padding: "9px 14px",
              borderRadius: 12,
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              minWidth: 84,
              textAlign: "center",
            }}
          >
            <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: "#34d399" }}>
              {saleCount}
            </div>
            <div style={{ fontSize: 11, color: "rgba(245,245,242,0.62)" }}>Đang giảm</div>
          </div>
          <div
            style={{
              padding: "9px 14px",
              borderRadius: 12,
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              minWidth: 84,
              textAlign: "center",
            }}
          >
            <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: "#fcd34d" }}>
              {categories.length}
            </div>
            <div style={{ fontSize: 11, color: "rgba(245,245,242,0.62)" }}>Danh mục</div>
          </div>
        </div>
      </section>

      <div className="shop-layout" style={{ gridTemplateColumns: "1fr", gap: 16 }}>
        <section>
          {/* Khung bộ lọc hợp nhất gọn đẹp */}
          <div
            style={{
              background: "var(--surface, #ffffff)",
              border: "1px solid var(--hairline, #e5e7eb)",
              borderRadius: 16,
              padding: "14px 16px",
              marginBottom: 18,
              display: "grid",
              gap: 12,
              boxShadow: "0 4px 16px rgba(15,23,42,0.03)",
            }}
          >
            <div className="col-toolbar" style={{ marginBottom: 0 }}>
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

            <div
              style={{
                borderTop: "1px solid var(--hairline, #e5e7eb)",
                paddingTop: 12,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div className="pl-advanced-filters" style={{ marginBottom: 0 }}>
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
              </div>

              <div className="price-filter-row" style={{ marginBottom: 0 }}>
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
                {hasActiveFilters && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleResetFilters}>
                    Xóa lọc
                  </button>
                )}
              </div>
            </div>
          </div>

          {orderError && <div className="alert alert-error">{orderError}</div>}

          {fetching ? (
            <div className="velox-products-grid pl-full-grid">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((k) => (
                <div
                  key={k}
                  style={{
                    height: 330,
                    borderRadius: 16,
                    border: "1px solid var(--hairline, #e5e7eb)",
                    background: "linear-gradient(145deg, #f8fafc 0%, #eef2f6 100%)",
                    opacity: 0.75,
                  }}
                />
              ))}
            </div>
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
