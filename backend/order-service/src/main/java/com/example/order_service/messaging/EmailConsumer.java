package com.example.order_service.messaging;

import com.example.order_service.config.RabbitMQConfig;
import com.example.order_service.dto.EmailMessageRequest;
import com.example.order_service.service.EmailService;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class EmailConsumer {

    private final EmailService emailService;

    public EmailConsumer(EmailService emailService) {
        this.emailService = emailService;
    }

    @RabbitListener(queues = RabbitMQConfig.QUEUE_NAME)
    public void receiveMessage(EmailMessageRequest message) throws InterruptedException {
        System.out.println("Consumer - Nhận Message JSON:");
        System.out.println("  - Order ID: " + message.orderId());
        System.out.println("  - Email: " + message.customerEmail());
        System.out.println("  - Khách hàng: " + message.customerName());
        System.out.println("  - Tiêu đề: " + message.subject());
        System.out.println("Consumer Thread: " + Thread.currentThread().getName());
        emailService.sendEmail(message);
    }
}