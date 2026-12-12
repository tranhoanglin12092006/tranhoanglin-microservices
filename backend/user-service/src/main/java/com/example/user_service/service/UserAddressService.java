package com.example.user_service.service;

import com.example.user_service.dto.UserAddressRequest;
import com.example.user_service.dto.UserAddressResponse;
import com.example.user_service.entity.UserAddress;
import com.example.user_service.exception.ResourceNotFoundException;
import com.example.user_service.repository.UserAddressRepository;
import com.example.user_service.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class UserAddressService {

    private final UserAddressRepository repository;
    private final UserRepository userRepository;

    public UserAddressService(UserAddressRepository repository, UserRepository userRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
    }

    public List<UserAddressResponse> getAll(Long userId) {
        List<UserAddress> list = (userId != null)
                ? repository.findByUserId(userId)
                : repository.findAll();
        return list.stream().map(this::toResponse).toList();
    }

    public UserAddressResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public UserAddressResponse create(UserAddressRequest request) {
        if (!userRepository.existsById(request.userId())) {
            throw new ResourceNotFoundException("Không tìm thấy người dùng: " + request.userId());
        }
        UserAddress address = new UserAddress();
        address.setUserId(request.userId());
        address.setRecipientName(request.recipientName().trim());
        address.setPhone(request.phone().trim());
        address.setAddressLine(request.addressLine().trim());
        address.setCity(request.city().trim());
        address.setIsDefault(request.isDefault() != null ? request.isDefault() : Boolean.FALSE);
        address.setCreatedAt(LocalDateTime.now());
        return toResponse(repository.save(address));
    }

    public UserAddressResponse update(Long id, UserAddressRequest request) {
        UserAddress existing = findOrThrow(id);
        existing.setUserId(request.userId());
        existing.setRecipientName(request.recipientName().trim());
        existing.setPhone(request.phone().trim());
        existing.setAddressLine(request.addressLine().trim());
        existing.setCity(request.city().trim());
        if (request.isDefault() != null) {
            existing.setIsDefault(request.isDefault());
        }
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        repository.delete(findOrThrow(id));
    }

    private UserAddress findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy địa chỉ: " + id));
    }

    private UserAddressResponse toResponse(UserAddress a) {
        return new UserAddressResponse(
                a.getId(),
                a.getUserId(),
                a.getRecipientName(),
                a.getPhone(),
                a.getAddressLine(),
                a.getCity(),
                a.getIsDefault(),
                a.getCreatedAt()
        );
    }
}
