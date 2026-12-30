package com.example.payment_service.config;

import com.example.payment_service.entity.PaymentMethod;
import com.example.payment_service.repository.PaymentMethodRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedPaymentData(PaymentMethodRepository methodRepository) {
        return args -> {
            if (methodRepository.count() == 0) {
                methodRepository.saveAll(List.of(
                        new PaymentMethod(null, "COD", "Thanh toán khi nhận hàng", true),
                        new PaymentMethod(null, "BANK_TRANSFER", "Chuyển khoản ngân hàng", true),
                        new PaymentMethod(null, "VNPAY", "Ví điện tử VNPay", true),
                        new PaymentMethod(null, "SEPAY", "Cổng thanh toán SePay (QR / Ngân hàng)", true),
                        new PaymentMethod(null, "MOMO", "Ví điện tử MoMo", true)
                ));
            } else if (methodRepository.findByCodeIgnoreCase("SEPAY").isEmpty()) {
                methodRepository.save(new PaymentMethod(null, "SEPAY", "Cổng thanh toán SePay (QR / Ngân hàng)", true));
            }
        };
    }
}
