package com.example.user_service.service;

import com.example.user_service.dto.*;
import com.example.user_service.entity.Role;
import com.example.user_service.entity.User;
import com.example.user_service.exception.ResourceNotFoundException;
import com.example.user_service.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;

@Service
public class UserService {

    private final UserRepository repository;

    public UserService(UserRepository repository) {
        this.repository = repository;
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
        return new AuthResponse(
                created.id(),
                created.fullName(),
                created.email(),
                created.phone(),
                created.address(),
                created.role(),
                created.tier(),
                created.permissions(),
                "Đăng ký tài khoản khách hàng thành công"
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

        return new AuthResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress(),
                user.getRole().name(),
                user.getTier(),
                user.getRole().getPermissions(),
                "Đăng nhập thành công với vai trò " + user.getRole().name()
        );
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
