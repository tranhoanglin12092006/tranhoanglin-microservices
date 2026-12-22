import { productApi } from "./api";

export const contactService = {
  getAll: async () => {
    const response = await productApi.get("/contacts");
    return response.data;
  },
  create: async (data) => {
    const response = await productApi.post("/contacts", data);
    return response.data;
  },
  updateStatus: async (id, data) => {
    const response = await productApi.patch(`/contacts/${id}`, data);
    return response.data;
  },
  remove: async (id) => {
    await productApi.delete(`/contacts/${id}`);
  },
};
