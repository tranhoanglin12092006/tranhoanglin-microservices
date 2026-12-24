package com.example.promotion_service.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "vouchers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Voucher {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "code", length = 50, nullable = false, unique = true)
    private String code;

    @Column(name = "discount_type", length = 20, nullable = false)
    private String discountType;

    @Column(name = "discount_value", precision = 18, scale = 2, nullable = false)
    private BigDecimal discountValue;

    @Column(name = "min_order_amount", precision = 18, scale = 2, nullable = false)
    private BigDecimal minOrderAmount;

    @Column(name = "usage_limit", nullable = false)
    private Integer usageLimit;

    @Column(name = "used_count", nullable = false)
    private Integer usedCount;

    @Column(name = "active", nullable = false)
    private Boolean active;

    @Column(name = "start_date", nullable = false)
    private LocalDateTime startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDateTime endDate;

    // Phạm vi áp dụng: GLOBAL (giảm chung) | SPECIFIC (giảm riêng theo sản phẩm / khách hàng)
    @Column(name = "scope", length = 20)
    private String scope = "GLOBAL";

    @Column(name = "target_product_ids", length = 500)
    private String targetProductIds;

    @Column(name = "target_user_id")
    private Long targetUserId;

    @Column(name = "description", length = 300)
    private String description;
}
