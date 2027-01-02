package com.example.order_service.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;

import java.util.function.Supplier;

/**
 * Tiện ích chịu lỗi Retry (Exponential Backoff) cho các lời gọi liên service (RestClient).
 * - Chỉ retry lỗi tạm thời: mất kết nối, timeout, lỗi 5xx, hoặc Eureka chưa kịp cập nhật instance.
 * - KHÔNG retry lỗi nghiệp vụ 4xx (VD: hết hàng, voucher sai, không tìm thấy dữ liệu).
 */
public final class RetryUtil {

    private static final Logger log = LoggerFactory.getLogger(RetryUtil.class);
    private static final int DEFAULT_MAX_ATTEMPTS = 3;
    private static final long DEFAULT_INITIAL_DELAY_MS = 300L;

    private RetryUtil() {}

    public static <T> T execute(String operation, Supplier<T> action) {
        return execute(operation, DEFAULT_MAX_ATTEMPTS, DEFAULT_INITIAL_DELAY_MS, action);
    }

    public static void executeVoid(String operation, Runnable action) {
        execute(operation, DEFAULT_MAX_ATTEMPTS, DEFAULT_INITIAL_DELAY_MS, () -> {
            action.run();
            return null;
        });
    }

    public static <T> T execute(String operation, int maxAttempts, long initialDelayMs, Supplier<T> action) {
        long delay = initialDelayMs;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                return action.get();
            } catch (RuntimeException ex) {
                boolean retryable = isRetryable(ex);
                if (!retryable || attempt >= maxAttempts) {
                    if (attempt > 1) {
                        log.error("[Retry] {} thất bại sau {} lần thử: {}", operation, attempt, ex.getMessage());
                    }
                    throw ex;
                }
                log.warn("[Retry] {} lần {}/{} lỗi tạm thời ({}). Thử lại sau {}ms...",
                        operation, attempt, maxAttempts, ex.getClass().getSimpleName(), delay);
                try {
                    Thread.sleep(delay);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw ex;
                }
                delay *= 2;
            }
        }
        throw new IllegalStateException("Retry loop exited unexpectedly for " + operation);
    }

    private static boolean isRetryable(Throwable ex) {
        if (ex instanceof ResourceAccessException || ex instanceof HttpServerErrorException) {
            return true;
        }
        if (ex instanceof IllegalStateException && ex.getMessage() != null
                && ex.getMessage().contains("No instances available")) {
            return true;
        }
        return false;
    }
}
