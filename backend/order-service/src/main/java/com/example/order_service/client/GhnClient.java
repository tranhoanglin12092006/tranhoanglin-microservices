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
public class GhnClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE = new ParameterizedTypeReference<>() {};

    private final RestClient restClient;
    private final String token;
    private final String shopId;
    private final String baseUrl;
    private final int fromDistrictId;
    private final String fromWardCode;

    public GhnClient(
            RestClient.Builder builder,
            @Value("${ghn.token:}") String token,
            @Value("${ghn.shop-id:}") String shopId,
            @Value("${ghn.base-url:https://dev-online-gateway.ghn.vn}") String baseUrl,
            @Value("${ghn.from-district-id:1442}") int fromDistrictId,
            @Value("${ghn.from-ward-code:20110}") String fromWardCode) {
        this.token = token == null ? "" : token.trim();
        this.shopId = shopId == null ? "" : shopId.trim();
        String url = baseUrl == null ? "https://dev-online-gateway.ghn.vn" : baseUrl.trim().replaceAll("/+$", "");
        this.baseUrl = url;
        this.fromDistrictId = fromDistrictId;
        this.fromWardCode = fromWardCode == null ? "20110" : fromWardCode.trim();
        this.restClient = builder.baseUrl(url).build();
    }

    public String getBaseUrl() {
        return baseUrl;
    }

    public boolean isConfigured() {
        return !token.isBlank();
    }

    public String getShopId() {
        return shopId;
    }

    public Map<String, Object> getShops() {
        return postJson("/shiip/public-api/v2/shop/all", Map.of("offset", 0, "limit", 50), false);
    }

    public Map<String, Object> getProvinces() {
        return getJson("/shiip/public-api/master-data/province");
    }

    public Map<String, Object> getDistricts(int provinceId) {
        return postJson("/shiip/public-api/master-data/district", Map.of("province_id", provinceId), false);
    }

    public Map<String, Object> getWards(int districtId) {
        return postJson("/shiip/public-api/master-data/ward?district_id=" + districtId, Map.of("district_id", districtId), false);
    }

    public Map<String, Object> calculateFee(int toDistrictId, String toWardCode, int weightGrams, long insuranceValue) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("service_type_id", 2);
        payload.put("from_district_id", fromDistrictId);
        payload.put("to_district_id", toDistrictId);
        payload.put("to_ward_code", toWardCode == null ? "" : toWardCode.trim());
        payload.put("height", 12);
        payload.put("length", 32);
        payload.put("width", 22);
        payload.put("weight", Math.max(100, weightGrams));
        payload.put("insurance_value", Math.max(0, insuranceValue));
        return postJson("/shiip/public-api/v2/shipping-order/fee", payload, true);
    }

    public Map<String, Object> createShippingOrder(Map<String, Object> payload) {
        Map<String, Object> req = new LinkedHashMap<>();
        req.put("payment_type_id", 2);
        req.put("note", payload.getOrDefault("note", "Đơn hàng từ VELOX STUDIO"));
        req.put("required_note", "CHOXEMHANGKHONGTHU");
        req.put("from_name", "VELOX STUDIO");
        req.put("from_phone", "0385152703");
        req.put("from_address", "88 Nguyễn Huệ, P. Tân Định, Quận 1, TP.HCM");
        req.put("from_ward_name", "Phường Tân Định");
        req.put("from_district_name", "Quận 1");
        req.put("from_province_name", "Hồ Chí Minh");
        req.put("from_district_id", fromDistrictId);
        req.put("from_ward_code", fromWardCode);
        req.put("to_name", payload.getOrDefault("toName", "Khách hàng"));
        req.put("to_phone", payload.getOrDefault("toPhone", "0909123456"));
        req.put("to_address", payload.getOrDefault("toAddress", "88 Nguyễn Huệ, Phường Tân Định, Quận 1, TP. Hồ Chí Minh"));
        req.put("to_ward_name", payload.getOrDefault("toWardName", "Phường Tân Định"));
        req.put("to_district_name", payload.getOrDefault("toDistrictName", "Quận 1"));
        req.put("to_province_name", payload.getOrDefault("toProvinceName", "TP. Hồ Chí Minh"));
        if (payload.get("toWardCode") != null && !String.valueOf(payload.get("toWardCode")).isBlank()) {
            req.put("to_ward_code", payload.get("toWardCode"));
        }
        if (payload.get("toDistrictId") != null) {
            req.put("to_district_id", payload.get("toDistrictId"));
        }
        req.put("cod_amount", payload.getOrDefault("codAmount", 0));
        req.put("weight", payload.getOrDefault("weight", 800));
        req.put("length", 32);
        req.put("width", 22);
        req.put("height", 12);
        req.put("insurance_value", payload.getOrDefault("insuranceValue", 0));
        req.put("service_type_id", 2);
        if (payload.containsKey("clientOrderCode")) {
            req.put("client_order_code", payload.get("clientOrderCode"));
        }
        if (payload.containsKey("items")) {
            req.put("items", payload.get("items"));
        }
        return postJson("/shiip/public-api/v2/shipping-order/create", req, true);
    }

    public Map<String, Object> genPrintToken(java.util.List<String> orderCodes) {
        return postJson("/shiip/public-api/v2/a5/gen-token", Map.of("order_codes", orderCodes), false);
    }

    public Map<String, Object> cancelOrder(java.util.List<String> orderCodes) {
        return postJson("/shiip/public-api/v2/switch-status/cancel", Map.of("order_codes", orderCodes), true);
    }

    public Map<String, Object> getOrderDetail(String orderCode) {
        return postJson("/shiip/public-api/v2/shipping-order/detail", Map.of("order_code", orderCode), false);
    }

    private Map<String, Object> getJson(String path) {
        if (!isConfigured()) {
            return Map.of("ok", false, "message", "Chưa cấu hình GHN_TOKEN trong .env.");
        }
        try {
            Map<String, Object> root = restClient.get()
                    .uri(path)
                    .header("Token", token)
                    .retrieve()
                    .body(MAP_TYPE);
            return wrapSuccess(root);
        } catch (RestClientResponseException ex) {
            return Map.of("ok", false, "httpStatus", ex.getStatusCode().value(), "message", ex.getResponseBodyAsString());
        } catch (Exception e) {
            return Map.of("ok", false, "message", "Không thể kết nối GHN: " + e.getMessage());
        }
    }

    private Map<String, Object> postJson(String path, Map<String, Object> body, boolean includeShopId) {
        if (!isConfigured()) {
            return Map.of("ok", false, "message", "Chưa cấu hình GHN_TOKEN trong .env.");
        }
        try {
            RestClient.RequestBodySpec spec = restClient.post()
                    .uri(path)
                    .header("Token", token)
                    .contentType(MediaType.APPLICATION_JSON);
            if (includeShopId && !shopId.isBlank()) {
                spec = spec.header("ShopId", shopId);
            }
            Map<String, Object> root = spec.body(body).retrieve().body(MAP_TYPE);
            return wrapSuccess(root);
        } catch (RestClientResponseException ex) {
            return Map.of("ok", false, "httpStatus", ex.getStatusCode().value(), "message", ex.getResponseBodyAsString());
        } catch (Exception e) {
            return Map.of("ok", false, "message", "Không thể kết nối GHN: " + e.getMessage());
        }
    }

    private Map<String, Object> wrapSuccess(Map<String, Object> root) {
        if (root == null) {
            return Map.of("ok", false, "message", "Phản hồi rỗng từ GHN.");
        }
        int code = root.get("code") instanceof Number n ? n.intValue() : 200;
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", code == 200);
        out.put("code", code);
        out.put("message", root.getOrDefault("message", ""));
        out.put("data", root.get("data"));
        return out;
    }
}
