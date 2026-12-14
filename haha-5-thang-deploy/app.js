/* ==========================================================================
   APP.JS — Đọc CONFIG từ content.js, dựng trang, tuyết rơi lấp lánh,
            pháo giấy lễ hội, nhấn đúp mọi khoảng trống & âm thanh Giáng Sinh
   ========================================================================== */
(function () {
  "use strict";

  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --------------------------------------------------------------------------
     Hàm tiện ích tạo phần tử DOM an toàn
     -------------------------------------------------------------------------- */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function createSectionOrnament() {
    const orn = el("div", "section-ornament", "✦");
    orn.setAttribute("aria-hidden", "true");
    return orn;
  }

  function attachBabyBlurBackdrop(containerEl, photoUrl, bgPosition) {
    if (!containerEl || !photoUrl) return;
    const clip = el("div", "card-baby-bg-clip");
    clip.setAttribute("aria-hidden", "true");
    const bg = el("div", "card-baby-bg");
    bg.style.backgroundImage = 'url("' + photoUrl + '")';
    if (bgPosition) bg.style.backgroundPosition = bgPosition;
    clip.appendChild(bg);
    containerEl.insertBefore(clip, containerEl.firstChild);
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function createSvgPlaceholderIcon(type) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "26");
    svg.setAttribute("height", "26");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "#8E2933");
    svg.setAttribute("stroke-width", "1.75");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    if (type === "video") {
      const rect = document.createElementNS(svgNS, "rect");
      rect.setAttribute("x", "3");
      rect.setAttribute("y", "5");
      rect.setAttribute("width", "14");
      rect.setAttribute("height", "14");
      rect.setAttribute("rx", "3");
      const poly = document.createElementNS(svgNS, "polygon");
      poly.setAttribute("points", "17 10 22 7 22 17 17 14");
      svg.appendChild(rect);
      svg.appendChild(poly);
    } else {
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute(
        "d",
        "M4 8a2 2 0 0 1 2-2h2l1.4-1.6A1.5 1.5 0 0 1 10.5 4h3a1.5 1.5 0 0 1 1.1.4L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z"
      );
      const circle = document.createElementNS(svgNS, "circle");
      circle.setAttribute("cx", "12");
      circle.setAttribute("cy", "13");
      circle.setAttribute("r", "3.2");
      svg.appendChild(path);
      svg.appendChild(circle);
    }

    return svg;
  }

  function createPlaceholderCard(title, hint, iconType) {
    const card = el("div", "placeholder-card");
    const iconWrap = el("div", "placeholder-icon");
    iconWrap.appendChild(createSvgPlaceholderIcon(iconType || "photo"));
    const titleEl = el("p", "placeholder-title", title || "Ảnh sắp được thêm");
    card.appendChild(iconWrap);
    card.appendChild(titleEl);
    if (hint) {
      card.appendChild(el("p", "placeholder-hint", hint));
    }
    return card;
  }

  function createHeroDeco(svgMarkup, className) {
    const wrap = el("div", "hero-deco " + className);
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = svgMarkup;
    return wrap;
  }

  function smoothScrollTo(targetEl) {
    if (!targetEl) return;
    targetEl.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  /* --------------------------------------------------------------------------
     Thông báo nhỏ dịu nhẹ (Magic Toast)
     -------------------------------------------------------------------------- */
  const magicToast = (function createToast() {
    let timer = null;
    function show(message, duration) {
      const node = document.getElementById("magic-toast");
      if (!node || !message) return;
      node.textContent = message;
      node.hidden = false;
      requestAnimationFrame(function () {
        node.classList.add("is-shown");
      });
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        node.classList.remove("is-shown");
        setTimeout(function () {
          if (!node.classList.contains("is-shown")) node.hidden = true;
        }, 300);
      }, duration || 3200);
    }
    return { show: show };
  })();

  /* --------------------------------------------------------------------------
     Bảng chủ đề sắc màu Giáng Sinh đa sắc & kịch bản Tuyết 3D theo từng bài hát
     (Bài 1 giữ nguyên mặc định; mỗi bài có mật độ, tốc độ, màu sắc & hình dạng tuyết riêng)
     -------------------------------------------------------------------------- */
  const CHRISTMAS_THEMES = {
    "nordic-pine": {
      id: "nordic-pine",
      name: "Thông xanh & Tuyết trắng",
      accent: "#1E4635",
      soft: "#EBF2EE",
      orb: "linear-gradient(135deg, #1E4635 0%, #C69B4B 100%)",
      swatches: ["#1E4635", "#8E2933", "#C69B4B"],
      dot: "#8E2933",
      snow: {
        countDesktop: 34,
        countMobile: 24,
        speed: 0.78,
        wind: 0.14,
        swayAmp: 0.42,
        shapes: ["soft-dot", "soft-dot", "crystal-6", "star-4"],
        palette: [
          [255, 253, 249],
          [236, 244, 240],
          [218, 178, 96],
        ],
      },
      fx: {
        burstGlyphs: ["❄", "✦", "✧", "·", "❅"],
        burstColors: ["#DFBA70", "#C69B4B", "#FFFFFF", "#1E4635", "#8E2933"],
        confettiColors: ["#DFBA70", "#C69B4B", "#8E2933", "#B83B47", "#1E4635", "#FFFDF9", "#F3D6D8"],
        heartFill: "#E53935",
        heartShade: "#C92A2A",
        heartHighlight: "#F8A5A5",
        heartSpark: "#F59F00",
        stickerRing: "#DFBA70",
        stickerGlow: "rgba(198, 155, 75, 0.45)",
        magicToast: "Ho Ho Ho! Chúc Haha ngập tràn yêu thương và tiếng cười ấm áp ✦",
      },
    },
    "velvet-crimson": {
      id: "velvet-crimson",
      name: "Nhung đỏ & Ánh kim",
      accent: "#8B1E2E",
      soft: "#FAEBEF",
      orb: "linear-gradient(135deg, #8B1E2E 0%, #D19A3C 100%)",
      swatches: ["#8B1E2E", "#D19A3C", "#F6D5DB"],
      dot: "#D19A3C",
      snow: {
        countDesktop: 66,
        countMobile: 46,
        speed: 1.52,
        wind: 0.34,
        swayAmp: 0.86,
        shapes: ["star-4", "crystal-6", "heart-snow", "soft-dot"],
        palette: [
          [255, 244, 242],
          [244, 200, 108],
          [238, 148, 166],
          [255, 224, 152],
        ],
      },
      fx: {
        burstGlyphs: ["♥", "✦", "★", "❄", "✧"],
        burstColors: ["#D19A3C", "#8B1E2E", "#F1CB7B", "#F5A3B5", "#FFF4F2"],
        confettiColors: ["#8B1E2E", "#C93349", "#F1CB7B", "#D19A3C", "#F9CFD7", "#FFF6F4"],
        heartFill: "#D62849",
        heartShade: "#9E1632",
        heartHighlight: "#FFB8C6",
        heartSpark: "#F6C453",
        stickerRing: "#F1CB7B",
        stickerGlow: "rgba(214, 40, 73, 0.42)",
        magicToast: "Ho Ho Ho! Phép màu Nhung đỏ & Ánh kim rực rỡ gửi tới Haha ♥",
      },
    },
    "frosty-midnight": {
      id: "frosty-midnight",
      name: "Đêm đông & Ánh băng",
      accent: "#1D4468",
      soft: "#E8F1FA",
      orb: "linear-gradient(135deg, #1D4468 0%, #7FA5C8 100%)",
      swatches: ["#1D4468", "#5A5C9E", "#B0D2F0"],
      dot: "#7FA5C8",
      snow: {
        countDesktop: 48,
        countMobile: 34,
        speed: 1.05,
        wind: -0.46,
        swayAmp: 0.66,
        shapes: ["crystal-6", "crystal-6", "diamond", "star-4"],
        palette: [
          [246, 252, 255],
          [166, 214, 250],
          [194, 190, 242],
          [218, 238, 255],
        ],
      },
      fx: {
        burstGlyphs: ["❄", "❅", "❆", "✧", "✦"],
        burstColors: ["#7FA5C8", "#B0D2F0", "#5A5C9E", "#FFFFFF", "#1D4468"],
        confettiColors: ["#1D4468", "#4B86B8", "#B0D2F0", "#7E82C8", "#E6F4FF", "#FFFFFF"],
        heartFill: "#4A7EC2",
        heartShade: "#2A528A",
        heartHighlight: "#B8DBFF",
        heartSpark: "#DCEEFF",
        stickerRing: "#9AC8EE",
        stickerGlow: "rgba(111, 168, 220, 0.5)",
        magicToast: "Ho Ho Ho! Phép màu Đêm đông & Ánh băng lấp lánh gửi tới Haha ❄",
      },
    },
    "cozy-cinnamon": {
      id: "cozy-cinnamon",
      name: "Lò sưởi & Quế mật ong",
      accent: "#853F1D",
      soft: "#F9ECE2",
      orb: "linear-gradient(135deg, #853F1D 0%, #D48C32 100%)",
      swatches: ["#853F1D", "#D48C32", "#2A5B40"],
      dot: "#D48C32",
      snow: {
        countDesktop: 56,
        countMobile: 40,
        speed: 1.26,
        wind: 0.22,
        swayAmp: 0.58,
        shapes: ["bokeh", "bokeh", "crystal-6", "star-4"],
        palette: [
          [255, 246, 226],
          [244, 186, 94],
          [232, 146, 86],
          [255, 226, 168],
        ],
      },
      fx: {
        burstGlyphs: ["✦", "✶", "★", "❄", "✧"],
        burstColors: ["#D48C32", "#F0B65E", "#853F1D", "#2A5B40", "#FFF5E0"],
        confettiColors: ["#D48C32", "#F0B65E", "#853F1D", "#2A5B40", "#E59866", "#FFF5E0"],
        heartFill: "#D9603B",
        heartShade: "#A63E1F",
        heartHighlight: "#FFC2A6",
        heartSpark: "#F7C45F",
        stickerRing: "#F0B65E",
        stickerGlow: "rgba(212, 140, 50, 0.48)",
        magicToast: "Ho Ho Ho! Ánh lửa Lò sưởi & Quế mật ong ấm áp gửi tới Haha ✦",
      },
    },
    "sugar-plum": {
      id: "sugar-plum",
      name: "Mận tím & Sao bạc",
      accent: "#5D2A66",
      soft: "#F3E9F5",
      orb: "linear-gradient(135deg, #5D2A66 0%, #C79D5E 100%)",
      swatches: ["#5D2A66", "#B54970", "#E6C48B"],
      dot: "#B54970",
      snow: {
        countDesktop: 44,
        countMobile: 30,
        speed: 0.96,
        wind: 0.28,
        swayAmp: 0.72,
        shapes: ["star-4", "diamond", "soft-dot", "crystal-6"],
        palette: [
          [254, 248, 255],
          [226, 178, 232],
          [230, 196, 139],
          [244, 182, 206],
        ],
      },
      fx: {
        burstGlyphs: ["✧", "★", "♥", "❄", "✦"],
        burstColors: ["#B54970", "#E6C48B", "#5D2A66", "#E2B2E8", "#FFFFFF"],
        confettiColors: ["#5D2A66", "#B54970", "#E6C48B", "#D29CE0", "#FCECF2", "#FFFFFF"],
        heartFill: "#C44D7D",
        heartShade: "#8F2D57",
        heartHighlight: "#F8B8D4",
        heartSpark: "#E6C48B",
        stickerRing: "#E6C48B",
        stickerGlow: "rgba(181, 73, 112, 0.45)",
        magicToast: "Ho Ho Ho! Phép màu Mận tím & Sao bạc mộng mơ gửi tới Haha ✧",
      },
    },
    "candy-mint": {
      id: "candy-mint",
      name: "Kẹo bạc hà & Tuyết hồng",
      accent: "#1B6458",
      soft: "#E5F4F0",
      orb: "linear-gradient(135deg, #1B6458 0%, #BA3348 100%)",
      swatches: ["#1B6458", "#BA3348", "#EBC47D"],
      dot: "#BA3348",
      snow: {
        countDesktop: 52,
        countMobile: 36,
        speed: 1.34,
        wind: -0.26,
        swayAmp: 0.75,
        shapes: ["crystal-6", "soft-dot", "heart-snow", "star-4"],
        palette: [
          [247, 255, 252],
          [156, 224, 208],
          [242, 162, 178],
          [235, 196, 125],
        ],
      },
      fx: {
        burstGlyphs: ["❄", "♥", "✦", "❅", "✧"],
        burstColors: ["#1B6458", "#BA3348", "#92CBBF", "#EBC47D", "#FFFFFF"],
        confettiColors: ["#1B6458", "#5BBAA8", "#BA3348", "#F2A2B2", "#EBC47D", "#FFFFFF"],
        heartFill: "#D93B58",
        heartShade: "#A3223B",
        heartHighlight: "#FFB8C8",
        heartSpark: "#6BC9B7",
        stickerRing: "#6BC9B7",
        stickerGlow: "rgba(27, 100, 88, 0.42)",
        magicToast: "Ho Ho Ho! Phép màu Kẹo bạc hà & Tuyết hồng ngọt ngào gửi tới Haha ❄",
      },
    },
    "spring-tet": {
      id: "spring-tet",
      name: "Tết Đỏ Son & Hoa Mai Vàng",
      accent: "#B32028",
      soft: "#FDECEB",
      orb: "linear-gradient(135deg, #B32028 0%, #DF9E28 100%)",
      swatches: ["#B32028", "#DF9E28", "#F9B2C6"],
      dot: "#DF9E28",
      snow: {
        countDesktop: 44,
        countMobile: 24,
        speed: 0.94,
        wind: 0.36,
        swayAmp: 0.95,
        shapes: ["peach-petal", "apricot-blossom", "lantern", "peach-petal"],
        palette: [
          [249, 142, 174],
          [255, 206, 68],
          [220, 48, 56],
          [255, 232, 168],
        ],
      },
      fx: {
        burstGlyphs: ["🌸", "🌼", "✦", "🧧", "♥"],
        burstColors: ["#B32028", "#DF9E28", "#F48FB1", "#FFD54F", "#FFF5E4"],
        confettiColors: ["#B32028", "#DF9E28", "#F48FB1", "#FFD54F", "#FFF5E4"],
        heartFill: "#D92632",
        heartShade: "#9C1620",
        heartHighlight: "#FFB8B8",
        heartSpark: "#FFD54F",
        stickerRing: "#DF9E28",
        stickerGlow: "rgba(179, 32, 40, 0.42)",
        magicToast: "🌸 Chúc Mừng Năm Mới! Chúc Haha hay ăn chóng lớn, vạn điều an lành ♥",
      },
    },
    "vietnam-red": {
      id: "vietnam-red",
      name: "Đỏ Cờ Tổ Quốc & Sao Vàng",
      accent: "#BD1E24",
      soft: "#FDECEB",
      orb: "linear-gradient(135deg, #BD1E24 0%, #E6AD26 100%)",
      swatches: ["#BD1E24", "#E6AD26", "#FFF5D4"],
      dot: "#E6AD26",
      snow: {
        countDesktop: 38,
        countMobile: 22,
        speed: 0.9,
        wind: 0.34,
        swayAmp: 0.85,
        shapes: ["star-4", "star-4", "bokeh", "peach-petal"],
        palette: [
          [255, 214, 72],
          [224, 46, 52],
          [255, 240, 168],
          [246, 178, 52],
        ],
      },
      fx: {
        burstGlyphs: ["★", "✦", "✧", "♥", "🇻🇳"],
        burstColors: ["#BD1E24", "#E6AD26", "#FFE06B", "#FFFFFF"],
        confettiColors: ["#BD1E24", "#E6AD26", "#FFE06B", "#FFF5D4", "#FFFFFF"],
        heartFill: "#D6242C",
        heartShade: "#96141A",
        heartHighlight: "#FFB8B8",
        heartSpark: "#FFE06B",
        stickerRing: "#E6AD26",
        stickerGlow: "rgba(189, 30, 36, 0.4)",
        magicToast: "★ Tự hào Việt Nam! Chúc Haha lớn lên thật khỏe mạnh và bản lĩnh ♥",
      },
    },
    "summer-breeze": {
      id: "summer-breeze",
      name: "Ngọc Biển & Nắng Hè",
      accent: "#0F6E80",
      soft: "#E2F6FA",
      orb: "linear-gradient(135deg, #0F6E80 0%, #EBA526 100%)",
      swatches: ["#0F6E80", "#7CD6E0", "#EBA526"],
      dot: "#EBA526",
      snow: {
        countDesktop: 38,
        countMobile: 22,
        speed: -0.5,
        wind: 0.16,
        swayAmp: 0.85,
        shapes: ["bubble", "firefly", "bubble", "star-4"],
        palette: [
          [255, 224, 92],
          [116, 222, 238],
          [255, 248, 192],
          [166, 238, 174],
        ],
      },
      fx: {
        burstGlyphs: ["☀️", "🫧", "✦", "🌻", "♥"],
        burstColors: ["#0F6E80", "#EBA526", "#7CD6E0", "#FFE07D", "#FFFFFF"],
        confettiColors: ["#0F6E80", "#7CD6E0", "#EBA526", "#FFE07D", "#FFFFFF"],
        heartFill: "#E88E1E",
        heartShade: "#BA6D0E",
        heartHighlight: "#FFE2A8",
        heartSpark: "#7CD6E0",
        stickerRing: "#0F6E80",
        stickerGlow: "rgba(15, 110, 128, 0.36)",
        magicToast: "☀️ Mùa hè rực rỡ & Quốc Tế Thiếu Nhi thật vui cho bé Haha! ♥",
      },
    },
    "autumn-moon": {
      id: "autumn-moon",
      name: "Đêm Hội Trăng Rằm & Đèn Lồng",
      accent: "#4C2761",
      soft: "#F2E8F8",
      orb: "linear-gradient(135deg, #4C2761 0%, #E4A22C 100%)",
      swatches: ["#4C2761", "#D46C1E", "#FFE285"],
      dot: "#E4A22C",
      snow: {
        countDesktop: 40,
        countMobile: 22,
        speed: 0.82,
        wind: 0.36,
        swayAmp: 0.88,
        shapes: ["lantern", "autumn-leaf", "star-4", "bokeh"],
        palette: [
          [242, 138, 48],
          [255, 206, 78],
          [216, 72, 48],
          [255, 234, 168],
        ],
      },
      fx: {
        burstGlyphs: ["🏮", "🌕", "✦", "⭐", "♥"],
        burstColors: ["#4C2761", "#E4A22C", "#D46C1E", "#FFE285", "#FFFFFF"],
        confettiColors: ["#4C2761", "#E4A22C", "#D46C1E", "#FFE285", "#FFFFFF"],
        heartFill: "#D46C1E",
        heartShade: "#9E4F15",
        heartHighlight: "#FFD8A8",
        heartSpark: "#FFE285",
        stickerRing: "#E4A22C",
        stickerGlow: "rgba(228, 162, 44, 0.4)",
        magicToast: "🏮 Đêm Trung Thu trăng tròn ấm áp — chúc Haha rước đèn thật vui! ♥",
      },
    },
    "heritage-gold": {
      id: "heritage-gold",
      name: "Di Sản Trống Đồng & Sen Vàng",
      accent: "#5E3A1C",
      soft: "#F7ECE0",
      orb: "linear-gradient(135deg, #5E3A1C 0%, #C9912E 100%)",
      swatches: ["#5E3A1C", "#C9912E", "#1E6B5C"],
      dot: "#C9912E",
      snow: {
        countDesktop: 34,
        countMobile: 20,
        speed: 0.72,
        wind: 0.24,
        swayAmp: 0.76,
        shapes: ["star-4", "peach-petal", "bokeh", "apricot-blossom"],
        palette: [
          [232, 186, 94],
          [246, 174, 188],
          [255, 238, 186],
          [148, 206, 192],
        ],
      },
      fx: {
        burstGlyphs: ["✦", "🪷", "✧", "★", "♥"],
        burstColors: ["#5E3A1C", "#C9912E", "#1E6B5C", "#F0CB78", "#FFFFFF"],
        confettiColors: ["#5E3A1C", "#C9912E", "#1E6B5C", "#F0CB78", "#F6B4C2"],
        heartFill: "#C9912E",
        heartShade: "#8F6218",
        heartHighlight: "#FAE2A6",
        heartSpark: "#1E6B5C",
        stickerRing: "#C9912E",
        stickerGlow: "rgba(201, 145, 46, 0.38)",
        magicToast: "🏛️ Trân quý nét đẹp văn hóa & cội nguồn Việt Nam dành cho Haha ✦",
      },
    },
  };

  const CHRISTMAS_THEME_ORDER = [
    "nordic-pine",
    "velvet-crimson",
    "frosty-midnight",
    "cozy-cinnamon",
    "sugar-plum",
    "candy-mint",
  ];

  function resolveThemeForTrack(track, index) {
    if (track && track.themeId && CHRISTMAS_THEMES[track.themeId]) {
      return CHRISTMAS_THEMES[track.themeId];
    }
    const autoId = CHRISTMAS_THEME_ORDER[index % CHRISTMAS_THEME_ORDER.length];
    return CHRISTMAS_THEMES[autoId] || CHRISTMAS_THEMES["nordic-pine"];
  }

  let activeTheme = CHRISTMAS_THEMES["nordic-pine"];

  function hapticTap(ms) {
    if (navigator && typeof navigator.vibrate === "function") {
      try { navigator.vibrate(ms || 10); } catch (e) {}
    }
  }

  function applyChristmasTheme(theme) {
    const t = theme || CHRISTMAS_THEMES["nordic-pine"];
    activeTheme = t;
    if (t.id === "nordic-pine") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", t.id);
    }
    const themeMeta = document.getElementById("meta-theme-color");
    if (themeMeta) {
      themeMeta.setAttribute("content", t.accent || "#1E4635");
    }
    const dot = document.getElementById("playlist-theme-dot");
    if (dot) {
      dot.style.backgroundColor = t.dot || t.accent;
    }
    if (snowField && typeof snowField.setTheme === "function") {
      snowField.setTheme(t);
    }
    if (typeof applySeasonAtmosphere === "function") {
      if (t.id === "spring-tet") {
        applySeasonAtmosphere("spring", false);
      } else if (t.id === "summer-breeze") {
        applySeasonAtmosphere("summer", false);
      } else if (t.id === "autumn-moon") {
        applySeasonAtmosphere("autumn", false);
      } else if (t.id === "vietnam-red" || t.id === "heritage-gold") {
        // Giữ nguyên ngày lễ đang chọn (30/4, 27/7, 2/9, 23/11)
      } else if (document.documentElement.getAttribute("data-season")) {
        applySeasonAtmosphere("winter", false);
      }
    }
    try {
      window.dispatchEvent(new CustomEvent("haha:theme-changed"));
    } catch (e) {}
  }

  /* --------------------------------------------------------------------------
     Hệ thống âm thanh Giáng Sinh cao cấp (Web Audio API + Danh sách nhạc nền)
     - Bài đầu tiên luôn ưu tiên mặc định mỗi khi mở web
     - Hỗ trợ phát cả file MP3 cục bộ lẫn YouTube IFrame Player API
     - Toàn bộ SFX luôn phát bình thường kể cả khi nhạc nền đang tắt
     -------------------------------------------------------------------------- */
  const festiveAudio = (function createFestiveAudio() {
    let ctx = null;
    let noiseBuffer = null;
    let bgAudio = null;
    let bgAudioSrc = "";
    let fadeTimer = null;
    let enabled = false;
    let pausedByVideo = false;
    const TARGET_BG_VOLUME = 0.26;
    const TARGET_YT_VOLUME = 32;

    // Danh sách nhạc & trạng thái YouTube IFrame Player
    let baseTracks = [];
    let contributedTracks = [];
    let tracks = [];
    let currentTrackIndex = 0;
    let ytPlayer = null;
    let ytReady = false;
    let ytApiRequested = false;
    let pendingYtId = null;
    let currentYtId = "";
    let onPlaylistChange = null;
    const SONG_SYNC_PREFIX = "__HAHA_SONG__:";
    const SONG_LOCAL_KEY = "haha_5m_user_songs_meta_v1";
    const SONG_IDB_NAME = "haha_5m_songs_db";
    const SONG_IDB_STORE = "audio_files";

    function openSongDb() {
      return new Promise(function (resolve) {
        if (!window.indexedDB) {
          resolve(null);
          return;
        }
        try {
          const req = window.indexedDB.open(SONG_IDB_NAME, 1);
          req.onupgradeneeded = function (e) {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(SONG_IDB_STORE)) {
              db.createObjectStore(SONG_IDB_STORE, { keyPath: "id" });
            }
          };
          req.onsuccess = function (e) { resolve(e.target.result); };
          req.onerror = function () { resolve(null); };
        } catch (e) {
          resolve(null);
        }
      });
    }

    function saveAudioBlobToDb(id, blob) {
      return openSongDb().then(function (db) {
        if (!db) return false;
        return new Promise(function (resolve) {
          try {
            const tx = db.transaction(SONG_IDB_STORE, "readwrite");
            tx.objectStore(SONG_IDB_STORE).put({ id: id, blob: blob });
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = function () { resolve(false); };
          } catch (e) {
            resolve(false);
          }
        });
      });
    }

    function getAudioBlobFromDb(id) {
      return openSongDb().then(function (db) {
        if (!db) return null;
        return new Promise(function (resolve) {
          try {
            const tx = db.transaction(SONG_IDB_STORE, "readonly");
            const req = tx.objectStore(SONG_IDB_STORE).get(id);
            req.onsuccess = function () { resolve(req.result ? req.result.blob : null); };
            req.onerror = function () { resolve(null); };
          } catch (e) {
            resolve(null);
          }
        });
      });
    }

    function deleteAudioBlobFromDb(id) {
      return openSongDb().then(function (db) {
        if (!db) return;
        try {
          const tx = db.transaction(SONG_IDB_STORE, "readwrite");
          tx.objectStore(SONG_IDB_STORE).delete(id);
        } catch (e) {}
      });
    }

    function extractYoutubeId(input) {
      const str = String(input || "").trim();
      if (!str) return "";
      if (/^[a-zA-Z0-9_-]{11}$/.test(str)) return str;
      const m = str.match(
        /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
      );
      return m ? m[1] : "";
    }

    function getSongApiUrl() {
      if (typeof CONFIG === "undefined" || !CONFIG.wishes) return "";
      return String(CONFIG.wishes.commentApiUrl || "").trim();
    }

    function rebuildTracks() {
      if (baseTracks.length === 0) {
        const configured =
          typeof CONFIG !== "undefined" && Array.isArray(CONFIG.playlist) && CONFIG.playlist.length
            ? CONFIG.playlist
            : [
                {
                  id: "default-bg",
                  title: "Nhạc Giáng Sinh Dịu Êm",
                  artist: "Bản gốc kỷ niệm nhà Haha",
                  src: "assets/audio/bg-music.mp3",
                  themeId: "nordic-pine",
                  isDefault: true,
                },
              ];
        baseTracks = configured.map(function (item, idx) {
          return {
            id: item.id || "track-" + (idx + 1),
            title: item.title || "Bài hát " + (idx + 1),
            artist: item.artist || "Giai điệu gia đình",
            src: item.src || "",
            youtubeId: item.youtubeId || "",
            season: item.season || "",
            seasons: Array.isArray(item.seasons) ? item.seasons : null,
            theme: resolveThemeForTrack(item, idx),
            isDefault: Boolean(item.isDefault || idx === 0),
            isContributed: false,
          };
        });
      }
      const combined = baseTracks.concat(
        contributedTracks.map(function (item, cIdx) {
          const globalIdx = baseTracks.length + cIdx;
          return {
            id: item.id,
            title: item.title,
            artist: item.sender ? "♥ Gửi bởi " + item.sender : "♥ Gia đình gửi tặng bé Ha",
            sender: item.sender || "",
            src: item.src || "",
            youtubeId: item.youtubeId || "",
            season: item.season || "all",
            hasLocalBlob: Boolean(item.hasLocalBlob),
            isSharedCloud: Boolean(item.isSharedCloud),
            theme: resolveThemeForTrack(item, globalIdx),
            isDefault: false,
            isContributed: true,
          };
        })
      );
      tracks = combined;
      if (currentTrackIndex >= tracks.length) {
        currentTrackIndex = 0;
      }
      return tracks;
    }

    function persistLocalMeta() {
      try {
        const meta = contributedTracks
          .filter(function (t) { return !t.isSharedCloud || t.hasLocalBlob; })
          .map(function (t) {
            return {
              id: t.id,
              title: t.title,
              sender: t.sender || "",
              src: t.hasLocalBlob ? "" : (t.src || ""),
              youtubeId: t.youtubeId || "",
              season: t.season || "all",
              hasLocalBlob: Boolean(t.hasLocalBlob),
            };
          });
        localStorage.setItem(SONG_LOCAL_KEY, JSON.stringify(meta));
      } catch (e) {}
    }

    function loadSavedAndCloudSongs() {
      // 1. Khôi phục bài hát người dùng đã gửi trên thiết bị này (kể cả file âm thanh lưu trong IndexedDB)
      let localMeta = [];
      try {
        const raw = localStorage.getItem(SONG_LOCAL_KEY);
        if (raw) localMeta = JSON.parse(raw) || [];
      } catch (e) {}

      const blobJobs = localMeta.map(function (item) {
        if (item.hasLocalBlob) {
          return getAudioBlobFromDb(item.id).then(function (blob) {
            if (!blob) return null;
            return {
              id: item.id,
              title: item.title,
              sender: item.sender || "",
              src: URL.createObjectURL(blob),
              youtubeId: "",
              hasLocalBlob: true,
            };
          });
        }
        return Promise.resolve(item);
      });

      Promise.all(blobJobs).then(function (resolved) {
        resolved.filter(Boolean).forEach(function (song) {
          if (!contributedTracks.some(function (t) { return t.id === song.id; })) {
            contributedTracks.push(song);
          }
        });
        rebuildTracks();
        if (typeof onPlaylistChange === "function") onPlaylistChange();
      });

      // 2. Tải danh sách bài hát cả nhà đã gửi chung từ Google Sheets (commentApiUrl)
      const apiUrl = getSongApiUrl();
      if (apiUrl && typeof fetch === "function") {
        fetch(apiUrl)
          .then(function (res) { return res.json(); })
          .then(function (rows) {
            if (!Array.isArray(rows)) return;
            let addedAny = false;
            rows.forEach(function (row, idx) {
              const txt = String(row && row.text ? row.text : "");
              if (txt.indexOf(SONG_SYNC_PREFIX) !== 0) return;
              try {
                const payload = JSON.parse(txt.slice(SONG_SYNC_PREFIX.length));
                if (!payload || (!payload.youtubeId && !payload.audioUrl)) return;
                const songId = payload.id || "cloud-song-" + (payload.youtubeId || idx);
                const exists = contributedTracks.some(function (t) {
                  return (
                    t.id === songId ||
                    (payload.youtubeId && t.youtubeId === payload.youtubeId) ||
                    (payload.audioUrl && t.src === payload.audioUrl)
                  );
                });
                if (!exists) {
                  contributedTracks.push({
                    id: songId,
                    title: payload.title || "Quà âm nhạc gửi bé Ha",
                    sender: row.author || payload.sender || "Người thân của Haha",
                    src: payload.audioUrl || "",
                    youtubeId: payload.youtubeId || "",
                    season: payload.season || "all",
                    isSharedCloud: true,
                  });
                  addedAny = true;
                }
              } catch (e) {}
            });
            if (addedAny) {
              rebuildTracks();
              loadYoutubeApi();
              if (typeof onPlaylistChange === "function") onPlaylistChange();
            }
          })
          .catch(function () {});
      }
    }

    function addContributedSong(options) {
      const title = String(options.title || "").trim() || "Bài hát tặng bé Ha";
      const sender = String(options.sender || "").trim() || "Người thân của Haha";
      const file = options.file || null;
      const rawLink = String(options.link || "").trim();
      const targetSeason = String(options.season || "all").trim() || "all";
      const apiUrl = getSongApiUrl();
      const now = new Date();
      const timeStr =
        String(now.getHours()).padStart(2, "0") +
        ":" +
        String(now.getMinutes()).padStart(2, "0") +
        " · " +
        String(now.getDate()).padStart(2, "0") +
        "/" +
        String(now.getMonth() + 1).padStart(2, "0");

      if (file) {
        const songId = "user-file-" + Date.now();
        const objectUrl = URL.createObjectURL(file);
        return saveAudioBlobToDb(songId, file).then(function () {
          const entry = {
            id: songId,
            title: title,
            sender: sender,
            src: objectUrl,
            youtubeId: "",
            season: targetSeason,
            hasLocalBlob: true,
          };
          contributedTracks.push(entry);
          persistLocalMeta();
          rebuildTracks();
          const newIndex = tracks.length - 1;
          selectTrack(newIndex);

          // Nếu có API đồng bộ & file gọn (<= 4.5MB), gửi bản mã hóa lên Apps Script để lưu Google Drive cho cả nhà cùng nghe
          if (apiUrl && typeof fetch === "function" && file.size <= 4.5 * 1024 * 1024) {
            const reader = new FileReader();
            reader.onload = function () {
              const resStr = String(reader.result || "");
              const base64 = resStr.indexOf(",") !== -1 ? resStr.split(",")[1] : "";
              if (!base64) return;
              fetch(apiUrl, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify({
                  type: "song_file",
                  id: songId,
                  author: sender,
                  title: title,
                  fileName: file.name || "song.mp3",
                  mimeType: file.type || "audio/mpeg",
                  dataBase64: base64,
                  time: timeStr,
                }),
              }).catch(function () {});
            };
            reader.readAsDataURL(file);
          }

          return { ok: true, index: newIndex, mode: "file" };
        });
      }

      if (rawLink) {
        const ytId = extractYoutubeId(rawLink);
        const isDirectAudio = /\.(mp3|m4a|wav|ogg|aac)(\?.*)?$/i.test(rawLink) || /^https?:\/\/drive\.google\.com/i.test(rawLink);
        if (!ytId && !isDirectAudio) {
          return Promise.resolve({
            ok: false,
            error: "Hãy chọn file âm thanh (.mp3, .m4a...) hoặc dán link YouTube hợp lệ nhé!",
          });
        }
        const songId = "user-link-" + Date.now();
        const entry = {
          id: songId,
          title: title,
          sender: sender,
          src: ytId ? "" : rawLink,
          youtubeId: ytId || "",
          season: targetSeason,
          hasLocalBlob: false,
        };
        contributedTracks.push(entry);
        persistLocalMeta();
        rebuildTracks();
        loadYoutubeApi();
        const newIndex = tracks.length - 1;
        selectTrack(newIndex);

        if (apiUrl && typeof fetch === "function") {
          const syncPayload = {
            id: songId,
            title: title,
            sender: sender,
            youtubeId: ytId || "",
            audioUrl: ytId ? "" : rawLink,
            season: targetSeason,
          };
          fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              author: sender,
              text: SONG_SYNC_PREFIX + JSON.stringify(syncPayload),
              time: timeStr,
            }),
          }).catch(function () {});
        }
        return Promise.resolve({ ok: true, index: newIndex, mode: "link" });
      }

      return Promise.resolve({
        ok: false,
        error: "Bạn chưa chọn file âm thanh hoặc dán link bài hát nhé!",
      });
    }

    function removeContributedSong(songId) {
      const idxInContrib = contributedTracks.findIndex(function (t) { return t.id === songId; });
      if (idxInContrib === -1) return;
      const target = contributedTracks[idxInContrib];
      const wasCurrent = getCurrentTrack() && getCurrentTrack().id === songId;
      contributedTracks.splice(idxInContrib, 1);
      if (target.hasLocalBlob) {
        deleteAudioBlobFromDb(songId);
      }
      persistLocalMeta();
      rebuildTracks();
      if (wasCurrent) {
        selectTrack(0);
      } else if (typeof onPlaylistChange === "function") {
        onPlaylistChange();
      }
    }

    function getTracks() {
      if (tracks.length > 0) return tracks;
      return rebuildTracks();
    }

    function getCurrentTrack() {
      const list = getTracks();
      return list[currentTrackIndex] || list[0];
    }

    function isYoutubeTrack(track) {
      return Boolean(track && !track.src && track.youtubeId);
    }

    function loadYoutubeApi() {
      if (ytApiRequested) return;
      const list = getTracks();
      const hasYt = list.some(function (t) {
        return Boolean(t.youtubeId);
      });
      if (!hasYt) return;
      ytApiRequested = true;

      const initYtPlayer = function () {
        if (ytPlayer || !window.YT || !window.YT.Player) return;
        const hostEl = document.getElementById("yt-bg-player");
        if (!hostEl) return;
        const playerVars = {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          loop: 1,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
        };
        if (window.location && /^https?:/.test(window.location.protocol)) {
          playerVars.origin = window.location.origin;
        }
        ytPlayer = new window.YT.Player("yt-bg-player", {
          height: "2",
          width: "2",
          playerVars: playerVars,
          events: {
            onReady: function () {
              ytReady = true;
              try {
                ytPlayer.setVolume(TARGET_YT_VOLUME);
              } catch (e) {}
              if (pendingYtId && enabled && !pausedByVideo) {
                const idToPlay = pendingYtId;
                pendingYtId = null;
                currentYtId = idToPlay;
                try {
                  ytPlayer.loadVideoById(idToPlay);
                  ytPlayer.setVolume(TARGET_YT_VOLUME);
                  ytPlayer.playVideo();
                } catch (e) {}
              }
            },
            onStateChange: function (event) {
              if (
                window.YT &&
                event &&
                event.data === window.YT.PlayerState.ENDED &&
                enabled &&
                !pausedByVideo &&
                isYoutubeTrack(getCurrentTrack())
              ) {
                try {
                  ytPlayer.seekTo(0);
                  ytPlayer.playVideo();
                } catch (e) {}
              }
            },
            onError: function () {
              if (enabled && isYoutubeTrack(getCurrentTrack())) {
                magicToast.show(
                  "Trình duyệt đang giới hạn phát nhúng YouTube bài này — bạn vẫn có thể tận hưởng bảng màu Giáng Sinh mới nhé ✦",
                  4200
                );
              }
            },
          },
        });
      };

      if (window.YT && window.YT.Player) {
        initYtPlayer();
        return;
      }

      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof prevReady === "function") prevReady();
        initYtPlayer();
      };

      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      document.head.appendChild(tag);
    }

    function stopYoutubeImmediate() {
      pendingYtId = null;
      if (ytPlayer && ytReady) {
        try {
          ytPlayer.pauseVideo();
        } catch (e) {}
      }
    }

    function getBgAudio(src) {
      const targetSrc = src || "assets/audio/bg-music.mp3";
      if (!bgAudio) {
        bgAudio = new Audio(targetSrc);
        bgAudioSrc = targetSrc;
        bgAudio.loop = true;
        bgAudio.preload = "auto";
        bgAudio.volume = 0;
        // Dự phòng cho trình duyệt di động nếu thuộc tính loop không tự phát lại
        bgAudio.addEventListener("ended", function () {
          if (enabled && !pausedByVideo && !isYoutubeTrack(getCurrentTrack())) {
            bgAudio.currentTime = 0;
            bgAudio.play().catch(function () {});
          }
        });
      } else if (bgAudioSrc !== targetSrc) {
        bgAudio.pause();
        bgAudio.src = targetSrc;
        bgAudioSrc = targetSrc;
        bgAudio.currentTime = 0;
        bgAudio.load();
      }
      return bgAudio;
    }

    let currentYtVol = TARGET_YT_VOLUME;
    let giftRestoreTimer = null;

    function fadeBgVolume(toVolume, durationMs, onDone) {
      if (fadeTimer) {
        clearInterval(fadeTimer);
        fadeTimer = null;
      }
      const track = getCurrentTrack();
      if (isYoutubeTrack(track)) {
        const targetYt = Math.max(
          0,
          Math.min(100, Math.round((toVolume / TARGET_BG_VOLUME) * TARGET_YT_VOLUME))
        );
        if (!ytPlayer || !ytReady) {
          currentYtVol = targetYt;
          if (typeof onDone === "function") onDone();
          return;
        }
        let fromYt = currentYtVol;
        try {
          if (typeof ytPlayer.getVolume === "function") {
            const v = ytPlayer.getVolume();
            if (typeof v === "number" && !isNaN(v)) fromYt = v;
          }
        } catch (e) {}
        const steps = Math.max(1, Math.round((durationMs || 500) / 35));
        let step = 0;
        fadeTimer = setInterval(function () {
          step += 1;
          const ratio = Math.min(1, step / steps);
          const cur = Math.round(fromYt + (targetYt - fromYt) * ratio);
          currentYtVol = cur;
          try { ytPlayer.setVolume(cur); } catch (e) {}
          if (ratio >= 1) {
            clearInterval(fadeTimer);
            fadeTimer = null;
            if (typeof onDone === "function") onDone();
          }
        }, 35);
        return;
      }
      const audio = getBgAudio(track.src);
      const fromVolume = audio.volume;
      const steps = Math.max(1, Math.round((durationMs || 600) / 30));
      let step = 0;
      fadeTimer = setInterval(function () {
        step += 1;
        const ratio = Math.min(1, step / steps);
        audio.volume = Math.max(0, Math.min(1, fromVolume + (toVolume - fromVolume) * ratio));
        if (ratio >= 1) {
          clearInterval(fadeTimer);
          fadeTimer = null;
          if (typeof onDone === "function") onDone();
        }
      }, 30);
    }

    function restoreBgVolume(durationMs) {
      if (giftRestoreTimer) {
        clearTimeout(giftRestoreTimer);
        giftRestoreTimer = null;
      }
      if (preloadedRiser && !preloadedRiser.paused) {
        try { preloadedRiser.pause(); preloadedRiser.currentTime = 0; } catch (e) {}
      }
      if (!enabled || pausedByVideo) return;
      fadeBgVolume(TARGET_BG_VOLUME, durationMs || 850);
    }

    function startBgMusic(fadeInMs) {
      if (!enabled || pausedByVideo) return;
      const track = getCurrentTrack();
      if (isYoutubeTrack(track)) {
        if (bgAudio && !bgAudio.paused) {
          bgAudio.pause();
        }
        loadYoutubeApi();
        if (ytPlayer && ytReady) {
          try {
            if (currentYtId !== track.youtubeId) {
              currentYtId = track.youtubeId;
              ytPlayer.loadVideoById(track.youtubeId);
            } else {
              ytPlayer.playVideo();
            }
            currentYtVol = 2;
            ytPlayer.setVolume(2);
            fadeBgVolume(TARGET_BG_VOLUME, fadeInMs || 900);
          } catch (e) {}
        } else {
          pendingYtId = track.youtubeId;
        }
        return;
      }

      stopYoutubeImmediate();
      const audio = getBgAudio(track.src);
      audio.volume = 0.01;
      const p = audio.play();
      if (p && typeof p.then === "function") {
        p.then(function () {
          fadeBgVolume(TARGET_BG_VOLUME, fadeInMs || 1100);
        }).catch(function () {});
      } else {
        fadeBgVolume(TARGET_BG_VOLUME, fadeInMs || 1100);
      }
    }

    function stopBgMusic(immediate) {
      stopYoutubeImmediate();
      if (!bgAudio) return;
      if (immediate) {
        if (fadeTimer) {
          clearInterval(fadeTimer);
          fadeTimer = null;
        }
        bgAudio.pause();
        bgAudio.volume = 0;
        return;
      }
      fadeBgVolume(0, 420, function () {
        if (bgAudio && (!enabled || pausedByVideo || isYoutubeTrack(getCurrentTrack()))) {
          bgAudio.pause();
        }
      });
    }

    function ensureContext() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(function () {});
      }
      if (!noiseBuffer && ctx) {
        const len = Math.floor(ctx.sampleRate * 0.5);
        noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      return ctx;
    }

    // Tổng hợp tiếng chuông pha lê / celesta thật với 4 hòa âm + tiếng chạm búa + ngân nhẹ
    function playCrystalBell(freq, durationSec, volume, delaySec) {
      const audioCtx = ensureContext();
      if (!audioCtx || !freq) return;
      const start = audioCtx.currentTime + (delaySec || 0);

      const master = audioCtx.createGain();
      master.gain.setValueAtTime(1, start);
      master.connect(audioCtx.destination);

      // Tạo echo ngân nhẹ 130ms cho cảm giác không gian phòng ấm áp
      const delay = audioCtx.createDelay();
      delay.delayTime.setValueAtTime(0.13, start);
      const echoGain = audioCtx.createGain();
      echoGain.gain.setValueAtTime(0.24, start);
      master.connect(delay);
      delay.connect(echoGain);
      echoGain.connect(audioCtx.destination);

      // 4 hòa âm tự nhiên của chuông kim loại / celesta
      const partials = [
        { ratio: 1.0, amp: 1.0, decay: durationSec },
        { ratio: 2.0, amp: 0.34, decay: durationSec * 0.65 },
        { ratio: 2.756, amp: 0.16, decay: durationSec * 0.42 },
        { ratio: 4.07, amp: 0.08, decay: durationSec * 0.28 },
      ];

      partials.forEach(function (p) {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq * p.ratio, start);

        const peak = Math.max(0.0002, volume * p.amp);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(peak, start + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, start + p.decay);

        osc.connect(g);
        g.connect(master);
        osc.start(start);
        osc.stop(start + p.decay + 0.04);
      });

      // Tiếng búa chạm kim loại siêu nhẹ (12ms) giúp tiếng chuông nghe "thật" hẳn
      if (noiseBuffer) {
        const hit = audioCtx.createBufferSource();
        hit.buffer = noiseBuffer;
        const bp = audioCtx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(Math.min(7000, freq * 3.5), start);
        bp.Q.setValueAtTime(3.2, start);
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(volume * 0.35, start);
        ng.gain.exponentialRampToValueAtTime(0.0001, start + 0.025);
        hit.connect(bp);
        bp.connect(ng);
        ng.connect(audioCtx.destination);
        hit.start(start);
        hit.stop(start + 0.03);
      }
    }

    // Nốt đệm trầm ấm cho hộp nhạc
    function playWarmBass(freq, durationSec, volume, delaySec) {
      const audioCtx = ensureContext();
      if (!audioCtx || !freq) return;
      const start = audioCtx.currentTime + (delaySec || 0);
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(volume, start + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + durationSec + 0.05);
    }

    // Tiếng chuông xe tuần lộc leng keng (Sleigh bells shimmer) — luôn phát SFX kể cả khi tắt nhạc nền
    function playSleighBells(delaySec) {
      if (pausedByVideo) return;
      const audioCtx = ensureContext();
      if (!audioCtx || !noiseBuffer) return;

      const base = audioCtx.currentTime + (delaySec || 0);
      [0, 0.09, 0.19, 0.31].forEach(function (offset, idx) {
        const t = base + offset;
        const src = audioCtx.createBufferSource();
        src.buffer = noiseBuffer;

        const filter = audioCtx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(5800 + idx * 450, t);
        filter.Q.setValueAtTime(4.5, t);

        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.055, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

        src.connect(filter);
        filter.connect(g);
        g.connect(audioCtx.destination);
        src.start(t);
        src.stop(t + 0.18);

        playCrystalBell(2637 + idx * 240, 0.22, 0.018, (delaySec || 0) + offset);
      });
    }

    // Tổng hợp tiếng cười "Ho! Ho! Ho!" trầm ấm của Ông Già Noel (Formant Synthesis)
    function playSynthesizedSantaLaugh() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;

      // 3 nhịp "Hô — Hô — Hô!" với cao độ nam trầm giảm dần vui vẻ
      const syllables = [
        { offset: 0.0, f0Start: 146, f0End: 108, dur: 0.27, vol: 0.24 },
        { offset: 0.34, f0Start: 138, f0End: 98, dur: 0.29, vol: 0.26 },
        { offset: 0.7, f0Start: 130, f0End: 84, dur: 0.38, vol: 0.28 },
      ];

      // 3 tần số formant đặc trưng của nguyên âm "Ô" giọng nam trầm
      const formants = [
        { freq: 450, Q: 4.2, gain: 1.0 },
        { freq: 860, Q: 5.0, gain: 0.72 },
        { freq: 2350, Q: 6.5, gain: 0.24 },
      ];

      syllables.forEach(function (syl) {
        const t0 = audioCtx.currentTime + syl.offset;

        // 1. Tiếng hơi bật chữ "H" ở đầu mỗi nhịp cười
        if (noiseBuffer) {
          const breath = audioCtx.createBufferSource();
          breath.buffer = noiseBuffer;
          const hFilter = audioCtx.createBiquadFilter();
          hFilter.type = "bandpass";
          hFilter.frequency.setValueAtTime(920, t0);
          hFilter.Q.setValueAtTime(1.8, t0);
          const hGain = audioCtx.createGain();
          hGain.gain.setValueAtTime(0.0001, t0);
          hGain.gain.linearRampToValueAtTime(0.085, t0 + 0.025);
          hGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
          breath.connect(hFilter);
          hFilter.connect(hGain);
          hGain.connect(audioCtx.destination);
          breath.start(t0);
          breath.stop(t0 + 0.1);
        }

        // 2. Dây thanh quản (sawtooth trầm + rung nhẹ vibrato) đi qua 3 bộ lọc formant
        const voiceOsc = audioCtx.createOscillator();
        voiceOsc.type = "sawtooth";
        voiceOsc.frequency.setValueAtTime(syl.f0Start, t0 + 0.03);
        voiceOsc.frequency.exponentialRampToValueAtTime(syl.f0End, t0 + syl.dur);

        const vibrato = audioCtx.createOscillator();
        const vibGain = audioCtx.createGain();
        vibrato.frequency.setValueAtTime(5.5, t0);
        vibGain.gain.setValueAtTime(3.2, t0);
        vibrato.connect(vibGain);
        vibGain.connect(voiceOsc.frequency);

        const env = audioCtx.createGain();
        env.gain.setValueAtTime(0.0001, t0 + 0.02);
        env.gain.linearRampToValueAtTime(syl.vol, t0 + 0.075);
        env.gain.setValueAtTime(syl.vol * 0.85, t0 + syl.dur * 0.65);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + syl.dur + 0.05);

        // Lọc thông thấp nhẹ cho âm giọng ấm, không bị rè
        const warmth = audioCtx.createBiquadFilter();
        warmth.type = "lowpass";
        warmth.frequency.setValueAtTime(2800, t0);

        formants.forEach(function (f) {
          const bp = audioCtx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.setValueAtTime(f.freq, t0);
          bp.Q.setValueAtTime(f.Q, t0);
          const fg = audioCtx.createGain();
          fg.gain.setValueAtTime(f.gain, t0);
          voiceOsc.connect(bp);
          bp.connect(fg);
          fg.connect(warmth);
        });

        warmth.connect(env);
        env.connect(audioCtx.destination);

        voiceOsc.start(t0 + 0.02);
        vibrato.start(t0 + 0.02);
        voiceOsc.stop(t0 + syl.dur + 0.07);
        vibrato.stop(t0 + syl.dur + 0.07);
      });

      // Kèm tiếng chuông xe tuần lộc leng keng ngay sau tiếng cười
      playSleighBells(0.18, true);
    }

    // Tiếng chuông pha lê trong trẻo khi bấm ảnh / nút / thơm má / xếp ảnh — luôn phát SFX kể cả khi tắt nhạc nền
    function playSparkle() {
      if (pausedByVideo) return;
      playCrystalBell(1318.51, 0.55, 0.038, 0);
      playCrystalBell(1567.98, 0.62, 0.032, 0.055);
      playCrystalBell(2093.0, 0.72, 0.024, 0.11);
    }

    // Chuỗi chuông phép thuật chạy lên khi cuộn thư mở ra kiểu Harry Potter
    function playMagicUnroll() {
      if (pausedByVideo) return;
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
      notes.forEach(function (f, i) {
        playCrystalBell(f, 0.72, 0.032, i * 0.09);
      });
    }

    // Nhạc Riser kịch tính 2.35s khi mở hộp quà (ưu tiên assets/audio/gift-riser.mp3, fallback Cinematic Riser Web Audio)
    function playSynthesizedRiser() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const dur = 2.32;

      // 1. Sub-bass & harmonic swell tăng dần đều, ấm áp không gắt
      const swellOsc = audioCtx.createOscillator();
      swellOsc.type = "sawtooth";
      swellOsc.frequency.setValueAtTime(65.41, now);
      swellOsc.frequency.exponentialRampToValueAtTime(146.83, now + dur);

      const swellFilter = audioCtx.createBiquadFilter();
      swellFilter.type = "lowpass";
      swellFilter.frequency.setValueAtTime(160, now);
      swellFilter.frequency.exponentialRampToValueAtTime(1400, now + dur);
      swellFilter.Q.setValueAtTime(2.2, now);

      const swellGain = audioCtx.createGain();
      swellGain.gain.setValueAtTime(0.001, now);
      swellGain.gain.exponentialRampToValueAtTime(0.085, now + dur * 0.92);
      swellGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.08);

      swellOsc.connect(swellFilter);
      swellFilter.connect(swellGain);
      swellGain.connect(audioCtx.destination);
      swellOsc.start(now);
      swellOsc.stop(now + dur + 0.1);

      // 2. Luồng gió ánh sáng (Air Whoosh Riser) quét tần số tăng kịch tính
      if (noiseBuffer) {
        const whoosh = audioCtx.createBufferSource();
        whoosh.buffer = noiseBuffer;
        whoosh.loop = true;

        const bp = audioCtx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(320, now);
        bp.frequency.exponentialRampToValueAtTime(4800, now + dur);
        bp.Q.setValueAtTime(2.8, now);

        const wg = audioCtx.createGain();
        wg.gain.setValueAtTime(0.001, now);
        wg.gain.exponentialRampToValueAtTime(0.07, now + dur * 0.94);
        wg.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.06);

        whoosh.connect(bp);
        bp.connect(wg);
        wg.connect(audioCtx.destination);
        whoosh.start(now);
        whoosh.stop(now + dur + 0.08);
      }

      // 3. Chuỗi chuông pha lê tăng tốc về cao trào
      const steps = [
        [523.25, 0.2], [587.33, 0.62], [659.25, 0.98],
        [783.99, 1.3], [880.0, 1.56], [987.77, 1.78],
        [1046.5, 1.96], [1174.66, 2.12], [1318.5, 2.24],
      ];
      steps.forEach(function (pair, i) {
        playCrystalBell(pair[0], 0.36, 0.018 + i * 0.003, pair[1]);
      });
    }

    // Khởi tạo sẵn gift-riser.mp3 (đã cắt đoạn im lặng & chuẩn hóa âm lượng) để phát tức thì không trễ
    let preloadedRiser = null;
    function getRiserAudio() {
      if (!preloadedRiser) {
        preloadedRiser = new Audio("assets/audio/gift-riser.mp3");
        preloadedRiser.preload = "auto";
        preloadedRiser.volume = 0.88;
      }
      return preloadedRiser;
    }

    function playGiftTension() {
      if (pausedByVideo) return;
      if (giftRestoreTimer) {
        clearTimeout(giftRestoreTimer);
        giftRestoreTimer = null;
      }
      if (enabled && !pausedByVideo) {
        fadeBgVolume(0.06, 220);
        // Dự phòng an toàn: luôn tự khôi phục âm lượng đầy đủ sau màn mở quà
        giftRestoreTimer = setTimeout(function () {
          restoreBgVolume(900);
        }, 6200);
      }
      try {
        const riserAudio = getRiserAudio();
        riserAudio.currentTime = 0;
        riserAudio.volume = 0.88;
        let fellBack = false;
        const fallback = function () {
          if (fellBack) return;
          fellBack = true;
          playSynthesizedRiser();
        };
        riserAudio.addEventListener("error", fallback, { once: true });
        const p = riserAudio.play();
        if (p && typeof p.catch === "function") {
          p.catch(fallback);
        }
      } catch (err) {
        playSynthesizedRiser();
      }
    }

    // Chùm chuông lễ hội tưng bừng — luôn phát SFX kể cả khi tắt nhạc nền
    function playCelebrationFanfare() {
      if (pausedByVideo) return;
      const fanfare = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0];
      fanfare.forEach(function (f, i) {
        playCrystalBell(f, 0.85, 0.042, i * 0.075);
      });
      playSleighBells(0.12);
    }

    // Phát tiếng cười Ông Già Noel thật (assets/audio/santa-laugh.mp3) — luôn phát SFX kể cả khi tắt nhạc nền
    let currentSantaAudio = null;

    function playSantaMagic() {
      if (pausedByVideo) return;
      try {
        if (currentSantaAudio) {
          currentSantaAudio.pause();
          currentSantaAudio.currentTime = 0;
        }
        const audio = new Audio("assets/audio/santa-laugh.mp3");
        audio.volume = 0.36;
        currentSantaAudio = audio;
        let fellBack = false;
        const fallback = function () {
          if (fellBack) return;
          fellBack = true;
          playSynthesizedSantaLaugh();
        };
        if (enabled && !pausedByVideo) {
          fadeBgVolume(0.12, 180);
          let bgRestored = false;
          const restoreBg = function () {
            if (bgRestored) return;
            bgRestored = true;
            if (enabled && !pausedByVideo) {
              fadeBgVolume(TARGET_BG_VOLUME, 700);
            }
          };
          audio.addEventListener("ended", restoreBg, { once: true });
          audio.addEventListener("error", restoreBg, { once: true });
          setTimeout(restoreBg, 3800);
        }
        audio.addEventListener("error", fallback, { once: true });
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(function () {
            fallback();
            if (enabled && !pausedByVideo) {
              setTimeout(function () { fadeBgVolume(TARGET_BG_VOLUME, 700); }, 1800);
            }
          });
        }
      } catch (err) {
        playSynthesizedSantaLaugh();
      }
    }

    // Phát tiếng cười / bi bô thật của bé Haha (assets/audio/haha-laugh.mp3)
    let currentHahaAudio = null;

    function playHahaLaugh(src, onStateChange) {
      if (pausedByVideo) return;
      const notify = function (isPlaying) {
        if (typeof onStateChange === "function") onStateChange(isPlaying);
      };

      if (currentHahaAudio && !currentHahaAudio.paused) {
        currentHahaAudio.pause();
        currentHahaAudio.currentTime = 0;
        notify(false);
        if (enabled && !pausedByVideo) {
          fadeBgVolume(TARGET_BG_VOLUME, 500);
        }
        return;
      }

      const audioSrc = src || "assets/audio/haha-laugh.mp3";
      try {
        const audio = new Audio(audioSrc);
        audio.volume = 0.85;
        currentHahaAudio = audio;
        let endedOrFailed = false;

        const finish = function (isError) {
          if (endedOrFailed) return;
          endedOrFailed = true;
          notify(false);
          if (enabled && !pausedByVideo) {
            fadeBgVolume(TARGET_BG_VOLUME, 600);
          }
          if (isError) {
            playCelebrationFanfare(true);
            magicToast.show(
              "Bố mẹ sắp thêm file tiếng cười của Haha (assets/audio/haha-laugh.mp3) nhé! ♥",
              3400
            );
          }
        };

        if (enabled && !pausedByVideo) {
          fadeBgVolume(0.08, 180);
        }
        notify(true);
        audio.addEventListener("ended", function () {
          finish(false);
        }, { once: true });
        audio.addEventListener("error", function () {
          finish(true);
        }, { once: true });

        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(function () {
            finish(true);
          });
        }
      } catch (err) {
        notify(false);
        playCelebrationFanfare(true);
      }
    }

    function syncButton() {
      const btn = document.getElementById("sound-toggle");
      if (!btn) return;
      btn.classList.toggle("is-playing", enabled);
      document.body.classList.toggle("sound-is-playing", enabled);
      btn.setAttribute("aria-pressed", enabled ? "true" : "false");
      btn.setAttribute(
        "aria-label",
        enabled ? "Tắt âm thanh Giáng Sinh" : "Bật âm thanh Giáng Sinh"
      );
      const label = btn.querySelector(".sound-toggle-label");
      if (label) {
        label.textContent = enabled ? "Đang bật" : "Âm thanh";
      }
    }

    function toggle() {
      enabled = !enabled;
      syncButton();
      if (enabled) {
        ensureContext();
        playSleighBells(0);
        if (!pausedByVideo) {
          startBgMusic();
        }
        const cur = getCurrentTrack();
        magicToast.show("♫ Đang phát: " + cur.title + " ✦", 2600);
      } else {
        stopBgMusic(false);
      }
      if (typeof onPlaylistChange === "function") onPlaylistChange();
    }

    function selectTrack(index) {
      const list = getTracks();
      if (index < 0 || index >= list.length) return;
      const changed = currentTrackIndex !== index;
      currentTrackIndex = index;
      const track = list[currentTrackIndex];
      applyChristmasTheme(track.theme);
      ensureContext();
      playSparkle();
      if (snowField && typeof snowField.flurry === "function") {
        snowField.flurry(2800, 32);
      }
      enabled = true;
      syncButton();
      if (changed) {
        if (bgAudio && !bgAudio.paused) bgAudio.pause();
        if (isYoutubeTrack(track)) {
          currentYtId = "";
        } else {
          stopYoutubeImmediate();
        }
      }
      if (!pausedByVideo) {
        startBgMusic();
      }
      if (typeof onPlaylistChange === "function") onPlaylistChange();
      magicToast.show(
        "♫ " + track.title + " · Sắc màu " + track.theme.name + " ✦",
        3200
      );
    }

    function enableIfNeeded() {
      if (enabled) return;
      enabled = true;
      syncButton();
      ensureContext();
      if (!pausedByVideo) {
        startBgMusic();
      }
      if (typeof onPlaylistChange === "function") onPlaylistChange();
    }

    function pauseForVideo() {
      pausedByVideo = true;
      stopBgMusic(true);
    }

    function resumeAfterVideo() {
      pausedByVideo = false;
      if (enabled) {
        startBgMusic();
      }
    }

    function init() {
      const btn = document.getElementById("sound-toggle");
      if (btn) {
        btn.addEventListener("click", toggle);
      }
      // Luôn ưu tiên bài đầu tiên (index 0) & chủ đề mặc định khi mở trang
      currentTrackIndex = 0;
      const first = getCurrentTrack();
      applyChristmasTheme(first.theme);
      syncButton();
      loadYoutubeApi();
      loadSavedAndCloudSongs();
    }

    function trackFitsSeason(track, seasonKey) {
      if (!track) return false;
      if (track.isContributed) {
        return !track.season || track.season === "all" || track.season === seasonKey;
      }
      if (Array.isArray(track.seasons) && track.seasons.length) {
        return track.seasons.indexOf(seasonKey) !== -1;
      }
      return (track.season || "winter") === seasonKey;
    }

    // Tự động chuyển nhạc mượt (fade out bài cũ -> fade in bài đầu tiên đúng chủ đề mới) khi đổi dịp lễ!
    function switchToSeasonMusic(seasonKey) {
      const list = getTracks();
      if (!list.length) return;
      const cur = list[currentTrackIndex];
      if (trackFitsSeason(cur, seasonKey)) return;

      let nextIdx = -1;
      for (let i = 0; i < list.length; i += 1) {
        if (trackFitsSeason(list[i], seasonKey)) {
          nextIdx = i;
          break;
        }
      }
      if (nextIdx === -1) nextIdx = 0;
      if (nextIdx === currentTrackIndex) return;

      const nextTrack = list[nextIdx];
      if (!enabled || pausedByVideo) {
        currentTrackIndex = nextIdx;
        if (typeof onPlaylistChange === "function") onPlaylistChange();
        return;
      }

      // Đang phát nhạc -> giảm âm mượt bài cũ 420ms rồi chuyển sang bài của chủ đề mới & tăng âm dần 950ms
      fadeBgVolume(0, 420, function () {
        if (bgAudio && !bgAudio.paused) bgAudio.pause();
        if (!isYoutubeTrack(nextTrack)) {
          stopYoutubeImmediate();
        } else {
          currentYtId = "";
        }
        currentTrackIndex = nextIdx;
        if (enabled && !pausedByVideo) {
          startBgMusic(950);
        }
        if (typeof onPlaylistChange === "function") onPlaylistChange();
        magicToast.show("♫ Chuyển nhạc theo chủ đề: " + nextTrack.title + " ✦", 2800);
      });
    }

    // Hiệu ứng âm thanh riêng cho từng dịp lễ Việt Nam (không phát tiếng Ho-Ho-Ho ở dịp khác Noel!)
    function playSeasonalMagic(seasonKey) {
      if (pausedByVideo) return;
      const s = seasonKey || "winter";
      if (s === "winter") {
        playSantaMagic();
        return;
      }
      const ac = ensureContext();
      if (!ac) {
        playSparkle();
        return;
      }
      const now = ac.currentTime;

      if (s === "spring") {
        // Tết Nguyên Đán: chuỗi chuông ngũ cung xuân rộn ràng + pháo lách tách vui tai
        const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
        notes.forEach(function (freq, i) {
          playCrystalBell(freq, 0.45, 0.036, i * 0.065);
        });
        [0.05, 0.14, 0.24, 0.35, 0.44].forEach(function (delay) {
          try {
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(1400 + Math.random() * 900, now + delay);
            osc.frequency.exponentialRampToValueAtTime(220, now + delay + 0.045);
            gain.gain.setValueAtTime(0.055, now + delay);
            gain.gain.exponentialRampToValueAtTime(0.0005, now + delay + 0.05);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(now + delay);
            osc.stop(now + delay + 0.055);
          } catch (e) {}
        });
      } else if (s === "liberation" || s === "national") {
        // 30/4 & 2/9: khúc kèn fanfare rạng rỡ hào hùng
        [392.0, 523.25, 659.25, 783.99, 1046.5].forEach(function (freq, i) {
          playCrystalBell(freq, 0.65, 0.044, i * 0.075);
        });
      } else if (s === "summer") {
        // Mùa Hè & 1/6: tiếng bong bóng "bộp bộp" vui nhộn + marimba tươi sáng
        [0, 0.11, 0.23].forEach(function (delay, i) {
          try {
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = "sine";
            const base = 360 + i * 110;
            osc.frequency.setValueAtTime(base, now + delay);
            osc.frequency.exponentialRampToValueAtTime(base * 2.4, now + delay + 0.08);
            gain.gain.setValueAtTime(0.06, now + delay);
            gain.gain.exponentialRampToValueAtTime(0.0008, now + delay + 0.09);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(now + delay);
            osc.stop(now + delay + 0.095);
          } catch (e) {}
        });
        [659.25, 783.99, 1046.5].forEach(function (f, i) {
          playCrystalBell(f, 0.35, 0.032, 0.18 + i * 0.06);
        });
      } else if (s === "gratitude") {
        // 27/7 Tri Ân: tiếng chuông đồng trầm ấm thanh tịnh
        [293.66, 440.0, 587.33].forEach(function (f, i) {
          playCrystalBell(f, 1.35, 0.028 - i * 0.006, i * 0.12);
        });
      } else if (s === "autumn") {
        // Tết Trung Thu: nhịp trống lân tùng-cắc vui tươi + ngũ cung đêm rằm
        [
          { t: 0, f1: 155, f2: 72 },
          { t: 0.12, f1: 310, f2: 180 },
          { t: 0.24, f1: 160, f2: 74 },
          { t: 0.34, f1: 165, f2: 76 },
          { t: 0.46, f1: 330, f2: 190 },
        ].forEach(function (hit) {
          try {
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(hit.f1, now + hit.t);
            osc.frequency.exponentialRampToValueAtTime(hit.f2, now + hit.t + 0.09);
            gain.gain.setValueAtTime(0.09, now + hit.t);
            gain.gain.exponentialRampToValueAtTime(0.0008, now + hit.t + 0.11);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(now + hit.t);
            osc.stop(now + hit.t + 0.12);
          } catch (e) {}
        });
        [659.25, 783.99, 987.77, 1318.5].forEach(function (f, i) {
          playCrystalBell(f, 0.45, 0.03, 0.08 + i * 0.09);
        });
      } else {
        // 23/11 Di Sản Văn Hóa: âm vang trống đồng + đàn tranh ngũ cung
        try {
          const drum = ac.createOscillator();
          const dg = ac.createGain();
          drum.type = "sine";
          drum.frequency.setValueAtTime(140, now);
          drum.frequency.exponentialRampToValueAtTime(64, now + 0.24);
          dg.gain.setValueAtTime(0.09, now);
          dg.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
          drum.connect(dg);
          dg.connect(ac.destination);
          drum.start(now);
          drum.stop(now + 0.28);
        } catch (e) {}
        [587.33, 659.25, 783.99, 880.0, 1174.66].forEach(function (f, i) {
          playCrystalBell(f, 0.55, 0.032, 0.05 + i * 0.075);
        });
      }
    }

    return {
      init: init,
      getTracks: getTracks,
      getCurrentIndex: function () { return currentTrackIndex; },
      getCurrentTrack: getCurrentTrack,
      isPlaying: function () { return enabled; },
      selectTrack: selectTrack,
      switchToSeasonMusic: switchToSeasonMusic,
      restoreBgVolume: restoreBgVolume,
      addContributedSong: addContributedSong,
      removeContributedSong: removeContributedSong,
      setOnPlaylistChange: function (fn) { onPlaylistChange = fn; },
      enableIfNeeded: enableIfNeeded,
      playSparkle: playSparkle,
      playMagicUnroll: playMagicUnroll,
      playGiftTension: playGiftTension,
      playSleighBells: playSleighBells,
      playCelebrationFanfare: playCelebrationFanfare,
      playSantaMagic: playSantaMagic,
      playSeasonalMagic: playSeasonalMagic,
      playHahaLaugh: playHahaLaugh,
      pauseForVideo: pauseForVideo,
      resumeAfterVideo: resumeAfterVideo,
    };
  })();

  /* --------------------------------------------------------------------------
     Hệ thống Tuyết 3D chiều sâu (xa nhỏ chậm — gần to nhanh) đa sắc & đa hình
     tự biến hóa mật độ, tốc độ, màu sắc và kiểu bông tuyết theo từng bài hát!
     -------------------------------------------------------------------------- */
  const snowField = (function createSnowField() {
    let canvas = null;
    let ctx = null;
    let width = 0;
    let height = 0;
    let flakes = [];
    let extraFlakes = [];
    let flurryUntil = 0;
    let rafId = null;

    let profile = CHRISTMAS_THEMES["nordic-pine"].snow;
    let songSnowProfile = profile;
    let seasonOverride = "auto";
    let bokehCache = {};

    const SEASON_PROFILES = {
      spring: {
        countDesktop: 48,
        countMobile: 26,
        speed: 0.94,
        wind: 0.34,
        swayAmp: 0.96,
        shapes: ["red-envelope", "peach-petal", "apricot-blossom", "red-envelope", "apricot-blossom", "peach-petal"],
        palette: [
          [249, 140, 172],
          [255, 198, 56],
          [214, 34, 42],
          [255, 224, 152],
        ],
      },
      summer: {
        countDesktop: 40,
        countMobile: 24,
        speed: -0.52, // Bong bóng nắng, chong chóng & đom đóm mùa hè bay nhẹ rực rỡ!
        wind: 0.16,
        swayAmp: 0.86,
        shapes: ["bubble", "pinwheel", "bubble", "firefly", "star-4"],
        palette: [
          [255, 218, 76],
          [104, 216, 236],
          [255, 168, 134],
          [148, 228, 166],
        ],
      },
      autumn: {
        countDesktop: 44,
        countMobile: 24,
        speed: 0.78,
        wind: 0.34,
        swayAmp: 0.9,
        shapes: ["lantern", "star-5", "autumn-leaf", "firefly", "lantern"],
        palette: [
          [242, 138, 48],
          [255, 210, 78],
          [216, 68, 44],
          [255, 236, 168],
        ],
      },
      liberation: {
        countDesktop: 42,
        countMobile: 24,
        speed: 0.88,
        wind: 0.36,
        swayAmp: 0.88,
        shapes: ["star-5", "ribbon", "star-5", "bokeh", "peach-petal"],
        palette: [
          [255, 214, 62],
          [218, 36, 44],
          [255, 238, 148],
          [242, 174, 42],
        ],
      },
      national: {
        countDesktop: 42,
        countMobile: 24,
        speed: 0.88,
        wind: 0.36,
        swayAmp: 0.88,
        shapes: ["star-5", "ribbon", "star-5", "lotus-petal", "bokeh"],
        palette: [
          [255, 214, 62],
          [218, 36, 44],
          [255, 238, 148],
          [248, 182, 198],
        ],
      },
      gratitude: {
        countDesktop: 30,
        countMobile: 18,
        speed: 0.52,
        wind: 0.14,
        swayAmp: 0.68,
        shapes: ["lotus-petal", "firefly", "lotus-petal", "bokeh"],
        palette: [
          [244, 178, 194],
          [248, 210, 126],
          [255, 238, 198],
          [232, 144, 166],
        ],
      },
      culture: {
        countDesktop: 36,
        countMobile: 20,
        speed: 0.68,
        wind: 0.22,
        swayAmp: 0.78,
        shapes: ["bronze-sun", "lotus-petal", "autumn-leaf", "bokeh"],
        palette: [
          [224, 174, 72],
          [248, 218, 146],
          [238, 166, 178],
          [198, 134, 56],
        ],
      },
    };

    // Tự động nhận diện đầy đủ các dịp lễ trọng đại & 4 mùa của Việt Nam
    function detectAutoSeason() {
      const now = new Date();
      const m = now.getMonth() + 1;
      const d = now.getDate();
      if ((m === 4 && d >= 26) || (m === 5 && d <= 3)) return "liberation";
      if (m === 7 && d >= 25 && d <= 28) return "gratitude";
      if ((m === 8 && d >= 28) || (m === 9 && d <= 4)) return "national";
      if (m === 11 && d >= 18 && d <= 25) return "culture";
      if ((m === 11 && d >= 26) || m === 12 || (m === 1 && d <= 10)) return "winter";
      if ((m === 1 && d > 10) || m === 2 || m === 3) return "spring";
      if (m >= 4 && m <= 7) return "summer";
      return "autumn";
    }

    function computeParticleRadius(shape, z) {
      if (shape === "bokeh" || shape === "firefly" || shape === "bubble") {
        return 3.2 + z * z * 9.5;
      }
      if (
        shape === "red-envelope" ||
        shape === "lantern" ||
        shape === "pinwheel" ||
        shape === "apricot-blossom" ||
        shape === "peach-petal" ||
        shape === "lotus-petal" ||
        shape === "star-5" ||
        shape === "ribbon" ||
        shape === "bronze-sun"
      ) {
        return 3.2 + z * z * 7.2;
      }
      return 1.6 + z * z * 5.8;
    }

    function applyActiveProfile() {
      const resolved = seasonOverride === "auto" ? detectAutoSeason() : seasonOverride;
      profile = resolved === "winter" ? songSnowProfile : (SEASON_PROFILES[resolved] || songSnowProfile);
      if (!width) return;
      const target = getTargetCount();
      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        f.rgb = pickFrom(profile.palette);
        f.shape = pickFrom(profile.shapes);
        const speedMul = profile.speed || 1;
        f.speedY = (0.22 + f.z * f.z * 1.18) * speedMul;
        f.r = computeParticleRadius(f.shape, f.z);
      }
      while (flakes.length < target) {
        flakes.push(makeFlake(true, false));
      }
      if (flakes.length > target) {
        flakes.length = target;
      }
      flakes.sort(function (a, b) { return a.z - b.z; });
    }

    function setSeason(mode) {
      seasonOverride = mode || "auto";
      applyActiveProfile();
    }

    function getBokehSprite(rgb) {
      const key = rgb[0] + "," + rgb[1] + "," + rgb[2];
      if (bokehCache[key]) return bokehCache[key];
      const off = document.createElement("canvas");
      off.width = 48;
      off.height = 48;
      const octx = off.getContext("2d");
      const g = octx.createRadialGradient(24, 24, 0, 24, 24, 24);
      g.addColorStop(0, "rgba(" + key + ", 0.85)");
      g.addColorStop(0.55, "rgba(" + key + ", 0.36)");
      g.addColorStop(1, "rgba(" + key + ", 0)");
      octx.fillStyle = g;
      octx.fillRect(0, 0, 48, 48);
      bokehCache[key] = off;
      return off;
    }

    function getTargetCount() {
      const desktop = profile.countDesktop || 36;
      const mobile = Math.min(28, profile.countMobile || 22);
      return width < 640 ? mobile : desktop;
    }

    function pickFrom(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    function resize() {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const dprCap = width < 768 ? 1.25 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function makeFlake(randomY, isSparkleBoost) {
      // Nguyên lý xa gần 3D: z từ 0.18 (rất xa, nhỏ, rơi chậm) -> 1.0 (gần, to, rơi nhanh, sắc nét)
      const zRaw = isSparkleBoost ? 0.48 + Math.random() * 0.52 : Math.pow(Math.random(), 1.25);
      const z = 0.18 + zRaw * 0.82;
      const resolved = seasonOverride === "auto" ? detectAutoSeason() : seasonOverride;
      const shape = isSparkleBoost
        ? resolved === "winter"
          ? pickFrom(["star-4", "crystal-6", pickFrom(profile.shapes)])
          : pickFrom(profile.shapes)
        : pickFrom(profile.shapes);
      const rgb = pickFrom(profile.palette);
      const baseR = computeParticleRadius(shape, z);
      const speedMul = profile.speed || 1;
      const baseSpeedY = (0.22 + z * z * 1.18) * speedMul * (isSparkleBoost ? 1.55 : 1);

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -18 - Math.random() * 80,
        z: z,
        r: isSparkleBoost ? baseR * 1.18 : baseR,
        speedY: baseSpeedY,
        windFactor: 0.25 + z * 0.95,
        swayFactor: 0.22 + z * 0.88,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 0.008 + z * 0.016,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (0.01 + z * 0.024),
        alpha: isSparkleBoost ? 0.62 + z * 0.34 : 0.24 + z * 0.66,
        shape: shape,
        rgb: rgb,
      };
    }

    function setTheme(theme) {
      if (!theme || !theme.snow) return;
      songSnowProfile = theme.snow;
      applyActiveProfile();
    }

    function drawCrystal6(x, y, r, rot, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.85, r * 0.2);
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i * Math.PI) / 3;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        ctx.moveTo(0, 0);
        ctx.lineTo(cos * r * 1.45, sin * r * 1.45);
        // Nhánh tinh thể nhỏ hình chữ V khi bông tuyết đủ gần (3D chi tiết)
        if (r > 2.6) {
          const bx = cos * r * 0.85;
          const by = sin * r * 0.85;
          const bLen = r * 0.42;
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a + 0.6) * bLen, by + Math.sin(a + 0.6) * bLen);
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a - 0.6) * bLen, by + Math.sin(a - 0.6) * bLen);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    function drawStar(x, y, r, rot, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * r * 1.75, Math.sin(a) * r * 1.75);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.45, Math.sin(a + Math.PI / 4) * r * 0.45);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawDiamond(x, y, r, rot, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.55);
      ctx.lineTo(r * 0.9, 0);
      ctx.lineTo(0, r * 1.55);
      ctx.lineTo(-r * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawHeartSnow(x, y, r, rot, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot * 0.35);
      const s = r * 1.15;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.45);
      ctx.bezierCurveTo(-s * 1.1, -s * 0.3, -s * 0.65, -s * 1.15, 0, -s * 0.42);
      ctx.bezierCurveTo(s * 0.65, -s * 1.15, s * 1.1, -s * 0.3, 0, s * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawBokeh(x, y, r, rgb, alpha) {
      const sprite = getBokehSprite(rgb);
      const rad = r * 1.45;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.drawImage(sprite, x - rad, y - rad, rad * 2, rad * 2);
      ctx.restore();
    }

    function drawPeachPetal(x, y, r, rot, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.4);
      ctx.bezierCurveTo(r * 1.15, -r * 0.75, r * 0.95, r * 0.85, 0, r * 1.35);
      ctx.bezierCurveTo(-r * 0.95, r * 0.85, -r * 1.15, -r * 0.75, 0, -r * 1.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawApricotBlossom(x, y, r, rot, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      for (let i = 0; i < 5; i += 1) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.85, r * 0.45, r * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(218, 128, 32, 0.85)";
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.2, r * 0.28), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawAutumnLeaf(x, y, r, rot, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.65);
      ctx.quadraticCurveTo(r * 1.2, -r * 0.3, 0, r * 1.65);
      ctx.quadraticCurveTo(-r * 1.2, -r * 0.3, 0, -r * 1.65);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawLantern(x, y, r, rot, color) {
      const s = Math.max(4.5, r * 1.15);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot * 0.25);
      ctx.fillStyle = "rgba(255, 224, 128, 0.24)";
      ctx.beginPath();
      ctx.arc(0, 0, s * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.72, s * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFD768";
      ctx.fillRect(-s * 0.32, -s * 0.98, s * 0.64, s * 0.2);
      ctx.fillRect(-s * 0.28, s * 0.82, s * 0.56, s * 0.18);
      ctx.strokeStyle = "#FFD768";
      ctx.lineWidth = Math.max(1, s * 0.14);
      ctx.beginPath();
      ctx.moveTo(0, s * 1.0);
      ctx.lineTo(0, s * 1.5);
      ctx.stroke();
      ctx.restore();
    }

    function drawBubble(x, y, r, rgb, alpha) {
      const rad = Math.max(3.5, r * 1.12);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(" + rgb[0] + ", " + rgb[1] + ", " + rgb[2] + ", " + (alpha * 0.22).toFixed(2) + ")";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, " + Math.min(0.85, alpha * 0.75).toFixed(2) + ")";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, " + Math.min(0.9, alpha * 0.85).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(x - rad * 0.34, y - rad * 0.34, Math.max(1.1, rad * 0.24), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawRedEnvelope(x, y, r, rot, alpha) {
      const w = Math.max(8, r * 1.65);
      const h = w * 1.38;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot * 0.45);
      ctx.globalAlpha = Math.min(1, alpha * 1.15);
      ctx.fillStyle = "#C91C24";
      ctx.strokeStyle = "#F7CC5E";
      ctx.lineWidth = Math.max(1, w * 0.09);
      ctx.beginPath();
      ctx.rect(-w / 2, -h / 2, w, h);
      ctx.fill();
      ctx.stroke();
      // Nắp phong bao lì xì + đồng xu vàng may mắn ở giữa
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h * 0.22);
      ctx.quadraticCurveTo(0, h * 0.08, w / 2, -h * 0.22);
      ctx.stroke();
      ctx.fillStyle = "#FFE078";
      ctx.beginPath();
      ctx.arc(0, h * 0.02, Math.max(1.8, w * 0.2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawStar5(x, y, r, rot, color) {
      const outer = Math.max(4, r * 1.45);
      const inner = outer * 0.42;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const rad = i % 2 === 0 ? outer : inner;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawRibbon(x, y, r, rot, color) {
      const len = Math.max(8, r * 2.1);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2, r * 0.42);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, -len * 0.15);
      ctx.bezierCurveTo(-len * 0.15, -len * 0.55, len * 0.15, len * 0.55, len * 0.5, len * 0.15);
      ctx.stroke();
      ctx.restore();
    }

    function drawLotusPetal(x, y, r, rot, color) {
      const s = Math.max(4, r * 1.25);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.35);
      ctx.bezierCurveTo(s * 0.95, -s * 0.4, s * 0.78, s * 0.95, 0, s * 1.15);
      ctx.bezierCurveTo(-s * 0.78, s * 0.95, -s * 0.95, -s * 0.4, 0, -s * 1.35);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawPinwheel(x, y, r, rot, alpha) {
      const s = Math.max(5.5, r * 1.35);
      const colors = ["#FF6B8A", "#FFD24C", "#4AC8DE", "#72D68A"];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot * 1.8);
      ctx.globalAlpha = Math.min(0.95, alpha * 1.05);
      for (let i = 0; i < 4; i += 1) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = colors[i];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(s * 0.85, -s * 0.25);
        ctx.lineTo(s * 0.25, -s * 0.88);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#FFFDF6";
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.4, s * 0.18), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawBronzeSun(x, y, r, rot, color) {
      const s = Math.max(4.5, r * 1.25);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot * 0.6);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = Math.max(1, s * 0.14);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62);
        ctx.lineTo(Math.cos(a) * s * 1.28, Math.sin(a) * s * 1.28);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawParticle(p, alpha) {
      const rgb = p.rgb;
      const color = "rgba(" + rgb[0] + ", " + rgb[1] + ", " + rgb[2] + ", " + alpha.toFixed(2) + ")";

      // Lớp gần (z > 0.78) vẽ thêm quầng sáng nhẹ GPU-friendly thay cho shadowBlur
      if (
        p.z > 0.78 &&
        p.shape !== "bokeh" &&
        p.shape !== "firefly" &&
        p.shape !== "bubble" &&
        p.shape !== "lantern" &&
        p.shape !== "red-envelope" &&
        p.shape !== "pinwheel"
      ) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 1.9, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + rgb[0] + ", " + rgb[1] + ", " + rgb[2] + ", " + (alpha * 0.16).toFixed(2) + ")";
        ctx.fill();
      }

      if (p.shape === "crystal-6") {
        drawCrystal6(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "star-4") {
        drawStar(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "star-5") {
        drawStar5(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "diamond") {
        drawDiamond(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "heart-snow") {
        drawHeartSnow(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "red-envelope") {
        drawRedEnvelope(p.x, p.y, p.r, p.rot, alpha);
      } else if (p.shape === "ribbon") {
        drawRibbon(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "lotus-petal") {
        drawLotusPetal(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "pinwheel") {
        drawPinwheel(p.x, p.y, p.r, p.rot, alpha);
      } else if (p.shape === "bronze-sun") {
        drawBronzeSun(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "peach-petal") {
        drawPeachPetal(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "apricot-blossom") {
        drawApricotBlossom(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "autumn-leaf") {
        drawAutumnLeaf(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "lantern") {
        drawLantern(p.x, p.y, p.r, p.rot, color);
      } else if (p.shape === "bubble") {
        drawBubble(p.x, p.y, p.r, rgb, alpha);
      } else if (p.shape === "bokeh" || p.shape === "firefly") {
        drawBokeh(p.x, p.y, p.r, rgb, alpha);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }

    let lastDrawTs = 0;
    let isMobileScrolling = false;
    let scrollCoolTimer = null;

    if (typeof window !== "undefined") {
      window.addEventListener(
        "scroll",
        function () {
          if (width >= 768) return;
          isMobileScrolling = true;
          clearTimeout(scrollCoolTimer);
          scrollCoolTimer = setTimeout(function () {
            isMobileScrolling = false;
          }, 150);
        },
        { passive: true }
      );
    }

    function draw(ts) {
      if (!ctx) return;
      // Khi đang mở hộp thoại toàn màn hình (Lightbox, Phim, Playlist, Gemini...) -> tạm nhường 100% GPU!
      if (document.body.classList.contains("no-scroll")) {
        lastDrawTs = ts || performance.now();
        rafId = requestAnimationFrame(draw);
        return;
      }
      // Trên điện thoại: bình thường ~36fps, lúc đang vuốt cuộn nhanh tự hạ ~20fps để cuộn dính tay 60fps tuyệt đối!
      const minInterval = width < 768 ? (isMobileScrolling ? 48 : 27) : 0;
      if (minInterval && ts && ts - lastDrawTs < minInterval) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const stepScale = minInterval && lastDrawTs && ts ? Math.min(2.2, (ts - lastDrawTs) / 16.67) : 1;
      lastDrawTs = ts || performance.now();

      ctx.clearRect(0, 0, width, height);
      const now = Date.now();
      const boost = (now < flurryUntil ? 1.85 : 1) * stepScale;
      const wind = profile.wind || 0;
      const swayAmp = profile.swayAmp || 0.45;

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        f.phase += f.phaseSpeed * boost;
        f.rot += f.rotSpeed * boost;
        f.y += f.speedY * boost;
        f.x += (wind * f.windFactor + Math.sin(f.phase) * swayAmp * f.swayFactor) * stepScale;

        if (f.y > height + 22) {
          flakes[i] = makeFlake(false, false);
          continue;
        }
        if (f.y < -28 && f.speedY < 0) {
          flakes[i] = makeFlake(false, false);
          flakes[i].y = height + 16;
          continue;
        }
        if (f.x < -22) f.x = width + 18;
        if (f.x > width + 22) f.x = -18;

        const shimmer = f.shape === "star-4" || f.shape === "firefly"
          ? 0.45 + 0.55 * Math.sin(f.phase * 2.4)
          : 1;
        drawParticle(f, Math.max(0.08, f.alpha * shimmer));
      }

      // Tuyết lấp lánh tăng cường khi đổi bài / mừng Ngày tròn 5 tháng / Phép màu Giáng Sinh
      for (let j = extraFlakes.length - 1; j >= 0; j -= 1) {
        const s = extraFlakes[j];
        s.phase += 0.04 * stepScale;
        s.rot += s.rotSpeed * 1.6 * stepScale;
        s.y += s.speedY * stepScale;
        s.x += (wind * s.windFactor + Math.sin(s.phase) * (swayAmp * 1.3)) * stepScale;
        const twinkle = 0.55 + 0.45 * Math.sin(s.phase * 2.5);
        drawParticle(s, Math.max(0, s.alpha * twinkle));

        if (s.y > height + 28) {
          extraFlakes.splice(j, 1);
        }
      }

      rafId = requestAnimationFrame(draw);
    }

    function flurry(durationMs, burstCount) {
      if (prefersReducedMotion || !width) return;
      flurryUntil = Math.max(flurryUntil, Date.now() + (durationMs || 3200));
      const add = burstCount || 36;
      for (let i = 0; i < add; i += 1) {
        extraFlakes.push(makeFlake(false, true));
      }
    }

    function init() {
      if (prefersReducedMotion) return;
      canvas = document.getElementById("snow-canvas");
      if (!canvas) return;
      ctx = canvas.getContext("2d");
      if (!ctx) return;

      resize();
      const count = getTargetCount();
      flakes = [];
      for (let i = 0; i < count; i += 1) {
        flakes.push(makeFlake(true, false));
      }
      flakes.sort(function (a, b) { return a.z - b.z; });

      window.addEventListener("resize", resize, { passive: true });
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        } else {
          lastDrawTs = 0;
          if (!rafId) rafId = requestAnimationFrame(draw);
        }
      });
      if (!rafId) draw();
    }

    return { init: init, flurry: flurry, setTheme: setTheme, setSeason: setSeason };
  })();

  /* --------------------------------------------------------------------------
     Pháo giấy lễ hội 3D (Festive Confetti Cannons) trên Canvas riêng
     -------------------------------------------------------------------------- */
  const confettiField = (function createConfettiField() {
    let canvas = null;
    let ctx = null;
    let width = 0;
    let height = 0;
    let pieces = [];
    let rafId = null;

    const defaultPalette = [
      "#DFBA70",
      "#C69B4B",
      "#8E2933",
      "#B83B47",
      "#1E4635",
      "#FFFDF9",
      "#F3D6D8",
    ];

    function getActiveConfettiPalette() {
      if (activeTheme && activeTheme.fx && Array.isArray(activeTheme.fx.confettiColors)) {
        return activeTheme.fx.confettiColors;
      }
      return defaultPalette;
    }

    let nextBurstId = 1;
    let activeCanvasBurstIds = [];

    function resize() {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const dprCap = width < 768 ? 1.25 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function trimOldCanvasBursts(newId) {
      activeCanvasBurstIds.push(newId);
      // Từ lần đúp liên tục thứ 5 trở đi: làm mờ & trôi nhanh các đợt cũ nhất để luôn mượt 60fps
      while (activeCanvasBurstIds.length >= 5) {
        const oldId = activeCanvasBurstIds.shift();
        for (let i = 0; i < pieces.length; i += 1) {
          if (pieces[i].burstId === oldId) {
            pieces[i].fastFade = true;
          }
        }
      }
      if (pieces.length > 220) {
        const excess = pieces.length - 180;
        for (let j = 0; j < excess; j += 1) {
          pieces[j].fastFade = true;
        }
      }
    }

    function spawnCannon(originX, originY, angleDeg, spreadDeg, count, burstId) {
      const activeColors = getActiveConfettiPalette();
      for (let i = 0; i < count; i += 1) {
        const angle =
          ((angleDeg + (Math.random() - 0.5) * spreadDeg) * Math.PI) / 180;
        const speed = 7.2 + Math.random() * 10.2;
        const isRibbon = Math.random() < 0.62;
        const sizeScale = 0.6 + Math.random() * 1.15;
        pieces.push({
          burstId: burstId || 0,
          fastFade: false,
          x: originX,
          y: originY,
          px: originX,
          py: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: (isRibbon ? 5 + Math.random() * 5 : 6 + Math.random() * 5) * sizeScale,
          h: (isRibbon ? 10 + Math.random() * 9 : 6 + Math.random() * 5) * sizeScale,
          color: activeColors[Math.floor(Math.random() * activeColors.length)],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.26,
          tilt: Math.random() * Math.PI * 2,
          vTilt: 0.08 + Math.random() * 0.14,
          gravity: 0.19 + Math.random() * 0.09,
          drag: 0.984,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.008,
          shape: isRibbon ? "rect" : "star",
        });
      }
    }

    function spawnFireworkBloom(originX, originY, count, burstId) {
      const activeColors = getActiveConfettiPalette();
      const total = count || 28;
      for (let i = 0; i < total; i += 1) {
        const baseAngle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.22;
        const isOuterRing = i % 3 !== 0;
        const speed = isOuterRing ? 4.4 + Math.random() * 4.8 : 2.1 + Math.random() * 2.8;
        const kindRand = Math.random();
        const shape = kindRand < 0.56 ? "spark" : kindRand < 0.84 ? "star" : "rect";
        pieces.push({
          burstId: burstId,
          fastFade: false,
          x: originX,
          y: originY,
          px: originX,
          py: originY,
          vx: Math.cos(baseAngle) * speed,
          vy: Math.sin(baseAngle) * speed - 1.1,
          w: shape === "spark" ? 2.4 + Math.random() * 2.2 : 5 + Math.random() * 4,
          h: shape === "rect" ? 8 + Math.random() * 6 : 5 + Math.random() * 4,
          color: activeColors[i % activeColors.length],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          tilt: Math.random() * Math.PI * 2,
          vTilt: 0.1 + Math.random() * 0.12,
          gravity: shape === "spark" ? 0.095 : 0.14,
          drag: 0.956,
          alpha: 1,
          decay: 0.016 + Math.random() * 0.01,
          shape: shape,
        });
      }
    }

    function tick() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      for (let i = pieces.length - 1; i >= 0; i -= 1) {
        const p = pieces[i];
        p.px = p.x;
        p.py = p.y;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.tilt += p.vTilt;

        if (p.fastFade) {
          p.alpha -= 0.088;
        } else if (p.shape === "spark") {
          p.alpha -= p.decay;
        } else if (p.y > height * 0.82) {
          p.alpha -= 0.028;
        } else {
          p.alpha -= p.decay * 0.55;
        }

        if (p.y > height + 30 || p.alpha <= 0.02) {
          pieces.splice(i, 1);
          continue;
        }

        if (p.shape === "spark") {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.w;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.px - p.vx * 1.35, p.py - p.vy * 1.35);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1.1, p.w * 0.55), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;

        if (p.shape === "star") {
          ctx.beginPath();
          const r = p.w * 0.72;
          for (let k = 0; k < 4; k += 1) {
            const a = (k * Math.PI) / 2;
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            ctx.lineTo(
              Math.cos(a + Math.PI / 4) * r * 0.38,
              Math.sin(a + Math.PI / 4) * r * 0.38
            );
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      if (pieces.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
        activeCanvasBurstIds = [];
        ctx.clearRect(0, 0, width, height);
      }
    }

    function launchGrandCelebration() {
      if (prefersReducedMotion) return;
      if (!canvas) init();
      if (!ctx) return;
      if (!width) resize();

      const bid = nextBurstId++;
      trimOldCanvasBursts(bid);
      const countMain = width < 768 ? 32 : 46;
      spawnCannon(width * 0.06, height * 0.92, -66, 34, countMain, bid);
      spawnCannon(width * 0.94, height * 0.92, -114, 34, countMain, bid);

      setTimeout(function () {
        const bid2 = nextBurstId++;
        spawnCannon(width * 0.25, height * 0.96, -78, 38, width < 768 ? 20 : 30, bid2);
        spawnCannon(width * 0.75, height * 0.96, -102, 38, width < 768 ? 20 : 30, bid2);
        if (!rafId) tick();
      }, 320);

      if (!rafId) tick();
    }

    function launchFirework(x, y, count) {
      if (prefersReducedMotion) return;
      if (!canvas) init();
      if (!ctx) return;
      if (!width) resize();
      const bid = nextBurstId++;
      trimOldCanvasBursts(bid);
      spawnFireworkBloom(x, y, count || (width < 768 ? 26 : 36), bid);
      if (!rafId) tick();
    }

    function launchAt(x, y, count) {
      if (prefersReducedMotion) return;
      if (!canvas) init();
      if (!ctx) return;
      if (!width) resize();
      const bid = nextBurstId++;
      trimOldCanvasBursts(bid);
      spawnCannon(x, y, -90, 140, count || (width < 768 ? 20 : 28), bid);
      if (!rafId) tick();
    }

    function init() {
      if (prefersReducedMotion) return;
      canvas = document.getElementById("confetti-canvas");
      if (!canvas) return;
      ctx = canvas.getContext("2d");
      if (!ctx) return;
      resize();
      window.addEventListener("resize", resize, { passive: true });
    }

    return {
      init: init,
      launchGrandCelebration: launchGrandCelebration,
      launchFirework: launchFirework,
      launchAt: launchAt,
    };
  })();

  /* --------------------------------------------------------------------------
     Hiệu ứng hạt, trái tim & sticker chạy Web Animations API (CoreAnimation GPU 60fps)
     + Giới hạn từ lần đúp liên tục thứ 5: tự làm mờ & trôi nhanh đợt cũ chống giật iPhone X
     -------------------------------------------------------------------------- */
  function isCompactMobile() {
    return window.innerWidth < 768;
  }

  const activeDomBursts = [];
  function beginDomBurstGroup() {
    const group = { nodes: [] };
    activeDomBursts.push(group);
    // Từ lần đúp liên tục thứ 5: làm mờ nhanh & dọn đợt cũ nhất để luôn mượt tuyệt đối
    while (activeDomBursts.length >= 5) {
      const oldest = activeDomBursts.shift();
      if (oldest && oldest.nodes) {
        oldest.nodes.forEach(function (n) {
          if (!n || !n.parentNode) return;
          n.classList.add("is-fading-fast");
          setTimeout(function () {
            if (n.parentNode) n.parentNode.removeChild(n);
          }, 190);
        });
      }
    }
    return group;
  }

  function mountGpuFxNode(layer, node, opts, burstGroup) {
    node.classList.add("fx-waapi-node");
    node.style.left = (opts.x || 0).toFixed(1) + "px";
    node.style.top = (opts.y || 0).toFixed(1) + "px";
    layer.appendChild(node);
    if (burstGroup) burstGroup.nodes.push(node);

    const dx = opts.dx || 0;
    const dy = opts.dy || 0;
    const rot = opts.rot || 0;
    const dur = Math.round(opts.dur || 860);
    const delay = Math.round(opts.delay || 0);
    const isFloat = Boolean(opts.isFloat);

    if (typeof node.animate === "function") {
      const frames = isFloat
        ? [
            { transform: "translate3d(0,0,0) scale(0.35) rotate(0deg)", opacity: 0 },
            {
              transform:
                "translate3d(" +
                (dx * 0.3).toFixed(1) +
                "px," +
                (dy * 0.3).toFixed(1) +
                "px,0) scale(1.12) rotate(" +
                (rot * 0.4).toFixed(1) +
                "deg)",
              opacity: 1,
              offset: 0.22,
            },
            {
              transform:
                "translate3d(" +
                (dx * 0.82).toFixed(1) +
                "px," +
                (dy * 0.82).toFixed(1) +
                "px,0) scale(0.95) rotate(" +
                (rot * 0.82).toFixed(1) +
                "deg)",
              opacity: 0.95,
              offset: 0.74,
            },
            {
              transform:
                "translate3d(" +
                dx.toFixed(1) +
                "px," +
                dy.toFixed(1) +
                "px,0) scale(0.8) rotate(" +
                rot.toFixed(1) +
                "deg)",
              opacity: 0,
            },
          ]
        : [
            { transform: "translate3d(0,0,0) scale(0.32) rotate(0deg)", opacity: 0 },
            {
              transform:
                "translate3d(" +
                (dx * 0.35).toFixed(1) +
                "px," +
                (dy * 0.35).toFixed(1) +
                "px,0) scale(1.1) rotate(" +
                (rot * 0.35).toFixed(1) +
                "deg)",
              opacity: 1,
              offset: 0.18,
            },
            {
              transform:
                "translate3d(" +
                dx.toFixed(1) +
                "px," +
                (dy + 24).toFixed(1) +
                "px,0) scale(0.58) rotate(" +
                rot.toFixed(1) +
                "deg)",
              opacity: 0,
            },
          ];

      const anim = node.animate(frames, {
        duration: dur,
        delay: delay,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        fill: "forwards",
      });
      anim.onfinish = function () {
        if (node.parentNode) node.parentNode.removeChild(node);
      };
    } else {
      setTimeout(function () {
        if (node.parentNode) node.parentNode.removeChild(node);
      }, dur + delay + 60);
    }
  }

  function spawnSnowBurst(x, y, count, existingGroup) {
    if (prefersReducedMotion) return;
    const layer = document.getElementById("fx-layer");
    if (!layer) return;

    const group = existingGroup || beginDomBurstGroup();
    const season = typeof activeSeasonMode !== "undefined" ? resolveSeasonName(activeSeasonMode) : "winter";
    const fx = (activeTheme && activeTheme.fx) || CHRISTMAS_THEMES["nordic-pine"].fx;
    const seasonalGlyphs =
      season === "spring"
        ? ["🌸", "🌼", "✦", "🌺", "✧"]
        : season === "summer"
        ? ["☀️", "🫧", "✦", "🌻", "✧"]
        : season === "autumn"
        ? ["🏮", "🍁", "✦", "⭐", "✧"]
        : fx.burstGlyphs || ["❄", "✦", "❀", "✧", "❅"];
    const colors = fx.burstColors || ["#DFBA70", "#C69B4B", "#FFFFFF", "#E8D5A8", "#8E2933"];
    const total = isCompactMobile() ? Math.min(8, count || 6) : Math.min(14, count || 10);

    for (let i = 0; i < total; i += 1) {
      const p = document.createElement("span");
      p.className = "fx-particle";
      p.textContent = seasonalGlyphs[i % seasonalGlyphs.length];
      p.style.color = colors[i % colors.length];
      const sizeTier = i % 3 === 0 ? 19 + Math.random() * 8 : 12 + Math.random() * 8;
      p.style.fontSize = sizeTier.toFixed(0) + "px";

      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.4;
      const dist = 42 + Math.random() * 68;
      mountGpuFxNode(
        layer,
        p,
        {
          x: x,
          y: y,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 16,
          rot: (Math.random() - 0.5) * 160,
          dur: 740 + Math.random() * 240,
          delay: i * 16,
          isFloat: false,
        },
        group
      );
    }
  }

  function spawnLoveBurst(x, y) {
    if (prefersReducedMotion) return;
    const layer = document.getElementById("fx-layer");
    if (!layer) return;

    const group = beginDomBurstGroup();
    const glyphs = ["♥", "❄", "✦", "♥", "✧"];
    const colors = ["#8E2933", "#C69B4B", "#DFBA70", "#B93F4A", "#FFFFFF"];
    const total = isCompactMobile() ? 6 : 9;

    for (let i = 0; i < total; i += 1) {
      const p = document.createElement("span");
      p.className = "fx-heart";
      p.textContent = glyphs[i % glyphs.length];
      p.style.color = colors[i % colors.length];
      mountGpuFxNode(
        layer,
        p,
        {
          x: x,
          y: y,
          dx: (Math.random() - 0.5) * 90,
          dy: -(62 + Math.random() * 76),
          rot: (Math.random() - 0.5) * 28,
          dur: 880 + Math.random() * 260,
          delay: i * 24,
          isFloat: true,
        },
        group
      );
    }
  }

  function spawnSparkleHeartBurst(x, y, customCount, existingGroup) {
    if (prefersReducedMotion) return;
    const layer = document.getElementById("fx-layer");
    if (!layer) return;

    const group = existingGroup || beginDomBurstGroup();
    const fx = (activeTheme && activeTheme.fx) || CHRISTMAS_THEMES["nordic-pine"].fx;
    const total = customCount || (isCompactMobile() ? 5 : 7);

    const heartSvg =
      '<svg viewBox="0 0 120 112" width="100%" height="100%" fill="none" aria-hidden="true">' +
      '<path d="M60 98 C56 96 14 70 14 40 C14 23 27 12 42 12 C51 12 57 17 60 25 C63 17 69 12 78 12 C93 12 106 23 106 40 C106 70 64 96 60 98 Z" fill="' + (fx.heartFill || "#E53935") + '"/>' +
      '<path d="M78 12 C93 12 106 23 106 40 C106 70 64 96 60 98 C58 97 38 84 26 68 C44 78 68 75 81 55 C90 41 85 21 74 13 C75.3 12.4 76.6 12 78 12 Z" fill="' + (fx.heartShade || "#C92A2A") + '"/>' +
      '<path d="M25 46 C23 33 30 22 41 21 C47 20.5 51 24.5 49 28.5 C47.5 31.5 42 29.5 37 31.5 C31 34 28 41 27.5 46.5 C27.2 49 25.3 48.5 25 46 Z" fill="' + (fx.heartHighlight || "#F8A5A5") + '"/>' +
      '<path d="M104 8 L106.2 13.8 L112 16 L106.2 18.2 L104 24 L101.8 18.2 L96 16 L101.8 13.8 Z" fill="' + (fx.heartSpark || "#F59F00") + '"/>' +
      "</svg>";

    for (let i = 0; i < total; i += 1) {
      const node = document.createElement("span");
      node.className = "fx-sparkle-heart";
      const size = i % 2 === 0 ? 34 + Math.random() * 14 : 20 + Math.random() * 13;
      node.style.width = size.toFixed(0) + "px";
      node.style.height = (size * 0.94).toFixed(0) + "px";
      node.innerHTML = heartSvg;
      mountGpuFxNode(
        layer,
        node,
        {
          x: x - size / 2,
          y: y - size / 2,
          dx: (Math.random() - 0.5) * 130,
          dy: -(72 + Math.random() * 105),
          rot: (Math.random() - 0.5) * 32,
          dur: 920 + Math.random() * 260,
          delay: i * 32,
          isFloat: true,
        },
        group
      );
    }
  }

  /* --------------------------------------------------------------------------
     Bộ Sticker tròn cắt mặt bé Haha đa biểu cảm từ ảnh thật của bé
     -------------------------------------------------------------------------- */
  const hahaStickers = (function createHahaStickers() {
    let urls = [];
    let cursor = 0;

    function buildFromConfig() {
      if (typeof CONFIG === "undefined" || !CONFIG) return;
      const sources = [];
      if (CONFIG.months && Array.isArray(CONFIG.months)) {
        CONFIG.months.forEach(function (m) {
          const folder = m.folder || "";
          (m.photos || []).forEach(function (p) {
            const file = typeof p === "string" ? p : p && p.file;
            if (file) {
              const u = folder + String(file).trim();
              if (sources.indexOf(u) === -1) sources.push(u);
            }
          });
        });
      }
      if (CONFIG.baby && CONFIG.baby.coverPhoto) {
        if (sources.indexOf(CONFIG.baby.coverPhoto) === -1) {
          sources.push(CONFIG.baby.coverPhoto);
        }
      }
      if (CONFIG.baby && CONFIG.baby.heroBgPhoto) {
        if (sources.indexOf(CONFIG.baby.heroBgPhoto) === -1) {
          sources.push(CONFIG.baby.heroBgPhoto);
        }
      }
      const randomized = shuffleArray(sources).slice(0, 8);

      // Trì hoãn cắt sticker để trang hiển thị & cuộn mượt ngay khi vừa mở
      setTimeout(function () {
        randomized.forEach(function (src, idx) {
          setTimeout(function () {
            const img = new Image();
            img.decoding = "async";
            img.onload = function () {
              try {
                const w = img.naturalWidth || img.width;
                const h = img.naturalHeight || img.height;
                // Cắt cận trung tâm hơi lệch trên (22%) lấy trọn khuôn mặt biểu cảm của Haha
                const side = Math.min(w, h) * 0.78;
                const sx = (w - side) / 2;
                const sy = Math.max(0, (h - side) * 0.22);
                const canvas = document.createElement("canvas");
                canvas.width = 140;
                canvas.height = 140;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, sx, sy, side, side, 0, 0, 140, 140);
                urls.push(canvas.toDataURL("image/jpeg", 0.85));
              } catch (e) {
                urls.push(src);
              }
            };
            img.src = src;
          }, idx * 140);
        });
      }, 1800);
    }

    function spawnBurst(x, y, count, existingGroup) {
      if (prefersReducedMotion || !urls.length) return;
      const layer = document.getElementById("fx-layer");
      if (!layer) return;

      const group = existingGroup || beginDomBurstGroup();
      const fx = (activeTheme && activeTheme.fx) || CHRISTMAS_THEMES["nordic-pine"].fx;
      const total = count || (isCompactMobile() ? 3 : 4);

      for (let i = 0; i < total; i += 1) {
        const src = urls[(cursor + i) % urls.length];
        const node = document.createElement("span");
        node.className = "fx-haha-sticker";
        const size = i === 0 ? 54 + Math.random() * 10 : 40 + Math.random() * 14;
        node.style.width = size.toFixed(0) + "px";
        node.style.height = size.toFixed(0) + "px";
        if (fx.stickerRing) {
          node.style.borderColor = fx.stickerRing;
        }

        const im = document.createElement("img");
        im.src = src;
        im.alt = "";
        im.decoding = "async";
        node.appendChild(im);

        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
        const dist = 88 + Math.random() * 88;
        mountGpuFxNode(
          layer,
          node,
          {
            x: x - size / 2,
            y: y - size / 2,
            dx: Math.cos(angle) * dist,
            dy: Math.sin(angle) * dist - 18,
            rot: (Math.random() - 0.5) * 30,
            dur: 1050 + Math.random() * 260,
            delay: i * 48,
            isFloat: true,
          },
          group
        );
      }
      cursor = (cursor + total) % urls.length;
    }

    return { init: buildFromConfig, spawnBurst: spawnBurst };
  })();

  /* Pháo bông luôn nổ đều mượt 60fps + đi kèm ĐÚNG 1 hiệu ứng ngẫu nhiên (Sticker / Tim / Hoa-Sao) */
  let tapFxLastKind = -1;
  function triggerAlternatingTapFx(x, y) {
    // 1. Pháo bông tỏa tròn rực rỡ trên Canvas — luôn có & mượt 60fps
    confettiField.launchFirework(x, y, isCompactMobile() ? 26 : 36);

    // 2. Chọn ngẫu nhiên 1 hiệu ứng đi kèm (không lặp lại liền 2 lần)
    let kind = Math.floor(Math.random() * 3);
    if (kind === tapFxLastKind) kind = (kind + 1) % 3;
    tapFxLastKind = kind;

    const group = beginDomBurstGroup();
    if (kind === 0) {
      hahaStickers.spawnBurst(x, y, isCompactMobile() ? 3 : 4, group);
    } else if (kind === 1) {
      spawnSparkleHeartBurst(x, y, isCompactMobile() ? 5 : 7, group);
    } else {
      spawnSnowBurst(x, y, isCompactMobile() ? 7 : 11, group);
    }
  }

  /* --------------------------------------------------------------------------
     Sân khấu điện ảnh mở Hộp quà bí mật 3 HỒI tách bạch (0 chồng chữ lên video):
     Hồi 1: Đếm ngược 3-2-1 -> Hồi 2: Chiếu trọn video 3D bung tim sạch sẽ
     -> Hồi 3: Tan nền mượt sang Thẻ lời chúc riêng -> Trở về trang mở bộ ảnh
     -------------------------------------------------------------------------- */
  function playGiftCinemaReveal(onRevealComplete) {
    const overlay = document.getElementById("gift-cinema");
    const video = document.getElementById("gift-cinema-video");
    const cdWrap = document.getElementById("gift-cinema-countdown-wrap");
    const cdEl = document.getElementById("gift-cinema-countdown");
    const blessingEl = document.getElementById("gift-cinema-blessing");
    if (!overlay || prefersReducedMotion) {
      if (typeof onRevealComplete === "function") onRevealComplete();
      return;
    }

    let revealed = false;
    let closed = false;
    const timers = [];
    function later(fn, ms) {
      timers.push(setTimeout(fn, ms));
    }

    function showCountdownStep(num) {
      if (!cdEl) return;
      cdEl.classList.remove("is-step-3", "is-step-2", "is-step-1");
      cdEl.textContent = num ? String(num) : "";
      if (!num) return;
      void cdEl.offsetWidth;
      cdEl.classList.add("is-step-" + num);
    }

    function finishTransition() {
      if (closed) return;
      closed = true;
      timers.forEach(clearTimeout);
      if (!revealed) {
        revealed = true;
        if (typeof onRevealComplete === "function") onRevealComplete();
      }
      overlay.classList.add("is-fading-out");
      document.body.classList.remove("no-scroll");
      // Khôi phục âm lượng nhạc nền tăng đều mượt mà về mức chuẩn sau khi mở quà xong!
      festiveAudio.restoreBgVolume(900);
      setTimeout(function () {
        overlay.hidden = true;
        overlay.classList.remove("is-active", "is-countdown", "is-playing", "is-bursting", "is-blessing", "is-fading-out");
        if (cdWrap) cdWrap.classList.remove("is-hidden");
        if (blessingEl) blessingEl.hidden = true;
        showCountdownStep(0);
        if (video) {
          try {
            video.pause();
            video.playbackRate = 1;
            video.currentTime = 0;
          } catch (e) {}
        }
      }, 480);
    }

    // HỒI 1 (0s - 1.32s): Không tĩnh! Hộp quà 3D rung nạp lực + phóng dần ngay lập tức, số đếm tịnh tiến to dần 3 -> 2 -> 1
    overlay.hidden = false;
    overlay.classList.remove("is-active", "is-countdown", "is-playing", "is-bursting", "is-blessing", "is-fading-out");
    if (cdWrap) cdWrap.classList.remove("is-hidden");
    if (blessingEl) blessingEl.hidden = true;
    if (video) {
      try {
        video.pause();
        video.muted = true;
        video.playbackRate = 1.18;
        video.currentTime = 0.08;
      } catch (e) {}
    }

    document.body.classList.add("no-scroll");
    requestAnimationFrame(function () {
      overlay.classList.add("is-active", "is-countdown");
      showCountdownStep(3);
    });

    festiveAudio.playGiftTension();
    const cx0 = window.innerWidth / 2;
    const cy0 = window.innerHeight / 2;
    spawnSnowBurst(cx0, cy0, isCompactMobile() ? 5 : 8);

    later(function () {
      showCountdownStep(2);
      hapticTap(10);
      spawnSnowBurst(cx0, cy0, isCompactMobile() ? 6 : 10);
    }, 440);

    later(function () {
      showCountdownStep(1);
      hapticTap(14);
      confettiField.launchFirework(cx0, cy0, isCompactMobile() ? 16 : 24);
    }, 880);

    // HỒI 2 (1.32s): Ẩn gọn chữ đếm -> phát liền mạch video 3D ở tốc độ 1.18x (0 chữ che, bung tim cực đã!)
    later(function () {
      if (cdWrap) cdWrap.classList.add("is-hidden");
      showCountdownStep(0);
      overlay.classList.remove("is-countdown");
      overlay.classList.add("is-playing");
      if (video) {
        try {
          video.currentTime = 0;
          video.playbackRate = 1.18;
          const p = video.play();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } catch (e) {}
      }
    }, 1320);

    // Đúng lúc nắp hộp quà bung nổ trong video (~1.42s sau phát ở 1.18x = 2.74s): pháo hoa rực rỡ + fanfare!
    later(function () {
      overlay.classList.add("is-bursting");
      confettiField.launchGrandCelebration();
      snowField.flurry(2800, isCompactMobile() ? 18 : 34);
      festiveAudio.playCelebrationFanfare(true);
      festiveAudio.playSeasonalMagic(resolveSeasonName(activeSeasonMode));
      if (!revealed) {
        revealed = true;
        if (typeof onRevealComplete === "function") onRevealComplete();
      }
    }, 2740);

    // HỒI 3 (3.88s - ngay đỉnh vòng xoáy tim 3D): chuyển mượt sang Thẻ lời chúc tách biệt
    later(function () {
      overlay.classList.add("is-blessing");
      if (video) {
        try { video.pause(); } catch (e) {}
      }
      if (blessingEl) {
        blessingEl.hidden = false;
        blessingEl.onclick = finishTransition;
      }
    }, 3880);

    // Trở về trang nhẹ nhàng sau 1.95s đọc lời chúc (hoặc chạm thẻ để về ngay)
    later(finishTransition, 5880);
  }

  let openLetterEnvelopeFn = null;

  function triggerChristmasMagic(x, y) {
    const cx = typeof x === "number" ? x : window.innerWidth / 2;
    const cy = typeof y === "number" ? y : window.innerHeight / 3;
    const curSeason = resolveSeasonName(activeSeasonMode);
    const meta = SEASON_META[curSeason] || SEASON_META.winter;
    const story = SEASON_STORY[curSeason] || SEASON_STORY.winter;
    const fx = (activeTheme && activeTheme.fx) || CHRISTMAS_THEMES["nordic-pine"].fx;
    triggerAlternatingTapFx(cx, cy);
    snowField.flurry(2200, isCompactMobile() ? 14 : 26);
    festiveAudio.playSeasonalMagic(curSeason);
    const toastMsg =
      curSeason === "winter"
        ? fx.magicToast || "Ho Ho Ho! Chúc Haha ngập tràn yêu thương và tiếng cười ấm áp ✦"
        : story.magicToast || meta.stampToast || "✦ Gửi trọn yêu thương ấm áp tới bé Haha ♥";
    magicToast.show(toastMsg, 3200);
  }

  function triggerFiveMonthsCelebration(forceSound) {
    snowField.flurry(4800, 56);
    confettiField.launchGrandCelebration();
    festiveAudio.playCelebrationFanfare(Boolean(forceSound));
    magicToast.show("✦ Chúc mừng Haha tròn 5 tháng tuổi · 11.12.2026 ✦", 4200);
  }

  function getEventCoords(event, fallbackEl) {
    if (event && typeof event.clientX === "number" && (event.clientX || event.clientY)) {
      return { x: event.clientX, y: event.clientY };
    }
    if (fallbackEl && typeof fallbackEl.getBoundingClientRect === "function") {
      const r = fallbackEl.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  }

  /* --------------------------------------------------------------------------
     Màn chào sân thông minh theo chủ đề lễ hội:
     - Giáng Sinh -> Video bão tuyết gốc (intro.mp4) tan mượt sang web
     - Tết Nguyên Đán -> Mưa bao lì xì đỏ + hoa đào + hoa mai 60fps
     - 30/4 & 2/9 -> Mưa sao vàng 5 cánh + dải ruy-băng đỏ cờ tung bay
     - Mùa Hè 1/6 -> Bong bóng cầu vồng + chong chóng + nắng hè lấp lánh
     - 27/7 Tri Ân -> Cánh hoa sen hồng + ánh nến vàng ấm áp
     - Trung Thu -> Đèn lồng + đèn ông sao + lá thu + đom đóm đêm rằm
     - 23/11 Di Sản -> Mặt trời trống đồng + cánh sen vàng + lá thu cổ kính
     -------------------------------------------------------------------------- */
  let activeIntroCancel = null;

  function playSeasonalIntroShower(seasonKey, isQuickSwitch) {
    const overlay = document.getElementById("snow-intro");
    const video = document.getElementById("intro-video");
    const canvas = document.getElementById("season-intro-canvas");
    if (!overlay || !canvas || prefersReducedMotion) return;

    if (typeof activeIntroCancel === "function") {
      activeIntroCancel();
      activeIntroCancel = null;
    }

    const PRESETS = {
      winter: {
        bgImage: "assets/photos/bg-christmas-soft.jpg",
        bgTint: "radial-gradient(circle at 50% 28%, rgba(255, 240, 198, 0.24), transparent 60%), linear-gradient(160deg, rgba(19, 42, 33, 0.56) 0%, rgba(30, 70, 53, 0.42) 55%, rgba(16, 36, 28, 0.58) 100%)",
        shapes: ["star-5", "candle-glow", "star-5", "candle-glow"],
        colors: ["#FFFFFF", "#FFF4D6", "#DFBA70", "#E8F4FA"],
        upward: false,
      },
      spring: {
        bgImage: "assets/photos/bg-spring-tet.jpg",
        bgTint: "radial-gradient(circle at 50% 28%, rgba(255, 224, 148, 0.28), transparent 60%), linear-gradient(160deg, rgba(122, 16, 24, 0.54) 0%, rgba(179, 29, 39, 0.4) 52%, rgba(94, 10, 17, 0.56) 100%)",
        shapes: ["red-envelope", "peach-petal", "apricot-blossom", "red-envelope", "apricot-blossom", "peach-petal"],
        colors: ["#F98CAC", "#FFD048", "#D41E28", "#FFE296", "#FFB5CA"],
        upward: false,
      },
      liberation: {
        bgImage: "assets/photos/bg-vietnam-fest.jpg",
        bgTint: "radial-gradient(circle at 50% 25%, rgba(255, 226, 118, 0.28), transparent 60%), linear-gradient(160deg, rgba(123, 16, 22, 0.52) 0%, rgba(189, 30, 36, 0.38) 55%, rgba(92, 10, 15, 0.54) 100%)",
        shapes: ["star-5", "ribbon", "star-5", "peach-petal", "ribbon"],
        colors: ["#FFE05C", "#E02630", "#FFF0A6", "#F6B436", "#FF8566"],
        upward: false,
      },
      national: {
        bgImage: "assets/photos/bg-vietnam-fest.jpg",
        bgTint: "radial-gradient(circle at 50% 25%, rgba(255, 226, 118, 0.28), transparent 60%), linear-gradient(160deg, rgba(123, 16, 22, 0.52) 0%, rgba(189, 30, 36, 0.38) 55%, rgba(92, 10, 15, 0.54) 100%)",
        shapes: ["star-5", "ribbon", "star-5", "lotus-petal", "ribbon"],
        colors: ["#FFE05C", "#E02630", "#FFF0A6", "#F9B6C8", "#F6B436"],
        upward: false,
      },
      summer: {
        bgImage: "assets/photos/bg-summer-sun.jpg",
        bgTint: "radial-gradient(circle at 50% 20%, rgba(255, 236, 146, 0.32), transparent 62%), linear-gradient(165deg, rgba(22, 134, 156, 0.44) 0%, rgba(74, 198, 216, 0.32) 56%, rgba(255, 242, 194, 0.38) 100%)",
        shapes: ["bubble", "pinwheel", "bubble", "star-5", "pinwheel"],
        colors: ["#FFE066", "#9CEBF8", "#FF9DB5", "#A6F0B4", "#FFFFFF"],
        upward: true,
      },
      gratitude: {
        bgImage: "assets/photos/bg-gratitude-lotus.jpg",
        bgTint: "radial-gradient(circle at 50% 35%, rgba(246, 206, 134, 0.28), transparent 62%), linear-gradient(165deg, rgba(52, 36, 52, 0.54) 0%, rgba(88, 62, 79, 0.4) 54%, rgba(43, 29, 36, 0.56) 100%)",
        shapes: ["lotus-petal", "candle-glow", "lotus-petal", "candle-glow"],
        colors: ["#F4B6C6", "#F8CE78", "#FFE6BC", "#E898AE"],
        upward: false,
      },
      autumn: {
        bgImage: "assets/photos/bg-autumn-moon.jpg",
        bgTint: "radial-gradient(circle at 50% 24%, rgba(255, 226, 136, 0.3), transparent 58%), linear-gradient(165deg, rgba(39, 18, 56, 0.54) 0%, rgba(76, 39, 97, 0.4) 54%, rgba(44, 20, 43, 0.56) 100%)",
        shapes: ["lantern", "star-5", "autumn-leaf", "candle-glow", "lantern"],
        colors: ["#F48C32", "#FFE06B", "#E04A2E", "#FFF0B5"],
        upward: false,
      },
      culture: {
        bgImage: "assets/photos/bg-heritage-vn.jpg",
        bgTint: "radial-gradient(circle at 50% 28%, rgba(242, 202, 118, 0.28), transparent 60%), linear-gradient(165deg, rgba(58, 34, 16, 0.54) 0%, rgba(99, 61, 30, 0.4) 54%, rgba(42, 24, 11, 0.56) 100%)",
        shapes: ["bronze-sun", "lotus-petal", "autumn-leaf", "candle-glow"],
        colors: ["#F0C468", "#FFE29E", "#F2B6C4", "#D69438"],
        upward: false,
      },
    };
    const preset = PRESETS[seasonKey] || PRESETS.winter;

    if (video) {
      try { video.pause(); } catch (e) {}
      video.hidden = true;
    }
    canvas.hidden = false;
    overlay.hidden = false;
    overlay.classList.remove("is-video-mode", "is-clearing", "is-done");
    overlay.classList.add("is-canvas-mode");
    overlay.style.backgroundImage = preset.bgTint + ', url("' + preset.bgImage + '")';
    overlay.style.backgroundPosition = "center";
    overlay.style.backgroundSize = "cover";
    overlay.style.opacity = isQuickSwitch ? "0.9" : "1";

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      overlay.hidden = true;
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.25 : 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = w < 640 ? (isQuickSwitch ? 44 : 58) : (isQuickSwitch ? 64 : 84);
    const items = [];
    for (let i = 0; i < count; i += 1) {
      const z = 0.3 + Math.random() * 0.7;
      const shape = preset.shapes[i % preset.shapes.length];
      items.push({
        x: Math.random() * w,
        y: preset.upward
          ? h + Math.random() * h * 0.45 - Math.random() * h * 0.55
          : -Math.random() * h * 0.45 + Math.random() * h * 0.55,
        vy: (preset.upward ? -1 : 1) * (2.6 + z * z * 5.2),
        vx: (Math.random() - 0.5) * 1.6,
        r: 6 + z * z * 11,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.08,
        phase: Math.random() * Math.PI * 2,
        shape: shape,
        color: preset.colors[i % preset.colors.length],
        alpha: 0.55 + z * 0.45,
      });
    }

    let rafId = null;
    let clearing = false;
    let finished = false;
    let t1 = null;
    let t2 = null;

    function drawItem(it) {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.rot);
      ctx.globalAlpha = it.alpha;
      const r = it.r;

      if (it.shape === "red-envelope") {
        const rw = r * 1.45;
        const rh = rw * 1.38;
        ctx.fillStyle = "#CF1B24";
        ctx.strokeStyle = "#FFE078";
        ctx.lineWidth = Math.max(1.2, rw * 0.08);
        ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
        ctx.strokeRect(-rw / 2, -rh / 2, rw, rh);
        ctx.beginPath();
        ctx.moveTo(-rw / 2, -rh * 0.22);
        ctx.quadraticCurveTo(0, rh * 0.08, rw / 2, -rh * 0.22);
        ctx.stroke();
        ctx.fillStyle = "#FFE27A";
        ctx.beginPath();
        ctx.arc(0, rh * 0.03, rw * 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (it.shape === "apricot-blossom") {
        ctx.fillStyle = it.color;
        for (let k = 0; k < 5; k += 1) {
          ctx.rotate((Math.PI * 2) / 5);
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.58, r * 0.34, r * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#D46B16";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else if (it.shape === "peach-petal" || it.shape === "lotus-petal") {
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.05);
        ctx.bezierCurveTo(r * 0.85, -r * 0.35, r * 0.65, r * 0.78, 0, r);
        ctx.bezierCurveTo(-r * 0.65, r * 0.78, -r * 0.85, -r * 0.35, 0, -r * 1.05);
        ctx.closePath();
        ctx.fill();
      } else if (it.shape === "star-5") {
        ctx.fillStyle = it.color;
        ctx.beginPath();
        for (let k = 0; k < 10; k += 1) {
          const rad = k % 2 === 0 ? r * 1.05 : r * 0.44;
          const a = -Math.PI / 2 + (k * Math.PI) / 5;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else if (it.shape === "ribbon") {
        ctx.strokeStyle = it.color;
        ctx.lineWidth = Math.max(2.5, r * 0.32);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-r * 1.2, -r * 0.25);
        ctx.bezierCurveTo(-r * 0.4, -r * 0.9, r * 0.4, r * 0.9, r * 1.2, r * 0.25);
        ctx.stroke();
      } else if (it.shape === "bubble") {
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
        ctx.fill();
        ctx.strokeStyle = it.color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(-r * 0.32, -r * 0.32, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
      } else if (it.shape === "pinwheel") {
        const cols = ["#FF6B8A", "#FFD24C", "#4AC8DE", "#72D68A"];
        for (let k = 0; k < 4; k += 1) {
          ctx.rotate(Math.PI / 2);
          ctx.fillStyle = cols[k];
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(r * 0.9, -r * 0.25);
          ctx.lineTo(r * 0.25, -r * 0.9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
        ctx.fill();
      } else if (it.shape === "lantern") {
        ctx.fillStyle = "rgba(255, 224, 128, 0.28)";
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.68, r * 0.88, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFE078";
        ctx.fillRect(-r * 0.3, -r * 0.95, r * 0.6, r * 0.18);
        ctx.fillRect(-r * 0.26, r * 0.78, r * 0.52, r * 0.16);
      } else if (it.shape === "bronze-sun") {
        ctx.fillStyle = it.color;
        ctx.strokeStyle = it.color;
        ctx.lineWidth = Math.max(1.4, r * 0.14);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 8; k += 1) {
          const a = (k * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58);
          ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
          ctx.stroke();
        }
      } else if (it.shape === "autumn-leaf") {
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.15);
        ctx.quadraticCurveTo(r * 0.9, -r * 0.15, 0, r * 1.15);
        ctx.quadraticCurveTo(-r * 0.9, -r * 0.15, 0, -r * 1.15);
        ctx.closePath();
        ctx.fill();
      } else {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.2);
        g.addColorStop(0, it.color);
        g.addColorStop(1, "rgba(255, 224, 140, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function tick() {
      if (finished) return;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        it.phase += 0.05;
        it.rot += it.vrot;
        it.y += it.vy;
        it.x += it.vx + Math.sin(it.phase) * 0.85;
        if (!preset.upward && it.y > h + 30) {
          it.y = -24;
          it.x = Math.random() * w;
        } else if (preset.upward && it.y < -30) {
          it.y = h + 24;
          it.x = Math.random() * w;
        }
        drawItem(it);
      }
      rafId = requestAnimationFrame(tick);
    }

    function cleanup() {
      if (finished) return;
      finished = true;
      clearTimeout(t1);
      clearTimeout(t2);
      cancelAnimationFrame(rafId);
      overlay.removeEventListener("click", startClear);
      overlay.classList.add("is-done");
      overlay.hidden = true;
      overlay.style.backgroundImage = "";
      overlay.style.opacity = "";
      ctx.clearRect(0, 0, w, h);
    }

    function startClear() {
      if (clearing || finished) return;
      clearing = true;
      overlay.classList.add("is-clearing");
      overlay.style.opacity = "";
      t2 = setTimeout(cleanup, isQuickSwitch ? 980 : 1450);
    }

    activeIntroCancel = cleanup;
    overlay.addEventListener("click", startClear);
    rafId = requestAnimationFrame(tick);
    t1 = setTimeout(startClear, isQuickSwitch ? 620 : 960);
  }

  function initSnowIntro() {
    const overlay = document.getElementById("snow-intro");
    const video = document.getElementById("intro-video");
    const canvas = document.getElementById("season-intro-canvas");
    if (!overlay) return;

    if (prefersReducedMotion) {
      overlay.hidden = true;
      return;
    }

    // Nếu hôm nay (hoặc dịp lễ đang chọn) không phải Giáng Sinh -> chạy Mưa lễ hội tương ứng (lì xì/hoa đào/sao vàng/bong bóng/hoa sen/đèn lồng...)
    const currentSeason = resolveSeasonName(activeSeasonMode);
    if (currentSeason !== "winter" && canvas) {
      playSeasonalIntroShower(currentSeason, false);
      return;
    }

    if (!video) {
      overlay.hidden = true;
      return;
    }

    if (canvas) canvas.hidden = true;
    video.hidden = false;
    overlay.classList.remove("is-canvas-mode");
    overlay.classList.add("is-video-mode");

    let clearing = false;
    let finished = false;
    let fallbackTimer = null;

    function startClear() {
      if (clearing || finished) return;
      clearing = true;
      overlay.classList.add("is-clearing");
      setTimeout(function () {
        if (finished) return;
        finished = true;
        try {
          video.pause();
          video.removeAttribute("src");
          video.load();
        } catch (e) {}
        overlay.classList.add("is-done");
        overlay.hidden = true;
      }, 1680);
    }

    // Rút ngắn thời lượng rõ xuống 0.95s rồi kéo dài pha mờ blur tan mượt 1.65s sang trang web
    video.addEventListener("timeupdate", function () {
      if (!clearing && video.currentTime >= 0.95) {
        startClear();
      }
    });

    video.addEventListener("ended", startClear);
    video.addEventListener("error", startClear);

    // Chạm màn hình bất kỳ lúc nào để lướt vào trang ngay
    overlay.addEventListener("click", startClear);

    // Dự phòng an toàn nếu trình duyệt không hỗ trợ autoplay
    fallbackTimer = setTimeout(startClear, 1800);

    video.muted = true;
    const p = video.play();
    if (p && typeof p.catch === "function") {
      p.catch(function () {
        clearTimeout(fallbackTimer);
        setTimeout(startClear, 900);
      });
    }
  }

  /* --------------------------------------------------------------------------
     Nhấn đúp vào bất kỳ khoảng không gian nào trên trang (trừ ảnh, nút, video)
     Hỗ trợ cả chuột (dblclick) lẫn chạm đúp trên điện thoại (double-tap)
     -------------------------------------------------------------------------- */
  function initGlobalDoubleClickMagic() {
    const excludedSelector =
      "img, button, a, video, input, textarea, select, .polaroid-card, .hero-photo-box, .closing-photo-wrap, .photo-react-bar, .react-picker-tray, .lightbox-react-bar, .milestone-toggle-card, .chapter-whisper-pill, .cinema-modal, .lightbox-autoplay, .hero-cinema-btn, .lightbox, .sound-toggle, .playlist-toggle, .playlist-modal, .toc-toggle, .toc-drawer, .back-to-top-fab, .badge-modal, .weather-edge-tab, .weather-drawer, .candle-modal, .cassette-deck, .fortune-scratch-canvas, .season-switcher, .puzzle-board, .puzzle-tile, .gift-cinema, .comment-box, .carousel-controls, .chapter-contribute, .snow-intro";

    let lastTriggerAt = 0;
    let lastClickTime = 0;
    let lastClickX = 0;
    let lastClickY = 0;

    function isExcluded(target) {
      return !target || typeof target.closest !== "function" || Boolean(target.closest(excludedSelector));
    }

    function handleMagicTrigger(target, x, y) {
      if (isExcluded(target)) return;
      const now = Date.now();
      if (now - lastTriggerAt < 550) return;
      lastTriggerAt = now;
      triggerChristmasMagic(x, y);
    }

    // 1. Bắt sự kiện dblclick chuẩn trên máy tính
    document.addEventListener("dblclick", function (event) {
      handleMagicTrigger(event.target, event.clientX, event.clientY);
    });

    // 2. Bắt 2 cú nhấn/chạm liên tiếp trong 420ms (nhạy cả chuột di nhẹ & màn hình cảm ứng)
    document.addEventListener("click", function (event) {
      if (isExcluded(event.target)) {
        lastClickTime = 0;
        return;
      }
      const now = Date.now();
      const dt = now - lastClickTime;
      const dist = Math.hypot(event.clientX - lastClickX, event.clientY - lastClickY);

      if (dt > 40 && dt < 420 && dist < 48) {
        lastClickTime = 0;
        handleMagicTrigger(event.target, event.clientX, event.clientY);
      } else {
        lastClickTime = now;
        lastClickX = event.clientX;
        lastClickY = event.clientY;
      }
    });
  }

  /* --------------------------------------------------------------------------
     Thanh tiến trình cuộn trang ánh vàng
     -------------------------------------------------------------------------- */
  function initScrollProgress() {
    const bar = document.getElementById("scroll-progress-bar");
    const star = document.getElementById("scroll-progress-star");
    if (!bar) return;

    let ticking = false;
    let cachedMaxScroll = 1;
    let cachedVw = window.innerWidth || 360;

    function recalcBounds() {
      const doc = document.documentElement;
      cachedVw = window.innerWidth || 360;
      cachedMaxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    }

    function update() {
      ticking = false;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const ratio = Math.max(0, Math.min(1, scrollTop / cachedMaxScroll));
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      if (star) {
        const starX = ratio * cachedVw - 7;
        star.style.transform = "translate3d(" + starX.toFixed(1) + "px, -50%, 0)";
      }
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    window.addEventListener(
      "resize",
      function () {
        recalcBounds();
        update();
      },
      { passive: true }
    );
    window.addEventListener("load", function () {
      recalcBounds();
      update();
    });
    if (window.ResizeObserver && document.body) {
      try {
        new ResizeObserver(function () {
          recalcBounds();
          update();
        }).observe(document.body);
      } catch (e) {}
    }
    recalcBounds();
    update();
  }

  function initOffscreenAnimationPause() {
    if (!("IntersectionObserver" in window)) return;
    const targets = [
      document.getElementById("hero"),
      document.getElementById("letter"),
      document.getElementById("daily-fortune"),
      document.getElementById("milestones"),
      document.getElementById("wishes"),
      document.getElementById("closing"),
    ].filter(Boolean);
    if (!targets.length) return;

    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
        });
      },
      { rootMargin: "120px 0px 120px 0px" }
    );
    targets.forEach(function (node) {
      io.observe(node);
    });
  }

  /* --------------------------------------------------------------------------
     Cập nhật thẻ meta từ CONFIG.meta
     -------------------------------------------------------------------------- */
  function applyMeta(meta) {
    if (!meta) return;
    if (meta.pageTitle) document.title = meta.pageTitle;

    const map = [
      ['meta[property="og:title"]', meta.ogTitle],
      ['meta[property="og:description"]', meta.ogDescription],
      ['meta[property="og:image"]', meta.ogImage],
    ];
    map.forEach(function (pair) {
      const tag = document.querySelector(pair[0]);
      if (tag && pair[1]) tag.setAttribute("content", pair[1]);
    });
  }

  /* --------------------------------------------------------------------------
     Hệ thống thả cảm xúc kiểu Facebook trên từng bức ảnh (đồng bộ thẻ ảnh & Lightbox)
     -------------------------------------------------------------------------- */
  const photoReactions = (function createPhotoReactions() {
    const STORAGE_KEY = "haha_5m_photo_reactions_v1";
    const SYNC_PREFIX = "__HAHA_REACT__:";
    const SEASON_REACTION_SETS = {
      winter: [
        { key: "love", emoji: "❤️", label: "Yêu" },
        { key: "wow", emoji: "🎄", label: "Noel" },
        { key: "haha", emoji: "😂", label: "Haha" },
        { key: "aww", emoji: "❄️", label: "Cưng" },
        { key: "clap", emoji: "🎅", label: "HoHo" },
      ],
      spring: [
        { key: "love", emoji: "🧧", label: "Lì xì" },
        { key: "wow", emoji: "🌸", label: "Xuân" },
        { key: "haha", emoji: "😂", label: "Haha" },
        { key: "aww", emoji: "🥰", label: "Yêu" },
        { key: "clap", emoji: "🎆", label: "Rực rỡ" },
      ],
      liberation: [
        { key: "love", emoji: "❤️", label: "Yêu" },
        { key: "wow", emoji: "🇻🇳", label: "Tự hào" },
        { key: "haha", emoji: "⭐", label: "Rạng rỡ" },
        { key: "aww", emoji: "🥰", label: "Cưng" },
        { key: "clap", emoji: "🎉", label: "Vui" },
      ],
      national: [
        { key: "love", emoji: "❤️", label: "Yêu" },
        { key: "wow", emoji: "🇻🇳", label: "Tự hào" },
        { key: "haha", emoji: "⭐", label: "Rạng rỡ" },
        { key: "aww", emoji: "🥰", label: "Cưng" },
        { key: "clap", emoji: "🎉", label: "Vui" },
      ],
      summer: [
        { key: "love", emoji: "☀️", label: "Nắng" },
        { key: "wow", emoji: "😍", label: "Cưng" },
        { key: "haha", emoji: "😂", label: "Haha" },
        { key: "aww", emoji: "🫧", label: "Xinh" },
        { key: "clap", emoji: "🌻", label: "Tươi" },
      ],
      gratitude: [
        { key: "love", emoji: "🪷", label: "Sen" },
        { key: "wow", emoji: "❤️", label: "Yêu" },
        { key: "haha", emoji: "🕯️", label: "Ấm áp" },
        { key: "aww", emoji: "🥹", label: "Thương" },
        { key: "clap", emoji: "🙏", label: "Bình an" },
      ],
      autumn: [
        { key: "love", emoji: "🏮", label: "Đèn" },
        { key: "wow", emoji: "🌕", label: "Trăng" },
        { key: "haha", emoji: "😂", label: "Haha" },
        { key: "aww", emoji: "🐰", label: "Cưng" },
        { key: "clap", emoji: "✨", label: "Lung linh" },
      ],
      culture: [
        { key: "love", emoji: "🏛️", label: "Di sản" },
        { key: "wow", emoji: "❤️", label: "Yêu" },
        { key: "haha", emoji: "🪷", label: "Thanh" },
        { key: "aww", emoji: "🥹", label: "Thương" },
        { key: "clap", emoji: "🥁", label: "Vang" },
      ],
    };

    function getActiveOptions() {
      const s = typeof resolveSeasonName === "function" ? resolveSeasonName(activeSeasonMode) : "winter";
      return SEASON_REACTION_SETS[s] || SEASON_REACTION_SETS.winter;
    }

    function getOptionByKey(emojiKey) {
      const list = getActiveOptions();
      for (let i = 0; i < list.length; i += 1) {
        if (list[i].key === emojiKey) return list[i];
      }
      return null;
    }

    const VALID_KEYS = { love: true, wow: true, haha: true, aww: true, clap: true };

    let state = { counts: {}, mine: {} };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved === "object") {
        if (saved.counts && typeof saved.counts === "object") state.counts = saved.counts;
        if (saved.mine && typeof saved.mine === "object") state.mine = saved.mine;
      }
    } catch (e) {}

    const subscribers = {};
    const themeRefreshers = [];
    let activeLightboxKey = null;
    let activeLightboxEl = null;

    function getPhotoKey(src) {
      const raw = String(src || "").trim();
      if (!raw) return "unknown";
      if (raw.indexOf("data:") === 0) {
        let h = 2166136261;
        for (let i = 0; i < Math.min(raw.length, 400); i += 1) {
          h ^= raw.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return "user_" + (h >>> 0).toString(36) + "_" + raw.length;
      }
      return raw.split("?")[0].split("#")[0];
    }

    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {}
    }

    function getApiUrl() {
      if (typeof CONFIG === "undefined" || !CONFIG.wishes) return "";
      return String(CONFIG.wishes.commentApiUrl || "").trim();
    }

    function getCounts(key) {
      return state.counts[key] || {};
    }

    function getSummary(key) {
      const counts = getCounts(key);
      const opts = getActiveOptions();
      let total = 0;
      const ranked = [];
      opts.forEach(function (opt) {
        const n = Math.max(0, parseInt(counts[opt.key] || 0, 10) || 0);
        total += n;
        if (n > 0) ranked.push({ opt: opt, n: n });
      });
      ranked.sort(function (a, b) {
        return b.n - a.n;
      });
      return {
        total: total,
        topIcons: ranked.map(function (r) { return r.opt.emoji; }).join(""),
        mine: state.mine[key] || "",
        counts: counts,
      };
    }

    function notify(key) {
      const list = subscribers[key];
      if (list) {
        list.forEach(function (fn) {
          try { fn(); } catch (e) {}
        });
      }
      if (activeLightboxEl && activeLightboxKey === key) {
        renderLightboxBar(activeLightboxEl, key, true);
      }
    }

    function refreshAllForSeason() {
      themeRefreshers.forEach(function (fn) {
        try { fn(); } catch (e) {}
      });
      Object.keys(subscribers).forEach(function (k) {
        notify(k);
      });
      if (activeLightboxEl && activeLightboxKey) {
        renderLightboxBar(activeLightboxEl, activeLightboxKey, true);
      }
    }

    window.addEventListener("haha:theme-changed", refreshAllForSeason);

    function spawnFloatingEmoji(x, y, emoji) {
      const layer = document.getElementById("fx-layer");
      if (prefersReducedMotion || !layer) return;
      const group = beginDomBurstGroup();
      const count = isCompactMobile() ? 3 : 4;
      for (let i = 0; i < count; i += 1) {
        const node = el("span", "fx-heart", emoji);
        const size = 18 + Math.random() * 8;
        node.style.fontSize = size.toFixed(1) + "px";
        mountGpuFxNode(
          layer,
          node,
          {
            x: x,
            y: y,
            dx: (Math.random() - 0.5) * 68,
            dy: -48 - Math.random() * 52,
            rot: (Math.random() - 0.5) * 20,
            dur: 760 + Math.random() * 200,
            delay: i * 28,
            isFloat: true,
          },
          group
        );
      }
    }

    function toggleReaction(photoSrcOrKey, emojiKey, originX, originY, isKeyAlready) {
      if (!VALID_KEYS[emojiKey]) return;
      const key = isKeyAlready ? photoSrcOrKey : getPhotoKey(photoSrcOrKey);
      if (!state.counts[key]) state.counts[key] = {};

      // Thả cảm xúc tự do không giới hạn: mỗi lần chạm luôn cộng thêm +1 vào biểu tượng tương ứng
      state.counts[key][emojiKey] = (state.counts[key][emojiKey] || 0) + 1;
      state.mine[key] = emojiKey;

      saveState();
      notify(key);
      hapticTap(10);
      try {
        window.dispatchEvent(new CustomEvent("haha:love-updated"));
      } catch (e) {}

      const activeOpt = getOptionByKey(emojiKey);
      if (originX !== undefined && originY !== undefined && activeOpt) {
        spawnFloatingEmoji(originX, originY, activeOpt.emoji);
      }
      festiveAudio.playSparkle();

      const apiUrl = getApiUrl();
      if (apiUrl && typeof fetch === "function" && key.indexOf("user_") !== 0) {
        try {
          fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              author: "Reaction",
              text: SYNC_PREFIX + JSON.stringify({ k: key, r: emojiKey }),
              time: new Date().toISOString(),
            }),
          }).catch(function () {});
        } catch (e) {}
      }
    }

    function syncFromCloud() {
      const apiUrl = getApiUrl();
      if (!apiUrl || typeof fetch !== "function") return;
      fetch(apiUrl)
        .then(function (res) { return res.json(); })
        .then(function (rows) {
          if (!Array.isArray(rows)) return;
          const cloudCounts = {};
          rows.forEach(function (row) {
            if (!row || typeof row.text !== "string" || row.text.indexOf(SYNC_PREFIX) !== 0) return;
            try {
              const payload = JSON.parse(row.text.slice(SYNC_PREFIX.length));
              if (!payload || !payload.k) return;
              if (!cloudCounts[payload.k]) cloudCounts[payload.k] = {};
              if (payload.p && VALID_KEYS[payload.p]) {
                cloudCounts[payload.k][payload.p] = Math.max(0, (cloudCounts[payload.k][payload.p] || 0) - 1);
              }
              if (payload.r && VALID_KEYS[payload.r]) {
                cloudCounts[payload.k][payload.r] = (cloudCounts[payload.k][payload.r] || 0) + 1;
              }
            } catch (e) {}
          });
          Object.keys(cloudCounts).forEach(function (k) {
            if (!state.counts[k]) state.counts[k] = {};
            Object.keys(VALID_KEYS).forEach(function (rk) {
              const cVal = cloudCounts[k][rk] || 0;
              const lVal = state.counts[k][rk] || 0;
              state.counts[k][rk] = Math.max(cVal, lVal);
            });
            notify(k);
          });
          saveState();
        })
        .catch(function () {});
    }

    function closeAllPickers(exceptTray) {
      document.querySelectorAll(".react-picker-tray:not([hidden])").forEach(function (t) {
        if (t !== exceptTray) t.hidden = true;
      });
    }

    document.addEventListener("click", function (ev) {
      if (!ev.target || typeof ev.target.closest !== "function" || !ev.target.closest(".react-actions-left")) {
        closeAllPickers(null);
      }
    });

    function buildBar(photoSrc, opts) {
      const key = getPhotoKey(photoSrc);
      const bar = el("div", "photo-react-bar" + (opts && opts.dark ? " is-dark" : ""));
      bar.addEventListener("click", function (ev) { ev.stopPropagation(); });
      bar.addEventListener("keydown", function (ev) { ev.stopPropagation(); });

      const left = el("div", "react-actions-left");
      const triggerBtn = el("button", "react-trigger-btn");
      triggerBtn.type = "button";
      triggerBtn.setAttribute("aria-label", "Thả cảm xúc cho ảnh này");

      const moreBtn = el("button", "react-more-btn", "☺");
      moreBtn.type = "button";
      moreBtn.setAttribute("aria-label", "Chọn biểu tượng cảm xúc khác");
      moreBtn.setAttribute("title", "Chọn thêm cảm xúc (Yêu, Cưng, Haha, Xỉu, Giỏi)");

      const tray = el("div", "react-picker-tray");
      tray.hidden = true;
      tray.setAttribute("role", "menu");

      function populateTray() {
        tray.innerHTML = "";
        getActiveOptions().forEach(function (opt) {
          const optBtn = el("button", "react-emoji-opt", opt.emoji);
          optBtn.type = "button";
          optBtn.setAttribute("aria-label", opt.label);
          optBtn.setAttribute("title", opt.label);
          optBtn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            const pos = getEventCoords(ev, optBtn);
            tray.hidden = true;
            toggleReaction(key, opt.key, pos.x, pos.y, true);
          });
          tray.appendChild(optBtn);
        });
      }
      populateTray();
      themeRefreshers.push(populateTray);

      const summary = el("div", "react-summary");
      const summaryIcons = el("span", "react-summary-icons");
      const summaryCount = el("span", "react-summary-count");
      summary.appendChild(summaryIcons);
      summary.appendChild(summaryCount);

      function renderBarState() {
        const info = getSummary(key);
        const firstOpt = getActiveOptions()[0];
        const mineOpt = info.mine ? getOptionByKey(info.mine) : null;
        if (mineOpt) {
          triggerBtn.classList.add("has-reacted");
          triggerBtn.textContent = mineOpt.emoji + " " + mineOpt.label;
        } else {
          triggerBtn.classList.remove("has-reacted");
          triggerBtn.textContent = (firstOpt ? firstOpt.emoji : "🤍") + " " + (firstOpt ? firstOpt.label : "Yêu");
        }
        if (info.total > 0) {
          summary.classList.remove("is-zero");
          summaryIcons.textContent = info.topIcons || (firstOpt ? firstOpt.emoji : "❤️");
          summaryCount.textContent = String(info.total);
          summary.setAttribute("aria-label", info.total + " lượt tương tác");
        } else {
          summary.classList.add("is-zero");
          summaryIcons.textContent = "♡";
          summaryCount.textContent = "0";
          summary.setAttribute("aria-label", "Chưa có lượt tương tác");
        }
      }

      let holdTimer = null;
      let didLongPress = false;
      triggerBtn.addEventListener("pointerdown", function () {
        didLongPress = false;
        holdTimer = setTimeout(function () {
          didLongPress = true;
          closeAllPickers(tray);
          tray.hidden = false;
        }, 380);
      });
      triggerBtn.addEventListener("pointerup", function () { clearTimeout(holdTimer); });
      triggerBtn.addEventListener("pointerleave", function () { clearTimeout(holdTimer); });
      triggerBtn.addEventListener("pointercancel", function () { clearTimeout(holdTimer); });

      triggerBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (didLongPress) {
          didLongPress = false;
          return;
        }
        const pos = getEventCoords(ev, triggerBtn);
        const curMine = state.mine[key] || "";
        toggleReaction(key, curMine || "love", pos.x, pos.y, true);
      });

      moreBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        const willOpen = tray.hidden;
        closeAllPickers(tray);
        tray.hidden = !willOpen;
      });

      // Trên máy tính, rê chuột nhẹ vào cụm nút cũng bật khay chọn cảm xúc mượt như Facebook
      let hoverCloseTimer = null;
      left.addEventListener("mouseenter", function () {
        if (window.matchMedia && !window.matchMedia("(hover: hover)").matches) return;
        clearTimeout(hoverCloseTimer);
        closeAllPickers(tray);
        tray.hidden = false;
      });
      left.addEventListener("mouseleave", function () {
        hoverCloseTimer = setTimeout(function () {
          tray.hidden = true;
        }, 180);
      });

      left.appendChild(tray);
      left.appendChild(triggerBtn);
      left.appendChild(moreBtn);
      bar.appendChild(left);
      bar.appendChild(summary);

      if (!subscribers[key]) subscribers[key] = [];
      subscribers[key].push(renderBarState);
      renderBarState();

      return bar;
    }

    function renderLightboxBar(containerEl, photoSrcOrKey, isKeyAlready) {
      if (!containerEl) return;
      const key = isKeyAlready ? photoSrcOrKey : getPhotoKey(photoSrcOrKey);
      activeLightboxKey = key;
      activeLightboxEl = containerEl;
      containerEl.innerHTML = "";
      const info = getSummary(key);

      // Hiện gọn các icon đã được thả (tương ứng mùa lễ hội!) + tổng lượt ngay cạnh nút thả cảm xúc ở góc phải dưới khung Haha thì thầm
      const opts = getActiveOptions();
      const activeEmojis = [];
      opts.forEach(function (opt) {
        if ((info.counts[opt.key] || 0) > 0) activeEmojis.push(opt.emoji);
      });
      if (info.total > 0 && activeEmojis.length) {
        const sumEl = el("span", "lb-react-summary");
        sumEl.textContent = activeEmojis.join("") + " " + info.total;
        containerEl.appendChild(sumEl);
      }

      const tray = el("div", "lb-react-tray");
      tray.hidden = true;
      tray.setAttribute("role", "group");
      tray.setAttribute("aria-label", "Chọn cảm xúc cho ảnh");

      opts.forEach(function (opt) {
        const count = Math.max(0, parseInt(info.counts[opt.key] || 0, 10) || 0);
        const pill = el("button", "lightbox-react-pill" + (info.mine === opt.key ? " is-mine" : ""));
        pill.type = "button";
        pill.setAttribute("aria-label", opt.label + (count > 0 ? " (" + count + ")" : ""));
        pill.setAttribute("title", opt.label);
        pill.textContent = opt.emoji;
        pill.addEventListener("click", function (ev) {
          ev.stopPropagation();
          const pos = getEventCoords(ev, pill);
          tray.hidden = true;
          toggleReaction(key, opt.key, pos.x, pos.y, true);
        });
        tray.appendChild(pill);
      });

      const mineOpt = info.mine ? getOptionByKey(info.mine) : null;
      const triggerBtn = el("button", "lb-react-trigger");
      triggerBtn.type = "button";
      triggerBtn.setAttribute("aria-expanded", "false");
      triggerBtn.setAttribute("aria-label", "Thả biểu tượng cảm xúc cho ảnh này");
      triggerBtn.title = "Thả cảm xúc";
      triggerBtn.textContent = (mineOpt ? mineOpt.emoji : opts[0].emoji) + " Thả";

      triggerBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        const willOpen = tray.hidden;
        tray.hidden = !willOpen;
        triggerBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        hapticTap(8);
      });

      containerEl.appendChild(tray);
      containerEl.appendChild(triggerBtn);
    }

    function getTotalAll() {
      let sum = 0;
      Object.keys(state.counts).forEach(function (k) {
        const c = state.counts[k];
        if (!c) return;
        Object.keys(VALID_KEYS).forEach(function (rk) {
          sum += Math.max(0, parseInt(c[rk] || 0, 10) || 0);
        });
      });
      return sum;
    }

    return {
      buildBar: buildBar,
      renderLightboxBar: renderLightboxBar,
      syncFromCloud: syncFromCloud,
      toggleReaction: toggleReaction,
      getTotalAll: getTotalAll,
    };
  })();

  /* --------------------------------------------------------------------------
     Hộp xem ảnh lớn (Lightbox) — kèm ô thoại vui của bé Haha ở góc dưới trái
     -------------------------------------------------------------------------- */
  const lightbox = (function createLightbox() {
    const root = document.getElementById("lightbox");
    const bgBlurEl = document.getElementById("lightbox-bg-blur");
    const imgEl = document.getElementById("lightbox-img");
    const captionEl = document.getElementById("lightbox-caption");
    const counterEl = document.getElementById("lightbox-counter");
    const speechBox = document.getElementById("lightbox-speech");
    const speechText = document.getElementById("lightbox-speech-text");
    const reactBarEl = document.getElementById("lightbox-react-bar");
    const autoplayBtn = document.getElementById("lightbox-autoplay");
    const downloadBtn = document.getElementById("lightbox-download");
    let autoplayTimer = null;
    let slideBlurTimer = null;
    let kenToggle = false;

    function applyKenBurns() {
      if (!imgEl || !root || !root.classList.contains("is-slideshow")) return;
      imgEl.classList.remove("is-ken-in", "is-ken-out");
      void imgEl.offsetWidth;
      kenToggle = !kenToggle;
      imgEl.classList.add(kenToggle ? "is-ken-in" : "is-ken-out");
    }

    function stopAutoplay() {
      if (autoplayTimer) {
        clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
      if (slideBlurTimer) {
        clearTimeout(slideBlurTimer);
        slideBlurTimer = null;
      }
      if (root) root.classList.remove("is-slideshow");
      if (imgEl) imgEl.classList.remove("is-ken-in", "is-ken-out", "is-slide-blur");
      if (autoplayBtn) {
        autoplayBtn.classList.remove("is-playing");
        autoplayBtn.innerHTML = '<span aria-hidden="true">▶</span><span>Chiếu</span>';
      }
    }

    function advanceSlideshow() {
      if (root.hidden || document.hidden || !items.length) return;
      imgEl.classList.add("is-slide-blur");
      clearTimeout(slideBlurTimer);
      slideBlurTimer = setTimeout(function () {
        if (!autoplayTimer || root.hidden) return;
        currentIndex = (currentIndex + 1) % items.length;
        updateView();
        requestAnimationFrame(function () {
          imgEl.classList.remove("is-slide-blur");
          applyKenBurns();
        });
      }, 360);
    }

    function toggleAutoplay() {
      if (autoplayTimer) {
        stopAutoplay();
        return;
      }
      if (items.length <= 1) {
        if (typeof window.__openHahaCinema === "function") {
          close();
          window.__openHahaCinema();
        }
        return;
      }
      if (root) root.classList.add("is-slideshow");
      if (autoplayBtn) {
        autoplayBtn.classList.add("is-playing");
        autoplayBtn.innerHTML = '<span aria-hidden="true">⏸</span><span>Dừng</span>';
      }
      festiveAudio.enableIfNeeded();
      applyKenBurns();
      autoplayTimer = setInterval(advanceSlideshow, 4300);
    }

    if (autoplayBtn) {
      autoplayBtn.innerHTML = '<span aria-hidden="true">▶</span><span>Chiếu</span>';
      autoplayBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        toggleAutoplay();
      });
    }
    const closeBtn = document.getElementById("lightbox-close");
    const prevBtn = document.getElementById("lightbox-prev");
    const nextBtn = document.getElementById("lightbox-next");
    const stage = document.getElementById("lightbox-stage");

    // Kho câu thoại tự giới thiệu & nói vui không giới hạn của bé Haha
    const hahaQuotes = [
      "“Chào ông bà ạ, con là Haha đây! Hôm nay con ngoan lắm luôn!”",
      "“Cô chú nhìn hai cái má bánh bao của con có cưng hông nè~”",
      "“Bức này con đang tạo dáng mẫu nhí cho bố mẹ chụp đó ạ!”",
      "“Hehe, ai đang ngắm ảnh con mà cười tủm tỉm thế kia?”",
      "“Con là Phạm Nhật Duy, tên ở nhà là Haha — chuyên phát năng lượng tích cực!”",
      "“Ông bà ơi, con lớn thêm một xíu rồi nè, sắp biết nói chuyện rồi đó!”",
      "“Mùa Giáng Sinh đầu tiên của con ấm áp nhất trên đời luôn ạ!”",
      "“Tấm này con đang hóng chuyện cả nhà mình đó, ai gọi con đấy?”",
      "“Con xin gửi một nụ cười tít mắt tới tất cả mọi người nhé!”",
      "“Bố mẹ bảo nhìn ảnh này của con là hết mệt liền luôn đó ạ!”",
      "“Chào cả nhà! Con ăn ngoan, ngủ ngoan để mau lớn đi chơi Tết nha!”",
      "“Ui, máy ảnh đâu rồi, để con cười thêm một cái thật tươi nào!”",
      "“Ông già Noel ơi, năm nay con ngoan lắm, tặng con thêm thật nhiều cái thơm nha!”",
      "“Ai lướt qua tấm này nhớ gửi cho con một cái thơm má nhé ạ!”",
      "“Con đang suy nghĩ xem lát nữa nên cười hay nên bi bô gọi bố mẹ đây~”",
      "“Cảm ơn ông bà và cô chú đã lưu giữ thật nhiều kỷ niệm đẹp cho Haha!”",
    ];
    let lastQuoteIdx = -1;

    let items = [];
    let currentIndex = 0;
    let lastTrigger = null;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;

    function pickQuote(item) {
      if (item && item.speech) return item.speech;
      let idx = Math.floor(Math.random() * hahaQuotes.length);
      if (idx === lastQuoteIdx) idx = (idx + 1) % hahaQuotes.length;
      lastQuoteIdx = idx;
      return hahaQuotes[idx];
    }

    function updateView() {
      if (!items.length) return;
      const item = items[currentIndex];
      imgEl.src = item.src;
      imgEl.alt = item.caption || "Ảnh kỷ niệm của Haha";
      if (bgBlurEl && item.src) {
        bgBlurEl.style.backgroundImage = 'url("' + item.src + '")';
      }
      captionEl.textContent = item.caption || "";
      counterEl.textContent =
        items.length > 1 ? currentIndex + 1 + " / " + items.length : "";

      if (speechBox && speechText) {
        speechText.textContent = pickQuote(item);
        speechBox.hidden = false;
        // Reset animation nhẹ mỗi khi chuyển ảnh
        speechBox.style.animation = "none";
        void speechBox.offsetWidth;
        speechBox.style.animation = "";
      }

      if (downloadBtn) {
        downloadBtn.href = item.src;
        const cleanName = "haha-ky-niem-" + (currentIndex + 1) + ".jpg";
        downloadBtn.setAttribute("download", cleanName);
      }

      if (reactBarEl && item.src) {
        photoReactions.renderLightboxBar(reactBarEl, item.src);
      }

      // Tải trước ảnh kế tiếp & ảnh trước đó để vuốt chuyển ảnh tức thì 0ms
      [currentIndex + 1, currentIndex - 1].forEach(function (idx) {
        if (idx >= 0 && idx < items.length && items[idx] && items[idx].src) {
          const pre = new Image();
          pre.decoding = "async";
          pre.src = items[idx].src;
        }
      });

      prevBtn.hidden = items.length <= 1 || currentIndex <= 0;
      nextBtn.hidden = items.length <= 1 || currentIndex >= items.length - 1;
    }

    if (downloadBtn) {
      downloadBtn.addEventListener("click", function () {
        festiveAudio.playSparkle();
        magicToast.show("Đang tải ảnh kỷ niệm của Haha về máy... ✦", 2400);
      });
    }

    // Nút "Tạo thiệp" ngay trong Lightbox — đóng khung Polaroid + lời Haha thì thầm gửi Zalo
    const shareCardBtn = document.getElementById("lightbox-share-card");
    if (shareCardBtn) {
      shareCardBtn.addEventListener("click", function () {
        const curItem = items[currentIndex];
        if (!curItem || !curItem.src) return;
        const quote = (speechText && speechText.textContent) || curItem.caption || "Kỷ niệm đáng yêu của Haha ♥";
        const caption = curItem.caption || "Nhật ký lớn khôn của Haha";
        festiveAudio.playSparkle();
        magicToast.show("Đang đóng khung thiệp kỷ niệm gửi Zalo... ✦", 2600);
        createShareCardPng({
          photoSrc: curItem.src,
          badge: "✦ Kỷ niệm bé Haha · " + formatDateDots(new Date()) + " ✦",
          title: caption,
          message: quote,
          footer: "hahaduynhat.github.io ♥",
          fileName: "thiep-haha-ky-niem.png",
        });
      });
    }

    function open(galleryItems, startIndex, triggerEl) {
      if (!galleryItems || !galleryItems.length) return;
      items = galleryItems;
      currentIndex = Math.max(0, Math.min(startIndex || 0, items.length - 1));
      lastTrigger = triggerEl || document.activeElement;

      updateView();
      root.hidden = false;
      document.body.classList.add("no-scroll");
      closeBtn.focus();
    }

    function close() {
      if (root.hidden) return;
      stopAutoplay();
      root.hidden = true;
      document.body.classList.remove("no-scroll");
      imgEl.removeAttribute("src");
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
    }

    function step(delta) {
      if (items.length <= 1) return;
      stopAutoplay();
      const nextIdx = currentIndex + delta;
      if (nextIdx < 0 || nextIdx >= items.length) return;
      currentIndex = nextIdx;
      updateView();
      festiveAudio.playSparkle();
    }

    imgEl.addEventListener("click", function () {
      if (autoplayTimer) {
        stopAutoplay();
      }
    });

    imgEl.addEventListener("dblclick", function (event) {
      const pos = getEventCoords(event, imgEl);
      const curItem = items[currentIndex];
      if (curItem && curItem.src) {
        photoReactions.toggleReaction(curItem.src, "love", pos.x, pos.y);
      }
      triggerAlternatingTapFx(pos.x, pos.y);
      festiveAudio.playSparkle();
      magicToast.show("Đã thả tim + gửi nụ hôn tới Haha! ♥", 2200);
    });

    closeBtn.addEventListener("click", close);
    prevBtn.addEventListener("click", function () {
      step(-1);
    });
    nextBtn.addEventListener("click", function () {
      step(1);
    });

    root.addEventListener("click", function (event) {
      if (!event.target.closest || !event.target.closest(".lightbox-react-bar")) {
        const openTray = root.querySelector(".lb-react-tray:not([hidden])");
        if (openTray) {
          openTray.hidden = true;
          const trig = root.querySelector(".lb-react-trigger");
          if (trig) trig.setAttribute("aria-expanded", "false");
        }
      }
      if (
        event.target === root ||
        event.target.classList.contains("lightbox-dialog") ||
        event.target === stage ||
        event.target.hasAttribute("data-lightbox-close")
      ) {
        close();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (root.hidden) return;
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    });

    stage.addEventListener(
      "touchstart",
      function (event) {
        if (event.changedTouches && event.changedTouches.length) {
          touchStartX = event.changedTouches[0].clientX;
          touchStartY = event.changedTouches[0].clientY;
        }
      },
      { passive: true }
    );

    stage.addEventListener(
      "touchend",
      function (event) {
        if (event.changedTouches && event.changedTouches.length) {
          touchEndX = event.changedTouches[0].clientX;
          touchEndY = event.changedTouches[0].clientY;
          const diffX = touchEndX - touchStartX;
          const diffY = touchEndY - touchStartY;

          if (diffY > 70 && Math.abs(diffY) > Math.abs(diffX)) {
            close();
            return;
          }
          if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY)) {
            step(diffX < 0 ? 1 : -1);
          }
        }
      },
      { passive: true }
    );

    return { open: open, close: close };
  })();

  function parseBirthDate(birthDateStr) {
    if (!birthDateStr) return null;
    const parts = String(birthDateStr).trim().split(/[\/.-]/);
    if (parts.length !== 3) return null;
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    if (!day || !month || !year) return null;
    return { day: day, month: month, year: year };
  }

  function formatDateDots(d) {
    return (
      String(d.getDate()).padStart(2, "0") +
      "." +
      String(d.getMonth() + 1).padStart(2, "0") +
      "." +
      d.getFullYear()
    );
  }

  function getSeasonKicker(now, birthYear) {
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const y = now.getFullYear();
    if (m === 12 && d <= 26) {
      return y === birthYear
        ? "✦ Mùa Giáng Sinh đầu tiên của con ✦"
        : "✦ Mùa Giáng Sinh an lành bên con ✦";
    }
    if ((m === 12 && d >= 27) || (m === 1 && d <= 5)) {
      return "✦ Chào đón Năm Mới rực rỡ bên con ✦";
    }
    if ((m === 1 && d >= 6) || (m === 2 && d <= 22)) {
      return "✦ Mùa Xuân ấm áp bên gia đình nhỏ ✦";
    }
    if (m === 3 || m === 4) {
      return "✦ Những ngày xuân dịu dàng bên con ✦";
    }
    if (m === 5 || (m === 6 && d <= 5)) {
      return "✦ Ngày Quốc tế Thiếu nhi vui vẻ của con ✦";
    }
    if ((m === 6 && d >= 6) || (m === 7 && d <= 16)) {
      return "✦ Mừng tháng sinh nhật rực rỡ của Haha ✦";
    }
    if ((m === 7 && d >= 17) || m === 8 || m === 9) {
      return "✦ Mùa Thu trong trẻo & Trung Thu bên con ✦";
    }
    return "✦ Những ngày thu đông ấm áp bên con ✦";
  }

  function formatMilestoneLabel(months, isExactDay) {
    const prefix = isExactDay ? "Tròn " : "";
    if (months >= 12 && months % 12 === 0) {
      return prefix + (months / 12) + " tuổi";
    }
    if (months > 12) {
      const yrs = Math.floor(months / 12);
      const rem = months % 12;
      return prefix + yrs + " tuổi " + rem + " tháng";
    }
    return prefix + months + " tháng tuổi";
  }

  function formatNextMilestoneShort(nextMonths) {
    if (nextMonths >= 12 && nextMonths % 12 === 0) {
      return "Hẹn con ở mốc tròn " + (nextMonths / 12) + " tuổi";
    }
    return "Hẹn con ở tháng thứ " + nextMonths;
  }

  function computeLiveMilestone(birthDateStr) {
    const parsed = parseBirthDate(birthDateStr);
    if (!parsed) return null;
    const birth = new Date(parsed.year, parsed.month - 1, parsed.day);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.floor((today.getTime() - birth.getTime()) / 86400000);
    if (diffDays < 0) return null;

    let completedMonths =
      (today.getFullYear() - parsed.year) * 12 +
      (today.getMonth() - (parsed.month - 1));
    if (today.getDate() < parsed.day) {
      completedMonths -= 1;
    }
    completedMonths = Math.max(0, completedMonths);

    const isExactMilestoneDay = today.getDate() === parsed.day && completedMonths > 0;
    const todayDots = formatDateDots(today);
    const ageLabel = formatMilestoneLabel(completedMonths, isExactMilestoneDay);

    // Tự động tính cột mốc tháng kế tiếp luôn nằm ở tương lai (tháng 6, tháng 7, ..., 1 tuổi...)
    let nextMonths = completedMonths + 1;
    let nextDate = new Date(parsed.year, parsed.month - 1 + nextMonths, parsed.day, 0, 0, 0);
    while (nextDate.getTime() <= now.getTime()) {
      nextMonths += 1;
      nextDate = new Date(parsed.year, parsed.month - 1 + nextMonths, parsed.day, 0, 0, 0);
    }

    const nextAgeLabel = formatMilestoneLabel(nextMonths, true).toLowerCase();

    return {
      daysTogether: diffDays,
      completedMonths: completedMonths,
      isExactMilestoneDay: isExactMilestoneDay,
      todayDots: todayDots,
      seasonKicker: getSeasonKicker(now, parsed.year),
      milestoneLine: "✦ " + ageLabel + " · " + todayDots + " ✦",
      pageTitle: "Haha " + ageLabel.toLowerCase() + " · " + todayDots,
      closingTitle: formatNextMilestoneShort(nextMonths),
      nextTargetDate: nextDate,
      nextTargetTitle: "Haha " + nextAgeLabel + " · " + formatDateDots(nextDate),
      nextMonths: nextMonths,
    };
  }

  function getVietnamTodayParts() {
    const d = new Date();
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        day: "numeric",
        month: "numeric",
        year: "numeric",
      }).formatToParts(d);
      const map = {};
      parts.forEach(function (p) { map[p.type] = parseInt(p.value, 10); });
      if (map.day && map.month && map.year) return map;
    } catch (e) {}
    return { day: d.getDate(), month: d.getMonth() + 1, year: d.getFullYear() };
  }

  function formatVietnamLongDate(dateObj) {
    const d = dateObj || new Date();
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        day: "numeric",
        month: "numeric",
        year: "numeric",
      }).formatToParts(d);
      const map = {};
      parts.forEach(function (p) {
        map[p.type] = p.value;
      });
      if (map.day && map.month && map.year) {
        return "Ngày " + map.day + " tháng " + map.month + " năm " + map.year;
      }
    } catch (e) {}
    return "Ngày " + d.getDate() + " tháng " + (d.getMonth() + 1) + " năm " + d.getFullYear();
  }

  /* Tự động tính ngày lễ KẾ CẬN chuẩn lịch Việt Nam cho từng chủ đề (luôn gọn đúng 1 dòng duy nhất!) */
  function getHolidayDateLine(seasonKey) {
    const today = getVietnamTodayParts();
    const todayNum = today.year * 10000 + today.month * 100 + today.day;

    function pad2(n) { return (n < 10 ? "0" : "") + n; }
    function nextSolar(m, d) {
      let y = today.year;
      if (y * 10000 + m * 100 + d < todayNum - 5) y += 1;
      return pad2(d) + "." + pad2(m) + "." + y;
    }

    // Lịch chuẩn Mùng 1 Tết Nguyên Đán & Rằm Trung Thu Việt Nam (2026–2035)
    const TET_DATES = [
      [2026, 2, 17, "Bính Ngọ"], [2027, 2, 6, "Đinh Mùi"], [2028, 1, 26, "Mậu Thân"],
      [2029, 2, 13, "Kỷ Dậu"], [2030, 2, 3, "Canh Tuất"], [2031, 1, 23, "Tân Hợi"],
      [2032, 2, 11, "Nhâm Tý"], [2033, 1, 31, "Quý Sửu"], [2034, 2, 19, "Giáp Dần"],
      [2035, 2, 8, "Ất Mão"],
    ];
    const AUTUMN_DATES = [
      [2026, 9, 25], [2027, 9, 15], [2028, 10, 3], [2029, 9, 22], [2030, 9, 12],
      [2031, 10, 1], [2032, 9, 19], [2033, 9, 8], [2034, 9, 27], [2035, 9, 16],
    ];

    if (seasonKey === "spring") {
      let pick = TET_DATES[TET_DATES.length - 1];
      for (let i = 0; i < TET_DATES.length; i += 1) {
        const t = TET_DATES[i];
        if (t[0] * 10000 + t[1] * 100 + t[2] >= todayNum - 10) { pick = t; break; }
      }
      return pad2(pick[2]) + "." + pad2(pick[1]) + "." + pick[0] + " · Tết " + pick[3] + " 🌸";
    }
    if (seasonKey === "autumn") {
      let pick = AUTUMN_DATES[AUTUMN_DATES.length - 1];
      for (let i = 0; i < AUTUMN_DATES.length; i += 1) {
        const a = AUTUMN_DATES[i];
        if (a[0] * 10000 + a[1] * 100 + a[2] >= todayNum - 7) { pick = a; break; }
      }
      return pad2(pick[2]) + "." + pad2(pick[1]) + "." + pick[0] + " · Tết Trung Thu 🏮";
    }
    if (seasonKey === "liberation") return nextSolar(4, 30) + " · Đại lễ 30/4 🇻🇳";
    if (seasonKey === "summer") return nextSolar(6, 1) + " · Mùa Hè 1/6 ☀️";
    if (seasonKey === "gratitude") return nextSolar(7, 27) + " · Tri Ân 27/7 🪷";
    if (seasonKey === "national") return nextSolar(9, 2) + " · Quốc Khánh 2/9 🇻🇳";
    if (seasonKey === "culture") return nextSolar(11, 23) + " · Di Sản 23/11 🏛️";
    // Mùa Giáng Sinh: hiện ngày Giáng Sinh kế cận (25.12)
    return nextSolar(12, 25) + " · Giáng Sinh ❄️";
  }

  let heroGhibliCtrl = null;

  /* --------------------------------------------------------------------------
     1. Dựng Bìa thư (Hero)
     -------------------------------------------------------------------------- */
  function renderHero(baby) {
    const container = document.getElementById("hero");
    if (!container || !baby) return;

    const live = computeLiveMilestone(baby.birthDate);
    if (live && live.pageTitle) {
      document.title = live.pageTitle;
    }

    const lights = el("div", "hero-lights");
    lights.setAttribute("aria-hidden", "true");
    lights.innerHTML =
      '<svg viewBox="0 0 1200 86" preserveAspectRatio="none" fill="none">' +
      '<path d="M0 12 Q 150 62, 300 24 T 600 28 T 900 24 T 1200 14" stroke="#C69B4B" stroke-opacity="0.55" stroke-width="1.5"/>' +
      '<circle class="hero-bulb" cx="110" cy="36" r="5" fill="#F2D184"/>' +
      '<circle class="hero-bulb" cx="245" cy="32" r="4.2" fill="#FFF3D1"/>' +
      '<circle class="hero-bulb" cx="415" cy="44" r="5.2" fill="#E6BC63"/>' +
      '<circle class="hero-bulb" cx="590" cy="30" r="4.6" fill="#FFF3D1"/>' +
      '<circle class="hero-bulb" cx="765" cy="46" r="5" fill="#F2D184"/>' +
      '<circle class="hero-bulb" cx="935" cy="26" r="4.4" fill="#FFF3D1"/>' +
      '<circle class="hero-bulb" cx="1090" cy="32" r="5" fill="#E6BC63"/>' +
      "</svg>";
    container.appendChild(lights);

    const magicStar = createHeroDeco(
      '<svg viewBox="0 0 64 64" fill="none"><path d="M32 6l5.2 18.8L56 30l-18.8 5.2L32 54l-5.2-18.8L8 30l18.8-5.2L32 6Z" fill="#DFBA70" stroke="#C69B4B" stroke-width="1.2"/></svg>',
      "hero-deco-star-right"
    );
    magicStar.setAttribute("title", "Bấm để nhận phép màu bất ngờ");
    magicStar.addEventListener("click", function (event) {
      const pos = getEventCoords(event, magicStar);
      triggerChristmasMagic(pos.x, pos.y);
    });
    container.appendChild(magicStar);

    const inner = el("div", "hero-inner");
    attachBabyBlurBackdrop(inner, baby.heroBgPhoto || "assets/photos/hero-bg.jpg");

    inner.appendChild(
      el(
        "p",
        "hero-kicker hero-fade",
        (live && live.seasonKicker) || "✦ Mùa Giáng Sinh đầu tiên của con ✦"
      )
    );
    const nameHeading = el("h1", "hero-name hero-fade");
    const logoWrap = el("span", "hero-name-logo-wrap");
    logoWrap.setAttribute("title", "Chạm 5 lần liên tiếp để mở bất ngờ bí mật!");
    const logoImg = document.createElement("img");
    logoImg.src = "assets/photos/haha-logo.png";
    logoImg.alt = baby.nickname || "Haha";
    logoImg.className = "hero-name-logo";
    logoImg.decoding = "async";
    logoWrap.appendChild(logoImg);
    nameHeading.appendChild(logoWrap);

    // Bất ngờ bí mật C: Chạm 5 lần liên tiếp vào chữ HAHA -> Cơn mưa sticker mặt Haha + tiếng cười!
    let logoTapCount = 0;
    let logoTapTimer = null;
    logoWrap.addEventListener("click", function (event) {
      event.stopPropagation();
      logoTapCount += 1;
      clearTimeout(logoTapTimer);
      if (logoTapCount >= 5) {
        logoTapCount = 0;
        const pos = getEventCoords(event, logoWrap);
        hahaStickers.spawnBurst(pos.x, pos.y, 14);
        confettiField.launchGrandCelebration();
        snowField.flurry(3600, 34);
        festiveAudio.playHahaLaugh(baby.laughAudio || "assets/audio/haha-laugh.mp3");
        magicToast.show("🎉 Bí mật mở khóa! Cơn mưa khuôn mặt Haha tới đâyy~ ♥", 3800);
      } else {
        const pos = getEventCoords(event, logoWrap);
        spawnSnowBurst(pos.x, pos.y, 6);
        festiveAudio.playSparkle();
        logoTapTimer = setTimeout(function () {
          logoTapCount = 0;
        }, 2800);
      }
    });
    inner.appendChild(nameHeading);

    // Lời chào thông minh theo giờ trong ngày
    const greetRow = el("div", "hero-greet-row hero-fade");
    const curHour = new Date().getHours();
    let timeGreetText = "✨ Chiều nhẹ nhàng rồi, mời cả nhà ngắm ảnh Haha nạp năng lượng nha!";
    let isNightTime = false;
    if (curHour >= 5 && curHour < 11) {
      timeGreetText = "☀️ Chào buổi sáng ông bà ạ, Haha vừa thức dậy cười tươi rồi nè!";
    } else if (curHour >= 11 && curHour < 14) {
      timeGreetText = "🌤️ Buổi trưa thật êm, ông bà nhớ nghỉ ngơi một lát nhé ạ!";
    } else if (curHour >= 18 && curHour < 21) {
      timeGreetText = "🕯️ Buổi tối ấm áp bên gia đình — Haha gửi cả nhà một nụ cười tít mắt!";
    } else if (curHour >= 21 || curHour < 5) {
      timeGreetText = "🌙 Suỵt… Haha đang ngủ ngoan rồi, ông bà xem ảnh khẽ thôi nha~";
      isNightTime = true;
    }
    greetRow.appendChild(
      el("div", "hero-time-greet" + (isNightTime ? " is-night" : ""), timeGreetText)
    );
    inner.appendChild(greetRow);

    const milestoneText = (live && live.milestoneLine) || baby.milestoneLine;
    if (milestoneText) {
      inner.appendChild(
        el("p", "hero-milestone hero-fade hero-fade-delay-1", milestoneText)
      );
    }

    const daysTogether = live ? live.daysTogether : null;
    if (daysTogether !== null) {
      inner.appendChild(
        el(
          "div",
          "hero-day-counter hero-fade hero-fade-delay-1",
          "✦ " + daysTogether + " ngày ngập tràn tiếng cười bên cả nhà ✦"
        )
      );
    }

    const frame = el("div", "hero-photo-frame hero-fade hero-fade-delay-2");
    const photoBox = el("div", "hero-photo-box");

    if (baby.coverPhoto) {
      const img = document.createElement("img");
      img.src = baby.coverPhoto;
      img.alt = baby.coverCaption || "Ảnh bìa của " + baby.nickname;
      img.className = "hero-cover-orig";
      img.width = 748;
      img.height = 1024;
      img.decoding = "async";
      img.setAttribute("fetchpriority", "high");
      img.addEventListener("error", function () {
        photoBox.innerHTML = "";
        photoBox.appendChild(
          createPlaceholderCard(
            "Ảnh sắp được thêm",
            "Ảnh bìa đẹp nhất của " + baby.nickname + " sẽ xuất hiện tại đây."
          )
        );
      });
      photoBox.appendChild(img);

      // Lớp ảnh bìa biến hóa AI phong cách Studio Ghibli (chỉ áp dụng duy nhất ảnh bìa đầu tiên!)
      const ghibliMap = baby.ghibliCovers || {};
      const aiImg = document.createElement("img");
      aiImg.className = "hero-cover-ai";
      aiImg.alt = "Ảnh bìa gia đình " + baby.nickname + " phong cách Ghibli AI";
      aiImg.width = 748;
      aiImg.height = 1024;
      aiImg.decoding = "async";
      aiImg.loading = "eager";
      const initSeasonKey = resolveSeasonName(activeSeasonMode);
      let curGhibliSrc = ghibliMap[initSeasonKey] || ghibliMap.winter || "";
      let curGhibliSeason = initSeasonKey;
      let isShowingAi = false;
      let morphTimer = null;
      let heroVisible = true;

      const aiPill = el("span", "hero-ai-pill", "📷 Ảnh gốc");
      aiPill.setAttribute("aria-hidden", "true");

      if (curGhibliSrc) {
        aiImg.src = curGhibliSrc;
        photoBox.appendChild(aiImg);
        photoBox.appendChild(aiPill);
      }

      function updateAiVisual(showAi) {
        isShowingAi = Boolean(showAi && curGhibliSrc);
        photoBox.classList.toggle("is-showing-ai", isShowingAi);
        const sMeta = SEASON_META[curGhibliSeason] || SEASON_META.winter;
        aiPill.textContent = isShowingAi
          ? "✨ Ghibli · " + (sMeta.shortName || "Lễ hội")
          : "📷 Ảnh gốc · chạm xem 2 ảnh";
      }

      function scheduleNextMorph(delayMs) {
        clearTimeout(morphTimer);
        if (!curGhibliSrc || prefersReducedMotion) return;
        morphTimer = setTimeout(function () {
          if (document.hidden || !heroVisible) {
            scheduleNextMorph(2000);
            return;
          }
          if (!isShowingAi) {
            // 3s ảnh gốc -> chuyển mượt sang Ghibli AI & giữ 10s
            updateAiVisual(true);
            scheduleNextMorph(10000);
          } else {
            // 10s Ghibli AI -> chuyển mượt về ảnh gốc & giữ 3s
            updateAiVisual(false);
            scheduleNextMorph(3000);
          }
        }, delayMs);
      }

      heroGhibliCtrl = {
        setSeason: function (seasonKey, immediatePreview) {
          curGhibliSeason = seasonKey || "winter";
          const nextSrc = ghibliMap[curGhibliSeason] || ghibliMap.winter || "";
          if (!nextSrc) return;
          curGhibliSrc = nextSrc;
          if (aiImg.getAttribute("src") !== nextSrc) {
            aiImg.src = nextSrc;
          }
          clearTimeout(morphTimer);
          if (immediatePreview && !prefersReducedMotion) {
            // Khi vừa đổi chủ đề -> cho xem nhanh ảnh gốc 1.2s rồi biến hóa mượt sang Ghibli chủ đề mới!
            updateAiVisual(false);
            scheduleNextMorph(1200);
          } else {
            updateAiVisual(false);
            scheduleNextMorph(3000);
          }
        },
      };

      if ("IntersectionObserver" in window) {
        const obs = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (ent) {
              heroVisible = ent.isIntersecting;
            });
          },
          { threshold: 0.15 }
        );
        obs.observe(photoBox);
      }

      if (curGhibliSrc) {
        updateAiVisual(false);
        scheduleNextMorph(3000);
      }

      // Nhấn vào ảnh bìa -> mở Lightbox có cả 2 ảnh (Ảnh gốc & Ảnh Ghibli AI) vuốt trái/phải xem lần lượt!
      photoBox.addEventListener("click", function (event) {
        const pos = getEventCoords(event, photoBox);
        spawnSnowBurst(pos.x, pos.y, 16);
        festiveAudio.playSparkle();
        const sMeta = SEASON_META[curGhibliSeason] || SEASON_META.winter;
        const gallery = [
          {
            src: baby.coverPhoto,
            caption: (baby.coverCaption || "Gia đình bé Haha") + " · Ảnh gốc",
            speech: "“Ảnh chụp thật của bố mẹ và con nè! Vuốt sang phải để xem phiên bản hoạt hình Ghibli AI siêu lung linh nha~”",
          },
        ];
        if (curGhibliSrc) {
          gallery.push({
            src: curGhibliSrc,
            caption: "Gia đình Haha · Ghibli AI (" + (sMeta.shortName || "Lễ hội") + ")",
            speech: "“Hô biến! Cả nhà mình hóa thân vào thế giới hoạt hình Ghibli dịp " + (sMeta.shortName || "Lễ hội") + " đây ạ~ ✨”",
          });
        }
        lightbox.open(gallery, isShowingAi && gallery.length > 1 ? 1 : 0, photoBox);
      });
    } else {
      photoBox.appendChild(
        createPlaceholderCard(
          "Ảnh sắp được thêm",
          "Ảnh bìa đẹp nhất của " + baby.nickname + " sẽ xuất hiện tại đây."
        )
      );
    }

    frame.appendChild(photoBox);
    if (baby.coverCaption) {
      frame.appendChild(el("p", "hero-photo-caption", baby.coverCaption));
    }
    if (baby.coverPhoto) {
      frame.appendChild(photoReactions.buildBar(baby.coverPhoto));
    }
    inner.appendChild(frame);

    // Cụm nút trải nghiệm nổi bật ngay trên Bìa thư: Nghe tiếng cười + Xem Phim Kỷ Niệm 1 chạm
    const heroActionRow = el("div", "hero-action-row hero-fade hero-fade-delay-3");
    const laughBtn = el("button", "hero-laugh-btn");
    laughBtn.type = "button";
    const waves = el("span", "hero-laugh-waves");
    waves.setAttribute("aria-hidden", "true");
    waves.appendChild(el("i", ""));
    waves.appendChild(el("i", ""));
    waves.appendChild(el("i", ""));
    const laughLabel = el(
      "span",
      "",
      baby.laughButtonText || "Nghe tiếng Haha cười"
    );
    laughBtn.appendChild(waves);
    laughBtn.appendChild(laughLabel);

    laughBtn.addEventListener("click", function (event) {
      const pos = getEventCoords(event, laughBtn);
      hapticTap(10);
      spawnSparkleHeartBurst(pos.x, pos.y);
      hahaStickers.spawnBurst(pos.x, pos.y, 3);
      festiveAudio.playHahaLaugh(baby.laughAudio, function (isPlaying) {
        laughBtn.classList.toggle("is-playing", isPlaying);
        laughLabel.textContent = isPlaying
          ? "Đang phát tiếng Haha..."
          : baby.laughButtonText || "Nghe tiếng Haha cười";
      });
    });

    const cinemaBtn = el("button", "hero-cinema-btn", "🎬 Xem Phim Kỷ Niệm");
    cinemaBtn.type = "button";
    cinemaBtn.addEventListener("click", function () {
      hapticTap(12);
      if (typeof window.__openHahaCinema === "function") {
        window.__openHahaCinema();
      }
    });

    heroActionRow.appendChild(laughBtn);
    heroActionRow.appendChild(cinemaBtn);
    inner.appendChild(heroActionRow);

    container.appendChild(inner);
  }

  /* --------------------------------------------------------------------------
     2. Dựng Lá thư — Phong bì đóng kín, bấm "Mở lá thư" mới lật mở 3D
     -------------------------------------------------------------------------- */
  function renderLetter(letter) {
    const section = document.getElementById("letter");
    if (!section || !letter) return;

    const wrap = el("div", "container");
    const stage = el("div", "letter-stage reveal");

    // Phong bì đóng kín ban đầu (dấu hỏi chấm bí mật + nút chạm mở thư gọn tinh tế)
    const envelope = el("div", "letter-envelope");
    envelope.setAttribute("role", "button");
    envelope.setAttribute("tabindex", "0");
    envelope.setAttribute("aria-label", "Chạm để mở lá thư gửi Haha");
    envelope.appendChild(el("div", "letter-envelope-flap"));
    const sealEl = el("div", "envelope-seal");
    sealEl.setAttribute("aria-hidden", "true");
    sealEl.innerHTML =
      '<svg viewBox="0 0 110 134" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      "<defs>" +
      '<linearGradient id="jellyQMain" x1="16%" y1="6%" x2="82%" y2="94%">' +
      '<stop offset="0%" stop-color="var(--pine)" stop-opacity="0.72"/>' +
      '<stop offset="48%" stop-color="var(--berry)" stop-opacity="0.86"/>' +
      '<stop offset="100%" stop-color="var(--gold-bright)" stop-opacity="0.96"/>' +
      "</linearGradient>" +
      '<radialGradient id="jellyQInner" cx="35%" cy="28%" r="72%">' +
      '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.75"/>' +
      '<stop offset="45%" stop-color="#FFFFFF" stop-opacity="0.12"/>' +
      '<stop offset="100%" stop-color="var(--pine-deep)" stop-opacity="0.34"/>' +
      "</radialGradient>" +
      '<radialGradient id="jellyQDot" cx="35%" cy="30%" r="70%">' +
      '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.92"/>' +
      '<stop offset="38%" stop-color="var(--berry)" stop-opacity="0.88"/>' +
      '<stop offset="100%" stop-color="var(--pine)" stop-opacity="0.94"/>' +
      "</radialGradient>" +
      "</defs>" +
      /* Thân dấu ? thạch thủy tinh 3D bo tròn mềm mại giống mẫu 2 */
      '<path d="M18 44 C13 24 31 8 56 8 C84 8 100 25 97 46 C94 64 76 72 68 82 C64 87 64 93 54 94 C44 95 40 87 43 77 C48 63 68 55 71 42 C73 32 65 25 54 25 C43 25 38 33 38 42 C38 50 22 54 18 44 Z" fill="url(#jellyQMain)" stroke="rgba(255,255,255,0.68)" stroke-width="2"/>' +
      '<path d="M18 44 C13 24 31 8 56 8 C84 8 100 25 97 46 C94 64 76 72 68 82 C64 87 64 93 54 94 C44 95 40 87 43 77 C48 63 68 55 71 42 C73 32 65 25 54 25 C43 25 38 33 38 42 C38 50 22 54 18 44 Z" fill="url(#jellyQInner)"/>' +
      /* Các dải phản sáng bóng kính cong + bọt khí nhỏ trong suốt */
      '<path d="M26 32 C31 18 46 13 61 14" stroke="#FFFFFF" stroke-width="4.2" stroke-linecap="round" opacity="0.84"/>' +
      '<path d="M78 24 C86 30 89 40 85 50" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" opacity="0.62"/>' +
      '<ellipse cx="50" cy="83" rx="3.4" ry="7" transform="rotate(14 50 83)" fill="#FFFFFF" opacity="0.68"/>' +
      '<circle cx="67" cy="21" r="2.1" fill="#FFFFFF" opacity="0.72"/>' +
      '<circle cx="82" cy="44" r="1.7" fill="#FFFFFF" opacity="0.65"/>' +
      '<circle cx="56" cy="70" r="1.6" fill="#FFFFFF" opacity="0.6"/>' +
      /* Chấm tròn 3D bóng kính bên dưới */
      '<circle cx="53" cy="115" r="13.5" fill="url(#jellyQDot)" stroke="rgba(255,255,255,0.72)" stroke-width="1.8"/>' +
      '<path d="M45 110 C47 105 53 104 58 106" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.86"/>' +
      '<circle cx="58" cy="118" r="1.7" fill="#FFFFFF" opacity="0.6"/>' +
      "</svg>";
    envelope.appendChild(sealEl);
    envelope.appendChild(el("span", "envelope-cta", "✦ Chạm để mở lá thư ✦"));

    // Nội dung tờ thư (chỉ lật ra sau khi mở phong bì) + luồng ánh sáng phép thuật
    const card = el("article", "letter-card");
    card.hidden = true;
    const magicBeam = el("div", "letter-magic-beam");
    magicBeam.setAttribute("aria-hidden", "true");
    card.appendChild(magicBeam);

    const stamp = el("button", "letter-stamp");
    stamp.type = "button";
    const bellImg = document.createElement("img");
    bellImg.src = "assets/photos/letter-bell.png";
    bellImg.alt = "Chuông Giáng Sinh";
    bellImg.className = "letter-bell-img";
    bellImg.decoding = "async";
    stamp.appendChild(bellImg);
    stamp.setAttribute("aria-label", "Bấm chiếc chuông để nhận bất ngờ Giáng Sinh");
    stamp.setAttribute("title", "Bấm chiếc chuông để gọi Ông Già Noel");
    stamp.addEventListener("click", function (event) {
      const pos = getEventCoords(event, stamp);
      triggerChristmasMagic(pos.x, pos.y);
    });
    card.appendChild(stamp);

    if (letter.greeting) {
      const greetEl = el("p", "letter-greeting ink-line", letter.greeting);
      greetEl.style.setProperty("--ink-delay", "0.22s");
      card.appendChild(greetEl);
    }

    const body = el("div", "letter-body");
    let inkStep = 0;
    (letter.paragraphs || []).forEach(function (para) {
      const pEl = el("p", "");
      // Tách từng câu/vế ngắn để mực phép thuật thấm hiện dần nối tiếp nhau cực nhanh
      const chunks = String(para).match(/[^,.!?…]+[,.!?…]*\s*/g) || [para];
      chunks.forEach(function (chunk) {
        const span = el("span", "ink-line", chunk);
        const delaySec = 0.34 + inkStep * 0.14;
        span.style.setProperty("--ink-delay", delaySec.toFixed(2) + "s");
        inkStep += 1;
        pEl.appendChild(span);
      });
      body.appendChild(pEl);
    });
    card.appendChild(body);

    const sig = el("div", "letter-signature");
    const sigBaseDelay = 0.42 + inkStep * 0.14;
    if (letter.signature) {
      const sigName = el("p", "letter-signature-name ink-line", letter.signature);
      sigName.style.setProperty("--ink-delay", sigBaseDelay.toFixed(2) + "s");
      sig.appendChild(sigName);
    }
    const dynamicDateLine = getHolidayDateLine(resolveSeasonName(activeSeasonMode));
    const sigDate = el("p", "letter-signature-date ink-line", dynamicDateLine);
    sigDate.style.setProperty("--ink-delay", (sigBaseDelay + 0.14).toFixed(2) + "s");
    sig.appendChild(sigDate);
    card.appendChild(sig);

    let isOpened = false;
    function openLetter(fromHero) {
      if (isOpened) return;
      isOpened = true;
      festiveAudio.enableIfNeeded();
      festiveAudio.playMagicUnroll();
      const pos = getEventCoords(null, envelope);
      spawnSnowBurst(pos.x, pos.y, 24);

      if (prefersReducedMotion) {
        envelope.hidden = true;
        card.hidden = false;
        card.classList.add("is-unfolded");
        return;
      }

      envelope.classList.add("is-opening");
      setTimeout(function () {
        envelope.hidden = true;
        card.hidden = false;
        card.classList.add("is-unfolded");
        // Phun dải bụi sao vàng lấp lánh chạy dọc theo luồng ánh sáng cuộn mở lá thư
        [0, 260, 560, 880].forEach(function (delayMs, idx) {
          setTimeout(function () {
            const cRect = card.getBoundingClientRect();
            const px = cRect.left + cRect.width * (0.25 + (idx % 2) * 0.5);
            const py = cRect.top + cRect.height * (0.14 + idx * 0.24);
            spawnSnowBurst(px, py, 14);
          }, delayMs);
        });
      }, 380);
    }

    openLetterEnvelopeFn = openLetter;

    envelope.addEventListener("click", function () {
      openLetter(false);
    });
    envelope.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLetter(false);
      }
    });

    stage.appendChild(envelope);
    stage.appendChild(card);
    wrap.appendChild(stage);
    section.appendChild(wrap);
  }

  /* --------------------------------------------------------------------------
     3. Dựng Dòng thời gian 0–5 tháng (dữ liệu từ CONFIG.months)
     -------------------------------------------------------------------------- */
  function renderTimeline(timeline, months) {
    const section = document.getElementById("timeline");
    const rawChapterList = Array.isArray(months)
      ? months
      : timeline && Array.isArray(timeline.chapters)
      ? timeline.chapters
      : [];
    if (!section || !timeline) return;

    // Tự động điều chỉnh Coming Soon theo đúng tháng KẾ TIẾP thực tế (vd: đã qua tháng 5 -> Tháng 5 bỏ Coming Soon, tự sinh Tháng 6 Coming Soon!)
    const liveAge =
      typeof CONFIG !== "undefined" && CONFIG.baby
        ? computeLiveMilestone(CONFIG.baby.birthDate)
        : null;
    const completedMonths = liveAge ? liveAge.completedMonths : 5;
    const upcomingMonthNum = liveAge ? liveAge.nextMonths : 6;

    const regularChapters = [];
    const specialChapters = [];
    let hasUpcomingChapter = false;

    rawChapterList.forEach(function (ch) {
      const copy = Object.assign({}, ch);
      const isSpecial = Boolean(copy.isSpecial || copy.id === "month-5");
      if (isSpecial) {
        specialChapters.push(copy);
        return;
      }
      const mNum = parseInt(copy.monthNumber, 10) || 0;
      if (mNum > 0 && mNum <= completedMonths && copy.isComingSoon) {
        // Tháng đã đi qua -> bỏ Coming Soon, để trống tự nhiên để cả nhà góp thêm ảnh
        copy.isComingSoon = false;
        if (!copy.photos || !copy.photos.length) {
          copy.caption = "Những khoảnh khắc tháng thứ " + mNum + " đang chờ bố mẹ và cả nhà góp thêm ảnh kỷ niệm.";
        }
      }
      if (mNum === upcomingMonthNum) {
        hasUpcomingChapter = true;
        if (!copy.photos || !copy.photos.length) {
          copy.isComingSoon = true;
        }
      }
      regularChapters.push(copy);
    });

    if (!hasUpcomingChapter && upcomingMonthNum > 0) {
      const paletteCycle = ["peach", "sage", "sky", "butter", "lavender", "blush"];
      regularChapters.push({
        id: "month-upcoming-" + upcomingMonthNum,
        monthNumber: String(upcomingMonthNum),
        badge: "Tháng " + upcomingMonthNum,
        isComingSoon: true,
        title: "Tháng thứ " + upcomingMonthNum + " — Hành trình mới đang tới",
        caption: "Bí mật nhỏ của tháng thứ " + upcomingMonthNum + " đang được bố mẹ ấp ủ...",
        theme: paletteCycle[(upcomingMonthNum - 1) % paletteCycle.length],
        folder: "assets/photos/month-" + upcomingMonthNum + "/",
        photos: [],
      });
    }

    const chapterList = regularChapters.concat(specialChapters);

    const wrap = el("div", "container");
    const header = el("div", "section-header reveal");
    header.appendChild(createSectionOrnament());
    const heading = el("h2", "section-title", timeline.title);
    heading.id = "timeline-heading";
    header.appendChild(heading);
    if (timeline.subtitle) {
      header.appendChild(el("p", "section-subtitle", timeline.subtitle));
    }
    wrap.appendChild(header);

    // Thanh chọn nhanh từng tháng (gom gọn dòng thời gian chỉ hiện 1 tháng + Hộp quà để trang không bao giờ bị quá dài!)
    const navShell = el("div", "timeline-nav-shell reveal");
    const tabsRow = el("div", "timeline-tabs");
    tabsRow.setAttribute("role", "tablist");
    tabsRow.setAttribute("aria-label", "Chọn tháng kỷ niệm của Haha");

    const navFoot = el("div", "timeline-nav-foot");
    const pager = el("div", "timeline-pager");
    const prevMonthBtn = el("button", "timeline-step-btn", "‹ Tháng trước");
    prevMonthBtn.type = "button";
    const nextMonthBtn = el("button", "timeline-step-btn", "Tháng sau ›");
    nextMonthBtn.type = "button";
    pager.appendChild(prevMonthBtn);
    pager.appendChild(nextMonthBtn);

    const expandAllBtn = el("button", "timeline-expand-btn", "Xem tất cả các tháng");
    expandAllBtn.type = "button";

    navFoot.appendChild(pager);
    navFoot.appendChild(expandAllBtn);
    navShell.appendChild(tabsRow);
    navShell.appendChild(navFoot);
    wrap.appendChild(navShell);

    const list = el("div", "timeline-list");
    const emptyText = timeline.emptyPhotoText || "Chưa có ảnh tháng này";
    const emptyHint = "Bấm “+ Góp ảnh” bên dưới để bổ sung khoảnh khắc đáng yêu của Haha nhé!";
    const regularArticles = [];
    const regularTabBtns = [];
    const regularArrowUpdaters = [];
    let activeRegularIdx = 0;
    let isExpandedAll = false;

    chapterList.forEach(function (chapter, chapterIndex) {
      const isSpecial = Boolean(chapter.isSpecial || chapter.id === "month-5");
      const article = el(
        "article",
        "chapter reveal" + (isSpecial ? " chapter-special" : "")
      );
      article.dataset.theme = chapter.theme || "peach";
      article.id = chapter.id || "";

      const dotLabel =
        chapter.monthNumber !== undefined && chapter.monthNumber !== null
          ? String(chapter.monthNumber)
          : String(chapterIndex + 1);
      article.appendChild(el("span", "chapter-dot", dotLabel));
      // Chỉ giữ nhãn đặc biệt cho chương Ngày tròn 5 tháng; bỏ ô "Tháng 1..5" vì tiêu đề đã ghi tháng
      if (isSpecial && chapter.badge) {
        article.appendChild(el("span", "chapter-badge", chapter.badge));
      }
      const titleEl = el("h3", "chapter-title");
      const rawTitle = String(chapter.title || "");
      const titleParts = rawTitle.split(/\s*[—–-]\s*/);
      if (titleParts.length >= 2) {
        titleEl.appendChild(el("span", "chapter-title-month", titleParts[0].trim()));
        titleEl.appendChild(
          el("span", "chapter-title-main", titleParts.slice(1).join(" · ").trim())
        );
      } else {
        titleEl.appendChild(el("span", "chapter-title-main", rawTitle));
      }
      article.appendChild(titleEl);
      if (chapter.caption) {
        article.appendChild(el("p", "chapter-caption", chapter.caption));
      }

      let specialPhotosContainer = null;
      let onSpecialPhotosShown = null;

      if (isSpecial) {
        const giftWrap = el("div", "gift-box-wrap");
        const giftBtn = el("button", "gift-box-btn");
        giftBtn.type = "button";
        giftBtn.setAttribute("aria-expanded", "false");

        // Nút hộp quà 3D cắt trực tiếp từ video mở quà (đồng bộ 100% & tự đổi tông màu theo chủ đề!)
        const giftVisual = el("div", "gift-visual-3d");
        giftVisual.setAttribute("aria-hidden", "true");
        const giftThumb = document.createElement("img");
        giftThumb.src = "assets/photos/gift-box-idle.jpg";
        giftThumb.alt = "";
        giftThumb.decoding = "async";
        giftVisual.appendChild(giftThumb);
        giftBtn.appendChild(giftVisual);

        const giftLabel = el(
          "span",
          "gift-label",
          "Chạm để mở hộp quà bí mật ngày 11.12 ✦"
        );
        giftBtn.appendChild(giftLabel);

        const secretNote = el("div", "gift-secret-note");
        secretNote.hidden = true;
        secretNote.innerHTML =
          "<strong>Món quà đặc biệt ngày 11.12.2026:</strong> Chúc Haha của cả nhà tròn 5 tháng thật ngoan, hay cười, hay ăn chóng lớn và tận hưởng mùa Giáng Sinh đầu tiên thật ấm áp trong vòng tay ông bà, bố mẹ nhé! ♥";

        specialPhotosContainer = el("div", "special-photos-reveal");
        specialPhotosContainer.hidden = true;

        giftBtn.addEventListener("click", function (event) {
          const pos = getEventCoords(event, giftBtn);
          const alreadyOpened = giftWrap.classList.contains("is-opened");
          if (!alreadyOpened) {
            playGiftCinemaReveal(function () {
              giftWrap.classList.add("is-opened");
              giftBtn.setAttribute("aria-expanded", "true");
              secretNote.hidden = false;
              if (specialPhotosContainer) {
                specialPhotosContainer.hidden = false;
                specialPhotosContainer.classList.add("is-unlocked");
                if (typeof onSpecialPhotosShown === "function") {
                  requestAnimationFrame(function () {
                    onSpecialPhotosShown();
                  });
                }
              }
              giftLabel.textContent = "✦ Hộp quà đã mở — chạm lại để tung pháo giấy ✦";
              const curS = resolveSeasonName(activeSeasonMode);
              const curStory = SEASON_STORY[curS] || SEASON_STORY.winter;
              magicToast.show(
                curStory.giftToast || "✦ Chúc mừng Haha lớn khôn thật khỏe mạnh & hay cười! ♥",
                3600
              );
            });
          } else {
            spawnSnowBurst(pos.x, pos.y, 24);
            hahaStickers.spawnBurst(pos.x, pos.y, 4);
            triggerFiveMonthsCelebration(false);
            festiveAudio.playSeasonalMagic(resolveSeasonName(activeSeasonMode));
          }
        });

        giftWrap.appendChild(giftBtn);
        giftWrap.appendChild(secretNote);
        article.appendChild(giftWrap);
      }

      const rawPhotos = Array.isArray(chapter.photos) ? chapter.photos : [];
      const basePhotos = rawPhotos
        .map(function (item) {
          if (typeof item === "string" && item.trim()) {
            return {
              src: (chapter.folder || "") + item.trim(),
              caption: "",
              speech: "",
            };
          }
          if (item && typeof item === "object" && item.file) {
            return {
              src: (chapter.folder || "") + String(item.file).trim(),
              caption: item.caption ? String(item.caption).trim() : "",
              speech: item.speech ? String(item.speech).trim() : "",
              thumbZoom: typeof item.thumbZoom === "number" ? item.thumbZoom : 1,
              thumbPos: item.thumbPos ? String(item.thumbPos).trim() : "",
            };
          }
          return null;
        })
        .filter(Boolean);

      // Đọc thêm ảnh gia đình đã góp cho chương này (đổi key v2 để dọn sạch ảnh test cũ)
      const chapterStorageKey = "haha_5m_photos_v2_" + (chapter.id || chapterIndex);
      let contributedPhotos = [];
      try {
        localStorage.removeItem("haha_5m_photos_" + (chapter.id || chapterIndex));
        const saved = localStorage.getItem(chapterStorageKey);
        if (saved) contributedPhotos = JSON.parse(saved) || [];
      } catch (e) {}

      let allPhotos = basePhotos.concat(contributedPhotos);
      if (allPhotos.length > 0 && allPhotos[0].src) {
        attachBabyBlurBackdrop(article, allPhotos[0].src);
      }
      const photoTarget = specialPhotosContainer || article;

      const carouselWrap = el("div", "chapter-carousel");
      const track = el("div", "polaroid-track");
      const prevBtn = el("button", "carousel-arrow carousel-arrow-prev", "‹");
      prevBtn.type = "button";
      prevBtn.setAttribute("aria-label", "Xem ảnh trước");
      const nextBtn = el("button", "carousel-arrow carousel-arrow-next", "›");
      nextBtn.type = "button";
      nextBtn.setAttribute("aria-label", "Xem ảnh kế tiếp");

      carouselWrap.appendChild(prevBtn);
      carouselWrap.appendChild(track);
      carouselWrap.appendChild(nextBtn);
      photoTarget.appendChild(carouselWrap);

      function updateCarouselArrows() {
        const total = allPhotos.length;
        const isSingle = total <= 1;
        track.classList.toggle("is-single", isSingle);
        if (isSingle) {
          prevBtn.hidden = true;
          nextBtn.hidden = true;
          return;
        }
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        prevBtn.hidden = track.scrollLeft <= 6;
        nextBtn.hidden = maxScroll <= 6 || track.scrollLeft >= maxScroll - 6;
      }

      function renderChapterPhotos(scrollToEnd) {
        track.innerHTML = "";
        if (allPhotos.length === 0) {
          if (chapter.isComingSoon) {
            const cs = el("div", "coming-soon-card");
            cs.appendChild(el("div", "coming-soon-icon", "✦"));
            cs.appendChild(el("span", "coming-soon-badge", "Coming Soon"));
            cs.appendChild(
              el("h4", "coming-soon-title", "Bí mật nhỏ sắp được hé lộ")
            );
            cs.appendChild(
              el(
                "p",
                "coming-soon-desc",
                "Những khoảnh khắc tháng thứ " + (chapter.monthNumber || upcomingMonthNum) + " của Haha đang được bố mẹ ấp ủ — cả nhà cũng có thể góp thêm ảnh bên dưới nhé!"
              )
            );
            track.classList.add("is-single");
            track.appendChild(cs);
          } else {
            track.appendChild(createPlaceholderCard(emptyText, emptyHint, "photo"));
          }
          prevBtn.hidden = true;
          nextBtn.hidden = true;
          return;
        }

        allPhotos.forEach(function (photo, index) {
          const btn = el("div", "polaroid-card");
          btn.setAttribute("role", "button");
          btn.setAttribute("tabindex", "0");
          btn.setAttribute(
            "aria-label",
            "Xem lớn: " + (photo.caption || chapter.title)
          );

          const imgWrap = el("div", "polaroid-img-wrap");
          const img = document.createElement("img");
          img.src = photo.src;
          img.alt = photo.caption || chapter.title;
          img.loading = "lazy";
          img.decoding = "async";
          img.width = 800;
          img.height = 600;
          if (photo.thumbPos) {
            img.style.objectPosition = photo.thumbPos;
          }
          if (photo.thumbZoom && photo.thumbZoom !== 1) {
            img.style.setProperty("--thumb-zoom", String(photo.thumbZoom));
            img.style.transformOrigin = photo.thumbPos || "center center";
          }

          let hasImgError = false;
          img.addEventListener("error", function () {
            hasImgError = true;
            imgWrap.innerHTML = "";
            imgWrap.appendChild(createPlaceholderCard(emptyText, "", "photo"));
            btn.style.cursor = "default";
          });

          imgWrap.appendChild(img);
          btn.appendChild(imgWrap);
          if (photo.caption) {
            btn.appendChild(el("span", "polaroid-caption", photo.caption));
          }
          if (photo.src) {
            btn.appendChild(photoReactions.buildBar(photo.src));
          }

          if (photo.isUserContributed) {
            const delBtn = el("span", "polaroid-remove-btn", "×");
            delBtn.setAttribute("role", "button");
            delBtn.setAttribute("aria-label", "Xóa ảnh vừa góp");
            delBtn.setAttribute("title", "Xóa ảnh này");
            delBtn.addEventListener("click", function (ev) {
              ev.stopPropagation();
              const userIdx = contributedPhotos.indexOf(photo);
              if (userIdx !== -1) {
                contributedPhotos.splice(userIdx, 1);
                allPhotos = basePhotos.concat(contributedPhotos);
                try {
                  localStorage.setItem(
                    chapterStorageKey,
                    JSON.stringify(contributedPhotos)
                  );
                } catch (e) {}
                renderChapterPhotos(false);
              }
            });
            btn.appendChild(delBtn);
          }

          function openCardLightbox(event) {
            if (hasImgError) return;
            const pos = getEventCoords(event, btn);
            spawnSnowBurst(pos.x, pos.y, 16);
            festiveAudio.playSparkle();
            lightbox.open(allPhotos, index, btn);
          }

          btn.addEventListener("click", function (event) {
            if (
              event.target &&
              typeof event.target.closest === "function" &&
              event.target.closest(".photo-react-bar, .polaroid-remove-btn")
            ) {
              return;
            }
            openCardLightbox(event);
          });
          btn.addEventListener("keydown", function (event) {
            if (
              (event.key === "Enter" || event.key === " ") &&
              (!event.target || !event.target.closest(".photo-react-bar, .polaroid-remove-btn"))
            ) {
              event.preventDefault();
              openCardLightbox(event);
            }
          });

          track.appendChild(btn);
        });

        updateCarouselArrows();
        if (scrollToEnd) {
          requestAnimationFrame(function () {
            track.scrollTo({ left: track.scrollWidth, behavior: "smooth" });
          });
        }
      }

      function scrollCarousel(dir) {
        const firstCard = track.querySelector(".polaroid-card");
        const stepWidth = firstCard ? firstCard.offsetWidth + 18 : 280;
        track.scrollBy({
          left: dir * stepWidth,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      }

      prevBtn.addEventListener("click", function () {
        scrollCarousel(-1);
      });
      nextBtn.addEventListener("click", function () {
        scrollCarousel(1);
      });
      track.addEventListener("scroll", updateCarouselArrows, { passive: true });
      window.addEventListener("resize", updateCarouselArrows, { passive: true });

      if (isSpecial) {
        onSpecialPhotosShown = updateCarouselArrows;
      }

      renderChapterPhotos(false);
      requestAnimationFrame(updateCarouselArrows);

      // Nút "+ Góp thêm ảnh kỷ niệm" ở cuối mỗi chương tháng
      const contributeWrap = el("div", "chapter-contribute");
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/*";
      fileInput.multiple = true;
      fileInput.hidden = true;

      const contributeBtn = el("button", "contribute-btn", "+ Góp ảnh");
      contributeBtn.type = "button";
      contributeBtn.setAttribute("aria-label", "Góp thêm ảnh vào mục này");
      contributeBtn.addEventListener("click", function () {
        fileInput.click();
      });

      function compressUploadedImage(file, done) {
        const reader = new FileReader();
        reader.onload = function (ev) {
          const tempImg = new Image();
          tempImg.onload = function () {
            try {
              const maxSide = 840;
              let w = tempImg.naturalWidth || tempImg.width;
              let h = tempImg.naturalHeight || tempImg.height;
              if (w > maxSide || h > maxSide) {
                if (w >= h) {
                  h = Math.round((h * maxSide) / w);
                  w = maxSide;
                } else {
                  w = Math.round((w * maxSide) / h);
                  h = maxSide;
                }
              }
              const canvas = document.createElement("canvas");
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext("2d");
              ctx.drawImage(tempImg, 0, 0, w, h);
              done(canvas.toDataURL("image/jpeg", 0.78));
            } catch (err) {
              done(ev.target.result);
            }
          };
          tempImg.onerror = function () {
            done(null);
          };
          tempImg.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      }

      fileInput.addEventListener("change", function () {
        const files = Array.prototype.slice.call(fileInput.files || []).slice(0, 6);
        if (!files.length) return;
        let processed = 0;
        let added = 0;

        files.forEach(function (file) {
          compressUploadedImage(file, function (dataUrl) {
            processed += 1;
            if (dataUrl) {
              const newItem = {
                src: dataUrl,
                caption: "Ảnh gia đình vừa góp ♥",
                speech: "“Cảm ơn cả nhà đã góp thêm ảnh đẹp cho Haha nha!” ♥",
                isUserContributed: true,
              };
              contributedPhotos.push(newItem);
              allPhotos = basePhotos.concat(contributedPhotos);
              added += 1;
            }
            if (processed === files.length && added > 0) {
              try {
                localStorage.setItem(
                  chapterStorageKey,
                  JSON.stringify(contributedPhotos)
                );
              } catch (e) {
                magicToast.show("Đã thêm ảnh (bộ nhớ trình duyệt gần đầy).", 3000);
              }
              renderChapterPhotos(true);
              const pos = getEventCoords(null, contributeBtn);
              spawnSnowBurst(pos.x, pos.y, 18);
              confettiField.launchAt(pos.x, pos.y, 20);
              festiveAudio.playSparkle();
              magicToast.show(
                "Đã góp thêm " + added + " ảnh vào " + (chapter.badge || "chương này") + "! ♥",
                3000
              );
            }
          });
        });
        fileInput.value = "";
      });

      contributeWrap.appendChild(fileInput);
      contributeWrap.appendChild(contributeBtn);
      photoTarget.appendChild(contributeWrap);

      if (specialPhotosContainer) {
        article.appendChild(specialPhotosContainer);
      }

      if (!isSpecial) {
        const regIdx = regularArticles.length;
        regularArticles.push(article);
        regularArrowUpdaters.push(updateCarouselArrows);

        const tabBtn = el(
          "button",
          "timeline-tab-btn" + (chapter.isComingSoon ? " is-coming-tab" : "")
        );
        tabBtn.type = "button";
        tabBtn.setAttribute("role", "tab");
        const mLabel = chapter.badge || "Tháng " + (chapter.monthNumber || regIdx + 1);
        tabBtn.appendChild(el("span", "", mLabel));
        if (chapter.isComingSoon) {
          tabBtn.appendChild(el("span", "timeline-tab-count", "✨"));
        } else if (allPhotos.length > 0) {
          tabBtn.appendChild(el("span", "timeline-tab-count", String(allPhotos.length)));
        }
        tabBtn.addEventListener("click", function () {
          hapticTap(8);
          selectRegularMonth(regIdx, false);
        });
        regularTabBtns.push(tabBtn);
        tabsRow.appendChild(tabBtn);
      }

      list.appendChild(article);
    });

    function selectRegularMonth(idx, keepExpanded) {
      if (!regularArticles.length) return;
      activeRegularIdx = Math.max(0, Math.min(idx, regularArticles.length - 1));
      if (!keepExpanded) isExpandedAll = false;

      regularArticles.forEach(function (art, i) {
        const show = isExpandedAll || i === activeRegularIdx;
        art.classList.toggle("is-tab-hidden", !show);
        if (show) {
          art.classList.add("is-visible");
          requestAnimationFrame(function () {
            if (typeof regularArrowUpdaters[i] === "function") {
              regularArrowUpdaters[i]();
            }
          });
        }
      });

      regularTabBtns.forEach(function (btn, i) {
        const isAct = !isExpandedAll && i === activeRegularIdx;
        btn.classList.toggle("is-active", isAct);
        btn.setAttribute("aria-selected", isAct ? "true" : "false");
        if (isAct && typeof btn.scrollIntoView === "function") {
          try {
            btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          } catch (e) {}
        }
      });

      prevMonthBtn.disabled = isExpandedAll || activeRegularIdx <= 0;
      nextMonthBtn.disabled = isExpandedAll || activeRegularIdx >= regularArticles.length - 1;
      expandAllBtn.classList.toggle("is-expanded", isExpandedAll);
      expandAllBtn.textContent = isExpandedAll ? "Thu gọn xem 1 tháng" : "Xem tất cả (" + regularArticles.length + " tháng)";
    }

    prevMonthBtn.addEventListener("click", function () {
      hapticTap(8);
      selectRegularMonth(activeRegularIdx - 1, false);
    });
    nextMonthBtn.addEventListener("click", function () {
      hapticTap(8);
      selectRegularMonth(activeRegularIdx + 1, false);
    });
    expandAllBtn.addEventListener("click", function () {
      hapticTap(8);
      isExpandedAll = !isExpandedAll;
      selectRegularMonth(activeRegularIdx, true);
    });

    // Mặc định hiển thị gọn Tháng 1 (cùng thanh chọn tất cả các tháng & Hộp quà đặc biệt ngay dưới)
    selectRegularMonth(0, false);

    wrap.appendChild(list);
    section.appendChild(wrap);
  }

  /* --------------------------------------------------------------------------
     4. Dựng Khoảnh khắc chuyển động (Video)
     -------------------------------------------------------------------------- */
  function renderVideos(videosConfig) {
    const section = document.getElementById("videos");
    if (!section || !videosConfig) return;

    const wrap = el("div", "container");
    const header = el("div", "section-header reveal");
    header.appendChild(createSectionOrnament());
    const heading = el("h2", "section-title", videosConfig.title);
    heading.id = "videos-heading";
    header.appendChild(heading);
    if (videosConfig.subtitle) {
      header.appendChild(el("p", "section-subtitle", videosConfig.subtitle));
    }
    wrap.appendChild(header);

    const items = Array.isArray(videosConfig.items) ? videosConfig.items : [];

    if (items.length === 0) {
      const box = el("div", "reveal");
      box.appendChild(
        createPlaceholderCard(
          videosConfig.emptyText || "Video sắp được thêm",
          videosConfig.emptyHint || "",
          "video"
        )
      );
      wrap.appendChild(box);
    } else {
      const carousel = el("div", "video-carousel reveal");
      const track = el("div", "video-track");
      const prevBtn = el("button", "carousel-arrow carousel-arrow-prev", "‹");
      prevBtn.type = "button";
      prevBtn.setAttribute("aria-label", "Video trước");
      const nextBtn = el("button", "carousel-arrow carousel-arrow-next", "›");
      nextBtn.type = "button";
      nextBtn.setAttribute("aria-label", "Video kế tiếp");

      items.forEach(function (item) {
        if (!item || !item.file) return;
        const card = el("article", "video-card");
        if (item.poster) {
          attachBabyBlurBackdrop(card, item.poster, "center center");
        }
        const stage = el("div", "video-stage");

        const videoSrc = (videosConfig.folder || "") + item.file;
        const video = document.createElement("video");
        video.src = videoSrc;
        video.preload = "none";
        video.controls = true;
        video.playsInline = true;
        if (item.poster) video.poster = item.poster;

        // Nút tải xuống video tinh tế ở góc trên phải khi bấm xem video
        const dlLink = el("a", "video-download-btn");
        dlLink.href = videoSrc;
        dlLink.setAttribute("download", item.file || "haha-video.mp4");
        dlLink.setAttribute("aria-label", "Tải video này về máy");
        dlLink.setAttribute("title", "Tải video về máy");
        dlLink.innerHTML =
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';
        dlLink.addEventListener("click", function (ev) {
          ev.stopPropagation();
          festiveAudio.playSparkle();
          magicToast.show("Đang tải video của Haha về máy... ✦", 2400);
        });

        const playBtn = el("button", "video-play-btn");
        playBtn.type = "button";
        playBtn.setAttribute(
          "aria-label",
          "Phát video: " + (item.caption || "Khoảnh khắc của Haha")
        );
        const playCircle = el("span", "video-play-circle");
        playCircle.innerHTML =
          '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M7.5 4.8v14.4l12-7.2-12-7.2z"/></svg>';
        playBtn.appendChild(playCircle);

        function pauseOtherVideos() {
          const allVideos = track.querySelectorAll("video");
          allVideos.forEach(function (other) {
            if (other !== video && !other.paused) {
              other.pause();
            }
          });
        }

        function checkResumeMusic() {
          const allVideos = track.querySelectorAll("video");
          let anyPlaying = false;
          allVideos.forEach(function (v) {
            if (!v.paused && !v.ended) anyPlaying = true;
          });
          if (!anyPlaying) festiveAudio.resumeAfterVideo();
        }

        playBtn.addEventListener("click", function (event) {
          const pos = getEventCoords(event, playBtn);
          spawnSnowBurst(pos.x, pos.y, 12);
          pauseOtherVideos();
          festiveAudio.pauseForVideo();
          stage.classList.add("is-playing-mode");
          playBtn.hidden = true;
          video.muted = false;
          const playPromise = video.play();
          if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(function () {
              playBtn.hidden = false;
              stage.classList.remove("is-playing-mode");
              checkResumeMusic();
            });
          }
        });

        video.addEventListener("play", function () {
          pauseOtherVideos();
          festiveAudio.pauseForVideo();
          stage.classList.add("is-playing-mode");
          playBtn.hidden = true;
          video.muted = false;
        });

        video.addEventListener("pause", checkResumeMusic);

        video.addEventListener("ended", function () {
          playBtn.hidden = false;
          stage.classList.remove("is-playing-mode");
          checkResumeMusic();
        });

        video.addEventListener("error", function () {
          stage.innerHTML = "";
          stage.appendChild(
            createPlaceholderCard(
              videosConfig.emptyText || "Video sắp được thêm",
              "",
              "video"
            )
          );
        });

        stage.appendChild(video);
        stage.appendChild(playBtn);
        stage.appendChild(dlLink);
        card.appendChild(stage);

        if (item.caption) {
          card.appendChild(el("p", "video-caption", item.caption));
        }
        track.appendChild(card);
      });

      function updateVideoArrows() {
        const isSingle = items.length <= 1;
        if (isSingle) {
          prevBtn.hidden = true;
          nextBtn.hidden = true;
          return;
        }
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        prevBtn.hidden = track.scrollLeft <= 6;
        nextBtn.hidden = maxScroll <= 6 || track.scrollLeft >= maxScroll - 6;
      }

      function scrollVideoCarousel(dir) {
        const firstCard = track.querySelector(".video-card");
        const stepWidth = firstCard ? firstCard.offsetWidth + 18 : 300;
        track.scrollBy({
          left: dir * stepWidth,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      }

      prevBtn.addEventListener("click", function () {
        scrollVideoCarousel(-1);
      });
      nextBtn.addEventListener("click", function () {
        scrollVideoCarousel(1);
      });
      track.addEventListener("scroll", updateVideoArrows, { passive: true });
      window.addEventListener("resize", updateVideoArrows, { passive: true });

      carousel.appendChild(prevBtn);
      carousel.appendChild(track);
      carousel.appendChild(nextBtn);
      wrap.appendChild(carousel);
      requestAnimationFrame(updateVideoArrows);
    }

    // Băng Cassette "Giọng Nói Kỷ Niệm" đặt gọn ngay dưới phần thước phim
    if (typeof CONFIG !== "undefined" && CONFIG.voiceCassette) {
      wrap.appendChild(buildVoiceCassetteDeck(CONFIG.voiceCassette));
    }

    section.appendChild(wrap);
  }

  function buildVoiceCassetteDeck(vcCfg) {
    const deck = el("div", "cassette-deck reveal");
    const top = el("div", "cassette-top");
    top.appendChild(el("h3", "cassette-title", "🎙️ " + (vcCfg.title || "Băng Cassette Giọng Nói Kỷ Niệm")));
    const reels = el("div", "cassette-reels");
    reels.setAttribute("aria-hidden", "true");
    reels.appendChild(el("span", "cassette-reel"));
    reels.appendChild(el("span", "cassette-reel"));
    top.appendChild(reels);
    deck.appendChild(top);

    const list = el("div", "cassette-list");
    deck.appendChild(list);

    const clips = (vcCfg.clips || []).map(function (c) { return Object.assign({}, c); });
    let activeAudio = null;
    let activeId = null;

    function stopClip() {
      if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio = null;
      }
      activeId = null;
      deck.classList.remove("is-playing");
      festiveAudio.resumeAfterVideo();
      renderClips();
    }

    function playClip(clip) {
      if (activeId === clip.id) {
        stopClip();
        return;
      }
      if (activeAudio) {
        activeAudio.pause();
        activeAudio = null;
      }
      festiveAudio.pauseForVideo();
      const audio = new Audio(clip.src);
      audio.volume = 0.92;
      activeAudio = audio;
      activeId = clip.id;
      deck.classList.add("is-playing");
      renderClips();
      audio.addEventListener("ended", stopClip, { once: true });
      audio.addEventListener("error", stopClip, { once: true });
      audio.play().catch(stopClip);
    }

    function renderClips() {
      list.innerHTML = "";
      clips.forEach(function (clip) {
        const playing = activeId === clip.id;
        const btn = el("button", "cassette-item" + (playing ? " is-playing" : ""));
        btn.type = "button";
        btn.appendChild(el("span", "cassette-play-dot", playing ? "❚❚" : "▶"));
        const info = el("div", "cassette-info");
        info.appendChild(el("span", "cassette-clip-title", clip.title));
        info.appendChild(el("span", "cassette-clip-speaker", clip.speaker || "Kỷ niệm gia đình"));
        btn.appendChild(info);
        btn.addEventListener("click", function () { playClip(clip); });
        list.appendChild(btn);
      });
    }
    renderClips();

    // Ghi âm nhanh lời chúc 15 giây bằng giọng thật (nếu trình duyệt hỗ trợ MediaRecorder)
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== "undefined") {
      const recRow = el("div", "cassette-rec-row");
      const recBtn = el("button", "cassette-rec-btn", "● Ghi âm 15s lời chúc gửi Haha");
      recBtn.type = "button";
      const recHint = el("span", "cassette-rec-hint", "Lưu ngay vào băng nghe lại trên máy");
      recRow.appendChild(recBtn);
      recRow.appendChild(recHint);
      deck.appendChild(recRow);

      let recorder = null;
      let recStream = null;
      let recChunks = [];
      let recStopTimer = null;

      function finishRecording() {
        clearTimeout(recStopTimer);
        if (recorder && recorder.state === "recording") {
          recorder.stop();
        }
        if (recStream) {
          recStream.getTracks().forEach(function (t) { t.stop(); });
          recStream = null;
        }
        recBtn.classList.remove("is-recording");
        recBtn.textContent = "● Ghi âm 15s lời chúc gửi Haha";
      }

      recBtn.addEventListener("click", function () {
        if (recorder && recorder.state === "recording") {
          finishRecording();
          return;
        }
        navigator.mediaDevices
          .getUserMedia({ audio: true })
          .then(function (stream) {
            recStream = stream;
            recChunks = [];
            recorder = new MediaRecorder(stream);
            recorder.ondataavailable = function (e) {
              if (e.data && e.data.size > 0) recChunks.push(e.data);
            };
            recorder.onstop = function () {
              if (!recChunks.length) return;
              const blob = new Blob(recChunks, { type: recorder.mimeType || "audio/webm" });
              const url = URL.createObjectURL(blob);
              const now = new Date();
              const label =
                "Lời chúc giọng nói (" +
                String(now.getHours()).padStart(2, "0") +
                ":" +
                String(now.getMinutes()).padStart(2, "0") +
                ")";
              clips.push({
                id: "rec-" + Date.now(),
                title: label,
                speaker: "♥ Vừa ghi âm gửi tặng bé Haha",
                src: url,
              });
              renderClips();
              recHint.textContent = "Đã lưu vào băng! Bấm ▶ phía trên để nghe lại ✦";
              festiveAudio.playSparkle();
            };
            recorder.start();
            recBtn.classList.add("is-recording");
            recBtn.textContent = "■ Đang ghi âm... (Bấm để dừng)";
            recHint.textContent = "Hãy nói lời yêu thương gửi Haha nhé (tối đa 15s)...";
            recStopTimer = setTimeout(finishRecording, 15000);
          })
          .catch(function () {
            recHint.textContent = "Trình duyệt chưa cấp quyền micro — bạn vẫn nghe các băng có sẵn nhé!";
          });
      });
    }

    return deck;
  }

  /* --------------------------------------------------------------------------
     5. Dựng Năm điều bố mẹ yêu ở con
     -------------------------------------------------------------------------- */
  function createLoveSvg(iconName) {
    const icons = {
      smile:
        '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4 4 0 0 0 7 0"/><circle cx="9.5" cy="10" r="0.8" fill="currentColor"/><circle cx="14.5" cy="10" r="0.8" fill="currentColor"/></svg>',
      eye:
        '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.8"/></svg>',
      chat:
        '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-11.2 6.5L4 19l1.2-4.2A7.5 7.5 0 1 1 20 11.5Z"/><path d="M9 11.5h.01M12 11.5h.01M15 11.5h.01"/></svg>',
      moon:
        '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z"/></svg>',
      heart:
        '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7.5-4.6-9-9.2C2 7.6 4.4 5 7.4 5c1.8 0 3.4 1 4.6 2.5C13.2 6 14.8 5 16.6 5 19.6 5 22 7.6 21 10.8 19.5 15.4 12 20 12 20Z"/></svg>',
    };
    const fallbackOrder = ["smile", "eye", "chat", "moon", "heart"];
    const markup = icons[iconName] || icons[fallbackOrder[0]];
    const wrap = el("div", "love-icon");
    wrap.innerHTML = markup;
    return wrap;
  }

  function renderFiveLoves(loves) {
    const section = document.getElementById("five-loves");
    if (!section || !loves) return;

    const wrap = el("div", "container");
    const header = el("div", "section-header reveal");
    header.appendChild(createSectionOrnament());
    const heading = el("h2", "section-title", loves.title);
    heading.id = "loves-heading";
    header.appendChild(heading);
    wrap.appendChild(header);

    const fallbackIcons = ["smile", "eye", "chat", "moon", "heart"];
    const babyPhotoPool = shuffleArray(collectPuzzleImages(CONFIG.puzzle));
    const grid = el("div", "loves-grid");
    (loves.items || []).slice(0, 5).forEach(function (item, index) {
      const card = el("article", "love-card reveal");
      if (babyPhotoPool.length) {
        attachBabyBlurBackdrop(card, babyPhotoPool[index % babyPhotoPool.length]);
      }
      card.appendChild(
        el("span", "love-step-num", "✦ 0" + (index + 1))
      );
      card.appendChild(createLoveSvg(item.icon || fallbackIcons[index]));

      const textWrap = el("div", "love-text");
      textWrap.appendChild(el("h3", "love-title", item.title));
      if (item.description) {
        textWrap.appendChild(el("p", "love-desc", item.description));
      }
      card.appendChild(textWrap);
      grid.appendChild(card);
    });

    wrap.appendChild(grid);
    section.appendChild(wrap);
  }

  /* --------------------------------------------------------------------------
     6. Dựng Lời chúc của gia đình & nút mở Zalo
     -------------------------------------------------------------------------- */
  function renderWishes(wishes) {
    const section = document.getElementById("wishes");
    if (!section || !wishes) return;

    const wrap = el("div", "container");

    // 1. Mục Gửi nụ hôn cho Haha (dùng trực tiếp ảnh khung Giáng Sinh kiss-frame.jpg)
    const cta = el("div", "wishes-cta reveal");
    cta.appendChild(
      el(
        "p",
        "wishes-cta-text",
        "Ông bà và cả nhà gửi tặng Haha một cái thơm thật kêu nhé!"
      )
    );

    const kissBtn = el("button", "btn btn-kiss", "♥ Thơm má Haha một cái");
    kissBtn.type = "button";
    const kissReply = el("p", "kiss-reply", "");
    const kissCounter = el("p", "kiss-counter", "");

    const replies = [
      "“Haha cảm ơn ông bà nhiều lắm ạ!” ♥",
      "“Con cười tít mắt rồi này, thơm thêm cái nữa đi ạ!” ✦",
      "“Chụt chụt! Haha yêu cả nhà mình nhất trên đời!” ♥",
      "“Má con tròn tròn, ông bà thơm êm quá đi ạ!” ✦",
      "“Haha chúc ông bà và cả nhà mùa Giáng Sinh thật ấm áp!” ♥",
    ];
    const kissTiers = [
      "ngọt ngào",
      "siêu ngọt ngào",
      "siuuuu ngọt ngào",
      "cưng xỉu up xỉu down",
      "chấn động độ dễ thương",
      "mãi keo mãi mận",
      "đỉnh nóc kịch trần",
      "ngọt hơn trà sữa full topping",
      "vượt mức pickleball đáng yêu",
      "tan chảy cả mùa đông",
      "huyền thoại trăm nụ hôn",
    ];
    const shuffledBeyondMax = {};

    function getKissTierPhrase(count) {
      const tier = Math.floor(Math.max(0, count - 1) / 3);
      if (tier < kissTiers.length) {
        return kissTiers[tier];
      }
      if (!shuffledBeyondMax[tier]) {
        const prev = shuffledBeyondMax[tier - 1] || kissTiers[kissTiers.length - 1];
        const pool = kissTiers.filter(function (item) {
          return item !== prev;
        });
        shuffledBeyondMax[tier] =
          pool[Math.floor(Math.random() * pool.length)];
      }
      return shuffledBeyondMax[tier];
    }

    function renderKissCounter(count, flash) {
      const phrase = getKissTierPhrase(count);
      const cls = flash ? "kiss-count-badge is-flashing" : "kiss-count-badge";
      kissCounter.innerHTML =
        "<span>Cả nhà vừa gửi</span>" +
        '<span class="' + cls + '">' + count + " cái thơm</span>" +
        '<span class="kiss-tier-text">' + phrase + " tới Haha</span>";
    }

    let kissCount = 0;
    try {
      kissCount = parseInt(localStorage.getItem("haha_5m_kisses") || "0", 10) || 0;
    } catch (e) {}

    if (kissCount > 0) {
      renderKissCounter(kissCount, false);
    }

    kissBtn.addEventListener("click", function (event) {
      kissCount += 1;
      try {
        localStorage.setItem("haha_5m_kisses", String(kissCount));
      } catch (e) {}
      hapticTap(10);
      try {
        window.dispatchEvent(new CustomEvent("haha:love-updated"));
      } catch (e) {}
      const pos = getEventCoords(event, kissBtn);
      // Luân phiên nhẹ nhàng (tim / sticker / pháo bông / combo 2) giúp bấm liên tục siêu mượt trên iPhone X
      triggerAlternatingTapFx(pos.x, pos.y);
      festiveAudio.playSparkle();
      kissReply.textContent = replies[(kissCount - 1) % replies.length];
      renderKissCounter(kissCount, true);

      if (kissCount >= 4 && (kissCount - 1) % 3 === 0) {
        confettiField.launchAt(pos.x, pos.y, isCompactMobile() ? 18 : 28);
        magicToast.show(
          "✦ Mốc " + kissCount + " cái thơm — " + getKissTierPhrase(kissCount) + "! ♥",
          2800
        );
      }
    });

    cta.appendChild(kissBtn);
    cta.appendChild(kissReply);
    cta.appendChild(kissCounter);
    wrap.appendChild(cta);

    // 2. Tiêu đề & Danh sách lời chúc của ông bà, bố mẹ (đặt sau mục gửi nụ hôn)
    const header = el("div", "section-header reveal");
    header.appendChild(createSectionOrnament());
    const heading = el("h2", "section-title", wishes.title);
    heading.id = "wishes-heading";
    header.appendChild(heading);
    if (wishes.subtitle) {
      header.appendChild(el("p", "section-subtitle", wishes.subtitle));
    }
    wrap.appendChild(header);

    const list = el("div", "wishes-list");
    const wishPhotoPool = shuffleArray(collectPuzzleImages(CONFIG.puzzle));
    (wishes.items || []).forEach(function (item, idx) {
      const card = el("article", "wish-card reveal");
      const bgUrl =
        item.bgPhoto ||
        (wishPhotoPool.length
          ? wishPhotoPool[idx % wishPhotoPool.length]
          : "");
      if (bgUrl) {
        attachBabyBlurBackdrop(card, bgUrl, item.bgPosition || "center 30%");
      }
      card.appendChild(el("p", "wish-message", "“" + item.message + "”"));
      card.appendChild(el("p", "wish-author", "— " + item.author));
      list.appendChild(card);
    });
    wrap.appendChild(list);

    // 3. Khung bình luận gọn kiểu trang phim để mọi người gõ lời nhắn gửi trực tiếp cho Haha
    const commentBox = el("div", "comment-box reveal");
    const cHeader = el("div", "comment-box-header");
    cHeader.appendChild(el("h3", "comment-box-title", "Viết lời nhắn gửi Haha"));
    const cCount = el("span", "comment-box-count", "0 lời nhắn");
    cHeader.appendChild(cCount);
    commentBox.appendChild(cHeader);

    const form = el("form", "comment-form");
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "comment-input";
    nameInput.placeholder = "Tên của bạn (ví dụ: Cô Lan, Chú Minh, Ông nội...)";
    nameInput.maxLength = 50;
    nameInput.setAttribute("aria-label", "Tên người gửi lời nhắn");

    const msgInput = document.createElement("textarea");
    msgInput.className = "comment-textarea";
    msgInput.placeholder = "Gõ lời chúc ấm áp gửi tới bé Haha...";
    msgInput.maxLength = 300;
    msgInput.required = true;
    msgInput.setAttribute("aria-label", "Nội dung lời nhắn gửi Haha");

    const formFooter = el("div", "comment-form-footer");
    const commentApiUrl = String(wishes.commentApiUrl || "").trim();
    const noteEl = el(
      "span",
      "comment-note",
      commentApiUrl
        ? "Đồng bộ lời nhắn của cả nhà ✦"
        : "Lời nhắn hiện ngay bên dưới ✦"
    );
    formFooter.appendChild(noteEl);
    const submitBtn = el("button", "comment-submit-btn", "Gửi lời chúc");
    submitBtn.type = "submit";
    formFooter.appendChild(submitBtn);

    form.appendChild(nameInput);
    form.appendChild(msgInput);
    form.appendChild(formFooter);
    commentBox.appendChild(form);

    const feed = el("div", "comment-feed");
    commentBox.appendChild(feed);

    const STORAGE_KEY = "haha_5m_family_comments";
    let comments = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) comments = JSON.parse(raw) || [];
    } catch (e) {}

    function formatNowTime() {
      const d = new Date();
      const pad = function (n) {
        return String(n).padStart(2, "0");
      };
      return (
        pad(d.getHours()) +
        ":" +
        pad(d.getMinutes()) +
        " · " +
        pad(d.getDate()) +
        "/" +
        pad(d.getMonth() + 1)
      );
    }

    function renderCommentFeed() {
      feed.innerHTML = "";
      cCount.textContent = comments.length + " lời nhắn";
      if (!comments.length) {
        feed.appendChild(
          el("p", "comment-empty", "Hãy là người đầu tiên viết lời nhắn yêu thương cho Haha nhé ♥")
        );
        return;
      }
      comments.forEach(function (c) {
        const item = el("div", "comment-item");
        const initial = String(c.author || "H").trim().charAt(0).toUpperCase() || "H";
        item.appendChild(el("div", "comment-avatar", initial));
        const content = el("div", "comment-content");
        const meta = el("div", "comment-meta");
        meta.appendChild(el("span", "comment-author", c.author || "Người thân của Haha"));
        meta.appendChild(el("span", "comment-time", c.time || "Vừa xong"));
        content.appendChild(meta);
        content.appendChild(el("p", "comment-text", c.text));
        item.appendChild(content);
        feed.appendChild(item);
      });
    }

    // Tự tải bình luận chung của cả nhà từ Google Sheets nếu đã cấu hình commentApiUrl
    if (commentApiUrl && typeof fetch === "function") {
      fetch(commentApiUrl)
        .then(function (res) {
          return res.json();
        })
        .then(function (data) {
          if (Array.isArray(data)) {
            comments = data
              .filter(function (row) {
                if (!row || typeof row.text !== "string") return false;
                return (
                  row.text.indexOf("__HAHA_SONG__:") !== 0 &&
                  row.text.indexOf("__HAHA_CAPSULE__:") !== 0 &&
                  row.text.indexOf("__HAHA_REACT__:") !== 0
                );
              })
              .slice(0, 80);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(comments));
            } catch (e) {}
            renderCommentFeed();
          }
        })
        .catch(function () {});
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const text = msgInput.value.trim();
      if (!text) return;
      const author = nameInput.value.trim() || "Người thân của Haha";
      const entry = {
        author: author,
        text: text,
        time: formatNowTime(),
      };
      comments.unshift(entry);
      if (comments.length > 80) comments = comments.slice(0, 80);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(comments));
      } catch (e) {}
      msgInput.value = "";
      renderCommentFeed();

      // Đồng bộ lời nhắn lên Google Sheets (text/plain tránh lỗi CORS preflight)
      if (commentApiUrl && typeof fetch === "function") {
        fetch(commentApiUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(entry),
        }).catch(function () {});
      }

      const pos = getEventCoords(null, submitBtn);
      spawnSparkleHeartBurst(pos.x, pos.y);
      spawnSnowBurst(pos.x, pos.y, 12);
      festiveAudio.playSparkle();
      magicToast.show("Đã gửi lời nhắn yêu thương tới Haha! ♥", 2800);
    });

    renderCommentFeed();
    wrap.appendChild(commentBox);
    section.appendChild(wrap);
  }

  /* --------------------------------------------------------------------------
     6.5. Dựng Mini-game Ghép mảnh kỷ niệm 3x3
          - Cắt ảnh vuông 1:1 chuẩn chủ thể bằng Canvas (không bao giờ méo hình)
          - Đổi ảnh khác từ album của Haha mỗi lần chơi lại
     -------------------------------------------------------------------------- */
  function collectPuzzleImages(puzzleConfig) {
    const urls = [];
    function add(u) {
      if (u && typeof u === "string" && urls.indexOf(u) === -1) {
        urls.push(u);
      }
    }
    if (puzzleConfig && puzzleConfig.image) add(puzzleConfig.image);
    if (puzzleConfig && Array.isArray(puzzleConfig.images)) {
      puzzleConfig.images.forEach(add);
    }
    if (typeof CONFIG !== "undefined" && CONFIG) {
      if (CONFIG.months && Array.isArray(CONFIG.months)) {
        CONFIG.months.forEach(function (m) {
          const folder = m.folder || "";
          (m.photos || []).forEach(function (p) {
            const file = typeof p === "string" ? p : p && p.file;
            if (file) add(folder + String(file).trim());
          });
        });
      }
      if (CONFIG.baby && CONFIG.baby.coverPhoto) add(CONFIG.baby.coverPhoto);
      if (CONFIG.baby && CONFIG.baby.heroBgPhoto) add(CONFIG.baby.heroBgPhoto);
      if (CONFIG.closing && CONFIG.closing.familyPhoto) add(CONFIG.closing.familyPhoto);
      add("assets/photos/ong-chau.jpg");
    }
    return urls.length ? shuffleArray(urls) : ["assets/photos/ngay tron 5 thang/02.jpg"];
  }

  function cropImageToSquare(src, callback) {
    const img = new Image();
    img.decoding = "async";
    img.onload = function () {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const side = Math.min(w, h);
        // Ưu tiên lấy phần trung tâm hơi dịch lên trên (26%) để luôn giữ trọn gương mặt bé
        const sx = (w - side) / 2;
        const sy = h > w ? (h - side) * 0.26 : (h - side) / 2;
        const canvas = document.createElement("canvas");
        const outSize = 660;
        canvas.width = outSize;
        canvas.height = outSize;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, sx, sy, side, side, 0, 0, outSize, outSize);
        callback(canvas.toDataURL("image/jpeg", 0.9));
      } catch (err) {
        callback(src);
      }
    };
    img.onerror = function () {
      callback(src);
    };
    img.src = src;
  }

  function renderPuzzle(puzzleConfig) {
    const section = document.getElementById("puzzle");
    if (!section) return;

    const cfg = puzzleConfig || {
      title: "Ghép mảnh kỷ niệm của Haha",
      subtitle:
        "Chạm hoặc vuốt các mảnh ảnh để xếp thành bức hình hoàn chỉnh và mở khóa bất ngờ nhé!",
      image: "assets/photos/ngay tron 5 thang/02.jpg",
      secretBadge: "✦ Chứng nhận kỷ niệm · 11.12.2026 ✦",
      secretTitle: "Hoàng tử nhỏ Haha tròn 5 tháng tuổi",
      secretMessage:
        "Cảm ơn ông bà và cả nhà đã kiên nhẫn ghép trọn khoảnh khắc đáng yêu này. Chúc gia đình mình một mùa Giáng Sinh an lành, ấm áp và thật nhiều tiếng cười bên Haha!",
    };

    const imagePool = collectPuzzleImages(cfg);
    let currentImageIndex = 0;
    const croppedCache = {};

    const wrap = el("div", "container");
    const header = el("div", "section-header reveal");
    header.appendChild(createSectionOrnament());
    const heading = el("h2", "section-title", cfg.title);
    heading.id = "puzzle-heading";
    header.appendChild(heading);
    if (cfg.subtitle) {
      header.appendChild(el("p", "section-subtitle", cfg.subtitle));
    }
    wrap.appendChild(header);

    const shell = el("div", "puzzle-shell reveal");

    const statusBar = el("div", "puzzle-status");
    const hintText = el("span", "", "Gợi ý: chạm mảnh cạnh ô trống");
    const movesText = el("span", "puzzle-moves", "0 bước");
    statusBar.appendChild(hintText);
    statusBar.appendChild(movesText);
    shell.appendChild(statusBar);

    const board = el("div", "puzzle-board");
    const completeImg = document.createElement("img");
    completeImg.className = "puzzle-complete-img";
    completeImg.alt = "Ảnh hoàn chỉnh của Haha";
    const shimmer = el("div", "puzzle-shimmer");
    board.appendChild(completeImg);
    board.appendChild(shimmer);

    const tileEls = [];
    const tileInners = [];
    for (let piece = 0; piece < 9; piece += 1) {
      const tile = el(
        "div",
        "puzzle-tile" + (piece === 8 ? " puzzle-tile-missing" : "")
      );
      const inner = el("div", "puzzle-tile-inner");
      const r = Math.floor(piece / 3);
      const c = piece % 3;
      inner.style.backgroundPosition = c * 50 + "% " + r * 50 + "%";
      if (piece < 8) {
        inner.appendChild(el("span", "puzzle-tile-num", String(piece + 1)));
      }
      tile.appendChild(inner);
      tile.dataset.piece = String(piece);
      board.appendChild(tile);
      tileEls.push(tile);
      tileInners.push(inner);
    }

    function applySquareImage(src) {
      if (croppedCache[src]) {
        completeImg.src = croppedCache[src];
        tileInners.forEach(function (inner) {
          inner.style.backgroundImage = 'url("' + croppedCache[src] + '")';
        });
        return;
      }
      cropImageToSquare(src, function (squareUrl) {
        croppedCache[src] = squareUrl;
        completeImg.src = squareUrl;
        tileInners.forEach(function (inner) {
          inner.style.backgroundImage = 'url("' + squareUrl + '")';
        });
      });
    }

    shell.appendChild(board);

    const actions = el("div", "puzzle-actions");
    const shuffleBtn = el("button", "puzzle-btn", "↻ Xáo lại");
    shuffleBtn.type = "button";
    const nextPhotoBtn = el("button", "puzzle-btn", "🖼 Đổi ảnh khác");
    nextPhotoBtn.type = "button";
    const solveBtn = el("button", "puzzle-btn puzzle-btn-magic", "✦ Xếp giúp con");
    solveBtn.type = "button";
    actions.appendChild(shuffleBtn);
    if (imagePool.length > 1) {
      actions.appendChild(nextPhotoBtn);
    }
    actions.appendChild(solveBtn);
    shell.appendChild(actions);

    const reward = el("div", "puzzle-reward");
    reward.hidden = true;
    reward.appendChild(el("span", "puzzle-reward-badge", cfg.secretBadge));
    reward.appendChild(el("h3", "puzzle-reward-title", cfg.secretTitle));
    reward.appendChild(el("p", "puzzle-reward-msg", cfg.secretMessage));

    const downloadBtn = el(
      "button",
      "puzzle-download-btn",
      "✦ Lưu thiệp Chứng nhận về máy"
    );
    downloadBtn.type = "button";

    function downloadCertificateCard() {
      const currentSrc = croppedCache[imagePool[currentImageIndex]] || imagePool[currentImageIndex];
      const img = new Image();
      img.onload = function () {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 1080;
          canvas.height = 1350;
          const ctx = canvas.getContext("2d");

          // Nền giấy kem Giáng Sinh ấm áp
          const bgGrad = ctx.createLinearGradient(0, 0, 0, 1350);
          bgGrad.addColorStop(0, "#FAF4E8");
          bgGrad.addColorStop(1, "#F3E5D0");
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, 1080, 1350);

          // Khung viền kép ép kim vàng champagne
          ctx.strokeStyle = "#C69B4B";
          ctx.lineWidth = 4;
          ctx.strokeRect(42, 42, 996, 1266);
          ctx.strokeStyle = "rgba(198, 155, 75, 0.45)";
          ctx.lineWidth = 2;
          ctx.strokeRect(60, 60, 960, 1230);

          // Tiêu đề trên cùng
          ctx.textAlign = "center";
          ctx.fillStyle = "#8E2933";
          ctx.font = "600 28px 'Be Vietnam Pro', sans-serif";
          ctx.fillText(cfg.secretBadge || "✦ CHỨNG NHẬN KỶ NIỆM · 11.12.2026 ✦", 540, 136);

          ctx.fillStyle = "#1E4635";
          ctx.font = "700 54px 'Playfair Display', Georgia, serif";
          ctx.fillText("Bé Phạm Nhật Duy (Haha)", 540, 212);

          // Ảnh vuông bo góc chính giữa
          const imgSize = 580;
          const imgX = (1080 - imgSize) / 2;
          const imgY = 264;
          ctx.save();
          ctx.shadowColor = "rgba(43, 31, 26, 0.2)";
          ctx.shadowBlur = 32;
          ctx.shadowOffsetY = 14;
          ctx.fillStyle = "#FFFDF9";
          ctx.fillRect(imgX - 18, imgY - 18, imgSize + 36, imgSize + 36);
          ctx.restore();

          ctx.strokeStyle = "#C69B4B";
          ctx.lineWidth = 3;
          ctx.strokeRect(imgX - 18, imgY - 18, imgSize + 36, imgSize + 36);
          ctx.drawImage(img, imgX, imgY, imgSize, imgSize);

          // Tiêu đề chứng nhận & lời chúc
          ctx.fillStyle = "#8E2933";
          ctx.font = "italic 700 44px 'Playfair Display', Georgia, serif";
          ctx.fillText(cfg.secretTitle || "Hoàng tử nhỏ Haha tròn 5 tháng tuổi", 540, 948);

          // Chia dòng lời chúc gọn gàng
          ctx.fillStyle = "#3E2F28";
          ctx.font = "400 30px 'Be Vietnam Pro', sans-serif";
          const words = String(cfg.secretMessage || "").split(/\s+/);
          const lines = [];
          let line = "";
          words.forEach(function (w) {
            const test = line ? line + " " + w : w;
            if (ctx.measureText(test).width > 820 && line) {
              lines.push(line);
              line = w;
            } else {
              line = test;
            }
          });
          if (line) lines.push(line);
          lines.slice(0, 5).forEach(function (ln, idx) {
            ctx.fillText(ln, 540, 1020 + idx * 46);
          });

          ctx.fillStyle = "#1E4635";
          ctx.font = "italic 600 28px 'Playfair Display', Georgia, serif";
          ctx.fillText("✦ Mùa Giáng Sinh đầu tiên của Haha · 11.12.2026 ✦", 540, 1246);

          const link = document.createElement("a");
          link.download = "chung-nhan-haha-5-thang.png";
          link.href = canvas.toDataURL("image/png");
          link.click();
          festiveAudio.playSparkle();
          magicToast.show("Đã lưu tấm thiệp Chứng nhận về máy! ✦", 2800);
        } catch (err) {
          magicToast.show("Không thể tạo ảnh thiệp trên trình duyệt này.", 2600);
        }
      };
      img.src = currentSrc;
    }

    downloadBtn.addEventListener("click", downloadCertificateCard);
    reward.appendChild(downloadBtn);
    shell.appendChild(reward);

    wrap.appendChild(shell);
    section.appendChild(wrap);

    let posOfPiece = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    let history = [];
    let moves = 0;
    let solved = false;
    let autoSolving = false;
    let autoTimer = null;

    function getNeighbors(pos) {
      const r = Math.floor(pos / 3);
      const c = pos % 3;
      const list = [];
      if (r > 0) list.push(pos - 3);
      if (r < 2) list.push(pos + 3);
      if (c > 0) list.push(pos - 1);
      if (c < 2) list.push(pos + 1);
      return list;
    }

    function isComplete() {
      for (let i = 0; i < 9; i += 1) {
        if (posOfPiece[i] !== i) return false;
      }
      return true;
    }

    function renderPositions() {
      const emptyPos = posOfPiece[8];
      const movable = getNeighbors(emptyPos);
      for (let piece = 0; piece < 9; piece += 1) {
        const pos = posOfPiece[piece];
        const r = Math.floor(pos / 3);
        const c = pos % 3;
        tileEls[piece].style.transform =
          "translate3d(" + c * 100 + "%, " + r * 100 + "%, 0)";
        tileEls[piece].classList.toggle(
          "is-movable",
          !solved && piece !== 8 && movable.indexOf(pos) !== -1
        );
      }
      movesText.textContent = solved ? "Hoàn thành! ✦" : moves + " bước";
    }

    function celebrateSolved() {
      solved = true;
      autoSolving = false;
      board.classList.add("is-solved");
      hintText.textContent = "Tuyệt vời! Bức hình đã liền lại hoàn chỉnh ✦";
      solveBtn.hidden = true;
      shuffleBtn.textContent = "↻ Chơi lại với ảnh mới";
      renderPositions();

      const rect = board.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      spawnSnowBurst(cx, cy, 26);
      confettiField.launchGrandCelebration();
      snowField.flurry(4600, 58);
      festiveAudio.playCelebrationFanfare(true);
      setTimeout(function () {
        festiveAudio.playSantaMagic(true);
      }, 420);

      setTimeout(function () {
        reward.hidden = false;
      }, 520);
      magicToast.show("✦ Chúc mừng! Bạn đã mở khóa Chứng nhận kỷ niệm của Haha! ✦", 4200);
    }

    function movePieceAtPos(targetPos, recordHistory, isUserMove) {
      const emptyPos = posOfPiece[8];
      const neighbors = getNeighbors(emptyPos);
      if (neighbors.indexOf(targetPos) === -1) return false;

      let targetPiece = -1;
      for (let i = 0; i < 8; i += 1) {
        if (posOfPiece[i] === targetPos) {
          targetPiece = i;
          break;
        }
      }
      if (targetPiece === -1) return false;

      if (recordHistory) {
        if (history.length > 0 && history[history.length - 1] === targetPos) {
          history.pop();
        } else {
          history.push(emptyPos);
        }
      }

      posOfPiece[targetPiece] = emptyPos;
      posOfPiece[8] = targetPos;

      if (isUserMove) {
        moves += 1;
        festiveAudio.playSparkle();
      }

      renderPositions();

      if (isUserMove && isComplete()) {
        celebrateSolved();
      }
      return true;
    }

    function shuffleBoard(advancePhoto) {
      if (autoTimer) {
        clearTimeout(autoTimer);
        autoTimer = null;
      }
      if (advancePhoto && imagePool.length > 1) {
        currentImageIndex = (currentImageIndex + 1) % imagePool.length;
      }
      applySquareImage(imagePool[currentImageIndex]);

      autoSolving = false;
      solved = false;
      moves = 0;
      posOfPiece = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      history = [];
      board.classList.remove("is-solved");
      reward.hidden = true;
      solveBtn.hidden = false;
      shuffleBtn.textContent = "↻ Xáo lại";
      hintText.textContent = "Gợi ý: chạm hoặc vuốt mảnh cạnh ô trống";

      let prevEmpty = -1;
      for (let step = 0; step < 7; step += 1) {
        const emptyPos = posOfPiece[8];
        const choices = getNeighbors(emptyPos).filter(function (p) {
          return p !== prevEmpty;
        });
        const pick = choices[Math.floor(Math.random() * choices.length)];
        prevEmpty = emptyPos;
        movePieceAtPos(pick, true, false);
      }

      if (isComplete()) {
        movePieceAtPos(7, true, false);
      }
      renderPositions();
    }

    function runMagicAutoSolve() {
      if (solved || autoSolving) return;
      autoSolving = true;
      hintText.textContent = "Đang dùng phép màu xếp lại bức ảnh...";
      solveBtn.hidden = true;

      if (history.length > 14) {
        posOfPiece = [0, 1, 2, 3, 4, 5, 6, 7, 8];
        history = [];
        renderPositions();
        celebrateSolved();
        return;
      }

      function nextStep() {
        if (!autoSolving || history.length === 0 || isComplete()) {
          posOfPiece = [0, 1, 2, 3, 4, 5, 6, 7, 8];
          renderPositions();
          celebrateSolved();
          return;
        }
        const prevEmpty = history.pop();
        movePieceAtPos(prevEmpty, false, false);
        festiveAudio.playSparkle();
        autoTimer = setTimeout(nextStep, 210);
      }

      nextStep();
    }

    tileEls.forEach(function (tile) {
      tile.addEventListener("click", function () {
        if (solved || autoSolving) return;
        const piece = parseInt(tile.dataset.piece, 10);
        if (piece === 8) return;
        movePieceAtPos(posOfPiece[piece], true, true);
      });
    });

    let swipeStartX = 0;
    let swipeStartY = 0;
    let swipePiece = -1;

    board.addEventListener(
      "touchstart",
      function (event) {
        if (solved || autoSolving || !event.changedTouches.length) return;
        const touch = event.changedTouches[0];
        swipeStartX = touch.clientX;
        swipeStartY = touch.clientY;
        const tEl = event.target.closest(".puzzle-tile");
        swipePiece = tEl ? parseInt(tEl.dataset.piece, 10) : -1;
      },
      { passive: true }
    );

    board.addEventListener(
      "touchend",
      function (event) {
        if (solved || autoSolving || swipePiece < 0 || swipePiece === 8) return;
        if (!event.changedTouches.length) return;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - swipeStartX;
        const dy = touch.clientY - swipeStartY;
        if (Math.hypot(dx, dy) < 22) return;

        const curPos = posOfPiece[swipePiece];
        const emptyPos = posOfPiece[8];
        const dr = Math.floor(emptyPos / 3) - Math.floor(curPos / 3);
        const dc = (emptyPos % 3) - (curPos % 3);

        const matchHorizontal = Math.abs(dx) > Math.abs(dy) && dr === 0 && Math.sign(dx) === dc;
        const matchVertical = Math.abs(dy) >= Math.abs(dx) && dc === 0 && Math.sign(dy) === dr;

        if (matchHorizontal || matchVertical) {
          movePieceAtPos(curPos, true, true);
        }
        swipePiece = -1;
      },
      { passive: true }
    );

    shuffleBtn.addEventListener("click", function () {
      // Nếu vừa chơi xong thì bấm "Chơi lại với ảnh mới" sẽ tự đổi ảnh khác
      shuffleBoard(solved);
    });
    nextPhotoBtn.addEventListener("click", function () {
      shuffleBoard(true);
    });
    solveBtn.addEventListener("click", runMagicAutoSolve);

    shuffleBoard(false);
  }

  /* --------------------------------------------------------------------------
     7. Dựng Kết trang — Đêm Giáng Sinh & rừng thông phủ tuyết
     -------------------------------------------------------------------------- */
  function renderClosing(closing) {
    const footer = document.getElementById("closing");
    if (!footer || !closing) return;

    const wrap = el("div", "container");
    const card = el("div", "closing-card reveal");

    const photoWrap = el("div", "closing-photo-wrap");
    if (closing.familyPhoto) {
      const img = document.createElement("img");
      img.src = closing.familyPhoto;
      img.alt = closing.familyPhotoAlt || "Ảnh gia đình";
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 800;
      img.height = 600;
      img.addEventListener("error", function () {
        photoWrap.innerHTML = "";
        photoWrap.appendChild(
          createPlaceholderCard(
            "Ảnh sắp được thêm",
            "Bức ảnh gia đình ấm áp sẽ được đặt tại đây."
          )
        );
      });
      img.style.cursor = "pointer";
      img.addEventListener("click", function (event) {
        const pos = getEventCoords(event, img);
        spawnSnowBurst(pos.x, pos.y, 16);
        festiveAudio.playSparkle();
        lightbox.open(
          [
            {
              src: closing.familyPhoto,
              caption: closing.familyPhotoAlt || closing.title,
            },
          ],
          0,
          img
        );
      });
      photoWrap.appendChild(img);
    } else {
      photoWrap.appendChild(
        createPlaceholderCard(
          "Ảnh sắp được thêm",
          "Bức ảnh gia đình ấm áp sẽ được đặt tại đây."
        )
      );
    }
    card.appendChild(photoWrap);
    if (closing.familyPhoto) {
      card.appendChild(photoReactions.buildBar(closing.familyPhoto, { dark: true }));
    }

    const liveClosing =
      typeof CONFIG !== "undefined" && CONFIG.baby
        ? computeLiveMilestone(CONFIG.baby.birthDate)
        : null;

    const closingHeadingEl = el(
      "h2",
      "closing-title",
      (liveClosing && liveClosing.closingTitle) || closing.title || "Hẹn con ở tháng thứ 6"
    );
    card.appendChild(closingHeadingEl);
    if (closing.note) {
      card.appendChild(el("p", "closing-note", closing.note));
    }

    // 2 nút tương tác ấm áp cuối trang: Thổi nến mừng mốc tháng & Thả dấu chân ghé thăm
    const VISIT_KEY = "haha_5m_footprints_count_v1";
    let footCount = 12;
    try {
      const saved = parseInt(localStorage.getItem(VISIT_KEY) || "", 10);
      if (!isNaN(saved) && saved > 0) footCount = saved;
    } catch (e) {}

    const magicRow = el("div", "closing-interactive-row");
    const candleBtn = el("button", "closing-magic-btn", "🕯️ Thổi nến");
    candleBtn.type = "button";
    const footBtn = el("button", "closing-magic-btn", "🐾 Ghé thăm");
    footBtn.type = "button";
    magicRow.appendChild(candleBtn);
    magicRow.appendChild(footBtn);
    card.appendChild(magicRow);

    const loveSummary = el("div", "closing-love-summary");
    function refreshLoveSummary() {
      let kisses = 0;
      try {
        kisses = parseInt(localStorage.getItem("haha_5m_kisses") || "0", 10) || 0;
      } catch (e) {}
      const reacts = photoReactions.getTotalAll();
      loveSummary.innerHTML =
        '<span class="closing-stat-item"><strong class="closing-stat-val">💋 ' + kisses + '</strong><span class="closing-stat-lbl">nụ hôn</span></span>' +
        '<span class="closing-stat-sep" aria-hidden="true"></span>' +
        '<span class="closing-stat-item"><strong class="closing-stat-val">❤️ ' + reacts + '</strong><span class="closing-stat-lbl">cảm xúc</span></span>' +
        '<span class="closing-stat-sep" aria-hidden="true"></span>' +
        '<span class="closing-stat-item"><strong class="closing-stat-val">🐾 ' + footCount + '</strong><span class="closing-stat-lbl">ghé thăm</span></span>';
    }
    refreshLoveSummary();
    window.addEventListener("haha:love-updated", refreshLoveSummary);
    card.appendChild(loveSummary);

    function spawnWalkingFootprints() {
      if (prefersReducedMotion) return;
      const layer = document.getElementById("fx-layer");
      if (!layer) return;
      const startX = Math.max(24, window.innerWidth * 0.16);
      const stepW = Math.min(48, (window.innerWidth * 0.68) / 7);
      const baseY = window.innerHeight - 108;
      for (let i = 0; i < 7; i += 1) {
        (function (idx) {
          setTimeout(function () {
            const fp = document.createElement("span");
            fp.className = "fx-footprint";
            fp.textContent = "🐾";
            const x = startX + idx * stepW;
            const y = baseY + (idx % 2 === 0 ? -8 : 10);
            fp.style.opacity = "0";
            fp.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + (idx % 2 === 0 ? 58 : 74) + "deg) scale(0.5)";
            layer.appendChild(fp);
            requestAnimationFrame(function () {
              fp.style.transition = "opacity 0.35s ease, transform 0.35s ease";
              fp.style.opacity = "0.95";
              fp.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + (idx % 2 === 0 ? 58 : 74) + "deg) scale(1)";
            });
            setTimeout(function () {
              fp.style.opacity = "0";
              setTimeout(function () { fp.remove(); }, 400);
            }, 1250);
          }, idx * 145);
        })(i);
      }
    }

    footBtn.addEventListener("click", function (ev) {
      footCount += 1;
      try { localStorage.setItem(VISIT_KEY, String(footCount)); } catch (e) {}
      refreshLoveSummary();
      hapticTap(12);
      const pos = getEventCoords(ev, footBtn);
      spawnSnowBurst(pos.x, pos.y, 12);
      spawnWalkingFootprints();
      festiveAudio.playSparkle();
      magicToast.show("🐾 Cảm ơn bạn đã để lại một dấu chân yêu thương cho Haha! ♥", 2400);
    });

    candleBtn.addEventListener("click", function () {
      if (typeof window.__openHahaCandleModal === "function") {
        window.__openHahaCandleModal();
      }
    });

    // Bộ đếm ngược thời gian tịnh tiến tự động nối tiếp qua từng mốc tháng (tháng 6, tháng 7, ..., 1 tuổi...)
    const cdCfg = closing.countdown || {};
    let activeTargetMs = liveClosing && liveClosing.nextTargetDate
      ? liveClosing.nextTargetDate.getTime()
      : cdCfg.targetDate
      ? new Date(cdCfg.targetDate).getTime()
      : NaN;

    if (!isNaN(activeTargetMs)) {
      const cdBox = el("div", "countdown-box");
      cdBox.appendChild(
        el("p", "countdown-label", cdCfg.label || "Đếm ngược tới cột mốc kế tiếp")
      );
      const targetTitleEl = el(
        "p",
        "countdown-target",
        (liveClosing && liveClosing.nextTargetTitle) || cdCfg.targetTitle || ""
      );
      cdBox.appendChild(targetTitleEl);

      const cdGrid = el("div", "countdown-grid");
      const units = [
        { key: "days", name: "Ngày" },
        { key: "hours", name: "Giờ" },
        { key: "mins", name: "Phút" },
        { key: "secs", name: "Giây" },
      ];
      const numNodes = {};
      units.forEach(function (u) {
        const box = el("div", "countdown-unit");
        const num = el("span", "countdown-num", "00");
        box.appendChild(num);
        box.appendChild(el("span", "countdown-name", u.name));
        cdGrid.appendChild(box);
        numNodes[u.key] = num;
      });
      cdBox.appendChild(cdGrid);

      const reachedEl = el(
        "p",
        "countdown-reached",
        cdCfg.reachedText || "✦ Chào mừng Haha đã chạm tới cột mốc mới thật rực rỡ! ✦"
      );
      reachedEl.hidden = true;
      cdBox.appendChild(reachedEl);

      function updateCountdown() {
        if (document.hidden) return;
        let diff = activeTargetMs - Date.now();
        if (diff <= 0 && typeof CONFIG !== "undefined" && CONFIG.baby) {
          // Tự động bước sang mốc tháng tiếp theo ngay khi đồng hồ chạm 00:00 ngày 11
          const nextLive = computeLiveMilestone(CONFIG.baby.birthDate);
          if (nextLive && nextLive.nextTargetDate) {
            activeTargetMs = nextLive.nextTargetDate.getTime();
            targetTitleEl.textContent = nextLive.nextTargetTitle;
            closingHeadingEl.textContent = nextLive.closingTitle;
            diff = activeTargetMs - Date.now();
          }
        }
        if (diff <= 0) {
          cdGrid.hidden = true;
          reachedEl.hidden = false;
          return;
        }
        cdGrid.hidden = false;
        reachedEl.hidden = true;
        const totalSecs = Math.floor(diff / 1000);
        const days = Math.floor(totalSecs / 86400);
        const hours = Math.floor((totalSecs % 86400) / 3600);
        const mins = Math.floor((totalSecs % 3600) / 60);
        const secs = totalSecs % 60;
        const pad2 = function (n) {
          return String(n).padStart(2, "0");
        };
        numNodes.days.textContent = String(days);
        numNodes.hours.textContent = pad2(hours);
        numNodes.mins.textContent = pad2(mins);
        numNodes.secs.textContent = pad2(secs);
      }

      updateCountdown();
      setInterval(updateCountdown, 1000);
      card.appendChild(cdBox);
    }

    const topBtn = el(
      "button",
      "btn btn-soft",
      closing.backToTopText || "Lên đầu trang"
    );
    topBtn.type = "button";
    topBtn.addEventListener("click", function (event) {
      const pos = getEventCoords(event, topBtn);
      spawnSnowBurst(pos.x, pos.y, 14);
      festiveAudio.playSparkle();
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    });
    card.appendChild(topBtn);

    wrap.appendChild(card);
    footer.appendChild(wrap);

    // Dải bóng rừng thông phủ tuyết nghệ thuật ở chân trang
    const forest = el("div", "closing-forest");
    forest.setAttribute("aria-hidden", "true");
    forest.innerHTML =
      '<svg viewBox="0 0 1200 76" preserveAspectRatio="none" fill="none">' +
      '<path d="M0 76 L0 56 L22 26 L44 56 L58 34 L82 64 L112 18 L142 62 L170 40 L196 66 L236 22 L268 62 L308 34 L344 68 L392 14 L430 62 L470 38 L508 66 L554 24 L592 64 L640 36 L682 66 L730 16 L770 62 L812 34 L852 66 L902 22 L940 62 L984 36 L1026 66 L1074 18 L1114 62 L1152 34 L1200 60 L1200 76 Z" fill="#0B1913"/>' +
      '<path d="M112 18 L120 30 L104 30 Z M392 14 L402 28 L382 28 Z M730 16 L740 30 L720 30 Z M1074 18 L1084 32 L1064 32 Z" fill="#FAF5EC" fill-opacity="0.45"/>' +
      "</svg>";
    footer.appendChild(forest);
  }

  /* --------------------------------------------------------------------------
     Hiệu ứng hiện dần + Đại tiệc tuyết & pháo giấy khi cuộn tới Ngày tròn 5 tháng
     -------------------------------------------------------------------------- */
  function initReveal() {
    const elements = document.querySelectorAll(".reveal");
    if (!elements.length) return;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      elements.forEach(function (node) {
        node.classList.add("is-visible");
      });
      return;
    }

    let celebratedSpecial = false;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            if (
              !celebratedSpecial &&
              entry.target.classList.contains("chapter-special")
            ) {
              celebratedSpecial = true;
              triggerFiveMonthsCelebration(false);
            }
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: "0px 0px -24px 0px" }
    );

    elements.forEach(function (node) {
      observer.observe(node);
    });
  }

  /* --------------------------------------------------------------------------
     Cửa sổ Hộp Nhạc Giáng Sinh tràn màn hình (chọn bài hát & đổi sắc màu trang web)
     -------------------------------------------------------------------------- */
  function initPlaylistModal() {
    const toggleBtn = document.getElementById("playlist-toggle");
    const modal = document.getElementById("playlist-modal");
    const listEl = document.getElementById("playlist-list");
    const closeBtn = document.getElementById("playlist-close");
    const nowPlayingEl = document.getElementById("playlist-now-playing");
    if (!toggleBtn || !modal || !listEl) return;

    let closeTimer = null;

    function createNoteSvg() {
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("width", "20");
      svg.setAttribute("height", "20");
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", "2");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", "M9 18V5l12-2v13");
      const c1 = document.createElementNS(svgNS, "circle");
      c1.setAttribute("cx", "6");
      c1.setAttribute("cy", "18");
      c1.setAttribute("r", "3");
      const c2 = document.createElementNS(svgNS, "circle");
      c2.setAttribute("cx", "18");
      c2.setAttribute("cy", "16");
      c2.setAttribute("r", "3");
      svg.appendChild(path);
      svg.appendChild(c1);
      svg.appendChild(c2);
      return svg;
    }

    const eventLabelEl = document.getElementById("playlist-event-label");
    const scopeCurrentLabelEl = document.getElementById("song-scope-current-label");
    const scopeAllRadio = document.getElementById("song-scope-all");

    function trackMatchesSeason(track, seasonKey) {
      if (track.isContributed) {
        return !track.season || track.season === "all" || track.season === seasonKey;
      }
      if (Array.isArray(track.seasons) && track.seasons.length) {
        return track.seasons.indexOf(seasonKey) !== -1;
      }
      return (track.season || "winter") === seasonKey;
    }

    function renderList() {
      const allTracks = festiveAudio.getTracks();
      const activeIdx = festiveAudio.getCurrentIndex();
      const playing = festiveAudio.isPlaying();
      const curSeason = resolveSeasonName(activeSeasonMode);
      const curMeta = SEASON_META[curSeason] || SEASON_META.winter;
      if (eventLabelEl) {
        eventLabelEl.textContent = "♫ Nhạc dành riêng · " + (curMeta.shortName || curMeta.name);
      }
      if (scopeCurrentLabelEl) {
        scopeCurrentLabelEl.textContent = "Chỉ " + (curMeta.shortName || curMeta.name);
      }
      listEl.innerHTML = "";

      const visibleEntries = [];
      allTracks.forEach(function (track, idx) {
        if (trackMatchesSeason(track, curSeason)) {
          visibleEntries.push({ track: track, idx: idx });
        }
      });

      if (!visibleEntries.length) {
        allTracks.forEach(function (track, idx) {
          if (idx === 0) visibleEntries.push({ track: track, idx: idx });
        });
      }

      visibleEntries.forEach(function (entry) {
        const track = entry.track;
        const idx = entry.idx;
        const isCurrent = idx === activeIdx;
        const theme = track.theme;
        const btn = el("button", "playlist-item" + (isCurrent ? " is-active" : ""));
        btn.type = "button";
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", isCurrent ? "true" : "false");
        btn.style.setProperty("--item-accent", theme.accent);
        btn.style.setProperty("--item-soft", theme.soft);
        btn.style.setProperty("--item-orb", theme.orb);

        const orb = el("span", "playlist-orb");
        orb.setAttribute("aria-hidden", "true");
        orb.appendChild(createNoteSvg());
        btn.appendChild(orb);

        const info = el("div", "playlist-info");
        const titleRow = el("div", "playlist-item-title-row");
        titleRow.appendChild(el("span", "playlist-item-title", track.title));
        if (track.isDefault && curSeason === "winter") {
          titleRow.appendChild(el("span", "playlist-default-pill", "Mặc định Noel"));
        }
        info.appendChild(titleRow);
        info.appendChild(el("div", "playlist-item-artist", track.artist));

        const themeMeta = el("div", "playlist-theme-meta");
        const swatches = el("span", "playlist-swatches");
        swatches.setAttribute("aria-hidden", "true");
        (theme.swatches || []).forEach(function (hex) {
          const sw = el("span", "playlist-swatch");
          sw.style.backgroundColor = hex;
          swatches.appendChild(sw);
        });
        themeMeta.appendChild(swatches);
        themeMeta.appendChild(el("span", "playlist-theme-name", theme.name));
        info.appendChild(themeMeta);
        btn.appendChild(info);

        if (isCurrent && playing) {
          const eq = el("span", "playlist-eq");
          eq.setAttribute("aria-hidden", "true");
          eq.appendChild(el("span", ""));
          eq.appendChild(el("span", ""));
          eq.appendChild(el("span", ""));
          btn.appendChild(eq);
        } else {
          const arrow = el("span", "playlist-pick-arrow", isCurrent ? "✦" : "▶");
          arrow.setAttribute("aria-hidden", "true");
          btn.appendChild(arrow);
        }

        if (track.isContributed && !track.isSharedCloud) {
          const rmBtn = el("button", "playlist-remove-btn", "×");
          rmBtn.type = "button";
          rmBtn.setAttribute("aria-label", "Xóa bài hát đã gửi");
          rmBtn.title = "Xóa bài hát này";
          rmBtn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            festiveAudio.removeContributedSong(track.id);
          });
          btn.appendChild(rmBtn);
        }

        btn.addEventListener("click", function () {
          festiveAudio.selectTrack(idx);
          renderList();
          setTimeout(closeModal, 280);
        });

        listEl.appendChild(btn);
      });

      if (nowPlayingEl) {
        const cur = festiveAudio.getCurrentTrack();
        nowPlayingEl.textContent =
          (playing ? "♫ Đang phát: " : "Đang chọn: ") +
          cur.title +
          " · " +
          cur.theme.name;
      }
    }

    window.addEventListener("haha:theme-changed", renderList);

    // Mục "Gửi 1 bài hát tới bé Ha" (file âm thanh hoặc link YouTube)
    const sendToggle = document.getElementById("playlist-send-toggle");
    const sendForm = document.getElementById("playlist-send-form");
    const titleInput = document.getElementById("song-title-input");
    const senderInput = document.getElementById("song-sender-input");
    const fileInput = document.getElementById("song-file-input");
    const fileNameEl = document.getElementById("song-file-name");
    const linkInput = document.getElementById("song-link-input");
    const statusEl = document.getElementById("song-send-status");
    const submitBtn = document.getElementById("song-send-submit");

    if (sendToggle && sendForm) {
      sendToggle.addEventListener("click", function () {
        const willOpen = sendForm.hidden;
        sendForm.hidden = !willOpen;
        sendToggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
        if (willOpen) {
          setTimeout(function () {
            try {
              sendForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
            } catch (e) {}
            if (titleInput) titleInput.focus({ preventScroll: true });
          }, 70);
        }
      });
    }

    if (fileInput && fileNameEl) {
      fileInput.addEventListener("change", function () {
        const f = fileInput.files && fileInput.files[0];
        if (!f) {
          fileNameEl.textContent = "Chọn file âm thanh từ máy (.mp3, .m4a, .wav...)";
          return;
        }
        fileNameEl.textContent = f.name;
        if (titleInput && !titleInput.value.trim()) {
          titleInput.value = f.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 68);
        }
      });
    }

    if (sendForm) {
      sendForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const file = fileInput && fileInput.files ? fileInput.files[0] : null;
        const link = linkInput ? linkInput.value.trim() : "";
        const title = titleInput ? titleInput.value.trim() : "";
        const sender = senderInput ? senderInput.value.trim() : "";

        if (!file && !link) {
          if (statusEl) statusEl.textContent = "Hãy chọn file nhạc hoặc dán link YouTube nhé!";
          return;
        }
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Đang gửi...";
        }

        const selectedSeasonScope =
          scopeAllRadio && scopeAllRadio.checked
            ? "all"
            : resolveSeasonName(activeSeasonMode);

        festiveAudio
          .addContributedSong({
            title: title,
            sender: sender,
            file: file,
            link: link,
            season: selectedSeasonScope,
          })
          .then(function (res) {
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = "Gửi tặng Ha";
            }
            if (!res || !res.ok) {
              if (statusEl) statusEl.textContent = (res && res.error) || "Chưa gửi được bài hát, bạn thử lại nhé!";
              return;
            }
            if (titleInput) titleInput.value = "";
            if (linkInput) linkInput.value = "";
            if (fileInput) fileInput.value = "";
            if (fileNameEl) fileNameEl.textContent = "Chọn file âm thanh từ máy (.mp3, .m4a, .wav...)";
            if (statusEl) statusEl.textContent = "Đã gửi tặng bé Ha & đang phát ngay ✦";
            sendForm.hidden = true;
            if (sendToggle) sendToggle.setAttribute("aria-expanded", "false");
            renderList();
            setTimeout(closeModal, 360);
          });
      });
    }

    function openModal() {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      renderList();
      modal.hidden = false;
      document.body.classList.add("no-scroll");
      toggleBtn.setAttribute("aria-expanded", "true");
      festiveAudio.playSparkle();
      requestAnimationFrame(function () {
        modal.classList.add("is-open");
      });
    }

    function closeModal() {
      modal.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("no-scroll");
      closeTimer = setTimeout(function () {
        modal.hidden = true;
      }, 340);
    }

    toggleBtn.addEventListener("click", openModal);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.querySelectorAll("[data-playlist-close]").forEach(function (elClose) {
      elClose.addEventListener("click", closeModal);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) {
        closeModal();
      }
    });

    festiveAudio.setOnPlaylistChange(function () {
      if (!modal.hidden) renderList();
    });
    renderList();
  }

  /* --------------------------------------------------------------------------
     Tiện ích vẽ & tải Ảnh Thiệp Kỷ Niệm PNG (dùng cho Lightbox & Quẻ Năng Lượng)
     -------------------------------------------------------------------------- */
  function createShareCardPng(opts) {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 1140;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function wrapLines(text, maxWidth, font) {
      ctx.font = font;
      const words = String(text || "").split(/\s+/);
      const lines = [];
      let line = "";
      words.forEach(function (w) {
        const test = line ? line + " " + w : w;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = w;
        } else {
          line = test;
        }
      });
      if (line) lines.push(line);
      return lines;
    }

    function finishDraw(photoImg) {
      const theme = activeTheme || CHRISTMAS_THEMES["nordic-pine"];
      // Nền giấy kem ấm
      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bgGrad.addColorStop(0, "#FFFDF9");
      bgGrad.addColorStop(1, "#F7EEDC");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Viền đôi ép kim
      ctx.strokeStyle = "#C69B4B";
      ctx.lineWidth = 5;
      ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);
      ctx.strokeStyle = "rgba(198, 155, 75, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

      // Nhãn trên cùng
      ctx.fillStyle = theme.accent || "#1E4635";
      ctx.font = "700 24px 'Be Vietnam Pro', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(opts.badge || "✦ Kỷ niệm bé Haha ✦", 450, 96);

      // Khung ảnh vuông tròn góc
      const boxX = 120;
      const boxY = 132;
      const boxW = 660;
      const boxH = 560;
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "rgba(30, 20, 15, 0.16)";
      ctx.shadowBlur = 24;
      ctx.fillRect(boxX - 16, boxY - 16, boxW + 32, boxH + 32);
      ctx.shadowBlur = 0;

      if (photoImg) {
        const iw = photoImg.naturalWidth || photoImg.width;
        const ih = photoImg.naturalHeight || photoImg.height;
        const scale = Math.max(boxW / iw, boxH / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = boxX + (boxW - dw) / 2;
        const dy = boxY + (boxH - dh) * 0.28;
        ctx.save();
        ctx.beginPath();
        ctx.rect(boxX, boxY, boxW, boxH);
        ctx.clip();
        ctx.drawImage(photoImg, dx, dy, dw, dh);
        ctx.restore();
      }

      // Tiêu đề
      ctx.fillStyle = theme.accent || "#1E4635";
      ctx.font = "700 32px 'Playfair Display', Georgia, serif";
      const titleLines = wrapLines(opts.title || "", 740, ctx.font).slice(0, 2);
      let yCursor = 768;
      titleLines.forEach(function (ln) {
        ctx.fillText(ln, 450, yCursor);
        yCursor += 42;
      });

      // Nội dung lời chúc / câu thoại
      ctx.fillStyle = "#3D2B24";
      ctx.font = "italic 500 27px 'Playfair Display', Georgia, serif";
      const msgLines = wrapLines(opts.message || "", 740, ctx.font).slice(0, 4);
      yCursor += 14;
      msgLines.forEach(function (ln) {
        ctx.fillText(ln, 450, yCursor);
        yCursor += 40;
      });

      // Dòng chân thiệp
      ctx.fillStyle = "#9C7634";
      ctx.font = "600 22px 'Be Vietnam Pro', sans-serif";
      ctx.fillText(opts.footer || "hahaduynhat.github.io ♥", 450, 1068);

      try {
        const url = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = url;
        a.download = opts.fileName || "thiep-haha.png";
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch (e) {
        magicToast.show("Bạn hãy chụp màn hình để lưu thiệp xinh này nhé! ♥", 2800);
      }
    }

    if (opts.photoSrc) {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = function () { finishDraw(im); };
      im.onerror = function () { finishDraw(null); };
      im.src = opts.photoSrc;
    } else {
      finishDraw(null);
    }
  }

  function collectAllBabyPhotos() {
    const list = [];
    if (typeof CONFIG !== "undefined" && Array.isArray(CONFIG.months)) {
      CONFIG.months.forEach(function (m) {
        const folder = m.folder || "";
        (m.photos || []).forEach(function (p) {
          const f = typeof p === "string" ? p : p && p.file;
          if (f) list.push(folder + String(f).trim());
        });
      });
    }
    if (!list.length && typeof CONFIG !== "undefined" && CONFIG.baby && CONFIG.baby.coverPhoto) {
      list.push(CONFIG.baby.coverPhoto);
    }
    return list;
  }

  /* --------------------------------------------------------------------------
     2b. Quẻ Năng Lượng Hằng Ngày Từ Haha (Cào nhũ vàng / Lật thẻ 1 chạm)
     -------------------------------------------------------------------------- */
  function renderDailyFortune(cfg) {
    const section = document.getElementById("daily-fortune");
    if (!section || !cfg || !Array.isArray(cfg.cards) || !cfg.cards.length) return;

    const wrap = el("div", "container");
    const header = el("div", "section-header reveal");
    header.appendChild(createSectionOrnament());
    const h2 = el("h2", "section-title", cfg.title || "Rút 1 quẻ năng lượng từ Haha");
    h2.id = "fortune-heading";
    header.appendChild(h2);
    const subEl = el("p", "section-subtitle", cfg.subtitle || "");
    header.appendChild(subEl);
    wrap.appendChild(header);

    const shell = el("div", "fortune-shell reveal");
    const stage = el("div", "fortune-stage");

    const revealBox = el("div", "fortune-reveal-content");
    const tagEl = el("span", "fortune-tag", "");
    const photoFrame = el("div", "fortune-photo-frame");
    const photoEl = document.createElement("img");
    photoEl.alt = "Ảnh bé Haha tặng quẻ năng lượng";
    photoEl.loading = "lazy";
    photoEl.decoding = "async";
    photoFrame.appendChild(photoEl);
    const msgEl = el("p", "fortune-message", "");
    const luckEl = el("span", "fortune-luck", "");

    revealBox.appendChild(tagEl);
    revealBox.appendChild(photoFrame);
    revealBox.appendChild(msgEl);
    revealBox.appendChild(luckEl);
    stage.appendChild(revealBox);

    const scratchCanvas = document.createElement("canvas");
    scratchCanvas.className = "fortune-scratch-canvas";
    scratchCanvas.setAttribute("aria-label", "Cào lớp nhũ vàng để mở quẻ từ Haha");
    stage.appendChild(scratchCanvas);
    shell.appendChild(stage);

    const actions = el("div", "fortune-actions");
    const quickRevealBtn = el("button", "fortune-btn", "✦ Mở nhanh quẻ");
    quickRevealBtn.type = "button";
    const saveCardBtn = el("button", "fortune-btn fortune-btn-soft", "📥 Lưu thiệp gửi Zalo");
    saveCardBtn.type = "button";
    saveCardBtn.hidden = true;
    const redrawBtn = el("button", "fortune-btn fortune-btn-soft", "↻ Rút quẻ khác");
    redrawBtn.type = "button";
    redrawBtn.hidden = true;

    actions.appendChild(quickRevealBtn);
    actions.appendChild(saveCardBtn);
    actions.appendChild(redrawBtn);
    shell.appendChild(actions);

    wrap.appendChild(shell);
    section.appendChild(wrap);

    const allPhotos = collectAllBabyPhotos();
    let currentCard = null;
    let currentPhoto = "";
    let isCleared = false;
    let strokeCounter = 0;

    function getActiveFortunePool() {
      const season = typeof activeSeasonMode !== "undefined" ? resolveSeasonName(activeSeasonMode) : "winter";
      const story = typeof SEASON_STORY !== "undefined" ? SEASON_STORY[season] : null;
      if (story && Array.isArray(story.fortuneCards) && story.fortuneCards.length) {
        return {
          title: story.fortuneTitle || cfg.title || "Rút 1 quẻ năng lượng từ Haha",
          subtitle: story.fortuneSubtitle || cfg.subtitle || "",
          foilTitle: story.fortuneFoilTitle || "✦ Quẻ Năng Lượng Hôm Nay ✦",
          foilFont: story.foilFont || "'Playfair Display', Georgia, serif",
          cards: story.fortuneCards,
        };
      }
      return {
        title: cfg.title || "Rút 1 quẻ năng lượng từ Haha",
        subtitle: cfg.subtitle || "",
        foilTitle: "✦ Quẻ Năng Lượng Hôm Nay ✦",
        foilFont: "'Playfair Display', Georgia, serif",
        cards: cfg.cards,
      };
    }

    function pickFortune(seedToday) {
      const pool = getActiveFortunePool();
      const cards = pool.cards;
      h2.textContent = pool.title;
      subEl.textContent = pool.subtitle;
      let cardIdx = Math.floor(Math.random() * cards.length);
      let photoIdx = Math.floor(Math.random() * Math.max(1, allPhotos.length));
      if (seedToday) {
        const d = new Date();
        const seed = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
        cardIdx = seed % cards.length;
        photoIdx = seed % Math.max(1, allPhotos.length);
      }
      currentCard = cards[cardIdx];
      currentPhoto = allPhotos[photoIdx] || "assets/photos/cover.jpg";
      tagEl.textContent = currentCard.tag || "Quẻ Đại Cát";
      photoEl.src = currentPhoto;
      msgEl.textContent = "“" + currentCard.message + "”";
      luckEl.textContent = currentCard.luck || "Độ dễ thương: 100%";
    }

    function getFortuneFoilPalette() {
      const season = typeof activeSeasonMode !== "undefined" ? resolveSeasonName(activeSeasonMode) : "winter";
      const themeId = (activeTheme && activeTheme.id) || "nordic-pine";
      if (season === "spring" || themeId === "spring-tet") {
        return { stops: ["#D42A32", "#F1B94A", "#C41E26", "#E5A22E"], ink: "#FFFDF6", sub: "#FFF2D6", border: "rgba(255, 240, 194, 0.85)" };
      }
      if (season === "liberation" || season === "national" || themeId === "vietnam-red") {
        return { stops: ["#BD1E24", "#E8B130", "#9E161C", "#F0C556"], ink: "#FFFDF6", sub: "#FFF4D8", border: "rgba(255, 232, 160, 0.85)" };
      }
      if (season === "gratitude") {
        return { stops: ["#5E465C", "#CFA46A", "#4A3548", "#DFBE86"], ink: "#FFFDF8", sub: "#F8ECDC", border: "rgba(244, 224, 186, 0.8)" };
      }
      if (season === "culture" || themeId === "heritage-gold") {
        return { stops: ["#6E4622", "#D6A240", "#523216", "#E3BA64"], ink: "#FFFBF0", sub: "#FAF0D6", border: "rgba(248, 226, 168, 0.84)" };
      }
      if (season === "summer") {
        return { stops: ["#1A899C", "#7CD6E0", "#137182", "#EFC05A"], ink: "#FFFFFF", sub: "#F0FBFC", border: "rgba(255, 255, 255, 0.82)" };
      }
      if (season === "autumn") {
        return { stops: ["#5E3473", "#D99430", "#4A245E", "#E6B24C"], ink: "#FFF9E8", sub: "#FBECC8", border: "rgba(255, 232, 168, 0.82)" };
      }
      if (themeId === "velvet-crimson") {
        return { stops: ["#B84752", "#F2C594", "#9E2E3B", "#E2B26B"], ink: "#FFFBF4", sub: "#FCECD8", border: "rgba(255, 245, 228, 0.82)" };
      }
      if (themeId === "frosty-midnight") {
        return { stops: ["#386694", "#A9CBE8", "#2B5178", "#DCE8F4"], ink: "#FFFFFF", sub: "#EDF5FC", border: "rgba(255, 255, 255, 0.82)" };
      }
      if (themeId === "sugar-plum") {
        return { stops: ["#7B4284", "#E6B4C8", "#612F6A", "#DFB784"], ink: "#FFF9FC", sub: "#FBEAF2", border: "rgba(255, 245, 250, 0.82)" };
      }
      return { stops: ["#E4C06E", "#F6E2AA", "#CCA04A", "#E9CE88"], ink: "#4E320C", sub: "#5E3F14", border: "rgba(255, 253, 245, 0.82)" };
    }

    function paintGoldFoil() {
      isCleared = false;
      strokeCounter = 0;
      scratchCanvas.classList.remove("is-cleared");
      quickRevealBtn.hidden = false;
      saveCardBtn.hidden = true;
      redrawBtn.hidden = true;

      const rect = stage.getBoundingClientRect();
      const w = Math.max(250, Math.round(stage.clientWidth || rect.width || 300));
      const h = Math.max(290, Math.round(stage.clientHeight || rect.height || 310));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      scratchCanvas.width = Math.round(w * dpr);
      scratchCanvas.height = Math.round(h * dpr);
      const ctx = scratchCanvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";

      const pal = getFortuneFoilPalette();
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, pal.stops[0]);
      grad.addColorStop(0.42, pal.stops[1]);
      grad.addColorStop(0.72, pal.stops[2]);
      grad.addColorStop(1, pal.stops[3]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Họa tiết sao nhỏ lấp lánh trên lớp nhũ
      ctx.fillStyle = "rgba(255, 253, 245, 0.34)";
      for (let i = 0; i < 20; i += 1) {
        const sx = 22 + ((i * 59) % Math.max(40, w - 44));
        const sy = 22 + ((i * 73) % Math.max(40, h - 44));
        ctx.beginPath();
        ctx.arc(sx, sy, 1.8 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }

      // Khung viền trắng bên trong có lề an toàn rộng rãi để chữ tuyệt đối KHÔNG chạm hay đè viền
      const pad = 14;
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

      const pool = getActiveFortunePool();
      const safeTextW = Math.max(180, w - pad * 2 - 28);
      const titleSize = Math.max(15, Math.min(19, Math.floor(safeTextW / 13.8)));
      const subSize = Math.max(12, Math.min(14, Math.floor(safeTextW / 19.5)));

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = pal.ink;
      ctx.font = "700 " + titleSize + "px " + pool.foilFont;
      ctx.fillText(pool.foilTitle, w / 2, h / 2 - 20, safeTextW);

      ctx.fillStyle = pal.sub;
      ctx.font = "600 " + subSize + "px 'Be Vietnam Pro', sans-serif";
      ctx.fillText("Chà ngón tay cào nhẹ lớp nhũ", w / 2, h / 2 + 12, safeTextW);
      ctx.font = "italic 500 " + (subSize - 1) + "px 'Be Vietnam Pro', sans-serif";
      ctx.fillText("(hoặc bấm Mở nhanh ở bên dưới)", w / 2, h / 2 + 34, safeTextW);
    }

    // Tự vẽ lại chuẩn khung & cập nhật bộ quẻ khi cuộn tới mục Quẻ hoặc đổi bảng màu/mùa lễ hội
    let lastPaintedW = 0;
    let lastFortuneSeason = "";
    function syncFoilIfNeeded(force) {
      const curSeason = typeof activeSeasonMode !== "undefined" ? resolveSeasonName(activeSeasonMode) : "winter";
      const seasonChanged = curSeason !== lastFortuneSeason;
      if (seasonChanged) {
        lastFortuneSeason = curSeason;
        pickFortune(true);
      }
      if (isCleared && !seasonChanged) return;
      const cw = Math.round(stage.clientWidth || 0);
      if (cw >= 200 && (force || seasonChanged || Math.abs(cw - lastPaintedW) > 6)) {
        lastPaintedW = cw;
        paintGoldFoil();
      }
    }
    if ("IntersectionObserver" in window) {
      const fIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) syncFoilIfNeeded(false);
        });
      });
      fIo.observe(stage);
    }
    window.addEventListener("resize", function () { syncFoilIfNeeded(false); }, { passive: true });
    window.addEventListener("haha:theme-changed", function () { syncFoilIfNeeded(true); });

    function revealFortune(originX, originY) {
      if (isCleared) return;
      isCleared = true;
      scratchCanvas.classList.add("is-cleared");
      quickRevealBtn.hidden = true;
      saveCardBtn.hidden = false;
      redrawBtn.hidden = false;
      const pos = originX ? { x: originX, y: originY } : getEventCoords(null, stage);
      spawnSnowBurst(pos.x, pos.y, 20);
      confettiField.launchAt(pos.x, pos.y, 22);
      festiveAudio.playSparkle();
    }

    function checkClearedRatio() {
      const ctx = scratchCanvas.getContext("2d");
      if (!ctx) return;
      try {
        const imgData = ctx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height).data;
        let transparent = 0;
        let sampled = 0;
        for (let i = 3; i < imgData.length; i += 64) {
          sampled += 1;
          if (imgData[i] < 40) transparent += 1;
        }
        if (sampled > 0 && transparent / sampled > 0.44) {
          revealFortune();
        }
      } catch (e) {}
    }

    let scratching = false;
    function scratchAt(clientX, clientY) {
      if (isCleared) return;
      const rect = scratchCanvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const ctx = scratchCanvas.getContext("2d");
      if (!ctx) return;
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.fill();
      strokeCounter += 1;
      if (strokeCounter % 8 === 0) checkClearedRatio();
    }

    scratchCanvas.addEventListener("pointerdown", function (e) {
      scratching = true;
      scratchAt(e.clientX, e.clientY);
    });
    scratchCanvas.addEventListener("pointermove", function (e) {
      if (!scratching) return;
      scratchAt(e.clientX, e.clientY);
    });
    window.addEventListener("pointerup", function () {
      if (scratching) {
        scratching = false;
        if (!isCleared) checkClearedRatio();
      }
    });

    quickRevealBtn.addEventListener("click", function (e) {
      const pos = getEventCoords(e, quickRevealBtn);
      revealFortune(pos.x, pos.y);
    });

    redrawBtn.addEventListener("click", function () {
      pickFortune(false);
      paintGoldFoil();
      festiveAudio.playSparkle();
    });

    saveCardBtn.addEventListener("click", function () {
      if (!currentCard) return;
      festiveAudio.playSparkle();
      magicToast.show("Đang tạo thiệp quẻ Haha gửi Zalo... ✦", 2400);
      createShareCardPng({
        photoSrc: currentPhoto,
        badge: "✦ " + (currentCard.tag || "Quẻ Năng Lượng Haha") + " · " + formatDateDots(new Date()) + " ✦",
        title: "Lời nhắn hôm nay từ Haha",
        message: "“" + currentCard.message + "”",
        footer: (currentCard.luck || "") + " · hahaduynhat.github.io",
        fileName: "que-nang-luong-haha.png",
      });
    });

    pickFortune(true);
    requestAnimationFrame(paintGoldFoil);
  }

  /* --------------------------------------------------------------------------
     2c. Bảng Huy Hiệu "Những Lần Đầu Tiên" & Biểu Đồ Lớn Khôn SVG
     -------------------------------------------------------------------------- */
  function renderMilestones(cfg) {
    const section = document.getElementById("milestones");
    if (!section || !cfg) return;

    const wrap = el("div", "container");
    const header = el("div", "section-header reveal");
    header.appendChild(createSectionOrnament());
    const h2 = el("h2", "section-title", "Hành trình & Lần đầu tiên");
    h2.id = "milestones-heading";
    header.appendChild(h2);
    header.appendChild(
      el("p", "section-subtitle", "Chạm vào từng mục bên dưới để mở xem chi tiết nhé.")
    );
    wrap.appendChild(header);

    const shell = el("div", "milestones-shell reveal");
    const accordion = el("div", "milestone-accordion");

    // 1. Mục gập gọn: Những lần đầu tiên của Haha (ẩn mặc định, chạm mới xổ ra)
    const badgesSection = el("div", "milestone-accordion-item");
    const badgeToggle = el("button", "milestone-toggle-card");
    badgeToggle.type = "button";
    badgeToggle.setAttribute("aria-expanded", "false");
    const badgeLeft = el("div", "milestone-toggle-left");
    badgeLeft.appendChild(el("span", "milestone-toggle-icon", "🏅"));
    const badgeTextWrap = el("div", "");
    badgeTextWrap.appendChild(
      el("span", "milestone-toggle-title", cfg.title || "Những lần đầu tiên của Haha")
    );
    badgeTextWrap.appendChild(
      el("span", "milestone-toggle-brief", "Sổ lưu giữ các cột mốc đáng nhớ đầu đời")
    );
    badgeTextWrap.appendChild(
      el("span", "milestone-toggle-cta", "Chạm để xem ▾")
    );
    badgeLeft.appendChild(badgeTextWrap);
    badgeToggle.appendChild(badgeLeft);
    badgeToggle.appendChild(el("span", "milestone-toggle-chevron", "▾"));

    const badgesBody = el("div", "milestone-collapse-body");
    badgesBody.hidden = true;
    const grid = el("div", "badges-grid");

    // Hộp thoại Popup đọc liền câu chuyện huy hiệu ngay chính giữa màn hình
    const badgeModal = document.getElementById("badge-modal");
    const modalMedal = document.getElementById("badge-modal-medal");
    const modalDate = document.getElementById("badge-modal-date");
    const modalTitle = document.getElementById("badge-modal-title");
    const modalStory = document.getElementById("badge-modal-story");
    const modalClose = document.getElementById("badge-modal-close");
    let badgeCloseTimer = null;

    function closeBadgeModal() {
      if (!badgeModal || badgeModal.hidden) return;
      badgeModal.classList.remove("is-open");
      document.body.classList.remove("no-scroll");
      badgeCloseTimer = setTimeout(function () {
        badgeModal.hidden = true;
      }, 240);
    }

    function openBadgeModal(b) {
      if (!badgeModal) return;
      if (badgeCloseTimer) {
        clearTimeout(badgeCloseTimer);
        badgeCloseTimer = null;
      }
      if (modalMedal) {
        modalMedal.textContent = b.unlocked ? (b.icon || "★") : "🔒";
        modalMedal.classList.toggle("is-locked", !b.unlocked);
      }
      if (modalDate) modalDate.textContent = b.date || "";
      if (modalTitle) modalTitle.textContent = b.title || "";
      if (modalStory) modalStory.textContent = b.story || "";
      badgeModal.hidden = false;
      document.body.classList.add("no-scroll");
      requestAnimationFrame(function () {
        badgeModal.classList.add("is-open");
      });
    }

    if (badgeModal) {
      if (modalClose) modalClose.addEventListener("click", closeBadgeModal);
      badgeModal.querySelectorAll("[data-badge-close]").forEach(function (n) {
        n.addEventListener("click", closeBadgeModal);
      });
      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && !badgeModal.hidden) closeBadgeModal();
      });
    }

    const badgeBtns = [];
    (cfg.badges || []).forEach(function (b) {
      const btn = el(
        "button",
        "badge-card " + (b.unlocked ? "is-unlocked" : "is-locked")
      );
      btn.type = "button";
      btn.appendChild(el("span", "badge-medal", b.unlocked ? (b.icon || "★") : "🔒"));
      btn.appendChild(el("span", "badge-title", b.title || ""));
      btn.appendChild(el("span", "badge-date", b.date || ""));

      btn.addEventListener("click", function (ev) {
        badgeBtns.forEach(function (x) { x.classList.remove("is-selected"); });
        btn.classList.add("is-selected");
        openBadgeModal(b);

        const pos = getEventCoords(ev, btn);
        if (b.unlocked) {
          spawnSnowBurst(pos.x, pos.y, 12);
        }
        festiveAudio.playSparkle();
      });

      badgeBtns.push(btn);
      grid.appendChild(btn);
    });

    badgesBody.appendChild(grid);
    badgeToggle.addEventListener("click", function () {
      const willOpen = badgesBody.hidden;
      badgesBody.hidden = !willOpen;
      badgeToggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
      festiveAudio.playSparkle();
    });
    badgesSection.appendChild(badgeToggle);
    badgesSection.appendChild(badgesBody);
    accordion.appendChild(badgesSection);

    // 2. Mục gập gọn: Biểu đồ lớn khôn (ẩn mặc định, chạm mới xổ ra)
    const growthSection = el("div", "milestone-accordion-item");
    const growthToggle = el("button", "milestone-toggle-card");
    growthToggle.type = "button";
    growthToggle.setAttribute("aria-expanded", "false");
    const growthLeft = el("div", "milestone-toggle-left");
    growthLeft.appendChild(el("span", "milestone-toggle-icon", "📈"));
    const growthTextWrap = el("div", "");
    growthTextWrap.appendChild(
      el("span", "milestone-toggle-title", "Biểu đồ hành trình lớn khôn")
    );
    growthTextWrap.appendChild(
      el("span", "milestone-toggle-brief", "Cân nặng, chiều cao & nhịp sinh hoạt")
    );
    growthTextWrap.appendChild(
      el("span", "milestone-toggle-cta", "Chạm để mở biểu đồ ▾")
    );
    growthLeft.appendChild(growthTextWrap);
    growthToggle.appendChild(growthLeft);
    growthToggle.appendChild(el("span", "milestone-toggle-chevron", "▾"));

    const growthBody = el("div", "milestone-collapse-body");
    growthBody.hidden = true;

    const growthPanel = el("div", "growth-panel");
    const gHead = el("div", "growth-header");
    gHead.appendChild(el("h3", "growth-title", "✦ Biểu đồ chỉ số phát triển"));
    const records = Array.isArray(cfg.growthRecords) ? cfg.growthRecords : [];
    const rhythmCards = Array.isArray(cfg.rhythmCards) ? cfg.rhythmCards : [];
    let chartInitialized = false;
    let initChartFn = null;

    if (records.length >= 2) {
      const tabs = el("div", "growth-tabs");
      const weightTab = el("button", "growth-tab is-active", "⚖️ Cân nặng");
      weightTab.type = "button";
      const heightTab = el("button", "growth-tab", "📏 Chiều cao");
      heightTab.type = "button";
      const rhythmTab = el("button", "growth-tab", "🍼 Nhịp sinh hoạt");
      rhythmTab.type = "button";
      tabs.appendChild(weightTab);
      tabs.appendChild(heightTab);
      if (rhythmCards.length) tabs.appendChild(rhythmTab);
      gHead.appendChild(tabs);
      growthPanel.appendChild(gHead);

      const svgWrap = el("div", "growth-svg-wrap");
      const detailCard = el("div", "growth-detail-card");
      const rhythmWrap = el("div", "rhythm-grid");
      rhythmWrap.hidden = true;
      rhythmCards.forEach(function (rc) {
        const card = el("div", "rhythm-card");
        card.appendChild(el("div", "rhythm-head", (rc.icon || "✦") + " " + rc.title));
        card.appendChild(el("div", "rhythm-val", rc.value));
        card.appendChild(el("p", "rhythm-detail", rc.detail));
        rhythmWrap.appendChild(card);
      });

      growthPanel.appendChild(svgWrap);
      growthPanel.appendChild(detailCard);
      growthPanel.appendChild(rhythmWrap);

      if (cfg.growthIsReference && cfg.growthReferenceNote) {
        growthPanel.appendChild(el("p", "growth-ref-footnote", "* " + cfg.growthReferenceNote));
      }

      function showDetail(rec, firstRec, metric) {
        const key = metric === "height" ? "heightCm" : "weightKg";
        const unit = metric === "height" ? "cm" : "kg";
        const delta = firstRec && typeof firstRec[key] === "number" ? rec[key] - firstRec[key] : 0;
        detailCard.innerHTML = "";
        const top = el("div", "growth-detail-top");
        top.appendChild(
          el("span", "growth-detail-stat", rec.label + ": " + rec[key] + " " + unit)
        );
        if (delta > 0.05) {
          top.appendChild(
            el("span", "growth-detail-delta", "+" + delta.toFixed(1) + " " + unit + " so với sơ sinh")
          );
        }
        detailCard.appendChild(top);
        if (rec.compare) {
          detailCard.appendChild(el("span", "growth-detail-compare", "✨ " + rec.compare));
        }
        if (rec.note) {
          detailCard.appendChild(el("p", "growth-detail-note", rec.note));
        }
      }

      function renderChart(metric) {
        svgWrap.hidden = false;
        detailCard.hidden = false;
        rhythmWrap.hidden = true;

        const key = metric === "height" ? "heightCm" : "weightKg";
        const valid = records.filter(function (r) { return typeof r[key] === "number" && r[key] > 0; });
        if (valid.length < 2) return;

        const W = 440;
        const H = 205;
        const padX = 36;
        const padTop = 32;
        const padBot = 30;
        const minV = Math.min.apply(null, valid.map(function (r) { return r[key]; })) * 0.9;
        const maxV = Math.max.apply(null, valid.map(function (r) { return r[key]; })) * 1.07;
        const span = Math.max(0.5, maxV - minV);

        const pts = valid.map(function (r, idx) {
          const x = padX + (idx / Math.max(1, valid.length - 1)) * (W - padX * 2);
          const y = H - padBot - ((r[key] - minV) / span) * (H - padTop - padBot);
          return { x: x, y: y, r: r };
        });

        let pathD = "M" + pts[0].x.toFixed(1) + " " + pts[0].y.toFixed(1);
        for (let i = 0; i < pts.length - 1; i += 1) {
          const p0 = pts[i];
          const p1 = pts[i + 1];
          const cx = ((p0.x + p1.x) / 2).toFixed(1);
          pathD += " C" + cx + " " + p0.y.toFixed(1) + ", " + cx + " " + p1.y.toFixed(1) + ", " + p1.x.toFixed(1) + " " + p1.y.toFixed(1);
        }
        const areaD =
          pathD +
          " L" + pts[pts.length - 1].x.toFixed(1) + " " + (H - padBot) +
          " L" + pts[0].x.toFixed(1) + " " + (H - padBot) + " Z";

        const svgNS = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("viewBox", "0 0 " + W + " " + H);
        svg.setAttribute("class", "growth-svg");

        const defs = document.createElementNS(svgNS, "defs");
        const gradId = "growthAreaGrad_" + metric;
        const lg = document.createElementNS(svgNS, "linearGradient");
        lg.setAttribute("id", gradId);
        lg.setAttribute("x1", "0");
        lg.setAttribute("y1", "0");
        lg.setAttribute("x2", "0");
        lg.setAttribute("y2", "1");
        const st1 = document.createElementNS(svgNS, "stop");
        st1.setAttribute("offset", "0%");
        st1.setAttribute("stop-color", "#C69B4B");
        st1.setAttribute("stop-opacity", "0.34");
        const st2 = document.createElementNS(svgNS, "stop");
        st2.setAttribute("offset", "100%");
        st2.setAttribute("stop-color", "#C69B4B");
        st2.setAttribute("stop-opacity", "0.02");
        lg.appendChild(st1);
        lg.appendChild(st2);
        defs.appendChild(lg);
        svg.appendChild(defs);

        for (let g = 0; g < 3; g += 1) {
          const gy = padTop + (g / 2) * (H - padTop - padBot);
          const line = document.createElementNS(svgNS, "line");
          line.setAttribute("x1", String(padX));
          line.setAttribute("x2", String(W - padX));
          line.setAttribute("y1", gy.toFixed(1));
          line.setAttribute("y2", gy.toFixed(1));
          line.setAttribute("stroke", "rgba(198,155,75,0.22)");
          line.setAttribute("stroke-dasharray", "4 4");
          svg.appendChild(line);
        }

        const area = document.createElementNS(svgNS, "path");
        area.setAttribute("d", areaD);
        area.setAttribute("fill", "url(#" + gradId + ")");
        svg.appendChild(area);

        const path = document.createElementNS(svgNS, "path");
        path.setAttribute("d", pathD);
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", "#C69B4B");
        path.setAttribute("stroke-width", "3.4");
        path.setAttribute("stroke-linecap", "round");
        svg.appendChild(path);

        const circles = [];
        pts.forEach(function (p, idx) {
          const isLast = idx === pts.length - 1;
          const valLabel = document.createElementNS(svgNS, "text");
          valLabel.setAttribute("x", p.x.toFixed(1));
          valLabel.setAttribute("y", (p.y - 12).toFixed(1));
          valLabel.setAttribute("text-anchor", "middle");
          valLabel.setAttribute("font-size", "11");
          valLabel.setAttribute("font-weight", "700");
          valLabel.setAttribute("fill", "#1E4635");
          valLabel.textContent = p.r[key] + (metric === "weight" ? "kg" : "cm");
          svg.appendChild(valLabel);

          const c = document.createElementNS(svgNS, "circle");
          c.setAttribute("cx", p.x.toFixed(1));
          c.setAttribute("cy", p.y.toFixed(1));
          c.setAttribute("r", isLast ? "8.5" : "6.8");
          c.setAttribute("fill", isLast ? "#8E2933" : "#1E4635");
          c.setAttribute("stroke", "#FFFDF9");
          c.setAttribute("stroke-width", "2.5");
          c.style.cursor = "pointer";
          c.addEventListener("click", function () {
            circles.forEach(function (ci) {
              ci.setAttribute("r", "6.8");
              ci.setAttribute("fill", "#1E4635");
            });
            c.setAttribute("r", "8.5");
            c.setAttribute("fill", "#8E2933");
            showDetail(p.r, valid[0], metric);
            festiveAudio.playSparkle();
          });
          circles.push(c);
          svg.appendChild(c);

          const txt = document.createElementNS(svgNS, "text");
          txt.setAttribute("x", p.x.toFixed(1));
          txt.setAttribute("y", (H - 8).toString());
          txt.setAttribute("text-anchor", "middle");
          txt.setAttribute("font-size", "11");
          txt.setAttribute("fill", "#5E4B42");
          txt.textContent = p.r.label;
          svg.appendChild(txt);
        });

        svgWrap.innerHTML = "";
        svgWrap.appendChild(svg);
        showDetail(valid[valid.length - 1], valid[0], metric);
      }

      function setActiveTab(activeBtn) {
        [weightTab, heightTab, rhythmTab].forEach(function (b) {
          b.classList.toggle("is-active", b === activeBtn);
        });
      }

      weightTab.addEventListener("click", function () {
        setActiveTab(weightTab);
        renderChart("weight");
      });
      heightTab.addEventListener("click", function () {
        setActiveTab(heightTab);
        renderChart("height");
      });
      rhythmTab.addEventListener("click", function () {
        setActiveTab(rhythmTab);
        svgWrap.hidden = true;
        detailCard.hidden = true;
        rhythmWrap.hidden = false;
        festiveAudio.playSparkle();
      });

      initChartFn = function () {
        if (!chartInitialized) {
          chartInitialized = true;
          renderChart("weight");
        }
      };
    }

    growthBody.appendChild(growthPanel);
    growthToggle.addEventListener("click", function () {
      const willOpen = growthBody.hidden;
      growthBody.hidden = !willOpen;
      growthToggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
      if (willOpen && initChartFn) {
        initChartFn();
      }
      festiveAudio.playSparkle();
    });

    growthSection.appendChild(growthToggle);
    growthSection.appendChild(growthBody);
    accordion.appendChild(growthSection);

    shell.appendChild(accordion);
    wrap.appendChild(shell);
    section.appendChild(wrap);
  }

  /* --------------------------------------------------------------------------
     Nút mũi tên đôi lướt nhanh lên đầu trang (đối diện nút chọn bài hát)
     -------------------------------------------------------------------------- */
  function initBackToTopFab() {
    const btn = document.getElementById("back-to-top-fab");
    if (!btn) return;
    let shown = false;

    function checkScroll() {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const shouldShow = y > 220;
      if (shouldShow !== shown) {
        shown = shouldShow;
        if (shown) {
          btn.hidden = false;
          requestAnimationFrame(function () {
            btn.classList.add("is-visible");
          });
        } else {
          btn.classList.remove("is-visible");
          setTimeout(function () {
            if (!shown) btn.hidden = true;
          }, 280);
        }
      }
    }

    btn.addEventListener("click", function (ev) {
      const pos = getEventCoords(ev, btn);
      spawnSnowBurst(pos.x, pos.y, 12);
      festiveAudio.playSparkle();
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    });

    window.addEventListener("scroll", checkScroll, { passive: true });
    checkScroll();
  }

  /* --------------------------------------------------------------------------
     Mục lục nhảy nhanh 1 chạm (Quick Chapter Dock) & Bộ chọn 4 Mùa + Lắc cầu tuyết
     -------------------------------------------------------------------------- */
  function initQuickToc() {
    const toggle = document.getElementById("toc-toggle");
    const drawer = document.getElementById("toc-drawer");
    const closeBtn = document.getElementById("toc-close");
    const list = document.getElementById("toc-list");
    if (!toggle || !drawer || !list) return;

    const entries = [
      { id: "hero", icon: "✦", label: "Bìa thư mở đầu" },
      { id: "letter", icon: "💌", label: "Lá thư bí mật" },
      { id: "daily-fortune", icon: "☀️", label: "Quẻ năng lượng hôm nay" },
      { id: "milestones", icon: "🏅", label: "Huy hiệu & Lớn khôn" },
      { id: "timeline", icon: "📸", label: "Dòng thời gian ảnh" },
      { id: "videos", icon: "🎬", label: "Thước phim chuyển động" },
      { id: "five-loves", icon: "♥", label: "5 điều bố mẹ yêu" },
      { id: "puzzle", icon: "🧩", label: "Mini-game xếp hình" },
      { id: "wishes", icon: "🎁", label: "Thơm má & Lời chúc" },
      { id: "closing", icon: "🌙", label: "Kết trang & Đếm ngược" },
    ];

    list.innerHTML = "";
    // Nút nổi bật đầu mục lục: Mở Phim Kỷ Niệm 1 chạm
    const cinemaLi = document.createElement("li");
    const cinemaTocBtn = el("button", "toc-item-btn");
    cinemaTocBtn.type = "button";
    cinemaTocBtn.appendChild(el("span", "toc-item-icon", "🎬"));
    cinemaTocBtn.appendChild(el("span", "", "Xem Phim Kỷ Niệm 1 chạm"));
    cinemaTocBtn.addEventListener("click", function () {
      drawer.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      if (typeof window.__openHahaCinema === "function") {
        window.__openHahaCinema();
      }
    });
    cinemaLi.appendChild(cinemaTocBtn);
    list.appendChild(cinemaLi);

    entries.forEach(function (item) {
      const target = document.getElementById(item.id);
      if (!target) return;
      const li = document.createElement("li");
      const btn = el("button", "toc-item-btn");
      btn.type = "button";
      btn.appendChild(el("span", "toc-item-icon", item.icon));
      btn.appendChild(el("span", "", item.label));
      btn.addEventListener("click", function () {
        drawer.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        smoothScrollTo(target);
        festiveAudio.playSparkle();
      });
      li.appendChild(btn);
      list.appendChild(li);
    });

    function setOpen(open) {
      drawer.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    }

    toggle.addEventListener("click", function (ev) {
      ev.stopPropagation();
      setOpen(drawer.hidden);
    });
    if (closeBtn) closeBtn.addEventListener("click", function () { setOpen(false); });
    document.addEventListener("click", function (ev) {
      if (!drawer.hidden && !drawer.contains(ev.target) && ev.target !== toggle) {
        setOpen(false);
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !drawer.hidden) setOpen(false);
    });
  }

  /* --------------------------------------------------------------------------
     HỆ THỐNG TRANG TRÍ 4 MÙA VIỆT NAM + TUYẾT LẮNG MÁI HIÊN + MŨ NOEL LOGO HAHA
     (Tự hỗ trợ lắp ảnh PNG thật từ CONFIG.seasonalAssets khi bố mẹ bổ sung sau!)
     -------------------------------------------------------------------------- */
  const SEASON_META = {
    winter: {
      name: "Mùa Giáng Sinh Tuyết Rơi ❄️",
      shortName: "Giáng Sinh ❄️",
      kicker: "✦ Mùa Giáng Sinh đầu tiên của con ✦",
      themeColor: "#1E4635",
      star: "✦",
      charms: ["⛄", "🎄", "⭐", "🎁"],
      hatSvg:
        '<svg viewBox="0 0 80 66" fill="none" aria-hidden="true">' +
        '<path d="M10 47 C18 20 44 8 66 24 C56 26 52 36 56 46 Z" fill="#C42530" stroke="#8C141E" stroke-width="2"/>' +
        '<path d="M18 39 C26 22 44 15 58 23" stroke="#E5535E" stroke-width="3" stroke-linecap="round" opacity="0.6"/>' +
        '<rect x="6" y="42" width="56" height="14" rx="7" fill="#FFFDF9" stroke="#DCE7EC" stroke-width="1.6"/>' +
        '<circle cx="68" cy="26" r="8.5" fill="#FFFDF9" stroke="#DCE7EC" stroke-width="1.6"/>' +
        "</svg>",
      snowCapSvg:
        '<svg viewBox="0 0 240 30" preserveAspectRatio="none" aria-hidden="true">' +
        '<defs>' +
        '<linearGradient id="logoSnowG" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#FFFFFF"/>' +
        '<stop offset="68%" stop-color="#F6FAFC"/>' +
        '<stop offset="100%" stop-color="#C9DBE8"/>' +
        "</linearGradient>" +
        '<linearGradient id="logoIceG" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#EAF4FA" stop-opacity="0.95"/>' +
        '<stop offset="100%" stop-color="#A8CBE0" stop-opacity="0.35"/>' +
        "</linearGradient>" +
        "</defs>" +
        /* 4 chỏm tuyết bông 3D đắp riêng từng nhịp chữ H - A - H - A kèm nhũ băng nhỏ */
        '<path d="M2 13 C8 3 26 2 38 7 C46 5 54 9 54 14 C50 18 40 16 34 19 C28 15 16 17 8 18 C3 17 1 15 2 13 Z" fill="url(#logoSnowG)"/>' +
        '<path d="M64 13 C72 2 92 1 106 7 C114 9 116 14 112 17 C104 20 96 15 88 19 C78 16 68 18 64 13 Z" fill="url(#logoSnowG)"/>' +
        '<path d="M126 12 C134 2 154 2 166 8 C174 5 182 9 181 14 C176 19 164 16 155 20 C144 16 132 18 126 12 Z" fill="url(#logoSnowG)"/>' +
        '<path d="M190 13 C198 3 216 2 230 8 C238 11 238 16 232 18 C222 20 212 16 204 19 C195 17 188 16 190 13 Z" fill="url(#logoSnowG)"/>' +
        '<path d="M35 17 L37 26 L40 17 Z M90 17 L92 27 L95 17 Z M157 18 L159 28 L162 18 Z M214 17 L216 25 L219 17 Z" fill="url(#logoIceG)"/>' +
        "</svg>",
      roofSvgs: [
        /* Dáng 1: Tuyết dày bồng bềnh thiên trái + rủ băng tinh tế */
        '<svg viewBox="0 0 360 32" preserveAspectRatio="none" aria-hidden="true">' +
        '<defs><linearGradient id="sn3dA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="65%" stop-color="#F7FAFC"/><stop offset="100%" stop-color="#CDDCE6"/></linearGradient>' +
        '<linearGradient id="ic3dA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#EFF7FB" stop-opacity="0.92"/><stop offset="100%" stop-color="#B0CFE0" stop-opacity="0.28"/></linearGradient></defs>' +
        '<path d="M2 15 C14 3 44 1 72 6 C96 2 128 3 152 10 C176 5 212 3 242 9 C272 2 308 3 336 8 C350 10 358 14 356 18 C346 22 328 17 314 21 C296 25 278 18 260 20 C242 23 226 16 206 19 C186 24 166 17 146 21 C124 25 104 18 82 20 C60 24 38 17 18 21 C8 22 0 19 2 15 Z" fill="url(#sn3dA)"/>' +
        '<path d="M18 11 C46 5 74 6 108 9 M176 9 C206 6 240 8 272 9 M300 7 C322 7 340 10 348 13" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.88"/>' +
        '<path d="M78 19 L81 30 L84 19 Z M144 20 L147 29 L150 20 Z M242 19 L245 31 L248 19 Z M312 20 L314 28 L317 20 Z" fill="url(#ic3dA)"/>' +
        "</svg>",
        /* Dáng 2: Tuyết tụ mềm hai bên vai hộp, lõm nhẹ tự nhiên giữa mái */
        '<svg viewBox="0 0 360 32" preserveAspectRatio="none" aria-hidden="true">' +
        '<defs><linearGradient id="sn3dB" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="68%" stop-color="#F6FAFC"/><stop offset="100%" stop-color="#C9D9E5"/></linearGradient>' +
        '<linearGradient id="ic3dB" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ECF5FA" stop-opacity="0.9"/><stop offset="100%" stop-color="#A8C7DA" stop-opacity="0.25"/></linearGradient></defs>' +
        '<path d="M3 16 C18 2 56 0 92 7 C118 12 146 9 178 11 C210 12 242 4 278 3 C312 1 344 5 357 16 C352 22 332 19 316 23 C296 26 276 18 254 20 C230 22 208 16 184 18 C158 21 136 16 112 20 C88 25 62 18 38 22 C20 24 6 21 3 16 Z" fill="url(#sn3dB)"/>' +
        '<path d="M24 9 C54 4 82 6 106 10 M248 8 C282 5 316 6 340 12" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.9"/>' +
        '<path d="M52 20 L55 31 L58 20 Z M182 17 L184 26 L187 17 Z M284 20 L287 30 L290 20 Z" fill="url(#ic3dB)"/>' +
        "</svg>",
        /* Dáng 3: Tuyết gợn nhiều lớp không đều tự nhiên + nhũ băng mịn */
        '<svg viewBox="0 0 360 32" preserveAspectRatio="none" aria-hidden="true">' +
        '<defs><linearGradient id="sn3dC" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="62%" stop-color="#F8FBFE"/><stop offset="100%" stop-color="#CFDDE7"/></linearGradient>' +
        '<linearGradient id="ic3dC" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F0F8FC" stop-opacity="0.9"/><stop offset="100%" stop-color="#AECBDA" stop-opacity="0.26"/></linearGradient></defs>' +
        '<path d="M4 15 C20 5 46 6 68 10 C94 2 132 1 164 8 C196 2 232 5 258 11 C284 4 320 4 344 10 C354 13 358 16 354 19 C340 23 320 18 302 22 C280 25 258 18 236 21 C212 24 190 17 166 21 C140 25 114 17 88 21 C62 24 36 18 14 21 C6 21 1 18 4 15 Z" fill="url(#sn3dC)"/>' +
        '<path d="M98 7 C126 5 152 6 176 9 M284 9 C308 7 330 9 344 13" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.88"/>' +
        '<path d="M116 19 L119 29 L122 19 Z M212 20 L215 31 L218 20 Z M326 19 L328 27 L331 19 Z" fill="url(#ic3dC)"/>' +
        "</svg>",
      ],
    },
    spring: {
      name: "Tết Nguyên Đán · Hoa Đào & Mai Vàng 🌸",
      shortName: "Tết Xuân 🌸",
      kicker: "✦ Tết Nguyên Đán · Xuân An Khang ✦",
      themeColor: "#B32028",
      star: "🌸",
      charms: ["🧧", "🏮", "🌸", "🌼"],
      hatSvg:
        '<svg viewBox="0 0 70 76" fill="none" aria-hidden="true">' +
        '<line x1="35" y1="2" x2="35" y2="14" stroke="#DF9E28" stroke-width="2.5"/>' +
        '<rect x="24" y="13" width="22" height="6" rx="3" fill="#DF9E28"/>' +
        '<ellipse cx="35" cy="37" rx="21" ry="20" fill="#C9202B" stroke="#DF9E28" stroke-width="2"/>' +
        '<path d="M26 18 C22 30 22 44 26 56 M44 18 C48 30 48 44 44 56" stroke="#F4C553" stroke-width="1.4" opacity="0.75"/>' +
        '<rect x="25" y="55" width="20" height="5" rx="2.5" fill="#DF9E28"/>' +
        '<line x1="35" y1="60" x2="35" y2="73" stroke="#E03A3E" stroke-width="3" stroke-linecap="round"/>' +
        "</svg>",
      snowCapSvg: "",
      roofSvg:
        '<svg viewBox="0 0 360 24" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M6 12 Q90 3 180 11 T354 10" stroke="#9C5A3C" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
        '<circle cx="48" cy="9" r="5" fill="#F99BB8"/><circle cx="48" cy="9" r="1.8" fill="#FFD54F"/>' +
        '<circle cx="112" cy="11" r="5.5" fill="#FFD048"/><circle cx="112" cy="11" r="2" fill="#D46B1E"/>' +
        '<circle cx="186" cy="9" r="5.2" fill="#F99BB8"/><circle cx="186" cy="9" r="1.8" fill="#FFD54F"/>' +
        '<circle cx="256" cy="11" r="5.5" fill="#FFD048"/><circle cx="256" cy="11" r="2" fill="#D46B1E"/>' +
        '<circle cx="318" cy="9" r="5" fill="#F99BB8"/><circle cx="318" cy="9" r="1.8" fill="#FFD54F"/>' +
        "</svg>",
    },
    summer: {
      name: "Mùa Hè Rực Rỡ · Quốc Tế Thiếu Nhi ✨",
      shortName: "Mùa Hè 1/6 ☀️",
      kicker: "✦ Mùa Hè Rực Rỡ · Quốc Tế Thiếu Nhi ✦",
      themeColor: "#146E7D",
      star: "☀️",
      charms: ["☀️", "🫧", "🌻", "⛵"],
      hatSvg:
        '<svg viewBox="0 0 72 72" fill="none" aria-hidden="true">' +
        '<circle cx="36" cy="36" r="16" fill="#FFD147" stroke="#E89A1C" stroke-width="2"/>' +
        '<g stroke="#FFD147" stroke-width="3.2" stroke-linecap="round">' +
        '<line x1="36" y1="6" x2="36" y2="14"/><line x1="36" y1="58" x2="36" y2="66"/>' +
        '<line x1="6" y1="36" x2="14" y2="36"/><line x1="58" y1="36" x2="66" y2="36"/>' +
        '<line x1="15" y1="15" x2="21" y2="21"/><line x1="51" y1="51" x2="57" y2="57"/>' +
        '<line x1="57" y1="15" x2="51" y2="21"/><line x1="21" y1="51" x2="15" y2="57"/>' +
        "</g></svg>",
      snowCapSvg: "",
      roofSvg:
        '<svg viewBox="0 0 360 22" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M0 12 Q45 2 90 11 T180 11 T270 11 T360 11" stroke="#7AD6E4" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.72"/>' +
        '<circle cx="90" cy="8" r="3" fill="#FFD147"/><circle cx="270" cy="8" r="3" fill="#FFD147"/>' +
        "</svg>",
    },
    autumn: {
      name: "Tết Trung Thu · Đêm Hội Trăng Rằm 🏮",
      shortName: "Trung Thu 🏮",
      kicker: "✦ Đêm Hội Trăng Rằm · Trung Thu ✦",
      themeColor: "#4C2761",
      star: "🌕",
      charms: ["🏮", "🌕", "🐇", "⭐"],
      stampTitle: "Chạm đèn lồng đêm rằm để nhận lời chúc Trung Thu",
      stampToast: "🏮 Đêm Trung Thu trăng tròn ấm áp — chúc Haha phá cỗ thật vui! ♥",
      stampSvg:
        '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
        '<circle cx="24" cy="24" r="16" fill="#FFE082" stroke="#D46C1E" stroke-width="2"/>' +
        '<path d="M24 11 L27 19 L35 20 L29 25 L31 33 L24 29 L17 33 L19 25 L13 20 L21 19 Z" fill="#D46C1E"/>' +
        "</svg>",
      hatSvg:
        '<svg viewBox="0 0 72 72" fill="none" aria-hidden="true">' +
        '<circle cx="36" cy="36" r="22" fill="#FFE082" stroke="#E09E32" stroke-width="2"/>' +
        '<circle cx="44" cy="30" r="16" fill="#4E2B61" opacity="0.22"/>' +
        '<path d="M22 22 L24 27 L29 29 L24 31 L22 36 L20 31 L15 29 L20 27 Z" fill="#FFFDF4"/>' +
        "</svg>",
      snowCapSvg: "",
      roofSvg:
        '<svg viewBox="0 0 360 22" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M4 7 Q90 19 180 7 T356 7" stroke="#E09E32" stroke-width="1.8" fill="none" stroke-dasharray="5 4"/>' +
        '<circle cx="62" cy="13" r="4.5" fill="#E8742C"/><circle cx="180" cy="9" r="5" fill="#FFE082"/><circle cx="298" cy="13" r="4.5" fill="#E8742C"/>' +
        "</svg>",
    },
    liberation: {
      name: "Giải Phóng Miền Nam & 1/5 (30/4 · 1/5) 🇻🇳",
      shortName: "Đại Lễ 30/4 · 1/5 🇻🇳",
      kicker: "✦ Mừng Đại Lễ 30/4 & 1/5 Việt Nam ✦",
      themeColor: "#BD1E24",
      star: "★",
      charms: ["⭐", "🇻🇳", "🕊️", "✨"],
      stampTitle: "Chạm ngôi sao vàng để chúc mừng đại lễ 30/4 · 1/5",
      stampToast: "★ Mừng đại lễ 30/4 & 1/5! Chúc Haha lớn lên trong bình yên & tự hào Việt Nam ♥",
      stampSvg:
        '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
        '<circle cx="24" cy="24" r="18" fill="#BD1E24" stroke="#FFE06B" stroke-width="2"/>' +
        '<path d="M24 11 L27.6 19.6 L37 20.4 L29.8 26.4 L32 35.6 L24 30.6 L16 35.6 L18.2 26.4 L11 20.4 L20.4 19.6 Z" fill="#FFE06B"/>' +
        "</svg>",
      hatSvg:
        '<svg viewBox="0 0 72 72" fill="none" aria-hidden="true">' +
        '<circle cx="36" cy="36" r="24" fill="#BD1E24" stroke="#FFE06B" stroke-width="2.4"/>' +
        '<path d="M36 16 L41 29 L55 30 L44 39 L47.5 53 L36 45.5 L24.5 53 L28 39 L17 30 L31 29 Z" fill="#FFE06B"/>' +
        "</svg>",
      snowCapSvg: "",
      roofSvg:
        '<svg viewBox="0 0 360 22" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M6 10 Q90 3 180 10 T354 10" stroke="#BD1E24" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
        '<path d="M66 5 L68 10 L73 10.5 L69 13.5 L70 18 L66 15.5 L62 18 L63 13.5 L59 10.5 L64 10 Z" fill="#E6AD26"/>' +
        '<path d="M180 4 L182 9 L187 9.5 L183 12.5 L184 17 L180 14.5 L176 17 L177 12.5 L173 9.5 L178 9 Z" fill="#E6AD26"/>' +
        '<path d="M294 5 L296 10 L301 10.5 L297 13.5 L298 18 L294 15.5 L290 18 L291 13.5 L287 10.5 L292 10 Z" fill="#E6AD26"/>' +
        "</svg>",
    },
    national: {
      name: "Quốc Khánh Việt Nam (2/9) 🇻🇳",
      shortName: "Quốc Khánh 2/9 🇻🇳",
      kicker: "✦ Mừng Quốc Khánh 2/9 Việt Nam ✦",
      themeColor: "#BD1E24",
      star: "★",
      charms: ["🇻🇳", "⭐", "🎆", "✨"],
      stampTitle: "Chạm ngôi sao vàng mừng Quốc Khánh 2/9",
      stampToast: "🇻🇳 Mừng Tết Độc Lập 2/9! Chúc gia đình mình & bé Haha luôn bình an, hạnh phúc ♥",
      stampSvg:
        '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
        '<circle cx="24" cy="24" r="18" fill="#BD1E24" stroke="#FFE06B" stroke-width="2"/>' +
        '<path d="M24 11 L27.6 19.6 L37 20.4 L29.8 26.4 L32 35.6 L24 30.6 L16 35.6 L18.2 26.4 L11 20.4 L20.4 19.6 Z" fill="#FFE06B"/>' +
        "</svg>",
      hatSvg:
        '<svg viewBox="0 0 72 72" fill="none" aria-hidden="true">' +
        '<circle cx="36" cy="36" r="24" fill="#BD1E24" stroke="#FFE06B" stroke-width="2.4"/>' +
        '<path d="M36 16 L41 29 L55 30 L44 39 L47.5 53 L36 45.5 L24.5 53 L28 39 L17 30 L31 29 Z" fill="#FFE06B"/>' +
        "</svg>",
      snowCapSvg: "",
      roofSvg:
        '<svg viewBox="0 0 360 22" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M6 10 Q90 3 180 10 T354 10" stroke="#BD1E24" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
        '<path d="M66 5 L68 10 L73 10.5 L69 13.5 L70 18 L66 15.5 L62 18 L63 13.5 L59 10.5 L64 10 Z" fill="#E6AD26"/>' +
        '<path d="M180 4 L182 9 L187 9.5 L183 12.5 L184 17 L180 14.5 L176 17 L177 12.5 L173 9.5 L178 9 Z" fill="#E6AD26"/>' +
        '<path d="M294 5 L296 10 L301 10.5 L297 13.5 L298 18 L294 15.5 L290 18 L291 13.5 L287 10.5 L292 10 Z" fill="#E6AD26"/>' +
        "</svg>",
    },
    gratitude: {
      name: "Ngày Thương Binh Liệt Sĩ (27/7) 🕯️",
      shortName: "Tri Ân 27/7 🕯️",
      kicker: "✦ Tri Ân Ngày 27/7 · Nhớ Nguồn ✦",
      themeColor: "#4A3748",
      star: "🪷",
      charms: ["🪷", "🕯️", "✨", "🌿"],
      stampTitle: "Chạm hoa sen tri ân ngày 27/7",
      stampToast: "🪷 Trân trọng ghi nhớ công ơn thế hệ đi trước — mong thế hệ của Haha luôn bình an ♥",
      stampSvg:
        '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
        '<path d="M24 10 C29 18 29 27 24 34 C19 27 19 18 24 10 Z" fill="#E598A8" stroke="#A65466" stroke-width="1.4"/>' +
        '<path d="M24 34 C16 30 11 23 12 16 C18 18 22 25 24 34 Z" fill="#F2B8C6" stroke="#A65466" stroke-width="1.3"/>' +
        '<path d="M24 34 C32 30 37 23 36 16 C30 18 26 25 24 34 Z" fill="#F2B8C6" stroke="#A65466" stroke-width="1.3"/>' +
        '<ellipse cx="24" cy="36" rx="11" ry="3.5" fill="#6F9A7C"/>' +
        "</svg>",
      hatSvg:
        '<svg viewBox="0 0 72 72" fill="none" aria-hidden="true">' +
        '<path d="M36 14 C44 26 44 40 36 52 C28 40 28 26 36 14 Z" fill="#E89CB0" stroke="#9E4F64" stroke-width="1.8"/>' +
        '<path d="M36 52 C23 46 15 35 16 24 C26 28 32 39 36 52 Z" fill="#F4C2CF" stroke="#9E4F64" stroke-width="1.6"/>' +
        '<path d="M36 52 C49 46 57 35 56 24 C46 28 40 39 36 52 Z" fill="#F4C2CF" stroke="#9E4F64" stroke-width="1.6"/>' +
        '<ellipse cx="36" cy="54" rx="18" ry="5" fill="#6D9B7E"/>' +
        "</svg>",
      snowCapSvg: "",
      roofSvg:
        '<svg viewBox="0 0 360 20" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M12 11 Q180 4 348 11" stroke="#C99A4E" stroke-width="1.6" fill="none" opacity="0.72"/>' +
        '<circle cx="180" cy="8" r="4.5" fill="#E89CB0"/>' +
        "</svg>",
    },
    culture: {
      name: "Ngày Di Sản Văn Hóa Việt Nam (23/11) 🏛️",
      shortName: "Di Sản 23/11 🏛️",
      kicker: "✦ Di Sản Văn Hóa Việt Nam 23/11 ✦",
      themeColor: "#5E3A1C",
      star: "✦",
      charms: ["🏛️", "🪷", "🎋", "✦"],
      stampTitle: "Chạm mặt trời trống đồng chào mừng ngày Di Sản Văn Hóa 23/11",
      stampToast: "🏛️ Chào mừng Ngày Di Sản Văn Hóa Việt Nam 23/11 — gửi nét đẹp cội nguồn tới bé Haha ✦",
      stampSvg:
        '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
        '<circle cx="24" cy="24" r="17" fill="#5E3A1C" stroke="#F0CB78" stroke-width="2"/>' +
        '<circle cx="24" cy="24" r="11" fill="none" stroke="#F0CB78" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '<circle cx="24" cy="24" r="5" fill="#F0CB78"/>' +
        '<g stroke="#F0CB78" stroke-width="1.6" stroke-linecap="round">' +
        '<line x1="24" y1="9" x2="24" y2="15"/><line x1="24" y1="33" x2="24" y2="39"/>' +
        '<line x1="9" y1="24" x2="15" y2="24"/><line x1="33" y1="24" x2="39" y2="24"/>' +
        "</g></svg>",
      hatSvg:
        '<svg viewBox="0 0 72 72" fill="none" aria-hidden="true">' +
        '<circle cx="36" cy="36" r="24" fill="#5E3A1C" stroke="#F0CB78" stroke-width="2.4"/>' +
        '<circle cx="36" cy="36" r="15" fill="none" stroke="#F0CB78" stroke-width="1.4" stroke-dasharray="4 3"/>' +
        '<circle cx="36" cy="36" r="7" fill="#F0CB78"/>' +
        '<g stroke="#F0CB78" stroke-width="2" stroke-linecap="round">' +
        '<line x1="36" y1="15" x2="36" y2="23"/><line x1="36" y1="49" x2="36" y2="57"/>' +
        '<line x1="15" y1="36" x2="23" y2="36"/><line x1="49" y1="36" x2="57" y2="36"/>' +
        "</g></svg>",
      snowCapSvg: "",
      roofSvg:
        '<svg viewBox="0 0 360 22" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M8 10 L352 10" stroke="#C9912E" stroke-width="1.6" stroke-dasharray="6 4"/>' +
        '<circle cx="72" cy="10" r="4" fill="#C9912E"/><circle cx="180" cy="10" r="5" fill="#1E6B5C" stroke="#F0CB78" stroke-width="1.4"/><circle cx="288" cy="10" r="4" fill="#C9912E"/>' +
        "</svg>",
    },
  };

  // Gắn thêm con dấu thư riêng cho Tết Xuân & Mùa Hè
  SEASON_META.spring.stampTitle = "Chạm đèn lồng Tết để nhận lời chúc năm mới";
  SEASON_META.spring.stampToast = "🌸 Chúc Mừng Năm Mới! Chúc Haha & gia đình an khang thịnh vượng ♥";
  SEASON_META.spring.stampSvg =
    '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
    '<ellipse cx="24" cy="24" rx="14" ry="13" fill="#C9202B" stroke="#FFD96E" stroke-width="2"/>' +
    '<rect x="17" y="9" width="14" height="4" rx="2" fill="#FFD96E"/>' +
    '<rect x="18" y="35" width="12" height="4" rx="2" fill="#FFD96E"/>' +
    '<line x1="24" y1="39" x2="24" y2="46" stroke="#C9202B" stroke-width="2.5" stroke-linecap="round"/>' +
    "</svg>";
  SEASON_META.summer.stampTitle = "Chạm mặt trời nhỏ để nhận năng lượng mùa hè";
  SEASON_META.summer.stampToast = "☀️ Mùa hè tươi sáng — chúc bé Haha luôn rạng rỡ và tràn đầy năng lượng ♥";
  SEASON_META.summer.stampSvg =
    '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
    '<circle cx="24" cy="24" r="10" fill="#FFD147" stroke="#E88E1E" stroke-width="2"/>' +
    '<g stroke="#E88E1E" stroke-width="2.4" stroke-linecap="round">' +
    '<line x1="24" y1="6" x2="24" y2="11"/><line x1="24" y1="37" x2="24" y2="42"/>' +
    '<line x1="6" y1="24" x2="11" y2="24"/><line x1="37" y1="24" x2="42" y2="24"/>' +
    '<line x1="11" y1="11" x2="15" y2="15"/><line x1="33" y1="33" x2="37" y2="37"/>' +
    '<line x1="37" y1="11" x2="33" y2="15"/><line x1="15" y1="33" x2="11" y2="37"/>' +
    "</g></svg>";

  let activeSeasonMode = "auto";

  function resolveSeasonName(mode) {
    if (mode && mode !== "auto" && SEASON_META[mode]) return mode;
    const now = new Date();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    if ((m === 4 && d >= 26) || (m === 5 && d <= 3)) return "liberation";
    if (m === 7 && d >= 25 && d <= 28) return "gratitude";
    if ((m === 8 && d >= 28) || (m === 9 && d <= 4)) return "national";
    if (m === 11 && d >= 18 && d <= 25) return "culture";
    if ((m === 11 && d >= 26) || m === 12 || (m === 1 && d <= 10)) return "winter";
    if ((m === 1 && d > 10) || m === 2 || m === 3) return "spring";
    if (m >= 4 && m <= 7) return "summer";
    return "autumn";
  }

  function renderSeasonalDecorations(seasonKey) {
    const meta = SEASON_META[seasonKey] || SEASON_META.winter;
    const customAssets =
      typeof CONFIG !== "undefined" && CONFIG.seasonalAssets && CONFIG.seasonalAssets[seasonKey]
        ? CONFIG.seasonalAssets[seasonKey]
        : {};

    // 1. Gắn mũ Noel / đèn lồng + tuyết đọng + ngôi sao trực tiếp lên chữ HAHA đầu trang
    const logoWrap = document.querySelector(".hero-name-logo-wrap");
    if (logoWrap) {
      let hatEl = logoWrap.querySelector(".logo-seasonal-hat");
      if (!hatEl) {
        hatEl = el("span", "logo-seasonal-hat");
        hatEl.setAttribute("aria-hidden", "true");
        logoWrap.appendChild(hatEl);
      }
      if (customAssets.logoHat) {
        hatEl.innerHTML = '<img src="' + customAssets.logoHat + '" alt="" decoding="async">';
      } else {
        hatEl.innerHTML = meta.hatSvg;
      }

      let snowCap = logoWrap.querySelector(".logo-snow-cap");
      if (!snowCap) {
        snowCap = el("span", "logo-snow-cap");
        snowCap.setAttribute("aria-hidden", "true");
        logoWrap.appendChild(snowCap);
      }
      snowCap.innerHTML = meta.snowCapSvg || "";

      let starEl = logoWrap.querySelector(".logo-seasonal-star");
      if (!starEl) {
        starEl = el("span", "logo-seasonal-star");
        starEl.setAttribute("aria-hidden", "true");
        logoWrap.appendChild(starEl);
      }
      starEl.textContent = meta.star || "✦";
    }

    // 2. Xóa mọi dải tuyết cũ trong hộp con .chapter (tránh vướng bên trong khung)
    document.querySelectorAll(".chapter > .seasonal-roof-eave, .chapter > .seasonal-corner-charm").forEach(function (n) {
      n.remove();
    });

    // 3. Phủ tuyết 3D đa dạng dáng (hoặc hoa đào/sóng nắng/đèn lồng) CHỈ trên mép trên các hộp lớn bên ngoài
    const roofTargets = document.querySelectorAll(
      ".hero-inner, .section-header, .puzzle-card, .closing-card"
    );
    roofTargets.forEach(function (card, idx) {
      let eave = card.querySelector(":scope > .seasonal-roof-eave");
      if (!eave) {
        eave = el("div", "seasonal-roof-eave");
        eave.setAttribute("aria-hidden", "true");
        card.appendChild(eave);
      }
      if (Array.isArray(meta.roofSvgs) && meta.roofSvgs.length) {
        eave.innerHTML = meta.roofSvgs[idx % meta.roofSvgs.length];
      } else {
        eave.innerHTML = meta.roofSvg || "";
      }

      // Gài thêm nhân vật/đồ trang trí nhỏ (Người tuyết, Cây thông, Quà, Lì xì, Đèn lồng...) ở góc hộp tiêu biểu
      if (card.classList.contains("hero-inner") || card.classList.contains("puzzle-card") || card.classList.contains("closing-card")) {
        let charm = card.querySelector(":scope > .seasonal-corner-charm");
        if (!charm) {
          charm = el("span", "seasonal-corner-charm" + (card.classList.contains("closing-card") ? " is-left" : ""));
          charm.setAttribute("aria-hidden", "true");
          card.appendChild(charm);
        }
        if (Array.isArray(customAssets.cornerCharms) && customAssets.cornerCharms.length) {
          const charmSrc = customAssets.cornerCharms[idx % customAssets.cornerCharms.length];
          charm.innerHTML = '<img src="' + charmSrc + '" alt="" decoding="async">';
        } else if (customAssets.cornerCharm) {
          charm.innerHTML = '<img src="' + customAssets.cornerCharm + '" alt="" decoding="async">';
        } else {
          charm.textContent = meta.charms[idx % meta.charms.length];
        }
      }
    });
    // 4. Đổi biểu tượng con dấu lá thư sang ảnh 3D tách nền Nano Banana tương ứng từng dịp lễ
    const stampBtn = document.querySelector("#letter .letter-stamp");
    if (stampBtn) {
      if (customAssets.stampImg) {
        stampBtn.innerHTML =
          '<img src="' +
          customAssets.stampImg +
          '" alt="' +
          (meta.shortName || "Biểu tượng ngày lễ") +
          '" class="letter-bell-img" loading="lazy" decoding="async">';
        stampBtn.setAttribute(
          "title",
          seasonKey === "winter"
            ? "Bấm chiếc chuông để nhận bất ngờ Giáng Sinh"
            : meta.stampTitle || "Chạm biểu tượng ngày lễ"
        );
      } else if (seasonKey === "winter" || !meta.stampSvg) {
        stampBtn.innerHTML =
          '<img src="assets/photos/letter-bell.png" alt="Chuông Giáng Sinh" class="letter-bell-img" loading="lazy" decoding="async">';
        stampBtn.setAttribute("title", "Bấm chiếc chuông để nhận bất ngờ Giáng Sinh");
      } else {
        stampBtn.innerHTML = meta.stampSvg;
        stampBtn.setAttribute("title", meta.stampTitle || "Chạm biểu tượng ngày lễ");
      }
    }
  }

  /* --------------------------------------------------------------------------
     KHO CÂU CHUYỆN, QUẺ NĂNG LƯỢNG, GỢI Ý & LỜI CHÚC RIÊNG THEO TỪNG CHỦ ĐỀ LỄ HỘI
     -------------------------------------------------------------------------- */
  const SEASON_STORY = {
    winter: {
      fortuneTitle: "Rút 1 quẻ năng lượng từ Haha",
      fortuneSubtitle: "Dùng ngón tay cào nhẹ lớp nhũ vàng (hoặc bấm nút) để xem hôm nay Haha nhắn gì nhé!",
      fortuneFoilTitle: "✦ Quẻ Năng Lượng Giáng Sinh ✦",
      foilFont: "'Playfair Display', Georgia, serif",
      kissPrompt: "Gửi một cái thơm má ấm áp mùa Giáng Sinh tới Haha nhé!",
      giftTag: "✦ Món Quà Giáng Sinh Yêu Thương ✦",
      giftMsg: "Chúc chàng trai nhỏ của cả nhà luôn mạnh khỏe, hay cười, ăn ngoan chóng lớn trong mùa Giáng Sinh đầu tiên thật ấm áp nhé! ♥",
      giftToast: "Ho Ho Ho! Chúc mừng Haha tròn 5 tháng tuổi & Giáng Sinh ấm áp! ✦",
      magicToast: "Ho Ho Ho! Chúc Haha ngập tràn yêu thương và tiếng cười ấm áp ✦",
      tickerBonus: "❄️ Chạm đúp màn hình để tung tuyết & phép màu Giáng Sinh cùng bé Haha nhé",
      letterParagraphs: null, // Giữ nguyên nội dung gốc trong CONFIG.letter.paragraphs
      fortuneCards: null,
    },
    spring: {
      fortuneTitle: "Rút 1 quẻ Lì Xì Khai Xuân từ Haha",
      fortuneSubtitle: "Cào nhẹ lớp nhũ đỏ son đầu năm để nhận lộc xuân & lời chúc an khang từ bé Haha nhé!",
      fortuneFoilTitle: "✦ Quẻ Lì Xì Khai Xuân ✦",
      foilFont: "'Dancing Script', 'Playfair Display', cursive",
      kissPrompt: "Gửi một nụ hôn lì xì đầu xuân tới má bánh bao của Haha nhé!",
      giftTag: "🧧 Lộc Xuân Yêu Thương Đầu Năm 🧧",
      giftMsg: "Chúc Mừng Năm Mới! Chúc ông bà mạnh khỏe trường thọ, bố mẹ vạn sự như ý và bé Haha ăn ngon chóng lớn, nhận đầy bao lì xì yêu thương! 🌸",
      giftToast: "🧧 Chúc Mừng Năm Mới! Gửi trọn lộc xuân & tiếng cười tới bé Haha! 🌸",
      magicToast: "🌸 Chúc Mừng Năm Mới! Chúc Haha hay ăn chóng lớn, nhận thật nhiều lì xì & bình an ♥",
      tickerBonus: "🧧 Chúc Mừng Năm Mới — chạm đúp màn hình để tung bao lì xì, hoa đào & hoa mai cùng bé Haha",
      letterParagraphs: [
        "Mới ngày nào con còn bé xíu trong vòng tay bố mẹ, vậy mà hôm nay cả nhà đã cùng con đón không khí rộn ràng hoa đào hoa mai của mùa Xuân đầu tiên rồi. Mỗi ngày trôi qua bên con đều đầy ắp tiếng cười giòn tan và bao điều mới mẻ.",
        "Bố mẹ làm trang nhỏ này để lưu lại những khoảnh khắc ngọt ngào nhất từ ngày đầu con chào đời, để dịp Tết sum vầy ông bà và cả nhà có thể mở điện thoại ra ngắm con bất cứ lúc nào.",
        "Cảm ơn con đã mang mùa xuân rực rỡ nhất đến với gia đình mình. Bước sang năm mới, chúc chàng trai nhỏ của bố mẹ luôn mạnh khỏe, ăn ngoan, ngủ yên, nhận đầy bao lì xì yêu thương và khôn lớn thật bình an nhé!",
      ],
      fortuneCards: [
        { tag: "🧧 Quẻ Lì Xì Đại Cát · Khai Xuân", message: "Chúc ông bà năm mới thật nhiều sức khỏe, vui vẻ mỗi ngày để dẫn Haha đi chơi xuân thật nhiều nhé!", luck: "Tài lộc: Rộn ràng · Sức khỏe: An khang" },
        { tag: "🌸 Quẻ Hoa Đào Nở Rộ · Sum Vầy", message: "Năm mới ngập tràn tiếng cười giòn tan như Haha, gia đình lúc nào cũng quây quần ấm áp bên mâm cơm Tết!", luck: "Sum vầy: 100% · Hạnh phúc: Đong đầy" },
        { tag: "🌼 Quẻ Mai Vàng Phát Lộc · Hanh Thông", message: "Mọi kế hoạch năm nay của bố mẹ và cô chú đều nở rộ rực rỡ như cành mai vàng ngày mùng Một nhé ạ!", luck: "Công việc: Thuận buồm · May mắn: Tràn đầy" },
        { tag: "🏮 Quẻ Đèn Lồng Ấm Áp · Bình An", message: "Haha chúc cả nhà một năm mới bình an từng phút giây, sáng thức dậy là thấy niềm vui gõ cửa!", luck: "Bình an: Trọn năm · Niềm vui: Bất tận" },
        { tag: "🍊 Quẻ Xuân Phơi Phới · Tươi Trẻ", message: "Cứ cười tươi hết cỡ như Haha là năm mới tự nhiên trẻ ra mười tuổi và đón toàn điều ngọt ngào luôn ạ!", luck: "Tươi trẻ: 100% · Năng lượng: Mùa xuân" },
        { tag: "🎊 Quẻ Lộc Trời Cho · Như Ý", message: "Vạn sự hanh thông, tiền vào như nước, lì xì đầy tay và má bánh bao của Haha luôn sẵn sàng chờ cả nhà thơm!", luck: "Như ý: Tuyệt đối · Lộc xuân: Ngập tràn" },
      ],
    },
    liberation: {
      fortuneTitle: "Rút 1 quẻ Tự Hào & Hân Hoan 30/4",
      fortuneSubtitle: "Cào nhẹ lớp nhũ sao vàng để nhận năng lượng rạng rỡ cho kỳ nghỉ đại lễ 30/4 · 1/5 nhé!",
      fortuneFoilTitle: "★ Quẻ Rạng Rỡ Đại Lễ 30/4 ★",
      foilFont: "'Merriweather', Georgia, serif",
      kissPrompt: "Gửi một cái thơm má rộn ràng ngày hội non sông tới Haha nhé!",
      giftTag: "★ Quà Tặng Mừng Đại Lễ 30/4 · 1/5 ★",
      giftMsg: "Mừng ngày đất nước thống nhất bình yên! Chúc Haha lớn lên thật khỏe mạnh, tự tin và luôn tự hào về quê hương Việt Nam tươi đẹp! 🇻🇳",
      giftToast: "★ Mừng Đại Lễ 30/4 · 1/5! Chúc Haha lớn khôn trong bình yên & niềm vui! 🇻🇳",
      magicToast: "★ Mừng Đại Lễ 30/4 & 1/5! Chúc Haha & gia đình tràn ngập hân hoan, tự hào ♥",
      tickerBonus: "🇻🇳 Mừng Đại Lễ 30/4 & 1/5 — chạm đúp màn hình để tung sao vàng & dải cờ rực rỡ",
      letterParagraphs: [
        "Mới ngày nào con còn bé xíu trong vòng tay bố mẹ, vậy mà hôm nay con đã lớn khôn thêm thật nhiều giữa những ngày tháng Tư rực rỡ nắng vàng và cờ hoa yên bình. Mỗi ngày bên con đều đầy ắp tiếng cười và những điều mới mẻ.",
        "Bố mẹ làm trang nhỏ này để lưu lại từng khoảnh khắc đáng nhớ từ ngày đầu tiên của con, cũng để trong kỳ nghỉ lễ sum họp 30/4 · 1/5, ông bà và cả nhà có thể mở ra ngắm con bất cứ lúc nào.",
        "Cảm ơn con đã đến bên gia đình mình. Chúc chàng trai nhỏ của bố mẹ luôn mạnh khỏe, ăn ngoan, ngủ yên và lớn lên thật tự tin, bình an dưới bầu trời hòa bình tươi đẹp của Việt Nam.",
      ],
      fortuneCards: [
        { tag: "🇻🇳 Quẻ Hòa Bình · Rạng Rỡ", message: "Chúc cả nhà kỳ nghỉ lễ 30/4 · 1/5 thật thảnh thơi, bình yên và có thêm thật nhiều bức ảnh đẹp bên bé Haha!", luck: "Bình yên: 100% · Niềm vui: Hân hoan" },
        { tag: "★ Quẻ Sao Vàng · Tự Hào", message: "Hôm nay tinh thần phơi phới rực rỡ như lá cờ đỏ sao vàng tung bay trong nắng sớm tháng Tư luôn nhé cả nhà!", luck: "Tự hào: Trọn vẹn · Năng lượng: Rực sáng" },
        { tag: "🕊️ Quẻ Cánh Chim Hòa Bình · An Vui", message: "Cảm ơn bầu trời bình yên để Haha lớn khôn từng ngày trong vòng tay ấm áp của ông bà và bố mẹ ♥", luck: "An lành: Đong đầy · Gia đạo: Êm ấm" },
        { tag: "☀️ Quẻ Kỳ Nghỉ Vàng · Sum Họp", message: "Dù đi du lịch hay quây quần tại nhà, chỉ cần có cả nhà bên nhau ngắm Haha cười là kỳ nghỉ tuyệt vời nhất!", luck: "Sum họp: Tuyệt đối · Hạnh phúc: Ngập tràn" },
        { tag: "🌼 Quẻ Lao Động Hăng Say · Thành Công", message: "Mừng ngày Quốc tế Lao động 1/5 — chúc bố mẹ và cô chú luôn nhiều sức khỏe, nghỉ lễ thật đã rồi gặt hái thật nhiều thành công!", luck: "Thịnh vượng: 100% · Thư thái: Cả ngày" },
        { tag: "✨ Quẻ Nắng Tháng Tư · Tươi Mới", message: "Bật một bản nhạc thật vui, hít thở nắng sớm và nhận từ Haha một cái ôm nạp đầy năng lượng tích cực nhé!", luck: "Tích cực: Vô cực · Tiếng cười: Giòn tan" },
      ],
    },
    summer: {
      fortuneTitle: "Rút 1 quẻ Nắng Hè Thiếu Nhi từ Haha",
      fortuneSubtitle: "Cào lớp nhũ xanh biển để đón bong bóng cầu vồng và thông điệp đáng yêu ngày 1/6 từ Haha nha!",
      fortuneFoilTitle: "☀️ Quẻ Nắng Vàng Tuổi Thơ ☀️",
      foilFont: "'Baloo 2', 'Be Vietnam Pro', sans-serif",
      kissPrompt: "Gửi một cái thơm má mát lành mùa hè tới bạn nhỏ Haha nhé!",
      giftTag: "🎈 Món Quà Quốc Tế Thiếu Nhi 1/6 🎈",
      giftMsg: "Chúc bé Haha mùa hè đầu tiên thật mát lành, hay cười giòn tan, khám phá thêm bao nhiêu điều kỳ diệu của tuổi thơ nhé! ☀️",
      giftToast: "☀️ Chúc mừng Quốc Tế Thiếu Nhi 1/6! Chúc bạn nhỏ Haha tuổi thơ rực rỡ! 🫧",
      magicToast: "🫧 Mùa hè rực rỡ & 1/6 vui tươi — chúc bé Haha luôn hồn nhiên, cười thật giòn tan! ♥",
      tickerBonus: "🫧 Chào Mùa Hè & 1/6 — chạm đúp màn hình để thả bong bóng cầu vồng & chong chóng cùng Haha",
      letterParagraphs: [
        "Mới ngày nào con còn bé xíu trong vòng tay bố mẹ, vậy mà hôm nay con đã chào đón nắng hè trong trẻo và ngày Quốc tế Thiếu nhi 1/6 thật rộn ràng rồi. Mỗi ngày bên con đều đầy ắp tiếng cười giòn tan và bao khám phá mới mẻ.",
        "Bố mẹ làm trang nhỏ này để gom góp từng bức ảnh hồn nhiên nhất của tuổi thơ con, cũng để ông bà và cả nhà luôn có thể mở điện thoại ra ngắm nụ cười tỏa nắng của con bất cứ lúc nào.",
        "Cảm ơn con đã đến bên gia đình mình. Chúc em bé mùa hè của bố mẹ luôn mạnh khỏe, ăn ngoan, ngủ yên và lớn lên với một tuổi thơ rực rỡ sắc màu trong vòng tay yêu thương của cả nhà.",
      ],
      fortuneCards: [
        { tag: "🫧 Quẻ Bong Bóng · Vui Nhộn", message: "Chúc người mở thẻ hôm nay giữ mãi tâm hồn trong trẻo, vui tươi như trẻ thơ — cười giòn tan cùng Haha nhé!", luck: "Vui tươi: 100% · Nhẹ nhàng: Như bong bóng" },
        { tag: "☀️ Quẻ Nắng Vàng · Rực Rỡ", message: "Nắng hè rực rỡ ngoài kia cũng không sáng bằng nụ cười tít mắt của bé Haha mỗi sáng đâu ạ!", luck: "Rạng rỡ: Tuyệt đối · Năng lượng: 200%" },
        { tag: "🌻 Quẻ Hướng Dương · Tích Cực", message: "Luôn hướng về phía ánh sáng như bông hoa hướng dương nhỏ — hôm nay chắc chắn sẽ có một niềm vui mát lạnh tìm tới bạn!", luck: "Tích cực: Tràn đầy · May mắn: Nở rộ" },
        { tag: "🎈 Quẻ Tuổi Thơ · Ngọt Ngào", message: "Mừng Quốc tế Thiếu nhi 1/6 — dù lớn bao nhiêu tuổi, hôm nay hãy tự thưởng cho mình một ly kem mát hoặc trà trái cây ngon nha!", luck: "Ngọt ngào: 100% · Thư giãn: Mát lành" },
        { tag: "⛵ Quẻ Gió Biển · Phơi Phới", message: "Mọi lo âu cứ để gió biển mùa hè thổi bay hết đi nhé — giữ lại tiếng cười và những phút giây an nhiên bên gia đình!", luck: "Thảnh thơi: 100% · Tâm trạng: Phơi phới" },
        { tag: "🌈 Quẻ Cầu Vồng · Diệu Kỳ", message: "Sau cơn mưa rào mùa hè luôn có cầu vồng bảy sắc — chúc bạn hôm nay gặp thật nhiều điều diệu kỳ dễ thương!", luck: "Diệu kỳ: Rực rỡ · Niềm vui: Bất ngờ" },
      ],
    },
    gratitude: {
      fortuneTitle: "Rút 1 quẻ Bình An & Tri Ân 27/7",
      fortuneSubtitle: "Chạm nhẹ lớp nhũ sen hồng để gửi gắm lòng biết ơn và đón nhận lời chúc bình an sâu lắng.",
      fortuneFoilTitle: "🪷 Quẻ Sen Hồng Bình An 🪷",
      foilFont: "'Merriweather', Georgia, serif",
      kissPrompt: "Gửi một cái ôm dịu dàng và lời cầu chúc bình an tới Haha nhé!",
      giftTag: "🪷 Quà Tặng Bình An · Tri Ân 27/7 🪷",
      giftMsg: "Uống nước nhớ nguồn — trân trọng sự bình yên hôm nay để thế hệ của bé Haha được lớn lên trọn vẹn yêu thương và hiếu nghĩa. ♥",
      giftToast: "🪷 Gửi trọn lời cầu chúc bình an & yêu thương tới gia đình và bé Haha ♥",
      magicToast: "🪷 Uống nước nhớ nguồn — cầu chúc thế hệ của bé Haha luôn bình an, hiếu thuận ♥",
      tickerBonus: "🪷 Ngày Tri Ân 27/7 — chạm đúp màn hình để thả cánh hoa sen & ánh nến bình an",
      letterParagraphs: [
        "Mới ngày nào con còn bé xíu trong vòng tay bố mẹ, vậy mà hôm nay con đã khôn lớn thêm từng ngày giữa những ngày tháng Bảy dịu lắng, đong đầy lòng biết ơn và sự trân quý đối với bình yên hôm nay.",
        "Bố mẹ làm trang nhỏ này để lưu lại những khoảnh khắc ấm áp nhất của con từ những ngày đầu tiên, cũng để ông bà và cả nhà luôn cảm nhận được hơi ấm gia đình mỗi khi mở ra ngắm con.",
        "Cảm ơn con đã đến bên gia đình mình. Chúc chàng trai nhỏ của bố mẹ luôn mạnh khỏe, ăn ngoan, ngủ yên, lớn lên thật bình an, giàu lòng nhân ái và biết trân trọng cội nguồn yêu thương.",
      ],
      fortuneCards: [
        { tag: "🪷 Quẻ Sen Hồng · Thanh Tịnh", message: "Chúc gia đình mình luôn giữ được sự bình an trong tim, trân quý từng phút giây sum vầy ấm áp hôm nay.", luck: "Bình an: Sâu lắng · Tâm hồn: An nhiên" },
        { tag: "🕯️ Quẻ Ánh Nến · Nhớ Nguồn", message: "Uống nước nhớ nguồn — mỗi nụ cười thơ ngây của Haha là món quà đẹp nhất của ngày hòa bình hôm nay.", luck: "Biết ơn: Trọn vẹn · Gia đạo: Hài hòa" },
        { tag: "🌿 Quẻ Hiếu Thuận · Ấm Áp", message: "Hôm nay hãy dành một cuộc gọi thật ấm áp hỏi thăm ông bà và người thân nhé — yêu thương là điều quý giá nhất!", luck: "Gắn kết: 100% · Ấm áp: Trọn ngày" },
        { tag: "✨ Quẻ An Khang · Dịu Êm", message: "Cầu chúc cho ông bà thật nhiều sức khỏe, sống vui sống khỏe để chứng kiến Haha khôn lớn từng ngày.", luck: "Sức khỏe: Bền lâu · Bình yên: Ngập tràn" },
        { tag: "🌸 Quẻ Từ Hòa · Nhẹ Nhàng", message: "Sống chậm lại một nhịp, hít thở thật êm và mỉm cười hiền hòa — mọi điều thiện lành sẽ luôn ở bên gia đình mình.", luck: "Thiện lành: 100% · An vui: Dài lâu" },
        { tag: "💛 Quẻ Tri Ân · Trân Quý", message: "Trân trọng quá khứ, nâng niu hiện tại và gieo hạt yêu thương cho tương lai rạng rỡ của bé Haha ♥", luck: "Yêu thương: Bền chặt · Bình an: Vẹn tròn" },
      ],
    },
    national: {
      fortuneTitle: "Rút 1 quẻ Rạng Rỡ Quốc Khánh 2/9",
      fortuneSubtitle: "Cào lớp nhũ đỏ sao vàng để đón lời chúc an vui mừng Tết Độc Lập 2/9 từ công dân nhí Haha!",
      fortuneFoilTitle: "★ Quẻ Tết Độc Lập 2/9 ★",
      foilFont: "'Merriweather', Georgia, serif",
      kissPrompt: "Gửi một cái thơm má mừng Tết Độc Lập 2/9 tới công dân nhí Haha nhé!",
      giftTag: "🇻🇳 Món Quà Mừng Quốc Khánh 2/9 🇻🇳",
      giftMsg: "Mừng Quốc Khánh Việt Nam 2/9! Chúc công dân nhí Phạm Nhật Duy lớn khôn khỏe mạnh, giỏi giang và mang trái tim thật ấm áp! ★",
      giftToast: "🇻🇳 Mừng Quốc Khánh 2/9! Chúc công dân nhí Haha luôn khỏe mạnh, hạnh phúc! ★",
      magicToast: "🇻🇳 Mừng Tết Độc Lập 2/9! Chúc đại gia đình & bé Haha luôn bình an, rạng rỡ ♥",
      tickerBonus: "🇻🇳 Mừng Quốc Khánh 2/9 — chạm đúp màn hình để tung sao vàng & pháo hoa rực rỡ",
      letterParagraphs: [
        "Mới ngày nào con còn bé xíu trong vòng tay bố mẹ, vậy mà hôm nay con đã cùng gia đình đón sắc thu trong trẻo và niềm vui rạng rỡ ngày Quốc Khánh 2/9 rồi. Mỗi ngày bên con đều đầy ắp tiếng cười và bao điều mới mẻ.",
        "Bố mẹ làm trang nhỏ này để lưu giữ từng khoảnh khắc đáng nhớ của công dân nhí Phạm Nhật Duy từ những ngày đầu tiên, để ông bà và cả nhà có thể mở điện thoại ra ngắm con bất cứ lúc nào.",
        "Cảm ơn con đã đến bên gia đình mình. Chúc chàng trai nhỏ của bố mẹ luôn mạnh khỏe, ăn ngoan, ngủ yên và lớn lên thật tự tin, bình an trong vòng tay yêu thương của gia đình và quê hương.",
      ],
      fortuneCards: [
        { tag: "🇻🇳 Quẻ Tết Độc Lập · Hân Hoan", message: "Chúc đại gia đình mình ngày Quốc Khánh 2/9 thật rực rỡ, quây quần ấm cúng và ngập tràn tiếng cười bên bé Haha!", luck: "Hân hoan: 100% · Tự hào: Việt Nam" },
        { tag: "★ Quẻ Công Dân Nhí · Khỏe Mạnh", message: "Haha — công dân nhí đáng yêu của Việt Nam — chúc cả nhà một mùa thu độc lập thật bình an và rạng rỡ!", luck: "Sức khỏe: Dồi dào · Tương lai: Sáng ngời" },
        { tag: "🎆 Quẻ Pháo Hoa · Rực Sáng", message: "Chúc mọi ước mơ của cả nhà đều bừng sáng rực rỡ như màn pháo hoa đêm Quốc Khánh 2/9 nhé ạ!", luck: "May mắn: Bừng sáng · Niềm vui: Trọn vẹn" },
        { tag: "🍂 Quẻ Nắng Thu Hà Nội · Dịu Dàng", message: "Tiết thu đầu tháng Chín trong trẻo dịu dàng — rất đẹp để đưa cả nhà và bé Haha dạo phố, chụp thật nhiều ảnh kỷ niệm!", luck: "Thơ mộng: 100% · Sum vầy: Ấm áp" },
        { tag: "🪷 Quẻ Sen Việt · Thanh Cao", message: "Gửi tới ông bà và bố mẹ lời chúc an khang, vững bước bình an dưới bầu trời hòa bình tươi đẹp của Tổ quốc!", luck: "An khang: Bền vững · Yêu thương: Ngập tràn" },
        { tag: "✨ Quẻ Hạnh Phúc · Độc Lập", message: "Hạnh phúc đôi khi giản dị lắm: chỉ là ngày nghỉ lễ cả nhà bên nhau nghe Haha bi bô cười khúc khích ♥", luck: "Hạnh phúc: Tuyệt đối · Tiếng cười: Vô giá" },
      ],
    },
    autumn: {
      fortuneTitle: "Rút 1 quẻ Đêm Trăng Rằm Trung Thu",
      fortuneSubtitle: "Cào lớp nhũ ánh trăng vàng để mở lời chúc phá cỗ đoàn viên từ chú thỏ nhỏ Haha nhé!",
      fortuneFoilTitle: "🌕 Quẻ Trăng Rằm Trung Thu 🌕",
      foilFont: "'Dancing Script', 'Playfair Display', cursive",
      kissPrompt: "Gửi một cái thơm má ngọt như bánh Trung Thu tới Haha dưới ánh trăng rằm nhé!",
      giftTag: "🏮 Món Quà Đêm Hội Trăng Rằm 🏮",
      giftMsg: "Trăng rằm tròn đầy viên mãn — chúc Haha đêm Trung Thu thật lung linh bên đèn ông sao và vòng tay đoàn viên của cả nhà! 🌕",
      giftToast: "🌕 Đêm Hội Trăng Rằm! Chúc bé Haha phá cỗ Trung Thu thật vui & ấm áp! 🏮",
      magicToast: "🏮 Đêm Trung Thu trăng tròn ấm áp — chúc Haha rước đèn ông sao thật vui! ♥",
      tickerBonus: "🏮 Đêm Hội Trăng Rằm — chạm đúp màn hình để thả đèn lồng & sao trăng Trung Thu cùng Haha",
      letterParagraphs: [
        "Mới ngày nào con còn bé xíu trong vòng tay bố mẹ, vậy mà hôm nay cả nhà đã được quây quần cùng con dưới ánh trăng rằm tròn đầy và sắc đèn ông sao lung linh mùa Trung Thu rồi. Mỗi ngày bên con đều đầy ắp tiếng cười ngọt ngào.",
        "Bố mẹ làm trang nhỏ này để gói ghém lại những khoảnh khắc đáng nhớ từ ngày đầu tiên của con, để trong mùa Tết đoàn viên này, ông bà và cả nhà có thể mở ra ngắm con bất cứ lúc nào.",
        "Cảm ơn con đã đến bên gia đình mình. Chúc chú thỏ nhỏ của bố mẹ luôn mạnh khỏe, ăn ngoan, ngủ yên và lớn lên tròn đầy hạnh phúc trong vòng tay yêu thương sum vầy của cả nhà.",
      ],
      fortuneCards: [
        { tag: "🌕 Quẻ Trăng Rằm · Viên Mãn", message: "Trăng rằm tròn đầy bao nhiêu, chúc gia đình mình luôn sum vầy đoàn viên và hạnh phúc tròn đầy bấy nhiêu!", luck: "Đoàn viên: 100% · Viên mãn: Tròn đầy" },
        { tag: "🏮 Quẻ Đèn Ông Sao · Lung Linh", message: "Ánh đèn ông sao năm cánh sáng lung linh soi đường cho bé Haha luôn vui khỏe, thông minh và lanh lợi!", luck: "Sáng dạ: 100% · Rộn ràng: Đêm hội" },
        { tag: "🐇 Quẻ Thỏ Ngọc · Đáng Yêu", message: "Chị Hằng và chú Cuội gửi lời khen hai chiếc má bánh bao của Haha còn tròn xinh hơn cả vầng trăng đêm rằm nữa đó!", luck: "Dễ thương: Vô cực · Ngọt ngào: Như bánh nướng" },
        { tag: "🥮 Quẻ Phá Cỗ · Ngọt Ngào", message: "Pha ấm trà sen thơm, cắt miếng bánh nướng ngọt dịu và ngắm nụ cười của Haha — Trung Thu thế là trọn vẹn nhất!", luck: "Ấm cúng: 100% · Thư thái: Đêm thu" },
        { tag: "✨ Quẻ Đom Đóm · Diệu Kỳ", message: "Chúc những điều ước nhỏ bé của bạn đêm nay sẽ bay lên cùng ánh trăng thu và sớm trở thành hiện thực ngọt ngào!", luck: "Ước nguyện: Thành thật · May mắn: Lung linh" },
        { tag: "🌼 Quẻ Cúc Thu · Dịu Dàng", message: "Gió thu se nhẹ thật dễ chịu — chúc ông bà sức khỏe dồi dào để mùa Trung Thu nào cũng rước đèn cùng cháu yêu!", luck: "Sức khỏe: An lành · Niềm vui: Ngập tràn" },
      ],
    },
    culture: {
      fortuneTitle: "Rút 1 quẻ Nét Đẹp Di Sản 23/11",
      fortuneSubtitle: "Cào nhẹ lớp nhũ vàng đồng để đón lời chúc tinh hoa cội nguồn gửi tới bé Haha & gia đình.",
      fortuneFoilTitle: "🏛️ Quẻ Di Sản Việt Nam 23/11 🏛️",
      foilFont: "'Merriweather', Georgia, serif",
      kissPrompt: "Gửi một cái thơm má gìn giữ nét đẹp gia phong tới bé Haha nhé!",
      giftTag: "🏛️ Quà Tặng Di Sản Văn Hóa 23/11 🏛️",
      giftMsg: "Mỗi kỷ niệm gia đình chính là di sản yêu thương quý giá nhất — chúc bé Haha lớn lên giàu lòng nhân ái và tự hào bản sắc Việt! ✦",
      giftToast: "🏛️ Mừng Ngày Di Sản Văn Hóa 23/11 — lưu giữ trọn vẹn ký ức yêu thương của Haha! ✦",
      magicToast: "🏛️ Chào mừng Ngày Di Sản Văn Hóa Việt Nam 23/11 — gửi tinh hoa cội nguồn tới bé Haha ✦",
      tickerBonus: "🏛️ Ngày Di Sản Văn Hóa Việt Nam 23/11 — chạm đúp màn hình để tung hoa văn ánh đồng & cánh sen",
      letterParagraphs: [
        "Mới ngày nào con còn bé xíu trong vòng tay bố mẹ, vậy mà hôm nay con đã lớn khôn thêm từng ngày — và giữa dịp Ngày Di Sản Văn Hóa Việt Nam 23/11, bố mẹ càng thấm thía rằng mỗi ký ức bên con chính là di sản vô giá nhất của gia đình mình.",
        "Bố mẹ làm trang nhỏ này để lưu giữ thật bền lâu những khoảnh khắc đầu đời của con, cũng để ông bà và cả nhà luôn có thể mở điện thoại ra ngắm con và gìn giữ nếp nhà ấm áp.",
        "Cảm ơn con đã đến bên gia đình mình. Chúc chàng trai nhỏ của bố mẹ luôn mạnh khỏe, ăn ngoan, ngủ yên và lớn lên thật bình an, giàu lòng nhân ái trong vòng tay yêu thương của cả nhà.",
      ],
      fortuneCards: [
        { tag: "🏛️ Quẻ Trống Đồng · Bền Vững", message: "Mỗi bức ảnh, mỗi dòng thư ông bà và bố mẹ lưu ở đây sẽ trở thành di sản yêu thương theo Haha suốt cuộc đời ♥", luck: "Bền vững: Trăm năm · Giá trị: Vô giá" },
        { tag: "🪷 Quẻ Tinh Hoa · Thanh Nhã", message: "Chúc gia đình mình luôn gìn giữ nếp nhà êm ấm, hòa thuận và truyền lại những điều đẹp đẽ nhất cho thế hệ của Haha!", luck: "Gia phong: Ấm êm · Phúc lộc: Lâu dài" },
        { tag: "🎋 Quẻ Tre Việt · Kiên Cường", message: "Như rặng tre xanh Việt Nam mềm mại mà vững chãi — chúc Haha luôn khỏe mạnh, dẻo dai và tràn đầy sức sống!", luck: "Sức khỏe: Dẻo dai · Ý chí: Vững vàng" },
        { tag: "🏮 Quẻ Phố Cổ · Bình Yên", message: "Ánh đèn lồng vàng hổ phách dịu ấm — chúc bạn hôm nay tìm thấy một khoảng lặng thật đẹp và an nhiên giữa bộn bề!", luck: "An nhiên: 100% · Dịu ấm: Như nắng thu" },
        { tag: "📜 Quẻ Lời Ru · Cội Nguồn", message: "Ngọt ngào như câu hát ru của bà, ấm áp như vòng tay của mẹ — chúc Haha lớn lên thật giàu tình cảm và nhân hậu!", luck: "Nhân ái: Đong đầy · Yêu thương: Trọn vẹn" },
        { tag: "✨ Quẻ Hoàng Kim · Rạng Danh", message: "Mừng Ngày Di Sản Văn Hóa Việt Nam 23/11 — chúc cả nhà một ngày tràn đầy cảm hứng, bình an và niềm vui giản dị!", luck: "Cảm hứng: Dồi dào · Hạnh phúc: Rạng ngời" },
      ],
    },
  };

  const SEASON_GIFT_CHAPTER = {
    winter: {
      dot: "🎄",
      badge: "★ 25.12.2026 · Giáng Sinh",
      title: "Hộp quà Giáng Sinh đầu tiên",
      caption: "Chương đặc biệt lưu giữ bộ ảnh ngọt ngào mừng mùa Giáng Sinh đầu tiên của bé Haha.",
      btnLabel: "Chạm để mở hộp quà Giáng Sinh ✦",
      blessingTitle: "Món quà Giáng Sinh đầu tiên cho Haha!",
      secretTitle: "Món quà Giáng Sinh 25.12.2026:",
      secretMsg: "Chúc chàng trai nhỏ của cả nhà một mùa Giáng Sinh thật ấm áp, hay cười, ăn ngoan chóng lớn trong vòng tay ông bà và bố mẹ nhé! ♥",
    },
    spring: {
      dot: "🧧",
      badge: "★ Tết Nguyên Đán · Xuân Bính Ngọ",
      title: "Hộp quà Lì Xì Khai Xuân",
      caption: "Chương đặc biệt lưu giữ bộ ảnh rộn ràng mừng mùa Xuân đầu tiên của Haha cùng đại gia đình.",
      btnLabel: "Chạm để mở hộp quà Tết của Haha 🧧",
      blessingTitle: "Chúc Mừng Năm Mới bé Haha yêu!",
      secretTitle: "Món quà Khai Xuân Đầu Năm:",
      secretMsg: "Chúc Mừng Năm Mới! Chúc Haha ăn ngoan chóng lớn, nhận đầy bao lì xì yêu thương và mang thật nhiều tiếng cười đầu xuân cho cả nhà! 🌸",
    },
    liberation: {
      dot: "★",
      badge: "★ 30.04 · 01.05 · Đại Lễ",
      title: "Hộp quà Đại Lễ 30/4 · 1/5",
      caption: "Chương đặc biệt lưu giữ những khoảnh khắc rạng rỡ của gia đình Haha dịp đại lễ non sông.",
      btnLabel: "Chạm để mở hộp quà Đại Lễ 30/4 ★",
      blessingTitle: "Mừng Đại Lễ 30/4 · 1/5 cùng Haha!",
      secretTitle: "Món quà Đại Lễ 30/4 · 1/5:",
      secretMsg: "Mừng ngày hòa bình thống nhất — chúc chàng trai nhỏ của bố mẹ lớn lên khỏe mạnh, tự tin và luôn bình an trong yêu thương của cả nhà! 🇻🇳",
    },
    summer: {
      dot: "☀️",
      badge: "★ 01.06 · Quốc Tế Thiếu Nhi",
      title: "Hộp quà Thiếu Nhi 1/6",
      caption: "Chương đặc biệt lưu giữ nụ cười tỏa nắng mừng ngày Quốc tế Thiếu nhi của bạn nhỏ Haha.",
      btnLabel: "Chạm để mở hộp quà 1/6 của Haha 🎈",
      blessingTitle: "Chúc mừng Quốc Tế Thiếu Nhi 1/6!",
      secretTitle: "Món quà Thiếu Nhi 1/6:",
      secretMsg: "Chúc em bé mùa hè của cả nhà tuổi thơ rực rỡ sắc màu, hồn nhiên, luôn mạnh khỏe và cười tít mắt mỗi ngày nhé! ☀️",
    },
    gratitude: {
      dot: "🪷",
      badge: "★ 27.07 · Bình An & Tri Ân",
      title: "Hộp quà Bình An & Yêu Thương",
      caption: "Chương đặc biệt lưu giữ những khung hình ấm áp nhất của Haha trong bình yên hôm nay.",
      btnLabel: "Chạm để mở hộp quà Bình An 🪷",
      blessingTitle: "Gửi trọn bình an tới gia đình Haha",
      secretTitle: "Món quà Bình An 27/7:",
      secretMsg: "Uống nước nhớ nguồn — cầu chúc ông bà, bố mẹ và bé Haha luôn mạnh khỏe, bình an và mãi gắn kết bên nhau. ♥",
    },
    national: {
      dot: "★",
      badge: "★ 02.09 · Quốc Khánh Việt Nam",
      title: "Hộp quà Tết Độc Lập 2/9",
      caption: "Chương đặc biệt lưu giữ bộ ảnh đáng yêu của công dân nhí Haha mừng Quốc Khánh 2/9.",
      btnLabel: "Chạm để mở hộp quà Quốc Khánh 2/9 ★",
      blessingTitle: "Mừng Quốc Khánh 2/9 cùng bé Haha!",
      secretTitle: "Món quà Quốc Khánh 2/9:",
      secretMsg: "Mừng Tết Độc Lập 2/9! Chúc công dân nhí Phạm Nhật Duy khỏe mạnh, vui vẻ, ăn ngoan chóng lớn và rạng rỡ mỗi ngày! 🇻🇳",
    },
    autumn: {
      dot: "🌕",
      badge: "★ Rằm Tháng 8 · Trung Thu",
      title: "Hộp quà Đêm Hội Trăng Rằm",
      caption: "Chương đặc biệt lưu giữ bộ ảnh phá cỗ Trung Thu lung linh của chú thỏ nhỏ Haha.",
      btnLabel: "Chạm để mở hộp quà Trung Thu 🏮",
      blessingTitle: "Đêm Hội Trăng Rằm vui vẻ cùng Haha!",
      secretTitle: "Món quà Đêm Trăng Rằm:",
      secretMsg: "Trăng rằm tròn đầy viên mãn — chúc Haha phá cỗ thật vui bên ánh đèn ông sao và vòng tay đoàn viên ấm áp của cả nhà! 🌕",
    },
    culture: {
      dot: "🏛️",
      badge: "★ 23.11 · Di Sản Văn Hóa VN",
      title: "Hộp quà Di Sản Ký Ức",
      caption: "Chương đặc biệt lưu giữ kho báu hình ảnh đầu đời — di sản yêu thương của gia đình Haha.",
      btnLabel: "Chạm để mở hộp quà Di Sản 23/11 ✦",
      blessingTitle: "Gìn giữ di sản ký ức đầu đời của Haha!",
      secretTitle: "Món quà Di Sản 23/11:",
      secretMsg: "Mỗi nụ cười của Haha là di sản quý giá nhất bố mẹ gìn giữ cho con suốt mai sau — chúc con lớn lên thật nhân ái và bình an! 🏛️",
    },
  };

  function applySeasonalCopy(season) {
    const story = SEASON_STORY[season] || SEASON_STORY.winter;
    const meta = SEASON_META[season] || SEASON_META.winter;
    const giftCh = SEASON_GIFT_CHAPTER[season] || SEASON_GIFT_CHAPTER.winter;

    // 0a. Cập nhật chương Hộp Quà Đặc Biệt tương ứng đúng lễ hội sắp tới (không còn cứng 11.12!)
    const specialCard = document.querySelector(".chapter-special");
    if (specialCard && giftCh) {
      const dotEl = specialCard.querySelector(".chapter-dot");
      const badgeEl = specialCard.querySelector(".chapter-badge");
      const titleMainEl = specialCard.querySelector(".chapter-title-main") || specialCard.querySelector(".chapter-title");
      const capEl = specialCard.querySelector(".chapter-caption");
      const giftWrapEl = specialCard.querySelector(".gift-box-wrap");
      const giftLblEl = specialCard.querySelector(".gift-label");
      const secretNoteEl = specialCard.querySelector(".gift-secret-note");
      if (dotEl) dotEl.textContent = giftCh.dot;
      if (badgeEl) badgeEl.textContent = giftCh.badge;
      if (titleMainEl) titleMainEl.textContent = giftCh.title;
      if (capEl) capEl.textContent = giftCh.caption;
      if (giftLblEl && (!giftWrapEl || !giftWrapEl.classList.contains("is-opened"))) {
        giftLblEl.textContent = giftCh.btnLabel;
      }
      if (secretNoteEl) {
        secretNoteEl.innerHTML = "<strong>" + giftCh.secretTitle + "</strong> " + giftCh.secretMsg;
      }
    }
    const giftBlessTitle = document.getElementById("gift-blessing-title");
    if (giftBlessTitle && giftCh && giftCh.blessingTitle) {
      giftBlessTitle.textContent = giftCh.blessingTitle;
    }

    // 0. Đan xen tinh thần dịp lễ vào nội dung Lá thư của bố mẹ (giữ nguyên giọng văn ấm áp gốc!)
    const letterBodyEl = document.querySelector("#letter .letter-body");
    if (letterBodyEl && typeof CONFIG !== "undefined" && CONFIG.letter) {
      const paras =
        Array.isArray(story.letterParagraphs) && story.letterParagraphs.length
          ? story.letterParagraphs
          : CONFIG.letter.paragraphs || [];
      letterBodyEl.innerHTML = "";
      let inkStep = 0;
      paras.forEach(function (para) {
        const pEl = el("p", "");
        const chunks = String(para).match(/[^,.!?…]+[,.!?…]*\s*/g) || [para];
        chunks.forEach(function (chunk) {
          const span = el("span", "ink-line", chunk);
          span.style.setProperty("--ink-delay", (0.28 + inkStep * 0.1).toFixed(2) + "s");
          inkStep += 1;
          pEl.appendChild(span);
        });
        letterBodyEl.appendChild(pEl);
      });
    }

    // 0b. Luôn cập nhật đúng ngày lễ KẾ CẬN chuẩn lịch Việt Nam trên 1 dòng duy nhất cho mọi chủ đề!
    const letterDateEl = document.querySelector("#letter .letter-signature-date");
    if (letterDateEl) {
      letterDateEl.textContent = getHolidayDateLine(season);
    }

    // 1. Gợi ý khung Thơm má Haha
    const kissText = document.querySelector("#wishes .wishes-cta-text");
    if (kissText && story.kissPrompt) {
      kissText.textContent = story.kissPrompt;
    }

    // 2. Thẻ lời chúc bên trong Hộp quà 3D
    const giftTag = document.querySelector("#gift-cinema-blessing .gift-blessing-tag");
    const giftMsg = document.getElementById("gift-blessing-msg");
    if (giftTag && story.giftTag) giftTag.textContent = story.giftTag;
    if (giftMsg && story.giftMsg) giftMsg.textContent = story.giftMsg;

    // 3. Thanh chữ chạy gợi ý ở đáy màn hình (giữ gọn 2 dòng: gợi ý chạm đúp mang hơi hướng chủ đề + nhấn xem ảnh đọc tâm sự)
    const tickerGroups = document.querySelectorAll(".hint-ticker-group");
    if (tickerGroups.length && story.tickerBonus) {
      const itemsHtml =
        '<span class="hint-ticker-item"><span class="hint-ticker-star" aria-hidden="true">' + (meta.star || "✦") + "</span> " + story.tickerBonus + "</span>" +
        '<span class="hint-ticker-item"><span class="hint-ticker-star" aria-hidden="true">✦</span> Hãy nhấn trực tiếp vào xem từng ảnh để đọc tâm sự mỏng của Haha nhé cả nhà iu</span>';
      tickerGroups.forEach(function (g) {
        g.innerHTML = itemsHtml;
      });
    }

    // 4. Tooltip nút hộp nhạc & âm thanh khớp chủ đề
    const plBtn = document.getElementById("playlist-toggle");
    if (plBtn) {
      const label = "Chọn nhạc & chủ đề (" + meta.shortName + ")";
      plBtn.setAttribute("title", label);
      plBtn.setAttribute("aria-label", label);
    }
  }

  function applySeasonAtmosphere(mode, announce) {
    activeSeasonMode = mode || "auto";
    const season = resolveSeasonName(activeSeasonMode);
    const meta = SEASON_META[season] || SEASON_META.winter;

    if (season === "winter") {
      document.documentElement.removeAttribute("data-season");
    } else {
      document.documentElement.setAttribute("data-season", season);
    }

    const selectEl = document.getElementById("season-select");
    if (selectEl && selectEl.value !== activeSeasonMode) {
      selectEl.value = activeSeasonMode;
    }

    const themeMeta = document.getElementById("meta-theme-color");
    if (themeMeta && (season !== "winter" || activeTheme.id === "nordic-pine")) {
      themeMeta.setAttribute("content", meta.themeColor);
    }

    const kickerEl = document.querySelector("#hero .hero-kicker");
    if (kickerEl) {
      kickerEl.textContent = meta.kicker;
    }

    renderSeasonalDecorations(season);
    applySeasonalCopy(season);
    if (heroGhibliCtrl && typeof heroGhibliCtrl.setSeason === "function") {
      heroGhibliCtrl.setSeason(season, Boolean(announce));
    }
    snowField.setSeason(activeSeasonMode);
    if (announce && festiveAudio && typeof festiveAudio.switchToSeasonMusic === "function") {
      festiveAudio.switchToSeasonMusic(season);
    }
    try {
      window.dispatchEvent(new CustomEvent("haha:theme-changed"));
    } catch (e) {}
    if (announce) {
      snowField.flurry(2600, isCompactMobile() ? 18 : 30);
      playSeasonalIntroShower(season, true);
      festiveAudio.playSparkle();
      magicToast.show("Đã chuyển sang chủ đề: " + meta.name, 2800);
    }
  }

  /* --------------------------------------------------------------------------
     HỆ THỐNG ÁNH SÁNG THỜI GIAN THỰC BAN NGÀY / BAN ĐÊM (THEO GIỜ VIỆT NAM UTC+7)
     -------------------------------------------------------------------------- */
  function initDayNightLighting() {
    const PHASE_LABELS = {
      dawn: "🌅 Bình minh · Việt Nam",
      day: "☀️ Ban ngày · Việt Nam",
      sunset: "🌇 Hoàng hôn · Việt Nam",
      night: "🌙 Ban đêm · Việt Nam",
    };

    function getVietnamHourMinute() {
      const now = new Date();
      try {
        const parts = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Ho_Chi_Minh",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).formatToParts(now);
        const map = {};
        parts.forEach(function (p) { map[p.type] = Number(p.value); });
        return { h: map.hour || 0, m: map.minute || 0 };
      } catch (e) {
        return { h: now.getHours(), m: now.getMinutes() };
      }
    }

    function updateDaytimePhase() {
      if (document.hidden) return;
      const hm = getVietnamHourMinute();
      const mins = hm.h * 60 + hm.m;
      let phase = "night";
      if (mins >= 5 * 60 && mins < 8 * 60) phase = "dawn";
      else if (mins >= 8 * 60 && mins < 16 * 60 + 30) phase = "day";
      else if (mins >= 16 * 60 + 30 && mins < 19 * 60) phase = "sunset";

      document.documentElement.setAttribute("data-daytime", phase);
      const liveBadge = document.querySelector(".weather-live-badge");
      if (liveBadge) {
        liveBadge.textContent = "● " + PHASE_LABELS[phase] + " · Lịch Âm Dương";
      }
    }

    updateDaytimePhase();
    setInterval(updateDaytimePhase, 5 * 60 * 1000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) updateDaytimePhase();
    });
  }

  /* --------------------------------------------------------------------------
     TỰ LÀM MỜ DỊU CÁC ICON TÍNH NĂNG CÒN ~70% SAU 5 GIÂY LƯỚT XEM TOÀN CẢNH
     (Chạm / di chuột vào bất kỳ biểu tượng nào là sáng rõ 100% lại ngay lập tức)
     -------------------------------------------------------------------------- */
  function initChromeAutoDim() {
    const CHROME_SELECTOR =
      ".toc-toggle, .gemini-toggle, .chapter-whisper-pill, .weather-edge-tab, .back-to-top-fab, .hint-ticker, .playlist-toggle, .sound-toggle";
    const IDLE_MS = 5000;
    let dimTimer = null;

    function armTimer() {
      if (dimTimer || document.body.classList.contains("is-chrome-dimmed")) return;
      dimTimer = setTimeout(function () {
        dimTimer = null;
        if (!document.body.classList.contains("no-scroll")) {
          document.body.classList.add("is-chrome-dimmed");
        }
      }, IDLE_MS);
    }

    function wakeChrome() {
      clearTimeout(dimTimer);
      dimTimer = null;
      document.body.classList.remove("is-chrome-dimmed");
      armTimer();
    }

    // Lướt trang từ 5s trở đi mà không bấm các ô biểu tượng -> tự chìm dịu còn ~70%
    window.addEventListener(
      "scroll",
      function () {
        armTimer();
      },
      { passive: true }
    );

    // Tương tác trực tiếp vào bất kỳ nút tính năng nào -> sáng rõ 100% ngay & đếm lại 5s
    ["pointerdown", "click", "focusin"].forEach(function (evtName) {
      document.addEventListener(
        evtName,
        function (ev) {
          if (ev.target && typeof ev.target.closest === "function" && ev.target.closest(CHROME_SELECTOR)) {
            wakeChrome();
          }
        },
        { passive: true }
      );
    });

    // Khởi động bộ đếm 5s ban đầu sau khi màn chào sân tan xong
    setTimeout(armTimer, 1800);
  }

  function initSeasonSwitcher() {
    const selectEl = document.getElementById("season-select");
    applySeasonAtmosphere("auto", false);
    if (!selectEl) return;
    selectEl.addEventListener("change", function () {
      const mode = selectEl.value || "auto";
      hapticTap(10);
      applySeasonAtmosphere(mode, true);
    });
  }

  function initShakeGlobe() {
    if (prefersReducedMotion || !("DeviceMotionEvent" in window)) return;
    let lastX = null;
    let lastY = null;
    let lastZ = null;
    let lastShakeAt = 0;

    window.addEventListener(
      "devicemotion",
      function (ev) {
        const acc = ev.accelerationIncludingGravity;
        if (!acc || acc.x === null) return;
        if (lastX !== null) {
          const delta =
            Math.abs(acc.x - lastX) +
            Math.abs(acc.y - lastY) +
            Math.abs(acc.z - lastZ);
          const now = Date.now();
          if (delta > 30 && now - lastShakeAt > 4200) {
            lastShakeAt = now;
            if (navigator.vibrate) {
              try { navigator.vibrate(35); } catch (e) {}
            }
            snowField.flurry(3200, 30);
            const curS = resolveSeasonName(activeSeasonMode);
            const curM = SEASON_META[curS] || SEASON_META.winter;
            festiveAudio.playSeasonalMagic(curS);
            magicToast.show((curM.star || "✦") + " Bạn vừa lắc quả cầu ký ức của Haha! ✦", 2600);
          }
        }
        lastX = acc.x;
        lastY = acc.y;
        lastZ = acc.z;
      },
      { passive: true }
    );
  }

  /* --------------------------------------------------------------------------
     Thời tiết 10 ngày (Open-Meteo) + Lịch Âm Dương Việt Nam (Hồ Ngọc Đức UTC+7)
     + Ngày Hoàng Đạo / Hắc Đạo + Giờ đẹp + Gợi ý Ngày lễ & Cột mốc sắp tới
     -------------------------------------------------------------------------- */
  function initLiveWeather() {
    const edgeTab = document.getElementById("weather-edge-tab");
    const edgePeekIcon = document.getElementById("weather-edge-peek-icon");
    const edgePeekTemp = document.getElementById("weather-edge-peek-temp");
    const edgePeekTime = document.getElementById("weather-edge-peek-time");
    const drawer = document.getElementById("weather-drawer");
    const closeBtn = document.getElementById("weather-close");
    const vnClockEl = document.getElementById("weather-vn-clock");
    const vnDateEl = document.getElementById("weather-vn-date");
    const stripEl = document.getElementById("weather-forecast-strip");
    const selectedBadgeEl = document.getElementById("weather-selected-badge");
    const mainIconEl = document.getElementById("weather-main-icon");
    const tempEl = document.getElementById("weather-temp");
    const descEl = document.getElementById("weather-desc");
    const hiLoEl = document.getElementById("weather-hi-lo");
    const humEl = document.getElementById("weather-humidity");
    const windEl = document.getElementById("weather-wind");
    const rainEl = document.getElementById("weather-rain");
    const cityLabelEl = document.getElementById("weather-city-label");
    const lunarDateEl = document.getElementById("weather-lunar-date");
    const dayQualityEl = document.getElementById("weather-day-quality");
    const lunarCanChiEl = document.getElementById("weather-lunar-canchi");
    const lunarHoursEl = document.getElementById("weather-lunar-hours");
    const lunarAdviceEl = document.getElementById("weather-lunar-advice");
    const tipEl = document.getElementById("weather-baby-tip");
    const upcomingListEl = document.getElementById("weather-upcoming-list");
    const ipNoteEl = document.getElementById("weather-ip-note");
    const updatedEl = document.getElementById("weather-updated-at");
    const refreshBtn = document.getElementById("weather-refresh");
    if (!edgeTab || !drawer) return;

    const CITIES = {
      hanoi: { name: "Hà Nội", lat: 21.0285, lon: 105.8542 },
      hcm: { name: "TP. HCM", lat: 10.8231, lon: 106.6297 },
      danang: { name: "Đà Nẵng", lat: 16.0544, lon: 108.2022 },
    };

    const VN_CITY_NAMES = {
      hanoi: "Hà Nội",
      "ha noi": "Hà Nội",
      "ho chi minh": "TP. HCM",
      "ho chi minh city": "TP. HCM",
      saigon: "TP. HCM",
      "da nang": "Đà Nẵng",
      danang: "Đà Nẵng",
      "hai phong": "Hải Phòng",
      haiphong: "Hải Phòng",
      "can tho": "Cần Thơ",
      cantho: "Cần Thơ",
      hue: "Huế",
      "thua thien hue": "Thừa Thiên Huế",
      "nghe an": "Nghệ An",
      vinh: "Vinh, Nghệ An",
      "thanh hoa": "Thanh Hóa",
      "quang ninh": "Quảng Ninh",
      "ha long": "Hạ Long, Quảng Ninh",
      "bac ninh": "Bắc Ninh",
      "hai duong": "Hải Dương",
      "nam dinh": "Nam Định",
      "thai binh": "Thái Bình",
      "ninh binh": "Ninh Bình",
      "phu tho": "Phú Thọ",
      "vinh phuc": "Vĩnh Phúc",
      "thai nguyen": "Thái Nguyên",
      "da lat": "Đà Lạt",
      "lam dong": "Lâm Đồng",
      "nha trang": "Nha Trang",
      "khanh hoa": "Khánh Hòa",
      "binh duong": "Bình Dương",
      "dong nai": "Đồng Nai",
      "bien hoa": "Biên Hòa",
      "vung tau": "Vũng Tàu",
      "ba ria - vung tau": "Bà Rịa – Vũng Tàu",
      "quang nam": "Quảng Nam",
      "hoi an": "Hội An",
      "quy nhon": "Quy Nhơn",
    };

    function prettifyGeoCity(rawCity, rawRegion, rawCountry) {
      const cKey = String(rawCity || "").trim().toLowerCase();
      const rKey = String(rawRegion || "").trim().toLowerCase();
      const niceCity = VN_CITY_NAMES[cKey] || VN_CITY_NAMES[rKey] || String(rawCity || rawRegion || "Hà Nội").trim();
      const country = /vietnam|việt nam/i.test(String(rawCountry || "")) ? "Việt Nam" : String(rawCountry || "").trim();
      return {
        shortName: niceCity,
        fullLabel: country ? niceCity + ", " + country : niceCity,
      };
    }

    let detectedIpCity = null;
    let currentLocationMode = "auto-ip";

    function updateIpNoteDisplay() {
      if (!ipNoteEl) return;
      if (currentLocationMode === "gps") {
        ipNoteEl.textContent =
          "📍 Đang xem theo GPS chính xác của bạn" +
          (detectedIpCity ? " · Khu vực IP: " + detectedIpCity.fullLabel : "");
      } else if (currentLocationMode === "auto-ip" && detectedIpCity) {
        ipNoteEl.textContent = "🌐 Khu vực IP của bạn: " + detectedIpCity.fullLabel;
      } else if (detectedIpCity) {
        ipNoteEl.textContent =
          "🌐 Đang xem " + activeCity.name + " · Khu vực IP của bạn: " + detectedIpCity.fullLabel;
      } else {
        ipNoteEl.textContent = "🌐 Khu vực hiện tại: " + activeCity.name + ", Việt Nam";
      }
    }

    function detectViewerLocationByIp() {
      function applyGeoResult(rawCity, rawRegion, rawCountry, lat, lon) {
        const latNum = Number(lat);
        const lonNum = Number(lon);
        if (!isFinite(latNum) || !isFinite(lonNum)) return false;
        const pretty = prettifyGeoCity(rawCity, rawRegion, rawCountry);
        detectedIpCity = {
          name: pretty.shortName,
          fullLabel: pretty.fullLabel,
          lat: Number(latNum.toFixed(4)),
          lon: Number(lonNum.toFixed(4)),
        };
        if (currentLocationMode === "auto-ip") {
          fetchWeather(detectedIpCity);
        }
        updateIpNoteDisplay();
        return true;
      }

      fetch("https://get.geojs.io/v1/ip/geo.json")
        .then(function (r) { return r.json(); })
        .then(function (g) {
          if (!applyGeoResult(g.city, g.region, g.country, g.latitude, g.longitude)) {
            throw new Error("geojs invalid");
          }
        })
        .catch(function () {
          fetch("https://ipwho.is/")
            .then(function (r) { return r.json(); })
            .then(function (g) {
              if (!g || g.success === false || !applyGeoResult(g.city, g.region, g.country, g.latitude, g.longitude)) {
                throw new Error("ipwho invalid");
              }
            })
            .catch(function () {
              detectedIpCity = { name: "Hà Nội", fullLabel: "Hà Nội, Việt Nam", lat: 21.0285, lon: 105.8542 };
              updateIpNoteDisplay();
              fetchWeather(CITIES.hanoi);
            });
        });
    }

    const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
    const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
    const DOW_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    const DOW_LONG = ["Chủ Nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

    // 12 Thần Sát Hoàng Đạo / Hắc Đạo theo Ngọc Hạp Thông Thư Việt Nam
    const THAN_SAT_12 = [
      { name: "Thanh Long", good: true, note: "Rất tốt cho xuất hành, thăm ông bà, đi chơi & lưu giữ kỷ niệm cùng Haha!" },
      { name: "Minh Đường", good: true, note: "Cát lợi, mọi việc hanh thông — rất hợp sum họp gia đình, chụp ảnh kỷ niệm." },
      { name: "Thiên Hình", good: false, note: "Hợp nghỉ ngơi, chăm bé nhẹ nhàng tại nhà, tránh khởi sự việc lớn." },
      { name: "Chu Tước", good: false, note: "Nên giữ tâm bình an, sinh hoạt điều độ cùng bé, hạn chế đi xa." },
      { name: "Kim Quỹ", good: true, note: "Ngày đẹp vẹn tròn — thuận lợi đón tin vui, thăm hỏi người thân & dạo chơi." },
      { name: "Bảo Quang", good: true, note: "Ánh sáng cát tường — rất đẹp để gặp gỡ bạn bè, đưa Haha đi tắm nắng nhẹ." },
      { name: "Bạch Hổ", good: false, note: "Nên giữ nhịp sinh hoạt êm đềm, tránh việc vội vàng hoặc xuất hành đường dài." },
      { name: "Ngọc Đường", good: true, note: "Đẹp cả công việc lẫn gia đạo — hợp mở tiệc nhỏ, đón khách quý tới chơi." },
      { name: "Thiên Lao", good: false, note: "Hợp dọn dẹp gọn gàng, ở nhà chơi cùng Haha, chưa nên khai trương việc mới." },
      { name: "Nguyên Vũ", good: false, note: "Nên cẩn trọng đồ đạc khi ra ngoài, ưu tiên nghỉ ngơi ấm cúng tại nhà." },
      { name: "Tư Mệnh", good: true, note: "Cực tốt để chăm sóc sức khỏe, khám định kỳ, du xuân hoặc tụ họp đại gia đình." },
      { name: "Câu Trần", good: false, note: "Hợp thư giãn nhẹ nhàng, đọc sách & nghe nhạc êm dịu cùng bé yêu." },
    ];

    // Giờ Hoàng Đạo theo Địa Chi của ngày (dayChiIdx % 6)
    const GOOD_HOURS_BY_CHI6 = [
      "Tý (23–1h) · Sửu (1–3h) · Mão (5–7h) · Ngọ (11–13h) · Thân (15–17h) · Dậu (17–19h)",
      "Dần (3–5h) · Mão (5–7h) · Tỵ (9–11h) · Thân (15–17h) · Tuất (19–21h) · Hợi (21–23h)",
      "Tý (23–1h) · Sửu (1–3h) · Thìn (7–9h) · Tỵ (9–11h) · Mùi (13–15h) · Tuất (19–21h)",
      "Tý (23–1h) · Dần (3–5h) · Mão (5–7h) · Ngọ (11–13h) · Mùi (13–15h) · Dậu (17–19h)",
      "Dần (3–5h) · Thìn (7–9h) · Tỵ (9–11h) · Thân (15–17h) · Dậu (17–19h) · Hợi (21–23h)",
      "Sửu (1–3h) · Thìn (7–9h) · Ngọ (11–13h) · Mùi (13–15h) · Tuất (19–21h) · Hợi (21–23h)",
    ];

    // Thuật toán Lịch Âm Việt Nam chuẩn thiên văn (Hồ Ngọc Đức · UTC+7)
    function jdFromDate(dd, mm, yy) {
      const a = Math.floor((14 - mm) / 12);
      const y = yy + 4800 - a;
      const m = mm + 12 * a - 3;
      let jd =
        dd +
        Math.floor((153 * m + 2) / 5) +
        365 * y +
        Math.floor(y / 4) -
        Math.floor(y / 100) +
        Math.floor(y / 400) -
        32045;
      if (jd < 2299161) {
        jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
      }
      return jd;
    }

    function getNewMoonDay(k, tz) {
      const T = k / 1236.85;
      const T2 = T * T;
      const T3 = T2 * T;
      const dr = Math.PI / 180;
      let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
      Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
      const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
      const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
      const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
      let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
      C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr) - 0.0004 * Math.sin(dr * 3 * Mpr);
      C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
      C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
      C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
      C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
      const deltat =
        T < -11
          ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
          : -0.000278 + 0.000265 * T + 0.000262 * T2;
      return Math.floor(Jd1 + C1 - deltat + 0.5 + tz / 24);
    }

    function getSunLongitude(jdn, tz) {
      const T = (jdn - 2451545.5 - tz / 24) / 36525;
      const T2 = T * T;
      const dr = Math.PI / 180;
      const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
      const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
      let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
      DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
      let L = (L0 + DL) * dr;
      L = L - Math.PI * 2 * Math.floor(L / (Math.PI * 2));
      return Math.floor((L / Math.PI) * 6);
    }

    function getLunarMonth11(yy, tz) {
      const off = jdFromDate(31, 12, yy) - 2415021;
      const k = Math.floor(off / 29.530588853);
      let nm = getNewMoonDay(k, tz);
      if (getSunLongitude(nm, tz) >= 9) nm = getNewMoonDay(k - 1, tz);
      return nm;
    }

    function getLeapMonthOffset(a11, tz) {
      const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
      let last = 0;
      let i = 1;
      let arc = getSunLongitude(getNewMoonDay(k + i, tz), tz);
      do {
        last = arc;
        i += 1;
        arc = getSunLongitude(getNewMoonDay(k + i, tz), tz);
      } while (arc !== last && i < 14);
      return i - 1;
    }

    function convertSolar2Lunar(dd, mm, yy) {
      const tz = 7;
      const dayNumber = jdFromDate(dd, mm, yy);
      const k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
      let monthStart = getNewMoonDay(k + 1, tz);
      if (monthStart > dayNumber) monthStart = getNewMoonDay(k, tz);
      let a11 = getLunarMonth11(yy, tz);
      let b11 = a11;
      let lunarYear;
      if (a11 >= monthStart) {
        lunarYear = yy;
        a11 = getLunarMonth11(yy - 1, tz);
      } else {
        lunarYear = yy + 1;
        b11 = getLunarMonth11(yy + 1, tz);
      }
      const lunarDay = dayNumber - monthStart + 1;
      const diff = Math.floor((monthStart - a11) / 29);
      let lunarLeap = false;
      let lunarMonth = diff + 11;
      if (b11 - a11 > 365) {
        const leapMonthDiff = getLeapMonthOffset(a11, tz);
        if (diff >= leapMonthDiff) {
          lunarMonth = diff + 10;
          if (diff === leapMonthDiff) lunarLeap = true;
        }
      }
      if (lunarMonth > 12) lunarMonth -= 12;
      if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;

      const dayCanIdx = (dayNumber + 9) % 10;
      const dayChiIdx = (dayNumber + 1) % 12;
      const monthCanIdx = (lunarYear * 12 + lunarMonth + 3) % 10;
      const monthChiIdx = (lunarMonth + 1) % 12;
      const yearCanIdx = (lunarYear + 6) % 10;
      const yearChiIdx = (lunarYear + 8) % 12;

      const startChi = ((lunarMonth - 1) % 6) * 2;
      const thanSatIdx = (dayChiIdx - startChi + 12) % 12;
      const thanSat = THAN_SAT_12[thanSatIdx];
      const isNguyetKy = lunarDay === 5 || lunarDay === 14 || lunarDay === 23;
      const isTamNuong =
        lunarDay === 3 || lunarDay === 7 || lunarDay === 13 || lunarDay === 18 || lunarDay === 22 || lunarDay === 27;

      let qualityClass = thanSat.good ? "is-good" : "is-bad";
      let qualityBadge = thanSat.good ? "✦ Hoàng Đạo · Ngày đẹp" : "◈ Hắc Đạo · Nên nhẹ nhàng";
      let advice = "Sao " + thanSat.name + " (" + (thanSat.good ? "Hoàng Đạo" : "Hắc Đạo") + "): " + thanSat.note;
      if (thanSat.good && (isNguyetKy || isTamNuong)) {
        qualityClass = "is-neutral";
        qualityBadge = "✦ Hoàng Đạo · Bình hòa";
        advice =
          "Sao " +
          thanSat.name +
          " Hoàng Đạo (trùng ngày " +
          (isNguyetKy ? "Nguyệt Kỵ" : "Tam Nương") +
          " dân gian hay kiêng đi xa) — hợp sum vầy ấm cúng bên gia đình.";
      }

      return {
        day: lunarDay,
        month: lunarMonth,
        year: lunarYear,
        leap: lunarLeap,
        jd: dayNumber,
        dayCanChi: CAN[dayCanIdx] + " " + CHI[dayChiIdx],
        monthCanChi: CAN[monthCanIdx] + " " + CHI[monthChiIdx],
        yearCanChi: CAN[yearCanIdx] + " " + CHI[yearChiIdx],
        thanSat: thanSat,
        qualityClass: qualityClass,
        qualityBadge: qualityBadge,
        goodHours: GOOD_HOURS_BY_CHI6[dayChiIdx % 6],
        advice: advice,
      };
    }

    // Nhận diện ngày lễ Việt Nam + Mùng 1/Rằm + Mốc tháng của bé Haha
    function getSpecialEventsForDate(dd, mm, yy, lunar) {
      const events = [];
      // 1. Cột mốc tháng của bé Haha (sinh ngày 11/07/2026)
      if (dd === 11) {
        const months = (yy - 2026) * 12 + (mm - 7);
        if (months > 0) {
          if (months === 12) {
            events.push({ icon: "🎂", name: "Thôi nôi Haha tròn 1 tuổi!", priority: 100 });
          } else if (months % 12 === 0) {
            events.push({ icon: "🎂", name: "Sinh nhật Haha " + months / 12 + " tuổi!", priority: 100 });
          } else {
            events.push({ icon: "🎉", name: "Haha tròn " + months + " tháng tuổi", priority: 95 });
          }
        }
      }
      // 2. Các ngày lễ lớn Dương lịch Việt Nam
      const solarKey = dd + "/" + mm;
      const SOLAR_MAP = {
        "1/1": { icon: "🎆", name: "Tết Dương Lịch (1/1)", priority: 90 },
        "14/2": { icon: "💝", name: "Lễ Tình Nhân (14/2)", priority: 70 },
        "8/3": { icon: "🌷", name: "Quốc tế Phụ nữ (8/3)", priority: 82 },
        "30/4": { icon: "🇻🇳", name: "Giải phóng Miền Nam (30/4)", priority: 90 },
        "1/5": { icon: "🌼", name: "Quốc tế Lao động (1/5)", priority: 85 },
        "1/6": { icon: "🎈", name: "Quốc tế Thiếu nhi (1/6)", priority: 88 },
        "27/7": { icon: "🕯️", name: "Ngày Thương binh Liệt sĩ (27/7)", priority: 84 },
        "2/9": { icon: "🇻🇳", name: "Quốc Khánh Việt Nam (2/9)", priority: 92 },
        "20/10": { icon: "💐", name: "Ngày Phụ nữ Việt Nam (20/10)", priority: 85 },
        "20/11": { icon: "📚", name: "Ngày Nhà giáo Việt Nam (20/11)", priority: 82 },
        "23/11": { icon: "🏛️", name: "Di sản Văn hóa Việt Nam (23/11)", priority: 82 },
        "25/12": { icon: "🎄", name: "Lễ Giáng Sinh · Noel (25/12)", priority: 92 },
      };
      if (SOLAR_MAP[solarKey]) events.push(SOLAR_MAP[solarKey]);

      // 3. Các ngày lễ Âm lịch & Mùng 1 / Rằm
      if (lunar && !lunar.leap) {
        const lunarKey = lunar.day + "/" + lunar.month;
        const LUNAR_MAP = {
          "1/1": { icon: "🧧", name: "Mùng 1 Tết Nguyên Đán (" + lunar.yearCanChi + ")", priority: 100 },
          "15/1": { icon: "🏮", name: "Rằm Tháng Giêng (Nguyên Tiêu)", priority: 88 },
          "10/3": { icon: "🏛️", name: "Giỗ Tổ Hùng Vương (10/3 ÂL)", priority: 92 },
          "5/5": { icon: "🌿", name: "Tết Đoan Ngọ (5/5 ÂL)", priority: 80 },
          "15/7": { icon: "🌸", name: "Lễ Vu Lan Báo Hiếu (15/7 ÂL)", priority: 88 },
          "15/8": { icon: "🌕", name: "Tết Trung Thu (15/8 ÂL)", priority: 92 },
          "23/12": { icon: "🐟", name: "Ông Công Ông Táo (23/12 ÂL)", priority: 90 },
        };
        if (LUNAR_MAP[lunarKey]) {
          events.push(LUNAR_MAP[lunarKey]);
        } else if (lunar.day === 1) {
          events.push({ icon: "🌒", name: "Mùng 1 Tháng " + lunar.month + " Âm lịch", priority: 64 });
        } else if (lunar.day === 15) {
          events.push({ icon: "🌕", name: "Ngày Rằm Tháng " + lunar.month + " Âm lịch", priority: 68 });
        }
      }
      events.sort(function (a, b) { return b.priority - a.priority; });
      return events;
    }

    function getVietnamTodayParts() {
      const now = new Date();
      try {
        const parts = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Ho_Chi_Minh",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).formatToParts(now);
        const map = {};
        parts.forEach(function (p) { map[p.type] = Number(p.value); });
        return { yy: map.year, mm: map.month, dd: map.day };
      } catch (e) {
        return { yy: now.getFullYear(), mm: now.getMonth() + 1, dd: now.getDate() };
      }
    }

    function addDaysToYmd(yy, mm, dd, offsetDays) {
      const d = new Date(Date.UTC(yy, mm - 1, dd + offsetDays));
      return {
        yy: d.getUTCFullYear(),
        mm: d.getUTCMonth() + 1,
        dd: d.getUTCDate(),
        dow: d.getUTCDay(),
      };
    }

    let activeCity = CITIES.hanoi;
    let latestIcon = "🌤️";
    let latestTemp = null;
    let currentLive = null;
    let forecastDays = [];
    let selectedDayIdx = 0;
    let drawerCloseTimer = null;

    function decodeWmo(code, isDay) {
      if (code === 0) return { icon: isDay ? "☀️" : "🌙", desc: isDay ? "Trời quang nắng đẹp" : "Đêm quang nhiều sao" };
      if (code <= 2) return { icon: isDay ? "🌤️" : "☁️", desc: "Ít mây dịu nhẹ" };
      if (code === 3) return { icon: "☁️", desc: "Nhiều mây mát mẻ" };
      if (code === 45 || code === 48) return { icon: "🌫️", desc: "Có sương mù nhẹ" };
      if (code >= 51 && code <= 57) return { icon: "🌦️", desc: "Mưa phùn lất phất" };
      if (code >= 61 && code <= 67) return { icon: "🌧️", desc: "Trời có mưa" };
      if (code >= 80 && code <= 82) return { icon: "🌦️", desc: "Mưa rào rải rác" };
      if (code >= 95) return { icon: "⛈️", desc: "Có mưa dông" };
      return { icon: "🌤️", desc: "Thời tiết ôn hòa" };
    }

    function buildBabyTip(temp, rainProb, code, isToday) {
      const isRain = rainProb >= 55 || (code >= 51 && code <= 99);
      const dayLabel = isToday ? "hôm nay" : "ngày này";
      let advice = "Thời tiết " + dayLabel + " thật dễ chịu — mặc đồ cotton mềm thoáng cho Haha vận động thoải mái nhé!";
      if (typeof temp !== "number") {
        advice = "Chạm Làm mới khi có mạng để xem dự báo thời tiết chi tiết 10 ngày cho Haha nhé!";
      } else if (temp <= 17) {
        advice = "Trời khá lạnh (~" + Math.round(temp) + "°C) — ông bà nhớ giữ ấm cổ, bụng và mang tất xinh cho Haha nhé!";
      } else if (temp <= 21) {
        advice = "Trời se mát dễ chịu (~" + Math.round(temp) + "°C) — khoác thêm áo mỏng dài tay cho Haha khi ra ngoài nha!";
      } else if (temp >= 30) {
        advice = "Trời hơi nóng (~" + Math.round(temp) + "°C) — nhớ giữ phòng thoáng mát và cho Haha bú đủ cữ nhé!";
      }
      if (isRain) {
        advice += " Có khả năng mưa, ra ngoài nhớ mang áo mưa/ô nhé cả nhà!";
      }
      return "✦ " + advice;
    }

    function getVietnamTimeStrings() {
      const now = new Date();
      try {
        const hhmm = new Intl.DateTimeFormat("vi-VN", {
          timeZone: "Asia/Ho_Chi_Minh",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(now);
        const hhmmss = new Intl.DateTimeFormat("vi-VN", {
          timeZone: "Asia/Ho_Chi_Minh",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(now);
        const dateStr = new Intl.DateTimeFormat("vi-VN", {
          timeZone: "Asia/Ho_Chi_Minh",
          weekday: "long",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }).format(now);
        return { hhmm: hhmm, hhmmss: hhmmss, dateStr: dateStr };
      } catch (e) {
        const hh = String(now.getHours()).padStart(2, "0");
        const mm = String(now.getMinutes()).padStart(2, "0");
        const ss = String(now.getSeconds()).padStart(2, "0");
        return { hhmm: hh + ":" + mm, hhmmss: hh + ":" + mm + ":" + ss, dateStr: formatDateDots(now) };
      }
    }

    function buildBaseCalendarDays() {
      const today = getVietnamTodayParts();
      const list = [];
      for (let i = 0; i < 10; i += 1) {
        const d = addDaysToYmd(today.yy, today.mm, today.dd, i);
        const lunar = convertSolar2Lunar(d.dd, d.mm, d.yy);
        const events = getSpecialEventsForDate(d.dd, d.mm, d.yy, lunar);
        list.push({
          idx: i,
          dd: d.dd,
          mm: d.mm,
          yy: d.yy,
          dow: d.dow,
          solarShort: String(d.dd).padStart(2, "0") + "/" + String(d.mm).padStart(2, "0"),
          solarFull: String(d.dd).padStart(2, "0") + "/" + String(d.mm).padStart(2, "0") + "/" + d.yy,
          lunar: lunar,
          events: events,
          weatherCode: null,
          tMax: null,
          tMin: null,
          rainProb: null,
          windMax: null,
          humMean: null,
        });
      }
      return list;
    }

    function renderUpcomingEvents() {
      if (!upcomingListEl) return;
      const today = getVietnamTodayParts();
      const found = [];
      const seenNames = {};
      for (let offset = 0; offset <= 65 && found.length < 4; offset += 1) {
        const d = addDaysToYmd(today.yy, today.mm, today.dd, offset);
        const lunar = convertSolar2Lunar(d.dd, d.mm, d.yy);
        const events = getSpecialEventsForDate(d.dd, d.mm, d.yy, lunar);
        if (!events.length) continue;
        const top = events[0];
        if (seenNames[top.name]) continue;
        seenNames[top.name] = true;
        found.push({
          offset: offset,
          icon: top.icon,
          name: top.name,
          solarShort: String(d.dd).padStart(2, "0") + "/" + String(d.mm).padStart(2, "0"),
          lunarShort: lunar.day + "/" + lunar.month + (lunar.leap ? "N" : "") + " ÂL",
        });
      }

      upcomingListEl.innerHTML = "";
      found.forEach(function (ev) {
        const btn = document.createElement("button");
        btn.type = "button";
        const inTenDays = ev.offset >= 0 && ev.offset < 10;
        btn.className = "weather-upcoming-item" + (inTenDays ? " is-clickable" : "");
        const badgeText =
          ev.offset === 0 ? "Hôm nay!" : ev.offset === 1 ? "Ngày mai" : "Còn " + ev.offset + " ngày";
        btn.innerHTML =
          '<span class="weather-upcoming-main">' +
          '<span class="weather-upcoming-icon" aria-hidden="true">' + ev.icon + "</span>" +
          '<span class="weather-upcoming-text">' +
          '<span class="weather-upcoming-name">' + ev.name + "</span>" +
          '<span class="weather-upcoming-sub">' + ev.solarShort + " · " + ev.lunarShort + "</span>" +
          "</span></span>" +
          '<span class="weather-upcoming-badge">' + badgeText + "</span>";
        if (inTenDays) {
          btn.title = "Bấm để xem thời tiết & lịch âm ngày " + ev.solarShort;
          btn.addEventListener("click", function () {
            selectForecastDay(ev.offset, true);
          });
        }
        upcomingListEl.appendChild(btn);
      });
    }

    function renderForecastStrip() {
      if (!stripEl) return;
      stripEl.innerHTML = "";
      forecastDays.forEach(function (day, idx) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wf-day-tile" + (idx === selectedDayIdx ? " is-active" : "");
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", idx === selectedDayIdx ? "true" : "false");
        const w =
          day.weatherCode !== null
            ? decodeWmo(day.weatherCode, idx === 0 && currentLive ? currentLive.is_day !== 0 : true)
            : { icon: "🌤️" };
        const tempStr =
          typeof day.tMax === "number" && typeof day.tMin === "number"
            ? Math.round(day.tMax) + "°/" + Math.round(day.tMin) + "°"
            : "--°";
        const dowLabel = idx === 0 ? "H.nay" : DOW_SHORT[day.dow];
        const lunarMini = day.lunar.day + "/" + day.lunar.month;
        const eventStar = day.events.length
          ? '<span class="wf-day-event-star" title="' + day.events[0].name + '">' + day.events[0].icon + "</span>"
          : "";

        btn.innerHTML =
          eventStar +
          '<span class="wf-day-dow">' + dowLabel + "</span>" +
          '<span class="wf-day-solar">' + day.dd + "/" + day.mm + "</span>" +
          '<span class="wf-day-lunar"><i class="wf-quality-dot ' + day.lunar.qualityClass + '"></i>' + lunarMini + "</span>" +
          '<span class="wf-day-icon" aria-hidden="true">' + w.icon + "</span>" +
          '<span class="wf-day-temp">' + tempStr + "</span>";

        btn.addEventListener("click", function () {
          selectForecastDay(idx, false);
        });
        stripEl.appendChild(btn);
      });
    }

    function selectForecastDay(idx, scrollTile) {
      if (!forecastDays.length) return;
      selectedDayIdx = Math.max(0, Math.min(forecastDays.length - 1, idx));
      const day = forecastDays[selectedDayIdx];
      const isToday = selectedDayIdx === 0;

      if (stripEl) {
        const tiles = stripEl.querySelectorAll(".wf-day-tile");
        tiles.forEach(function (tile, i) {
          const active = i === selectedDayIdx;
          tile.classList.toggle("is-active", active);
          tile.setAttribute("aria-selected", active ? "true" : "false");
          if (active && scrollTile) {
            try { tile.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } catch (e) {}
          }
        });
      }

      // 1. Cập nhật khối thời tiết chính & 4 chỉ số
      if (isToday && currentLive) {
        const w = decodeWmo(currentLive.weather_code, currentLive.is_day !== 0);
        if (selectedBadgeEl) selectedBadgeEl.textContent = "Hôm nay · " + day.solarFull + " · Trực tiếp";
        if (mainIconEl) mainIconEl.textContent = w.icon;
        if (tempEl) tempEl.textContent = Math.round(currentLive.temperature_2m) + "°C";
        if (descEl) descEl.textContent = w.desc;
        if (hiLoEl) {
          hiLoEl.textContent =
            "Cảm giác " +
            Math.round(currentLive.apparent_temperature) +
            "°C" +
            (typeof day.tMax === "number" && typeof day.tMin === "number"
              ? " · Cao " + Math.round(day.tMax) + "° / Thấp " + Math.round(day.tMin) + "°"
              : "");
        }
        if (humEl) humEl.textContent = Math.round(currentLive.relative_humidity_2m) + "%";
        if (windEl) windEl.textContent = Math.round(currentLive.wind_speed_10m) + " km/h";
        if (rainEl) rainEl.textContent = (typeof day.rainProb === "number" ? day.rainProb : 0) + "%";
        if (tipEl) tipEl.textContent = buildBabyTip(currentLive.temperature_2m, day.rainProb || 0, currentLive.weather_code, true);
      } else {
        const w = day.weatherCode !== null ? decodeWmo(day.weatherCode, true) : { icon: "🌤️", desc: "Đang tải dự báo..." };
        const avgTemp =
          typeof day.tMax === "number" && typeof day.tMin === "number" ? (day.tMax + day.tMin) / 2 : null;
        if (selectedBadgeEl) {
          selectedBadgeEl.textContent = (isToday ? "Hôm nay · " : "Dự báo " + DOW_LONG[day.dow] + " · ") + day.solarFull;
        }
        if (mainIconEl) mainIconEl.textContent = w.icon;
        if (tempEl) {
          tempEl.textContent =
            typeof day.tMax === "number" && typeof day.tMin === "number"
              ? Math.round(day.tMax) + "° / " + Math.round(day.tMin) + "°"
              : "--°C";
        }
        if (descEl) descEl.textContent = w.desc;
        if (hiLoEl) {
          hiLoEl.textContent =
            typeof avgTemp === "number"
              ? "Nhiệt độ trung bình khoảng " + Math.round(avgTemp) + "°C"
              : "Bấm Làm mới để cập nhật dự báo";
        }
        if (humEl) humEl.textContent = typeof day.humMean === "number" ? Math.round(day.humMean) + "%" : "--%";
        if (windEl) windEl.textContent = typeof day.windMax === "number" ? Math.round(day.windMax) + " km/h" : "-- km/h";
        if (rainEl) rainEl.textContent = typeof day.rainProb === "number" ? day.rainProb + "%" : "--%";
        if (tipEl) tipEl.textContent = buildBabyTip(avgTemp, day.rainProb || 0, day.weatherCode || 0, isToday);
      }

      // 2. Cập nhật thẻ Lịch Âm + Hoàng Đạo / Hắc Đạo + Giờ đẹp + Sự kiện ngày đó
      const lu = day.lunar;
      if (lunarDateEl) {
        lunarDateEl.textContent =
          "🌙 " +
          String(lu.day).padStart(2, "0") +
          "/" +
          String(lu.month).padStart(2, "0") +
          (lu.leap ? " nhuận" : "") +
          " ÂL · Năm " +
          lu.yearCanChi;
      }
      if (dayQualityEl) {
        dayQualityEl.className = "weather-day-quality " + lu.qualityClass;
        dayQualityEl.textContent = lu.qualityBadge;
      }
      if (lunarCanChiEl) {
        lunarCanChiEl.textContent = "Ngày " + lu.dayCanChi + " · Tháng " + lu.monthCanChi;
      }
      if (lunarHoursEl) {
        lunarHoursEl.textContent = "⏰ Giờ đẹp: " + lu.goodHours;
      }
      if (lunarAdviceEl) {
        const eventPrefix = day.events.length
          ? day.events[0].icon + " " + day.events[0].name + " — "
          : "";
        lunarAdviceEl.textContent = eventPrefix + lu.advice;
      }
    }

    function updateClockAndPeek() {
      if (document.hidden) return;
      const t = getVietnamTimeStrings();
      if (vnClockEl) vnClockEl.textContent = t.hhmmss;
      if (vnDateEl) {
        const todayLunar = forecastDays[0] ? forecastDays[0].lunar : null;
        vnDateEl.textContent =
          t.dateStr +
          (todayLunar ? " · " + todayLunar.day + "/" + todayLunar.month + " ÂL" : " · Giờ Việt Nam");
      }
      if (edgePeekIcon) edgePeekIcon.textContent = latestIcon;
      if (edgePeekTemp) {
        edgePeekTemp.textContent = latestTemp !== null ? Math.round(latestTemp) + "°" : "--°";
      }
      if (edgePeekTime) edgePeekTime.textContent = t.hhmm;
    }

    function fetchWeather(city) {
      activeCity = city || activeCity;
      if (cityLabelEl) cityLabelEl.textContent = activeCity.name;
      if (descEl && !currentLive) descEl.textContent = "Đang cập nhật thời tiết 10 ngày...";

      const url =
        "https://api.open-meteo.com/v1/forecast?latitude=" +
        activeCity.lat +
        "&longitude=" +
        activeCity.lon +
        "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_mean" +
        "&timezone=Asia%2FHo_Chi_Minh&forecast_days=10";

      fetch(url)
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!data || !data.current) throw new Error("No weather data");
          currentLive = data.current;
          const daily = data.daily || {};
          const wNow = decodeWmo(currentLive.weather_code, currentLive.is_day !== 0);
          latestIcon = wNow.icon;
          latestTemp = currentLive.temperature_2m;

          forecastDays = buildBaseCalendarDays();
          if (Array.isArray(daily.time)) {
            for (let i = 0; i < Math.min(forecastDays.length, daily.time.length); i += 1) {
              forecastDays[i].weatherCode = daily.weather_code ? daily.weather_code[i] : null;
              forecastDays[i].tMax = daily.temperature_2m_max ? daily.temperature_2m_max[i] : null;
              forecastDays[i].tMin = daily.temperature_2m_min ? daily.temperature_2m_min[i] : null;
              forecastDays[i].rainProb = daily.precipitation_probability_max ? daily.precipitation_probability_max[i] : 0;
              forecastDays[i].windMax = daily.wind_speed_10m_max ? daily.wind_speed_10m_max[i] : null;
              forecastDays[i].humMean = daily.relative_humidity_2m_mean ? daily.relative_humidity_2m_mean[i] : null;
            }
          }

          renderForecastStrip();
          selectForecastDay(selectedDayIdx, false);
          renderUpcomingEvents();

          if (updatedEl) {
            const t = getVietnamTimeStrings();
            updatedEl.textContent = "Cập nhật " + t.hhmm + " · Open-Meteo 10 ngày";
          }
          updateClockAndPeek();
        })
        .catch(function () {
          if (!forecastDays.length) forecastDays = buildBaseCalendarDays();
          renderForecastStrip();
          selectForecastDay(selectedDayIdx, false);
          renderUpcomingEvents();
          if (descEl) descEl.textContent = "Lịch Âm Dương sẵn sàng (chưa có mạng)";
        });
    }

    function openDrawer() {
      if (drawerCloseTimer) { clearTimeout(drawerCloseTimer); drawerCloseTimer = null; }
      edgeTab.classList.remove("is-showing-weather");
      drawer.hidden = false;
      edgeTab.setAttribute("aria-expanded", "true");
      document.body.classList.add("no-scroll");
      updateClockAndPeek();
      requestAnimationFrame(function () { drawer.classList.add("is-open"); });
      festiveAudio.playSparkle();
    }

    function closeDrawer() {
      if (drawer.hidden) return;
      drawer.classList.remove("is-open");
      edgeTab.setAttribute("aria-expanded", "false");
      document.body.classList.remove("no-scroll");
      drawerCloseTimer = setTimeout(function () { drawer.hidden = true; }, 320);
    }

    edgeTab.addEventListener("click", function () {
      if (drawer.hidden) openDrawer(); else closeDrawer();
    });
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    drawer.querySelectorAll("[data-weather-close]").forEach(function (n) {
      n.addEventListener("click", closeDrawer);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !drawer.hidden) closeDrawer();
    });
    if (refreshBtn) {
      refreshBtn.addEventListener("click", function () {
        festiveAudio.playSparkle();
        selectedDayIdx = 0;
        fetchWeather(activeCity);
      });
    }

    const cityChips = drawer.querySelectorAll(".weather-city-chip");
    cityChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        const key = chip.getAttribute("data-city");
        cityChips.forEach(function (c) { c.classList.toggle("is-active", c === chip); });
        if (key === "auto-ip") {
          currentLocationMode = "auto-ip";
          if (detectedIpCity) {
            fetchWeather(detectedIpCity);
            updateIpNoteDisplay();
          } else {
            detectViewerLocationByIp();
          }
          return;
        }
        if (key === "gps") {
          if (!navigator.geolocation) {
            magicToast.show("Thiết bị chưa hỗ trợ định vị GPS nhé!", 2400);
            return;
          }
          currentLocationMode = "gps";
          if (descEl) descEl.textContent = "Đang định vị vị trí GPS của bạn...";
          navigator.geolocation.getCurrentPosition(
            function (pos) {
              fetchWeather({
                name: "Vị trí GPS",
                lat: Number(pos.coords.latitude.toFixed(4)),
                lon: Number(pos.coords.longitude.toFixed(4)),
              });
              updateIpNoteDisplay();
            },
            function () {
              currentLocationMode = "auto-ip";
              magicToast.show("Chưa cấp quyền GPS, giữ khu vực theo IP của bạn nhé!", 2600);
              fetchWeather(detectedIpCity || CITIES.hanoi);
              updateIpNoteDisplay();
            },
            { timeout: 8000 }
          );
          return;
        }
        if (CITIES[key]) {
          currentLocationMode = key;
          fetchWeather(CITIES[key]);
          updateIpNoteDisplay();
        }
      });
    });

    // Khởi tạo ngay Lịch Âm Dương 10 ngày + Gợi ý ngày lễ (không cần chờ mạng)
    forecastDays = buildBaseCalendarDays();
    renderForecastStrip();
    selectForecastDay(0, false);
    renderUpcomingEvents();

    // Nhịp biến hình tại nút mũi tên viền trái: hiện mũi tên › -> thời tiết & giờ VN siêu gọn -> về lại mũi tên ›
    let edgeRevertTimer = null;
    function runEdgeMorphCycle() {
      if (!drawer.hidden || document.hidden) return;
      edgeTab.classList.add("is-showing-weather");
      clearTimeout(edgeRevertTimer);
      edgeRevertTimer = setTimeout(function () {
        edgeTab.classList.remove("is-showing-weather");
      }, 4200);
    }
    setTimeout(function () {
      runEdgeMorphCycle();
      setInterval(runEdgeMorphCycle, 9400);
    }, 3000);

    updateClockAndPeek();
    setInterval(updateClockAndPeek, 1000);
    detectViewerLocationByIp();
  }

  /* --------------------------------------------------------------------------
     Hộp thoại Thổi nến mừng mốc tháng (thổi vào micro hoặc chạm vào ngọn nến)
     -------------------------------------------------------------------------- */
  function initCandleModal() {
    const modal = document.getElementById("candle-modal");
    const closeBtn = document.getElementById("candle-modal-close");
    const stage = document.getElementById("candle-stage");
    const hint = document.getElementById("candle-hint");
    const micBtn = document.getElementById("candle-mic-btn");
    const relightBtn = document.getElementById("candle-relight-btn");
    if (!modal || !stage) return;

    let isBlown = false;
    let micStream = null;
    let micCtx = null;
    let micRaf = null;
    let closeTimer = null;

    function stopMic() {
      if (micRaf) { cancelAnimationFrame(micRaf); micRaf = null; }
      if (micStream) {
        micStream.getTracks().forEach(function (t) { t.stop(); });
        micStream = null;
      }
      if (micCtx) {
        try { micCtx.close(); } catch (e) {}
        micCtx = null;
      }
      if (micBtn) {
        micBtn.classList.remove("is-listening");
        micBtn.textContent = "🎤 Bật micro để thổi thật";
      }
    }

    function blowOut() {
      if (isBlown) return;
      isBlown = true;
      stopMic();
      stage.classList.add("is-blown");
      if (hint) hint.textContent = "Phùuu~ Điều ước dành cho Haha đã bay lên trời rồi! ✦";
      if (micBtn) micBtn.hidden = true;
      if (relightBtn) relightBtn.hidden = false;

      confettiField.launchGrandCelebration();
      snowField.flurry(3400, 32);
      festiveAudio.playHahaLaugh(
        (typeof CONFIG !== "undefined" && CONFIG.baby && CONFIG.baby.laughAudio) || "assets/audio/haha-laugh.mp3"
      );
      magicToast.show("🕯️ Phùuu~ Chúc điều ước dành cho bé Haha thành hiện thực! ♥", 3600);
    }

    function relight() {
      isBlown = false;
      stage.classList.remove("is-blown");
      if (hint) hint.textContent = "Bấm bật micro rồi thổi nhẹ vào điện thoại — hoặc chạm thẳng vào ngọn nến nhé!";
      if (micBtn) micBtn.hidden = false;
      if (relightBtn) relightBtn.hidden = true;
      festiveAudio.playSparkle();
    }

    function openModal() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      relight();
      modal.hidden = false;
      document.body.classList.add("no-scroll");
      requestAnimationFrame(function () { modal.classList.add("is-open"); });
    }

    function closeModal() {
      stopMic();
      modal.classList.remove("is-open");
      document.body.classList.remove("no-scroll");
      closeTimer = setTimeout(function () { modal.hidden = true; }, 280);
    }

    window.__openHahaCandleModal = openModal;

    stage.addEventListener("click", blowOut);
    if (relightBtn) relightBtn.addEventListener("click", relight);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.querySelectorAll("[data-candle-close]").forEach(function (n) {
      n.addEventListener("click", closeModal);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !modal.hidden) closeModal();
    });

    if (micBtn) {
      micBtn.addEventListener("click", function () {
        if (micStream) { stopMic(); return; }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          if (hint) hint.textContent = "Trình duyệt chưa hỗ trợ micro — bạn chạm nhẹ vào ngọn nến để thổi nhé!";
          return;
        }
        navigator.mediaDevices
          .getUserMedia({ audio: true })
          .then(function (stream) {
            micStream = stream;
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            micCtx = new AudioCtx();
            const source = micCtx.createMediaStreamSource(stream);
            const analyser = micCtx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            const data = new Uint8Array(analyser.frequencyBinCount);
            micBtn.classList.add("is-listening");
            micBtn.textContent = "🌬️ Đang nghe... Hãy thổi phù vào mic!";
            if (hint) hint.textContent = "Đưa điện thoại lại gần rồi thổi một hơi thật nhẹ vào micro nhé!";

            let loudFrames = 0;
            function pollMic() {
              if (!micStream || isBlown) return;
              analyser.getByteFrequencyData(data);
              let sum = 0;
              for (let i = 0; i < data.length; i += 1) sum += data[i];
              const avg = sum / data.length;
              if (avg > 44) {
                loudFrames += 1;
                if (loudFrames >= 3) {
                  blowOut();
                  return;
                }
              } else {
                loudFrames = Math.max(0, loudFrames - 1);
              }
              micRaf = requestAnimationFrame(pollMic);
            }
            pollMic();
          })
          .catch(function () {
            if (hint) hint.textContent = "Chưa bật micro — bạn chỉ cần chạm nhẹ thẳng vào ngọn nến là thổi tắt ngay!";
          });
      });
    }
  }

  /* --------------------------------------------------------------------------
     Viên thuốc chương đang đọc kiểu Dynamic Island (1 IntersectionObserver, 0 scroll lag)
     -------------------------------------------------------------------------- */
  function initChapterWhisperPill() {
    const pill = document.getElementById("chapter-whisper-pill");
    const textEl = document.getElementById("chapter-whisper-text");
    const tocToggle = document.getElementById("toc-toggle");
    if (!pill || !textEl || !("IntersectionObserver" in window)) return;

    const sections = [
      { id: "hero", label: "" },
      { id: "letter", label: "💌 Lá thư bí mật" },
      { id: "daily-fortune", label: "☀️ Quẻ năng lượng hôm nay" },
      { id: "milestones", label: "🏅 Hành trình & Lần đầu tiên" },
      { id: "timeline", label: "📸 Dòng thời gian của Haha" },
      { id: "videos", label: "🎬 Thước phim chuyển động" },
      { id: "five-loves", label: "♥ 5 điều bố mẹ yêu" },
      { id: "puzzle", label: "🧩 Mini-game xếp hình" },
      { id: "wishes", label: "🎁 Thơm má & Lời chúc" },
      { id: "closing", label: "🌙 Hẹn con mốc kế tiếp" },
    ];

    const labelById = {};
    sections.forEach(function (s) { labelById[s.id] = s.label; });
    let shown = false;

    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const lbl = labelById[entry.target.id] || "";
          if (!lbl) {
            if (shown) {
              shown = false;
              pill.classList.remove("is-visible");
              setTimeout(function () { if (!shown) pill.hidden = true; }, 300);
            }
          } else {
            textEl.textContent = lbl;
            if (!shown) {
              shown = true;
              pill.hidden = false;
              requestAnimationFrame(function () { pill.classList.add("is-visible"); });
            }
          }
        });
      },
      { rootMargin: "-28% 0px -56% 0px", threshold: 0.01 }
    );

    sections.forEach(function (s) {
      const node = document.getElementById(s.id);
      if (node) io.observe(node);
    });

    pill.addEventListener("click", function () {
      hapticTap(10);
      if (tocToggle) tocToggle.click();
    });
  }

  /* --------------------------------------------------------------------------
     Rạp Chiếu "Phim Kỷ Niệm 1 Chạm" (Apple Memories Ken Burns — 0 KB video thêm)
     -------------------------------------------------------------------------- */
  function initMemoryCinema() {
    const modal = document.getElementById("cinema-modal");
    const progWrap = document.getElementById("cinema-progress");
    const chapterLbl = document.getElementById("cinema-chapter-label");
    const speedBtn = document.getElementById("cinema-speed-btn");
    const playBtn = document.getElementById("cinema-play-btn");
    const closeBtn = document.getElementById("cinema-close-btn");
    const imgA = document.getElementById("cinema-img-a");
    const imgB = document.getElementById("cinema-img-b");
    const interlude = document.getElementById("cinema-interlude");
    const interludeTitle = document.getElementById("cinema-interlude-title");
    const interludeSub = document.getElementById("cinema-interlude-sub");
    const speechEl = document.getElementById("cinema-speech");
    const captionEl = document.getElementById("cinema-caption");
    const counterEl = document.getElementById("cinema-counter");
    const zonePrev = document.getElementById("cinema-zone-prev");
    const zoneToggle = document.getElementById("cinema-zone-toggle");
    const zoneNext = document.getElementById("cinema-zone-next");
    if (!modal || !imgA || !imgB) return;

    const FALLBACK_SPEECHES = [
      "“Chào ông bà ạ, cùng xem hành trình lớn khôn của Haha nhé!”",
      "“Mỗi nụ cười của con đều được bố mẹ gói ghém trong từng bức ảnh này ♥”",
      "“Cảm ơn cả nhà đã luôn yêu thương và ôm ấp Haha thật nhiều!”",
      "“Mùa Giáng Sinh đầu tiên ấm áp nhất của gia đình mình ✦”",
    ];

    let slides = [];
    let curIdx = 0;
    let isOpen = false;
    let isPaused = false;
    let isSlow = false;
    let useImgA = true;
    let slideDuration = 4600;
    let elapsed = 0;
    let lastTick = 0;
    let rafId = null;
    let interludeTimer = null;
    let closeTimer = null;
    let lastChapterTitle = "";

    function buildPlaylist() {
      const list = [];
      if (typeof CONFIG === "undefined") return list;
      if (CONFIG.baby && CONFIG.baby.coverPhoto) {
        list.push({
          src: CONFIG.baby.coverPhoto,
          chapter: "Mở đầu · Gia đình Haha",
          chapterSub: "Hành trình yêu thương của thiên thần nhỏ Phạm Nhật Duy",
          caption: CONFIG.baby.coverCaption || "Cả nhà bên Haha",
          speech: "“Mời ông bà, bố mẹ và cô chú cùng xem thước phim kỷ niệm của Haha ạ!” ♥",
        });
      }
      (CONFIG.months || []).forEach(function (ch) {
        const chTitle = String(ch.title || ch.badge || "Kỷ niệm của Haha");
        const chSub = String(ch.caption || "");
        (ch.photos || []).forEach(function (p) {
          const src = typeof p === "string"
            ? (ch.folder || "") + p
            : p && p.file
            ? (ch.folder || "") + String(p.file).trim()
            : "";
          if (!src) return;
          list.push({
            src: src,
            chapter: chTitle,
            chapterSub: chSub,
            caption: (p && p.caption) || chTitle,
            speech: (p && p.speech) || "",
          });
        });
      });
      if (CONFIG.closing && CONFIG.closing.familyPhoto) {
        list.push({
          src: CONFIG.closing.familyPhoto,
          chapter: "Hẹn con ở chặng đường mới ♥",
          chapterSub: "Cả nhà mãi bên cạnh nâng bước con khôn lớn",
          caption: CONFIG.closing.familyPhotoAlt || "Gia đình yêu thương",
          speech: "“Cảm ơn cả nhà đã xem hết phim kỷ niệm của Haha! Con yêu cả nhà nhiều lắm!” ♥",
        });
      }
      return list;
    }

    function renderProgressSegments() {
      if (!progWrap) return;
      progWrap.innerHTML = "";
      slides.forEach(function () {
        const seg = el("div", "cinema-prog-seg");
        seg.appendChild(el("div", "cinema-prog-fill"));
        progWrap.appendChild(seg);
      });
    }

    function updateProgressBar() {
      if (!progWrap) return;
      const segs = progWrap.children;
      for (let i = 0; i < segs.length; i += 1) {
        const fill = segs[i].firstChild;
        if (!fill) continue;
        if (i < curIdx) {
          segs[i].classList.add("is-done");
          fill.style.transform = "scaleX(1)";
        } else if (i === curIdx) {
          segs[i].classList.remove("is-done");
          const ratio = Math.max(0, Math.min(1, elapsed / slideDuration));
          fill.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
        } else {
          segs[i].classList.remove("is-done");
          fill.style.transform = "scaleX(0)";
        }
      }
    }

    function showSlide(index) {
      if (!slides.length) return;
      curIdx = ((index % slides.length) + slides.length) % slides.length;
      elapsed = 0;
      const s = slides[curIdx];

      const incoming = useImgA ? imgA : imgB;
      const outgoing = useImgA ? imgB : imgA;
      useImgA = !useImgA;

      incoming.classList.remove("is-active", "is-kenburns-a", "is-kenburns-b");
      incoming.src = s.src;
      incoming.alt = s.caption || "Ảnh kỷ niệm Haha";
      void incoming.offsetWidth;
      incoming.classList.add("is-active", curIdx % 2 === 0 ? "is-kenburns-a" : "is-kenburns-b");
      outgoing.classList.remove("is-active");

      if (chapterLbl) chapterLbl.textContent = s.chapter;
      if (captionEl) captionEl.textContent = s.caption || "";
      if (counterEl) counterEl.textContent = (curIdx + 1) + " / " + slides.length;
      if (speechEl) {
        speechEl.textContent = s.speech || FALLBACK_SPEECHES[curIdx % FALLBACK_SPEECHES.length];
      }

      // Chèn màn chuyển chương thơ mộng mỗi khi bước sang tháng mới
      if (interlude && s.chapter !== lastChapterTitle) {
        lastChapterTitle = s.chapter;
        if (interludeTitle) interludeTitle.textContent = s.chapter;
        if (interludeSub) interludeSub.textContent = s.chapterSub || "";
        interlude.hidden = false;
        clearTimeout(interludeTimer);
        interludeTimer = setTimeout(function () {
          interlude.hidden = true;
        }, 1250);
      }

      // Tải trước ảnh tiếp theo cho chuyển cảnh mượt tuyệt đối
      const nextSlide = slides[(curIdx + 1) % slides.length];
      if (nextSlide && nextSlide.src) {
        const pre = new Image();
        pre.decoding = "async";
        pre.src = nextSlide.src;
      }

      updateProgressBar();
    }

    function tick(now) {
      if (!isOpen) return;
      if (!lastTick) lastTick = now;
      const dt = Math.min(120, now - lastTick);
      lastTick = now;
      if (!isPaused && !document.hidden) {
        elapsed += dt;
        updateProgressBar();
        if (elapsed >= slideDuration) {
          if (curIdx + 1 < slides.length) {
            showSlide(curIdx + 1);
          } else {
            // Hết phim: tung pháo nhẹ và quay về slide đầu hoặc dừng nhẹ nhàng
            confettiField.launchGrandCelebration();
            showSlide(0);
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    function setPaused(paused) {
      isPaused = paused;
      modal.classList.toggle("is-paused", isPaused);
      if (playBtn) playBtn.textContent = isPaused ? "▶" : "⏸";
    }

    function openCinema() {
      slides = buildPlaylist();
      if (!slides.length) {
        magicToast.show("Chưa có ảnh để chiếu phim kỷ niệm nhé!", 2400);
        return;
      }
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      isOpen = true;
      lastChapterTitle = "";
      lastTick = 0;
      setPaused(false);
      renderProgressSegments();
      modal.hidden = false;
      document.body.classList.add("no-scroll");
      requestAnimationFrame(function () { modal.classList.add("is-open"); });
      festiveAudio.enableIfNeeded();
      showSlide(0);
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tick);
    }

    function closeCinema() {
      if (!isOpen) return;
      isOpen = false;
      cancelAnimationFrame(rafId);
      clearTimeout(interludeTimer);
      modal.classList.remove("is-open");
      document.body.classList.remove("no-scroll");
      closeTimer = setTimeout(function () {
        modal.hidden = true;
        imgA.removeAttribute("src");
        imgB.removeAttribute("src");
      }, 360);
    }

    window.__openHahaCinema = openCinema;

    if (closeBtn) closeBtn.addEventListener("click", closeCinema);
    if (playBtn) {
      playBtn.addEventListener("click", function () {
        hapticTap(8);
        setPaused(!isPaused);
      });
    }
    if (speedBtn) {
      speedBtn.addEventListener("click", function () {
        hapticTap(8);
        isSlow = !isSlow;
        slideDuration = isSlow ? 6800 : 4600;
        speedBtn.textContent = isSlow ? "Chậm" : "1x";
        magicToast.show(isSlow ? "Chế độ chiếu chậm cho ông bà dễ ngắm ảnh ✦" : "Chế độ chiếu nhịp vừa 1x ✦", 2000);
      });
    }
    if (zonePrev) {
      zonePrev.addEventListener("click", function () {
        hapticTap(8);
        showSlide(curIdx - 1);
      });
    }
    if (zoneNext) {
      zoneNext.addEventListener("click", function () {
        hapticTap(8);
        showSlide(curIdx + 1);
      });
    }
    if (zoneToggle) {
      zoneToggle.addEventListener("click", function () {
        hapticTap(8);
        setPaused(!isPaused);
      });
    }
    document.addEventListener("keydown", function (ev) {
      if (!isOpen) return;
      if (ev.key === "Escape") closeCinema();
      else if (ev.key === "ArrowRight") showSlide(curIdx + 1);
      else if (ev.key === "ArrowLeft") showSlide(curIdx - 1);
      else if (ev.key === " ") {
        ev.preventDefault();
        setPaused(!isPaused);
      }
    });
  }

  /* --------------------------------------------------------------------------
     TRỢ LÝ ẢO GEMINI NHÀ HAHA (HỎI ĐÁP NHANH VỀ TRANG WEB + KẾT NỐI GEMINI AI)
     -------------------------------------------------------------------------- */
  function initGeminiAssistant() {
    const toggleBtn = document.getElementById("gemini-toggle");
    const modal = document.getElementById("gemini-modal");
    const closeBtn = document.getElementById("gemini-close");
    const settingsBtn = document.getElementById("gemini-settings-btn");
    const settingsBox = document.getElementById("gemini-settings-box");
    const keyInput = document.getElementById("gemini-key-input");
    const keySaveBtn = document.getElementById("gemini-key-save");
    const statusPill = document.getElementById("gemini-status-pill");
    const messagesEl = document.getElementById("gemini-messages");
    const suggestionsEl = document.getElementById("gemini-suggestions");
    const formEl = document.getElementById("gemini-form");
    const inputEl = document.getElementById("gemini-input");
    if (!toggleBtn || !modal || !messagesEl || !formEl || !inputEl) return;

    const KEY_STORAGE = "haha_gemini_api_key_v1";
    const chatHistory = [];
    let isSending = false;

    function getApiConfig() {
      const cfg = (typeof CONFIG !== "undefined" && CONFIG.gemini) || {};
      let localKey = "";
      try {
        localKey = localStorage.getItem(KEY_STORAGE) || "";
      } catch (e) {}
      return {
        proxyUrl: (cfg.proxyUrl || "").trim(),
        apiKey: (localKey || cfg.apiKey || "").trim(),
        model: (cfg.model || "gemini-2.5-flash").trim(),
      };
    }

    function updateStatusPill() {
      if (!statusPill) return;
      const api = getApiConfig();
      if (api.proxyUrl || api.apiKey) {
        statusPill.textContent = "● Đã kết nối Gemini AI · Hỏi đáp mọi chủ đề";
      } else {
        statusPill.textContent = "● Trợ lý nhà Haha · Bấm ⚙️ để mở rộng Gemini AI";
      }
    }

    function appendMessage(role, text, extraClass) {
      const bubble = el("div", "gemini-msg " + (role === "user" ? "is-user" : "is-bot") + (extraClass ? " " + extraClass : ""), text);
      messagesEl.appendChild(bubble);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return bubble;
    }

    function buildSiteContextSnapshot() {
      const baby = (typeof CONFIG !== "undefined" && CONFIG.baby) || {};
      const live = computeLiveMilestone(baby.birthDate || "11/07/2026");
      const season = resolveSeasonName(activeSeasonMode);
      const sMeta = SEASON_META[season] || SEASON_META.winter;
      const lunarDateEl = document.getElementById("weather-lunar-date");
      const dayQualEl = document.getElementById("weather-day-quality");
      const tempEl = document.getElementById("weather-temp");
      const descEl = document.getElementById("weather-desc");
      const cityEl = document.getElementById("weather-city-label");
      return {
        todayVN: formatVietnamLongDate(new Date()),
        babyName: (baby.fullName || "Phạm Nhật Duy") + " (" + (baby.nickname || "Haha") + ")",
        birthDate: baby.birthDate || "11/07/2026",
        ageLine: live ? live.milestoneLine.replace(/✦/g, "").trim() : "5 tháng tuổi",
        daysTogether: live ? live.daysTogether : 153,
        nextTarget: live ? live.nextTargetTitle : "Haha tròn 6 tháng tuổi",
        seasonName: sMeta.name || "Mùa Giáng Sinh",
        lunarText: lunarDateEl ? lunarDateEl.textContent : "",
        dayQuality: dayQualEl ? dayQualEl.textContent : "",
        weatherSummary:
          (cityEl ? cityEl.textContent : "Việt Nam") +
          " · " +
          (tempEl ? tempEl.textContent : "") +
          " " +
          (descEl ? descEl.textContent : ""),
      };
    }

    function answerLocally(question) {
      const q = question.toLowerCase();
      const ctx = buildSiteContextSnapshot();

      if (/mấy tháng|bao nhiêu ngày|sinh ngày|tuổi|sinh nhật|mốc tiếp|sắp tới|haha là ai/.test(q)) {
        return (
          "👶 Bé " + ctx.babyName + " sinh ngày " + ctx.birthDate + ".\n" +
          "• Tính đến hôm nay (" + ctx.todayVN + "), con đã bên cả nhà được " + ctx.daysTogether + " ngày (" + ctx.ageLine + ")!\n" +
          "• Cột mốc sắp tới là: " + ctx.nextTarget + " (ông bà có thể xem đồng hồ đếm ngược ngay cuối trang nhé ♥)."
        );
      }
      if (/chủ đề|đổi màu|nhạc|bài hát|tết|giáng sinh|trung thu|quốc khánh|gửi bài/.test(q)) {
        return (
          "🎵 Để đổi chủ đề ngày lễ & nhạc nền rất dễ ạ:\n" +
          "1. Bấm vào nút Hộp Nhạc (góc dưới bên phải, ngay trên nút Âm thanh).\n" +
          "2. Chọn dịp lễ Việt Nam (Giáng Sinh, Tết, 30/4, 1/6, 27/7, 2/9, Trung Thu, 23/11) — toàn bộ màu sắc, nhạc, ảnh bìa Ghibli AI, lá thư và hiệu ứng sẽ tự đổi đồng bộ!\n" +
          "3. Ông bà cũng có thể bấm “Gửi 1 bài hát tới bé Ha” ở cuối hộp nhạc để tặng file nhạc hoặc link YouTube."
        );
      }
      if (/âm lịch|thời tiết|ngày đẹp|hoàng đạo|mưa|nắng|giờ/.test(q)) {
        return (
          "🌙 Thông tin hôm nay (" + ctx.todayVN + "):\n" +
          (ctx.lunarText ? "• " + ctx.lunarText + (ctx.dayQuality ? " (" + ctx.dayQuality + ")" : "") + "\n" : "") +
          (ctx.weatherSummary.trim() ? "• Thời tiết: " + ctx.weatherSummary + "\n" : "") +
          "👉 Mẹo: Chạm vào nút mũi tên viền trái màn hình để xem dự báo 10 ngày tới, lịch Âm Dương chi tiết, giờ Hoàng Đạo & các ngày lễ sắp tới nhé!"
        );
      }
      if (/góp ảnh|tải ảnh|lời chúc|bình luận|thả tim|cảm xúc|tạo thiệp/.test(q)) {
        return (
          "📸 Cả nhà có thể lưu và chia sẻ kỷ niệm cực tiện:\n" +
          "• Xem & tải ảnh: Chạm vào bất kỳ bức ảnh nào để xem lớn, đọc “Haha thì thầm”, thả cảm xúc ở góc phải dưới, bấm nút mũi tên tải về hoặc bấm “Tạo thiệp” đóng khung gửi Zalo.\n" +
          "• Góp thêm ảnh: Cuối mỗi chương tháng đều có nút “+ Góp thêm ảnh”.\n" +
          "• Gửi lời chúc: Kéo xuống mục “Lời chúc của gia đình” để gửi lời chúc hoặc bấm “Thơm má Haha”!"
        );
      }
      if (/bí mật|tính năng|mẹo|hướng dẫn|dùng|làm gì|ghibli|chiếu|hộp quà|nến|quẻ/.test(q)) {
        return (
          "✨ Những điều thú vị ẩn trên trang kỷ niệm nhà Haha:\n" +
          "• Ảnh bìa đầu tiên tự biến hóa sang phong cách hoạt hình Ghibli AI theo từng dịp lễ (chạm vào để vuốt xem cả 2 ảnh!).\n" +
          "• Chạm 5 lần liên tiếp vào chữ HAHA đầu trang -> Mưa sticker mặt Haha + tiếng cười giòn tan!\n" +
          "• Nhấn đúp bất kỳ đâu trên màn hình -> Pháo bông & hiệu ứng lễ hội.\n" +
          "• Chạm nút ▶ Chiếu khi xem ảnh -> Trình chiếu toàn màn hình điện ảnh.\n" +
          "• Còn có Rút quẻ năng lượng cào nhũ vàng, Ghép ảnh 3x3, Mở Hộp Quà 3D và Thổi nến qua micro điện thoại nữa đó!"
        );
      }
      return null;
    }

    async function askGeminiRemote(question) {
      const api = getApiConfig();
      const ctx = buildSiteContextSnapshot();
      const systemInstruction =
        "Bạn là Trợ lý ảo Gemini thân thiện, ấm áp của trang web kỷ niệm gia đình bé " +
        ctx.babyName +
        " (sinh " +
        ctx.birthDate +
        ", hiện " +
        ctx.daysTogether +
        " ngày tuổi, " +
        ctx.ageLine +
        ", hôm nay " +
        ctx.todayVN +
        ", chủ đề đang bật: " +
        ctx.seasonName +
        ", " +
        ctx.lunarText +
        ", thời tiết: " +
        ctx.weatherSummary +
        "). Trả lời ngắn gọn, dễ hiểu bằng tiếng Việt lịch sự lễ phép (xưng con/em hoặc trợ lý với ông bà và gia đình). " +
        "Trang web có các tính năng: ảnh bìa Ghibli AI tự chuyển sau 3s, hộp nhạc & 8 chủ đề ngày lễ VN ở góc dưới phải, bảng thời tiết 10 ngày & lịch Âm Dương ở viền trái, nút mục lục ở góc trên trái, chạm 5 lần chữ HAHA, nhấn đúp bắn pháo hoa, rút quẻ năng lượng, ghép ảnh 3x3, mở hộp quà 3D, thổi nến qua micro, xem ảnh lớn có nút Chiếu điện ảnh & Tạo thiệp Zalo. Bạn có thể trả lời cả câu hỏi về trang web lẫn mọi kiến thức đời sống bên ngoài như Gemini.";

      if (api.proxyUrl) {
        const res = await fetch(api.proxyUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: question, systemInstruction: systemInstruction, history: chatHistory.slice(-6) }),
        });
        if (!res.ok) throw new Error("Proxy HTTP " + res.status);
        const data = await res.json();
        if (data && data.reply) return String(data.reply).trim();
        throw new Error("Empty proxy reply");
      }

      if (!api.apiKey) return null;

      const endpoint =
        "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(api.model) +
        ":generateContent?key=" +
        encodeURIComponent(api.apiKey);

      const contents = chatHistory.slice(-6).map(function (m) {
        return { role: m.role === "user" ? "user" : "model", parts: [{ text: m.text }] };
      });
      contents.push({ role: "user", parts: [{ text: question }] });

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 420 },
        }),
      });
      if (!res.ok) throw new Error("Gemini HTTP " + res.status);
      const data = await res.json();
      const text =
        data &&
        data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts &&
        data.candidates[0].content.parts.map(function (p) { return p.text || ""; }).join("").trim();
      if (!text) throw new Error("Empty Gemini text");
      return text;
    }

    async function handleQuestion(rawText) {
      const question = String(rawText || "").trim();
      if (!question || isSending) return;
      isSending = true;
      appendMessage("user", question);
      inputEl.value = "";

      const api = getApiConfig();
      const localMatch = answerLocally(question);

      // Nếu đã kết nối Gemini API thật -> ưu tiên hỏi trực tiếp Gemini (cả câu trong web lẫn câu ngoài đời!)
      if (api.proxyUrl || api.apiKey) {
        const typingEl = appendMessage("bot", "✨ Gemini đang suy nghĩ...", "is-typing");
        try {
          const reply = await askGeminiRemote(question);
          typingEl.remove();
          const finalReply = reply || localMatch || "Mình chưa kịp hiểu câu hỏi này, cả nhà hỏi lại rõ hơn một chút nha ♥";
          appendMessage("bot", finalReply);
          chatHistory.push({ role: "user", text: question }, { role: "model", text: finalReply });
        } catch (err) {
          typingEl.remove();
          const fallback =
            localMatch ||
            "⚠️ Kết nối Gemini API tạm thời chưa phản hồi (có thể API key chưa đúng hoặc hết lượt). Cả nhà kiểm tra lại ở biểu tượng ⚙️ góc trên nhé!";
          appendMessage("bot", fallback);
        } finally {
          isSending = false;
        }
        return;
      }

      // Không có API key -> trả lời tức thì bằng bộ não Trợ lý nhà Haha tích hợp sẵn
      const typingEl = appendMessage("bot", "✨ Đang tra cứu thông tin nhà Haha...", "is-typing");
      setTimeout(function () {
        typingEl.remove();
        if (localMatch) {
          appendMessage("bot", localMatch);
        } else {
          appendMessage(
            "bot",
            "💛 Hiện trợ lý đang ở chế độ Hướng dẫn trang web nhà Haha (không cần API key).\n" +
              "• Cả nhà có thể chạm các câu hỏi gợi ý bên dưới về bé Haha, lịch Âm, thời tiết, đổi chủ đề & nhạc.\n" +
              "• Để hỏi đáp tự do mọi kiến thức ngoài trang web như Gemini thật, hãy bấm biểu tượng ⚙️ ở góc trên khung chat và dán Gemini API key miễn phí (từ aistudio.google.com) nhé!"
          );
        }
        isSending = false;
      }, 280);
    }

    function openModal() {
      modal.hidden = false;
      toggleBtn.setAttribute("aria-expanded", "true");
      document.body.classList.add("no-scroll");
      updateStatusPill();
      if (!messagesEl.childElementCount) {
        const ctx = buildSiteContextSnapshot();
        appendMessage(
          "bot",
          "✨ Xin chào cả nhà! Mình là Trợ lý Gemini của trang kỷ niệm bé " +
            ctx.babyName +
            ".\nCả nhà có thể bấm nhanh các câu hỏi gợi ý bên dưới hoặc gõ bất kỳ thắc mắc nào để mình hỗ trợ ngay nhé! ♥"
        );
      }
      setTimeout(function () {
        inputEl.focus();
      }, 120);
    }

    function closeModal() {
      if (modal.hidden) return;
      modal.hidden = true;
      toggleBtn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("no-scroll");
    }

    toggleBtn.addEventListener("click", function () {
      hapticTap(8);
      if (modal.hidden) openModal();
      else closeModal();
    });
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.querySelectorAll("[data-gemini-close]").forEach(function (n) {
      n.addEventListener("click", closeModal);
    });

    if (settingsBtn && settingsBox) {
      settingsBtn.addEventListener("click", function () {
        settingsBox.hidden = !settingsBox.hidden;
        if (!settingsBox.hidden && keyInput) {
          keyInput.value = getApiConfig().apiKey;
          keyInput.focus();
        }
      });
    }

    if (keySaveBtn && keyInput) {
      keySaveBtn.addEventListener("click", function () {
        const val = keyInput.value.trim();
        try {
          if (val) localStorage.setItem(KEY_STORAGE, val);
          else localStorage.removeItem(KEY_STORAGE);
        } catch (e) {}
        updateStatusPill();
        if (settingsBox) settingsBox.hidden = true;
        appendMessage(
          "bot",
          val
            ? "✅ Đã kết nối Gemini AI thành công! Từ giờ cả nhà có thể hỏi mình mọi thứ như Gemini thật luôn nhé ✨"
            : "Đã xóa API key, trở về chế độ Trợ lý hướng dẫn nhà Haha cơ bản."
        );
      });
    }

    if (suggestionsEl) {
      suggestionsEl.querySelectorAll(".gemini-chip").forEach(function (chip) {
        chip.addEventListener("click", function () {
          const q = chip.getAttribute("data-q") || chip.textContent;
          handleQuestion(q);
        });
      });
    }

    formEl.addEventListener("submit", function (ev) {
      ev.preventDefault();
      handleQuestion(inputEl.value);
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !modal.hidden) {
        closeModal();
      }
    });
  }

  /* --------------------------------------------------------------------------
     TẢI TRƯỚC NHẸ NHÀNG ẢNH NỀN CÁC DỊP LỄ LÚC RẢNH (CHUYỂN CHỦ ĐỀ 0ms KHÔNG CHỚP)
     -------------------------------------------------------------------------- */
  function preloadFestivalBackdropsOnIdle() {
    const urls = [
      "assets/photos/bg-spring-tet.jpg",
      "assets/photos/bg-vietnam-fest.jpg",
      "assets/photos/bg-summer-sun.jpg",
      "assets/photos/bg-gratitude-lotus.jpg",
      "assets/photos/bg-autumn-moon.jpg",
      "assets/photos/bg-heritage-vn.jpg",
    ];
    const run = function () {
      urls.forEach(function (u) {
        const im = new Image();
        im.decoding = "async";
        im.src = u;
      });
    };
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(run, { timeout: 4000 });
    } else {
      setTimeout(run, 3200);
    }
  }

  /* --------------------------------------------------------------------------
     Khởi chạy trang
     -------------------------------------------------------------------------- */
  function init() {
    if (typeof CONFIG === "undefined") {
      console.error("Không tìm thấy CONFIG từ content.js");
      return;
    }

    applyMeta(CONFIG.meta);
    renderHero(CONFIG.baby);
    renderLetter(CONFIG.letter);
    renderDailyFortune(CONFIG.dailyFortune);
    renderMilestones(CONFIG.milestones);
    renderTimeline(CONFIG.timeline, CONFIG.months);
    renderVideos(CONFIG.videos);
    renderFiveLoves(CONFIG.loves || CONFIG.fiveLoves);
    renderPuzzle(CONFIG.puzzle);
    renderWishes(CONFIG.wishes);
    renderClosing(CONFIG.closing);
    initReveal();
    initScrollProgress();
    initOffscreenAnimationPause();
    snowField.init();
    confettiField.init();
    hahaStickers.init();
    festiveAudio.init();
    initPlaylistModal();
    initQuickToc();
    initBackToTopFab();
    initDayNightLighting();
    initSeasonSwitcher();
    initSnowIntro();
    initLiveWeather();
    initCandleModal();
    initMemoryCinema();
    initChapterWhisperPill();
    initGeminiAssistant();
    initChromeAutoDim();
    initShakeGlobe();
    initGlobalDoubleClickMagic();
    preloadFestivalBackdropsOnIdle();
    photoReactions.syncFromCloud();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
