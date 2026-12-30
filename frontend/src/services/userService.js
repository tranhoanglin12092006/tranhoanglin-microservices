import { userApi } from "./api";

export const userService = {
  getAll: async (role) => {
    const params = role && role !== "ALL" ? { role } : {};
    return (await userApi.get("/users", { params })).data;
  },
  search: async (params) => (await userApi.get("/users/search", { params })).data,
  getById: async (id) => (await userApi.get(`/users/${id}`)).data,
  create: async (data) => (await userApi.post("/users", data)).data,
  update: async (id, data) => (await userApi.put(`/users/${id}`, data)).data,
  updateRole: async (id, role) => (await userApi.patch(`/users/${id}/role`, { role })).data,
  changePassword: async (id, data) => (await userApi.patch(`/users/${id}/password`, data)).data,
  remove: async (id) => {
    await userApi.delete(`/users/${id}`);
  },
  login: async (data) => (await userApi.post("/auth/login", data)).data,
  register: async (data) => (await userApi.post("/auth/register", data)).data,
  googleLogin: async (credential) => (await userApi.post("/auth/google", { credential })).data,
  forgotPassword: async (email) => (await userApi.post("/auth/forgot-password", { email })).data,
  resetPassword: async (data) => (await userApi.post("/auth/reset-password", data)).data,
};
