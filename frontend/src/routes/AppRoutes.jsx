import { Route, Routes } from "react-router-dom";
import ClientLayout from "../layouts/ClientLayout";
import AdminLayout from "../layouts/AdminLayout";
import AdminGuard from "../components/AdminGuard";
import HomePage from "../pages/client/HomePage";
import ProductListPage from "../pages/client/ProductListPage";
import ProductDetailPage from "../pages/client/ProductDetailPage";
import OrderSuccessPage from "../pages/client/OrderSuccessPage";
import AuthPage from "../pages/client/AuthPage";
import ForgotPasswordPage from "../pages/client/ForgotPasswordPage";
import ProfilePage from "../pages/client/ProfilePage";
import NewsListPage from "../pages/client/NewsListPage";
import NewsDetailPage from "../pages/client/NewsDetailPage";
import ContactPage from "../pages/client/ContactPage";
import CheckoutPage from "../pages/client/CheckoutPage";
import OrderDetailPage from "../pages/client/OrderDetailPage";
import OrderTrackingPage from "../pages/client/OrderTrackingPage";
import WishlistPage from "../pages/client/WishlistPage";
import VnpayReturnPage from "../pages/client/VnpayReturnPage";
import SepayReturnPage from "../pages/client/SepayReturnPage";
import ShippingRatePage from "../pages/client/ShippingRatePage";
import VoucherWalletPage from "../pages/client/VoucherWalletPage";
import ShippingReconcilePage from "../pages/admin/ShippingReconcilePage";
import DashboardPage from "../pages/admin/DashboardPage";
import CategoryAdminPage from "../pages/admin/CategoryAdminPage";
import BrandAdminPage from "../pages/admin/BrandAdminPage";
import ProductAdminPage from "../pages/admin/ProductAdminPage";
import OrderAdminPage from "../pages/admin/OrderAdminPage";
import InvoiceAdminPage from "../pages/admin/InvoiceAdminPage";
import UserAdminPage from "../pages/admin/UserAdminPage";
import InventoryAdminPage from "../pages/admin/InventoryAdminPage";
import PaymentAdminPage from "../pages/admin/PaymentAdminPage";
import PromotionAdminPage from "../pages/admin/PromotionAdminPage";
import NotificationAdminPage from "../pages/admin/NotificationAdminPage";
import NewsAdminPage from "../pages/admin/NewsAdminPage";
import ContactAdminPage from "../pages/admin/ContactAdminPage";

export default function AppRoutes({
  selectedProducts,
  onAddToCart,
  onUpdateQuantity,
  onUpdateSize,
  onRemoveItem,
  onClearCart,
  onReplaceCart,
}) {
  const totalCount = selectedProducts.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  return (
    <Routes>
      <Route
        element={
          <ClientLayout
            cartCount={totalCount}
            cartItems={selectedProducts}
            onUpdateQuantity={onUpdateQuantity}
            onUpdateSize={onUpdateSize}
            onRemoveItem={onRemoveItem}
            onClearCart={onClearCart}
          />
        }
      >
        <Route path="/" element={<HomePage />} />
        <Route
          path="/products"
          element={
            <ProductListPage
              selectedProducts={selectedProducts}
              onAddToCart={onAddToCart}
              onUpdateQuantity={onUpdateQuantity}
              onRemoveItem={onRemoveItem}
              onClearCart={onClearCart}
              onReplaceCart={onReplaceCart}
            />
          }
        />
        <Route
          path="/products/:id"
          element={<ProductDetailPage onAddToCart={onAddToCart} />}
        />
        <Route path="/order-success" element={<OrderSuccessPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/news" element={<NewsListPage />} />
        <Route path="/news/:id" element={<NewsDetailPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route
          path="/checkout"
          element={
            <CheckoutPage cartItems={selectedProducts} onClearCart={onClearCart} />
          }
        />
        <Route path="/orders/:id" element={<OrderDetailPage />} />
        <Route path="/track-order" element={<OrderTrackingPage />} />
        <Route path="/wishlist" element={<WishlistPage onAddToCart={onAddToCart} />} />
        <Route path="/payment/vnpay-return" element={<VnpayReturnPage />} />
        <Route path="/payment/sepay-return" element={<SepayReturnPage />} />
        <Route path="/tra-cuoc" element={<ShippingRatePage />} />
        <Route path="/vouchers" element={<VoucherWalletPage />} />
      </Route>

      <Route
        path="/admin"
        element={
          <AdminGuard>
            <AdminLayout />
          </AdminGuard>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="categories" element={<CategoryAdminPage />} />
        <Route path="brands" element={<BrandAdminPage />} />
        <Route path="products" element={<ProductAdminPage />} />
        <Route path="orders" element={<OrderAdminPage />} />
        <Route path="invoices" element={<InvoiceAdminPage />} />
        <Route path="tra-cuoc" element={<ShippingRatePage />} />
        <Route path="shipping" element={<ShippingReconcilePage />} />
        <Route path="users" element={<UserAdminPage />} />
        <Route path="inventories" element={<InventoryAdminPage />} />
        <Route path="payments" element={<PaymentAdminPage />} />
        <Route path="promotions" element={<PromotionAdminPage />} />
        <Route path="notifications" element={<NotificationAdminPage />} />
        <Route path="news" element={<NewsAdminPage />} />
        <Route path="contacts" element={<ContactAdminPage />} />
      </Route>
    </Routes>
  );
}
