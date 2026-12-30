import { paymentApi } from "./api";

export const paymentService = {
  getMethods: async () => (await paymentApi.get("/payment-methods")).data,
  getAll: async () => (await paymentApi.get("/payments")).data,
  create: async (data) => (await paymentApi.post("/payments", data)).data,
  update: async (id, data) => (await paymentApi.put(`/payments/${id}`, data)).data,
  remove: async (id) => {
    await paymentApi.delete(`/payments/${id}`);
  },
  createVnpayPayment: async (data) =>
    (await paymentApi.post("/payments/vnpay/create", data)).data,
  verifyVnpayReturn: async (queryString) =>
    (await paymentApi.get(`/payments/vnpay/return${queryString}`)).data,
  createSepayPayment: async (data) =>
    (await paymentApi.post("/payments/sepay/create", data)).data,
  confirmSepayReturn: async (queryString) =>
    (await paymentApi.get(`/payments/sepay/return${queryString}`)).data,
};
