package com.example.order_service.messaging;

import com.example.order_service.config.RabbitMQConfig;
import com.example.order_service.dto.PaymentStatusEvent;
import com.example.order_service.service.OrderService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class PaymentEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(PaymentEventConsumer.class);

    private final OrderService orderService;
    private final Set<String> processedEventIds = ConcurrentHashMap.newKeySet();

    public PaymentEventConsumer(OrderService orderService) {
        this.orderService = orderService;
    }

    @RabbitListener(queues = RabbitMQConfig.ORDER_PAYMENT_QUEUE)
    public void handlePaymentStatusEvent(PaymentStatusEvent event) {
        if (event == null || event.orderId() == null || event.orderId() <= 0
                || event.status() == null || event.status().isBlank()) {
            String err = "Sự kiện thanh toán không hợp lệ: " + event;
            log.error("OrderService PaymentConsumer [ERROR] - {}", err);
            throw new AmqpRejectAndDontRequeueException(err);
        }

        // Chống xử lý trùng lặp Message (Idempotency)
        if (event.eventId() != null && !event.eventId().isBlank() && !processedEventIds.add(event.eventId())) {
            log.warn("OrderService PaymentConsumer - Bỏ qua event trùng lặp eventId={}", event.eventId());
            return;
        }
        // Giới hạn bộ nhớ set idempotency ở mức an toàn
        if (processedEventIds.size() > 5000) {
            processedEventIds.clear();
        }

        log.info("OrderService PaymentConsumer - Nhận sự kiện {} {} cho đơn #{} (txn={}, eventId={})",
                event.provider(), event.status(), event.orderId(), event.transactionCode(), event.eventId());

        try {
            orderService.applyPaymentStatusEvent(
                    event.orderId(),
                    event.provider(),
                    event.status(),
                    event.transactionCode(),
                    event.message()
            );
        } catch (Exception ex) {
            log.error("OrderService PaymentConsumer - Lỗi xử lý sự kiện thanh toán đơn #{}: {}",
                    event.orderId(), ex.getMessage());
            throw new AmqpRejectAndDontRequeueException("Lỗi xử lý sự kiện thanh toán: " + ex.getMessage(), ex);
        }
    }
}
