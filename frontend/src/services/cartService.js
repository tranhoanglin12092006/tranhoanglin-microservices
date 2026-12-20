import { orderApi } from "./api";

export const cartService = {
  getAll: async () => {
    const response = await orderApi.get("/carts");
    return response.data;
  },
  getById: async (id) => {
    const response = await orderApi.get(`/carts/${id}`);
    return response.data;
  },
  createCart: async (customerId) => {
    const response = await orderApi.post("/carts", {
      customerId: Number(customerId),
    });
    return response.data;
  },
  getOrCreateCart: async (customerId) => {
    const targetCustomerId = Number(customerId);
    const carts = await cartService.getAll();
    const existing = Array.isArray(carts)
      ? carts.find((c) => Number(c.customerId) === targetCustomerId)
      : null;
    if (existing) return existing;
    return cartService.createCart(targetCustomerId);
  },
  addItem: async (cartId, productId, quantity, unitPrice) => {
    const response = await orderApi.post("/cart-items", {
      cart: { id: Number(cartId) },
      productId: Number(productId),
      quantity: Number(quantity),
      unitPrice: Number(unitPrice),
    });
    return response.data;
  },
  updateItem: async (itemId, cartId, productId, quantity, unitPrice) => {
    const response = await orderApi.put(`/cart-items/${itemId}`, {
      cart: { id: Number(cartId) },
      productId: Number(productId),
      quantity: Number(quantity),
      unitPrice: Number(unitPrice),
    });
    return response.data;
  },
  removeItem: async (itemId) => {
    await orderApi.delete(`/cart-items/${itemId}`);
  },
};
