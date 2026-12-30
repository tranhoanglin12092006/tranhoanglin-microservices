package com.example.order_service.controller;

import com.example.order_service.client.GhnClient;
import com.example.order_service.client.GoshipClient;
import com.example.order_service.dto.OrderResponse;
import com.example.order_service.service.OrderService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/shipping")
public class ShippingController {

    private final GhnClient ghnClient;
    private final GoshipClient goshipClient;
    private final OrderService orderService;

    public ShippingController(GhnClient ghnClient, GoshipClient goshipClient, OrderService orderService) {
        this.ghnClient = ghnClient;
        this.goshipClient = goshipClient;
        this.orderService = orderService;
    }

    @GetMapping("/carriers")
    public ResponseEntity<List<Map<String, Object>>> getCarriers() {
        boolean ghnReady = ghnClient.isConfigured();
        String ghnStatus = ghnReady ? "CONNECTED" : "NOT_CONFIGURED";
        String ghnNote = ghnReady
                ? "Đã kết nối GHN Sandbox (Shop #" + ghnClient.getShopId() + ")"
                : "Chưa cấu hình GHN_TOKEN";

        List<Map<String, Object>> carriers = List.of(
                carrier("GHN", "Giao Hàng Nhanh (GHN)", "1–2 ngày", 32000, 15, ghnStatus, ghnNote),
                carrier("VNPOST", "Vietnam Post (VNPost)", "3–4 ngày", 25000, 10, "READY_FOR_KEY", "Hỗ trợ cấu hình API đối tác"),
                carrier("EMS", "EMS Bưu điện", "1–2 ngày", 35000, 8, "READY_FOR_KEY", "Hỗ trợ cấu hình API đối tác"),
                carrier("VIETTELPOST", "Viettel Post", "2–3 ngày", 29000, 12, "READY_FOR_KEY", "Hỗ trợ cấu hình API đối tác"),
                carrier("JT", "J&T Express", "2–3 ngày", 27000, 18, "READY_FOR_KEY", "Hỗ trợ cấu hình API đối tác"),
                carrier("BEST", "BEST Express", "2–4 ngày", 26000, 14, "READY_FOR_KEY", "Hỗ trợ cấu hình API đối tác")
        );
        return ResponseEntity.ok(carriers);
    }

    @GetMapping("/ghn/shops")
    public ResponseEntity<Map<String, Object>> getGhnShops() {
        return ResponseEntity.ok(ghnClient.getShops());
    }

    @GetMapping("/ghn/provinces")
    public ResponseEntity<Map<String, Object>> getGhnProvinces() {
        return ResponseEntity.ok(ghnClient.getProvinces());
    }

    @GetMapping("/ghn/districts")
    public ResponseEntity<Map<String, Object>> getGhnDistricts(@RequestParam int provinceId) {
        return ResponseEntity.ok(ghnClient.getDistricts(provinceId));
    }

    @GetMapping("/ghn/wards")
    public ResponseEntity<Map<String, Object>> getGhnWards(@RequestParam int districtId) {
        return ResponseEntity.ok(ghnClient.getWards(districtId));
    }

    @PostMapping("/ghn/fee")
    public ResponseEntity<Map<String, Object>> calculateGhnFee(@RequestBody Map<String, Object> body) {
        int toDistrictId = Integer.parseInt(String.valueOf(body.getOrDefault("toDistrictId", 1442)));
        String toWardCode = String.valueOf(body.getOrDefault("toWardCode", ""));
        int weight = Integer.parseInt(String.valueOf(body.getOrDefault("weight", 800)));
        long insurance = Long.parseLong(String.valueOf(body.getOrDefault("insuranceValue", 0)));
        return ResponseEntity.ok(ghnClient.calculateFee(toDistrictId, toWardCode, weight, insurance));
    }

    @PostMapping("/ghn/create-order")
    public ResponseEntity<Map<String, Object>> createGhnOrder(@RequestBody Map<String, Object> body) {
        Long orderId = body.get("orderId") != null ? Long.parseLong(String.valueOf(body.get("orderId"))) : null;
        if (orderId == null) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "message", "Thiếu orderId."));
        }
        OrderResponse order = orderService.getById(orderId);

        String rawPhone = order.phone() != null ? order.phone().replaceAll("[^0-9]", "") : "";
        if (rawPhone.startsWith("84") && rawPhone.length() >= 11) {
            rawPhone = "0" + rawPhone.substring(2);
        }
        if (rawPhone.length() < 9 || rawPhone.length() > 11) {
            rawPhone = "0909123456";
        }

        String toAddress = (order.shippingAddress() != null && order.shippingAddress().trim().length() >= 10)
                ? order.shippingAddress().trim()
                : "88 Nguyễn Huệ, Phường Tân Định, Quận 1, TP. Hồ Chí Minh";

        String toWardName = body.get("toWardName") != null ? String.valueOf(body.get("toWardName")).trim() : "";
        String toDistrictName = body.get("toDistrictName") != null ? String.valueOf(body.get("toDistrictName")).trim() : "";
        String toProvinceName = body.get("toProvinceName") != null ? String.valueOf(body.get("toProvinceName")).trim() : "";

        // Tự động tách Phường/Xã, Quận/Huyện, Tỉnh/Thành thật từ địa chỉ đơn hàng (dạng "số nhà, phường, quận, tỉnh")
        if (toWardName.isBlank() || toDistrictName.isBlank() || toProvinceName.isBlank()) {
            String[] segs = toAddress.split(",");
            if (segs.length >= 3) {
                if (toProvinceName.isBlank()) toProvinceName = segs[segs.length - 1].trim();
                if (toDistrictName.isBlank()) toDistrictName = segs[segs.length - 2].trim();
                if (toWardName.isBlank()) toWardName = segs[segs.length - 3].trim();
            }
        }
        if (toWardName.isBlank()) toWardName = "Phường Tân Định";
        if (toDistrictName.isBlank()) toDistrictName = "Quận 1";
        if (toProvinceName.isBlank()) toProvinceName = "TP. Hồ Chí Minh";

        Integer toDistrictId = body.get("toDistrictId") != null ? Integer.parseInt(String.valueOf(body.get("toDistrictId"))) : null;
        String toWardCode = body.get("toWardCode") != null && !String.valueOf(body.get("toWardCode")).isBlank()
                ? String.valueOf(body.get("toWardCode")).trim()
                : null;
        if (toDistrictId == null && toWardCode == null && "Phường Tân Định".equals(toWardName) && "Quận 1".equals(toDistrictName)) {
            toDistrictId = 1442;
            toWardCode = "20110";
        }

        int totalQty = order.items().stream().mapToInt(it -> it.quantity() == null ? 1 : it.quantity()).sum();
        int codAmount = Math.min(50000000, order.totalAmount().intValue());

        List<Map<String, Object>> ghnItems = order.items().stream().map(it -> {
            Map<String, Object> gi = new LinkedHashMap<>();
            gi.put("name", it.productName() + (it.size() != null ? " (Size " + it.size() + ")" : ""));
            gi.put("quantity", Math.max(1, it.quantity()));
            gi.put("price", it.unitPrice().intValue());
            gi.put("weight", 500);
            return gi;
        }).toList();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("clientOrderCode", "VLX-" + order.id() + "-" + (System.currentTimeMillis() % 10000));
        payload.put("toName", order.customerName() != null && !order.customerName().isBlank() ? order.customerName() : "Khách hàng");
        payload.put("toPhone", rawPhone);
        payload.put("toAddress", toAddress);
        payload.put("toWardName", toWardName);
        payload.put("toDistrictName", toDistrictName);
        payload.put("toProvinceName", toProvinceName);
        payload.put("toDistrictId", toDistrictId);
        payload.put("toWardCode", toWardCode);
        payload.put("codAmount", codAmount);
        payload.put("insuranceValue", Math.min(5000000, codAmount));
        payload.put("weight", Math.max(500, totalQty * 800));
        payload.put("note", "Đơn VELOX STUDIO #" + order.id());
        payload.put("items", ghnItems);

        Map<String, Object> ghnRes = ghnClient.createShippingOrder(payload);
        if (Boolean.TRUE.equals(ghnRes.get("ok")) && ghnRes.get("data") instanceof Map<?, ?> dataMap) {
            Object code = dataMap.get("order_code");
            if (code != null && !String.valueOf(code).isBlank()) {
                orderService.saveGhnOrderCode(order.id(), String.valueOf(code).trim());
            }
        }
        return ResponseEntity.ok(ghnRes);
    }

    @PostMapping("/ghn/print-url")
    public ResponseEntity<Map<String, Object>> getGhnPrintUrl(@RequestBody Map<String, Object> body) {
        String orderCode = body.get("orderCode") != null ? String.valueOf(body.get("orderCode")).trim() : "";
        if (orderCode.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "message", "Thiếu mã vận đơn GHN."));
        }
        Map<String, Object> tokenRes = ghnClient.genPrintToken(List.of(orderCode));
        if (Boolean.TRUE.equals(tokenRes.get("ok")) && tokenRes.get("data") instanceof Map<?, ?> dataMap) {
            Object printToken = dataMap.get("token");
            if (printToken != null && !String.valueOf(printToken).isBlank()) {
                String url = ghnClient.getBaseUrl() + "/a5/public-api/printA5?token=" + printToken;
                return ResponseEntity.ok(Map.of("ok", true, "orderCode", orderCode, "printUrl", url));
            }
        }
        return ResponseEntity.ok(tokenRes);
    }

    @PostMapping("/ghn/cancel")
    public ResponseEntity<Map<String, Object>> cancelGhnOrder(@RequestBody Map<String, Object> body) {
        String orderCode = body.get("orderCode") != null ? String.valueOf(body.get("orderCode")).trim() : "";
        if (orderCode.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "message", "Thiếu mã vận đơn GHN."));
        }
        return ResponseEntity.ok(ghnClient.cancelOrder(List.of(orderCode)));
    }

    @GetMapping("/ghn/tracking")
    public ResponseEntity<Map<String, Object>> getGhnTracking(@RequestParam String orderCode) {
        if (orderCode == null || orderCode.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "message", "Thiếu mã vận đơn GHN."));
        }
        return ResponseEntity.ok(ghnClient.getOrderDetail(orderCode.trim()));
    }

    @GetMapping("/goship/cities")
    public ResponseEntity<Map<String, Object>> getGoshipCities() {
        return ResponseEntity.ok(goshipClient.getCities());
    }

    @GetMapping("/goship/districts")
    public ResponseEntity<Map<String, Object>> getGoshipDistricts(@RequestParam String cityId) {
        return ResponseEntity.ok(goshipClient.getDistricts(cityId));
    }

    @PostMapping("/goship/rates")
    public ResponseEntity<Map<String, Object>> getGoshipRates(@RequestBody Map<String, Object> body) {
        String fromCity = String.valueOf(body.getOrDefault("fromCity", ""));
        String fromDistrict = String.valueOf(body.getOrDefault("fromDistrict", ""));
        String toCity = String.valueOf(body.getOrDefault("toCity", ""));
        String toDistrict = String.valueOf(body.getOrDefault("toDistrict", ""));
        int weight = Integer.parseInt(String.valueOf(body.getOrDefault("weight", 800)));
        long cod = Long.parseLong(String.valueOf(body.getOrDefault("cod", 0)));
        long amount = Long.parseLong(String.valueOf(body.getOrDefault("amount", cod)));
        int width = Integer.parseInt(String.valueOf(body.getOrDefault("width", 22)));
        int height = Integer.parseInt(String.valueOf(body.getOrDefault("height", 12)));
        int length = Integer.parseInt(String.valueOf(body.getOrDefault("length", 32)));
        return ResponseEntity.ok(goshipClient.getRates(fromCity, fromDistrict, toCity, toDistrict, weight, cod, amount, width, height, length));
    }

    @GetMapping("/goship/wards")
    public ResponseEntity<Map<String, Object>> getGoshipWards(@RequestParam String districtId) {
        return ResponseEntity.ok(goshipClient.getWards(districtId));
    }

    @PostMapping("/goship/create-shipment")
    public ResponseEntity<Map<String, Object>> createGoshipShipment(@RequestBody Map<String, Object> body) {
        Long orderId = body.get("orderId") != null ? Long.parseLong(String.valueOf(body.get("orderId"))) : null;
        if (orderId == null) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "message", "Thiếu orderId."));
        }
        OrderResponse order = orderService.getById(orderId);
        String toCity = body.get("toCity") != null ? String.valueOf(body.get("toCity")).trim() : "";
        String toDistrict = body.get("toDistrict") != null ? String.valueOf(body.get("toDistrict")).trim() : "";
        String toWard = body.get("toWard") != null ? String.valueOf(body.get("toWard")).trim() : "";

        // Tự động map Tỉnh / Huyện / Xã thật từ shippingAddress sang mã chuẩn của Goship Sandbox
        String addrRaw = order.shippingAddress() != null ? order.shippingAddress().trim() : "";
        String[] parts = addrRaw.split(",");
        String provHint = parts.length >= 1 ? parts[parts.length - 1].trim() : "";
        String distHint = parts.length >= 2 ? parts[parts.length - 2].trim() : "";
        String wardHint = parts.length >= 3 ? parts[parts.length - 3].trim() : "";
        String street = parts.length >= 4 ? String.join(", ", java.util.Arrays.copyOf(parts, parts.length - 3)).trim() : (addrRaw.isBlank() ? "88 Nguyen Hue" : addrRaw);
        if (street.isBlank()) street = addrRaw.isBlank() ? "88 Nguyen Hue" : addrRaw;

        String resolvedCityName = "";
        String resolvedDistrictName = "";
        String resolvedWardName = "";

        if (toCity.isBlank()) {
            Map<String, Object> citiesRes = goshipClient.getCities();
            Map<?, ?> matchedCity = matchGoshipLocation(citiesRes.get("data"), provHint);
            if (matchedCity != null) {
                toCity = String.valueOf(matchedCity.get("id"));
                resolvedCityName = String.valueOf(matchedCity.get("name"));
            }
        }
        if (toCity.isBlank()) {
            toCity = "700000";
            resolvedCityName = "Hồ Chí Minh";
        }

        if (toDistrict.isBlank()) {
            Map<String, Object> distRes = goshipClient.getDistricts(toCity);
            Map<?, ?> matchedDist = matchGoshipLocation(distRes.get("data"), distHint);
            if (matchedDist == null && distRes.get("data") instanceof List<?> dl && !dl.isEmpty() && dl.get(0) instanceof Map<?, ?> m) {
                matchedDist = m;
            }
            if (matchedDist != null) {
                toDistrict = String.valueOf(matchedDist.get("id"));
                resolvedDistrictName = String.valueOf(matchedDist.get("name"));
            }
        }
        if (toDistrict.isBlank()) {
            toDistrict = "700100";
            resolvedDistrictName = "Quận 1";
        }

        if (toWard.isBlank()) {
            Map<String, Object> wardRes = goshipClient.getWards(toDistrict);
            Map<?, ?> matchedWard = matchGoshipLocation(wardRes.get("data"), wardHint);
            if (matchedWard == null && wardRes.get("data") instanceof List<?> wl && !wl.isEmpty() && wl.get(0) instanceof Map<?, ?> m) {
                matchedWard = m;
            }
            if (matchedWard != null) {
                toWard = String.valueOf(matchedWard.get("id"));
                resolvedWardName = String.valueOf(matchedWard.get("name"));
            }
        }

        String rawPhone = order.phone() != null ? order.phone().replaceAll("[^0-9]", "") : "";
        if (rawPhone.startsWith("84") && rawPhone.length() >= 11) rawPhone = "0" + rawPhone.substring(2);
        if (rawPhone.length() < 9 || rawPhone.length() > 11) rawPhone = "0909123456";

        int totalQty = order.items().stream().mapToInt(it -> it.quantity() == null ? 1 : it.quantity()).sum();
        int weight = Math.max(500, totalQty * 800);
        long amount = order.totalAmount().longValue();

        String rateId = body.get("rateId") != null ? String.valueOf(body.get("rateId")).trim() : "";
        if (rateId.isBlank()) {
            Map<String, Object> ratesRes = goshipClient.getRates("700000", "700100", toCity, toDistrict, weight, amount, amount, 22, 12, 32);
            if (Boolean.TRUE.equals(ratesRes.get("ok")) && ratesRes.get("data") instanceof List<?> list && !list.isEmpty()) {
                Object first = list.get(0);
                if (first instanceof Map<?, ?> m && m.get("id") != null) {
                    rateId = String.valueOf(m.get("id"));
                }
            }
        }
        if (rateId.isBlank()) {
            return ResponseEntity.ok(Map.of("ok", false, "message", "Không tìm thấy gói cước Goship khả dụng cho tuyến này (" + resolvedDistrictName + ", " + resolvedCityName + ")."));
        }

        String orderNumber = "VLX-" + order.id() + "-" + (System.currentTimeMillis() % 10000);
        Map<String, Object> result = new LinkedHashMap<>(goshipClient.createShipment(
                rateId,
                orderNumber,
                order.customerName() != null ? order.customerName() : "Khach hang",
                rawPhone,
                street,
                toCity,
                toDistrict,
                toWard,
                weight,
                amount,
                amount
        ));
        result.put("resolvedAddress", String.join(", ",
                List.of(resolvedWardName, resolvedDistrictName, resolvedCityName).stream().filter(s -> !s.isBlank()).toList()));

        // Lưu mã vận đơn Goship vào bảng orders để F5 không bị mất
        if (Boolean.TRUE.equals(result.get("ok"))) {
            String track = result.get("tracking_number") != null ? String.valueOf(result.get("tracking_number")).trim() : "";
            String gid = (!track.isBlank() && !"NULL".equalsIgnoreCase(track))
                    ? track
                    : (result.get("id") != null ? String.valueOf(result.get("id")).trim() : "");
            if (!gid.isBlank()) {
                orderService.saveGoshipOrderCode(order.id(), gid);
                result.put("goshipOrderCode", gid);
            }
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/goship/shipments")
    public ResponseEntity<Map<String, Object>> listGoshipShipments() {
        return ResponseEntity.ok(goshipClient.listShipments());
    }

    @GetMapping("/goship/tracking")
    public ResponseEntity<Map<String, Object>> getGoshipTracking(@RequestParam String shipmentId) {
        if (shipmentId == null || shipmentId.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "message", "Thiếu shipmentId."));
        }
        return ResponseEntity.ok(goshipClient.getShipmentDetail(shipmentId.trim()));
    }

    @PostMapping("/goship/cancel")
    public ResponseEntity<Map<String, Object>> cancelGoshipShipment(@RequestBody Map<String, Object> body) {
        String shipmentId = body.get("shipmentId") != null ? String.valueOf(body.get("shipmentId")).trim() : "";
        if (shipmentId.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "message", "Thiếu shipmentId."));
        }
        return ResponseEntity.ok(goshipClient.cancelShipment(shipmentId));
    }

    @PostMapping("/carrier/cancel")
    public ResponseEntity<Map<String, Object>> cancelCarrierShipment(@RequestBody Map<String, Object> body) {
        Long orderId = body.get("orderId") != null ? Long.parseLong(String.valueOf(body.get("orderId"))) : null;
        if (orderId == null) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "message", "Thiếu orderId."));
        }
        OrderResponse order = orderService.getById(orderId);
        String carrier = body.get("carrier") != null ? String.valueOf(body.get("carrier")).trim().toUpperCase() : "";

        if ("GHN".equals(carrier) || (carrier.isBlank() && order.ghnOrderCode() != null && !order.ghnOrderCode().isBlank())) {
            String code = order.ghnOrderCode() == null ? "" : order.ghnOrderCode().trim();
            if (code.isBlank()) {
                return ResponseEntity.ok(Map.of("ok", false, "message", "Đơn #" + orderId + " chưa có mã GHN."));
            }
            Map<String, Object> res = ghnClient.cancelOrder(List.of(code));
            if (Boolean.TRUE.equals(res.get("ok"))) {
                orderService.saveGhnOrderCode(orderId, null);
                return ResponseEntity.ok(Map.of("ok", true, "carrier", "GHN", "message", "Đã hủy vận đơn GHN " + code + " và gỡ khỏi đơn #" + orderId + "."));
            }
            return ResponseEntity.ok(Map.of("ok", false, "carrier", "GHN", "message", "GHN từ chối hủy " + code + ": " + res.getOrDefault("message", "Không thể hủy vận đơn này.")));
        }

        if ("GOSHIP".equals(carrier) || (carrier.isBlank() && order.goshipOrderCode() != null && !order.goshipOrderCode().isBlank())) {
            String code = order.goshipOrderCode() == null ? "" : order.goshipOrderCode().trim();
            if (code.isBlank()) {
                return ResponseEntity.ok(Map.of("ok", false, "message", "Đơn #" + orderId + " chưa có mã Goship."));
            }
            Map<String, Object> res = goshipClient.cancelShipment(code);
            if (Boolean.TRUE.equals(res.get("ok"))) {
                orderService.saveGoshipOrderCode(orderId, null);
                return ResponseEntity.ok(Map.of("ok", true, "carrier", "GOSHIP", "message", "Đã hủy vận đơn Goship " + code + " và gỡ khỏi đơn #" + orderId + "."));
            }
            // Kiểm tra trạng thái hiện tại trên Goship để báo đúng nguyên nhân từ chối hủy
            String reason = String.valueOf(res.getOrDefault("message", "Vận đơn không thể hủy."));
            try {
                Map<String, Object> detail = goshipClient.getShipmentDetail(code);
                Object dObj = detail.get("data");
                if (dObj instanceof List<?> dl && !dl.isEmpty() && dl.get(0) instanceof Map<?, ?> m) {
                    String sCode = m.get("status_code") != null ? String.valueOf(m.get("status_code")) : "";
                    String sTxt = m.get("status_text") != null ? String.valueOf(m.get("status_text")) : "";
                    if (!sCode.isBlank() && !"900".equals(sCode)) {
                        reason = "Goship chỉ cho hủy khi còn Đơn mới (900). Vận đơn hiện đang là \"" + sTxt + "\" (" + sCode + ").";
                    }
                }
            } catch (Exception ignored) {
                // Giữ nguyên reason mặc định nếu không tra cứu được
            }
            return ResponseEntity.ok(Map.of("ok", false, "carrier", "GOSHIP", "message", "Goship từ chối hủy " + code + ": " + reason));
        }

        return ResponseEntity.ok(Map.of("ok", false, "message", "Đơn #" + orderId + " chưa có vận đơn GHN hoặc Goship."));
    }

    @PostMapping("/sync-status")
    public ResponseEntity<Map<String, Object>> syncOrderShippingStatus(@RequestBody Map<String, Object> body) {
        Long orderId = body.get("orderId") != null ? Long.parseLong(String.valueOf(body.get("orderId"))) : null;
        if (orderId == null) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "message", "Thiếu orderId."));
        }
        OrderResponse order = orderService.getById(orderId);
        return ResponseEntity.ok(syncOrderInternal(order));
    }

    @PostMapping("/sync-all")
    public ResponseEntity<Map<String, Object>> syncAllOpenOrders() {
        return ResponseEntity.ok(runBulkSync());
    }

    public Map<String, Object> runBulkSync() {
        List<OrderResponse> all = orderService.getAll();
        List<Map<String, Object>> results = new ArrayList<>();
        int checked = 0;
        int updated = 0;
        for (OrderResponse o : all) {
            String st = o.status() == null ? "" : o.status().toUpperCase();
            if ("CANCELLED".equals(st) || "DELIVERED".equals(st) || "COMPLETED".equals(st)) {
                continue;
            }
            boolean hasGhn = o.ghnOrderCode() != null && !o.ghnOrderCode().isBlank();
            boolean hasGoship = o.goshipOrderCode() != null && !o.goshipOrderCode().isBlank();
            if (!hasGhn && !hasGoship) continue;
            checked++;
            try {
                Map<String, Object> r = syncOrderInternal(o);
                results.add(r);
                String after = String.valueOf(r.getOrDefault("orderStatus", st));
                if (!after.equalsIgnoreCase(st)) {
                    updated++;
                }
            } catch (Exception ignored) {
                // Không dừng vòng lặp nếu 1 đơn tạm lỗi
            }
        }
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("ok", true);
        summary.put("checked", checked);
        summary.put("updated", updated);
        summary.put("results", results);
        summary.put("message", checked == 0
                ? "Không có đơn nào đang mở có mã GHN / Goship để đồng bộ."
                : "Đã kiểm tra " + checked + " đơn đang mở · Cập nhật " + updated + " đơn.");
        return summary;
    }

    private Map<String, Object> syncOrderInternal(OrderResponse order) {
        Long orderId = order.id();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("orderId", orderId);

        if (order.ghnOrderCode() != null && !order.ghnOrderCode().isBlank()) {
            String code = order.ghnOrderCode().trim();
            Map<String, Object> detail = ghnClient.getOrderDetail(code);
            String rawStatus = "";
            if (detail.get("data") instanceof Map<?, ?> dm && dm.get("status") != null) {
                rawStatus = String.valueOf(dm.get("status")).trim();
            }
            String mapped = mapGhnStatus(rawStatus);
            OrderResponse updated = mapped != null
                    ? orderService.applyCarrierStatus(orderId, mapped, "GHN")
                    : order;
            out.put("ok", Boolean.TRUE.equals(detail.get("ok")));
            out.put("carrier", "GHN");
            out.put("carrierCode", code);
            out.put("carrierStatus", rawStatus);
            out.put("mappedStatus", mapped != null ? mapped : order.status());
            out.put("orderStatus", updated.status());
            out.put("message", rawStatus.isBlank()
                    ? String.valueOf(detail.getOrDefault("message", "Không lấy được trạng thái từ GHN."))
                    : "Đã đồng bộ GHN (" + code + "): " + rawStatus + " → " + updated.status());
            return out;
        }

        if (order.goshipOrderCode() != null && !order.goshipOrderCode().isBlank()) {
            String code = order.goshipOrderCode().trim();
            Map<String, Object> detail = goshipClient.getShipmentDetail(code);
            String rawStatus = "";
            String statusCode = "";
            Object dataObj = detail.get("data");
            Map<?, ?> dm = null;
            if (dataObj instanceof List<?> list && !list.isEmpty() && list.get(0) instanceof Map<?, ?> first) {
                dm = first;
            } else if (dataObj instanceof Map<?, ?> m) {
                dm = m;
            }
            if (dm != null) {
                if (dm.get("status_text") != null) rawStatus = String.valueOf(dm.get("status_text"));
                else if (dm.get("shipment_status_txt") != null) rawStatus = String.valueOf(dm.get("shipment_status_txt"));
                if (dm.get("status_code") != null) statusCode = String.valueOf(dm.get("status_code"));
                else if (dm.get("shipment_status") != null) statusCode = String.valueOf(dm.get("shipment_status"));
            }
            if (rawStatus.isBlank() && detail.get("shipment_status_txt") != null) {
                rawStatus = String.valueOf(detail.get("shipment_status_txt"));
            }
            if (statusCode.isBlank() && detail.get("shipment_status") != null) {
                statusCode = String.valueOf(detail.get("shipment_status"));
            }
            String mapped = mapGoshipStatus(statusCode, rawStatus);
            OrderResponse updated = mapped != null
                    ? orderService.applyCarrierStatus(orderId, mapped, "Goship")
                    : order;
            out.put("ok", Boolean.TRUE.equals(detail.get("ok")) && (!rawStatus.isBlank() || !statusCode.isBlank()));
            out.put("carrier", "GOSHIP");
            out.put("carrierCode", code);
            out.put("carrierStatus", rawStatus.isBlank() ? statusCode : rawStatus);
            out.put("mappedStatus", mapped != null ? mapped : order.status());
            out.put("orderStatus", updated.status());
            out.put("message", (rawStatus.isBlank() && statusCode.isBlank())
                    ? String.valueOf(detail.getOrDefault("message", "Không tìm thấy vận đơn " + code + " trên Goship Sandbox."))
                    : "Đã đồng bộ Goship (" + code + "): " + (rawStatus.isBlank() ? statusCode : rawStatus) + " → " + updated.status());
            return out;
        }

        return Map.of(
                "ok", false,
                "orderId", orderId,
                "message", "Đơn #" + orderId + " chưa được đẩy sang GHN hoặc Goship."
        );
    }

    @PostMapping("/webhooks/ghn")
    public ResponseEntity<Map<String, Object>> handleGhnWebhook(@RequestBody Map<String, Object> body) {
        String orderCode = body.get("OrderCode") != null ? String.valueOf(body.get("OrderCode")).trim()
                : (body.get("order_code") != null ? String.valueOf(body.get("order_code")).trim() : "");
        String rawStatus = body.get("Status") != null ? String.valueOf(body.get("Status")).trim()
                : (body.get("status") != null ? String.valueOf(body.get("status")).trim() : "");
        if (orderCode.isBlank()) {
            return ResponseEntity.ok(Map.of("ok", false, "message", "Thiếu OrderCode"));
        }
        String mapped = mapGhnStatus(rawStatus);
        var opt = orderService.findByGhnOrderCode(orderCode);
        if (opt.isEmpty()) {
            return ResponseEntity.ok(Map.of("ok", false, "message", "Không tìm thấy đơn hàng với mã GHN: " + orderCode));
        }
        OrderResponse updated = mapped != null
                ? orderService.applyCarrierStatus(opt.get().id(), mapped, "GHN Webhook")
                : opt.get();
        return ResponseEntity.ok(Map.of(
                "ok", true,
                "orderId", updated.id(),
                "ghnOrderCode", orderCode,
                "carrierStatus", rawStatus,
                "orderStatus", updated.status()
        ));
    }

    @PostMapping("/webhooks/goship")
    public ResponseEntity<Map<String, Object>> handleGoshipWebhook(@RequestBody Map<String, Object> body) {
        String gcode = body.get("gcode") != null ? String.valueOf(body.get("gcode")).trim()
                : (body.get("id") != null ? String.valueOf(body.get("id")).trim() : "");
        String statusCode = body.get("status") != null ? String.valueOf(body.get("status")).trim()
                : (body.get("shipment_status") != null ? String.valueOf(body.get("shipment_status")).trim() : "");
        String statusTxt = body.get("status_text") != null ? String.valueOf(body.get("status_text")).trim()
                : (body.get("shipment_status_txt") != null ? String.valueOf(body.get("shipment_status_txt")).trim() : "");
        if (gcode.isBlank()) {
            return ResponseEntity.ok(Map.of("ok", false, "message", "Thiếu gcode/id vận đơn Goship"));
        }
        String mapped = mapGoshipStatus(statusCode, statusTxt);
        var opt = orderService.findByGoshipOrderCode(gcode);
        if (opt.isEmpty()) {
            return ResponseEntity.ok(Map.of("ok", false, "message", "Không tìm thấy đơn hàng với mã Goship: " + gcode));
        }
        OrderResponse updated = mapped != null
                ? orderService.applyCarrierStatus(opt.get().id(), mapped, "Goship Webhook")
                : opt.get();
        return ResponseEntity.ok(Map.of(
                "ok", true,
                "orderId", updated.id(),
                "goshipOrderCode", gcode,
                "carrierStatus", statusTxt.isBlank() ? statusCode : statusTxt,
                "orderStatus", updated.status()
        ));
    }

    private String mapGhnStatus(String raw) {
        if (raw == null) return null;
        return switch (raw.trim().toLowerCase()) {
            case "ready_to_pick", "picking", "money_collect_picking" -> "CONFIRMED";
            case "picked", "storing", "transporting", "sorting", "delivering", "money_collect_delivering" -> "SHIPPING";
            case "delivered" -> "DELIVERED";
            case "cancel", "returned", "lost", "damage" -> "CANCELLED";
            default -> null;
        };
    }

    private String mapGoshipStatus(String code, String txt) {
        String c = code == null ? "" : code.trim();
        String t = normalizeLocation(txt);
        return switch (c) {
            case "900", "901", "902" -> "CONFIRMED";
            case "903", "904" -> "SHIPPING";
            case "905" -> "DELIVERED";
            case "910", "911", "912", "913", "914" -> "CANCELLED";
            default -> {
                if (t.contains("huy") || t.contains("hoan") || t.contains("that lac")) yield "CANCELLED";
                if (t.contains("giao thanh cong") || t.contains("da giao")) yield "DELIVERED";
                if (t.contains("dang giao") || t.contains("da lay") || t.contains("van chuyen")) yield "SHIPPING";
                if (t.contains("don moi") || t.contains("cho lay") || t.contains("dang lay")) yield "CONFIRMED";
                yield null;
            }
        };
    }

    private Map<?, ?> matchGoshipLocation(Object data, String hint) {
        if (!(data instanceof List<?> list) || list.isEmpty() || hint == null || hint.isBlank()) return null;
        String target = normalizeLocation(hint);
        if (target.isBlank()) return null;
        Map<?, ?> partial = null;
        for (Object o : list) {
            if (!(o instanceof Map<?, ?> m)) continue;
            String name = normalizeLocation(m.get("name") == null ? "" : String.valueOf(m.get("name")));
            if (name.equals(target)) return m;
            if (partial == null && (name.contains(target) || target.contains(name))) {
                partial = m;
            }
        }
        return partial;
    }

    private String normalizeLocation(String s) {
        if (s == null) return "";
        String nfd = java.text.Normalizer.normalize(s.trim().toLowerCase(), java.text.Normalizer.Form.NFD);
        String noAccent = nfd.replaceAll("\\p{InCombiningDiacriticalMarks}+", "").replace("đ", "d");
        return noAccent
                .replaceAll("^(thanh pho|tp\\.?|tinh|quan|huyen|thi xa|tx\\.?|phuong|xa|thi tran|tt\\.?)\\s+", "")
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private Map<String, Object> carrier(
            String code, String name, String eta, int baseFee, int discountPct, String status, String note) {
        int finalFee = Math.round(baseFee * (100 - discountPct) / 100f);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("code", code);
        m.put("name", name);
        m.put("eta", eta);
        m.put("baseFee", baseFee);
        m.put("discountPct", discountPct);
        m.put("finalFee", finalFee);
        m.put("status", status);
        m.put("note", note);
        return m;
    }
}
