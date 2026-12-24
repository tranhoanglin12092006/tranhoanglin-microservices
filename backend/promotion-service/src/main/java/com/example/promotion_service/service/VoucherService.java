package com.example.promotion_service.service;

import com.example.promotion_service.dto.VoucherApplyRequest;
import com.example.promotion_service.dto.VoucherApplyResponse;
import com.example.promotion_service.dto.VoucherRequest;
import com.example.promotion_service.dto.VoucherResponse;
import com.example.promotion_service.entity.Voucher;
import com.example.promotion_service.exception.ResourceNotFoundException;
import com.example.promotion_service.repository.VoucherRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class VoucherService {

    private final VoucherRepository repository;

    public VoucherService(VoucherRepository repository) {
        this.repository = repository;
    }

    private VoucherResponse toResponse(Voucher v) {
        return new VoucherResponse(
                v.getId(), v.getCode(), v.getDiscountType(), v.getDiscountValue(),
                v.getMinOrderAmount(), v.getUsageLimit(), v.getUsedCount(),
                v.getActive(), v.getStartDate(), v.getEndDate(),
                v.getScope() != null && !v.getScope().isBlank() ? v.getScope() : "GLOBAL",
                v.getTargetProductIds(),
                v.getTargetUserId(),
                v.getDescription()
        );
    }

    public List<VoucherResponse> getAll() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    public VoucherResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public VoucherResponse create(VoucherRequest request) {
        Voucher v = new Voucher();
        applyRequest(v, request);
        v.setUsedCount(0);
        return toResponse(repository.save(v));
    }

    public VoucherResponse update(Long id, VoucherRequest request) {
        Voucher existing = findOrThrow(id);
        applyRequest(existing, request);
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        repository.delete(findOrThrow(id));
    }

    @Transactional
    public VoucherApplyResponse applyVoucher(VoucherApplyRequest request) {
        Voucher voucher = repository.findByCodeIgnoreCase(request.code().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã giảm giá: " + request.code()));

        LocalDateTime now = LocalDateTime.now();
        if (!Boolean.TRUE.equals(voucher.getActive())) {
            throw new IllegalArgumentException("Mã giảm giá hiện đang bị khóa");
        }
        if (now.isBefore(voucher.getStartDate()) || now.isAfter(voucher.getEndDate())) {
            throw new IllegalArgumentException("Mã giảm giá chưa đến hạn hoặc đã hết hạn");
        }
        if (voucher.getUsedCount() >= voucher.getUsageLimit()) {
            throw new IllegalArgumentException("Mã giảm giá đã hết lượt sử dụng");
        }
        if (request.orderAmount().compareTo(voucher.getMinOrderAmount()) < 0) {
            throw new IllegalArgumentException("Đơn hàng chưa đạt giá trị tối thiểu: " + voucher.getMinOrderAmount());
        }

        BigDecimal discount;
        if ("PERCENT".equalsIgnoreCase(voucher.getDiscountType())) {
            discount = request.orderAmount()
                    .multiply(voucher.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        } else {
            discount = voucher.getDiscountValue();
        }
        if (discount.compareTo(request.orderAmount()) > 0) {
            discount = request.orderAmount();
        }

        voucher.setUsedCount(voucher.getUsedCount() + 1);
        repository.save(voucher);

        BigDecimal finalAmount = request.orderAmount().subtract(discount);
        return new VoucherApplyResponse(voucher.getCode(), discount, finalAmount);
    }

    @Transactional
    public void releaseVoucher(String code) {
        repository.findByCodeIgnoreCase(code.trim()).ifPresent(v -> {
            if (v.getUsedCount() > 0) {
                v.setUsedCount(v.getUsedCount() - 1);
                repository.save(v);
            }
        });
    }

    private Voucher findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã giảm giá: " + id));
    }

    private void applyRequest(Voucher v, VoucherRequest request) {
        LocalDateTime now = LocalDateTime.now();
        v.setCode(request.code().trim().toUpperCase());
        v.setDiscountType(request.discountType().trim().toUpperCase());
        v.setDiscountValue(request.discountValue());
        v.setMinOrderAmount(request.minOrderAmount());
        v.setUsageLimit(request.usageLimit());
        v.setActive(request.active() != null ? request.active() : true);
        v.setStartDate(request.startDate() != null ? request.startDate() : now.minusDays(1));
        v.setEndDate(request.endDate() != null ? request.endDate() : now.plusMonths(3));
        String scope = (request.scope() != null && !request.scope().isBlank())
                ? request.scope().trim().toUpperCase()
                : "GLOBAL";
        v.setScope("SPECIFIC".equals(scope) ? "SPECIFIC" : "GLOBAL");
        v.setTargetProductIds(
                "SPECIFIC".equals(v.getScope()) && request.targetProductIds() != null && !request.targetProductIds().isBlank()
                        ? request.targetProductIds().trim()
                        : null
        );
        v.setTargetUserId("SPECIFIC".equals(v.getScope()) ? request.targetUserId() : null);
        v.setDescription(request.description() != null && !request.description().isBlank() ? request.description().trim() : null);
    }
}
