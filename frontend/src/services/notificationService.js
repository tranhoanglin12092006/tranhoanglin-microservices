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
};
