import { productApi } from "./api";

export const productService = {
  getAll: async () => {
    const response = await productApi.get("/products");
    return response.data;
  },
  search: async (params) => {
    const response = await productApi.get("/products/search", { params });
    return response.data;
  },
  getById: async (id) => {
    const response = await productApi.get(`/products/${id}`);
    return response.data;
  },
  create: async (data) => {
    const response = await productApi.post("/products", data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await productApi.put(`/products/${id}`, data);
    return response.data;
  },
  remove: async (id) => {
    await productApi.delete(`/products/${id}`);
  },
  getAllImages: async () => {
    const response = await productApi.get("/product-images");
    return response.data;
  },
  getImagesByProductId: async (productId) => {
    const response = await productApi.get("/product-images");
    const list = Array.isArray(response.data) ? response.data : [];
    return list.filter((img) => Number(img.productId) === Number(productId));
  },
  createImage: async (data) => {
    const response = await productApi.post("/product-images", data);
    return response.data;
  },
  removeImage: async (id) => {
    await productApi.delete(`/product-images/${id}`);
  },
  getReviews: async (productId) => {
    const response = await productApi.get(`/products/${productId}/reviews`);
    return response.data;
  },
  createReview: async (productId, data) => {
    const response = await productApi.post(`/products/${productId}/reviews`, data);
    return response.data;
  },
  deleteReview: async (productId, reviewId) => {
    await productApi.delete(`/products/${productId}/reviews/${reviewId}`);
  },
  getVariants: async (productId) => {
    const response = await productApi.get(`/products/${productId}/variants`);
    return response.data;
  },
  createVariant: async (productId, data) => {
    const response = await productApi.post(`/products/${productId}/variants`, data);
    return response.data;
  },
  updateVariant: async (productId, variantId, data) => {
    const response = await productApi.put(`/products/${productId}/variants/${variantId}`, data);
    return response.data;
  },
  removeVariant: async (productId, variantId) => {
    await productApi.delete(`/products/${productId}/variants/${variantId}`);
  },
};
