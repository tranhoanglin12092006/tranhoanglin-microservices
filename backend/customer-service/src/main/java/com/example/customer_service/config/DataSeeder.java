package com.example.customer_service.config;

import com.example.customer_service.entity.Customer;
import com.example.customer_service.entity.CustomerAddress;
import com.example.customer_service.repository.CustomerAddressRepository;
import com.example.customer_service.repository.CustomerRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.LocalDateTime;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedCustomerData(
            CustomerRepository customerRepository,
            CustomerAddressRepository addressRepository) {
        return args -> {
            if (customerRepository.count() == 0) {
                List<Customer> customers = customerRepository.saveAll(List.of(
                        new Customer(null, "Nguyễn Văn An", "nguyenvanan@example.com", "0901234567", "VIP", true, LocalDateTime.now()),
                        new Customer(null, "Trần Thị Bình", "tranthibinh@example.com", "0912345678", "STANDARD", true, LocalDateTime.now()),
                        new Customer(null, "Lê Hoàng Cường", "lehoangcuong@example.com", "0923456789", "STANDARD", true, LocalDateTime.now())
                ));
                if (addressRepository.count() == 0) {
                    addressRepository.saveAll(List.of(
                            new CustomerAddress(null, customers.get(0), "Nguyễn Văn An", "0901234567", "123 Lê Lợi, Quận 1", "TP.HCM", true),
                            new CustomerAddress(null, customers.get(1), "Trần Thị Bình", "0912345678", "45 Nguyễn Huệ, Quận 1", "TP.HCM", true),
                            new CustomerAddress(null, customers.get(2), "Lê Hoàng Cường", "0923456789", "78 Cầu Giấy", "Hà Nội", true)
                    ));
                }
            }
        };
    }
}
