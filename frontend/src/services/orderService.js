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
  listInvoices: async () => {
    const response = await orderApi.get("/orders/invoices");
    return response.data;
  },
  getInvoiceStatus: async () => {
    const response = await orderApi.get("/orders/invoices/status");
    return response.data;
  },
  getInvoice: async (orderId) => {
    const response = await orderApi.get(`/orders/${orderId}/invoice`);
    return response.status === 204 ? null : response.data;
  },
  issueInvoice: async (orderId, payload = {}) => {
    const response = await orderApi.post(`/orders/${orderId}/invoice`, payload);
    return response.data;
  },
  cancelInvoice: async (orderId) => {
    const response = await orderApi.post(`/orders/${orderId}/invoice/cancel`);
    return response.data;
  },
  getInvoiceHtmlUrl: (orderId) => {
    const base = (orderApi.defaults.baseURL || "http://localhost:8080/api").replace(/\/+$/, "");
    return `${base}/orders/${orderId}/invoice/html`;
  },
};
