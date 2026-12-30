package com.example.order_service.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class GoshipClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE = new ParameterizedTypeReference<>() {};

    private final RestClient restClient;
    private final String token;

    public GoshipClient(
            RestClient.Builder builder,
            @Value("${goship.base-url:https://api.goship.io}") String baseUrl,
            @Value("${goship.token:}") String token) {
        this.token = token == null ? "" : token.trim();
        String url = baseUrl == null ? "https://api.goship.io" : baseUrl.trim().replaceAll("/+$", "");
        this.restClient = builder.baseUrl(url).build();
    }

    public boolean isConfigured() {
        return !token.isBlank();
    }

    public Map<String, Object> getCities() {
        if (!isConfigured()) return Map.of("ok", false, "message", "Chưa cấu hình GOSHIP_TOKEN.");
        try {
            Map<String, Object> root = restClient.get()
                    .uri("/api/v2/cities")
                    .header("Authorization", "Bearer " + token)
                    .header("Accept", "application/json")
                    .retrieve()
                    .body(MAP_TYPE);
            return wrap(root);
        } catch (RestClientResponseException ex) {
            return Map.of("ok", false, "httpStatus", ex.getStatusCode().value(), "message", ex.getResponseBodyAsString());
        } catch (Exception e) {
            return Map.of("ok", false, "message", "Lỗi kết nối Goship: " + e.getMessage());
        }
    }

    public Map<String, Object> getDistricts(String cityId) {
        if (!isConfigured()) return Map.of("ok", false, "message", "Chưa cấu hình GOSHIP_TOKEN.");
        try {
            Map<String, Object> root = restClient.get()
                    .uri("/api/v2/cities/{cityId}/districts", cityId)
                    .header("Authorization", "Bearer " + token)
                    .header("Accept", "application/json")
                    .retrieve()
                    .body(MAP_TYPE);
            return wrap(root);
        } catch (RestClientResponseException ex) {
            return Map.of("ok", false, "httpStatus", ex.getStatusCode().value(), "message", ex.getResponseBodyAsString());
        } catch (Exception e) {
            return Map.of("ok", false, "message", "Lỗi kết nối Goship: " + e.getMessage());
        }
    }

    public Map<String, Object> getWards(String districtId) {
        if (!isConfigured()) return Map.of("ok", false, "message", "Chưa cấu hình GOSHIP_TOKEN.");
        try {
            Map<String, Object> root = restClient.get()
                    .uri("/api/v2/districts/{districtId}/wards", districtId)
                    .header("Authorization", "Bearer " + token)
                    .header("Accept", "application/json")
                    .retrieve()
                    .body(MAP_TYPE);
            return wrap(root);
        } catch (RestClientResponseException ex) {
            return Map.of("ok", false, "httpStatus", ex.getStatusCode().value(), "message", ex.getResponseBodyAsString());
        } catch (Exception e) {
            return Map.of("ok", false, "message", "Lỗi kết nối Goship: " + e.getMessage());
        }
    }

    public Map<String, Object> getRates(
            String fromCity, String fromDistrict,
            String toCity, String toDistrict,
            int weight, long cod, long amount, int width, int height, int length) {
        if (!isConfigured()) return Map.of("ok", false, "message", "Chưa cấu hình GOSHIP_TOKEN.");

        Map<String, Object> shipment = new LinkedHashMap<>();
        shipment.put("address_from", Map.of("city", fromCity, "district", fromDistrict));
        shipment.put("address_to", Map.of("city", toCity, "district", toDistrict));
        shipment.put("parcel", Map.of(
                "cod", Math.max(0, cod),
                "amount", Math.max(0, amount),
                "weight", Math.max(50, weight),
                "width", Math.max(1, width),
                "height", Math.max(1, height),
                "length", Math.max(1, length)
        ));

        try {
            Map<String, Object> root = restClient.post()
                    .uri("/api/v2/rates")
                    .header("Authorization", "Bearer " + token)
                    .header("Accept", "application/json")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("shipment", shipment))
                    .retrieve()
                    .body(MAP_TYPE);
            return wrap(root);
        } catch (RestClientResponseException ex) {
            return Map.of("ok", false, "httpStatus", ex.getStatusCode().value(), "message", ex.getResponseBodyAsString());
        } catch (Exception e) {
            return Map.of("ok", false, "message", "Lỗi kết nối Goship: " + e.getMessage());
        }
    }

    private Map<String, Object> wrap(Map<String, Object> root) {
        if (root == null) return Map.of("ok", false, "message", "Phản hồi rỗng từ Goship.");
        int code = root.get("code") instanceof Number n ? n.intValue() : 200;
        Map<String, Object> out = new LinkedHashMap<>();
        // Giữ nguyên toàn bộ trường phản hồi top-level của Goship (id, carrier, fee, tracking_number, shipment_status_txt...)
        out.putAll(root);
        out.put("ok", code == 200);
        out.put("code", code);
        return out;
    }

    public Map<String, Object> createShipment(
            String rateId,
            String orderNumber,
            String toName, String toPhone, String toStreet, String toCity, String toDistrict, String toWard,
            int weight, long cod, long amount) {
        if (!isConfigured()) return Map.of("ok", false, "message", "Chưa cấu hình GOSHIP_TOKEN.");

        Map<String, Object> addressFrom = new LinkedHashMap<>();
        addressFrom.put("name", "VELOX STUDIO");
        addressFrom.put("phone", "0385152703");
        addressFrom.put("street", "88 Nguyen Hue");
        addressFrom.put("ward", "8955");
        addressFrom.put("district", "700100");
        addressFrom.put("city", "700000");

        Map<String, Object> addressTo = new LinkedHashMap<>();
        addressTo.put("name", toName);
        addressTo.put("phone", toPhone);
        addressTo.put("street", toStreet);
        if (toWard != null && !toWard.isBlank()) {
            addressTo.put("ward", toWard);
        }
        addressTo.put("district", toDistrict);
        addressTo.put("city", toCity);

        Map<String, Object> parcel = new LinkedHashMap<>();
        parcel.put("cod", Math.max(0, cod));
        parcel.put("amount", Math.max(0, amount));
        parcel.put("weight", Math.max(100, weight));
        parcel.put("width", 22);
        parcel.put("height", 12);
        parcel.put("length", 32);

        Map<String, Object> shipment = new LinkedHashMap<>();
        shipment.put("rate", rateId);
        shipment.put("order_id", orderNumber);
        shipment.put("address_from", addressFrom);
        shipment.put("address_to", addressTo);
        shipment.put("parcel", parcel);

        try {
            Map<String, Object> root = restClient.post()
                    .uri("/api/v2/shipments")
                    .header("Authorization", "Bearer " + token)
                    .header("Accept", "application/json")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("shipment", shipment))
                    .retrieve()
                    .body(MAP_TYPE);
            return wrap(root);
        } catch (RestClientResponseException ex) {
            return Map.of("ok", false, "httpStatus", ex.getStatusCode().value(), "message", ex.getResponseBodyAsString());
        } catch (Exception e) {
            return Map.of("ok", false, "message", "Lỗi tạo vận đơn Goship: " + e.getMessage());
        }
    }

    public Map<String, Object> listShipments() {
        if (!isConfigured()) return Map.of("ok", false, "message", "Chưa cấu hình GOSHIP_TOKEN.");
        try {
            Map<String, Object> root = restClient.get()
                    .uri("/api/v2/shipments")
                    .header("Authorization", "Bearer " + token)
                    .header("Accept", "application/json")
                    .retrieve()
                    .body(MAP_TYPE);
            return wrap(root);
        } catch (RestClientResponseException ex) {
            return Map.of("ok", false, "httpStatus", ex.getStatusCode().value(), "message", cleanError(ex.getResponseBodyAsString()));
        } catch (Exception e) {
            return Map.of("ok", false, "message", "Lỗi lấy danh sách vận đơn Goship: " + e.getMessage());
        }
    }

    public Map<String, Object> getShipmentDetail(String shipmentId) {
        if (!isConfigured()) return Map.of("ok", false, "message", "Chưa cấu hình GOSHIP_TOKEN.");
        try {
            Map<String, Object> root = restClient.get()
                    .uri(uriBuilder -> uriBuilder.path("/api/v2/shipments/search").queryParam("code", shipmentId).build())
                    .header("Authorization", "Bearer " + token)
                    .header("Accept", "application/json")
                    .retrieve()
                    .body(MAP_TYPE);
            return wrap(root);
        } catch (RestClientResponseException ex) {
            return Map.of("ok", false, "httpStatus", ex.getStatusCode().value(), "message", cleanError(ex.getResponseBodyAsString()));
        } catch (Exception e) {
            return Map.of("ok", false, "message", "Lỗi tra cứu vận đơn Goship: " + e.getMessage());
        }
    }

    private String cleanError(String raw) {
        if (raw == null || raw.isBlank()) return "Goship Sandbox trả về lỗi không xác định.";
        if (raw.toLowerCase().contains("<html") || raw.toLowerCase().contains("<!doctype")) {
            return "Goship Sandbox đang lỗi máy chủ hoặc endpoint không hợp lệ. Vui lòng thử lại sau.";
        }
        return raw.length() > 300 ? raw.substring(0, 300) + "..." : raw;
    }

    public Map<String, Object> cancelShipment(String shipmentId) {
        if (!isConfigured()) return Map.of("ok", false, "message", "Chưa cấu hình GOSHIP_TOKEN.");
        try {
            Map<String, Object> root = restClient.delete()
                    .uri("/api/v2/shipments/{id}", shipmentId)
                    .header("Authorization", "Bearer " + token)
                    .header("Accept", "application/json")
                    .retrieve()
                    .body(MAP_TYPE);
            return wrap(root);
        } catch (RestClientResponseException ex) {
            return Map.of("ok", false, "httpStatus", ex.getStatusCode().value(), "message", cleanError(ex.getResponseBodyAsString()));
        } catch (Exception e) {
            return Map.of("ok", false, "message", "Lỗi hủy vận đơn Goship: " + e.getMessage());
        }
    }
}
