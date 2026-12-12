package com.example.order_service.service;

import com.example.order_service.dto.EmailMessageRequest;
import org.springframework.stereotype.Service;
import org.springframework.scheduling.annotation.Async;

@Service
public class EmailService {

    // @Async
    public void sendEmail() throws InterruptedException {
        System.out.println("Bắt đầu gởi mail");
        System.out.println("Email Thread: " + Thread.currentThread().getName());
        Thread.sleep(5000);
        System.out.println("Gửi Email thành công");
    }

    public void sendEmail(EmailMessageRequest message) throws InterruptedException {
        System.out.println("Bắt đầu gởi mail tới: " + message.customerEmail()
                + " | Khách hàng: " + message.customerName()
                + " | Đơn hàng #" + message.orderId());
        System.out.println("Tiêu đề: " + message.subject());
        System.out.println("Nội dung: " + message.content());
        System.out.println("Email Thread: " + Thread.currentThread().getName());
        Thread.sleep(5000);
        System.out.println("Gửi Email thành công cho đơn hàng #" + message.orderId());
    }
}