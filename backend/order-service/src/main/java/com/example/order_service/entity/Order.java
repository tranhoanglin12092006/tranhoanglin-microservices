package com.example.order_service.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.Nationalized;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Nationalized
    @Column(name = "customer_name", length = 150, nullable = false, columnDefinition = "nvarchar(150)")
    private String customerName;

    @Nationalized
    @Column(name = "shipping_address", length = 500, nullable = false, columnDefinition = "nvarchar(500)")
    private String shippingAddress;

    @Nationalized
    @Column(name = "phone", length = 20, nullable = false, columnDefinition = "nvarchar(20)")
    private String phone;

    @Column(name = "total_amount", precision = 18, scale = 2, nullable = false)
    private BigDecimal totalAmount;

    @Nationalized
    @Column(name = "status", length = 50, nullable = false, columnDefinition = "nvarchar(50)")
    private String status;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "ghn_order_code", length = 60)
    private String ghnOrderCode;

    @Column(name = "goship_order_code", length = 60)
    private String goshipOrderCode;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnoreProperties("order")
    private List<OrderItem> orderItems = new ArrayList<>();
}
