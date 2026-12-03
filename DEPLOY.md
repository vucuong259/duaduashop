# Hướng Dẫn Triển Khai Production Trên VPS (Ổn Định Lâu Dài)

Tài liệu này hướng dẫn đưa **DuaDuaShop** lên một VPS Ubuntu để chạy 24/7 với **HTTPS tự động (Caddy)**, **MongoDB có xác thực**, và **sao lưu tự động**.

---

## 1. Chuẩn bị hạ tầng

- **VPS khuyến nghị:** Ubuntu 24.04 LTS, tối thiểu **2 vCPU / 2–4 GB RAM / 40 GB SSD** (CloudFly, Vietnix, AZDIGI, Vultr, DigitalOcean, Hetzner...).
- **Tên miền:** Mua tên miền (ví dụ `duaduashop.com`) và trỏ bản ghi DNS:
  - Type `A`, Host `@`, Value `<IP_VPS>`
  - *(Tùy chọn)* Type `A`, Host `www`, Value `<IP_VPS>`

---

## 2. Cài đặt Docker & Tường lửa trên VPS

SSH vào VPS (`ssh root@<IP_VPS>`), sau đó chạy:

```bash
# Cập nhật hệ thống và cài Docker Engine + Compose plugin
sudo apt update && sudo apt upgrade -y
curl -fsSL https://get.docker.com | sudo sh

# Cấu hình tường lửa: chỉ mở SSH (22), HTTP (80), HTTPS (443)
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw enable
```

> Lưu ý bảo mật: `docker-compose.prod.yml` **không mở** cổng MongoDB (`27017`), Backend (`4000`) hay `mongo-express` (`8081`) ra Internet — toàn bộ lưu lượng đi qua **Caddy (80/443)**.

---

## 3. Tải code & cấu hình biến môi trường

```bash
git clone https://github.com/vucuong259/duaduashop.git
cd duaduashop
cp .env.prod.example .env.prod
```

Tạo `JWT_SECRET` ngẫu nhiên:
```bash
openssl rand -hex 32
```

Mở `.env.prod` (`nano .env.prod`) và điền các giá trị thật:
- `DOMAIN`: Tên miền đã trỏ về VPS (ví dụ `duaduashop.com`). Nếu chưa trỏ tên miền và muốn thử bằng IP VPS trước, tạm đặt `DOMAIN=:80`.
- `JWT_SECRET`: Dán chuỗi vừa tạo ở trên.
- `MONGO_INITDB_ROOT_USERNAME` / `MONGO_INITDB_ROOT_PASSWORD`: Tài khoản & mật khẩu mạnh cho MongoDB.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD`: Tài khoản quản trị web được tạo lần đầu.

---

## 4. Khởi chạy hệ thống Production

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

Kiểm tra trạng thái các container:
```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f caddy
```

Sau khi Caddy cấp SSL xong, truy cập:
- **Cửa hàng:** `https://duaduashop.com`
- **Trang Quản trị:** `https://duaduashop.com/admin`

### Cập nhật phiên bản mới sau này
```bash
git pull origin main
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

---

## 5. Sao lưu tự động MongoDB hằng ngày

Cấp quyền chạy script sao lưu:
```bash
chmod +x scripts/backup-mongo.sh
./scripts/backup-mongo.sh
```

Đặt lịch chạy tự động lúc **02:00 sáng mỗi ngày** bằng `crontab -e`:
```cron
0 2 * * * /root/duaduashop/scripts/backup-mongo.sh >> /var/log/duaduashop-backup.log 2>&1
```
*(Thay `/root/duaduashop` bằng đường dẫn thư mục chứa code trên VPS của bạn.)*

---

## 6. Nâng cấp tiếp theo khi vận hành bán hàng thật

- **Thanh toán tự động:** Tích hợp VietQR (SePay / Casso) hoặc cổng VNPay / MoMo.
- **Vận chuyển:** Kết nối API GHN / GHTK / Viettel Post để tính phí ship theo địa chỉ và tạo vận đơn.
- **Lưu trữ ảnh:** Upload ảnh sản phẩm lên Cloudflare R2 / AWS S3 thay vì dán link ngoài.
- **Thông báo đơn hàng:** Gửi email xác nhận đơn (Resend / SMTP) hoặc thông báo qua Telegram Bot cho chủ shop khi có đơn mới.

---

## 7. Tự động hóa Build & Deploy khi tạo Tag (CI/CD — Không cần SSH thủ công)

Workflow [.github/workflows/deploy-production.yml](.github/workflows/deploy-production.yml) đã được cấu hình sẵn. Mỗi khi bạn đẩy tag dạng `v*` (ví dụ `v1.0.1`) hoặc bấm chạy tay trên GitHub Actions:
1. Tự động chạy `npm run build` kiểm tra lỗi TypeScript cho cả Backend & Frontend.
2. Build Docker image và đẩy lên **GitHub Container Registry (`ghcr.io`)** (VPS không tốn RAM để build lại).
3. Tự động **merge** commit của tag đó vào nhánh **`production`** trên GitHub.
4. Tự động kết nối SSH vào VPS, đồng bộ code nhánh `production`, tải image mới và khởi động lại container mà giữ nguyên `.env.prod` + dữ liệu MongoDB.

### Thiết lập 1 lần duy nhất

#### Bước A: Tạo SSH Key riêng cho GitHub Actions trên VPS
Chạy trên VPS:
```bash
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/github_deploy -N ""
cat ~/.ssh/github_deploy.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
cat ~/.ssh/github_deploy
```
*(Copy toàn bộ nội dung từ `-----BEGIN OPENSSH PRIVATE KEY-----` đến `-----END OPENSSH PRIVATE KEY-----`.)*

#### Bước B: Thêm Secrets trên GitHub Repository
Vào repo GitHub của bạn → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, thêm các secret sau:

| Tên Secret | Giá trị |
| :--- | :--- |
| `VPS_HOST` | IP VPS của bạn (ví dụ `116.118.6.156`) |
| `VPS_USER` | `root` (hoặc user chạy Docker trên VPS) |
| `VPS_SSH_KEY` | Private key vừa copy ở Bước A |
| `VPS_APP_DIR` | Đường dẫn thư mục dự án trên VPS (ví dụ `/root/duaduashop`) |
| `VPS_PORT` | *(Tùy chọn)* Cổng SSH, mặc định `22` |

### Cách phát hành phiên bản mới hằng ngày

Sau khi đã commit code mới, bạn chỉ cần chạy 1 lệnh ở máy Mac:
```bash
./scripts/release.sh v1.0.1
```
*(Hoặc tạo Release/Tag `v1.0.1` trực tiếp trên giao diện GitHub.)* GitHub Actions sẽ tự động lo toàn bộ quá trình build, merge nhánh `production` và cập nhật website đang chạy!
