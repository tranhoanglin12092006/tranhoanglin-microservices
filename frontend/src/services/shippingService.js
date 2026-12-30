import { orderApi } from "./api";

export const shippingService = {
  getCarriers: async () => (await orderApi.get("/shipping/carriers")).data,
  getGhnShops: async () => (await orderApi.get("/shipping/ghn/shops")).data,
  getGhnProvinces: async () => (await orderApi.get("/shipping/ghn/provinces")).data,
  getGhnDistricts: async (provinceId) =>
    (await orderApi.get(`/shipping/ghn/districts?provinceId=${provinceId}`)).data,
  getGhnWards: async (districtId) =>
    (await orderApi.get(`/shipping/ghn/wards?districtId=${districtId}`)).data,
  calculateGhnFee: async (payload) =>
    (await orderApi.post("/shipping/ghn/fee", payload)).data,
  createGhnOrder: async (payload) =>
    (await orderApi.post("/shipping/ghn/create-order", payload)).data,
  getGhnPrintUrl: async (orderCode) =>
    (await orderApi.post("/shipping/ghn/print-url", { orderCode })).data,
  cancelGhnOrder: async (orderCode) =>
    (await orderApi.post("/shipping/ghn/cancel", { orderCode })).data,
  getGhnTracking: async (orderCode) =>
    (await orderApi.get(`/shipping/ghn/tracking?orderCode=${encodeURIComponent(orderCode)}`)).data,
  getGoshipCities: async () =>
    (await orderApi.get("/shipping/goship/cities")).data,
  getGoshipDistricts: async (cityId) =>
    (await orderApi.get(`/shipping/goship/districts?cityId=${encodeURIComponent(cityId)}`)).data,
  getGoshipRates: async (payload) =>
    (await orderApi.post("/shipping/goship/rates", payload)).data,
  createGoshipShipment: async (payload) =>
    (await orderApi.post("/shipping/goship/create-shipment", payload)).data,
  getGoshipShipments: async () =>
    (await orderApi.get("/shipping/goship/shipments")).data,
  getGoshipTracking: async (shipmentId) =>
    (await orderApi.get(`/shipping/goship/tracking?shipmentId=${encodeURIComponent(shipmentId)}`)).data,
  cancelGoshipShipment: async (shipmentId) =>
    (await orderApi.post("/shipping/goship/cancel", { shipmentId })).data,
  cancelCarrierShipment: async (payload) =>
    (await orderApi.post("/shipping/carrier/cancel", payload)).data,
  syncOrderShippingStatus: async (orderId) =>
    (await orderApi.post("/shipping/sync-status", { orderId })).data,
  syncAllShippingStatuses: async () =>
    (await orderApi.post("/shipping/sync-all")).data,
};
