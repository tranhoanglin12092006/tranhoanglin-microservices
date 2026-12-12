package com.example.notification_service.messaging;

import com.example.notification_service.config.RabbitMQConfig;
import com.example.notification_service.dto.NotificationRequest;
import com.example.notification_service.dto.NotificationResponse;
import com.example.notification_service.dto.OrderNotificationEvent;
import com.example.notification_service.service.NotificationService;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class OrderNotificationConsumer {

    private final NotificationService notificationService;

    public OrderNotificationConsumer(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @RabbitListener(queues = RabbitMQConfig.ORDER_NOTIFICATION_QUEUE)
    public void handleOrderNotification(OrderNotificationEvent event) {
        System.out.println("NotificationService Consumer - Nhận Message: " + event);
        System.out.println("Consumer Thread: " + Thread.currentThread().getName());

        if (event == null
                || event.orderId() == null || event.orderId() <= 0
                || event.type() == null || event.type().isBlank()
                || event.title() == null || event.title().isBlank()
                || event.message() == null || event.message().isBlank()) {
            String errorMsg = "Dữ liệu thông báo đơn hàng không hợp lệ: " + event;
            System.err.println("NotificationService Consumer [ERROR] - " + errorMsg);
            throw new AmqpRejectAndDontRequeueException(errorMsg);
        }

        NotificationRequest request = new NotificationRequest(
                event.customerId(),
                event.orderId(),
                event.type(),
                event.channel(),
                event.title(),
                event.message()
        );

        NotificationResponse saved = notificationService.create(request);
        System.out.println("NotificationService Consumer - Đã lưu thông báo #" + saved.id()
                + " cho đơn hàng #" + saved.orderId() + " (status=" + saved.status() + ")");
    }
}
