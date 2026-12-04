const { pool } = require('../src/config/db');

const SEEDS = [
  [
    52,
    'has_room',
    'Mình tìm 1 bạn nữ ở ghép phòng full đồ gần Cầu Giấy',
    'Ngõ 68 Cầu Giấy, Quận Cầu Giấy, Hà Nội',
    1450000,
    'female',
    'Phòng mình hiện có 2 bạn sinh viên năm 2, phòng rộng 32m² có điều hòa, nóng lạnh, máy giặt, ban công thoáng. Cần tìm thêm 1 bạn nữ gọn gàng, hòa đồng chuyển vào ở luôn ạ.',
    '0984093639',
    'https://zalo.me/0984093639',
    1,
  ],
  [
    53,
    'has_room',
    'Tìm 1 bạn nam ở ghép chung cư mini Đống Đa giá sinh viên',
    'Khâm Thiên, Quận Đống Đa, Hà Nội',
    1650000,
    'male',
    'Phòng 28m² sạch sẽ, giờ giấc tự do, khóa vân tay, chỗ để xe tầng 1 miễn phí. Mình đi làm văn phòng, ít nấu ăn, cần tìm bạn nam ngăn nắp, không hút thuốc trong phòng.',
    '0949349722',
    'https://zalo.me/0949349722',
    2,
  ],
  [
    54,
    'seeking_room',
    'Nam sinh viên năm 3 tìm phòng ở ghép khu vực Bách - Kinh - Xây',
    'Quận Hai Bà Trưng, Hà Nội',
    1500000,
    'male',
    'Mình là sinh viên năm 3, tính tình thoải mái, sạch sẽ, không ồn ào về đêm. Muốn tìm 1 bạn hoặc nhóm đã có phòng gần khu Bách Khoa - Kinh Tế, ngân sách khoảng 1.5 triệu/tháng đã gồm dịch vụ.',
    '0994374605',
    'https://zalo.me/0994374605',
    3,
  ],
  [
    55,
    'has_room',
    'Cần tìm 1 bạn nữ ở ghép căn hộ gác lửng Bình Thạnh',
    'Đường D2, Quận Bình Thạnh, TP.HCM',
    1800000,
    'female',
    'Phòng mới xây, có gác lửng rộng, kệ bếp, tủ lạnh riêng và máy giặt chung miễn phí. Đi bộ ra bến xe buýt 3 phút, rất tiện đi học đi làm.',
    '0993016315',
    'https://zalo.me/0993016315',
    4,
  ],
  [
    56,
    'seeking_room',
    'Mình tìm bạn nữ cùng đi thuê phòng 2 ngủ khu vực Mỹ Đình',
    'Quận Nam Từ Liêm, Hà Nội',
    2000000,
    'female',
    'Mình mới đi làm gần Keangnam, muốn tìm 1 bạn nữ hợp tính cùng tìm căn 1N1K hoặc phòng rộng tầm 4 triệu chia đôi cho tiết kiệm. Có thể dọn vào đầu tháng tới.',
    '0958537831',
    'https://zalo.me/0958537831',
    5,
  ],
  [
    57,
    'has_room',
    'Tìm 1 bạn nữ ở ghép phòng có ban công siêu thoáng Quận 7',
    'Nguyễn Thị Thập, Quận 7, TP.HCM',
    1550000,
    'female',
    'Phòng 30m² lầu 3 có thang máy, camera an ninh 24/7, khu dân cư yên tĩnh. Mình đang ở 1 mình nên cần tìm thêm 1 bạn nữ thân thiện chia tiền phòng.',
    '0987490893',
    'https://zalo.me/0987490893',
    6,
  ],
  [
    58,
    'seeking_room',
    'Tìm chỗ ở ghép gấp khu vực Hà Đông gần tuyến tàu trên cao',
    'Quận Hà Đông, Hà Nội',
    1300000,
    'any',
    'Mình đang thực tập gần ga Văn Quán, cần tìm phòng ở ghép ngay trong tuần này. Ưu tiên phòng có điều hòa, chỗ để xe an toàn và giờ giấc linh hoạt.',
    '0935808537',
    'https://zalo.me/0935808537',
    8,
  ],
  [
    59,
    'has_room',
    'Phòng rộng 35m² Gò Vấp cần thêm 1 bạn nam ở ghép',
    'Phan Văn Trị, Quận Gò Vấp, TP.HCM',
    1350000,
    'male',
    'Nhà nguyên căn chia phòng rộng rãi, có sân thượng phơi đồ, bếp nấu ăn thoải mái. Điện nước giá nhà nước, hàng xóm văn minh.',
    '0919335534',
    'https://zalo.me/0919335534',
    9,
  ],
  [
    60,
    'has_room',
    'Tìm bạn ở ghép phòng studio đẹp gần biển Hải Châu',
    'Hải Châu, Quận Hải Châu, Đà Nẵng',
    1600000,
    'any',
    'Phòng studio đầy đủ giường nệm, tủ quần áo, điều hòa, nóng lạnh. View thoáng mát, gần chợ và siêu thị, có thể dọn vào ở ngay.',
    '0916150444',
    'https://zalo.me/0916150444',
    11,
  ],
  [
    61,
    'seeking_room',
    'Nữ sinh viên năm nhất tìm bạn nữ ở ghép khu vực Cầu Giấy',
    'Quận Cầu Giấy, Hà Nội',
    1400000,
    'female',
    'Mình học năm nhất nên muốn tìm chị/bạn nữ hiền lành, sống ngăn nắp để ở ghép cho vui và tiết kiệm. Mình nấu ăn khá ổn và hay dọn dẹp.',
    '0998753260',
    'https://zalo.me/0998753260',
    12,
  ],
  [
    62,
    'has_room',
    'Cần 1 bạn nam ở ghép phòng mới tinh gần ĐH Bách Khoa Đà Nẵng',
    'Liên Chiểu, Quận Liên Chiểu, Đà Nẵng',
    1100000,
    'male',
    'Phòng 26m² mới sơn sửa, wifi tốc độ cao, chỗ để xe rộng rãi, không chung chủ. Hiện có 1 mình mình ở nên rất thoáng.',
    '0940587988',
    'https://zalo.me/0940587988',
    14,
  ],
  [
    63,
    'seeking_room',
    'Tìm bạn ở ghép khu vực Quận 10 gần các trường ĐH',
    'Quận 10, TP.HCM',
    1750000,
    'female',
    'Mình cần tìm phòng ở ghép gần Sư Vạn Hạnh, có máy lạnh và chỗ nấu ăn. Sẵn sàng xem phòng vào buổi tối các ngày trong tuần.',
    '0948840994',
    'https://zalo.me/0948840994',
    15,
  ],
];

const seedRoommates = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS roommate_posts (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        post_type VARCHAR(20) NOT NULL CHECK (post_type IN ('has_room', 'seeking_room')),
        title VARCHAR(200) NOT NULL,
        location VARCHAR(255) NOT NULL,
        price NUMERIC(12, 0) NOT NULL CHECK (price > 0),
        gender_preference VARCHAR(20) NOT NULL DEFAULT 'any' CHECK (gender_preference IN ('any', 'male', 'female')),
        description TEXT NOT NULL,
        contact_phone VARCHAR(20) NOT NULL,
        zalo_link VARCHAR(150),
        image_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const existing = await pool.query('SELECT COUNT(*)::int AS cnt FROM roommate_posts');
    if (existing.rows[0].cnt === 0) {
      for (const item of SEEDS) {
        await pool.query(
          `INSERT INTO roommate_posts (
             user_id, post_type, title, location, price, gender_preference, description, contact_phone, zalo_link, created_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW() - ($10 || ' days')::interval)`,
          item
        );
      }
      console.log(`[SEED] Đã tạo bảng roommate_posts và nạp ${SEEDS.length} tin tìm bạn ở ghép.`);
    } else {
      console.log(`[SEED] Bảng roommate_posts đã có sẵn ${existing.rows[0].cnt} tin.`);
    }
  } catch (err) {
    console.error('[SEED] Lỗi:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

seedRoommates();
