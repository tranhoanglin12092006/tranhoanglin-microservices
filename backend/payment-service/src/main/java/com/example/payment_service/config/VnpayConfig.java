package com.example.payment_service.config;

import jakarta.servlet.http.HttpServletRequest;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@Configuration
@ConfigurationProperties(prefix = "vnpay")
@Getter
@Setter
public class VnpayConfig {

    private String tmnCode;
    private String hashSecret;
    private String payUrl;
    private String returnUrl;
    private String version = "2.1.0";
    private String command = "pay";
    private String orderType = "other";
    private String orderServiceUrl = "http://localhost:8082";

    public static final Map<String, String> RESPONSE_MESSAGES = Map.ofEntries(
            Map.entry("00", "Giao dịch thành công."),
            Map.entry("07", "Trừ tiền thành công. Giao dịch bị nghi ngờ (liên quan tới lừa đảo, giao dịch bất thường)."),
            Map.entry("09", "Thẻ/Tài khoản của khách hàng chưa đăng ký dịch vụ InternetBanking tại ngân hàng."),
            Map.entry("10", "Khách hàng xác thực thông tin thẻ/tài khoản không đúng quá 3 lần."),
            Map.entry("11", "Đã hết hạn chờ thanh toán. Vui lòng thực hiện lại giao dịch."),
            Map.entry("12", "Thẻ/Tài khoản của khách hàng bị khóa."),
            Map.entry("13", "Quý khách nhập sai mật khẩu xác thực giao dịch (OTP)."),
            Map.entry("24", "Khách hàng đã hủy giao dịch."),
            Map.entry("51", "Tài khoản của quý khách không đủ số dư để thực hiện giao dịch."),
            Map.entry("65", "Tài khoản của quý khách đã vượt quá hạn mức giao dịch trong ngày."),
            Map.entry("75", "Ngân hàng thanh toán đang bảo trì."),
            Map.entry("79", "Khách hàng nhập sai mật khẩu thanh toán quá số lần quy định."),
            Map.entry("99", "Lỗi không xác định trong quá trình thanh toán.")
    );

    public static String hmacSHA512(String key, String data) {
        try {
            if (key == null || data == null) {
                throw new IllegalArgumentException("Key và data không được để trống.");
            }
            Mac hmac512 = Mac.getInstance("HmacSHA512");
            byte[] hmacKeyBytes = key.getBytes(StandardCharsets.UTF_8);
            SecretKeySpec secretKey = new SecretKeySpec(hmacKeyBytes, "HmacSHA512");
            hmac512.init(secretKey);
            byte[] result = hmac512.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(result.length * 2);
            for (byte b : result) {
                sb.append(String.format("%02x", b & 0xff));
            }
            return sb.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("Không thể tạo chữ ký HMAC-SHA512 cho VNPay.", ex);
        }
    }

    public static String getIpAddress(HttpServletRequest request) {
        String ipAddress = request.getHeader("X-FORWARDED-FOR");
        if (ipAddress == null || ipAddress.isBlank()) {
            ipAddress = request.getRemoteAddr();
        } else {
            ipAddress = ipAddress.split(",")[0].trim();
        }
        if ("0:0:0:0:0:0:0:1".equals(ipAddress) || "::1".equals(ipAddress) || ipAddress == null || ipAddress.isBlank()) {
            return "127.0.0.1";
        }
        return ipAddress;
    }

    public static String getMessageForCode(String code) {
        return RESPONSE_MESSAGES.getOrDefault(code, "Giao dịch không thành công (mã lỗi: " + code + ").");
    }
}
