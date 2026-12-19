/* ==========================================================================
   NỘI DUNG TRANG WEB MỪNG HAHA TRÒN 5 THÁNG
   --------------------------------------------------------------------------
   Đây là FILE DUY NHẤT bạn cần sửa khi muốn đổi chữ, thêm ảnh, thêm video
   hoặc cập nhật số Zalo. Không cần chỉnh sửa index.html hay style.css.

   Lưu ý khi thêm ảnh:
   - Đặt ảnh vào thư mục assets/photos/month-0/ đến assets/photos/month-5/
   - Tên file nên viết không dấu, ví dụ: "01.jpg", "02.jpg"
   - Có thể ghi tên file dạng chuỗi ("01.jpg") hoặc kèm chú thích:
     { file: "01.jpg", caption: "Chú thích ngắn cho bức ảnh" }
   ========================================================================== */

const CONFIG = {
  /* 1. THÔNG TIN CHUNG & THẺ CHIA SẺ (ZALO / FACEBOOK)
     → Sửa tiêu đề, mô tả khi gửi link cho gia đình tại đây */
  meta: {
    pageTitle: "Haha tròn 5 tháng tuổi · 11.12.2026",
    ogTitle: "Haha tròn 5 tháng tuổi · 11.12.2026",
    ogDescription:
      "Trang kỷ niệm bé Phạm Nhật Duy (Haha) tròn 5 tháng tuổi — lá thư nhỏ, ảnh kỷ niệm 0–5 tháng và lời chúc từ gia đình.",
    ogImage: "https://hahaduynhat.github.io/assets/photos/cover.jpg",
  },

  /* 2. BÌA THƯ (PHẦN ĐẦU TRANG)
     → Sửa thông tin bé và đường dẫn ảnh bìa tại đây */
  baby: {
    nickname: "Haha",
    fullName: "Phạm Nhật Duy",
    badge: "Kỷ niệm gia đình",
    birthDate: "11/07/2026",
    milestoneLine: "Tròn 5 tháng tuổi · 11.12.2026",
    // Đặt ảnh bìa tại assets/photos/cover.jpg (nếu chưa có file, trang tự hiện thẻ chờ dễ thương)
    coverPhoto: "assets/photos/cover.jpg",
    // Bộ ảnh bìa chuyển hóa AI phong cách Studio Ghibli riêng biệt 100% cho 1 ngày bình thường & cả 14 lễ hội
    ghibliCovers: {
      daily: "assets/photos/cover-ghibli-daily.jpg",
      winter: "assets/photos/cover-ghibli-winter.jpg",
      newyear: "assets/photos/cover-ghibli-newyear.jpg",
      spring: "assets/photos/cover-ghibli-spring.jpg",
      womensday: "assets/photos/cover-ghibli-womensday.jpg",
      hungkings: "assets/photos/cover-ghibli-hungkings.jpg",
      liberation: "assets/photos/cover-ghibli-liberation.jpg",
      summer: "assets/photos/cover-ghibli-summer.jpg",
      gratitude: "assets/photos/cover-ghibli-gratitude.jpg",
      national: "assets/photos/cover-ghibli-vietnam.jpg",
      autumn: "assets/photos/cover-ghibli-autumn.jpg",
      vnwomen: "assets/photos/cover-ghibli-vnwomen.jpg",
      halloween: "assets/photos/cover-ghibli-halloween.jpg",
      teachersday: "assets/photos/cover-ghibli-teachersday.jpg",
      culture: "assets/photos/cover-ghibli-culture.jpg",
    },
    heroBgPhoto: "assets/photos/hero-bg.jpg",
    coverCaption: "Chào ông bà và cả nhà, con là Haha đây ạ!",
    // Đặt file ghi âm tiếng cười/bi bô thật của bé tại assets/audio/haha-laugh.mp3
    laughAudio: "assets/audio/haha-laugh.mp3",
    laughButtonText: "Nghe tiếng Haha cười",
    ctaText: "Mở bức thư",
  },

  /* 3. LÁ THƯ CỦA BỐ MẸ
     → Sửa lời chào, từng đoạn thư và chữ ký tại đây */
  letter: {
    eyebrow: "Lá thư nhỏ",
    title: "Gửi Haha của bố mẹ",
    greeting: "Haha thương yêu!",
    paragraphs: [
      "Mới ngày nào con còn bé xíu trong vòng tay bố mẹ, vậy mà hôm nay con đã tròn 5 tháng tuổi rồi. Năm tháng trôi qua thật nhanh, mỗi ngày bên con đều đầy ắp tiếng cười và những điều mới mẻ.",
      "Bố mẹ làm trang nhỏ này để lưu lại vài khoảnh khắc đáng nhớ của con từ những ngày đầu tiên, cũng để ông bà và cả nhà có thể mở điện thoại ra ngắm con bất cứ lúc nào.",
      "Cảm ơn con đã đến bên gia đình mình. Chúc chàng trai nhỏ của bố mẹ luôn mạnh khỏe, ăn ngoan, ngủ yên và lớn lên thật bình an trong vòng tay yêu thương của cả nhà.",
    ],
    signature: "bố Thái mẹ Ngọc",
    dateLine: "Ngày 11 tháng 12 năm 2026",
  },

  /* 4. DÒNG THỜI GIAN 0–5 THÁNG (6 CHƯƠNG)
     → Sửa tiêu đề chung ở mục timeline, và sửa từng chương tháng trong mảng months bên dưới.
     → Thêm tên file ảnh vào mảng photos: [] của mỗi tháng.
     Ví dụ:
     photos: [
       { file: "01.jpg", caption: "Buổi sáng ở nhà" },
       "02.jpg" // nếu không cần chú thích nhỏ dưới ảnh
     ] */
  timeline: {
    eyebrow: "Hành trình 0–5 tháng",
    title: "Từng tháng bên con",
    subtitle: "Bấm vào từng bức ảnh để xem lớn hơn và đọc tâm sự của con nha.",
    emptyPhotoText: "Ảnh sắp được thêm",
    emptyPhotoHint: "Bố mẹ đang chọn những khoảnh khắc đẹp nhất của tháng này.",
  },

  months: [
    {
      id: "month-0",
      monthNumber: "1",
      badge: "Tháng 1",
      title: "Tháng đầu tiên — Chào đời",
      caption: "Những ngày đầu tiên con đến với thế giới và làm quen với mái nhà nhỏ.",
      theme: "peach",
      folder: "assets/photos/month-1/",
      photos: [
        { file: "m1-01.jpg", caption: "Những ngày đầu thật bé bỏng" },
        { file: "m1-02.jpg", caption: "Giấc ngủ êm đềm của Haha" },
        { file: "m1-03.jpg", caption: "Khoảnh khắc đáng yêu tháng 1" },
        { file: "m1-04.jpg", caption: "Bình yên bên gia đình nhỏ" },
        { file: "m1-05.jpg", caption: "Thiên thần nhỏ của bố mẹ" },
        { file: "m1-06.jpg", caption: "Kỷ niệm tháng đầu tiên" },
      ],
    },
    {
      id: "month-1",
      monthNumber: "2",
      badge: "Tháng 2",
      title: "Tháng thứ 2 — Những nụ cười đầu",
      caption: "Cả nhà cùng lưu giữ những khoảnh khắc dịu dàng của tháng thứ hai.",
      theme: "sage",
      folder: "assets/photos/month-2/",
      photos: [
        { file: "m2-01.jpg", caption: "Ánh mắt tròn xoe tháng thứ 2" },
        { file: "m2-02.jpg", caption: "Cả nhà tan chảy với nụ cười này" },
        { file: "m2-03.jpg", caption: "Giấc ngủ dang tay siêu cưng tháng 2", thumbPos: "52% 45%" },
      ],
    },
    {
      id: "month-2",
      monthNumber: "3",
      badge: "Tháng 3",
      title: "Tháng thứ 3 — Biết hóng chuyện",
      caption: "Thêm nhiều khung hình đáng nhớ mỗi khi con trò chuyện cùng ông bà, bố mẹ.",
      theme: "sky",
      folder: "assets/photos/month-3/",
      photos: [
        { file: "att.qBuJas9rSQxyRpsgHjCUEiAeqENYGYUlvIZr7S8NnNw.jpg", caption: "Biết hóng chuyện cùng cả nhà" },
        { file: "m3-01.jpg", caption: "Haha chăm chú nghe cả nhà kể chuyện" },
        { file: "m3-02.jpg", caption: "Gương mặt sáng bừng mỗi sáng" },
        { file: "m3-03.jpg", caption: "Khoảnh khắc vui vẻ tháng thứ 3" },
        { file: "m3-04.jpg", caption: "Đáng yêu từng góc nhìn" },
        { file: "IMG_3798.jpg", caption: "Khoảnh khắc đáng yêu của con" },
        { file: "att.IW8CvlJKFBTDCU2LpE_de7hSIs4ajnaG17WYe5adIoA.jpg", caption: "Nụ cười tươi rói tháng thứ 3" },
        { file: "att.rPj7r1Dr4SgLmHzfoWXtdho01SBGKThN7i5bYOrohAQ.jpg", caption: "Ánh mắt lém lỉnh đáng yêu" },
        { file: "01.jpg", caption: "Haha cứng cáp hơn mỗi ngày" },
      ],
    },
    {
      id: "month-3",
      monthNumber: "4",
      badge: "Tháng 4",
      title: "Tháng thứ 4 — Lẫy và phun mưa",
      caption: "Những buổi chơi vui vẻ và tinh nghịch hơn từng ngày của Haha.",
      theme: "butter",
      folder: "assets/photos/month-4/",
      photos: [
        { file: "m4-01.jpg", caption: "Haha chơi ngoan tháng thứ 4" },
        { file: "m4-02.jpg", caption: "Biểu cảm siêu cưng của con" },
        { file: "m4-03.jpg", caption: "Mỗi ngày một lớn khôn hơn" },
      ],
    },
    {
      id: "month-4",
      monthNumber: "5",
      badge: "Tháng 5",
      isComingSoon: true,
      title: "Tháng thứ 5 — Cứng cáp hơn mỗi ngày",
      caption: "Bí mật nhỏ của tháng thứ 5 đang được bố mẹ ấp ủ...",
      theme: "lavender",
      folder: "assets/photos/month-5/",
      photos: [],
    },
    {
      id: "month-5",
      monthNumber: "5★",
      badge: "★ 11.12.2026 · Đặc biệt",
      isSpecial: true,
      title: "Ngày tròn 5 tháng",
      caption: "Chương đặc biệt lưu giữ bộ ảnh mừng Haha tròn 5 tháng tuổi.",
      theme: "blush",
      folder: "assets/photos/ngay tron 5 thang/",
      photos: [
        { file: "ong-chau.jpg", caption: "Hai ông cháu cười tươi rạng rỡ", thumbZoom: 1.72, thumbPos: "54% 52%" },
        { file: "gd-01.jpg", caption: "Haha ngoan ngoãn trong vòng tay bà", thumbPos: "52% 42%" },
        { file: "gd-02.jpg", caption: "Hai mẹ con cùng tạo dáng cực cưng", thumbPos: "50% 42%" },
        { file: "gd-03.jpg", caption: "Bình yên trong vòng tay bà nội", thumbPos: "50% 34%" },
        { file: "gd-04.jpg", caption: "Hai bố con biểu cảm quá đáng yêu", thumbPos: "54% 32%" },
        { file: "gd-05.jpg", caption: "Cả nhà mừng sinh nhật bố cùng Haha", thumbPos: "50% 44%" },
        { file: "gd-06.jpg", caption: "Ba ông cháu rạng rỡ bên bánh kem", thumbPos: "48% 36%" },
        { file: "gd-07.jpg", caption: "Ánh mắt hai mẹ con dịu dàng quá", thumbPos: "50% 42%" },
        { file: "gd-08.jpg", caption: "Mẹ ôm Haha thật chặt yên tâm nhé", thumbPos: "48% 32%" },
        { file: "gd-09.jpg", caption: "Giấc ngủ bình yên trên ngực bố", thumbPos: "46% 38%" },
      ],
    },
  ],

  /* 5. KHOẢNH KHẮC CHUYỂN ĐỘNG (TỐI ĐA 3 VIDEO NGẮN)
     → Đặt file video trong thư mục assets/videos/ và điền vào danh sách items dưới đây.
     Ví dụ:
     items: [
       {
         file: "clip-01.mp4",
         poster: "assets/videos/clip-01.jpg",
         caption: "Haha cười khúc khích buổi sáng"
       }
     ] */
  videos: {
    eyebrow: "Khoảnh khắc chuyển động",
    title: "Vài thước phim nhỏ của con",
    subtitle: "Bấm vào nút phát để xem và nghe tiếng nhé.",
    folder: "assets/videos/",
    emptyText: "Video sắp được thêm",
    emptyHint: "Bố mẹ sẽ sớm cập nhật vài đoạn phim ngắn đáng yêu của Haha.",
    items: [
      {
        file: "clip-01.mp4",
        poster: "assets/videos/clip-01.jpg",
        caption: "Khoảnh khắc vui vẻ của Haha",
      },
      {
        file: "clip-02.mp4",
        poster: "assets/videos/clip-02.jpg",
        caption: "Haha chơi ngoan ở nhà",
      },
      {
        file: "clip-03.mp4",
        poster: "assets/videos/clip-03.jpg",
        caption: "Một ngày bình yên bên con",
      },
      {
        file: "clip-04.mp4",
        poster: "assets/videos/clip-04.jpg",
        caption: "Thước phim đáng yêu tháng thứ 4",
      },
      {
        file: "clip-05.mp4",
        poster: "assets/videos/clip-05.jpg",
        caption: "Haha cười khúc khích giòn tan",
      },
      {
        file: "clip-06.mp4",
        poster: "assets/videos/clip-06.jpg",
        caption: "Niềm vui nhỏ mỗi ngày bên con",
      },
    ],
  },

  /* 6. NĂM ĐIỀU BỐ MẸ YÊU Ở CON
     → Sửa tiêu đề và mô tả ngắn cho 5 thẻ tại đây */
  loves: {
    eyebrow: "Góc yêu thương",
    title: "5 điều bố mẹ yêu ở con",
    items: [
      {
        icon: "smile",
        title: "Nụ cười làm sáng cả căn phòng",
        description: "Chỉ cần thấy con nhoẻn miệng cười là mọi mệt mỏi trong ngày đều tan biến.",
      },
      {
        icon: "eye",
        title: "Ánh mắt tròn xoe tò mò",
        description: "Con luôn chăm chú nhìn theo mọi người và những điều mới lạ quanh mình.",
      },
      {
        icon: "chat",
        title: "Tiếng bi bô gọi chuyện",
        description: "Những âm thanh nho nhỏ của con khiến cả nhà lúc nào cũng rộn ràng tiếng cười.",
      },
      {
        icon: "moon",
        title: "Dáng ngủ bình yên",
        description: "Khoảnh khắc con ngủ ngoan trong vòng tay luôn là phút giây êm đềm nhất.",
      },
      {
        icon: "heart",
        title: "Sự ấm áp con mang tới cho cả nhà",
        description: "Từ ngày có con, ông bà và bố mẹ có thêm thật nhiều niềm vui để mong chờ mỗi ngày.",
      },
    ],
  },

  /* 7. LỜI CHÚC CỦA GIA ĐÌNH & NÚT ZALO
     → Sửa danh sách lời chúc và điền số điện thoại Zalo (zaloPhone) tại đây.
     → Nếu để trống "" thì nút sẽ hiện trạng thái "Sắp mở" và không báo lỗi. */
  wishes: {
    eyebrow: "Lời chúc yêu thương",
    title: "Lời chúc của gia đình",
    subtitle: "Những lời nhắn ấm áp cả nhà gửi tặng Haha nhân ngày tròn 5 tháng.",
    items: [
      {
        author: "Ông bà nội",
        bgPhoto: "assets/photos/ngay tron 5 thang/02.jpg",
        bgPosition: "center 32%",
        message: "Chúc cháu nội Haha hay ăn chóng lớn, luôn mạnh khỏe và cười thật tươi mỗi ngày nhé!",
      },
      {
        author: "Ông bà ngoại",
        bgPhoto: "assets/photos/ong-chau.jpg",
        bgPosition: "54% 44%",
        message: "Mừng cháu ngoại tròn 5 tháng tuổi. Ông bà chúc con bình an, ngoan ngoãn và luôn vui vẻ.",
      },
      {
        author: "Bố mẹ của Haha",
        message: "Chúc con trai nhỏ của bố mẹ mỗi tháng thêm khỏe mạnh, luôn giữ nét hồn nhiên đáng yêu này nhé.",
      },
    ],
    ctaText: "Ông bà và cô chú muốn gửi thêm lời chúc cho Haha?",
    ctaButtonText: "Gửi lời chúc cho Haha",
    ctaSoonText: "Gửi lời chúc cho Haha · Sắp mở",
    // Dán link Web App Google Apps Script vào đây để đồng bộ bình luận giữa mọi điện thoại
    // (Xem hướng dẫn 2 phút trong file HUONG-DAN-DONG-BO-BINH-LUAN.md)
    commentApiUrl: "https://script.google.com/macros/s/AKfycbzsJggyQw9sox2fOvDnGvRhttYqduBqrxU-DFt2YgwCaAARFmM3CnJqEDPR46G7Z4Ju3g/exec",
    // Điền số điện thoại Zalo thật (ví dụ: "0912345678"), hoặc để trống "" nếu chưa mở
    zaloPhone: "033****191",
  },

  /* 7.5. TÀI KHOẢN CÁ NHÂN, QUYỀN OWNER ADMIN & CỔNG VIDEO DRIVE KHÔNG GIỚI HẠN
     → Dán googleClientId / facebookAppId chính chủ (OAuth 2.0) để khách đăng nhập an toàn tuyệt đối không lộ mật khẩu.
     → Dán link Google Form Upload (gắn Drive của vanthaiphammm@gmail.com) để nhận video 4K/dài không giới hạn dung lượng. */
  auth: {
    ownerEmail: "vanthaiphammm@gmail.com",
    googleClientId: "893421058263-e6elp5fsvltlasjkp2k0jdd3ivh048id.apps.googleusercontent.com",
    facebookAppId: "1717709393243586",
    largeVideoDriveFormUrl: "",
  },

  /* 8. TRÒ CHƠI NHỎ: GHÉP MẢNH KỶ NIỆM 3x3
     → Đổi ảnh xếp hình và lời nhắn bí mật sau khi xếp xong tại đây */
  puzzle: {
    title: "Ghép mảnh kỷ niệm của Haha",
    subtitle: "Chạm hoặc vuốt các mảnh ảnh để xếp thành bức hình hoàn chỉnh và mở khóa bất ngờ nhé!",
    image: "assets/photos/ngay tron 5 thang/02.jpg",
    secretBadge: "✦ Chứng nhận kỷ niệm · 11.12.2026 ✦",
    secretTitle: "Hoàng tử nhỏ Haha tròn 5 tháng tuổi",
    secretMessage:
      "Cảm ơn ông bà và cả nhà đã kiên nhẫn ghép trọn khoảnh khắc đáng yêu này. Chúc gia đình mình một mùa Giáng Sinh an lành, ấm áp và thật nhiều tiếng cười bên Haha!",
  },

  /* 9. KẾT TRANG & BỘ ĐẾM NGƯỢC TÁI SỬ DỤNG CHO CÁC MỐC TIẾP THEO
     → Sau này sang tháng 7, 8 hay 1 tuổi chỉ cần đổi targetTitle và targetDate */
  closing: {
    // Ảnh kết trang (đôi bàn chân nhỏ trong vòng tay bố mẹ)
    familyPhoto: "assets/photos/family.jpg",
    familyPhotoAlt: "Bàn tay bố mẹ nâng niu đôi chân nhỏ của bé Haha",
    title: "Hẹn con ở tháng thứ 6",
    note: "Cảm ơn ông bà và cả nhà đã ghé thăm góc kỷ niệm nhỏ của Haha.",
    countdown: {
      label: "Đếm ngược tới cột mốc kế tiếp",
      targetTitle: "Haha tròn 6 tháng tuổi · 11.01.2027",
      targetDate: "2027-01-11T00:00:00+07:00",
      reachedText: "✦ Chào mừng Haha đã chạm tới cột mốc mới thật rực rỡ! ✦",
    },
    backToTopText: "Lên đầu trang",
  },

  /* 10. HỘP NHẠC & ĐỔI SẮC MÀU TRANG WEB THEO TỪNG CHỦ ĐỀ
     → Mặc định là nhạc không lời bình minh ấm áp (1 ngày bình thường), không để nhạc Giáng Sinh làm mặc định.
     → Toàn bộ nhạc ngày thường & nhạc game tuyển từ YouTube Audio Library (không lời, không giọng người). */
  playlist: [
    // --- 1 NGÀY BÌNH THƯỜNG (NHẠC KHÔNG LỜI BÌNH MINH · ẤM ÁP · TẠO ĐỘNG LỰC) ---
    {
      id: "daily-carefree",
      title: "Bình Minh Nhẹ Nhàng · Carefree 🌅",
      artist: "Kevin MacLeod · Không lời Acoustic (Audio Library)",
      youtubeId: "owrhKIN3Y90",
      themeId: "daily-dawn-gold",
      season: "daily",
      isDefault: true,
    },
    {
      id: "daily-morning-mood",
      title: "Ánh Nắng Bình Minh · Morning Mood ☀️",
      artist: "Edvard Grieg · Hòa tấu Sáng Sớm (Audio Library)",
      youtubeId: "rDdmG0drbJk",
      themeId: "daily-sky-breeze",
      season: "daily",
    },
    {
      id: "daily-morning-stroll",
      title: "Dạo Bước Ngày Mới · Morning Stroll 🌿",
      artist: "Josh Kirsch · Guitar & Piano Không lời (Audio Library)",
      youtubeId: "Jt5YsCsv9Sc",
      themeId: "daily-meadow-sage",
      season: "daily",
    },
    {
      id: "daily-spring-step",
      title: "Bước Chân Yêu Đời · Spring In My Step ✨",
      artist: "Silent Partner · Không lời Tươi Sáng (Audio Library)",
      youtubeId: "UpSWgWR6LBo",
      themeId: "daily-peach-bloom",
      season: "daily",
    },
    {
      id: "daily-daisy",
      title: "Sắc Hoa Đón Nắng · Daisy 🌼",
      artist: "Sakura Girl · Nhạc Không Lời Trong Trẻo (Audio Library)",
      youtubeId: "XdmAm2jFHI8",
      themeId: "daily-lavender-mist",
      season: "daily",
    },

    // --- MÙA GIÁNG SINH (25/12) ---
    {
      id: "default-bg",
      title: "Nhạc Giáng Sinh Dịu Êm ❄️",
      artist: "Bản gốc kỷ niệm nhà Haha",
      src: "assets/audio/bg-music.mp3",
      themeId: "nordic-pine",
      season: "winter",
    },
    {
      id: "all-i-want",
      title: "All I Want For Christmas Is You",
      artist: "Mariah Carey",
      youtubeId: "RmUWWVZw28E",
      themeId: "velvet-crimson",
      season: "winter",
    },
    {
      id: "mistletoe",
      title: "Mistletoe",
      artist: "Justin Bieber",
      youtubeId: "LUjn3RpkcKY",
      themeId: "frosty-midnight",
      season: "winter",
    },
    {
      id: "merry-christmas",
      title: "Merry Christmas",
      artist: "Ed Sheeran & Elton John",
      youtubeId: "Q_yuO8UNGmY",
      themeId: "cozy-cinnamon",
      season: "winter",
    },

    // --- TẾT NGUYÊN ĐÁN & MÙA XUÂN VIỆT NAM (11/01 – 31/03) ---
    {
      id: "ngay-tet-que-em",
      title: "Ngày Tết Quê Em 🌸",
      artist: "Gala Nhạc Việt · Nhạc Tết Xuân",
      youtubeId: "dAdf1yofqmg",
      themeId: "spring-tet",
      season: "spring",
    },
    {
      id: "happy-new-year",
      title: "Happy New Year ✨",
      artist: "ABBA · Chào Năm Mới",
      youtubeId: "3Uo0JAUWijM",
      themeId: "tet-golden-apricot",
      season: "spring",
    },

    // --- GIẢI PHÓNG MIỀN NAM 30/4 & QUỐC TẾ LAO ĐỘNG 1/5 ---
    {
      id: "nhu-co-bac",
      title: "Như Có Bác Trong Ngày Đại Thắng",
      artist: "Tốp ca Nhạc viện TP.HCM · 30/4",
      youtubeId: "KdW-JHLHpQQ",
      themeId: "victory-sunlight",
      season: "liberation",
    },

    // --- MÙA HÈ & QUỐC TẾ THIẾU NHI 1/6 ---
    {
      id: "trai-dat-nay",
      title: "Trái Đất Này Là Của Chúng Mình",
      artist: "Bảo An ft Phi Long · Thiếu Nhi 1/6",
      youtubeId: "iyAzlm8hS2w",
      themeId: "summer-breeze",
      season: "summer",
    },

    // --- QUỐC KHÁNH 2/9 ---
    {
      id: "viet-nam-oi",
      title: "Việt Nam Ơi 🇻🇳",
      artist: "Minh Beta · Quốc Khánh 2/9",
      youtubeId: "S5TtIKDrqAo",
      themeId: "vietnam-red",
      season: "national",
    },

    // --- TẾT DƯƠNG LỊCH 01/01 ---
    {
      id: "happy-new-year-abba",
      title: "Happy New Year 🎆",
      artist: "ABBA · Chào Năm Mới Rực Rỡ",
      youtubeId: "3Uo0JAUWijM",
      themeId: "newyear-gold",
      season: "newyear",
    },

    // --- QUỐC TẾ PHỤ NỮ 08/03 & PHỤ NỮ VIỆT NAM 20/10 ---
    {
      id: "nhat-ky-cua-me",
      title: "Nhật Ký Của Mẹ 💐",
      artist: "Hiền Thục · Official MV",
      youtubeId: "3Waf1Gy9d90",
      themeId: "rose-blossom",
      seasons: ["womensday", "vnwomen"],
    },
    {
      id: "bong-hong-tang-me-co",
      title: "Bông Hồng Tặng Mẹ & Cô 🌹",
      artist: "Nhạc Thiếu Nhi Tươi Vui",
      youtubeId: "EMIeXa-rtCI",
      themeId: "pastel-peony",
      seasons: ["womensday", "vnwomen", "teachersday"],
    },

    // --- GIỖ TỔ HÙNG VƯƠNG 10/3 ÂL ---
    {
      id: "hao-khi-viet-nam",
      title: "Hào Khí Việt Nam 🏛️",
      artist: "Phan Đinh Tùng · Tự Hào Lạc Hồng",
      youtubeId: "HK_3yHDzI0o",
      themeId: "lac-hong-crimson",
      seasons: ["hungkings", "liberation", "national"],
    },

    // --- HALLOWEEN ĐÁNG YÊU CHO BÉ (31/10) ---
    {
      id: "halloween-cute-dance",
      title: "Happy Halloween Magic 🎃",
      artist: "Super Simple Songs · Tươi Vui Cho Bé",
      youtubeId: "rHtq5GIIUV8",
      themeId: "halloween-magic",
      season: "halloween",
    },
    {
      id: "halloween-party-kids",
      title: "Trick or Treat Halloween 🍬",
      artist: "Giai Điệu Bí Ngô Rộn Ràng",
      youtubeId: "DPRaY5QWKIk",
      themeId: "candy-pumpkin",
      season: "halloween",
    },

    // --- NGÀY NHÀ GIÁO VIỆT NAM (20/11) ---
    {
      id: "bui-phan-20-11",
      title: "Bụi Phấn · Tri Ân Thầy Cô 📖",
      artist: "Giai Điệu Ngọt Ngào 20/11",
      youtubeId: "awms6JWdTT0",
      themeId: "teachers-blue",
      season: "teachersday",
    },

    // --- TẾT TRUNG THU ---
    {
      id: "chiec-den-ong-sao",
      title: "Chiếc Đèn Ông Sao 🏮",
      artist: "Vầng Trăng Tuổi Thơ · Trung Thu",
      youtubeId: "60k1N_VHcds",
      themeId: "autumn-moon",
      season: "autumn",
    },

    // --- BÀI HÁT DÙNG CHUNG CÁC DỊP LỄ TRỌNG ĐẠI & VĂN HÓA VIỆT NAM ---
    {
      id: "mot-vong-viet-nam",
      title: "Một Vòng Việt Nam",
      artist: "Tùng Dương · Tự Hào Việt Nam",
      youtubeId: "INQ20VdF9uQ",
      themeId: "heritage-gold",
      seasons: ["hungkings", "liberation", "gratitude", "national", "culture"],
    },
  ],

  /* 10a. KHO NHẠC NỀN MINI-GAME KHÔNG LỜI YOUTUBE AUDIO LIBRARY (ĐÁNG YÊU / KỊCH TÍNH THEO TRÒ & CHỦ ĐỀ) */
  gameMusic: {
    byMode: {
      puzzle: { youtubeId: "Zex3urQnUXE", title: "Tiny Paws · Giai điệu Xếp Hình Đáng Yêu" },
      memory: { youtubeId: "0KZwRl4-DJQ", title: "Happy Mistake · Giai điệu Lật Thẻ Vui Tươi" },
      2048: { youtubeId: "1ue2KSPxNgc", title: "Pixel Duck · Giai điệu 2048 Tập Trung" },
      catch: { youtubeId: "TiC7_167hQ0", title: "Pixel Pig · Giai điệu Hứng Quà Rộn Ràng" },
      tetris: { youtubeId: "3l7tuhHdke4", title: "8bit Dungeon Boss · Arcade Tetris Kịch Tính" },
      snake: { youtubeId: "XosfAzrpjWQ", title: "Pixel Peeker Polka · Rắn Săn Mồi Rượt Đuổi" },
      xo: { youtubeId: "iD3qNgrI018", title: "Whisper · Đấu Trí Cờ Caro XO Kịch Tính" },
    },
    bySeasonOverlay: {
      halloween: { youtubeId: "3l7tuhHdke4", title: "8bit Dungeon Boss · Thử Thách Halloween" },
      spring: { youtubeId: "UpSWgWR6LBo", title: "Spring In My Step · Trò Chơi Ngày Xuân" },
      summer: { youtubeId: "TiC7_167hQ0", title: "Pixel Pig · Lễ Hội Mùa Hè Năng Động" },
      autumn: { youtubeId: "1ue2KSPxNgc", title: "Pixel Duck · Đêm Hội Trăng Rằm Vui Nhộn" },
    },
  },

  /* 10a2. ẢNH NỀN CHÌM SÁNG RÕ & PHONG CÁCH NÚT CHƠI RIÊNG CHO 7 MINI-GAME (NANO BANANA) */
  gameVisuals: {
    puzzle: { bg: "assets/game/bg-puzzle.jpg", style: "ghibli", cta: "🧩 GHÉP MẢNH NGAY" },
    memory: { bg: "assets/game/bg-memory.jpg", style: "comic", cta: "🃏 LẬT THẺ NGAY" },
    catch: { bg: "assets/game/bg-catch.jpg", style: "ghibli", cta: "🫧 BẮT QUÀ NGAY" },
    tetris: { bg: "assets/game/bg-tetris.jpg", style: "cyberpunk", cta: "🧱 XẾP KHỐI NGAY" },
    snake: { bg: "assets/game/bg-snake.jpg", style: "warcraft", cta: "🐉 SĂN QUÀ NGAY" },
    2048: { bg: "assets/game/bg-2048.jpg", style: "cyberpunk", cta: "✨ HỢP KHỐI 2048" },
    xo: { bg: "assets/game/bg-xo.jpg", style: "warcraft", cta: "⚔️ ĐẤU CARO XO" },
  },

  /* 10a3. BẢN ĐỒ ẢNH NỀN ĐỐI XỨNG TRỜI SÁNG ↔ TRỜI ĐÊM CHO ĐỦ 15 CHỦ ĐỀ (TẢI LƯỜI ON-DEMAND) */
  skyBackdrops: {
    daily: { day: "assets/seasonal/daily-meadow-dawn.jpg", night: "assets/photos/bg-alt-daily-night.jpg", defaultSky: "day" },
    winter: { day: "assets/photos/bg-alt-winter-day.jpg", night: "assets/photos/bg-christmas-soft.jpg", defaultSky: "night" },
    newyear: { day: "assets/photos/bg-alt-newyear-day.jpg", night: "assets/photos/bg-newyear-fireworks.jpg", defaultSky: "night" },
    spring: { day: "assets/photos/bg-spring-tet.jpg", night: "assets/photos/bg-alt-spring-night.jpg", defaultSky: "day" },
    womensday: { day: "assets/photos/bg-womens-floral.jpg", night: "assets/photos/bg-alt-floral-night.jpg", defaultSky: "day" },
    hungkings: { day: "assets/photos/bg-hungkings-lac.jpg", night: "assets/photos/bg-alt-heritage-night.jpg", defaultSky: "day" },
    liberation: { day: "assets/photos/bg-liberation-304.jpg", night: "assets/photos/bg-alt-vietnam-night.jpg", defaultSky: "day" },
    summer: { day: "assets/photos/bg-summer-sun.jpg", night: "assets/photos/bg-alt-summer-night.jpg", defaultSky: "day" },
    gratitude: { day: "assets/photos/bg-gratitude-lotus.jpg", night: "assets/photos/bg-alt-gratitude-night.jpg", defaultSky: "day" },
    national: { day: "assets/photos/bg-vietnam-fest.jpg", night: "assets/photos/bg-alt-vietnam-night.jpg", defaultSky: "day" },
    autumn: { day: "assets/photos/bg-alt-autumn-day.jpg", night: "assets/photos/bg-autumn-moon.jpg", defaultSky: "night" },
    vnwomen: { day: "assets/photos/bg-vnwomen-2010.jpg", night: "assets/photos/bg-alt-floral-night.jpg", defaultSky: "day" },
    halloween: { day: "assets/photos/bg-alt-halloween-day.jpg", night: "assets/photos/bg-halloween-cute.jpg", defaultSky: "night" },
    teachersday: { day: "assets/photos/bg-teachers-day.jpg", night: "assets/photos/bg-alt-teachers-night.jpg", defaultSky: "day" },
    culture: { day: "assets/photos/bg-heritage-vn.jpg", night: "assets/photos/bg-alt-heritage-night.jpg", defaultSky: "day" },
  },

  /* 10b. KHO ẢNH TẠO HÌNH PHONG CÁCH GHIBLI / COMIC (NANO BANANA) RIÊNG BIỆT CHO TỪNG CHỦ ĐỀ */
  seasonalAssets: {
    daily: {
      logoHat: "",
      cornerCharm: "",
      cornerCharms: [],
      stampImg: "assets/seasonal/crests/daily.png",
      crestImg: "assets/seasonal/crests/daily.png",
    },
    winter: {
      logoHat: "assets/seasonal/crests/winter.png",
      cornerCharm: "assets/seasonal/crests/winter.png",
      cornerCharms: [
        "assets/seasonal/crests/winter.png",
        "assets/seasonal/icon-snowman.png",
        "assets/seasonal/icon-xmas-tree.png",
      ],
      stampImg: "assets/seasonal/crests/winter.png",
      crestImg: "assets/seasonal/crests/winter.png",
    },
    spring: {
      logoHat: "assets/seasonal/crests/spring.png",
      cornerCharm: "assets/seasonal/crests/spring.png",
      cornerCharms: [
        "assets/seasonal/crests/spring.png",
        "assets/seasonal/icon-tet-lixi.png",
        "assets/seasonal/icon-tet-lantern.png",
      ],
      stampImg: "assets/seasonal/crests/spring.png",
      crestImg: "assets/seasonal/crests/spring.png",
    },
    liberation: {
      logoHat: "assets/seasonal/crests/liberation.png",
      cornerCharm: "assets/seasonal/crests/liberation.png",
      cornerCharms: [
        "assets/seasonal/crests/liberation.png",
        "assets/seasonal/icon-vietnam-star.png",
        "assets/seasonal/crests/celebration.png",
      ],
      stampImg: "assets/seasonal/crests/liberation.png",
      crestImg: "assets/seasonal/crests/liberation.png",
    },
    summer: {
      logoHat: "assets/seasonal/crests/summer.png",
      cornerCharm: "assets/seasonal/crests/summer.png",
      cornerCharms: [
        "assets/seasonal/crests/summer.png",
        "assets/seasonal/icon-pinwheel.png",
        "assets/seasonal/icon-summer-sun.png",
      ],
      stampImg: "assets/seasonal/crests/summer.png",
      crestImg: "assets/seasonal/crests/summer.png",
    },
    gratitude: {
      logoHat: "assets/seasonal/crests/gratitude.png",
      cornerCharm: "assets/seasonal/crests/gratitude.png",
      cornerCharms: [
        "assets/seasonal/crests/gratitude.png",
        "assets/seasonal/icon-lotus-pink.png",
        "assets/seasonal/crests/celebration.png",
      ],
      stampImg: "assets/seasonal/crests/gratitude.png",
      crestImg: "assets/seasonal/crests/gratitude.png",
    },
    national: {
      logoHat: "assets/seasonal/crests/national.png",
      cornerCharm: "assets/seasonal/crests/national.png",
      cornerCharms: [
        "assets/seasonal/crests/national.png",
        "assets/seasonal/icon-vietnam-star.png",
        "assets/seasonal/crests/celebration.png",
      ],
      stampImg: "assets/seasonal/crests/national.png",
      crestImg: "assets/seasonal/crests/national.png",
    },
    autumn: {
      logoHat: "assets/seasonal/crests/autumn.png",
      cornerCharm: "assets/seasonal/crests/autumn.png",
      cornerCharms: [
        "assets/seasonal/crests/autumn.png",
        "assets/seasonal/icon-midautumn-moon.png",
        "assets/seasonal/icon-tet-lantern.png",
      ],
      stampImg: "assets/seasonal/crests/autumn.png",
      crestImg: "assets/seasonal/crests/autumn.png",
    },
    culture: {
      logoHat: "assets/seasonal/crests/culture.png",
      cornerCharm: "assets/seasonal/crests/culture.png",
      cornerCharms: [
        "assets/seasonal/crests/culture.png",
        "assets/seasonal/icon-dongson-drum.png",
        "assets/seasonal/crests/celebration.png",
      ],
      stampImg: "assets/seasonal/crests/culture.png",
      crestImg: "assets/seasonal/crests/culture.png",
    },
    newyear: {
      logoHat: "assets/seasonal/crests/newyear.png",
      cornerCharm: "assets/seasonal/crests/newyear.png",
      cornerCharms: [
        "assets/seasonal/crests/newyear.png",
        "assets/seasonal/crests/celebration.png",
        "assets/seasonal/icon-vietnam-star.png",
      ],
      stampImg: "assets/seasonal/crests/newyear.png",
      crestImg: "assets/seasonal/crests/newyear.png",
    },
    womensday: {
      logoHat: "assets/seasonal/crests/womensday.png",
      cornerCharm: "assets/seasonal/crests/womensday.png",
      cornerCharms: [
        "assets/seasonal/crests/womensday.png",
        "assets/seasonal/icon-lotus-pink.png",
        "assets/seasonal/crests/celebration.png",
      ],
      stampImg: "assets/seasonal/crests/womensday.png",
      crestImg: "assets/seasonal/crests/womensday.png",
    },
    vnwomen: {
      logoHat: "assets/seasonal/crests/vnwomen.png",
      cornerCharm: "assets/seasonal/crests/vnwomen.png",
      cornerCharms: [
        "assets/seasonal/crests/vnwomen.png",
        "assets/seasonal/crests/womensday.png",
        "assets/seasonal/crests/celebration.png",
      ],
      stampImg: "assets/seasonal/crests/vnwomen.png",
      crestImg: "assets/seasonal/crests/vnwomen.png",
    },
    hungkings: {
      logoHat: "assets/seasonal/crests/hungkings.png",
      cornerCharm: "assets/seasonal/crests/hungkings.png",
      cornerCharms: [
        "assets/seasonal/crests/hungkings.png",
        "assets/seasonal/crests/culture.png",
        "assets/seasonal/icon-dongson-drum.png",
      ],
      stampImg: "assets/seasonal/crests/hungkings.png",
      crestImg: "assets/seasonal/crests/hungkings.png",
    },
    halloween: {
      logoHat: "assets/seasonal/crests/halloween.png",
      cornerCharm: "assets/seasonal/crests/halloween.png",
      cornerCharms: [
        "assets/seasonal/crests/halloween.png",
        "assets/seasonal/crests/celebration.png",
      ],
      stampImg: "assets/seasonal/crests/halloween.png",
      crestImg: "assets/seasonal/crests/halloween.png",
    },
    teachersday: {
      logoHat: "assets/seasonal/crests/teachersday.png",
      cornerCharm: "assets/seasonal/crests/teachersday.png",
      cornerCharms: [
        "assets/seasonal/crests/teachersday.png",
        "assets/seasonal/crests/celebration.png",
      ],
      stampImg: "assets/seasonal/crests/teachersday.png",
      crestImg: "assets/seasonal/crests/teachersday.png",
    },
  },

  /* 10c. TRỢ LÝ ẢO GEMINI CHO TRANG WEB NHÀ HAHA
     → Luôn trả lời tức thì mọi câu hỏi về bé Haha, lịch âm/thời tiết & hướng dẫn trang web mà KHÔNG cần API key.
     → Để hỏi thêm mọi chủ đề ngoài trang web như Gemini thật, có thể dán proxyUrl (Google Apps Script) hoặc nhập API key miễn phí ngay trong nút ⚙️ của khung chat! */
  gemini: {
    proxyUrl: "",
    apiKey: "",
    model: "gemini-2.5-flash",
  },

  /* 11. QUẺ NĂNG LƯỢNG HẰNG NGÀY TỪ HAHA (Cào nhũ vàng / Lật thẻ 3D)
     → Bố mẹ có thể thêm hoặc sửa các câu chúc vui hằng ngày tại đây */
  dailyFortune: {
    eyebrow: "Quà năng lượng mỗi ngày",
    title: "Rút 1 quẻ năng lượng từ Haha",
    subtitle: "Dùng ngón tay cào nhẹ lớp nhũ vàng (hoặc bấm nút) để xem hôm nay Haha nhắn gì nhé!",
    cards: [
      {
        tag: "Quẻ Đại Cát · Năng lượng 100%",
        message: "Hôm nay ông bà nhớ uống đủ nước và cười thật tươi như Haha thì mọi chuyện đều êm ru nha!",
        luck: "Độ dễ thương: 100% · Niềm vui: Tràn đầy",
      },
      {
        tag: "Quẻ An Lành · Bình yên",
        message: "Nếu hôm nay có chút mệt, chỉ cần ngắm hai cái má bánh bao của con 5 giây là nạp đầy pin ngay ạ!",
        luck: "Sức khỏe: Dồi dào · Năng lượng: Vô cực",
      },
      {
        tag: "Quẻ Rộn Ràng · Tiếng cười",
        message: "Hôm nay sẽ có một niềm vui nho nhỏ gõ cửa nhà mình — cứ mở lòng đón nhận như Haha hóng chuyện nhé!",
        luck: "May mắn: Rực rỡ · Tiếng cười: Giòn tan",
      },
      {
        tag: "Quẻ Ấm Áp · Sum vầy",
        message: "Gửi tới người đang mở thẻ này một cái ôm thật chặt và mười cái thơm má ngọt lịm từ bé Haha ♥",
        luck: "Yêu thương: Ngập tràn · Bình an: Cả ngày",
      },
      {
        tag: "Quẻ Hạnh Phúc · Ngọt ngào",
        message: "Đừng lo nghĩ nhiều nhé cả nhà ơi — cứ ăn ngon, ngủ ngon như Haha là đời đẹp lung linh liền!",
        luck: "Giấc ngủ: Êm đềm · Tâm trạng: Phơi phới",
      },
      {
        tag: "Quẻ Tỏa Sáng · Rạng rỡ",
        message: "Hôm nay bạn đặc biệt rạng rỡ đó nha! Haha chấm 1000 điểm cho tinh thần tích cực hôm nay luôn!",
        luck: "Rạng rỡ: Tuyệt đối · Năng lượng: Tích cực",
      },
      {
        tag: "Quẻ Dịu Dàng · Thảnh thơi",
        message: "Chậm lại một nhịp, hít thở thật sâu và tự thưởng cho mình một ly trà ấm hay một giấc nghỉ trưa nhé ạ!",
        luck: "Thư thái: 100% · Nhẹ nhàng: Như mây",
      },
      {
        tag: "Quẻ May Mắn · Bất ngờ vui",
        message: "Haha bấm quẻ thấy hôm nay ai đọc dòng này sẽ gặp toàn chuyện vui và được mọi người yêu quý lắm luôn!",
        luck: "Vận may: Lấp lánh · Nụ cười: Tỏa nắng",
      },
    ],
  },

  /* 12. BẢNG HUY HIỆU "NHỮNG LẦN ĐẦU TIÊN" & SỔ LỚN KHÔN CỦA HAHA
     → Khi bé đạt cột mốc mới, chỉ cần đổi unlocked: true và điền ngày + ghi chú.
     → Với biểu đồ lớn khôn (growthRecords), bố mẹ điền số đo THẬT theo từng tháng:
       Ví dụ: { label: "Sơ sinh", weightKg: 3.2, heightCm: 50, note: "Ngày con chào đời!" } */
  milestones: {
    eyebrow: "Sổ thành tựu đầu đời",
    title: "Những lần đầu tiên của Haha",
    subtitle: "Chạm vào từng huy hiệu sáng vàng để xem lại mẩu chuyện đáng nhớ của con.",
    badges: [
      {
        id: "born",
        icon: "★",
        title: "Chào đời",
        date: "11.07.2026",
        unlocked: true,
        story: "Ngày thiên thần nhỏ Phạm Nhật Duy (Haha) chính thức đến với thế giới trong niềm hạnh phúc vỡ òa của cả nhà.",
      },
      {
        id: "first-smile",
        icon: "☺",
        title: "Nụ cười đầu tiên",
        date: "Tháng thứ 2",
        unlocked: true,
        story: "Khoảnh khắc con nhoẻn miệng cười tươi làm sáng bừng cả căn phòng và tan chảy trái tim ông bà, bố mẹ.",
      },
      {
        id: "chatting",
        icon: "♫",
        title: "Biết hóng chuyện",
        date: "Tháng thứ 3",
        unlocked: true,
        story: "Mỗi khi cả nhà trò chuyện, đôi mắt tròn xoe của Haha lại chăm chú nhìn theo và bi bô đáp lời siêu cưng.",
      },
      {
        id: "roll-spray",
        icon: "✦",
        title: "Lẫy & phun mưa",
        date: "Tháng thứ 4",
        unlocked: true,
        story: "Con đã cứng cáp hơn hẳn, bắt đầu lẫy khéo léo và có tuyệt chiêu phun mưa làm cả nhà cười nghiêng ngả.",
      },
      {
        id: "first-xmas",
        icon: "❄",
        title: "Giáng Sinh đầu tiên",
        date: "11.12.2026",
        unlocked: true,
        story: "Tròn 5 tháng tuổi đúng mùa Giáng Sinh ấm áp đầu tiên bên ông bà, bố mẹ và tràn ngập lời chúc yêu thương.",
      },
      {
        id: "first-tooth",
        icon: "✧",
        title: "Chiếc răng đầu tiên",
        date: "Sắp mở khóa",
        unlocked: false,
        story: "Bố mẹ đang háo hức chờ chiếc răng sữa xinh xắn đầu tiên của Haha nhú lên!",
      },
      {
        id: "first-sit",
        icon: "♛",
        title: "Tự ngồi vững",
        date: "Sắp mở khóa",
        unlocked: false,
        story: "Sắp tới Haha sẽ tự ngồi thật vững để khám phá thêm nhiều đồ chơi thú vị.",
      },
      {
        id: "first-word",
        icon: "♥",
        title: "Gọi Ba / Mẹ lần đầu",
        date: "Sắp mở khóa",
        unlocked: false,
        story: "Tiếng gọi đầu đời mà bố mẹ và ông bà mong chờ nhất!",
      },
      {
        id: "first-step",
        icon: "👣",
        title: "Bước đi đầu tiên",
        date: "Sắp mở khóa",
        unlocked: false,
        story: "Những bước chân chập chững đầu tiên đánh dấu hành trình khôn lớn rực rỡ của con.",
      },
    ],
    // Tạm thời hiển thị chuẩn trung bình WHO bé trai 0–5 tháng (bố mẹ thay bằng số đo riêng của Haha bất cứ lúc nào!)
    growthIsReference: true,
    growthReferenceNote:
      "Số liệu tạm hiển thị theo chuẩn trung bình WHO bé trai 0–5 tháng (bố mẹ sẽ cập nhật số đo riêng của Haha sau nhé!).",
    growthRecords: [
      {
        label: "Sơ sinh",
        weightKg: 3.3,
        heightCm: 49.9,
        compare: "≈ 1 quả dưa lưới nhỏ xinh",
        note: "Khởi đầu bé xíu gọn lỏn trong vòng tay bố mẹ",
      },
      {
        label: "Tháng 1",
        weightKg: 4.5,
        heightCm: 54.7,
        compare: "≈ 1 quả bưởi Diễn tròn đầy",
        note: "Bắt đầu cứng cáp hơn và tăng cân nhanh nhất giai đoạn đầu",
      },
      {
        label: "Tháng 2",
        weightKg: 5.6,
        heightCm: 58.4,
        compare: "≈ 1 quả dưa hấu mini ngọt lịm",
        note: "Hai cái má bắt đầu phúng phính và hay cười đáp lại cả nhà",
      },
      {
        label: "Tháng 3",
        weightKg: 6.4,
        heightCm: 61.4,
        compare: "≈ 1 chú mèo con mũm mĩm",
        note: "Giữ cổ vững hơn nhiều, mắt tròn xoe hóng chuyện khắp nơi",
      },
      {
        label: "Tháng 4",
        weightKg: 7.0,
        heightCm: 63.9,
        compare: "≈ 1 quả bí ngô tròn trĩnh",
        note: "Biết lẫy khéo, tay cầm nắm đồ chơi và phun mưa siêu tinh nghịch",
      },
      {
        label: "Tháng 5",
        weightKg: 7.5,
        heightCm: 65.9,
        compare: "≈ 1 chú gấu bông cỡ lớn ôm vừa tay",
        note: "Cân nặng trung bình hơn gấp đôi lúc mới sinh — tràn đầy năng lượng!",
      },
    ],
    rhythmCards: [
      {
        icon: "🌙",
        title: "Giấc ngủ mỗi ngày",
        value: "14 – 15 giờ",
        detail: "Gồm giấc đêm dài yên bình và 3 giấc ngủ ngắn ban ngày.",
      },
      {
        icon: "🍼",
        title: "Cữ ăn trung bình",
        value: "5 – 6 cữ / ngày",
        detail: "Mỗi cữ cách nhau khoảng 3–4 tiếng, ăn ngoan nạp năng lượng lớn nhanh.",
      },
      {
        icon: "🤸",
        title: "Vận động nổi bật",
        value: "Lẫy & giữ cổ vững",
        detail: "Ngẩng cao đầu quan sát xung quanh, tay với đồ chơi rất nhanh nhạy.",
      },
      {
        icon: "🗣️",
        title: "Giao tiếp & cảm xúc",
        value: "Cười giòn & bi bô",
        detail: "Nhận rõ giọng bố mẹ, ông bà và thích phát âm những chuỗi âm đáng yêu.",
      },
    ],
  },
};
