import bcrypt from 'bcryptjs';
import { ProductModel } from '../models/Product';
import { UserModel } from '../models/User';
import { UserRole } from '../types';

const SEED_PRODUCTS = [
  {
    name: 'Tai nghe Bluetooth ANC Pro',
    slug: 'tai-nghe-bluetooth-anc-pro',
    description:
      'Tai nghe chụp tai chống ồn chủ động thế hệ mới, thời lượng pin lên đến 40 giờ, âm thanh Hi-Res sống động và đệm tai êm ái.',
    price: 1890000,
    originalPrice: 2390000,
    category: 'Điện tử',
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    stock: 24,
    rating: 4.8,
    reviewCount: 126,
    featured: true,
  },
  {
    name: 'Bàn phím cơ không dây 75%',
    slug: 'ban-phim-co-khong-day-75',
    description:
      'Layout gọn gàng 75%, hỗ trợ 3 chế độ kết nối (Bluetooth, 2.4GHz, USB-C), switch Linear gõ êm và LED RGB tùy chỉnh.',
    price: 1450000,
    originalPrice: 1750000,
    category: 'Điện tử',
    imageUrl:
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
    stock: 15,
    rating: 4.9,
    reviewCount: 84,
    featured: true,
  },
  {
    name: 'Đồng hồ thông minh Sport Fit',
    slug: 'dong-ho-thong-minh-sport-fit',
    description:
      'Màn hình AMOLED 1.43 inch sắc nét, đo nhịp tim, SpO2, theo dõi giấc ngủ và hơn 100 chế độ luyện tập thể thao, kháng nước 5ATM.',
    price: 2150000,
    originalPrice: 2590000,
    category: 'Phụ kiện',
    imageUrl:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    stock: 18,
    rating: 4.7,
    reviewCount: 63,
    featured: true,
  },
  {
    name: 'Balo Laptop Minimalist 15.6 inch',
    slug: 'balo-laptop-minimalist',
    description:
      'Chất liệu vải Polyester trượt nước cao cấp, ngăn chống sốc riêng cho laptop 15.6 inch, nhiều ngăn phụ tiện lợi cho đi làm và du lịch.',
    price: 690000,
    originalPrice: 850000,
    category: 'Thời trang',
    imageUrl:
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
    stock: 32,
    rating: 4.6,
    reviewCount: 49,
    featured: false,
  },
  {
    name: 'Giày chạy bộ Urban Runner',
    slug: 'giay-chay-bo-urban-runner',
    description:
      'Đế đệm EVA siêu nhẹ đàn hồi tốt, thân giày lưới thoáng khí ôm chân, phù hợp chạy bộ hằng ngày và di chuyển năng động.',
    price: 1290000,
    originalPrice: 1590000,
    category: 'Thời trang',
    imageUrl:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    stock: 20,
    rating: 4.8,
    reviewCount: 112,
    featured: true,
  },
  {
    name: 'Đèn bàn học LED chống cận',
    slug: 'den-ban-hoc-led-chong-can',
    description:
      'Ánh sáng tự nhiên không nhấp nháy, 3 chế độ màu và điều chỉnh độ sáng cảm ứng, cổ đèn gập linh hoạt tiết kiệm diện tích.',
    price: 490000,
    originalPrice: 620000,
    category: 'Gia dụng',
    imageUrl:
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80',
    stock: 40,
    rating: 4.5,
    reviewCount: 37,
    featured: false,
  },
  {
    name: 'Bình giữ nhiệt Inox 304 750ml',
    slug: 'binh-giu-nhiet-inox-750ml',
    description:
      'Giữ nóng đến 12 giờ và giữ lạnh 24 giờ, ruột bình Inox 304 an toàn sức khỏe, lớp sơn nhám chống trơn trượt.',
    price: 320000,
    category: 'Gia dụng',
    imageUrl:
      'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80',
    stock: 55,
    rating: 4.7,
    reviewCount: 91,
    featured: false,
  },
  {
    name: 'Kính mát Polarized Classic',
    slug: 'kinh-mat-polarized-classic',
    description:
      'Tròng kính phân cực chống tia UV400 giúp giảm chói khi lái xe và hoạt động ngoài trời, gọng nhẹ bền bỉ.',
    price: 540000,
    originalPrice: 680000,
    category: 'Phụ kiện',
    imageUrl:
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
    stock: 28,
    rating: 4.6,
    reviewCount: 44,
    featured: false,
  },
];

export async function seedDatabase(): Promise<void> {
  const userCount = await UserModel.countDocuments();
  if (userCount === 0) {
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@duaduashop.vn').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    const usersToSeed: {
      name: string;
      email: string;
      passwordHash: string;
      role: UserRole;
    }[] = [
      {
        name: 'Quản trị viên',
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 10),
        role: 'admin',
      },
    ];

    if (process.env.NODE_ENV !== 'production') {
      usersToSeed.push({
        name: 'Nguyễn Minh Anh',
        email: 'customer@duaduashop.vn',
        passwordHash: await bcrypt.hash('customer123', 10),
        role: 'customer',
      });
    }

    await UserModel.insertMany(usersToSeed);
    console.log(`Seeded initial users (${adminEmail}) into MongoDB.`);
  }

  const productCount = await ProductModel.countDocuments();
  if (productCount === 0) {
    await ProductModel.insertMany(SEED_PRODUCTS);
    console.log(`Seeded ${SEED_PRODUCTS.length} sample products into MongoDB.`);
  }
}
