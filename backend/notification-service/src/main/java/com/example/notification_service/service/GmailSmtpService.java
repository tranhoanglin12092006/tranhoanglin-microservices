package com.example.notification_service.service;

import com.example.notification_service.config.MailConfig;
import com.example.notification_service.dto.OrderNotificationEvent;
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
import java.util.Base64;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
public class GmailSmtpService {

    private static final Logger log = LoggerFactory.getLogger(GmailSmtpService.class);

    private final MailConfig config;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    private final ExecutorService executor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "velox-email-sender");
        t.setDaemon(true);
        return t;
    });

    public GmailSmtpService(MailConfig config) {
        this.config = config;
    }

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
                    // Fallback về email cấu hình nếu không có customerId hoặc user không có email
                    recipientEmail = config.getUsername();
                }

                String orderJson = fetchOrderJson(event.orderId());
                String subject = "[VELOX STUDIO] " + (event.title() != null ? event.title() : "Xác nhận đơn hàng #" + event.orderId());
                String htmlBody = buildOrderEmailHtml(event, orderJson);

                sendHtmlEmail(recipientEmail, subject, htmlBody);
                log.info("Đã gửi email đơn hàng #{} tới {} thành công.", event.orderId(), recipientEmail);
            } catch (Exception ex) {
                log.error("Lỗi gửi email cho đơn hàng #{}: {}", event.orderId(), ex.getMessage());
            }
        });
    }

    public void sendHtmlEmail(String toEmail, String subject, String htmlBody) throws IOException {
        if (config.getUsername() == null || config.getUsername().isBlank()
                || config.getPassword() == null || config.getPassword().isBlank()) {
            throw new IllegalStateException("Chưa cấu hình mail.username hoặc mail.password.");
        }
        String appPassword = config.getPassword().replaceAll("\\s+", "");

        SSLSocketFactory factory = (SSLSocketFactory) SSLSocketFactory.getDefault();
        try (SSLSocket socket = (SSLSocket) factory.createSocket(config.getHost(), config.getPort())) {
            socket.setSoTimeout(15000);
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
            writer.write("Content-Type: text/html; charset=UTF-8\r\n");
            writer.write("Content-Transfer-Encoding: base64\r\n");
            writer.write("\r\n");
            writer.write(encodedBody + "\r\n");
            writer.write(".\r\n");
            writer.flush();

            expectCode(reader, "250");
            writer.write("QUIT\r\n");
            writer.flush();
        }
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

    private String buildOrderEmailHtml(OrderNotificationEvent event, String orderJson) {
        String customerName = orderJson != null ? extractJsonString(orderJson, "customerName") : "Quý khách";
        String phone = orderJson != null ? extractJsonString(orderJson, "phone") : "";
        String address = orderJson != null ? extractJsonString(orderJson, "shippingAddress") : "";
        String status = orderJson != null ? extractJsonString(orderJson, "status") : "PENDING";
        String totalRaw = orderJson != null ? extractJsonNumber(orderJson, "totalAmount") : "";
        String totalFormatted = formatCurrency(totalRaw);

        String title = escapeHtml(event.title() != null ? event.title() : "Xác nhận đơn hàng #" + event.orderId());
        String msg = escapeHtml(event.message() != null ? event.message() : "Đơn hàng của bạn đã được tiếp nhận.");

        return """
                <!DOCTYPE html>
                <html lang="vi">
                <head><meta charset="UTF-8" /></head>
                <body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827;">
                  <div style="max-width:600px;margin:28px auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
                    <div style="background:#111111;color:#ffffff;padding:24px 28px;">
                      <div style="font-size:18px;font-weight:700;letter-spacing:0.12em;">VÉLOX STUDIO</div>
                      <div style="font-size:13px;color:#a1a1aa;margin-top:4px;">Thông báo đơn hàng tự động qua RabbitMQ</div>
                    </div>
                    <div style="padding:28px;">
                      <h2 style="margin:0 0 10px;font-size:20px;color:#111827;">%s</h2>
                      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#4b5563;">%s</p>
                      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:16px 20px;font-size:14px;">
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
                        Email này được gửi tự động từ hệ thống VÉLOX STUDIO Microservices (Notification Service :8088).
                      </p>
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(
                title,
                msg,
                event.orderId(),
                escapeHtml(customerName.isBlank() ? "Quý khách" : customerName),
                phone.isBlank() ? "" : "<tr><td style=\"padding:6px 0;color:#6b7280;\">Số điện thoại</td><td style=\"padding:6px 0;text-align:right;\">" + escapeHtml(phone) + "</td></tr>",
                address.isBlank() ? "" : "<tr><td style=\"padding:6px 0;color:#6b7280;\">Địa chỉ giao hàng</td><td style=\"padding:6px 0;text-align:right;\">" + escapeHtml(address) + "</td></tr>",
                escapeHtml(status.isBlank() ? "PENDING" : status),
                totalFormatted.isBlank() ? "" : "<tr><td style=\"padding:10px 0 4px;border-top:1px solid #e5e7eb;font-weight:700;\">Tổng thanh toán</td><td style=\"padding:10px 0 4px;border-top:1px solid #e5e7eb;text-align:right;font-weight:700;font-size:16px;\">" + totalFormatted + "</td></tr>",
                event.orderId()
        );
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
