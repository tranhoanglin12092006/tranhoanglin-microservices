package com.example.user_service.controller;

import com.example.user_service.dto.AuthResponse;
import com.example.user_service.dto.LoginRequest;
import com.example.user_service.dto.RegisterRequest;
import com.example.user_service.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;

    public AuthController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.register(request));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return userService.login(request);
    }

    @PostMapping("/google")
    public AuthResponse googleAuth(@RequestBody java.util.Map<String, String> body) {
        String credential = body.getOrDefault("credential", "");
        return userService.loginWithGoogle(credential);
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<java.util.Map<String, String>> forgotPassword(@RequestBody java.util.Map<String, String> body) {
        userService.sendPasswordResetOtp(body.getOrDefault("email", ""));
        return ResponseEntity.ok(java.util.Map.of("message", "Đã gửi mã OTP 6 số tới email của bạn (hiệu lực 10 phút)."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<java.util.Map<String, String>> resetPassword(@RequestBody java.util.Map<String, String> body) {
        userService.resetPasswordWithOtp(
                body.getOrDefault("email", ""),
                body.getOrDefault("otp", ""),
                body.getOrDefault("newPassword", "")
        );
        return ResponseEntity.ok(java.util.Map.of("message", "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay."));
    }
}
