package com.example.user_service.service;

import com.example.user_service.dto.*;
import com.example.user_service.entity.Role;
import com.example.user_service.entity.User;
import com.example.user_service.exception.ResourceNotFoundException;
import com.example.user_service.repository.UserRepository;
import com.example.user_service.security.JwtUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class UserService {

    private final UserRepository repository;
    private final JwtUtil jwtUtil;
    private final String googleClientId;
    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<String, OtpEntry> otpStore = new ConcurrentHashMap<>();

    private record OtpEntry(String code, LocalDateTime expiresAt) {}

    public UserService(
            UserRepository repository,
            JwtUtil jwtUtil,
            @Value("${google.client-id:}") String googleClientId) {
        this.repository = repository;
        this.jwtUtil = jwtUtil;
        this.googleClientId = googleClientId == null ? "" : googleClientId.trim();
    }

    public List<UserResponse> getAll(String roleFilter) {
        if (roleFilter != null && !roleFilter.isBlank()) {
            Role role = parseRole(roleFilter);
            return repository.findByRole(role).stream().map(this::toResponse).toList();
        }
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    public Page<UserResponse> search(String keyword, String roleFilter, Pageable pageable) {
        String normalizedKeyword = (keyword != null && !keyword.isBlank()) ? keyword.trim() : null;
        Role role = (roleFilter != null && !roleFilter.isBlank()) ? parseRole(roleFilter) : null;
        return repository.search(normalizedKeyword, role, pageable).map(this::toResponse);
    }

    public List<UserResponse> getCustomers() {
        return repository.findByRole(Role.CUSTOMER).stream().map(this::toResponse).toList();
    }

    public List<UserResponse> getEmployees() {
        return repository.findByRoleNot(Role.CUSTOMER).stream().map(this::toResponse).toList();
    }

    public UserResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public UserResponse create(UserRequest request, Role defaultRole) {
        if (repository.existsByEmailIgnoreCase(request.email().trim())) {
            throw new IllegalArgumentException("Email đã tồn tại: " + request.email());
        }

        Role assignedRole = (request.role() != null && !request.role().isBlank())
                ? parseRole(request.role())
                : defaultRole;

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(request.email().trim().toLowerCase());
        String rawPassword = (request.password() != null && !request.password().isBlank())
                ? request.password()
                : "123456";
        user.setPassword(hashPassword(rawPassword));
        user.setPhone(request.phone().trim());
        user.setAddress(request.address() != null && !request.address().isBlank() ? request.address().trim() : null);
        user.setRole(assignedRole);
        user.setTier(request.tier() != null && !request.tier().isBlank()
                ? request.tier().trim().toUpperCase()
                : "STANDARD");
        user.setDepartment(request.department());
        user.setActive(request.active() != null ? request.active() : Boolean.TRUE);
        user.setCreatedAt(LocalDateTime.now());

        return toResponse(repository.save(user));
    }

    public UserResponse update(Long id, UserRequest request) {
        User existing = findOrThrow(id);
        String newEmail = request.email().trim().toLowerCase();
        if (!existing.getEmail().equalsIgnoreCase(newEmail) && repository.existsByEmailIgnoreCase(newEmail)) {
            throw new IllegalArgumentException("Email đã được sử dụng: " + newEmail);
        }

        existing.setFullName(request.fullName().trim());
        existing.setEmail(newEmail);
        if (request.password() != null && !request.password().isBlank()) {
            existing.setPassword(hashPassword(request.password()));
        }
        existing.setPhone(request.phone().trim());
        if (request.address() != null) {
            existing.setAddress(request.address().isBlank() ? null : request.address().trim());
        }
        if (request.role() != null && !request.role().isBlank()) {
            existing.setRole(parseRole(request.role()));
        }
        if (request.tier() != null && !request.tier().isBlank()) {
            existing.setTier(request.tier().trim().toUpperCase());
        }
        existing.setDepartment(request.department());
        if (request.active() != null) {
            existing.setActive(request.active());
        }

        return toResponse(repository.save(existing));
    }

    public UserResponse updateRole(Long id, RoleUpdateRequest request) {
        User existing = findOrThrow(id);
        existing.setRole(parseRole(request.role()));
        return toResponse(repository.save(existing));
    }

    public void changePassword(Long id, ChangePasswordRequest request) {
        User existing = findOrThrow(id);
        String currentHashed = hashPassword(request.currentPassword());
        if (!existing.getPassword().equals(currentHashed)) {
            throw new IllegalArgumentException("Mật khẩu hiện tại không chính xác");
        }
        existing.setPassword(hashPassword(request.newPassword()));
        repository.save(existing);
    }

    public void sendPasswordResetOtp(String rawEmail) {
        String email = rawEmail == null ? "" : rawEmail.trim().toLowerCase();
        if (email.isBlank()) {
            throw new IllegalArgumentException("Vui lòng nhập email tài khoản.");
        }
        repository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với email: " + email));

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        otpStore.put(email, new OtpEntry(otp, LocalDateTime.now().plusMinutes(10)));

        try {
            String json = String.format(
                    "{\"to\":\"%s\",\"otp\":\"%s\"}",
                    email.replace("\"", ""),
                    otp
            );
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("http://localhost:8089/api/notifications/otp-email"))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(15))
                    .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (res.statusCode() >= 400) {
                throw new IllegalStateException("Notification Service trả lỗi HTTP " + res.statusCode());
            }
        } catch (Exception ex) {
            otpStore.remove(email);
            throw new IllegalStateException("Không thể gửi email OTP lúc này. Vui lòng kiểm tra Notification Service (:8089).");
        }
    }

    public void resetPasswordWithOtp(String rawEmail, String rawOtp, String newPassword) {
        String email = rawEmail == null ? "" : rawEmail.trim().toLowerCase();
        String otp = rawOtp == null ? "" : rawOtp.trim();
        if (email.isBlank() || otp.isBlank()) {
            throw new IllegalArgumentException("Vui lòng nhập đầy đủ email và mã OTP.");
        }
        if (newPassword == null || newPassword.length() < 6) {
            throw new IllegalArgumentException("Mật khẩu mới phải có ít nhất 6 ký tự.");
        }
        OtpEntry entry = otpStore.get(email);
        if (entry == null || LocalDateTime.now().isAfter(entry.expiresAt())) {
            otpStore.remove(email);
            throw new IllegalArgumentException("Mã OTP đã hết hạn hoặc chưa được yêu cầu. Vui lòng gửi lại.");
        }
        if (!entry.code().equals(otp)) {
            throw new IllegalArgumentException("Mã OTP không chính xác.");
        }
        User user = repository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với email: " + email));
        user.setPassword(hashPassword(newPassword));
        repository.save(user);
        otpStore.remove(email);
    }

    public void delete(Long id) {
        repository.delete(findOrThrow(id));
    }

    public AuthResponse register(RegisterRequest request) {
        UserRequest userReq = new UserRequest(
                request.fullName(),
                request.email(),
                request.password(),
                request.phone(),
                Role.CUSTOMER.name(),
                "STANDARD",
                null,
                null,
                true
        );
        UserResponse created = create(userReq, Role.CUSTOMER);
        String token = jwtUtil.generateToken(created.id(), created.email(), created.role());
        return new AuthResponse(
                created.id(),
                created.fullName(),
                created.email(),
                created.phone(),
                created.address(),
                created.role(),
                created.tier(),
                created.permissions(),
                "Đăng ký tài khoản khách hàng thành công",
                token
        );
    }

    public AuthResponse login(LoginRequest request) {
        User user = repository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new IllegalArgumentException("Email hoặc mật khẩu không đúng"));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new IllegalArgumentException("Tài khoản đã bị khóa");
        }

        String hashed = hashPassword(request.password());
        if (!user.getPassword().equals(hashed)) {
            throw new IllegalArgumentException("Email hoặc mật khẩu không đúng");
        }

        String token = jwtUtil.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return new AuthResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress(),
                user.getRole().name(),
                user.getTier(),
                user.getRole().getPermissions(),
                "Đăng nhập thành công với vai trò " + user.getRole().name(),
                token
        );
    }

    /**
     * Xác thực Google ID Token trực tiếp qua Google tokeninfo endpoint.
     * - Nếu email đã có trong hệ thống -> đăng nhập ngay.
     * - Nếu email chưa có -> tự động tạo tài khoản CUSTOMER mới rồi đăng nhập.
     */
    public AuthResponse loginWithGoogle(String rawCredential) {
        String idToken = rawCredential == null ? "" : rawCredential.trim();
        if (idToken.isBlank()) {
            throw new IllegalArgumentException("Thiếu mã xác thực Google (credential).");
        }
        if (googleClientId.isBlank()) {
            throw new IllegalStateException("Chưa cấu hình GOOGLE_CLIENT_ID trên user-service.");
        }

        String json;
        try {
            String url = "https://oauth2.googleapis.com/tokeninfo?id_token="
                    + URLEncoder.encode(idToken, StandardCharsets.UTF_8);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (res.statusCode() != 200) {
                throw new IllegalArgumentException("Token Google không hợp lệ hoặc đã hết hạn.");
            }
            json = res.body();
        } catch (IllegalArgumentException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("Không thể xác thực với Google lúc này: " + ex.getMessage());
        }

        String aud = extractJsonField(json, "aud");
        if (!googleClientId.equals(aud)) {
            throw new IllegalArgumentException("Google Client ID không khớp với cấu hình hệ thống.");
        }

        String emailVerified = extractJsonField(json, "email_verified");
        if (!"true".equalsIgnoreCase(emailVerified)) {
            throw new IllegalArgumentException("Email Google chưa được xác minh.");
        }

        String email = extractJsonField(json, "email");
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Không lấy được email từ tài khoản Google.");
        }
        email = email.trim().toLowerCase();

        String fullName = extractJsonField(json, "name");
        if (fullName == null || fullName.isBlank()) {
            fullName = email.substring(0, email.indexOf('@'));
        }

        boolean isNewUser = false;
        User user = repository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null) {
            isNewUser = true;
            user = new User();
            user.setFullName(fullName.trim());
            user.setEmail(email);
            user.setPassword(hashPassword("GOOGLE_" + UUID.randomUUID()));
            user.setPhone("");
            user.setRole(Role.CUSTOMER);
            user.setTier("STANDARD");
            user.setActive(Boolean.TRUE);
            user.setCreatedAt(LocalDateTime.now());
            user = repository.save(user);
        } else if (!Boolean.TRUE.equals(user.getActive())) {
            throw new IllegalArgumentException("Tài khoản đã bị khóa.");
        }

        String token = jwtUtil.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        String msg = isNewUser
                ? "Đăng ký & đăng nhập bằng Google thành công!"
                : "Đăng nhập bằng Google thành công!";
        return new AuthResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress(),
                user.getRole().name(),
                user.getTier(),
                user.getRole().getPermissions(),
                msg,
                token
        );
    }

    private String extractJsonField(String json, String key) {
        if (json == null || key == null) return null;
        Pattern p = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*(?:\"((?:\\\\.|[^\"\\\\])*)\"|(true|false))");
        Matcher m = p.matcher(json);
        if (m.find()) {
            if (m.group(1) != null) {
                return m.group(1).replace("\\\"", "\"").replace("\\\\", "\\");
            }
            return m.group(2);
        }
        return null;
    }

    private User findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng: " + id));
    }

    private Role parseRole(String value) {
        try {
            return Role.fromString(value);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Vai trò không hợp lệ (chỉ hỗ trợ CUSTOMER, EMPLOYEE, MANAGER, ADMIN): " + value);
        }
    }

    public static String hashPassword(String raw) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("Không thể mã hóa mật khẩu", e);
        }
    }

    private UserResponse toResponse(User u) {
        return new UserResponse(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getPhone(),
                u.getAddress(),
                u.getRole().name(),
                u.getTier(),
                u.getDepartment(),
                u.getActive(),
                u.getRole().getPermissions(),
                u.getCreatedAt()
        );
    }
}
