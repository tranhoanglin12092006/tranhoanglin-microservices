package com.example.notification_service.service;

import com.example.notification_service.dto.NotificationRequest;
import com.example.notification_service.dto.NotificationResponse;
import com.example.notification_service.entity.Notification;
import com.example.notification_service.exception.ResourceNotFoundException;
import com.example.notification_service.repository.NotificationRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository repository;

    public NotificationService(NotificationRepository repository) {
        this.repository = repository;
    }

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(
                n.getId(), n.getCustomerId(), n.getOrderId(),
                n.getType(), n.getChannel(), n.getTitle(), n.getMessage(),
                n.getStatus(), n.getCreatedAt()
        );
    }

    public List<NotificationResponse> getAll() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    public NotificationResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public NotificationResponse create(NotificationRequest request) {
        return create(request, null);
    }

    public boolean existsByEventId(String eventId) {
        return eventId != null && !eventId.isBlank() && repository.existsByEventId(eventId);
    }

    public NotificationResponse create(NotificationRequest request, String eventId) {
        Notification n = new Notification();
        n.setCustomerId(request.customerId());
        n.setOrderId(request.orderId());
        n.setType(request.type().trim().toUpperCase());
        n.setChannel(request.channel() != null && !request.channel().isBlank() ? request.channel().trim().toUpperCase() : "EMAIL");
        n.setTitle(request.title());
        n.setMessage(request.message());
        n.setStatus("SENT");
        n.setEventId(eventId != null && !eventId.isBlank() ? eventId : null);
        n.setCreatedAt(LocalDateTime.now());
        return toResponse(repository.save(n));
    }

    public NotificationResponse markAsRead(Long id) {
        Notification existing = findOrThrow(id);
        existing.setStatus("READ");
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        repository.delete(findOrThrow(id));
    }

    private Notification findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông báo: " + id));
    }
}
