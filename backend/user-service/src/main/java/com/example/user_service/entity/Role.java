package com.example.user_service.entity;

import java.util.List;

public enum Role {
    CUSTOMER(List.of("PRODUCT_VIEW", "ORDER_CREATE", "ORDER_VIEW_OWN", "PROFILE_EDIT")),
    EMPLOYEE(List.of("PRODUCT_VIEW", "ORDER_VIEW", "ORDER_UPDATE", "INVENTORY_MANAGE")),
    MANAGER(List.of("PRODUCT_MANAGE", "ORDER_MANAGE", "INVENTORY_MANAGE", "PROMOTION_MANAGE", "REPORT_VIEW")),
    ADMIN(List.of("ALL_ACCESS", "USER_MANAGE", "ROLE_ASSIGN", "SYSTEM_CONFIG"));

    private final List<String> permissions;

    Role(List<String> permissions) {
        this.permissions = permissions;
    }

    public List<String> getPermissions() {
        return permissions;
    }

    public static Role fromString(String value) {
        if (value == null || value.isBlank()) {
            return CUSTOMER;
        }
        return Role.valueOf(value.trim().toUpperCase());
    }
}
