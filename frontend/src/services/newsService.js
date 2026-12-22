import { productApi } from "./api";

export const newsService = {
  getAll: async (publishedOnly = false) => {
    const response = await productApi.get("/news", {
      params: { publishedOnly },
    });
    return response.data;
  },
  getById: async (id, incrementViews = false) => {
    const response = await productApi.get(`/news/${id}`, {
      params: { incrementViews },
    });
    return response.data;
  },
  create: async (data) => {
    const response = await productApi.post("/news", data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await productApi.put(`/news/${id}`, data);
    return response.data;
  },
  remove: async (id) => {
    await productApi.delete(`/news/${id}`);
  },
};
