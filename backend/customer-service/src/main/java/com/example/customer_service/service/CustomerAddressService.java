package com.example.customer_service.service;

import com.example.customer_service.dto.CustomerAddressRequest;
import com.example.customer_service.dto.CustomerAddressResponse;
import com.example.customer_service.entity.Customer;
import com.example.customer_service.entity.CustomerAddress;
import com.example.customer_service.exception.ResourceNotFoundException;
import com.example.customer_service.repository.CustomerAddressRepository;
import com.example.customer_service.repository.CustomerRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CustomerAddressService {

    private final CustomerAddressRepository addressRepository;
    private final CustomerRepository customerRepository;

    public CustomerAddressService(
            CustomerAddressRepository addressRepository,
            CustomerRepository customerRepository) {
        this.addressRepository = addressRepository;
        this.customerRepository = customerRepository;
    }

    private CustomerAddressResponse toResponse(CustomerAddress a) {
        return new CustomerAddressResponse(
                a.getId(), a.getCustomer().getId(), a.getCustomer().getFullName(),
                a.getRecipientName(), a.getPhone(), a.getAddressLine(), a.getCity(), a.getIsDefault()
        );
    }

    public List<CustomerAddressResponse> getAll() {
        return addressRepository.findAll().stream().map(this::toResponse).toList();
    }

    public CustomerAddressResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public CustomerAddressResponse create(CustomerAddressRequest request) {
        Customer customer = findCustomerOrThrow(request.customerId());
        CustomerAddress address = new CustomerAddress();
        address.setCustomer(customer);
        address.setRecipientName(request.recipientName());
        address.setPhone(request.phone());
        address.setAddressLine(request.addressLine());
        address.setCity(request.city());
        address.setIsDefault(request.isDefault() != null ? request.isDefault() : false);
        return toResponse(addressRepository.save(address));
    }

    public CustomerAddressResponse update(Long id, CustomerAddressRequest request) {
        CustomerAddress existing = findOrThrow(id);
        Customer customer = findCustomerOrThrow(request.customerId());
        existing.setCustomer(customer);
        existing.setRecipientName(request.recipientName());
        existing.setPhone(request.phone());
        existing.setAddressLine(request.addressLine());
        existing.setCity(request.city());
        if (request.isDefault() != null) {
            existing.setIsDefault(request.isDefault());
        }
        return toResponse(addressRepository.save(existing));
    }

    public void delete(Long id) {
        addressRepository.delete(findOrThrow(id));
    }

    private CustomerAddress findOrThrow(Long id) {
        return addressRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy địa chỉ khách hàng: " + id));
    }

    private Customer findCustomerOrThrow(Long customerId) {
        return customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khách hàng: " + customerId));
    }
}
