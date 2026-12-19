package com.example.order_service.config;

public final class OrderConstants {

    private OrderConstants() {
    }

    // Trạng thái đơn hàng
    public static final String STATUS_PENDING = "PENDING";
    public static final String STATUS_CANCELLED = "CANCELLED";

    // Loại & kênh thông báo RabbitMQ
    public static final String NOTIF_TYPE_ORDER_STATUS = "ORDER_STATUS";
    public static final String NOTIF_CHANNEL_EMAIL = "EMAIL";
    public static final String NOTIF_CHANNEL_IN_APP = "IN_APP";
}
