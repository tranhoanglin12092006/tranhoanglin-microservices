package com.example.notification_service.service;

import com.example.notification_service.config.MailConfig;
import com.example.notification_service.dto.OrderNotificationEvent;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;
import java.io.*;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
public class GmailSmtpService {

    private static final Logger log = LoggerFactory.getLogger(GmailSmtpService.class);

    private final MailConfig config;
    private final JsonMapper objectMapper;
    private final AuditLogService auditLogService;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();
    private final ExecutorService executor = Executors.newFixedThreadPool(3, r -> {
        Thread t = new Thread(r, "velox-email-sender");
        t.setDaemon(true);
        return t;
    });

    public GmailSmtpService(MailConfig config, JsonMapper objectMapper, AuditLogService auditLogService) {
        this.config = config;
        this.objectMapper = objectMapper;
        this.auditLogService = auditLogService;
    }

    private record OrderItemInfo(Long productId, String productName, int quantity, String unitPrice, String size) {}
    private record InlineImage(String cid, String mimeType, String base64Data) {}
    private record EmailPayload(String htmlBody, List<InlineImage> inlineImages) {}

    /**
     * Gửi email xác nhận đơn hàng bất đồng bộ khi Consumer nhận message từ RabbitMQ.
     */
    public void sendOrderConfirmationAsync(OrderNotificationEvent event) {
        if (!config.isEnabled()) {
            log.info("Bỏ qua gửi email (mail.enabled=false) cho orderId={}", event.orderId());
            return;
        }
        executor.submit(() -> {
            try {
                String recipientEmail = fetchUserEmail(event.customerId());
                if (recipientEmail == null || recipientEmail.isBlank()) {
                    recipientEmail = config.getUsername();
                    log.warn("Không tìm thấy email cho customerId={}, tạm gửi về email hệ thống {}", event.customerId(), recipientEmail);
                }

                String orderJson = fetchOrderJson(event.orderId());
                String subject = "[VELOX STUDIO] " + (event.title() != null ? event.title() : "Xác nhận đơn hàng #" + event.orderId());
                EmailPayload payload = buildOrderEmail(event, orderJson);

                sendHtmlEmail(recipientEmail, subject, payload.htmlBody(), payload.inlineImages());
                log.info("Đã gửi email đơn hàng #{} tới {} thành công.", event.orderId(), recipientEmail);
                auditLogService.record(
                        "notification-service",
                        "ORDER_EMAIL_SENT",
                        recipientEmail,
                        "SYSTEM",
                        "ORDER",
                        String.valueOf(event.orderId()),
                        "Đã gửi email đơn hàng #" + event.orderId() + " tới " + recipientEmail,
                        null,
                        "Gmail SMTP",
                        "SUCCESS"
                );
            } catch (Throwable ex) {
                log.error("Lỗi gửi email cho đơn hàng #{}: {}", event.orderId(), ex.getMessage());
                auditLogService.record(
                        "notification-service",
                        "ORDER_EMAIL_FAILED",
                        "SYSTEM",
                        "SYSTEM",
                        "ORDER",
                        String.valueOf(event.orderId()),
                        "Lỗi gửi email đơn hàng #" + event.orderId() + ": " + ex.getMessage(),
                        null,
                        "Gmail SMTP",
                        "FAILED"
                );
            }
        });
    }

    /**
     * Gửi email xác nhận cho 1 đơn hàng cụ thể tới địa chỉ email chỉ định (phục vụ test/gửi lại).
     */
    public void sendOrderEmailNow(String toEmail, Long orderId) throws IOException {
        OrderNotificationEvent event = new OrderNotificationEvent(
                null,
                orderId,
                "ORDER_CREATED",
                "EMAIL",
                "Xác nhận đơn hàng #" + orderId,
                "Cảm ơn bạn đã đặt hàng tại VÉLOX STUDIO. Dưới đây là chi tiết sản phẩm trong đơn hàng của bạn.",
                "manual-" + orderId
        );
        String orderJson = fetchOrderJson(orderId);
        EmailPayload payload = buildOrderEmail(event, orderJson);
        sendHtmlEmail(toEmail, "[VELOX STUDIO] " + event.title(), payload.htmlBody(), payload.inlineImages());
    }

    public void sendHtmlEmail(String toEmail, String subject, String htmlBody) throws IOException {
        sendHtmlEmail(toEmail, subject, htmlBody, List.of());
    }

    /**
     * Gửi email phản hồi liên hệ từ Admin tới đúng địa chỉ email của khách hàng.
     */
    public void sendContactReplyEmail(
            String toEmail,
            String fullName,
            String originalSubject,
            String originalMessage,
            String replyMessage
    ) throws IOException {
        String safeName = (fullName == null || fullName.isBlank()) ? "Quý khách" : fullName.trim();
        String safeSubject = (originalSubject == null || originalSubject.isBlank()) ? "Hỗ trợ khách hàng" : originalSubject.trim();
        String emailSubject = "[VELOX STUDIO] Phản hồi: " + safeSubject;
        String formattedReply = escapeHtml(replyMessage).replace("\n", "<br/>");
        String formattedOriginal = escapeHtml(originalMessage == null ? "" : originalMessage).replace("\n", "<br/>");

        String html = """
                <!DOCTYPE html>
                <html lang="vi">
                <head><meta charset="UTF-8" /></head>
                <body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827;">
                  <div style="max-width:600px;margin:28px auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
                    <div style="background:#111111;color:#ffffff;padding:22px 28px;">
                      <div style="font-size:18px;font-weight:700;letter-spacing:0.12em;">VÉLOX STUDIO</div>
                      <div style="font-size:13px;color:#a1a1aa;margin-top:4px;">Phản hồi yêu cầu hỗ trợ khách hàng</div>
                    </div>
                    <div style="padding:28px;">
                      <p style="margin:0 0 14px;font-size:14px;color:#111827;">Xin chào <strong>%s</strong>,</p>
                      <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#1f2937;">%s</p>
                      <div style="margin-top:22px;padding:14px 16px;background:#f9fafb;border-left:3px solid #111111;border-radius:0 8px 8px 0;">
                        <div style="font-size:12px;font-weight:600;color:#6b7280;margin-bottom:6px;">Nội dung bạn đã gửi (%s):</div>
                        <div style="font-size:13px;line-height:1.55;color:#4b5563;">%s</div>
                      </div>
                      <p style="margin:24px 0 0;font-size:12px;color:#9ca3af;text-align:center;">
                        Trân trọng,<br/>Đội ngũ chăm sóc khách hàng VÉLOX STUDIO
                      </p>
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(
                escapeHtml(safeName),
                formattedReply,
                escapeHtml(safeSubject),
                formattedOriginal
        );

        sendHtmlEmail(toEmail, emailSubject, html);
    }

    /**
     * Gửi mã OTP đặt lại mật khẩu qua Gmail SMTP.
     */
    public void sendOtpEmail(String toEmail, String otpCode) throws IOException {
        String html = """
                <!DOCTYPE html>
                <html lang="vi">
                <head><meta charset="UTF-8" /></head>
                <body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827;">
                  <div style="max-width:520px;margin:28px auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
                    <div style="background:#111111;color:#ffffff;padding:22px 28px;">
                      <div style="font-size:18px;font-weight:700;letter-spacing:0.12em;">VÉLOX STUDIO</div>
                      <div style="font-size:13px;color:#a1a1aa;margin-top:4px;">Mã xác thực đặt lại mật khẩu</div>
                    </div>
                    <div style="padding:28px;text-align:center;">
                      <p style="margin:0 0 16px;font-size:14px;color:#374151;line-height:1.6;">
                        Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản VÉLOX STUDIO.<br/>Vui lòng nhập mã OTP bên dưới (có hiệu lực trong <strong>10 phút</strong>):
                      </p>
                      <div style="display:inline-block;padding:14px 28px;border-radius:12px;background:#f4f4f5;border:1.5px dashed #111111;font-size:30px;font-weight:800;letter-spacing:0.28em;font-family:monospace;color:#111111;">
                        %s
                      </div>
                      <p style="margin:20px 0 0;font-size:12px;color:#9ca3af;">
                        Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.
                      </p>
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(escapeHtml(otpCode));

        sendHtmlEmail(toEmail, "[VELOX STUDIO] Mã OTP đặt lại mật khẩu: " + otpCode, html);
    }

    public void sendHtmlEmail(String toEmail, String subject, String htmlBody, List<InlineImage> inlineImages) throws IOException {
        if (config.getUsername() == null || config.getUsername().isBlank()
                || config.getPassword() == null || config.getPassword().isBlank()) {
            throw new IllegalStateException("Chưa cấu hình mail.username hoặc mail.password.");
        }
        String appPassword = config.getPassword().replaceAll("\\s+", "");

        SSLSocketFactory factory = (SSLSocketFactory) SSLSocketFactory.getDefault();
        try (SSLSocket socket = (SSLSocket) factory.createSocket(config.getHost(), config.getPort())) {
            socket.setSoTimeout(10000);
            BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
            BufferedWriter writer = new BufferedWriter(new OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8));

            expectCode(reader, "220");
            sendCommand(writer, reader, "EHLO localhost", "250");
            sendCommand(writer, reader, "AUTH LOGIN", "334");
            sendCommand(writer, reader, Base64.getEncoder().encodeToString(config.getUsername().getBytes(StandardCharsets.UTF_8)), "334");
            sendCommand(writer, reader, Base64.getEncoder().encodeToString(appPassword.getBytes(StandardCharsets.UTF_8)), "235");

            sendCommand(writer, reader, "MAIL FROM:<" + config.getUsername() + ">", "250");
            sendCommand(writer, reader, "RCPT TO:<" + toEmail + ">", "250");
            sendCommand(writer, reader, "DATA", "354");

            String encodedSubject = "=?UTF-8?B?" + Base64.getEncoder().encodeToString(subject.getBytes(StandardCharsets.UTF_8)) + "?=";
            String encodedFromName = "=?UTF-8?B?" + Base64.getEncoder().encodeToString(config.getFromName().getBytes(StandardCharsets.UTF_8)) + "?=";
            String encodedBody = Base64.getMimeEncoder(76, new byte[]{'\r', '\n'})
                    .encodeToString(htmlBody.getBytes(StandardCharsets.UTF_8));

            writer.write("From: " + encodedFromName + " <" + config.getUsername() + ">\r\n");
            writer.write("To: <" + toEmail + ">\r\n");
            writer.write("Subject: " + encodedSubject + "\r\n");
            writer.write("MIME-Version: 1.0\r\n");

            if (inlineImages == null || inlineImages.isEmpty()) {
                writer.write("Content-Type: text/html; charset=UTF-8\r\n");
                writer.write("Content-Transfer-Encoding: base64\r\n");
                writer.write("\r\n");
                writer.write(encodedBody + "\r\n");
            } else {
                String boundary = "velox-rel-" + UUID.randomUUID().toString().replace("-", "");
                writer.write("Content-Type: multipart/related; boundary=\"" + boundary + "\"\r\n");
                writer.write("\r\n");

                // Phần HTML chính
                writer.write("--" + boundary + "\r\n");
                writer.write("Content-Type: text/html; charset=UTF-8\r\n");
                writer.write("Content-Transfer-Encoding: base64\r\n");
                writer.write("\r\n");
                writer.write(encodedBody + "\r\n");

                // Các ảnh inline (từ Base64 data URI) để hiển thị trực tiếp trong Gmail
                for (InlineImage img : inlineImages) {
                    writer.write("--" + boundary + "\r\n");
                    writer.write("Content-Type: " + img.mimeType() + "; name=\"" + img.cid() + "\"\r\n");
                    writer.write("Content-Transfer-Encoding: base64\r\n");
                    writer.write("Content-ID: <" + img.cid() + ">\r\n");
                    writer.write("Content-Disposition: inline; filename=\"" + img.cid() + "\"\r\n");
                    writer.write("\r\n");
                    writer.write(wrapLines(img.base64Data(), 76) + "\r\n");
                }
                writer.write("--" + boundary + "--\r\n");
            }

            writer.write(".\r\n");
            writer.flush();

            expectCode(reader, "250");
            writer.write("QUIT\r\n");
            writer.flush();
        }
    }

    private String wrapLines(String raw, int width) {
        String clean = raw.replaceAll("\\s+", "");
        StringBuilder sb = new StringBuilder(clean.length() + clean.length() / width * 2);
        for (int i = 0; i < clean.length(); i += width) {
            int end = Math.min(i + width, clean.length());
            sb.append(clean, i, end).append("\r\n");
        }
        return sb.toString();
    }

    private void sendCommand(BufferedWriter writer, BufferedReader reader, String cmd, String expectedPrefix) throws IOException {
        writer.write(cmd + "\r\n");
        writer.flush();
        expectCode(reader, expectedPrefix);
    }

    private void expectCode(BufferedReader reader, String expectedPrefix) throws IOException {
        String line;
        String lastLine = "";
        while ((line = reader.readLine()) != null) {
            lastLine = line;
            if (line.length() >= 4 && line.charAt(3) == ' ') {
                break;
            }
        }
        if (!lastLine.startsWith(expectedPrefix)) {
            throw new IOException("SMTP lỗi (kỳ vọng " + expectedPrefix + "): " + lastLine);
        }
    }

    private String fetchUserEmail(Long customerId) {
        if (customerId == null || customerId <= 0) return null;
        try {
            String url = config.getUserServiceUrl().replaceAll("/+$", "") + "/api/users/" + customerId;
            HttpRequest req = HttpRequest.newBuilder().uri(URI.create(url)).timeout(Duration.ofSeconds(5)).GET().build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (res.statusCode() == 200) {
                return extractJsonString(res.body(), "email");
            }
        } catch (Exception ex) {
            log.warn("Không lấy được email khách hàng #{}: {}", customerId, ex.getMessage());
        }
        return null;
    }

    private String fetchOrderJson(Long orderId) {
        if (orderId == null || orderId <= 0) return null;
        try {
            String url = config.getOrderServiceUrl().replaceAll("/+$", "") + "/api/orders/" + orderId;
            HttpRequest req = HttpRequest.newBuilder().uri(URI.create(url)).timeout(Duration.ofSeconds(5)).GET().build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (res.statusCode() == 200) {
                return res.body();
            }
        } catch (Exception ex) {
            log.warn("Không lấy được chi tiết đơn hàng #{}: {}", orderId, ex.getMessage());
        }
        return null;
    }

    private String fetchProductImage(Long productId) {
        if (productId == null || productId <= 0) return null;
        try {
            String url = config.getProductServiceUrl().replaceAll("/+$", "") + "/api/products/" + productId;
            HttpRequest req = HttpRequest.newBuilder().uri(URI.create(url)).timeout(Duration.ofSeconds(5)).GET().build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (res.statusCode() != 200) return null;

            String imageMeta = extractJsonString(res.body(), "imageMetaJson");
            if (imageMeta == null || imageMeta.isBlank()) return null;

            String unescaped = imageMeta
                    .replace("\\\"", "\"")
                    .replace("\\/", "/")
                    .replace("\\\\", "\\")
                    .trim();

            if (unescaped.startsWith("http://") || unescaped.startsWith("https://") || unescaped.startsWith("data:image/")) {
                return unescaped;
            }
            String nestedUrl = extractJsonString(unescaped, "url");
            String imageType = extractJsonString(unescaped, "type");
            if ("direct".equalsIgnoreCase(imageType) && nestedUrl != null && !nestedUrl.isBlank()) {
                return normalizeProductImageUrl(nestedUrl.replace("\\/", "/").trim());
            }
        } catch (Exception ex) {
            log.warn("Không lấy được ảnh sản phẩm #{}: {}", productId, ex.getMessage());
        }
        return null;
    }

    private String fetchProductGalleryImage(Long productId) {
        if (productId == null || productId <= 0) return null;
        try {
            String url = config.getProductServiceUrl().replaceAll("/+$", "") + "/api/product-images";
            HttpRequest req = HttpRequest.newBuilder().uri(URI.create(url)).timeout(Duration.ofSeconds(5)).GET().build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (res.statusCode() != 200) return null;

            JsonNode images = objectMapper.readTree(res.body());
            if (!images.isArray()) return null;
            for (JsonNode image : images) {
                if (image.path("productId").asLong(-1) == productId) {
                    String imageUrl = image.path("imageUrl").asText("").trim();
                    if (!imageUrl.isBlank()) return normalizeProductImageUrl(imageUrl);
                }
            }
        } catch (Exception ex) {
            log.warn("Không lấy được ảnh gallery sản phẩm #{}: {}", productId, ex.getMessage());
        }
        return null;
    }

    private String normalizeProductImageUrl(String imageUrl) {
        if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://") || imageUrl.startsWith("data:image/")) {
            return imageUrl;
        }
        String baseUrl = config.getProductServiceUrl().replaceAll("/+$", "");
        return imageUrl.startsWith("/") ? baseUrl + imageUrl : baseUrl + "/" + imageUrl;
    }

    private InlineImage loadInlineImage(String imageUrl, String cid) {
        if (imageUrl == null || imageUrl.isBlank()) return null;
        try {
            if (imageUrl.startsWith("data:image/")) {
                int comma = imageUrl.indexOf(',');
                int semicolon = imageUrl.indexOf(';');
                if (comma < 0 || semicolon < 0) return null;
                String mimeType = imageUrl.substring(5, semicolon);
                String payload = imageUrl.substring(comma + 1);
                byte[] bytes = imageUrl.substring(0, comma).contains(";base64")
                        ? Base64.getDecoder().decode(payload)
                        : java.net.URLDecoder.decode(payload, StandardCharsets.UTF_8).getBytes(StandardCharsets.UTF_8);
                return new InlineImage(cid, mimeType, Base64.getEncoder().encodeToString(bytes));
            }

            if (!imageUrl.startsWith("http://") && !imageUrl.startsWith("https://")) return null;
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(imageUrl))
                    .timeout(Duration.ofSeconds(3))
                    .GET()
                    .build();
            HttpResponse<byte[]> res = httpClient.send(req, HttpResponse.BodyHandlers.ofByteArray());
            if (res.statusCode() != 200 || res.body().length == 0) return null;
            String mimeType = res.headers().firstValue("Content-Type").orElse("image/jpeg").split(";")[0].trim();
            if (!mimeType.startsWith("image/")) return null;
            return new InlineImage(cid, mimeType, Base64.getEncoder().encodeToString(res.body()));
        } catch (Exception ex) {
            log.warn("Không nhúng được ảnh email {}: {}", cid, ex.getMessage());
            return null;
        }
    }

    private EmailPayload buildOrderEmail(OrderNotificationEvent event, String orderJson) {
        String customerName = orderJson != null ? extractJsonString(orderJson, "customerName") : "Quý khách";
        String phone = orderJson != null ? extractJsonString(orderJson, "phone") : "";
        String address = orderJson != null ? extractJsonString(orderJson, "shippingAddress") : "";
        String status = orderJson != null ? extractJsonString(orderJson, "status") : "PENDING";
        String totalRaw = orderJson != null ? extractJsonNumber(orderJson, "totalAmount") : "";
        String totalFormatted = formatCurrency(totalRaw);

        List<OrderItemInfo> items = orderJson != null ? parseOrderItems(orderJson) : List.of();
        List<InlineImage> inlineImages = new ArrayList<>();
        String itemsHtml = buildItemsSectionHtml(items, inlineImages);

        String title = escapeHtml(event.title() != null ? event.title() : "Xác nhận đơn hàng #" + event.orderId());
        String msg = escapeHtml(event.message() != null ? event.message() : "Đơn hàng của bạn đã được tiếp nhận.");

        String html = """
                <!DOCTYPE html>
                <html lang="vi">
                <head><meta charset="UTF-8" /></head>
                <body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827;">
                  <div style="max-width:620px;margin:28px auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
                    <div style="background:#111111;color:#ffffff;padding:24px 28px;">
                      <div style="font-size:18px;font-weight:700;letter-spacing:0.12em;">VÉLOX STUDIO</div>
                      <div style="font-size:13px;color:#a1a1aa;margin-top:4px;">Thông báo đơn hàng tự động qua RabbitMQ</div>
                    </div>
                    <div style="padding:28px;">
                      <h2 style="margin:0 0 10px;font-size:20px;color:#111827;">%s</h2>
                      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#4b5563;">%s</p>

                      %s

                      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:16px 20px;font-size:14px;margin-top:18px;">
                        <table style="width:100%%;border-collapse:collapse;">
                          <tr><td style="padding:6px 0;color:#6b7280;">Mã đơn hàng</td><td style="padding:6px 0;text-align:right;font-weight:700;">#%d</td></tr>
                          <tr><td style="padding:6px 0;color:#6b7280;">Khách hàng</td><td style="padding:6px 0;text-align:right;font-weight:600;">%s</td></tr>
                          %s
                          %s
                          <tr><td style="padding:6px 0;color:#6b7280;">Trạng thái</td><td style="padding:6px 0;text-align:right;font-weight:600;">%s</td></tr>
                          %s
                        </table>
                      </div>
                      <div style="margin-top:24px;text-align:center;">
                        <a href="http://localhost:5173/orders/%d" style="display:inline-block;background:#111111;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;">
                          Xem chi tiết đơn hàng
                        </a>
                      </div>
                      <p style="margin:24px 0 0;font-size:12px;color:#9ca3af;text-align:center;">
                        Email này được gửi tự động từ hệ thống VÉLOX STUDIO Microservices (Notification Service :8089).
                      </p>
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(
                title,
                msg,
                itemsHtml,
                event.orderId(),
                escapeHtml(customerName.isBlank() ? "Quý khách" : customerName),
                phone.isBlank() ? "" : "<tr><td style=\"padding:6px 0;color:#6b7280;\">Số điện thoại</td><td style=\"padding:6px 0;text-align:right;\">" + escapeHtml(phone) + "</td></tr>",
                address.isBlank() ? "" : "<tr><td style=\"padding:6px 0;color:#6b7280;\">Địa chỉ giao hàng</td><td style=\"padding:6px 0;text-align:right;\">" + escapeHtml(address) + "</td></tr>",
                escapeHtml(status.isBlank() ? "PENDING" : status),
                totalFormatted.isBlank() ? "" : "<tr><td style=\"padding:10px 0 4px;border-top:1px solid #e5e7eb;font-weight:700;\">Tổng thanh toán</td><td style=\"padding:10px 0 4px;border-top:1px solid #e5e7eb;text-align:right;font-weight:700;font-size:16px;\">" + totalFormatted + "</td></tr>",
                event.orderId()
        );
        return new EmailPayload(html, inlineImages);
    }

    private String buildItemsSectionHtml(List<OrderItemInfo> items, List<InlineImage> inlineImages) {
        if (items == null || items.isEmpty()) {
            return "";
        }
        StringBuilder rows = new StringBuilder();
        for (int i = 0; i < items.size(); i++) {
            OrderItemInfo item = items.get(i);
            String imgSrc = fetchProductImage(item.productId());
            if (imgSrc == null) imgSrc = fetchProductGalleryImage(item.productId());
            String imgHtml;
            if (imgSrc != null && (imgSrc.startsWith("http://") || imgSrc.startsWith("https://"))) {
                // Dùng URL công khai trực tiếp để email gửi nhanh, không tải ảnh đồng bộ làm chậm/timeout SMTP
                imgHtml = "<img src=\"" + escapeHtml(imgSrc) + "\" alt=\"" + escapeHtml(item.productName())
                        + "\" width=\"60\" height=\"60\" style=\"display:block;width:60px;height:60px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb;background:#f9fafb;\" />";
            } else {
                String cid = "prod-" + item.productId() + "-" + i;
                InlineImage inlineImage = loadInlineImage(imgSrc, cid);
                if (inlineImage != null) {
                    inlineImages.add(inlineImage);
                    imgHtml = "<img src=\"cid:" + cid + "\" alt=\"" + escapeHtml(item.productName())
                            + "\" width=\"60\" height=\"60\" style=\"display:block;width:60px;height:60px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb;background:#f9fafb;\" />";
                } else {
                    imgHtml = placeholderImgHtml(item.productName());
                }
            }

            double unit = parseDoubleSafe(item.unitPrice());
            double lineTotal = unit * Math.max(1, item.quantity());
            String borderBottom = (i < items.size() - 1) ? "border-bottom:1px solid #e5e7eb;" : "";

            rows.append("<tr>")
                .append("<td style=\"padding:12px 0;width:68px;vertical-align:middle;").append(borderBottom).append("\">")
                .append(imgHtml)
                .append("</td>")
                .append("<td style=\"padding:12px 10px;vertical-align:middle;").append(borderBottom).append("\">")
                .append("<div style=\"font-weight:600;font-size:14px;color:#111827;\">").append(escapeHtml(item.productName())).append("</div>")
                .append(item.size() == null || item.size().isBlank() ? "" : "<div style=\"font-size:12px;color:#374151;margin-top:3px;\">Size: EU " + escapeHtml(item.size()) + "</div>")
                .append("<div style=\"font-size:12px;color:#6b7280;margin-top:3px;\">SL: ").append(item.quantity())
                .append(" &times; ").append(formatCurrency(item.unitPrice())).append("</div>")
                .append("</td>")
                .append("<td style=\"padding:12px 0;text-align:right;vertical-align:middle;font-weight:600;font-size:14px;white-space:nowrap;").append(borderBottom).append("\">")
                .append(formatCurrency(String.valueOf(lineTotal)))
                .append("</td>")
                .append("</tr>");
        }

        return "<div style=\"border:1px solid #e5e7eb;border-radius:10px;padding:12px 18px;\">"
                + "<div style=\"font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#6b7280;margin-bottom:4px;\">Sản phẩm đã đặt (" + items.size() + ")</div>"
                + "<table style=\"width:100%;border-collapse:collapse;\">"
                + rows
                + "</table></div>";
    }

    private String placeholderImgHtml(String name) {
        String initial = (name != null && !name.isBlank()) ? name.trim().substring(0, 1).toUpperCase(Locale.ROOT) : "V";
        return "<div style=\"width:60px;height:60px;border-radius:8px;background:#111111;color:#ffffff;font-weight:700;font-size:20px;line-height:60px;text-align:center;\">"
                + escapeHtml(initial) + "</div>";
    }

    private List<OrderItemInfo> parseOrderItems(String orderJson) {
        List<OrderItemInfo> list = new ArrayList<>();
        try {
            JsonNode items = objectMapper.readTree(orderJson).path("items");
            if (!items.isArray()) return list;
            for (JsonNode item : items) {
                long productIdValue = item.path("productId").asLong(-1);
                Long productId = productIdValue > 0 ? productIdValue : null;
                String productName = item.path("productName").asText("");
                int quantity = item.path("quantity").asInt(1);
                String unitPrice = item.path("unitPrice").asText("");
                String size = item.path("size").asText("").trim();
                list.add(new OrderItemInfo(
                        productId,
                        productName.isBlank() ? "Sản phẩm #" + productId : productName,
                        quantity,
                        unitPrice,
                        size
                ));
            }
        } catch (Exception ex) {
            log.warn("KhÃ´ng Ä‘á»c Ä‘Æ°á»£c danh sÃ¡ch sáº£n pháº©m trong Ä‘Æ¡n hÃ ng: {}", ex.getMessage());
        }
        return list;
    }

    private double parseDoubleSafe(String raw) {
        if (raw == null || raw.isBlank()) return 0;
        try { return Double.parseDouble(raw); } catch (NumberFormatException ignored) { return 0; }
    }

    private String formatCurrency(String raw) {
        if (raw == null || raw.isBlank()) return "";
        try {
            double v = Double.parseDouble(raw);
            NumberFormat nf = NumberFormat.getInstance(Locale.forLanguageTag("vi-VN"));
            nf.setMaximumFractionDigits(0);
            return nf.format(v) + "₫";
        } catch (NumberFormatException ignored) {
            return raw;
        }
    }

    private String extractJsonString(String json, String field) {
        String key = "\"" + field + "\"";
        int idx = json.indexOf(key);
        if (idx < 0) return "";
        int colon = json.indexOf(':', idx + key.length());
        if (colon < 0) return "";
        int firstQuote = json.indexOf('"', colon + 1);
        if (firstQuote < 0) return "";
        int endQuote = firstQuote + 1;
        while (endQuote < json.length()) {
            char c = json.charAt(endQuote);
            if (c == '"' && json.charAt(endQuote - 1) != '\\') break;
            endQuote++;
        }
        return json.substring(firstQuote + 1, endQuote);
    }

    private String extractJsonNumber(String json, String field) {
        String key = "\"" + field + "\"";
        int idx = json.indexOf(key);
        if (idx < 0) return "";
        int colon = json.indexOf(':', idx + key.length());
        if (colon < 0) return "";
        int start = colon + 1;
        while (start < json.length() && Character.isWhitespace(json.charAt(start))) start++;
        int end = start;
        while (end < json.length() && (Character.isDigit(json.charAt(end)) || json.charAt(end) == '.')) end++;
        return json.substring(start, end);
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
