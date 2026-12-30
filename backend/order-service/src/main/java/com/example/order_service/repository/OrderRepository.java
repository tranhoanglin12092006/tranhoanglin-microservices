package com.example.order_service.repository;

import com.example.order_service.entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    long countByStatusIgnoreCase(String status);

    Optional<Order> findFirstByStatusIgnoreCaseOrderByCreatedAtAsc(String status);

    Optional<Order> findFirstByGhnOrderCodeIgnoreCase(String ghnOrderCode);

    Optional<Order> findFirstByGoshipOrderCodeIgnoreCase(String goshipOrderCode);

    @Query("""
            SELECT o FROM Order o
            WHERE (:keyword IS NULL OR LOWER(o.customerName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR o.phone LIKE CONCAT('%', :keyword, '%')
                   OR LOWER(o.shippingAddress) LIKE LOWER(CONCAT('%', :keyword, '%')))
              AND (:status IS NULL OR UPPER(o.status) = UPPER(:status))
              AND (:customerId IS NULL OR o.customerId = :customerId)
            """)
    Page<Order> search(
            @Param("keyword") String keyword,
            @Param("status") String status,
            @Param("customerId") Long customerId,
            Pageable pageable
    );
}
