package com.example.promotion_service.config;

import com.example.promotion_service.entity.Voucher;
import com.example.promotion_service.repository.VoucherRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedPromotionData(VoucherRepository repository) {
        return args -> {
            if (repository.count() == 0) {
                LocalDateTime now = LocalDateTime.now();
                repository.saveAll(List.of(
                        new Voucher(null, "GIAM10", "PERCENT", new BigDecimal("10.00"), new BigDecimal("500000.00"), 100, 0, true, now.minusDays(1), now.plusMonths(3), "GLOBAL", null, null, "Giảm 10% cho tất cả đơn hàng"),
                        new Voucher(null, "GIAM500K", "FIXED", new BigDecimal("500000.00"), new BigDecimal("5000000.00"), 50, 0, true, now.minusDays(1), now.plusMonths(3), "GLOBAL", null, null, "Giảm 500K cho đơn từ 5 triệu"),
                        new Voucher(null, "FREESHIP", "FIXED", new BigDecimal("30000.00"), new BigDecimal("200000.00"), 200, 0, true, now.minusDays(1), now.plusMonths(3), "GLOBAL", null, null, "Hỗ trợ phí vận chuyển")
                ));
            }
        };
    }
}
