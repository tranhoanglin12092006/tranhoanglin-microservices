package com.example.notification_service.config;

import com.example.notification_service.entity.Notification;
import com.example.notification_service.repository.NotificationRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.LocalDateTime;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedNotificationData(NotificationRepository repository) {
        return args -> {
            if (repository.count() == 0) {
                LocalDateTime now = LocalDateTime.now();
                repository.saveAll(List.of(
                        new Notification(null, 1L, null, "PROMOTION", "EMAIL", "Ưu đãi thành viên VIP", "Nhập mã GIAM10 để được giảm 10% cho đơn từ 500.000đ.", "SENT", now),
                        new Notification(null, 2L, null, "PROMOTION", "IN_APP", "Miễn phí vận chuyển", "Nhập mã FREESHIP giảm ngay 30.000đ phí giao hàng.", "SENT", now)
                ));
            }
        };
    }
}
