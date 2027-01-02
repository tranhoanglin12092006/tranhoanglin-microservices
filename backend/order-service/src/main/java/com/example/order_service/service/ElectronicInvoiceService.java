package com.example.order_service.service;

import com.example.order_service.client.MeInvoiceClient;
import com.example.order_service.config.OrderConstants;
import com.example.order_service.dto.OrderNotificationEvent;
import com.example.order_service.entity.ElectronicInvoice;
import com.example.order_service.entity.Order;
import com.example.order_service.entity.OrderItem;
import com.example.order_service.exception.ResourceNotFoundException;
import com.example.order_service.messaging.OrderNotificationProducer;
import com.example.order_service.repository.ElectronicInvoiceRepository;
import com.example.order_service.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Service
public class ElectronicInvoiceService {

    private static final Logger log = LoggerFactory.getLogger(ElectronicInvoiceService.class);

    private static final String[] DIGITS = {"không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"};
    private static final String[] SCALES = {"", "nghìn", "triệu", "tỷ", "nghìn tỷ", "triệu tỷ"};

    private final ElectronicInvoiceRepository invoiceRepository;
    private final OrderRepository orderRepository;
    private final MeInvoiceClient meInvoiceClient;
    private final OrderNotificationProducer orderNotificationProducer;

    public ElectronicInvoiceService(
            ElectronicInvoiceRepository invoiceRepository,
            OrderRepository orderRepository,
            MeInvoiceClient meInvoiceClient,
            OrderNotificationProducer orderNotificationProducer) {
        this.invoiceRepository = invoiceRepository;
        this.orderRepository = orderRepository;
        this.meInvoiceClient = meInvoiceClient;
        this.orderNotificationProducer = orderNotificationProducer;
    }

    public Map<String, Object> getConfigStatus() {
        return meInvoiceClient.getConfigStatus();
    }

    public List<ElectronicInvoice> getAll() {
        return invoiceRepository.findAllByOrderByIdDesc();
    }

    public Optional<ElectronicInvoice> getByOrderId(Long orderId) {
        return invoiceRepository.findByOrderId(orderId);
    }

    @Transactional
    public ElectronicInvoice issueForOrder(
            Long orderId,
            String buyerCompanyName,
            String buyerTaxCode,
            String buyerAddress,
            String buyerEmail,
            Integer vatRateInput) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng #" + orderId));

        Optional<ElectronicInvoice> existingOpt = invoiceRepository.findByOrderId(orderId);
        if (existingOpt.isPresent() && "ISSUED".equalsIgnoreCase(existingOpt.get().getStatus())) {
            return existingOpt.get();
        }

        int vatRate = (vatRateInput != null && (vatRateInput == 0 || vatRateInput == 5 || vatRateInput == 8 || vatRateInput == 10))
                ? vatRateInput
                : 8;
        BigDecimal total = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal divisor = BigDecimal.ONE.add(BigDecimal.valueOf(vatRate).divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
        BigDecimal net = total.divide(divisor, 0, RoundingMode.HALF_UP);
        BigDecimal vat = total.subtract(net);

        long seq = invoiceRepository.count() + 1;
        MeInvoiceClient.IssueResult res = meInvoiceClient.issueInvoice(
                order, buyerCompanyName, buyerTaxCode, buyerAddress, buyerEmail, vatRate, seq
        );

        ElectronicInvoice invoice = existingOpt.orElseGet(ElectronicInvoice::new);
        invoice.setOrderId(orderId);
        invoice.setProvider("MISA_MEINVOICE");
        invoice.setMode(res.mode());
        invoice.setRefId(res.refId());
        invoice.setTransactionId(res.transactionId());
        invoice.setInvSeries(res.invSeries());
        invoice.setInvNo(res.invNo());
        invoice.setBuyerName(order.getCustomerName());
        invoice.setBuyerCompanyName(buyerCompanyName != null && !buyerCompanyName.isBlank() ? buyerCompanyName.trim() : null);
        invoice.setBuyerTaxCode(buyerTaxCode != null && !buyerTaxCode.isBlank() ? buyerTaxCode.trim() : null);
        invoice.setBuyerAddress(buyerAddress != null && !buyerAddress.isBlank() ? buyerAddress.trim() : order.getShippingAddress());
        invoice.setBuyerEmail(buyerEmail != null && !buyerEmail.isBlank() ? buyerEmail.trim() : null);
        invoice.setBuyerPhone(order.getPhone());
        invoice.setVatRate(vatRate);
        invoice.setNetAmount(net);
        invoice.setVatAmount(vat);
        invoice.setTotalAmount(total);
        invoice.setLookupUrl(res.lookupUrl());

        if (res.success()) {
            invoice.setStatus("ISSUED");
            invoice.setErrorMessage(null);
            invoice.setIssuedAt(LocalDateTime.now());
        } else {
            invoice.setStatus("FAILED");
            invoice.setErrorMessage(res.errorMessage());
        }
        ElectronicInvoice saved = invoiceRepository.save(invoice);

        // Bắn sự kiện thông báo / gửi email hóa đơn điện tử qua RabbitMQ nếu phát hành thành công
        if (res.success()) {
            try {
                String channel = (saved.getBuyerEmail() != null && !saved.getBuyerEmail().isBlank())
                        ? OrderConstants.NOTIF_CHANNEL_EMAIL
                        : "IN_APP";
                String linkHint = "http://localhost:8080/api/orders/" + order.getId() + "/invoice/html";
                String body = "Hóa đơn điện tử ký hiệu " + saved.getInvSeries()
                        + " số " + saved.getInvNo()
                        + " (mã tra cứu: " + saved.getTransactionId() + ")"
                        + " đã được phát hành cho đơn hàng #" + order.getId()
                        + " với tổng tiền " + NumberFormat.getInstance(Locale.forLanguageTag("vi-VN")).format(saved.getTotalAmount()) + " đ."
                        + " Xem/in hóa đơn tại: " + linkHint;
                orderNotificationProducer.sendOrderNotification(new OrderNotificationEvent(
                        order.getCustomerId(),
                        order.getId(),
                        OrderConstants.NOTIF_TYPE_ORDER_STATUS,
                        channel,
                        "Hóa đơn điện tử " + saved.getInvSeries() + "-" + saved.getInvNo() + " (Đơn #" + order.getId() + ")",
                        body
                ));
            } catch (Exception ex) {
                log.warn("Không thể gửi thông báo RabbitMQ cho hóa đơn đơn #{}: {}", order.getId(), ex.getMessage());
            }
        }
        return saved;
    }

    @Transactional
    public ElectronicInvoice cancelForOrder(Long orderId) {
        ElectronicInvoice invoice = invoiceRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng #" + orderId + " chưa có hóa đơn điện tử."));
        invoice.setStatus("CANCELLED");
        return invoiceRepository.save(invoice);
    }

    @Transactional(readOnly = true)
    public String renderPrintableHtml(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng #" + orderId));
        ElectronicInvoice inv = invoiceRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng #" + orderId + " chưa xuất hóa đơn điện tử."));

        NumberFormat nf = NumberFormat.getInstance(Locale.forLanguageTag("vi-VN"));
        DateTimeFormatter df = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
        DateTimeFormatter dateOnly = DateTimeFormatter.ofPattern("dd 'tháng' MM 'năm' yyyy");
        LocalDateTime issuedAt = inv.getIssuedAt() != null ? inv.getIssuedAt() : LocalDateTime.now();
        String dateStr = issuedAt.format(df);
        String signDateStr = "Ngày " + issuedAt.format(dateOnly);

        int vatRate = inv.getVatRate() != null ? inv.getVatRate() : 8;
        BigDecimal divisor = BigDecimal.ONE.add(BigDecimal.valueOf(vatRate).divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
        BigDecimal totalGross = inv.getTotalAmount() != null ? inv.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal totalNetTarget = inv.getNetAmount() != null ? inv.getNetAmount() : BigDecimal.ZERO;
        BigDecimal totalVatTarget = inv.getVatAmount() != null ? inv.getVatAmount() : BigDecimal.ZERO;

        // Tính tách đơn giá chưa VAT / thành tiền chưa VAT / thuế VAT cho từng dòng sản phẩm (cân đối dòng cuối để khớp 100% tổng hóa đơn)
        List<OrderItem> items = order.getOrderItems();
        BigDecimal runningNet = BigDecimal.ZERO;
        BigDecimal runningVat = BigDecimal.ZERO;
        BigDecimal itemsGrossSum = BigDecimal.ZERO;
        for (OrderItem it : items) {
            BigDecimal u = it.getUnitPrice() != null ? it.getUnitPrice() : BigDecimal.ZERO;
            itemsGrossSum = itemsGrossSum.add(u.multiply(BigDecimal.valueOf(it.getQuantity())));
        }

        StringBuilder rows = new StringBuilder();
        for (int i = 0; i < items.size(); i++) {
            OrderItem item = items.get(i);
            int qty = Math.max(1, item.getQuantity());
            BigDecimal grossUnit = item.getUnitPrice() != null ? item.getUnitPrice() : BigDecimal.ZERO;
            BigDecimal grossLine = grossUnit.multiply(BigDecimal.valueOf(qty));

            BigDecimal lineNet;
            BigDecimal lineVat;
            if (i == items.size() - 1 && itemsGrossSum.compareTo(totalGross) == 0) {
                lineNet = totalNetTarget.subtract(runningNet);
                lineVat = totalVatTarget.subtract(runningVat);
            } else {
                lineNet = grossLine.divide(divisor, 0, RoundingMode.HALF_UP);
                lineVat = grossLine.subtract(lineNet);
            }
            runningNet = runningNet.add(lineNet);
            runningVat = runningVat.add(lineVat);

            BigDecimal netUnit = lineNet.divide(BigDecimal.valueOf(qty), 0, RoundingMode.HALF_UP);
            String variant = "";
            if (item.getColor() != null && !item.getColor().isBlank()) variant += " · " + item.getColor();
            if (item.getSize() != null && !item.getSize().isBlank()) variant += " · Size " + item.getSize();

            rows.append("<tr>")
                    .append("<td style='text-align:center'>").append(i + 1).append("</td>")
                    .append("<td>").append(esc(item.getProductName() + variant)).append("</td>")
                    .append("<td style='text-align:center'>Đôi</td>")
                    .append("<td style='text-align:right'>").append(qty).append("</td>")
                    .append("<td style='text-align:right'>").append(nf.format(netUnit)).append("</td>")
                    .append("<td style='text-align:right'>").append(nf.format(lineNet)).append("</td>")
                    .append("<td style='text-align:center'>").append(vatRate).append("%</td>")
                    .append("<td style='text-align:right'>").append(nf.format(lineVat)).append("</td>")
                    .append("<td style='text-align:right;font-weight:600'>").append(nf.format(lineNet.add(lineVat))).append("</td>")
                    .append("</tr>");
        }

        // Nếu đơn có chênh lệch phí ship hoặc voucher giảm giá so với tổng tiền hàng
        BigDecimal diff = totalGross.subtract(itemsGrossSum);
        if (diff.compareTo(BigDecimal.ZERO) != 0) {
            String diffLabel = diff.compareTo(BigDecimal.ZERO) > 0
                    ? "Phí vận chuyển / phụ phí"
                    : "Chiết khấu / Mã giảm giá";
            BigDecimal diffNet = totalNetTarget.subtract(runningNet);
            BigDecimal diffVat = totalVatTarget.subtract(runningVat);
            rows.append("<tr style='background:#f8fafc'>")
                    .append("<td style='text-align:center'>").append(items.size() + 1).append("</td>")
                    .append("<td>").append(diffLabel).append("</td>")
                    .append("<td style='text-align:center'>—</td>")
                    .append("<td style='text-align:right'>1</td>")
                    .append("<td style='text-align:right'>").append(nf.format(diffNet)).append("</td>")
                    .append("<td style='text-align:right'>").append(nf.format(diffNet)).append("</td>")
                    .append("<td style='text-align:center'>").append(vatRate).append("%</td>")
                    .append("<td style='text-align:right'>").append(nf.format(diffVat)).append("</td>")
                    .append("<td style='text-align:right;font-weight:600'>").append(nf.format(diffNet.add(diffVat))).append("</td>")
                    .append("</tr>");
        }

        String amountWords = numberToVietnameseWords(totalGross.setScale(0, RoundingMode.HALF_UP).longValue());
        String badge = "CANCELLED".equalsIgnoreCase(inv.getStatus())
                ? "<span style='color:#b91c1c;border:1px solid #ef4444;background:#fef2f2;padding:3px 10px;border-radius:4px;font-weight:700'>ĐÃ HỦY</span>"
                : "<span style='color:#047857;border:1px solid #10b981;background:#ecfdf5;padding:3px 10px;border-radius:4px;font-weight:700'>ĐÃ PHÁT HÀNH · " + esc(inv.getMode()) + "</span>";

        return """
                <!DOCTYPE html>
                <html lang="vi">
                <head>
                  <meta charset="UTF-8" />
                  <title>Hóa đơn điện tử %s - %s</title>
                  <style>
                    body { font-family: Arial, sans-serif; background:#f1f5f9; margin:0; padding:24px; color:#0f172a; }
                    .sheet { max-width:920px; margin:0 auto; background:#fff; padding:32px 34px; border:1px solid #cbd5e1; border-radius:8px; box-shadow:0 4px 20px rgba(0,0,0,.06); }
                    .head { display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f172a; padding-bottom:14px; margin-bottom:18px; }
                    h1 { margin:0; font-size:21px; color:#0f172a; letter-spacing:.3px; }
                    .sub { font-size:12.5px; color:#475569; margin-top:4px; }
                    .grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:13px; background:#f8fafc; padding:12px 14px; border:1px solid #e2e8f0; border-radius:6px; margin-bottom:18px; line-height:1.55; }
                    table { width:100%%; border-collapse:collapse; font-size:12.5px; }
                    th, td { border:1px solid #cbd5e1; padding:7px 8px; }
                    th { background:#0f172a; color:#fff; font-weight:600; font-size:12px; }
                    .totals-wrap { display:flex; justify-content:space-between; align-items:flex-start; gap:18px; margin-top:16px; }
                    .words { flex:1; font-size:13px; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:6px; padding:10px 12px; line-height:1.5; }
                    .totals { width:340px; font-size:13px; }
                    .totals div { display:flex; justify-content:space-between; padding:5px 0; border-bottom:1px dashed #cbd5e1; }
                    .totals .grand { font-size:15.5px; font-weight:700; color:#0f172a; border-bottom:2px solid #0f172a; padding-top:8px; }
                    .sigs { display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-top:26px; text-align:center; font-size:12.5px; }
                    .sig-box { display:inline-block; margin-top:10px; padding:8px 14px; border:1.5px solid #16a34a; background:#f0fdf4; color:#166534; border-radius:6px; font-size:11.5px; text-align:left; line-height:1.5; }
                    .actions { text-align:right; max-width:920px; margin:0 auto 12px; }
                    button { background:#0f172a; color:#fff; border:none; padding:8px 16px; border-radius:6px; cursor:pointer; font-weight:600; }
                    @media print { body { background:#fff; padding:0; } .sheet { box-shadow:none; border:none; max-width:100%%; } .actions { display:none; } }
                  </style>
                </head>
                <body>
                  <div class="actions"><button onclick="window.print()">In / Lưu PDF</button></div>
                  <div class="sheet">
                    <div class="head">
                      <div>
                        <h1>HÓA ĐƠN GIÁ TRỊ GIA TĂNG</h1>
                        <div class="sub"><em>(Bản thể hiện của hóa đơn điện tử · MISA meInvoice Sandbox)</em></div>
                        <div class="sub">%s · Giờ xuất: %s</div>
                      </div>
                      <div style="text-align:right;font-size:12.5px;line-height:1.6">
                        <div style="margin-bottom:6px">%s</div>
                        <div>Ký hiệu: <strong>%s</strong></div>
                        <div>Số HĐ: <strong>%s</strong></div>
                        <div>Mã tra cứu: <strong>%s</strong></div>
                      </div>
                    </div>
                    <div class="grid">
                      <div>
                        <strong>Đơn vị bán hàng:</strong> %s<br/>
                        <strong>Mã số thuế:</strong> %s<br/>
                        <strong>Địa chỉ:</strong> %s<br/>
                        <strong>Hình thức thanh toán:</strong> TM / Chuyển khoản
                      </div>
                      <div>
                        <strong>Người mua hàng (Đơn #%d):</strong> %s<br/>
                        %s
                        <strong>Địa chỉ:</strong> %s<br/>
                        <strong>SĐT:</strong> %s%s
                      </div>
                    </div>
                    <table>
                      <thead>
                        <tr>
                          <th style="width:38px">STT</th>
                          <th>Tên hàng hóa, dịch vụ</th>
                          <th style="width:48px">ĐVT</th>
                          <th style="width:42px">SL</th>
                          <th style="width:94px">Đơn giá<br/>(chưa VAT)</th>
                          <th style="width:98px">Thành tiền<br/>(chưa VAT)</th>
                          <th style="width:52px">Thuế<br/>suất</th>
                          <th style="width:88px">Tiền thuế<br/>VAT</th>
                          <th style="width:100px">Tổng cộng<br/>(VNĐ)</th>
                        </tr>
                      </thead>
                      <tbody>%s</tbody>
                    </table>
                    <div class="totals-wrap">
                      <div class="words">
                        <strong>Số tiền viết bằng chữ:</strong><br/>
                        <em>%s</em>
                      </div>
                      <div class="totals">
                        <div><span>Cộng tiền hàng (chưa VAT):</span><span>%s đ</span></div>
                        <div><span>Tiền thuế GTGT (%d%%):</span><span>%s đ</span></div>
                        <div class="grand"><span>Tổng cộng thanh toán:</span><span>%s đ</span></div>
                      </div>
                    </div>
                    <div class="sigs">
                      <div>
                        <strong>NGƯỜI MUA HÀNG</strong><br/>
                        <span style="color:#64748b;font-size:11.5px">(Ký, ghi rõ họ tên)</span>
                      </div>
                      <div>
                        <strong>NGƯỜI BÁN HÀNG</strong><br/>
                        <div class="sig-box">
                          <strong>✔ Signature Valid</strong><br/>
                          Ký bởi: %s<br/>
                          Ngày ký: %s
                        </div>
                      </div>
                    </div>
                    <div style="margin-top:22px;font-size:11.5px;color:#64748b;text-align:center;border-top:1px solid #e2e8f0;padding-top:10px">
                      Hóa đơn điện tử thử nghiệm (Sandbox) · RefID: %s · Đơn vị tiền tệ: VND
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(
                esc(inv.getInvSeries()), esc(inv.getInvNo()),
                esc(signDateStr), esc(dateStr),
                badge,
                esc(inv.getInvSeries()),
                esc(inv.getInvNo()),
                esc(inv.getTransactionId()),
                esc(meInvoiceClient.getSellerName()),
                esc(meInvoiceClient.getSellerTaxCode()),
                esc(meInvoiceClient.getSellerAddress()),
                order.getId(),
                esc(inv.getBuyerCompanyName() != null ? inv.getBuyerCompanyName() + " (" + inv.getBuyerName() + ")" : inv.getBuyerName()),
                inv.getBuyerTaxCode() != null && !inv.getBuyerTaxCode().isBlank() ? "<strong>MST:</strong> " + esc(inv.getBuyerTaxCode()) + "<br/>" : "",
                esc(inv.getBuyerAddress()),
                esc(inv.getBuyerPhone()),
                inv.getBuyerEmail() != null && !inv.getBuyerEmail().isBlank() ? " · <strong>Email:</strong> " + esc(inv.getBuyerEmail()) : "",
                rows.toString(),
                esc(amountWords),
                nf.format(inv.getNetAmount()),
                vatRate,
                nf.format(inv.getVatAmount()),
                nf.format(inv.getTotalAmount()),
                esc(meInvoiceClient.getSellerName()),
                esc(dateStr),
                esc(inv.getRefId())
        );
    }

    /**
     * Đọc số tiền VNĐ sang chữ tiếng Việt (chuẩn hóa đơn GTGT).
     */
    private String numberToVietnameseWords(long amount) {
        if (amount == 0) return "Không đồng chẵn.";
        if (amount < 0) return "Âm " + numberToVietnameseWords(-amount).toLowerCase(Locale.forLanguageTag("vi-VN"));

        StringBuilder result = new StringBuilder();
        int scaleIndex = 0;
        long n = amount;
        boolean hasHigherGroup = false;

        while (n > 0) {
            int group = (int) (n % 1000);
            n /= 1000;
            if (group > 0) {
                String groupWords = readThreeDigits(group, n > 0);
                String scale = scaleIndex < SCALES.length ? SCALES[scaleIndex] : "";
                String part = groupWords + (scale.isEmpty() ? "" : " " + scale);
                if (hasHigherGroup) {
                    result.insert(0, part + " ");
                } else {
                    result.insert(0, part);
                }
                hasHigherGroup = true;
            }
            scaleIndex++;
        }

        String text = result.toString().trim().replaceAll("\\s+", " ");
        if (text.isEmpty()) return "Không đồng chẵn.";
        return Character.toUpperCase(text.charAt(0)) + text.substring(1) + " đồng chẵn.";
    }

    private String readThreeDigits(int num, boolean full) {
        int hundred = num / 100;
        int ten = (num % 100) / 10;
        int unit = num % 10;
        StringBuilder sb = new StringBuilder();

        if (hundred > 0 || full) {
            sb.append(DIGITS[hundred]).append(" trăm");
        }
        if (ten > 1) {
            if (!sb.isEmpty()) sb.append(" ");
            sb.append(DIGITS[ten]).append(" mươi");
            if (unit == 1) sb.append(" mốt");
            else if (unit == 5) sb.append(" lăm");
            else if (unit > 0) sb.append(" ").append(DIGITS[unit]);
        } else if (ten == 1) {
            if (!sb.isEmpty()) sb.append(" ");
            sb.append("mười");
            if (unit == 5) sb.append(" lăm");
            else if (unit > 0) sb.append(" ").append(DIGITS[unit]);
        } else if (unit > 0) {
            if (!sb.isEmpty()) sb.append(" lẻ ");
            sb.append(DIGITS[unit]);
        }
        return sb.toString();
    }

    private String esc(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
