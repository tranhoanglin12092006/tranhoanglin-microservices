import { orderApi } from "./api";
import { clearVariantsCache } from "../utils/variantsCache";

export const orderService = {
  getAll: async () => {
    const response = await orderApi.get("/orders");
    return response.data;
  },
  search: async (params) => {
    const response = await orderApi.get("/orders/search", { params });
    return response.data;
  },
  getById: async (id) => {
    const response = await orderApi.get(`/orders/${id}`);
    return response.data;
  },
  create: async (data) => {
    const response = await orderApi.post("/orders", data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await orderApi.put(`/orders/${id}`, data);
    if (String(data?.status || "").trim().toUpperCase() === "CANCELLED") {
      clearVariantsCache();
    }
    return response.data;
  },
  remove: async (id) => {
    await orderApi.delete(`/orders/${id}`);
  },
};
