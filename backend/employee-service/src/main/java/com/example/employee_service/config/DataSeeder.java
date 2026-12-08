package com.example.employee_service.config;

import com.example.employee_service.entity.Employee;
import com.example.employee_service.repository.EmployeeRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.LocalDateTime;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedEmployeeData(EmployeeRepository repository) {
        return args -> {
            if (repository.count() == 0) {
                LocalDateTime now = LocalDateTime.now();
                repository.saveAll(List.of(
                        new Employee(null, "Phạm Quản Trị", "admin@shoponline.vn", "0909000001", "ADMIN", true, now),
                        new Employee(null, "Võ Nhân Viên", "staff@shoponline.vn", "0909000002", "STAFF", true, now),
                        new Employee(null, "Đặng Thủ Kho", "warehouse@shoponline.vn", "0909000003", "WAREHOUSE", true, now)
                ));
            }
        };
    }
}
