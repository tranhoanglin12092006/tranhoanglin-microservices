package com.example.order_service.client;

import com.example.order_service.entity.Order;
import com.example.order_service.entity.OrderItem;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.util.*;

/**
 * Client tích hợp hóa đơn điện tử MISA meInvoice Sandbox (https://testapi.meinvoice.vn/api/integration).
 * Khi chưa cấu hình MEINVOICE_CLIENT_ID / tài khoản trong file .env, client tự chuyển sang chế độ
 * SANDBOX_LOCAL để luồng xuất/xem/hủy hóa đơn vẫn hoạt động đầy đủ phục vụ kiểm thử.
 */
@Component
public class MeInvoiceClient {

    private static final Logger log = LoggerFactory.getLogger(MeInvoiceClient.class);

    @Value("${meinvoice.base-url:https://testapi.meinvoice.vn/api/integration}")
    private String baseUrl;

    @Value("${meinvoice.client-id:}")
    private String clientId;

    @Value("${meinvoice.app-id:}")
    private String appId;

    @Value("${meinvoice.tax-code:}")
    private String taxCode;

    @Value("${meinvoice.username:}")
    private String username;

    @Value("${meinvoice.password:}")
    private String password;

    @Value("${meinvoice.inv-series:1C26TYY}")
    private String invSeries;

    @Value("${meinvoice.seller-name:CÔNG TY TNHH VÉLOX STUDIO}")
    private String sellerName;

    @Value("${meinvoice.seller-tax-code:0101243150}")
    private String sellerTaxCode;

    @Value("${meinvoice.seller-address:88 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP. Hồ Chí Minh}")
    private String sellerAddress;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();

    private String cachedToken;
    private long tokenExpiresAtMs = 0L;

    public boolean isConfigured() {
        boolean hasClient = clientId != null && !clientId.isBlank();
        boolean hasAuth = (username != null && !username.isBlank() && password != null && !password.isBlank())
                || (appId != null && !appId.isBlank());
        return hasClient && hasAuth;
    }

    public Map<String, Object> getConfigStatus() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("provider", "MISA_MEINVOICE");
        status.put("configured", isConfigured());
        status.put("mode", isConfigured() ? "SANDBOX_LIVE" : "SANDBOX_LOCAL");
        status.put("baseUrl", baseUrl);
        status.put("invSeries", invSeries);
        status.put("sellerName", getSellerName());
        status.put("sellerTaxCode", getSellerTaxCode());
        status.put("sellerAddress", getSellerAddress());
        return status;
    }

    public String getInvSeries() { return invSeries; }
    public String getSellerName() {
        return (sellerName != null && !sellerName.isBlank()) ? sellerName : "CÔNG TY TNHH VÉLOX STUDIO";
    }
    public String getSellerTaxCode() {
        return (sellerTaxCode != null && !sellerTaxCode.isBlank()) ? sellerTaxCode : "0101243150";
    }
    public String getSellerAddress() {
        return (sellerAddress != null && !sellerAddress.isBlank())
                ? sellerAddress
                : "88 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP. Hồ Chí Minh";
    }

    public record IssueResult(
            boolean success,
            String mode,
            String refId,
            String transactionId,
            String invSeries,
            String invNo,
            String lookupUrl,
            String errorMessage
    ) {}

    public IssueResult issueInvoice(
            Order order,
            String buyerCompanyName,
            String buyerTaxCode,
            String buyerAddress,
            String buyerEmail,
            int vatRate,
            long sequenceNo) {
        String refId = UUID.randomUUID().toString();
        String fallbackInvNo = String.format("%08d", sequenceNo);
        String fallbackTxn = "MISA" + order.getId() + "T" + (System.currentTimeMillis() % 1000000L);

        if (!isConfigured()) {
            log.info("meInvoice chưa cấu hình credentials trong .env → xuất hóa đơn ở chế độ SANDBOX_LOCAL cho đơn #{}", order.getId());
            return new IssueResult(
                    true,
                    "SANDBOX_LOCAL",
                    refId,
                    fallbackTxn,
                    invSeries,
                    fallbackInvNo,
                    "/api/orders/" + order.getId() + "/invoice/html",
                    null
            );
        }

        try {
            String token = getOrRefreshToken();
            if (token == null || token.isBlank()) {
                return new IssueResult(
                        false,
                        "SANDBOX_LIVE",
                        refId,
                        null,
                        invSeries,
                        null,
                        null,
                        "Không lấy được token từ MISA meInvoice Sandbox. Kiểm tra lại MEINVOICE_CLIENT_ID / USERNAME / PASSWORD."
                );
            }

            Map<String, Object> payload = buildInvoicePayload(
                    order, refId, buyerCompanyName, buyerTaxCode, buyerAddress, buyerEmail, vatRate
            );
            String json = objectMapper.writeValueAsString(payload);
            String endpoint = baseUrl.replaceAll("/+$", "") + "/itg/invoicepublishing/createinvoice";

            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/json")
                    .header("ClientID", clientId.trim())
                    .header("Authorization", "Bearer " + token)
                    .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            log.info("meInvoice Sandbox createinvoice HTTP {} for order #{}", resp.statusCode(), order.getId());

            if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                JsonNode root = objectMapper.readTree(resp.body());
                boolean ok = root.path("Success").asBoolean(true);
                if (!ok) {
                    String err = root.path("DescriptionErrorCode").asText(root.path("ErrorCode").asText("MISA từ chối phát hành hóa đơn."));
                    return new IssueResult(false, "SANDBOX_LIVE", refId, null, invSeries, null, null, err);
                }
                JsonNode data = root.path("Data");
                if (data.isTextual()) {
                    try { data = objectMapper.readTree(data.asText()); } catch (Exception ignored) {}
                }
                String txnId = firstNonBlank(data.path("TransactionID").asText(""), fallbackTxn);
                String invNo = firstNonBlank(data.path("InvNo").asText(""), fallbackInvNo);
                String series = firstNonBlank(data.path("InvSeries").asText(""), invSeries);
                return new IssueResult(
                        true,
                        "SANDBOX_LIVE",
                        refId,
                        txnId,
                        series,
                        invNo,
                        "https://test.meinvoice.vn/tra-cuu/?sc=" + txnId,
                        null
                );
            }
            return new IssueResult(
                    false,
                    "SANDBOX_LIVE",
                    refId,
                    null,
                    invSeries,
                    null,
                    null,
                    "MISA meInvoice Sandbox trả HTTP " + resp.statusCode() + ": " + truncate(resp.body(), 240)
            );
        } catch (Exception ex) {
            log.warn("Lỗi gọi MISA meInvoice Sandbox cho đơn #{}: {}", order.getId(), ex.getMessage());
            return new IssueResult(
                    false,
                    "SANDBOX_LIVE",
                    refId,
                    null,
                    invSeries,
                    null,
                    null,
                    "Không kết nối được MISA meInvoice Sandbox: " + ex.getMessage()
            );
        }
    }

    private String getOrRefreshToken() throws Exception {
        long now = System.currentTimeMillis();
        if (cachedToken != null && now < tokenExpiresAtMs) {
            return cachedToken;
        }
        String endpoint = baseUrl.replaceAll("/+$", "") + "/itg/invoicepublishing/token";
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("appid", appId);
        body.put("taxcode", taxCode != null && !taxCode.isBlank() ? taxCode : sellerTaxCode);
        body.put("username", username);
        body.put("password", password);

        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(12))
                .header("Content-Type", "application/json")
                .header("ClientID", clientId.trim())
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body), StandardCharsets.UTF_8))
                .build();

        HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            log.warn("meInvoice Sandbox token HTTP {}: {}", resp.statusCode(), truncate(resp.body(), 200));
            return null;
        }
        JsonNode root = objectMapper.readTree(resp.body());
        String token = root.path("Data").asText("");
        if (token.isBlank()) {
            token = root.path("access_token").asText("");
        }
        if (!token.isBlank()) {
            cachedToken = token;
            tokenExpiresAtMs = now + 20 * 60 * 1000L; // cache 20 phút
            return token;
        }
        return null;
    }

    private Map<String, Object> buildInvoicePayload(
            Order order,
            String refId,
            String buyerCompanyName,
            String buyerTaxCode,
            String buyerAddress,
            String buyerEmail,
            int vatRate) {
        BigDecimal total = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal divisor = BigDecimal.ONE.add(BigDecimal.valueOf(vatRate).divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
        BigDecimal net = total.divide(divisor, 0, RoundingMode.HALF_UP);
        BigDecimal vat = total.subtract(net);

        List<Map<String, Object>> details = new ArrayList<>();
        int line = 1;
        for (OrderItem item : order.getOrderItems()) {
            BigDecimal qty = BigDecimal.valueOf(item.getQuantity());
            BigDecimal unit = item.getUnitPrice() != null ? item.getUnitPrice() : BigDecimal.ZERO;
            BigDecimal lineTotal = unit.multiply(qty);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("ItemType", 1);
            row.put("LineNumber", line++);
            row.put("ItemCode", "SP" + item.getProductId());
            row.put("ItemName", item.getProductName()
                    + (item.getColor() != null && !item.getColor().isBlank() ? " - " + item.getColor() : "")
                    + (item.getSize() != null && !item.getSize().isBlank() ? " (Size " + item.getSize() + ")" : ""));
            row.put("UnitName", "Đôi");
            row.put("Quantity", qty);
            row.put("UnitPrice", unit);
            row.put("AmountOC", lineTotal);
            row.put("Amount", lineTotal);
            row.put("VATRateName", vatRate + "%");
            details.add(row);
        }

        Map<String, Object> inv = new LinkedHashMap<>();
        inv.put("RefID", refId);
        inv.put("InvSeries", invSeries);
        inv.put("InvDate", LocalDate.now().toString());
        inv.put("CurrencyCode", "VND");
        inv.put("ExchangeRate", 1);
        inv.put("PaymentMethodName", "TM/CK");
        inv.put("BuyerLegalName", buyerCompanyName != null ? buyerCompanyName : "");
        inv.put("BuyerTaxCode", buyerTaxCode != null ? buyerTaxCode : "");
        inv.put("BuyerAddress", buyerAddress != null && !buyerAddress.isBlank() ? buyerAddress : order.getShippingAddress());
        inv.put("BuyerFullName", order.getCustomerName());
        inv.put("BuyerPhoneNumber", order.getPhone());
        inv.put("BuyerEmail", buyerEmail != null ? buyerEmail : "");
        inv.put("TotalSaleAmount", net);
        inv.put("TotalVATAmount", vat);
        inv.put("TotalAmount", total);
        inv.put("OriginalInvoiceDetail", details);
        inv.put("OptionUserDefined", Map.of("MainCurrency", "VND"));

        Map<String, Object> wrapper = new LinkedHashMap<>();
        wrapper.put("SignType", 2);
        wrapper.put("InvoiceData", List.of(inv));
        return wrapper;
    }

    private String firstNonBlank(String a, String b) {
        return (a != null && !a.isBlank()) ? a : b;
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max) + "...";
    }
}
