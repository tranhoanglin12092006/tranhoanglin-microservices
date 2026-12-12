package com.example.order_service.messaging;

import com.example.order_service.config.RabbitMQConfig;
import com.example.order_service.dto.OrderNotificationEvent;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
public class OrderNotificationProducer {

    private final RabbitTemplate rabbitTemplate;

    public OrderNotificationProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void sendOrderNotification(OrderNotificationEvent event) {
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.ORDER_EXCHANGE,
                RabbitMQConfig.ORDER_NOTIFICATION_ROUTING_KEY,
                event
        );
        System.out.println("OrderService Producer - Đã gửi thông báo đơn hàng #"
                + event.orderId() + " qua Exchange '" + RabbitMQConfig.ORDER_EXCHANGE
                + "' với Routing Key '" + RabbitMQConfig.ORDER_NOTIFICATION_ROUTING_KEY + "'");
    }
}
