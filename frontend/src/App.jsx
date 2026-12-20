import { useState } from "react";
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  const [selectedProducts, setSelectedProducts] = useState([]);

  const handleAddToCart = (product, quantity) => {
    setSelectedProducts((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { ...product, quantity }];
    });
  };

  const handleUpdateQuantity = (productId, newQuantity) => {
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

  const handleRemoveItem = (productId) => {
    setSelectedProducts((prev) => prev.filter((item) => item.id !== productId));
  };

  const handleClearCart = () => {
    setSelectedProducts([]);
  };

  const handleReplaceCart = (items) => {
    setSelectedProducts(Array.isArray(items) ? items : []);
  };

  return (
    <BrowserRouter>
      <AppRoutes
        selectedProducts={selectedProducts}
        onAddToCart={handleAddToCart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onReplaceCart={handleReplaceCart}
      />
    </BrowserRouter>
  );
}
