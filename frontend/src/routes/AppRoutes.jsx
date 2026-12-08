import { Route, Routes } from "react-router-dom";
import ClientLayout from "../layouts/ClientLayout";
import AdminLayout from "../layouts/AdminLayout";
import HomePage from "../pages/client/HomePage";
import ProductListPage from "../pages/client/ProductListPage";
import ProductDetailPage from "../pages/client/ProductDetailPage";
import OrderSuccessPage from "../pages/client/OrderSuccessPage";
import DashboardPage from "../pages/admin/DashboardPage";
import CategoryAdminPage from "../pages/admin/CategoryAdminPage";
import BrandAdminPage from "../pages/admin/BrandAdminPage";
import ProductAdminPage from "../pages/admin/ProductAdminPage";
import OrderAdminPage from "../pages/admin/OrderAdminPage";
import CustomerAdminPage from "../pages/admin/CustomerAdminPage";
import InventoryAdminPage from "../pages/admin/InventoryAdminPage";
import PaymentAdminPage from "../pages/admin/PaymentAdminPage";
import EmployeeAdminPage from "../pages/admin/EmployeeAdminPage";
import PromotionAdminPage from "../pages/admin/PromotionAdminPage";
import NotificationAdminPage from "../pages/admin/NotificationAdminPage";

export default function AppRoutes({
  selectedProducts,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) {
  const totalCount = selectedProducts.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  return (
    <Routes>
      <Route element={<ClientLayout cartCount={totalCount} />}>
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
            />
          }
        />
        <Route
          path="/products/:id"
          element={<ProductDetailPage onAddToCart={onAddToCart} />}
        />
        <Route path="/order-success" element={<OrderSuccessPage />} />
      </Route>

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="categories" element={<CategoryAdminPage />} />
        <Route path="brands" element={<BrandAdminPage />} />
        <Route path="products" element={<ProductAdminPage />} />
        <Route path="orders" element={<OrderAdminPage />} />
        <Route path="customers" element={<CustomerAdminPage />} />
        <Route path="inventories" element={<InventoryAdminPage />} />
        <Route path="payments" element={<PaymentAdminPage />} />
        <Route path="employees" element={<EmployeeAdminPage />} />
        <Route path="promotions" element={<PromotionAdminPage />} />
        <Route path="notifications" element={<NotificationAdminPage />} />
      </Route>
    </Routes>
  );
}
