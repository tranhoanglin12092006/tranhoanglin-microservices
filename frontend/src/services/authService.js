// Giả lập thông tin tài khoản đăng nhập tập trung (Mock Authentication - Lab 05)
// Dễ dàng thay thế bằng JWT / Spring Security ở các Lab tiếp theo.

export const MOCK_USERS = {
  ADMIN: {
    id: 1,
    username: "admin",
    email: "admin@shoponline.vn",
    fullName: "Quản trị viên",
    role: "ADMIN",
  },
  MANAGER: {
    id: 2,
    username: "manager",
    email: "manager@shoponline.vn",
    fullName: "Trần Quản Lý",
    role: "MANAGER",
  },
  EMPLOYEE: {
    id: 3,
    username: "staff",
    email: "staff@shoponline.vn",
    fullName: "Lê Nhân Viên Kho",
    role: "EMPLOYEE",
  },
  CUSTOMER: {
    id: 4,
    username: "khach1",
    email: "khach1@gmail.com",
    fullName: "Nguyễn Văn Khách",
    role: "CUSTOMER",
  },
};

const STORAGE_KEY = "shoponline_mock_role";

export const getCurrentUser = () => {
  const savedRole = localStorage.getItem(STORAGE_KEY);
  return MOCK_USERS[savedRole] || MOCK_USERS.ADMIN;
};

export const switchMockRole = (role) => {
  if (MOCK_USERS[role]) {
    localStorage.setItem(STORAGE_KEY, role);
  }
  return getCurrentUser();
};
