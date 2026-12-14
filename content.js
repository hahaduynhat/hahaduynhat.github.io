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
    ogImage: "https://thaipv-collab.github.io/GiadinhHaHa/haha-5-thang-deploy/assets/photos/cover.jpg",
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
    commentApiUrl: "https://script.google.com/macros/s/AKfycbwBJzt2wykprmB8RkVpu6bNY3Eg1Jw5WUCb3abhshdLe-buh473OOCWKK2cRkXNYPVELw/exec",
    // Điền số điện thoại Zalo thật (ví dụ: "0912345678"), hoặc để trống "" nếu chưa mở
    zaloPhone: "033****191",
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

  /* 10. HỘP NHẠC GIÁNG SINH & ĐỔI SẮC MÀU TRANG WEB THEO TỪNG BÀI HÁT
     → Bài đầu tiên luôn được ưu tiên mặc định mỗi khi mở web.
     → Khi thêm bài mới (chỉ cần điền youtubeId hoặc file mp3 trong assets/audio/),
       trang web sẽ tự động phối một bảng màu lễ hội Giáng Sinh riêng phù hợp! */
  playlist: [
    {
      id: "default-bg",
      title: "Nhạc Giáng Sinh Dịu Êm",
      artist: "Bản gốc kỷ niệm nhà Haha",
      src: "assets/audio/bg-music.mp3",
      themeId: "nordic-pine",
      isDefault: true,
    },
    {
      id: "all-i-want",
      title: "All I Want For Christmas Is You",
      artist: "Mariah Carey",
      youtubeId: "RmUWWVZw28E",
      themeId: "velvet-crimson",
    },
    {
      id: "mistletoe",
      title: "Mistletoe",
      artist: "Justin Bieber",
      youtubeId: "LUjn3RpkcKY",
      themeId: "frosty-midnight",
    },
    {
      id: "merry-christmas",
      title: "Merry Christmas",
      artist: "Ed Sheeran & Elton John",
      youtubeId: "Q_yuO8UNGmY",
      themeId: "cozy-cinnamon",
    },
  ],
};
