package com.example.order_service.service;

import com.example.order_service.controller.ShippingController;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Tự động đồng bộ trạng thái các đơn đang mở từ GHN & Goship mỗi 2 phút
 * để thay thế Webhook khi chạy trên môi trường localhost.
 */
@Component
public class ShippingSyncScheduler {

    private static final Logger log = LoggerFactory.getLogger(ShippingSyncScheduler.class);
    private final ShippingController shippingController;

    public ShippingSyncScheduler(ShippingController shippingController) {
        this.shippingController = shippingController;
    }

    @Scheduled(initialDelay = 30000, fixedDelay = 120000)
    public void autoSyncOpenShipments() {
        try {
            Map<String, Object> res = shippingController.runBulkSync();
            int checked = res.get("checked") instanceof Number n ? n.intValue() : 0;
            int updated = res.get("updated") instanceof Number n ? n.intValue() : 0;
            if (checked > 0) {
                log.info("[AutoSync] Đã kiểm tra {} đơn GHN/Goship đang mở, cập nhật {} đơn.", checked, updated);
            }
        } catch (Exception ex) {
            log.warn("[AutoSync] Lỗi đồng bộ nền: {}", ex.getMessage());
        }
    }
}
