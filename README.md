# DuaDuaShop — Website Thương Mại Điện Tử Cơ Bản

Dự án website thương mại điện tử cơ bản gồm **Backend (Node.js + TypeScript + Express + MongoDB/Mongoose)** và **Frontend (React + TypeScript + Vite)**.

## Cấu trúc thư mục

```text
ecommerce-app/
├── backend/
│   ├── src/
│   │   ├── config/database.ts # Kết nối MongoDB qua Mongoose
│   │   ├── data/seed.ts       # Tự động seed tài khoản & sản phẩm mẫu nếu DB trống
│   │   ├── middleware/auth.ts # JWT authentication & phân quyền admin
│   │   ├── models/            # Mongoose schemas: User, Product, Order
│   │   ├── routes/
│   │   │   ├── auth.ts        # Đăng ký, đăng nhập, lấy thông tin người dùng
│   │   │   ├── products.ts    # Danh sách, tìm kiếm, lọc, CRUD sản phẩm (admin)
│   │   │   └── orders.ts      # Đặt hàng, trừ tồn kho atomic, xem & cập nhật đơn hàng
│   │   ├── types/index.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/        # Navbar, ProductCard, CartDrawer, CheckoutModal, AuthModal, OrdersView, AdminView
│   │   ├── context/           # AuthContext, CartContext
│   │   ├── services/api.ts    # Typed REST API client
│   │   ├── styles/index.css
│   │   ├── types/index.ts
│   │   ├── utils/format.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
└── package.json
```

## Tính năng chính

- **Cửa hàng (Frontend React):**
  - Hiển thị danh sách sản phẩm, tìm kiếm theo từ khóa, lọc theo danh mục và sắp xếp (mới nhất, giá tăng/giảm, đánh giá).
  - Xem chi tiết sản phẩm trong modal, chọn số lượng và thêm vào giỏ hàng.
  - Giỏ hàng trượt (Cart Drawer) lưu trên `localStorage`, hiển thị tiến độ miễn phí vận chuyển (miễn phí cho đơn từ 1.000.000đ).
  - Đặt hàng (Checkout) hỗ trợ COD và chuyển khoản ngân hàng.
  - Đăng ký / Đăng nhập tài khoản, xem lịch sử đơn hàng cá nhân.
  - Bảng quản trị (Admin) để thêm/xóa sản phẩm và cập nhật trạng thái đơn hàng.
- **API Server (Backend Node.js TypeScript + MongoDB):**
  - Lưu trữ dữ liệu trên **MongoDB** thông qua **Mongoose** (`User`, `Product`, `Order`).
  - Xác thực JWT (`bcryptjs` + `jsonwebtoken`) và kiểm tra dữ liệu đầu vào bằng `zod`.
  - Tính toán tổng tiền, phí vận chuyển và trừ tồn kho atomic phía server khi đặt hàng; tự động hoàn kho nếu đơn hàng bị hủy.
  - Tự động seed dữ liệu mẫu khi database trống.

## Yêu cầu môi trường & Cách chạy

1. Đảm bảo đã cài đặt **Node.js** (18+) và có một **MongoDB** đang chạy:
   - **MongoDB Local:** Mặc định `backend/.env` dùng `MONGODB_URI=mongodb://127.0.0.1:27017/duaduashop`.
   - **MongoDB Atlas (Cloud):** Sửa `MONGODB_URI` trong `backend/.env` thành connection string Atlas của bạn.
2. Cài đặt thư viện cho cả backend và frontend:

```bash
npm run install:all
```

3. Mở 2 terminal để chạy đồng thời backend và frontend:

- **Terminal 1 (Backend - cổng 4000):**
```bash
npm run dev:backend
```

- **Terminal 2 (Frontend - cổng 5173):**
```bash
npm run dev:frontend
```

4. Truy cập trình duyệt tại `http://localhost:5173`.

## Chạy bằng Docker (Khuyên dùng — gồm sẵn MongoDB, Backend, Frontend)

Nếu đã cài **Docker Desktop**:

```bash
docker compose up -d --build
```

Sau khi build và khởi chạy xong:
- **Frontend (Nginx):** `http://localhost:5173`
- **Backend API:** `http://localhost:4000/api/health`
- **Mongo Express (Web UI):** `http://localhost:8081`
- **MongoDB:** `localhost:27017` (dữ liệu lưu trong volume `mongo_data`)

Các lệnh hữu ích:
```bash
docker compose logs -f   # Xem log
docker compose down      # Dừng các container
```

## Tài khoản dùng thử (Seed sẵn)

- **Khách hàng:** `customer@duaduashop.vn` / `customer123`
- **Quản trị viên:** `admin@duaduashop.vn` / `admin123`
