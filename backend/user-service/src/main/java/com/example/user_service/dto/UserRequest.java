package com.example.user_service.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UserRequest(
        @NotBlank(message = "Họ tên không được để trống")
        @Size(max = 150, message = "Họ tên tối đa 150 ký tự")
        String fullName,

        @NotBlank(message = "Email không được để trống")
        @Email(message = "Email không đúng định dạng")
        @Size(max = 150, message = "Email tối đa 150 ký tự")
        String email,

        @Size(max = 255, message = "Mật khẩu tối đa 255 ký tự")
        String password,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
        String phone,

        @Size(max = 30, message = "Vai trò tối đa 30 ký tự (CUSTOMER/EMPLOYEE/MANAGER/ADMIN)")
        String role,

        @Size(max = 30, message = "Hạng thành viên tối đa 30 ký tự")
        String tier,

        @Size(max = 100, message = "Phòng ban tối đa 100 ký tự")
        String department,

        @Size(max = 500, message = "Địa chỉ tối đa 500 ký tự")
        String address,

        Boolean active
) {
}
