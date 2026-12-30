import { useEffect, useState } from "react";
import { BrowserRouter, useLocation, useNavigate } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import { readStoredUser } from "./components/velox/VeloxAuthModal";
import { getCartItemKey, loadProductsCart, saveProductsCart, upsertSharedProductItem } from "./utils/cartStorage";

const LOGIN_REQUIRED_MSG = "Vui lòng đăng nhập để sử dụng giỏ hàng.";

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState(readStoredUser);
  const [selectedProducts, setSelectedProducts] = useState(() =>
    loadProductsCart(readStoredUser())
  );

  // Đồng bộ giỏ hàng theo từng tài khoản khi đăng nhập / đăng xuất / thay đổi từ trang chủ
  useEffect(() => {
    const syncAuthAndCart = () => {
      const nextUser = readStoredUser();
      setCurrentUser(nextUser);
      // Khi đăng xuất: không xóa giỏ hàng cũ trong localStorage, chỉ reset state hiển thị về []
      setSelectedProducts(nextUser ? loadProductsCart(nextUser) : []);
    };
    const syncCartOnly = () => {
      const u = readStoredUser();
      setSelectedProducts(u ? loadProductsCart(u) : []);
    };
    window.addEventListener("velox-auth-change", syncAuthAndCart);
    window.addEventListener("velox-cart-change", syncCartOnly);
    window.addEventListener("storage", syncAuthAndCart);
    return () => {
      window.removeEventListener("velox-auth-change", syncAuthAndCart);
      window.removeEventListener("velox-cart-change", syncCartOnly);
      window.removeEventListener("storage", syncAuthAndCart);
    };
  }, []);

  // Tự động lưu giỏ hàng của tài khoản đang đăng nhập vào localStorage (không tự loop event)
  useEffect(() => {
    if (currentUser) {
      saveProductsCart(currentUser, selectedProducts, false);
    }
  }, [currentUser, selectedProducts]);

  const requireLoginForCart = () => {
    const user = readStoredUser();
    if (!user) {
      navigate("/login", {
        state: { from: location.pathname, notice: LOGIN_REQUIRED_MSG },
      });
      return false;
    }
    return true;
  };

  const handleAddToCart = (product, quantity = 1) => {
    if (!requireLoginForCart()) return false;
    const addQty = Math.max(1, Number(quantity) || 1);
    const targetKey = getCartItemKey(product);
    setSelectedProducts((prev) => {
      const existing = prev.find((item) => getCartItemKey(item) === targetKey);
      if (existing) {
        return prev.map((item) =>
          getCartItemKey(item) === targetKey
            ? { ...item, ...product, quantity: Number(item.quantity || 0) + addQty }
            : item
        );
      }
      return [...prev, { ...product, quantity: addQty }];
    });
    return true;
  };

  const handleUpdateQuantity = (productId, newQuantity) => {
    if (!requireLoginForCart()) return;
    if (newQuantity <= 0) {
      handleRemoveItem(productId);
      return;
    }
    setSelectedProducts((prev) =>
      prev.map((item) =>
        item.id === productId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const handleUpdateSize = (productId, size) => {
    if (!requireLoginForCart()) return;
    const item = selectedProducts.find((product) => Number(product.id) === Number(productId));
    if (!item) return;
    upsertSharedProductItem(currentUser, { ...item, size }, Number(item.quantity || 1));
  };

  const handleRemoveItem = (productId) => {
    setSelectedProducts((prev) => prev.filter((item) => item.id !== productId));
  };

  const handleClearCart = () => {
    setSelectedProducts([]);
  };

  const handleReplaceCart = (items) => {
    if (!readStoredUser()) return;
    setSelectedProducts(Array.isArray(items) ? items : []);
  };

  return (
    <AppRoutes
      selectedProducts={selectedProducts}
      onAddToCart={handleAddToCart}
      onUpdateQuantity={handleUpdateQuantity}
      onUpdateSize={handleUpdateSize}
      onRemoveItem={handleRemoveItem}
      onClearCart={handleClearCart}
      onReplaceCart={handleReplaceCart}
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
