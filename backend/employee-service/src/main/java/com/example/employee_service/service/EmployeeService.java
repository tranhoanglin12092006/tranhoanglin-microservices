package com.example.employee_service.service;

import com.example.employee_service.dto.EmployeeRequest;
import com.example.employee_service.dto.EmployeeResponse;
import com.example.employee_service.entity.Employee;
import com.example.employee_service.exception.ResourceNotFoundException;
import com.example.employee_service.repository.EmployeeRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class EmployeeService {

    private final EmployeeRepository repository;

    public EmployeeService(EmployeeRepository repository) {
        this.repository = repository;
    }

    private EmployeeResponse toResponse(Employee e) {
        return new EmployeeResponse(
                e.getId(), e.getFullName(), e.getEmail(), e.getPhone(),
                e.getRole(), e.getActive(), e.getCreatedAt()
        );
    }

    public List<EmployeeResponse> getAll() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    public EmployeeResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public EmployeeResponse create(EmployeeRequest request) {
        Employee employee = new Employee();
        employee.setFullName(request.fullName());
        employee.setEmail(request.email());
        employee.setPhone(request.phone());
        employee.setRole(request.role().trim().toUpperCase());
        employee.setActive(request.active() != null ? request.active() : true);
        employee.setCreatedAt(LocalDateTime.now());
        return toResponse(repository.save(employee));
    }

    public EmployeeResponse update(Long id, EmployeeRequest request) {
        Employee existing = findOrThrow(id);
        existing.setFullName(request.fullName());
        existing.setEmail(request.email());
        existing.setPhone(request.phone());
        existing.setRole(request.role().trim().toUpperCase());
        if (request.active() != null) {
            existing.setActive(request.active());
        }
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        repository.delete(findOrThrow(id));
    }

    private Employee findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên: " + id));
    }
}
