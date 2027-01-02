package com.example.payment_service.messaging;

import com.example.payment_service.config.RabbitMQConfig;
import com.example.payment_service.dto.PaymentStatusEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.UUID;

@Component
public class PaymentEventProducer {

    private static final Logger log = LoggerFactory.getLogger(PaymentEventProducer.class);

    private final RabbitTemplate rabbitTemplate;

    public PaymentEventProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    /**
     * Đẩy sự kiện thanh toán (PAID / FAILED / CANCELLED) lên RabbitMQ.
     * Trả về true nếu gửi thành công, false nếu RabbitMQ tạm thời gián đoạn để caller fallback.
     */
    public boolean publish(
            Long orderId,
            String provider,
            String status,
            String transactionCode,
            BigDecimal amount,
            String message) {
        if (orderId == null) {
            return false;
        }
        PaymentStatusEvent event = new PaymentStatusEvent(
                UUID.randomUUID().toString(),
                orderId,
                provider,
                status,
                transactionCode,
                amount,
                message
        );
        try {
            rabbitTemplate.convertAndSend(
                    RabbitMQConfig.PAYMENT_EXCHANGE,
                    RabbitMQConfig.PAYMENT_ROUTING_KEY,
                    event
            );
            log.info("PaymentService Producer - Đã gửi sự kiện thanh toán {} {} đơn #{} (txn={}, eventId={}) lên exchange '{}'",
                    provider, status, orderId, transactionCode, event.eventId(), RabbitMQConfig.PAYMENT_EXCHANGE);
            return true;
        } catch (Exception ex) {
            log.warn("PaymentService Producer - Gửi RabbitMQ thất bại cho đơn #{} ({} {}): {}",
                    orderId, provider, status, ex.getMessage());
            return false;
        }
    }
}
