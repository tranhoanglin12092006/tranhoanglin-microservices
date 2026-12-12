package com.example.user_service.config;

import com.example.user_service.entity.Role;
import com.example.user_service.entity.User;
import com.example.user_service.repository.UserRepository;
import com.example.user_service.service.UserService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository repository;

    public DataSeeder(UserRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(String... args) {
        if (repository.count() > 0) {
            return;
        }

        String defaultHash = UserService.hashPassword("123456");
        LocalDateTime now = LocalDateTime.now();

        repository.saveAll(List.of(
                new User(null, "Quản trị viên Hệ thống", "admin@shoponline.vn", defaultHash,
                        "0901000001", Role.ADMIN, "INTERNAL", "Ban Giám Đốc", true, now),
                new User(null, "Trần Quản Lý", "manager@shoponline.vn", defaultHash,
                        "0901000002", Role.MANAGER, "INTERNAL", "Vận Hành", true, now),
                new User(null, "Lê Nhân Viên Kho", "staff@shoponline.vn", defaultHash,
                        "0901000003", Role.EMPLOYEE, "INTERNAL", "Kho Hàng", true, now),
                new User(null, "Nguyễn Văn Khách", "khach1@gmail.com", defaultHash,
                        "0909111222", Role.CUSTOMER, "GOLD", null, true, now),
                new User(null, "Phạm Thị Lan", "lan.pham@gmail.com", defaultHash,
                        "0909333444", Role.CUSTOMER, "STANDARD", null, true, now)
        ));
    }
}
