import { notificationApi } from "./api";

export const notificationService = {
  getAll: async () => (await notificationApi.get("/notifications")).data,
  create: async (data) => (await notificationApi.post("/notifications", data)).data,
  markAsRead: async (id) => (await notificationApi.patch(`/notifications/${id}/read`)).data,
  remove: async (id) => {
    await notificationApi.delete(`/notifications/${id}`);
  },
  sendContactReply: async (data) =>
    (await notificationApi.post("/notifications/contact-reply", data)).data,
  getAuditLogs: async (params = {}) =>
    (await notificationApi.get("/audit-logs", { params })).data,
  createAuditLog: async (data) =>
    (await notificationApi.post("/audit-logs", data)).data,
  getMyIp: async () => (await notificationApi.get("/audit-logs/my-ip")).data,
  deleteAuditLog: async (id) => {
    await notificationApi.delete(`/audit-logs/${id}`);
  },
};
