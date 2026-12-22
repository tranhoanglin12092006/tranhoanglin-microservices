package com.example.product_service.service;

import com.example.product_service.dto.ContactRequest;
import com.example.product_service.dto.ContactResponse;
import com.example.product_service.entity.Contact;
import com.example.product_service.exception.ResourceNotFoundException;
import com.example.product_service.repository.ContactRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ContactService {

    private final ContactRepository repository;

    public ContactService(ContactRepository repository) {
        this.repository = repository;
    }

    private ContactResponse toResponse(Contact c) {
        return new ContactResponse(
                c.getId(),
                c.getFullName(),
                c.getEmail(),
                c.getPhone(),
                c.getSubject(),
                c.getMessage(),
                c.getStatus(),
                c.getAdminNote(),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    public List<ContactResponse> getAll() {
        return repository.findAllByOrderByCreatedAtDesc().stream().map(this::toResponse).toList();
    }

    public ContactResponse create(ContactRequest request) {
        Contact c = new Contact();
        c.setFullName(request.fullName().trim());
        c.setEmail(request.email().trim().toLowerCase());
        c.setPhone(request.phone() != null && !request.phone().isBlank() ? request.phone().trim() : null);
        c.setSubject(request.subject().trim());
        c.setMessage(request.message().trim());
        c.setStatus("NEW");
        return toResponse(repository.save(c));
    }

    public ContactResponse updateStatus(Long id, String status, String adminNote) {
        Contact existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy liên hệ: " + id));
        if (status != null && !status.isBlank()) {
            existing.setStatus(status.trim().toUpperCase());
        }
        if (adminNote != null) {
            existing.setAdminNote(adminNote.isBlank() ? null : adminNote.trim());
        }
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        Contact existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy liên hệ: " + id));
        repository.delete(existing);
    }
}
