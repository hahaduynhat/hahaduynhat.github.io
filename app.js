/* ==========================================================================
   APP.JS — Đọc CONFIG từ content.js, dựng trang, tuyết rơi lấp lánh,
            pháo giấy lễ hội, nhấn đúp mọi khoảng trống & âm thanh Giáng Sinh
   ========================================================================== */
(function () {
  "use strict";

  var activeSeasonMode = "auto";

  // Chống zoom ngoài ý muốn trên iPhone/iPad Safari & PWA (giữ mượt khi chạm liên tiếp)
  try {
    document.addEventListener("gesturestart", function (e) { e.preventDefault(); }, { passive: false });
    document.addEventListener("gesturechange", function (e) { e.preventDefault(); }, { passive: false });
  } catch (e) {}

  function escapeHtmlSafe(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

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

  // Bộ tải ảnh bền vững: tự thử lại 3 lần (600ms -> 1500ms -> 3000ms) + tự phục hồi khi đổi Tab Tháng hoặc có mạng lại!
  const reliablePhotoWatchers = [];
  function attachReliablePhotoLoader(img, rawSrc, wrapEl, onPermFail) {
    if (!img || !rawSrc) return;
    let retryCount = 0;
    let retryTimer = null;
    let permFailed = false;
    let retryBtn = null;
    const delays = [600, 1500, 3000];

    function setSrcWithRetry(attempt) {
      const sep = rawSrc.indexOf("?") >= 0 ? "&" : "?";
      img.src = attempt > 0 ? rawSrc + sep + "r=" + attempt + "_" + Date.now() : rawSrc;
    }

    function clearRetryUi() {
      permFailed = false;
      img.hidden = false;
      if (retryBtn && retryBtn.parentNode) {
        retryBtn.remove();
        retryBtn = null;
      }
    }

    function triggerManualOrAutoRetry(resetCounter) {
      clearTimeout(retryTimer);
      if (resetCounter) retryCount = 0;
      clearRetryUi();
      setSrcWithRetry(retryCount + 1);
    }

    img.addEventListener("load", function () {
      if (img.naturalWidth > 0) {
        clearTimeout(retryTimer);
        clearRetryUi();
      }
    });

    img.addEventListener("error", function () {
      if (retryCount < delays.length) {
        const delay = delays[retryCount];
        retryCount += 1;
        clearTimeout(retryTimer);
        retryTimer = setTimeout(function () {
          setSrcWithRetry(retryCount);
        }, delay);
        return;
      }
      permFailed = true;
      if (typeof onPermFail === "function") onPermFail();
      if (wrapEl && !retryBtn) {
        img.hidden = true;
        retryBtn = el("button", "photo-retry-btn", "↻ Chạm để tải lại ảnh");
        retryBtn.type = "button";
        retryBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          triggerManualOrAutoRetry(true);
        });
        wrapEl.appendChild(retryBtn);
      }
    });

    reliablePhotoWatchers.push({
      img: img,
      retryIfNeeded: function () {
        if (!document.body.contains(img)) return;
        if (permFailed || !img.complete || img.naturalWidth === 0) {
          triggerManualOrAutoRetry(true);
        }
      },
    });
  }

  if (typeof window !== "undefined") {
    window.addEventListener("online", function () {
      reliablePhotoWatchers.forEach(function (w) {
        w.retryIfNeeded();
      });
    });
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
    "newyear-gold": {
      id: "newyear-gold",
      name: "Đêm Pháo Hoa & Hoàng Kim 1/1",
      accent: "#1E3A6E",
      soft: "#EAF1FC",
      orb: "linear-gradient(135deg, #1E3A6E 0%, #E5AA2B 100%)",
      swatches: ["#1E3A6E", "#E5AA2B", "#FFE382"],
      dot: "#E5AA2B",
      snow: {
        countDesktop: 44,
        countMobile: 24,
        speed: 0.92,
        wind: 0.25,
        swayAmp: 0.78,
        shapes: ["star-5", "bokeh", "star-4", "ribbon"],
        palette: [[255, 226, 122], [230, 172, 44], [156, 198, 255], [255, 252, 240]],
      },
      fx: {
        burstGlyphs: ["🎆", "✦", "★", "✨", "♥"],
        burstColors: ["#1E3A6E", "#E5AA2B", "#FFE382", "#FFFFFF"],
        confettiColors: ["#1E3A6E", "#E5AA2B", "#FFE382", "#9CC6FF", "#FFFFFF"],
        heartFill: "#D49218",
        heartShade: "#99650A",
        heartHighlight: "#FFE89E",
        heartSpark: "#1E3A6E",
        stickerRing: "#E5AA2B",
        stickerGlow: "rgba(229, 170, 43, 0.45)",
        magicToast: "🎆 Happy New Year! Chúc gia đình Haha năm mới rực rỡ & vạn điều tốt đẹp! ♥",
      },
    },
    "rose-blossom": {
      id: "rose-blossom",
      name: "Hoa Hồng Phấn & Nắng Dịu",
      accent: "#9E264C",
      soft: "#FDECF1",
      orb: "linear-gradient(135deg, #9E264C 0%, #E58BA6 100%)",
      swatches: ["#9E264C", "#D46684", "#F7D48E"],
      dot: "#D46684",
      snow: {
        countDesktop: 40,
        countMobile: 22,
        speed: 0.72,
        wind: 0.28,
        swayAmp: 0.92,
        shapes: ["peach-petal", "lotus-petal", "heart-snow", "bokeh"],
        palette: [[244, 138, 168], [255, 196, 214], [247, 212, 142], [255, 242, 246]],
      },
      fx: {
        burstGlyphs: ["🌹", "💐", "🌷", "💖", "✦"],
        burstColors: ["#9E264C", "#D46684", "#F7D48E", "#FFD0DE", "#FFFFFF"],
        confettiColors: ["#9E264C", "#D46684", "#F7D48E", "#F9AFC4", "#FFFFFF"],
        heartFill: "#C93B68",
        heartShade: "#8F1E42",
        heartHighlight: "#FFC2D4",
        heartSpark: "#F7D48E",
        stickerRing: "#D46684",
        stickerGlow: "rgba(212, 102, 132, 0.44)",
        magicToast: "💐 Gửi ngàn đóa hoa yêu thương tới Bà, Mẹ và các cô dì bên bé Haha! ♥",
      },
    },
    "halloween-magic": {
      id: "halloween-magic",
      name: "Đêm Bí Ngô Cổ Tích 31/10",
      accent: "#522374",
      soft: "#F3E9FA",
      orb: "linear-gradient(135deg, #522374 0%, #E36B1E 100%)",
      swatches: ["#522374", "#E36B1E", "#FFDC78"],
      dot: "#E36B1E",
      snow: {
        countDesktop: 40,
        countMobile: 22,
        speed: 0.84,
        wind: 0.32,
        swayAmp: 0.86,
        shapes: ["star-5", "autumn-leaf", "firefly", "lantern"],
        palette: [[242, 136, 48], [164, 110, 224], [255, 220, 120], [255, 240, 200]],
      },
      fx: {
        burstGlyphs: ["🎃", "🍬", "🍭", "⭐", "✨"],
        burstColors: ["#522374", "#E36B1E", "#FFDC78", "#B388EB", "#FFFFFF"],
        confettiColors: ["#522374", "#E36B1E", "#FFDC78", "#B388EB", "#FF9A52"],
        heartFill: "#E36B1E",
        heartShade: "#A8490E",
        heartHighlight: "#FFD0A6",
        heartSpark: "#B388EB",
        stickerRing: "#E36B1E",
        stickerGlow: "rgba(227, 107, 30, 0.45)",
        magicToast: "🎃 Trick or Treat! Phát thật nhiều kẹo ngọt cho chú bí ngô nhỏ Haha nha! ✨",
      },
    },
    "teachers-blue": {
      id: "teachers-blue",
      name: "Xanh Lam Tri Ân & Nắng Thu 20/11",
      accent: "#1D4B7A",
      soft: "#E8F2FC",
      orb: "linear-gradient(135deg, #1D4B7A 0%, #DF9E2C 100%)",
      swatches: ["#1D4B7A", "#DF9E2C", "#FBE086"],
      dot: "#DF9E2C",
      snow: {
        countDesktop: 36,
        countMobile: 20,
        speed: 0.68,
        wind: 0.22,
        swayAmp: 0.8,
        shapes: ["autumn-leaf", "star-4", "bokeh", "lotus-petal"],
        palette: [[242, 196, 86], [136, 188, 242], [255, 242, 194], [255, 255, 255]],
      },
      fx: {
        burstGlyphs: ["📖", "🌻", "💐", "✦", "♥"],
        burstColors: ["#1D4B7A", "#DF9E2C", "#FBE086", "#88BCF2", "#FFFFFF"],
        confettiColors: ["#1D4B7A", "#DF9E2C", "#FBE086", "#88BCF2", "#FFFFFF"],
        heartFill: "#DF9E2C",
        heartShade: "#A36B12",
        heartHighlight: "#FFF0B8",
        heartSpark: "#1D4B7A",
        stickerRing: "#DF9E2C",
        stickerGlow: "rgba(29, 75, 122, 0.4)",
        magicToast: "📖 Mừng Ngày Nhà Giáo Việt Nam 20/11 — gửi muôn đóa hoa tri ân ấm áp! ♥",
      },
    },
    "tet-golden-apricot": {
      id: "tet-golden-apricot",
      name: "Hoàng Mai Vàng & Quýt Xuân Ấm",
      accent: "#B85C0B",
      soft: "#FFF1D6",
      orb: "linear-gradient(135deg, #E3A018 0%, #D4472B 100%)",
      swatches: ["#B85C0B", "#E3A018", "#D4472B"],
      dot: "#E3A018",
      snow: {
        countDesktop: 44,
        countMobile: 24,
        speed: 0.78,
        wind: 0.3,
        swayAmp: 0.9,
        shapes: ["apricot-petal", "apricot-petal", "peach-petal", "lixi"],
        palette: [[255, 224, 92], [255, 184, 58], [244, 114, 72], [255, 248, 210]],
      },
      fx: {
        burstGlyphs: ["🌼", "🧧", "✨", "🍊", "♥"],
        burstColors: ["#E3A018", "#D4472B", "#FFE066", "#FF9A4D", "#FFFFFF"],
        confettiColors: ["#E3A018", "#D4472B", "#FFE066", "#FF9A4D", "#FFF6D6"],
        heartFill: "#D4472B",
        heartShade: "#9E2E18",
        heartHighlight: "#FFC6A8",
        heartSpark: "#FFE066",
        stickerRing: "#E3A018",
        stickerGlow: "rgba(227, 160, 24, 0.45)",
        magicToast: "🌼 Sắc Hoàng Mai Vàng rực rỡ — chúc cả nhà năm mới đại cát đại lợi bên Haha! ✨",
      },
    },
    "pastel-peony": {
      id: "pastel-peony",
      name: "Mẫu Đơn Tím Phấn & Ngọc Bích",
      accent: "#7D2E76",
      soft: "#F5E6F4",
      orb: "linear-gradient(135deg, #7D2E76 0%, #2A7F74 100%)",
      swatches: ["#7D2E76", "#2A7F74", "#F8D4A4"],
      dot: "#2A7F74",
      snow: {
        countDesktop: 38,
        countMobile: 22,
        speed: 0.68,
        wind: 0.24,
        swayAmp: 0.88,
        shapes: ["peach-petal", "lotus-petal", "star-4", "bokeh"],
        palette: [[228, 168, 232], [156, 226, 214], [248, 212, 164], [255, 244, 252]],
      },
      fx: {
        burstGlyphs: ["🌸", "💐", "🦋", "✦", "💖"],
        burstColors: ["#7D2E76", "#2A7F74", "#E4A8E8", "#F8D4A4", "#FFFFFF"],
        confettiColors: ["#7D2E76", "#2A7F74", "#E4A8E8", "#9CE2D6", "#F8D4A4"],
        heartFill: "#A33E9B",
        heartShade: "#6E1F68",
        heartHighlight: "#F5C2F0",
        heartSpark: "#9CE2D6",
        stickerRing: "#E4A8E8",
        stickerGlow: "rgba(125, 46, 118, 0.4)",
        magicToast: "💐 Sắc Mẫu Đơn Tím Phấn & Ngọc Bích dịu ngọt gửi tặng Bà, Mẹ và Cô! ♥",
      },
    },
    "lac-hong-crimson": {
      id: "lac-hong-crimson",
      name: "Son Trầm Lạc Hồng & Đồng Cổ",
      accent: "#7A1E1A",
      soft: "#F8E5E2",
      orb: "linear-gradient(135deg, #7A1E1A 0%, #D49A2A 100%)",
      swatches: ["#7A1E1A", "#D49A2A", "#F7D47A"],
      dot: "#D49A2A",
      snow: {
        countDesktop: 36,
        countMobile: 20,
        speed: 0.72,
        wind: 0.18,
        swayAmp: 0.62,
        shapes: ["bronze-sun", "star-5", "bokeh", "lotus-petal"],
        palette: [[247, 212, 122], [212, 154, 42], [198, 56, 48], [255, 245, 224]],
      },
      fx: {
        burstGlyphs: ["★", "🥁", "✦", "🏛️", "♥"],
        burstColors: ["#7A1E1A", "#D49A2A", "#F7D47A", "#C63830", "#FFFFFF"],
        confettiColors: ["#7A1E1A", "#D49A2A", "#F7D47A", "#C63830", "#FFF3D4"],
        heartFill: "#A3221C",
        heartShade: "#6E120E",
        heartHighlight: "#F8B6AE",
        heartSpark: "#F7D47A",
        stickerRing: "#D49A2A",
        stickerGlow: "rgba(122, 30, 26, 0.44)",
        magicToast: "🥁 Hào khí Lạc Hồng — chúc đại gia đình mình luôn vững vàng và bình an! ★",
      },
    },
    "victory-sunlight": {
      id: "victory-sunlight",
      name: "Nắng Vàng Đại Thắng & Xanh Hòa Bình",
      accent: "#195E8C",
      soft: "#E4F2FC",
      orb: "linear-gradient(135deg, #195E8C 0%, #C8242D 100%)",
      swatches: ["#195E8C", "#C8242D", "#FFE066"],
      dot: "#C8242D",
      snow: {
        countDesktop: 40,
        countMobile: 22,
        speed: 0.82,
        wind: 0.28,
        swayAmp: 0.72,
        shapes: ["star-5", "star-5", "confetti-rect", "bokeh"],
        palette: [[255, 224, 102], [200, 36, 45], [88, 178, 232], [255, 255, 255]],
      },
      fx: {
        burstGlyphs: ["🇻🇳", "★", "🕊️", "✦", "🎉"],
        burstColors: ["#195E8C", "#C8242D", "#FFE066", "#58B2E8", "#FFFFFF"],
        confettiColors: ["#195E8C", "#C8242D", "#FFE066", "#58B2E8", "#FFFFFF"],
        heartFill: "#C8242D",
        heartShade: "#8F141C",
        heartHighlight: "#FFB8BE",
        heartSpark: "#FFE066",
        stickerRing: "#FFE066",
        stickerGlow: "rgba(25, 94, 140, 0.44)",
        magicToast: "🕊️ Nắng Vàng Đại Thắng & Xanh Hòa Bình — chúc cả nhà kỳ nghỉ lễ thật rực rỡ! ★",
      },
    },
    "candy-pumpkin": {
      id: "candy-pumpkin",
      name: "Kẹo Bí Ngô Cam Rực & Xanh Cổ Tích",
      accent: "#C95212",
      soft: "#FFEBD9",
      orb: "linear-gradient(135deg, #C95212 0%, #1E746C 100%)",
      swatches: ["#C95212", "#1E746C", "#FFE07D"],
      dot: "#1E746C",
      snow: {
        countDesktop: 42,
        countMobile: 24,
        speed: 0.88,
        wind: 0.34,
        swayAmp: 0.9,
        shapes: ["lantern", "star-5", "autumn-leaf", "firefly"],
        palette: [[242, 136, 48], [62, 186, 172], [255, 224, 125], [255, 245, 224]],
      },
      fx: {
        burstGlyphs: ["🍬", "🎃", "🍭", "⭐", "✨"],
        burstColors: ["#C95212", "#1E746C", "#FFE07D", "#FF9A4D", "#FFFFFF"],
        confettiColors: ["#C95212", "#1E746C", "#FFE07D", "#FF9A4D", "#78D8CE"],
        heartFill: "#D9621C",
        heartShade: "#9E3C08",
        heartHighlight: "#FFD0A8",
        heartSpark: "#78D8CE",
        stickerRing: "#FFE07D",
        stickerGlow: "rgba(201, 82, 18, 0.44)",
        magicToast: "🍬 Kẹo Bí Ngô Cam Rực & Xanh Cổ Tích siêu ngọt tặng bé Haha nè! 🎃",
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

  function applyChristmasTheme(theme, skipSeasonSync) {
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
    if (!skipSeasonSync && typeof applySeasonAtmosphere === "function") {
      if (CHRISTMAS_THEME_ORDER.indexOf(t.id) !== -1 && document.documentElement.getAttribute("data-season")) {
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

      // 2. Tải danh sách bài hát cả nhà đã gửi chung từ Google Sheets (dùng chung 1 request cache)
      const apiUrl = getSongApiUrl();
      if (apiUrl && typeof fetch === "function") {
        (window.__hahaFetchBaseSheetRows
          ? window.__hahaFetchBaseSheetRows(apiUrl)
          : fetch(apiUrl).then(function (res) { return res.json(); }))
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
                playNextTrackInCurrentSeason();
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
        bgAudio.loop = false;
        bgAudio.preload = "auto";
        bgAudio.volume = 0;
        // Khi phát hết bài -> tự chuyển bài tiếp theo trong chủ đề đang mở (chỉ lặp lại nếu chủ đề có 1 bài!)
        bgAudio.addEventListener("ended", function () {
          if (enabled && !pausedByVideo && !isYoutubeTrack(getCurrentTrack())) {
            playNextTrackInCurrentSeason();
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

    const isIOSDevice =
      typeof navigator !== "undefined" &&
      (/iPad|iPhone|iPod/.test(navigator.userAgent || "") ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    let currentYtVol = TARGET_YT_VOLUME;
    let giftRestoreTimer = null;
    let giftDucked = false;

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
        if (targetYt > 0) {
          try { ytPlayer.unMute(); } catch (e) {}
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
      const wasDucked = giftDucked;
      giftDucked = false;
      if (!enabled || pausedByVideo) return;

      const track = getCurrentTrack();
      if (isYoutubeTrack(track)) {
        if (ytPlayer && ytReady) {
          try {
            ytPlayer.unMute();
            if (wasDucked && isIOSDevice) {
              ytPlayer.setVolume(TARGET_YT_VOLUME);
              ytPlayer.playVideo();
            } else {
              if (typeof ytPlayer.getPlayerState === "function" && ytPlayer.getPlayerState() !== 1) {
                ytPlayer.playVideo();
              }
              fadeBgVolume(TARGET_BG_VOLUME, durationMs || 850);
            }
          } catch (e) {}
        }
        return;
      }

      const audio = getBgAudio(track.src);
      audio.muted = false;
      if (audio.paused) {
        audio.volume = isIOSDevice ? TARGET_BG_VOLUME : 0.03;
        const p = audio.play();
        if (p && typeof p.then === "function") {
          p.then(function () {
            if (!isIOSDevice) fadeBgVolume(TARGET_BG_VOLUME, durationMs || 850);
          }).catch(function () {});
        }
      } else if (!isIOSDevice) {
        fadeBgVolume(TARGET_BG_VOLUME, durationMs || 850);
      } else {
        audio.volume = TARGET_BG_VOLUME;
      }
    }

    function startBgMusic(fadeInMs) {
      if (!enabled || pausedByVideo) return;
      giftDucked = false;
      const track = getCurrentTrack();
      if (isYoutubeTrack(track)) {
        if (bgAudio && !bgAudio.paused) {
          bgAudio.pause();
        }
        loadYoutubeApi();
        if (ytPlayer && ytReady) {
          try {
            ytPlayer.unMute();
            if (currentYtId !== track.youtubeId) {
              currentYtId = track.youtubeId;
              ytPlayer.loadVideoById(track.youtubeId);
            } else {
              ytPlayer.playVideo();
            }
            if (isIOSDevice) {
              currentYtVol = TARGET_YT_VOLUME;
              ytPlayer.setVolume(TARGET_YT_VOLUME);
            } else {
              currentYtVol = 4;
              ytPlayer.setVolume(4);
              fadeBgVolume(TARGET_BG_VOLUME, fadeInMs || 900);
            }
          } catch (e) {}
        } else {
          pendingYtId = track.youtubeId;
        }
        return;
      }

      stopYoutubeImmediate();
      const audio = getBgAudio(track.src);
      audio.muted = false;
      audio.volume = isIOSDevice ? TARGET_BG_VOLUME : 0.02;
      const p = audio.play();
      if (p && typeof p.then === "function") {
        p.then(function () {
          if (!isIOSDevice) fadeBgVolume(TARGET_BG_VOLUME, fadeInMs || 1000);
        }).catch(function () {});
      } else if (!isIOSDevice) {
        fadeBgVolume(TARGET_BG_VOLUME, fadeInMs || 1000);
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
        giftDucked = true;
        const track = getCurrentTrack();
        if (isIOSDevice) {
          // Trên iPhone/iPad, trình duyệt khóa audio.volume -> tạm ẩn nhạc nền trong lúc riser + nổ quà để hiệu ứng rõ 100%, xong tự bật lại!
          if (isYoutubeTrack(track)) {
            if (ytPlayer && ytReady) {
              try { ytPlayer.mute(); } catch (e) {}
            }
          } else if (bgAudio && !bgAudio.paused) {
            try { bgAudio.pause(); } catch (e) {}
          }
        } else {
          // Desktop & Android: giảm mượt âm lượng xuống cực nhẹ (~6%) cho mọi chủ đề (cả MP3 và YouTube)
          fadeBgVolume(0.025, 220);
        }
        // Dự phòng an toàn tuyệt đối: luôn tự khôi phục âm lượng đầy đủ sau màn mở quà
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

    function selectTrack(index, isAutoAdvance) {
      const list = getTracks();
      if (index < 0 || index >= list.length) return;
      const changed = currentTrackIndex !== index;
      currentTrackIndex = index;
      const track = list[currentTrackIndex];
      applyChristmasTheme(track.theme, true);
      ensureContext();
      if (!isAutoAdvance) {
        playSparkle();
      }
      if (snowField && typeof snowField.flurry === "function") {
        snowField.flurry(isAutoAdvance ? 1600 : 2800, isAutoAdvance ? 18 : 32);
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
        (isAutoAdvance ? "♫ Tự chuyển bài: " : "♫ ") +
          track.title +
          " · Sắc màu " +
          track.theme.name +
          " ✦",
        3200
      );
    }

    // Tự động chuyển sang bài kế tiếp trong chủ đề đang chọn khi bài hiện tại phát hết
    // (Nếu chủ đề hiện tại chỉ có đúng 1 bài hát -> phát lặp lại bài đó mượt mà!)
    function playNextTrackInCurrentSeason() {
      if (!enabled || pausedByVideo) return;
      const list = getTracks();
      if (!list.length) return;
      const curSeason =
        typeof resolveSeasonName === "function"
          ? resolveSeasonName(activeSeasonMode)
          : "winter";
      const matchingIndices = [];
      for (let i = 0; i < list.length; i += 1) {
        if (trackFitsSeason(list[i], curSeason)) {
          matchingIndices.push(i);
        }
      }
      if (matchingIndices.length <= 1) {
        const curTrack = getCurrentTrack();
        if (isYoutubeTrack(curTrack)) {
          try {
            if (ytPlayer && ytReady) {
              ytPlayer.seekTo(0);
              ytPlayer.playVideo();
            }
          } catch (e) {}
        } else if (bgAudio) {
          bgAudio.currentTime = 0;
          bgAudio.play().catch(function () {});
        }
        return;
      }
      const curPos = matchingIndices.indexOf(currentTrackIndex);
      const nextIdx = matchingIndices[(curPos + 1) % matchingIndices.length];
      selectTrack(nextIdx, true);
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

    // Tự động chuyển bài hát ngay trong thao tác chọn chủ đề mới, phân biệt tuyệt đối trạng thái Bật / Tắt âm thanh!
    function switchToSeasonMusic(seasonKey, silentInit) {
      const list = getTracks();
      if (!list.length) return;

      // Ưu tiên bài hát dành riêng cho đúng dịp lễ (track.season === seasonKey) trước bài dùng chung nhiều dịp
      let nextIdx = -1;
      for (let i = 0; i < list.length; i += 1) {
        if (!list[i].isContributed && list[i].season === seasonKey) {
          nextIdx = i;
          break;
        }
      }
      if (nextIdx === -1) {
        for (let i = 0; i < list.length; i += 1) {
          if (trackFitsSeason(list[i], seasonKey)) {
            nextIdx = i;
            break;
          }
        }
      }
      if (nextIdx === -1) nextIdx = 0;

      const cur = list[currentTrackIndex];
      if (nextIdx === currentTrackIndex && trackFitsSeason(cur, seasonKey)) return;

      const nextTrack = list[nextIdx];
      currentTrackIndex = nextIdx;
      applyChristmasTheme(nextTrack.theme, true);

      // Nếu người dùng đang TẮT âm thanh -> CHỈ đổi sẵn bài hát đang chọn theo chủ đề mới, tuyệt đối KHÔNG tự phát!
      if (!enabled || pausedByVideo) {
        stopBgMusic(true);
        if (typeof onPlaylistChange === "function") onPlaylistChange();
        return;
      }

      // Nếu người dùng đang BẬT âm thanh -> dừng bài cũ và phát NGAY bài của chủ đề mới đồng bộ trong thao tác nhấn (không bị chặn autoplay!)
      if (fadeTimer) {
        clearInterval(fadeTimer);
        fadeTimer = null;
      }
      if (bgAudio && !bgAudio.paused) {
        try { bgAudio.pause(); } catch (e) {}
      }
      if (!isYoutubeTrack(nextTrack)) {
        stopYoutubeImmediate();
      } else {
        currentYtId = "";
      }
      startBgMusic(750);
      if (typeof onPlaylistChange === "function") onPlaylistChange();
      if (!silentInit) {
        magicToast.show("♫ Đang phát nhạc chủ đề mới: " + nextTrack.title + " ✦", 2800);
      }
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

    let gameBgmTimer = null;
    let gameBgmPausedBg = false;

    function stopGameBgm() {
      if (gameBgmTimer) {
        clearInterval(gameBgmTimer);
        gameBgmTimer = null;
      }
      if (gameBgmPausedBg) {
        gameBgmPausedBg = false;
        resumeAfterVideo();
      }
    }

    function startGameBgm(mode, seasonKey) {
      stopGameBgm();
      if (!enabled || pausedByVideo) return;
      const ac = ensureContext();
      if (!ac) return;
      pauseForVideo();
      gameBgmPausedBg = true;

      const s = seasonKey || "winter";
      const scales = {
        winter: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5],
        spring: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5], // ngũ cung xuân
        halloween: [440.0, 466.16, 554.37, 587.33, 659.25, 880.0],
        autumn: [493.88, 554.37, 659.25, 739.99, 880.0, 987.77],
        summer: [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66],
      };
      const notes = scales[s] || scales.winter;
      const fastModes = { tetris: 240, snake: 250, catch: 220 };
      const stepMs = fastModes[mode] || 360;
      const patterns = {
        tetris: [0, 2, 4, 3, 2, 4, 5, 4, 3, 2, 1, 2],
        snake: [0, 1, 2, 4, 2, 1, 3, 5, 4, 2],
        catch: [2, 4, 5, 4, 2, 5, 3, 4],
        2048: [0, 2, 3, 5, 4, 2, 1, 3],
        xo: [0, 3, 2, 4, 5, 3, 1, 2],
        puzzle: [0, 2, 4, 5, 4, 2, 1, 3],
      };
      const pat = patterns[mode] || patterns.puzzle;
      let stepIdx = 0;

      gameBgmTimer = setInterval(function () {
        if (!enabled || document.hidden) return;
        try {
          if (ac.state === "suspended") ac.resume().catch(function () {});
          const now = ac.currentTime;
          const freq = notes[pat[stepIdx % pat.length] % notes.length];
          stepIdx += 1;
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = fastModes[mode] ? "triangle" : "sine";
          osc.frequency.setValueAtTime(freq, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.022, now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0006, now + (stepMs / 1000) * 0.92);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(now);
          osc.stop(now + (stepMs / 1000) * 0.95);
        } catch (e) {}
      }, stepMs);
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
      startGameBgm: startGameBgm,
      stopGameBgm: stopGameBgm,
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
      newyear: {
        countDesktop: 44,
        countMobile: 24,
        speed: 0.9,
        wind: 0.26,
        swayAmp: 0.82,
        shapes: ["star-5", "ribbon", "bokeh", "star-4"],
        palette: [[255, 224, 112], [230, 172, 46], [164, 206, 255], [255, 248, 224]],
      },
      womensday: {
        countDesktop: 42,
        countMobile: 22,
        speed: 0.68,
        wind: 0.28,
        swayAmp: 0.96,
        shapes: ["peach-petal", "lotus-petal", "heart-snow", "bokeh"],
        palette: [[246, 136, 168], [255, 192, 212], [248, 212, 146], [234, 96, 136]],
      },
      vnwomen: {
        countDesktop: 42,
        countMobile: 22,
        speed: 0.68,
        wind: 0.28,
        swayAmp: 0.96,
        shapes: ["peach-petal", "lotus-petal", "heart-snow", "bokeh"],
        palette: [[246, 136, 168], [255, 192, 212], [248, 212, 146], [234, 96, 136]],
      },
      hungkings: {
        countDesktop: 36,
        countMobile: 20,
        speed: 0.68,
        wind: 0.24,
        swayAmp: 0.78,
        shapes: ["bronze-sun", "star-5", "lotus-petal", "bokeh"],
        palette: [[234, 180, 62], [204, 48, 42], [252, 222, 140], [244, 176, 188]],
      },
      halloween: {
        countDesktop: 42,
        countMobile: 22,
        speed: 0.84,
        wind: 0.34,
        swayAmp: 0.9,
        shapes: ["lantern", "star-5", "autumn-leaf", "firefly"],
        palette: [[242, 134, 44], [176, 116, 232], [255, 220, 118], [255, 174, 92]],
      },
      teachersday: {
        countDesktop: 36,
        countMobile: 20,
        speed: 0.66,
        wind: 0.22,
        swayAmp: 0.8,
        shapes: ["autumn-leaf", "star-4", "lotus-petal", "bokeh"],
        palette: [[244, 194, 76], [136, 188, 242], [255, 240, 188], [248, 178, 196]],
      },
    };

    // Tự động nhận diện đầy đủ các dịp lễ trọng đại & 4 mùa trong năm
    function detectAutoSeason() {
      const now = new Date();
      const m = now.getMonth() + 1;
      const d = now.getDate();
      if (m === 1 && d <= 4) return "newyear";
      if (m === 3 && d >= 5 && d <= 10) return "womensday";
      if ((m === 4 && d >= 26) || (m === 5 && d <= 3)) return "liberation";
      if (m === 7 && d >= 25 && d <= 28) return "gratitude";
      if ((m === 8 && d >= 28) || (m === 9 && d <= 4)) return "national";
      if (m === 10 && d >= 17 && d <= 22) return "vnwomen";
      if (m === 10 && d >= 28 && d <= 31) return "halloween";
      if (m === 11 && d >= 17 && d <= 21) return "teachersday";
      if (m === 11 && d >= 22 && d <= 25) return "culture";
      if ((m === 11 && d >= 26) || m === 12) return "winter";
      if ((m === 1 && d > 4) || m === 2 || m === 3) return "spring";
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

      // Lớp gần (z > 0.78) vẽ thêm quầng sáng nhẹ GPU-friendly trên desktop (bỏ trên mobile để giữ 60fps siêu nhẹ)
      if (
        width >= 768 &&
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

    function draw(ts) {
      if (!ctx) return;
      // Khi đang mở hộp thoại toàn màn hình (Lightbox, Phim, Playlist, Gemini...) -> tạm nhường 100% GPU!
      if (document.body.classList.contains("no-scroll")) {
        lastDrawTs = ts || performance.now();
        rafId = requestAnimationFrame(draw);
        return;
      }
      // Giữ tuyết/hoa/lá rơi mượt liên tục 30fps trên mobile kể cả lúc đang vuốt hoặc giữ tay trên màn hình!
      const minInterval = width < 768 ? 33 : 0;
      if (minInterval && ts && ts - lastDrawTs < minInterval) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const stepScale = minInterval && lastDrawTs && ts ? Math.min(2.0, (ts - lastDrawTs) / 16.67) : 1;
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
          f.y = -20;
          f.x = Math.random() * width;
          continue;
        }
        if (f.y < -28 && f.speedY < 0) {
          f.y = height + 16;
          f.x = Math.random() * width;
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
        bgTint: "radial-gradient(circle at 50% 28%, rgba(255, 240, 198, 0.2), transparent 60%), linear-gradient(160deg, rgba(19, 42, 33, 0.36) 0%, rgba(30, 70, 53, 0.28) 55%, rgba(16, 36, 28, 0.4) 100%)",
        shapes: ["star-5", "candle-glow", "star-5", "candle-glow"],
        colors: ["#FFFFFF", "#FFF4D6", "#DFBA70", "#E8F4FA"],
        upward: false,
        stormWind: -2.2,
      },
      spring: {
        bgImage: "assets/photos/trans-spring.jpg",
        bgTint: "radial-gradient(circle at 50% 28%, rgba(255, 224, 148, 0.16), transparent 60%), linear-gradient(160deg, rgba(122, 16, 24, 0.24) 0%, rgba(179, 29, 39, 0.16) 52%, rgba(94, 10, 17, 0.28) 100%)",
        shapes: ["red-envelope", "peach-petal", "apricot-blossom", "red-envelope", "apricot-blossom", "peach-petal"],
        colors: ["#F98CAC", "#FFD048", "#D41E28", "#FFE296", "#FFB5CA"],
        upward: false,
        stormWind: -2.8,
      },
      liberation: {
        bgImage: "assets/photos/bg-liberation-304.jpg",
        bgTint: "radial-gradient(circle at 50% 25%, rgba(255, 226, 118, 0.16), transparent 60%), linear-gradient(160deg, rgba(123, 16, 22, 0.18) 0%, rgba(189, 30, 36, 0.12) 55%, rgba(92, 10, 15, 0.2) 100%)",
        shapes: ["star-5", "ribbon", "star-5", "peach-petal", "ribbon"],
        colors: ["#FFE05C", "#E02630", "#FFF0A6", "#F6B436", "#FF8566"],
        upward: false,
        stormWind: 2.6,
      },
      national: {
        bgImage: "assets/photos/trans-vietnam.jpg",
        bgTint: "radial-gradient(circle at 50% 25%, rgba(255, 226, 118, 0.16), transparent 60%), linear-gradient(160deg, rgba(123, 16, 22, 0.22) 0%, rgba(189, 30, 36, 0.14) 55%, rgba(92, 10, 15, 0.24) 100%)",
        shapes: ["star-5", "ribbon", "star-5", "lotus-petal", "ribbon"],
        colors: ["#FFE05C", "#E02630", "#FFF0A6", "#F9B6C8", "#F6B436"],
        upward: false,
        stormWind: 2.6,
      },
      summer: {
        bgImage: "assets/photos/trans-summer.jpg",
        bgTint: "radial-gradient(circle at 50% 20%, rgba(255, 244, 184, 0.16), transparent 62%), linear-gradient(165deg, rgba(22, 134, 156, 0.18) 0%, rgba(74, 198, 216, 0.1) 56%, rgba(255, 242, 194, 0.16) 100%)",
        shapes: ["rain-streak", "rain-streak", "rain-streak", "bubble", "pinwheel"],
        colors: ["#FFFFFF", "#D4F7FF", "#FFE066", "#9CEBF8", "#FF9DB5"],
        upward: false,
        stormWind: -3.2,
      },
      gratitude: {
        bgImage: "assets/photos/bg-gratitude-lotus.jpg",
        bgTint: "radial-gradient(circle at 50% 35%, rgba(246, 206, 134, 0.18), transparent 62%), linear-gradient(165deg, rgba(52, 36, 52, 0.34) 0%, rgba(88, 62, 79, 0.24) 54%, rgba(43, 29, 36, 0.38) 100%)",
        shapes: ["lotus-petal", "candle-glow", "lotus-petal", "candle-glow"],
        colors: ["#F4B6C6", "#F8CE78", "#FFE6BC", "#E898AE"],
        upward: false,
        stormWind: -1.2,
      },
      autumn: {
        bgImage: "assets/photos/trans-autumn.jpg",
        bgTint: "radial-gradient(circle at 50% 24%, rgba(255, 226, 136, 0.16), transparent 58%), linear-gradient(165deg, rgba(39, 18, 56, 0.24) 0%, rgba(76, 39, 97, 0.16) 54%, rgba(44, 20, 43, 0.28) 100%)",
        shapes: ["lantern", "star-5", "autumn-leaf", "candle-glow", "lantern"],
        colors: ["#F48C32", "#FFE06B", "#E04A2E", "#FFF0B5"],
        upward: false,
        stormWind: -2.0,
      },
      culture: {
        bgImage: "assets/photos/bg-heritage-vn.jpg",
        bgTint: "radial-gradient(circle at 50% 28%, rgba(242, 202, 118, 0.2), transparent 60%), linear-gradient(165deg, rgba(58, 34, 16, 0.32) 0%, rgba(99, 61, 30, 0.22) 54%, rgba(42, 24, 11, 0.36) 100%)",
        shapes: ["bronze-sun", "lotus-petal", "autumn-leaf", "candle-glow"],
        colors: ["#F0C468", "#FFE29E", "#F2B6C4", "#D69438"],
        upward: false,
        stormWind: -1.8,
      },
      newyear: {
        bgImage: "assets/photos/bg-newyear-fireworks.jpg",
        bgTint: "radial-gradient(circle at 50% 24%, rgba(255, 224, 122, 0.2), transparent 60%), linear-gradient(160deg, rgba(20, 40, 78, 0.28) 0%, rgba(30, 58, 110, 0.2) 54%, rgba(13, 27, 54, 0.32) 100%)",
        shapes: ["star-5", "ribbon", "star-5", "candle-glow"],
        colors: ["#FFE382", "#E5AA2B", "#9CC6FF", "#FFFFFF"],
        upward: false,
        stormWind: 2.2,
      },
      womensday: {
        bgImage: "assets/photos/bg-womens-floral.jpg",
        bgTint: "radial-gradient(circle at 50% 28%, rgba(255, 210, 224, 0.22), transparent 60%), linear-gradient(160deg, rgba(158, 38, 76, 0.2) 0%, rgba(212, 102, 132, 0.14) 55%, rgba(120, 26, 56, 0.24) 100%)",
        shapes: ["peach-petal", "lotus-petal", "peach-petal", "candle-glow"],
        colors: ["#F68AA8", "#FFC2D4", "#F7D48E", "#FFEFF4"],
        upward: false,
        stormWind: -2.0,
      },
      vnwomen: {
        bgImage: "assets/photos/bg-vnwomen-2010.jpg",
        bgTint: "radial-gradient(circle at 50% 28%, rgba(255, 216, 188, 0.2), transparent 60%), linear-gradient(160deg, rgba(168, 52, 74, 0.18) 0%, rgba(218, 122, 114, 0.12) 55%, rgba(124, 34, 52, 0.22) 100%)",
        shapes: ["peach-petal", "lotus-petal", "peach-petal", "candle-glow"],
        colors: ["#F68AA8", "#FFC8A2", "#F7D48E", "#FFEFF4"],
        upward: false,
        stormWind: -2.0,
      },
      hungkings: {
        bgImage: "assets/photos/bg-hungkings-lac.jpg",
        bgTint: "radial-gradient(circle at 50% 26%, rgba(244, 207, 116, 0.2), transparent 60%), linear-gradient(165deg, rgba(110, 25, 19, 0.26) 0%, rgba(142, 36, 28, 0.18) 54%, rgba(74, 15, 11, 0.3) 100%)",
        shapes: ["bronze-sun", "star-5", "lotus-petal", "candle-glow"],
        colors: ["#F4CF74", "#E6AD26", "#E03832", "#FFE6B0"],
        upward: false,
        stormWind: -1.6,
      },
      halloween: {
        bgImage: "assets/photos/bg-halloween-cute.jpg",
        bgTint: "radial-gradient(circle at 50% 26%, rgba(255, 210, 120, 0.2), transparent 58%), linear-gradient(165deg, rgba(56, 21, 82, 0.28) 0%, rgba(82, 35, 116, 0.2) 54%, rgba(38, 13, 59, 0.32) 100%)",
        shapes: ["lantern", "star-5", "autumn-leaf", "candle-glow"],
        colors: ["#F2882E", "#FFDC78", "#B388EB", "#FFE9B8"],
        upward: false,
        stormWind: -2.2,
      },
      teachersday: {
        bgImage: "assets/photos/bg-teachers-day.jpg",
        bgTint: "radial-gradient(circle at 50% 24%, rgba(251, 224, 134, 0.2), transparent 60%), linear-gradient(165deg, rgba(20, 55, 92, 0.26) 0%, rgba(29, 75, 122, 0.16) 54%, rgba(13, 36, 62, 0.3) 100%)",
        shapes: ["autumn-leaf", "star-5", "lotus-petal", "candle-glow"],
        colors: ["#FBE086", "#DF9E2C", "#9CC8F8", "#FFF7DE"],
        upward: false,
        stormWind: -1.6,
      },
    };
    const preset = PRESETS[seasonKey] || PRESETS.winter;

    if (video) {
      try { video.pause(); } catch (e) {}
      video.hidden = true;
      video.style.display = "none";
    }
    canvas.hidden = false;
    overlay.hidden = false;
    overlay.classList.remove("is-video-mode", "is-clearing", "is-done");
    overlay.classList.add("is-canvas-mode");
    overlay.style.backgroundImage = preset.bgTint + ', url("' + preset.bgImage + '")';
    overlay.style.backgroundPosition = "center";
    overlay.style.backgroundSize = "cover";
    overlay.style.opacity = "1";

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

    const count = w < 640 ? (isQuickSwitch ? 56 : 68) : (isQuickSwitch ? 82 : 96);
    const items = [];
    for (let i = 0; i < count; i += 1) {
      const z = 0.3 + Math.random() * 0.7;
      const shape = preset.shapes[i % preset.shapes.length];
      const isRain = shape === "rain-streak";
      items.push({
        x: Math.random() * (w + 120) - 60,
        y: preset.upward
          ? h + Math.random() * h * 0.45 - Math.random() * h * 0.55
          : -Math.random() * h * 0.45 + Math.random() * h * 0.55,
        vy: isRain ? 13 + z * 11 : (preset.upward ? -1 : 1) * (3.6 + z * z * 6.4),
        vx: (preset.stormWind || 0) + (isRain ? -1.4 : (Math.random() - 0.5) * 1.8),
        r: isRain ? 12 + z * 16 : 6 + z * z * 11,
        rot: isRain ? 0 : Math.random() * Math.PI * 2,
        vrot: isRain ? 0 : (Math.random() - 0.5) * 0.09,
        phase: Math.random() * Math.PI * 2,
        shape: shape,
        color: preset.colors[i % preset.colors.length],
        alpha: isRain ? 0.45 + z * 0.45 : 0.58 + z * 0.42,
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

      if (it.shape === "rain-streak") {
        ctx.strokeStyle = it.color;
        ctx.lineWidth = Math.max(1.3, r * 0.085);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.95);
        ctx.lineTo(-r * 0.28, r * 1.1);
        ctx.stroke();
      } else if (it.shape === "red-envelope") {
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

    // Nếu hôm nay (hoặc dịp lễ đang chọn) không phải Giáng Sinh -> tuyệt đối không chạy video tuyết Noel, chạy Mưa lễ hội tương ứng!
    const currentSeason = resolveSeasonName(activeSeasonMode);
    if (currentSeason !== "winter") {
      if (video) {
        try {
          video.pause();
          video.removeAttribute("src");
        } catch (e) {}
        video.hidden = true;
        video.style.display = "none";
      }
      if (canvas) {
        playSeasonalIntroShower(currentSeason, false);
      } else {
        overlay.hidden = true;
      }
      return;
    }

    if (!video) {
      overlay.hidden = true;
      return;
    }

    if (canvas) canvas.hidden = true;
    const videoSrc = video.getAttribute("data-src") || "assets/videos/intro.mp4";
    if (!video.getAttribute("src")) {
      video.setAttribute("src", videoSrc);
    }
    video.hidden = false;
    video.style.display = "";
    overlay.classList.remove("is-canvas-mode", "is-clearing", "is-done");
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
        video.hidden = true;
        video.style.display = "none";
        overlay.classList.add("is-done");
        overlay.hidden = true;
      }, 1580);
    }

    // Hiện tuyết Giáng Sinh sáng trong trẻo 1.15s rồi mới tan mượt vào trang web
    video.addEventListener("timeupdate", function () {
      if (!clearing && video.currentTime >= 1.15) {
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
        let roTimer = null;
        new ResizeObserver(function () {
          clearTimeout(roTimer);
          roTimer = setTimeout(function () {
            recalcBounds();
            update();
          }, 180);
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
      newyear: [
        { key: "love", emoji: "🎆", label: "Pháo hoa" },
        { key: "wow", emoji: "❤️", label: "Yêu" },
        { key: "haha", emoji: "😂", label: "Haha" },
        { key: "aww", emoji: "✨", label: "Rực rỡ" },
        { key: "clap", emoji: "🥂", label: "Chúc mừng" },
      ],
      womensday: [
        { key: "love", emoji: "💐", label: "Tặng hoa" },
        { key: "wow", emoji: "🌹", label: "Hoa hồng" },
        { key: "haha", emoji: "🥰", label: "Yêu" },
        { key: "aww", emoji: "💖", label: "Cưng" },
        { key: "clap", emoji: "✨", label: "Rạng rỡ" },
      ],
      vnwomen: [
        { key: "love", emoji: "🌹", label: "Hoa hồng" },
        { key: "wow", emoji: "💐", label: "Tặng hoa" },
        { key: "haha", emoji: "🥰", label: "Yêu" },
        { key: "aww", emoji: "💖", label: "Cưng" },
        { key: "clap", emoji: "✨", label: "Rực rỡ" },
      ],
      hungkings: [
        { key: "love", emoji: "🏛️", label: "Tự hào" },
        { key: "wow", emoji: "🥁", label: "Lạc Hồng" },
        { key: "haha", emoji: "❤️", label: "Yêu" },
        { key: "aww", emoji: "🪷", label: "Bình an" },
        { key: "clap", emoji: "⭐", label: "Rạng rỡ" },
      ],
      halloween: [
        { key: "love", emoji: "🎃", label: "Bí ngô" },
        { key: "wow", emoji: "🍬", label: "Kẹo ngọt" },
        { key: "haha", emoji: "😂", label: "Haha" },
        { key: "aww", emoji: "🥰", label: "Cưng xỉu" },
        { key: "clap", emoji: "✨", label: "Phép màu" },
      ],
      teachersday: [
        { key: "love", emoji: "📖", label: "Tri ân" },
        { key: "wow", emoji: "🌻", label: "Tặng hoa" },
        { key: "haha", emoji: "❤️", label: "Yêu" },
        { key: "aww", emoji: "💐", label: "Kính mến" },
        { key: "clap", emoji: "✨", label: "Rực rỡ" },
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

      const curU = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
      const reactorName = (curU && curU.name) ? curU.name : "Người thân";
      const reactorKey = (curU && curU.userKey) ? String(curU.userKey).toLowerCase() : "__guest__";
      const reactorAvatar = (curU && curU.avatar) ? curU.avatar : "";
      const reactorRank = (curU && typeof window.__hahaGetUserRankInfo === "function") ? window.__hahaGetUserRankInfo(curU).id : "";
      if (!state.reactors) state.reactors = {};
      if (!Array.isArray(state.reactors[key])) state.reactors[key] = [];
      state.reactors[key].unshift({
        uk: reactorKey,
        u: reactorName,
        a: reactorAvatar,
        rk: reactorRank,
        r: emojiKey,
        t: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      });
      if (state.reactors[key].length > 240) state.reactors[key] = state.reactors[key].slice(0, 240);

      try {
        window.dispatchEvent(new CustomEvent("haha:user-reacted", { detail: { photoKey: key, emojiKey: emojiKey } }));
      } catch (e) {}

      const apiUrl = getApiUrl();
      if (apiUrl && typeof fetch === "function" && key.indexOf("user_") !== 0) {
        try {
          fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              author: reactorName,
              text: SYNC_PREFIX + JSON.stringify({ k: key, r: emojiKey, u: reactorName, uk: reactorKey, a: reactorAvatar, rk: reactorRank }),
              time: new Date().toISOString(),
            }),
          }).catch(function () {});
        } catch (e) {}
      }
    }

    function openWhoReactedModal(key) {
      const list = (state.reactors && Array.isArray(state.reactors[key])) ? state.reactors[key] : [];
      const counts = getCounts(key);
      let modal = document.getElementById("haha-react-who-modal");
      if (!modal) {
        modal = el("div", "haha-mod-modal");
        modal.id = "haha-react-who-modal";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.innerHTML =
          '<div class="haha-mod-backdrop"></div>' +
          '<div class="haha-mod-card">' +
          '  <div class="haha-mod-head">' +
          '    <div><h3 class="haha-mod-title">❤️ Mọi người đã thả cảm xúc</h3></div>' +
          '    <button type="button" class="haha-mod-close" aria-label="Đóng">✕</button>' +
          '  </div>' +
          '  <div class="haha-react-breakdown" id="haha-react-who-breakdown"></div>' +
          '  <div class="haha-react-who-list" id="haha-react-who-list"></div>' +
          '</div>';
        document.body.appendChild(modal);
        modal.querySelector(".haha-mod-backdrop").addEventListener("click", function () { modal.hidden = true; });
        modal.querySelector(".haha-mod-close").addEventListener("click", function () { modal.hidden = true; });
      }
      const breakdownEl = modal.querySelector("#haha-react-who-breakdown");
      const host = modal.querySelector("#haha-react-who-list");
      const opts = getActiveOptions();
      let totalPhotoReacts = 0;
      if (breakdownEl) {
        breakdownEl.innerHTML = "";
        opts.forEach(function (opt) {
          const n = Math.max(0, parseInt(counts[opt.key] || 0, 10) || 0);
          totalPhotoReacts += n;
          if (n > 0) {
            breakdownEl.appendChild(el("span", "haha-react-chip-stat", opt.emoji + " " + n));
          }
        });
        if (totalPhotoReacts > 0) {
          const totPill = el("span", "haha-react-chip-stat is-total", "Tổng: " + totalPhotoReacts);
          breakdownEl.insertBefore(totPill, breakdownEl.firstChild);
        } else {
          breakdownEl.appendChild(el("span", "haha-mod-sub", "Chưa có lượt thả cảm xúc nào cho ảnh này."));
        }
      }
      host.innerHTML = "";
      // Cộng dồn kiểu Zalo: gộp "Người thân" (chưa đăng nhập) thành 1 dòng/biểu cảm & cộng dồn theo từng tài khoản × từng biểu cảm!
      const groupedMap = {};
      list.forEach(function (it) {
        if (!it || !it.r) return;
        const rawName = String(it.u || "Người thân").trim() || "Người thân";
        const isGuestItem = !it.uk || it.uk === "__guest__" || rawName.toLowerCase() === "người thân";
        const gId = (isGuestItem ? "__guest__" : String(it.uk).toLowerCase()) + "::" + it.r;
        if (!groupedMap[gId]) {
          groupedMap[gId] = {
            u: isGuestItem ? "Người thân" : rawName,
            a: isGuestItem ? "" : (it.a || ""),
            rk: isGuestItem ? "" : (it.rk || ""),
            r: it.r,
            count: 0,
            isGuest: isGuestItem,
          };
        }
        groupedMap[gId].count += 1;
        if (!isGuestItem && it.a && !groupedMap[gId].a) groupedMap[gId].a = it.a;
        if (!isGuestItem && it.rk && !groupedMap[gId].rk) groupedMap[gId].rk = it.rk;
      });
      // Đảm bảo nếu có counts cũ chưa có reactor chi tiết thì gộp vào "Người thân"
      opts.forEach(function (opt) {
        const expected = Math.max(0, parseInt(counts[opt.key] || 0, 10) || 0);
        if (!expected) return;
        let accounted = 0;
        Object.keys(groupedMap).forEach(function (gk) {
          if (groupedMap[gk].r === opt.key) accounted += groupedMap[gk].count;
        });
        const diff = expected - accounted;
        if (diff > 0) {
          const guestKey = "__guest__::" + opt.key;
          if (!groupedMap[guestKey]) {
            groupedMap[guestKey] = { u: "Người thân", a: "", rk: "", r: opt.key, count: 0, isGuest: true };
          }
          groupedMap[guestKey].count += diff;
        }
      });

      const groupedList = Object.keys(groupedMap)
        .map(function (k) { return groupedMap[k]; })
        .sort(function (a, b) {
          if (a.isGuest !== b.isGuest) return a.isGuest ? 1 : -1;
          return b.count - a.count;
        });

      groupedList.forEach(function (it) {
        const opt = getOptionByKey(it.r) || opts[0];
        const row = el("div", "haha-react-who-item");
        const whoLeft = el("span", "haha-react-who-user");
        const rankCls = it.rk ? (" lol-frame-" + it.rk) : "";
        const av = el("span", "haha-lb-av" + rankCls);
        if (it.a) {
          const img = document.createElement("img");
          img.src = it.a;
          img.alt = "";
          img.referrerPolicy = "no-referrer";
          img.onerror = function () {
            av.textContent = String(it.u || "N").trim().slice(0, 1).toUpperCase();
          };
          av.appendChild(img);
        } else {
          av.textContent = it.isGuest ? "♥" : String(it.u || "N").trim().slice(0, 1).toUpperCase();
        }
        whoLeft.appendChild(av);
        whoLeft.appendChild(el("span", "", it.u));
        if (it.rk && typeof window.__hahaGetRankBadgeEl === "function") {
          whoLeft.appendChild(window.__hahaGetRankBadgeEl(it.rk));
        }
        row.appendChild(whoLeft);
        const cntTxt = (opt ? opt.emoji + " " + opt.label : "❤️") + (it.count > 1 ? " ×" + it.count : "");
        row.appendChild(el("span", "haha-react-who-badge", cntTxt));
        host.appendChild(row);
      });
      modal.hidden = false;
    }

    function openPhotoCommentsModal(photoKey) {
      let modal = document.getElementById("haha-photo-cmt-modal");
      if (!modal) {
        modal = el("div", "haha-mod-modal");
        modal.id = "haha-photo-cmt-modal";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.innerHTML =
          '<div class="haha-mod-backdrop"></div>' +
          '<div class="haha-mod-card">' +
          '  <div class="haha-mod-head">' +
          '    <div><h3 class="haha-mod-title">💬 Bình luận về ảnh này</h3></div>' +
          '    <button type="button" class="haha-mod-close" aria-label="Đóng">✕</button>' +
          '  </div>' +
          '  <div class="haha-lb-comment-list" id="haha-photo-cmt-list"></div>' +
          '  <form class="haha-mod-form" id="haha-photo-cmt-form">' +
          '    <input type="text" id="haha-photo-cmt-input" maxlength="260" required placeholder="Viết bình luận dễ thương cho tấm ảnh này..." class="haha-mod-input">' +
          '    <div class="haha-mod-actions">' +
          '      <button type="submit" class="haha-mod-btn haha-mod-btn-primary" id="haha-photo-cmt-submit">Gửi</button>' +
          '    </div>' +
          '  </form>' +
          '</div>';
        document.body.appendChild(modal);
        modal.querySelector(".haha-mod-backdrop").addEventListener("click", function () { modal.hidden = true; });
        modal.querySelector(".haha-mod-close").addEventListener("click", function () { modal.hidden = true; });
      }
      modal.dataset.activePhotoKey = photoKey;
      const listHost = modal.querySelector("#haha-photo-cmt-list");
      const form = modal.querySelector("#haha-photo-cmt-form");
      const input = modal.querySelector("#haha-photo-cmt-input");
      const submitBtn = modal.querySelector("#haha-photo-cmt-submit");

      function renderPhotoComments(arr) {
        listHost.innerHTML = "";
        if (!arr || !arr.length) {
          listHost.appendChild(el("p", "haha-mod-sub", "Chưa có bình luận nào — hãy mở lời khen Haha đầu tiên nhé ♥"));
          return;
        }
        arr.forEach(function (c) {
          const item = el("div", "haha-lb-comment-item");
          const meta = el("div", "haha-lb-comment-meta");
          meta.appendChild(el("span", "", c.author || "Người thân"));
          meta.appendChild(el("span", "", c.time || ""));
          item.appendChild(meta);
          item.appendChild(el("p", "haha-lb-comment-text", c.text || ""));
          listHost.appendChild(item);
        });
      }

      const apiUrl = getApiUrl();
      listHost.innerHTML = '<p class="haha-mod-sub">Đang tải bình luận...</p>';
      if (apiUrl && typeof fetch === "function") {
        const sep = apiUrl.indexOf("?") === -1 ? "?" : "&";
        fetch(apiUrl + sep + "action=photo_comments&photoKey=" + encodeURIComponent(photoKey))
          .then(function (r) { return r.json(); })
          .then(function (d) {
            renderPhotoComments(d && Array.isArray(d.comments) ? d.comments : []);
          })
          .catch(function () { renderPhotoComments([]); });
      } else {
        renderPhotoComments([]);
      }

      form.onsubmit = function (ev) {
        ev.preventDefault();
        const txt = input.value.trim();
        if (!txt) return;
        const curU = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
        const author = (curU && curU.name) ? curU.name : "Người thân";
        const pKey = modal.dataset.activePhotoKey;
        const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
        input.value = "";
        if (apiUrl && typeof fetch === "function") {
          submitBtn.disabled = true;
          fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              type: "photo_comment_submit",
              photoKey: pKey,
              author: author,
              text: txt,
              time: nowStr,
            }),
          })
            .then(function (r) { return r.json(); })
            .then(function () {
              submitBtn.disabled = false;
              const emptyMsg = listHost.querySelector(".haha-mod-sub");
              if (emptyMsg) emptyMsg.remove();
              const item = el("div", "haha-lb-comment-item");
              const meta = el("div", "haha-lb-comment-meta");
              meta.appendChild(el("span", "", author));
              meta.appendChild(el("span", "", nowStr));
              item.appendChild(meta);
              item.appendChild(el("p", "haha-lb-comment-text", txt));
              listHost.insertBefore(item, listHost.firstChild);
              try {
                window.dispatchEvent(new CustomEvent("haha:user-commented", { detail: { text: txt, kind: "photo" } }));
              } catch (e) {}
              magicToast.show("Cảm ơn bạn đã bình luận cho ảnh của Haha ♥", 2800);
            })
            .catch(function () { submitBtn.disabled = false; });
        }
      };

      modal.hidden = false;
    }

    function syncFromCloud() {
      const apiUrl = getApiUrl();
      if (!apiUrl || typeof fetch !== "function") return;
      (window.__hahaFetchBaseSheetRows
        ? window.__hahaFetchBaseSheetRows(apiUrl)
        : fetch(apiUrl).then(function (res) { return res.json(); }))
        .then(function (rows) {
          if (!Array.isArray(rows)) return;
          const cloudCounts = {};
          const cloudReactors = {};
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
                if (!cloudReactors[payload.k]) cloudReactors[payload.k] = [];
                const who = payload.u || (row.author && row.author !== "Reaction" ? row.author : "Người thân");
                cloudReactors[payload.k].push({ u: who, uk: payload.uk || "", a: payload.a || "", rk: payload.rk || "", r: payload.r });
              }
            } catch (e) {}
          });
          if (!state.reactors) state.reactors = {};
          Object.keys(cloudReactors).forEach(function (k) {
            state.reactors[k] = cloudReactors[k].slice(0, 80);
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
      summary.setAttribute("role", "button");
      summary.title = "Xem ai đã thả cảm xúc";
      summary.addEventListener("click", function (ev) {
        ev.stopPropagation();
        openWhoReactedModal(key);
      });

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
        sumEl.setAttribute("role", "button");
        sumEl.title = "Xem ai đã thả cảm xúc";
        sumEl.addEventListener("click", function (ev) {
          ev.stopPropagation();
          openWhoReactedModal(key);
        });
        containerEl.appendChild(sumEl);
      }

      const cmtBtn = el("button", "lb-comment-trigger", "💬 Bình luận");
      cmtBtn.type = "button";
      cmtBtn.setAttribute("aria-label", "Bình luận riêng cho ảnh này");
      cmtBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        openPhotoCommentsModal(key);
      });
      containerEl.appendChild(cmtBtn);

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

    function getTotalBreakdown() {
      const breakdown = {};
      let sum = 0;
      Object.keys(VALID_KEYS).forEach(function (rk) { breakdown[rk] = 0; });
      Object.keys(state.counts).forEach(function (k) {
        const c = state.counts[k];
        if (!c) return;
        Object.keys(VALID_KEYS).forEach(function (rk) {
          const v = Math.max(0, parseInt(c[rk] || 0, 10) || 0);
          breakdown[rk] += v;
          sum += v;
        });
      });
      return { total: sum, counts: breakdown };
    }

    function openGlobalSummary() {
      const stats = getTotalBreakdown();
      let modal = document.getElementById("haha-global-react-modal");
      if (!modal) {
        modal = el("div", "haha-mod-modal");
        modal.id = "haha-global-react-modal";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.innerHTML =
          '<div class="haha-mod-backdrop"></div>' +
          '<div class="haha-mod-card">' +
          '  <div class="haha-mod-head">' +
          '    <div><h3 class="haha-mod-title">❤️ Tổng Cảm Xúc Toàn Trang</h3></div>' +
          '    <button type="button" class="haha-mod-close" aria-label="Đóng">✕</button>' +
          '  </div>' +
          '  <div class="haha-global-react-hero" id="haha-global-react-hero"></div>' +
          '  <div class="haha-react-who-list" id="haha-global-react-list"></div>' +
          '</div>';
        document.body.appendChild(modal);
        modal.querySelector(".haha-mod-backdrop").addEventListener("click", function () { modal.hidden = true; });
        modal.querySelector(".haha-mod-close").addEventListener("click", function () { modal.hidden = true; });
      }
      const heroEl = modal.querySelector("#haha-global-react-hero");
      const listEl = modal.querySelector("#haha-global-react-list");
      heroEl.innerHTML = "<strong>" + stats.total + "</strong><span>Tổng lượt yêu thương cả nhà đã thả</span>";
      listEl.innerHTML = "";
      getActiveOptions().forEach(function (opt) {
        const n = stats.counts[opt.key] || 0;
        const row = el("div", "haha-react-who-item");
        row.appendChild(el("span", "", opt.emoji + " " + opt.label));
        row.appendChild(el("strong", "", n + " lượt"));
        listEl.appendChild(row);
      });
      modal.hidden = false;
    }

    return {
      buildBar: buildBar,
      renderLightboxBar: renderLightboxBar,
      syncFromCloud: syncFromCloud,
      toggleReaction: toggleReaction,
      getTotalAll: getTotalAll,
      getTotalBreakdown: getTotalBreakdown,
      openGlobalSummary: openGlobalSummary,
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
    const HUNGKINGS_DATES = [
      [2026, 4, 26], [2027, 4, 16], [2028, 4, 4], [2029, 4, 23], [2030, 4, 12],
      [2031, 4, 1], [2032, 4, 19], [2033, 4, 9], [2034, 4, 28], [2035, 4, 17],
    ];

    if (seasonKey === "newyear") return nextSolar(1, 1) + " · Tết Dương Lịch 🎆";
    if (seasonKey === "womensday") return nextSolar(3, 8) + " · Quốc Tế Phụ Nữ 8/3 💐";
    if (seasonKey === "hungkings") {
      let pick = HUNGKINGS_DATES[HUNGKINGS_DATES.length - 1];
      for (let i = 0; i < HUNGKINGS_DATES.length; i += 1) {
        const hk = HUNGKINGS_DATES[i];
        if (hk[0] * 10000 + hk[1] * 100 + hk[2] >= todayNum - 4) { pick = hk; break; }
      }
      return pad2(pick[2]) + "." + pad2(pick[1]) + "." + pick[0] + " · Giỗ Tổ 10/3 ÂL 🏛️";
    }
    if (seasonKey === "liberation") return nextSolar(4, 30) + " · Đại lễ 30/4 🇻🇳";
    if (seasonKey === "summer") return nextSolar(6, 1) + " · Thiếu Nhi 1/6 ☀️";
    if (seasonKey === "gratitude") return nextSolar(7, 27) + " · Tri Ân 27/7 🪷";
    if (seasonKey === "national") return nextSolar(9, 2) + " · Quốc Khánh 2/9 🇻🇳";
    if (seasonKey === "vnwomen") return nextSolar(10, 20) + " · Phụ Nữ VN 20/10 🌹";
    if (seasonKey === "halloween") return nextSolar(10, 31) + " · Halloween 31/10 🎃";
    if (seasonKey === "teachersday") return nextSolar(11, 20) + " · Nhà Giáo 20/11 📖";
    if (seasonKey === "culture") return nextSolar(11, 23) + " · Di Sản 23/11 🥁";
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
    logoImg.loading = "eager";
    logoImg.decoding = "async";
    logoImg.setAttribute("fetchpriority", "high");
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
      attachReliablePhotoLoader(img, baby.coverPhoto, photoBox);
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
      let aiLoadSeq = 0;

      const aiPill = el("span", "hero-ai-pill", "📷 Ảnh gốc · chạm xem 2 ảnh");
      aiPill.setAttribute("aria-hidden", "true");

      let aiImgReady = false;
      const decodedCache = new Set();

      function updateAiVisual(showAi) {
        const canShow = Boolean(
          showAi &&
            curGhibliSrc &&
            (aiImgReady || decodedCache.has(curGhibliSrc) || (aiImg.complete && aiImg.naturalWidth > 0))
        );
        isShowingAi = canShow;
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
            if (!aiImgReady && !decodedCache.has(curGhibliSrc) && !(aiImg.complete && aiImg.naturalWidth > 0)) {
              scheduleNextMorph(650);
              return;
            }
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

      function preloadAndAttachAiCover(nextSrc, attempt, immediatePreview) {
        if (!nextSrc) return;
        const seq = ++aiLoadSeq;
        if (decodedCache.has(nextSrc)) {
          if (aiImg.getAttribute("src") !== nextSrc) aiImg.src = nextSrc;
          aiImgReady = true;
          return;
        }
        aiImgReady = false;
        const loader = new Image();
        loader.decoding = "async";
        loader.onload = function () {
          if (seq !== aiLoadSeq || !loader.naturalWidth) return;
          const finishReady = function () {
            if (seq !== aiLoadSeq) return;
            decodedCache.add(nextSrc);
            if (aiImg.getAttribute("src") !== nextSrc) aiImg.src = nextSrc;
            aiImgReady = true;
            if (immediatePreview && heroVisible && !document.hidden && !isShowingAi) {
              clearTimeout(morphTimer);
              scheduleNextMorph(550);
            }
          };
          if (typeof loader.decode === "function") {
            loader.decode().then(finishReady, finishReady);
          } else {
            finishReady();
          }
        };
        loader.onerror = function () {
          if (seq !== aiLoadSeq) return;
          if (attempt < 1) {
            setTimeout(function () {
              if (seq === aiLoadSeq) preloadAndAttachAiCover(nextSrc, attempt + 1, immediatePreview);
            }, 900);
          } else {
            aiImgReady = false;
            if (isShowingAi) updateAiVisual(false);
          }
        };
        loader.src = attempt > 0 ? nextSrc + (nextSrc.indexOf("?") >= 0 ? "&" : "?") + "retry=" + attempt : nextSrc;
      }

      if (curGhibliSrc) {
        aiImg.src = curGhibliSrc;
        if (aiImg.complete && aiImg.naturalWidth > 0) {
          aiImgReady = true;
          decodedCache.add(curGhibliSrc);
        } else {
          preloadAndAttachAiCover(curGhibliSrc, 0, false);
        }
        photoBox.appendChild(aiImg);
        photoBox.appendChild(aiPill);
      }

      heroGhibliCtrl = {
        setSeason: function (seasonKey, immediatePreview) {
          curGhibliSeason = seasonKey || "winter";
          const nextSrc = ghibliMap[curGhibliSeason] || ghibliMap.winter || "";
          if (!nextSrc) return;
          curGhibliSrc = nextSrc;
          clearTimeout(morphTimer);
          updateAiVisual(false);
          if (decodedCache.has(nextSrc)) {
            if (aiImg.getAttribute("src") !== nextSrc) aiImg.src = nextSrc;
            aiImgReady = true;
            scheduleNextMorph(immediatePreview && !prefersReducedMotion ? 1200 : 3000);
          } else {
            preloadAndAttachAiCover(nextSrc, 0, Boolean(immediatePreview));
            scheduleNextMorph(immediatePreview && !prefersReducedMotion ? 1200 : 3000);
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

      // Nhấn vào ảnh bìa -> mở bảng chọn nhanh: Xem ảnh bìa (Ảnh gốc & Ghibli AI) hoặc Xem / Đăng Story 24h!
      function openHeroCoverLightbox() {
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
      }

      window.__openHeroCoverLightbox = openHeroCoverLightbox;

      photoBox.addEventListener("click", function (event) {
        const pos = getEventCoords(event, photoBox);
        spawnSnowBurst(pos.x, pos.y, 12);
        festiveAudio.playSparkle();
        if (typeof window.__openHeroCoverSheet === "function") {
          window.__openHeroCoverSheet();
        } else {
          openHeroCoverLightbox();
        }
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

    function scrollLetterTop() {
      requestAnimationFrame(function () {
        const rect = card.getBoundingClientRect();
        const targetY = Math.max(0, window.scrollY + rect.top - 58);
        window.scrollTo({ top: targetY, behavior: prefersReducedMotion ? "auto" : "smooth" });
      });
    }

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
        scrollLetterTop();
        return;
      }

      envelope.classList.add("is-opening");
      setTimeout(function () {
        envelope.hidden = true;
        card.hidden = false;
        card.classList.add("is-unfolded");
        scrollLetterTop();
        try {
          window.dispatchEvent(new CustomEvent("haha:collect-discover", { detail: { kind: "letter", season: resolveSeasonName(activeSeasonMode) } }));
        } catch (e) {}
        // Phun bụi sao vàng mượt nhẹ
        [0, 320].forEach(function (delayMs, idx) {
          setTimeout(function () {
            const cRect = card.getBoundingClientRect();
            const px = cRect.left + cRect.width * (0.28 + (idx % 2) * 0.44);
            const py = cRect.top + cRect.height * (0.18 + idx * 0.26);
            spawnSnowBurst(px, py, 10);
          }, delayMs);
        });
      }, 95);
    }

    openLetterEnvelopeFn = openLetter;

    // Khi chuyển sang chủ đề lễ hội khác -> gập kín lại phong thư như ban đầu để tạo bất ngờ mới!
    window.__hahaResetHandlers = window.__hahaResetHandlers || [];
    window.__hahaResetHandlers.push(function () {
      isOpened = false;
      envelope.hidden = false;
      envelope.classList.remove("is-opening");
      card.hidden = true;
      card.classList.remove("is-unfolded");
    });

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
    const globalReactPill = el("button", "haha-global-react-pill");
    globalReactPill.type = "button";
    function refreshTimelineReactPill() {
      const stats = photoReactions.getTotalBreakdown();
      const topIcons = [];
      Object.keys(stats.counts).forEach(function (k) {
        if (stats.counts[k] > 0) topIcons.push(k);
      });
      globalReactPill.innerHTML =
        '<span class="haha-gr-ico">❤️</span>' +
        '<span>Tổng <strong>' + stats.total + '</strong> cảm xúc</span>' +
        '<span class="haha-gr-more">Xem chi tiết</span>';
    }
    refreshTimelineReactPill();
    window.addEventListener("haha:love-updated", refreshTimelineReactPill);
    globalReactPill.addEventListener("click", function () {
      hapticTap(8);
      photoReactions.openGlobalSummary();
    });
    header.appendChild(globalReactPill);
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

    navFoot.appendChild(pager);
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
              try {
                window.dispatchEvent(new CustomEvent("haha:collect-discover", { detail: { kind: "gift", season: curS } }));
              } catch (e) {}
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

        // Khi chuyển sang chủ đề lễ hội khác -> đóng kín lại hộp quà như ban đầu để người xem mở quà dịp lễ mới!
        window.__hahaResetHandlers = window.__hahaResetHandlers || [];
        window.__hahaResetHandlers.push(function () {
          giftWrap.classList.remove("is-opened");
          giftBtn.setAttribute("aria-expanded", "false");
          secretNote.hidden = true;
          if (specialPhotosContainer) {
            specialPhotosContainer.hidden = true;
            specialPhotosContainer.classList.remove("is-unlocked");
          }
          const curS = resolveSeasonName(activeSeasonMode);
          const gCh = SEASON_GIFT_CHAPTER[curS] || SEASON_GIFT_CHAPTER.winter;
          giftLabel.textContent = (gCh && gCh.btnLabel) || "Chạm để mở hộp quà bí mật ✦";
        });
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

      // Đọc thêm ảnh gia đình đã góp cục bộ (fallback khi chạy offline chưa có commentApiUrl)
      const chapterIdKey = String(chapter.id || ("month-" + chapterIndex));
      const chapterStorageKey = "haha_5m_photos_v2_" + (chapter.id || chapterIndex);
      let contributedPhotos = [];
      let approvedCloudPhotos = [];
      try {
        localStorage.removeItem("haha_5m_photos_" + (chapter.id || chapterIndex));
        const saved = localStorage.getItem(chapterStorageKey);
        if (saved) contributedPhotos = JSON.parse(saved) || [];
      } catch (e) {}

      function computeAllPhotos() {
        return basePhotos.concat(approvedCloudPhotos, contributedPhotos);
      }

      let allPhotos = computeAllPhotos();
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
          function renderRemovedPhotoFallback() {
            hasImgError = true;
            imgWrap.innerHTML = "";
            const fb = el("div", "haha-removed-card");
            fb.innerHTML =
              '<p>🕊️ Xin lỗi vì sự bất tiện — ảnh này tạm thời không khả dụng. Cảm ơn bạn đã ghé thăm nhà Haha ♥</p>' +
              '<div class="haha-removed-actions">' +
              '  <button type="button" class="haha-removed-btn" data-recontrib-photo>+ Góp ảnh</button>' +
              '  <a class="haha-removed-btn" href="mailto:vanthaiphammm@gmail.com?subject=Gop%20y%20Web%20Be%20Haha">✉ Góp ý</a>' +
              '</div>';
            const rBtn = fb.querySelector("[data-recontrib-photo]");
            if (rBtn) {
              rBtn.addEventListener("click", function (ev) {
                ev.stopPropagation();
                if (typeof window.__hahaOpenContributeModal === "function") {
                  window.__hahaOpenContributeModal({
                    id: chapterIdKey,
                    badge: chapter.badge || chapter.title || chapterIdKey,
                    title: chapter.title || chapter.badge || chapterIdKey,
                  });
                }
              });
            }
            imgWrap.appendChild(fb);
          }

          if (photo.isRemoved) {
            renderRemovedPhotoFallback();
          } else {
            attachReliablePhotoLoader(img, photo.src, imgWrap, function () {
              if (photo.isApprovedCloud) renderRemovedPhotoFallback();
              else hasImgError = true;
            });
            img.addEventListener("load", function () {
              if (img.naturalWidth > 0) hasImgError = false;
            });
            imgWrap.appendChild(img);
          }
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
                allPhotos = computeAllPhotos();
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
        const hasCloudApi =
          typeof CONFIG !== "undefined" &&
          CONFIG.wishes &&
          String(CONFIG.wishes.commentApiUrl || "").trim();
        if (hasCloudApi && typeof window.__hahaOpenContributeModal === "function") {
          window.__hahaOpenContributeModal({
            id: chapterIdKey,
            badge: chapter.badge || chapter.title || chapterIdKey,
            title: chapter.title || chapter.badge || chapterIdKey,
          });
          return;
        }
        fileInput.click();
      });

      // Đăng ký hook nhận ảnh góp ĐÃ DUYỆT từ cloud (Apps Script ?action=photos)
      window.__hahaChapterPhotoHooks = window.__hahaChapterPhotoHooks || {};
      window.__hahaChapterPhotoHooks[chapterIdKey] = function (cloudList) {
        if (!Array.isArray(cloudList)) return;
        if (!approvedCloudPhotos.length && !cloudList.length) return;
        const seen = {};
        approvedCloudPhotos = cloudList
          .filter(function (p) {
            if (!p || (!p.url && p.status !== "removed")) return false;
            const pid = String(p.id || p.url);
            if (seen[pid]) return false;
            seen[pid] = true;
            return true;
          })
          .map(function (p) {
            const senderTxt = p.author ? " · Gửi bởi " + p.author : "";
            return {
              id: String(p.id || ""),
              src: String(p.url || ""),
              caption: (p.caption || "Ảnh gia đình góp ♥") + senderTxt,
              speech: "“Cảm ơn " + (p.author || "cả nhà") + " đã góp ảnh kỷ niệm cho Haha nha!” ♥",
              thumbPos: p.thumbPos ? String(p.thumbPos) : "50% 50%",
              isApprovedCloud: true,
              isRemoved: p.status === "removed",
            };
          });
        allPhotos = computeAllPhotos();
        renderChapterPhotos(false);
      };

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
              allPhotos = computeAllPhotos();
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
          selectRegularMonth(regIdx);
        });
        regularTabBtns.push(tabBtn);
        tabsRow.appendChild(tabBtn);
      }

      list.appendChild(article);
    });

    function selectRegularMonth(idx) {
      if (!regularArticles.length) return;
      activeRegularIdx = Math.max(0, Math.min(idx, regularArticles.length - 1));

      regularArticles.forEach(function (art, i) {
        const show = i === activeRegularIdx;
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
        const isAct = i === activeRegularIdx;
        btn.classList.toggle("is-active", isAct);
        btn.setAttribute("aria-selected", isAct ? "true" : "false");
        if (isAct && typeof btn.scrollIntoView === "function") {
          try {
            btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          } catch (e) {}
        }
      });

      prevMonthBtn.disabled = activeRegularIdx <= 0;
      nextMonthBtn.disabled = activeRegularIdx >= regularArticles.length - 1;
      const activeArt = regularArticles[activeRegularIdx];
      if (activeArt) {
        activeArt.querySelectorAll("img").forEach(function (im) {
          if (!im.complete || im.naturalWidth === 0) {
            const cur = im.getAttribute("src");
            if (cur) {
              const base = cur.split("?")[0];
              im.src = base + "?t=" + Date.now();
            }
          }
        });
      }
      if (typeof window.__hahaCheckSpotlightsNow === "function") {
        setTimeout(window.__hahaCheckSpotlightsNow, 180);
      }
    }

    prevMonthBtn.addEventListener("click", function () {
      hapticTap(8);
      selectRegularMonth(activeRegularIdx - 1);
    });
    nextMonthBtn.addEventListener("click", function () {
      hapticTap(8);
      selectRegularMonth(activeRegularIdx + 1);
    });

    // Mặc định hiển thị gọn Tháng 1 (cùng thanh chọn tất cả các tháng & Hộp quà đặc biệt ngay dưới)
    selectRegularMonth(0);
    window.__hahaResetHandlers = window.__hahaResetHandlers || [];
    window.__hahaResetHandlers.push(function () {
      selectRegularMonth(0);
    });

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

      // Hook hiển thị thêm Video góp đã được duyệt từ Google Drive / Apps Script
      window.__hahaVideoCloudHook = function (cloudVideos) {
        if (!Array.isArray(cloudVideos)) return;
        track.querySelectorAll(".video-card.is-cloud-video").forEach(function (n) { n.remove(); });
        cloudVideos.forEach(function (cv) {
          const card = el("article", "video-card is-cloud-video");
          const stage = el("div", "video-stage");
          if (cv.status === "removed" || (!cv.previewUrl && !cv.url)) {
            const fb = el("div", "haha-removed-card");
            fb.innerHTML =
              '<p>🎬 Xin lỗi vì sự bất tiện — video này tạm thời không khả dụng. Cảm ơn bạn đã ghé thăm nhà Haha ♥</p>' +
              '<div class="haha-removed-actions">' +
              '  <button type="button" class="haha-removed-btn" data-recontrib-video>+ Góp video</button>' +
              '  <a class="haha-removed-btn" href="mailto:vanthaiphammm@gmail.com?subject=Gop%20y%20video%20Web%20Be%20Haha">✉ Góp ý</a>' +
              '</div>';
            const rBtn = fb.querySelector("[data-recontrib-video]");
            if (rBtn) {
              rBtn.addEventListener("click", function () {
                if (typeof window.__hahaOpenVideoContributeModal === "function") {
                  window.__hahaOpenVideoContributeModal();
                }
              });
            }
            stage.appendChild(fb);
          } else if (cv.previewUrl) {
            const ifr = document.createElement("iframe");
            ifr.className = "video-cloud-iframe";
            ifr.src = cv.previewUrl;
            ifr.allow = "autoplay; fullscreen";
            ifr.allowFullscreen = true;
            ifr.loading = "lazy";
            ifr.title = cv.caption || "Video gia đình góp cho Haha";
            stage.appendChild(ifr);
          } else {
            const v = document.createElement("video");
            v.src = cv.url;
            v.controls = true;
            v.playsInline = true;
            v.preload = "none";
            stage.appendChild(v);
          }
          card.appendChild(stage);
          const capTxt =
            (cv.caption || "Video gia đình góp ♥") +
            (cv.author ? " · Gửi bởi " + cv.author : "");
          card.appendChild(el("p", "video-caption", capTxt));
          track.appendChild(card);
        });
        requestAnimationFrame(updateVideoArrows);
      };
    }

    // Nút "+ Góp video kỷ niệm" (hỗ trợ cả video ngắn up thẳng & video dung lượng lớn không giới hạn qua Drive)
    const videoContribWrap = el("div", "video-contribute-wrap");
    const videoContribBtn = el("button", "contribute-btn", "+ Góp video kỷ niệm");
    videoContribBtn.type = "button";
    videoContribBtn.addEventListener("click", function () {
      if (typeof window.__hahaOpenVideoContributeModal === "function") {
        window.__hahaOpenVideoContributeModal();
      }
    });
    videoContribWrap.appendChild(videoContribBtn);
    wrap.appendChild(videoContribWrap);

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
    const iconImgs = {
      smile: "assets/seasonal/love-icon-smile.png",
      eye: "assets/seasonal/love-icon-eye.png",
      chat: "assets/seasonal/love-icon-chat.png",
      moon: "assets/seasonal/love-icon-moon.png",
      heart: "assets/seasonal/love-icon-heart.png",
    };
    const src = iconImgs[iconName] || iconImgs.smile;
    const wrap = el("div", "love-icon");
    const im = document.createElement("img");
    im.src = src;
    im.alt = "";
    im.loading = "lazy";
    im.decoding = "async";
    im.width = 42;
    im.height = 42;
    wrap.appendChild(im);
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
    const items = (loves.items || []).slice(0, 5);

    // Coverflow 3D vuốt trái/phải: 1 thẻ chính lớn nổi bật ở giữa, 2 thẻ trái/phải nhỏ hơn lùi phía sau!
    const shell = el("div", "loves-coverflow-shell reveal");
    const stage = el("div", "loves-coverflow-stage");
    const cards = [];
    const dots = [];
    let activeIdx = 0;

    items.forEach(function (item, index) {
      const card = el("article", "love-card");
      if (babyPhotoPool.length) {
        attachBabyBlurBackdrop(card, babyPhotoPool[index % babyPhotoPool.length]);
      }
      card.appendChild(el("span", "love-step-num", "✦ 0" + (index + 1)));
      card.appendChild(createLoveSvg(item.icon || fallbackIcons[index]));

      const textWrap = el("div", "love-text");
      textWrap.appendChild(el("h3", "love-title", item.title));
      if (item.description) {
        textWrap.appendChild(el("p", "love-desc", item.description));
      }
      card.appendChild(textWrap);
      card.addEventListener("click", function () {
        if (index !== activeIdx) {
          hapticTap(8);
          festiveAudio.playSparkle();
          setCenter(index);
        }
      });
      cards.push(card);
      stage.appendChild(card);
    });

    const controls = el("div", "loves-coverflow-controls");
    const prevBtn = el("button", "loves-cf-arrow", "‹");
    prevBtn.type = "button";
    prevBtn.setAttribute("aria-label", "Điều trước");
    const nextBtn = el("button", "loves-cf-arrow", "›");
    nextBtn.type = "button";
    nextBtn.setAttribute("aria-label", "Điều kế tiếp");
    const dotsWrap = el("div", "loves-cf-dots");

    items.forEach(function (_, index) {
      const d = el("button", "loves-cf-dot");
      d.type = "button";
      d.setAttribute("aria-label", "Xem điều số " + (index + 1));
      d.addEventListener("click", function () {
        hapticTap(6);
        setCenter(index);
      });
      dots.push(d);
      dotsWrap.appendChild(d);
    });

    function setCenter(idx) {
      const n = cards.length;
      if (!n) return;
      activeIdx = ((idx % n) + n) % n;
      const prevIdx = (activeIdx - 1 + n) % n;
      const nextIdx = (activeIdx + 1) % n;
      cards.forEach(function (c, i) {
        c.classList.remove("is-center", "is-prev", "is-next");
        if (i === activeIdx) c.classList.add("is-center");
        else if (i === prevIdx) c.classList.add("is-prev");
        else if (i === nextIdx) c.classList.add("is-next");
      });
      dots.forEach(function (d, i) {
        d.classList.toggle("is-active", i === activeIdx);
      });
    }

    prevBtn.addEventListener("click", function () {
      hapticTap(8);
      festiveAudio.playSparkle();
      setCenter(activeIdx - 1);
    });
    nextBtn.addEventListener("click", function () {
      hapticTap(8);
      festiveAudio.playSparkle();
      setCenter(activeIdx + 1);
    });

    let swipeX0 = 0;
    stage.addEventListener("touchstart", function (ev) {
      if (ev.touches && ev.touches[0]) swipeX0 = ev.touches[0].clientX;
    }, { passive: true });
    stage.addEventListener("touchend", function (ev) {
      if (!ev.changedTouches || !ev.changedTouches[0]) return;
      const dx = ev.changedTouches[0].clientX - swipeX0;
      if (Math.abs(dx) >= 34) {
        hapticTap(8);
        setCenter(activeIdx + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });

    controls.appendChild(prevBtn);
    controls.appendChild(dotsWrap);
    controls.appendChild(nextBtn);
    shell.appendChild(stage);
    shell.appendChild(controls);
    wrap.appendChild(shell);
    section.appendChild(wrap);

    setCenter(0);
    window.__hahaResetHandlers = window.__hahaResetHandlers || [];
    window.__hahaResetHandlers.push(function () {
      setCenter(0);
    });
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

    const SEASON_INTERACT = {
      winter: {
        btn: "🎄 Gửi cái ôm Giáng Sinh",
        unit: "cái ôm ấm áp",
        replies: [
          "“Haha cảm ơn ông bà nhiều lắm ạ!” ♥",
          "“Con cười tít mắt rồi này, ôm thêm cái nữa đi ạ!” ✦",
          "“Haha chúc cả nhà Giáng Sinh thật ấm áp!” 🎄",
        ],
      },
      newyear: {
        btn: "🎆 Bắn pháo hoa mừng 1/1",
        unit: "tràng pháo hoa",
        replies: [
          "“Happy New Year! Haha chúc ông bà năm mới thật rực rỡ!” 🎆",
          "“Chúc cả nhà năm mới vạn sự thuận lợi, sức khỏe dồi dào!” ✨",
          "“Tiếng pháo hoa lung linh như nụ cười của Haha vậy ạ!” ♥",
        ],
      },
      spring: {
        btn: "🧧 Gửi lì xì cho Haha",
        unit: "bao lì xì",
        replies: [
          "“Haha cảm ơn lì xì đầu năm của ông bà ạ! Chúc cả nhà vạn sự như ý!” 🧧",
          "“Con nhận đầy lì xì đỏ rồi, hứa ăn ngoan chóng lớn nha!” 🌸",
          "“Năm mới bình an, rộn ràng tiếng cười nhé cả nhà ơi!” ✨",
        ],
      },
      womensday: {
        btn: "💐 Tặng hoa 8/3 tới Bà & Mẹ",
        unit: "bó hoa 8/3",
        replies: [
          "“Haha thay mặt cả nhà tặng bó hoa rạng rỡ nhất tới Bà và Mẹ yêu!” 💐",
          "“Chúc Mẹ Ngọc, Bà nội, Bà ngoại và các cô dì luôn trẻ đẹp, hạnh phúc!” 🌹",
          "“Ngàn đóa hồng ngọt ngào gửi tới những người phụ nữ tuyệt vời của Haha!” 💖",
        ],
      },
      hungkings: {
        btn: "🥁 Gửi lời chúc Lạc Hồng",
        unit: "nhịp trống Lạc Hồng",
        replies: [
          "“Con cháu Lạc Hồng nhỏ xíu Haha chúc gia đình mình mãi bình an!” 🥁",
          "“Uống nước nhớ nguồn — chúc ông bà sức khỏe dồi dào bên cháu yêu!” 🏛️",
          "“Tự hào cội nguồn Việt Nam, mong Haha lớn lên thật bản lĩnh!” ✨",
        ],
      },
      liberation: {
        btn: "🇻🇳 Cùng Haha vẫy cờ 30/4",
        unit: "lá cờ vẫy",
        replies: [
          "“Haha giơ tay vẫy cờ đỏ sao vàng mừng ngày thống nhất cùng cả nhà nè!” 🇻🇳",
          "“Chàng trai nhỏ gửi lời chúc kỳ nghỉ 30/4 thật vui tươi!” ★",
          "“Rạng rỡ cờ hoa, bình yên bên ông bà bố mẹ ạ!” ♥",
        ],
      },
      summer: {
        btn: "🎈 Tặng kẹo & bóng cho Haha",
        unit: "món quà 1/6",
        replies: [
          "“Woa nhiều kẹo ngọt và bóng bay quá, Haha thích mê luôn ạ!” 🎈",
          "“Mừng Quốc Tế Thiếu Nhi 1/6 — con cười giòn tan tặng cả nhà!” ☀️",
          "“Cảm ơn ông bà cô chú tặng quà mùa hè cho bạn nhỏ Haha!” 🍬",
        ],
      },
      gratitude: {
        btn: "🪷 Gửi đóa sen bình an",
        unit: "đóa sen bình an",
        replies: [
          "“Cảm ơn cả nhà đã gửi đóa sen bình an dịu êm tới bé Haha!” 🪷",
          "“Mong ông bà, bố mẹ và cả gia đình mình luôn khỏe mạnh, an yên.” ♥",
          "“Từng cánh sen thơm gói trọn lòng biết ơn và yêu thương.” 🕯️",
        ],
      },
      national: {
        btn: "🇻🇳 Cùng Haha vẫy cờ 2/9",
        unit: "lá cờ Tổ Quốc",
        replies: [
          "“Công dân nhí Haha vẫy cờ sao vàng mừng Quốc Khánh 2/9 cùng cả nhà!” 🇻🇳",
          "“Mùa thu Độc Lập thật đẹp, chúc cả nhà mình luôn hạnh phúc!” ★",
          "“Haha cảm ơn ông bà và bố mẹ đã cùng con đón ngày hội lớn!” ♥",
        ],
      },
      autumn: {
        btn: "🏮 Rước đèn cùng Haha",
        unit: "đèn ông sao",
        replies: [
          "“Đêm trăng rằm sáng quá, Haha đi rước đèn ông sao cùng cả nhà nè!” 🏮",
          "“Chú thỏ nhỏ cảm ơn bánh Trung Thu ngọt lịm của ông bà ạ!” 🌕",
          "“Phá cỗ Trung Thu thật vui và đầm ấm bên gia đình mình nhé!” ✨",
        ],
      },
      vnwomen: {
        btn: "🌹 Tặng hoa 20/10 tới Bà & Mẹ",
        unit: "bó hoa 20/10",
        replies: [
          "“Chúc mừng ngày Phụ nữ Việt Nam 20/10! Haha gửi triệu bông hồng tới Mẹ & Bà!” 🌹",
          "“Cảm ơn Bà và Mẹ đã luôn dịu dàng chăm sóc cho chàng trai nhỏ Haha!” 💖",
          "“Chúc những đóa hoa đẹp nhất nhà mình luôn tươi cười rạng rỡ mỗi ngày!” 💐",
        ],
      },
      halloween: {
        btn: "🎃 Phát kẹo ngọt cho Haha",
        unit: "viên kẹo bí ngô",
        replies: [
          "“Trick or Treat! Chú bí ngô nhỏ Haha nhận được thật nhiều kẹo ngọt rồi ạ!” 🎃",
          "“Đêm Halloween cổ tích siêu đáng yêu bên ông bà và bố mẹ!” 🍬",
          "“Haha hóa thân siêu cưng tặng cả nhà một tràng cười giòn tan nha!” ✨",
        ],
      },
      teachersday: {
        btn: "📖 Gửi hoa tri ân 20/11",
        unit: "đóa hoa tri ân",
        replies: [
          "“Mừng Ngày Nhà Giáo Việt Nam 20/11! Chúc các thầy cô trong nhà luôn khỏe mạnh!” 📖",
          "“Ông bà và bố mẹ chính là những người thầy đầu tiên tuyệt vời nhất của Haha!” 🌻",
          "“Gửi muôn đóa hoa tươi thắm tri ân những người gieo mầm yêu thương!” 💐",
        ],
      },
      culture: {
        btn: "🥁 Gửi cái ôm ấm áp",
        unit: "cái ôm yêu thương",
        replies: [
          "“Cái ôm ấm áp quá, Haha ôm lại ông bà và bố mẹ thật chặt nè!” ♥",
          "“Mỗi khoảnh khắc bên cả nhà là di sản yêu thương quý giá nhất của con!” 🥁",
          "“Chúc đại gia đình mình luôn gắn kết và ngập tràn tiếng cười!” ✨",
        ],
      },
    };

    function spawnSeasonalInteractionFx(seasonKey, cx, cy) {
      if (prefersReducedMotion) return;
      const layer = document.getElementById("fx-layer");
      if (!layer) return;
      const mobile = isCompactMobile();
      const count = mobile ? 7 : 11;

      if (seasonKey === "liberation" || seasonKey === "national") {
        // Hiệu ứng vẫy lá Cờ Đỏ Sao Vàng thật bay tung phấp phới!
        const flagSvg =
          '<svg viewBox="0 0 36 24" aria-hidden="true">' +
          '<rect x="0" y="0" width="36" height="24" rx="2.5" fill="#DA251D"/>' +
          '<polygon points="18,4.6 19.9,10.2 25.8,10.2 21,13.6 22.8,19.2 18,15.8 13.2,19.2 15,13.6 10.2,10.2 16.1,10.2" fill="#FFDE00"/>' +
          "</svg>";
        for (let i = 0; i < count; i += 1) {
          const node = document.createElement("div");
          node.className = "fx-holiday-float fx-waving-flag";
          node.innerHTML = i % 3 === 0 ? '<span style="font-size:24px;color:#FFD94A">★</span>' : flagSvg;
          const dx = (Math.random() - 0.5) * (mobile ? 180 : 280);
          const dy = -(120 + Math.random() * 140);
          node.style.left = (cx - 18) + "px";
          node.style.top = (cy - 14) + "px";
          layer.appendChild(node);
          if (typeof node.animate === "function") {
            node.animate(
              [
                { transform: "translate3d(0,0,0) scale(0.45) rotate(-14deg)", opacity: 0 },
                { transform: "translate3d(" + (dx * 0.45).toFixed(1) + "px," + (dy * 0.45).toFixed(1) + "px,0) scale(1.08) rotate(8deg)", opacity: 1, offset: 0.25 },
                { transform: "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(0.85) rotate(-6deg)", opacity: 0 },
              ],
              { duration: 1350 + Math.random() * 450, easing: "cubic-bezier(0.2, 0.8, 0.25, 1)", fill: "forwards" }
            );
          }
          setTimeout(function () { node.remove(); }, 1850);
        }
        return;
      }

      const GLYPH_MAP = {
        winter: ["🤗", "🎄", "🔔", "❄️", "✨"],
        newyear: ["🎆", "✨", "🥂", "⭐", "🎉"],
        spring: ["🧧", "🪙", "🌸", "🌼", "🧧"],
        womensday: ["💐", "🌹", "🌷", "💖", "✨"],
        vnwomen: ["🌹", "💐", "🌷", "💖", "✨"],
        hungkings: ["🥁", "🏛️", "🪷", "⭐", "✨"],
        summer: ["🎈", "🍬", "🍭", "🫧", "☀️"],
        gratitude: ["🪷", "🕯️", "💛", "✨", "🪷"],
        autumn: ["🏮", "⭐", "🌕", "🥮", "✨"],
        halloween: ["🎃", "🍬", "🍭", "⭐", "✨"],
        teachersday: ["📖", "🌻", "💐", "✨", "💛"],
        culture: ["🥁", "🪷", "🤗", "✨", "💛"],
      };
      const pool = GLYPH_MAP[seasonKey] || GLYPH_MAP.winter;
      for (let i = 0; i < count; i += 1) {
        const node = document.createElement("span");
        node.className = "fx-holiday-float";
        node.textContent = pool[i % pool.length];
        node.style.fontSize = (22 + Math.floor(Math.random() * 12)) + "px";
        node.style.left = (cx - 12) + "px";
        node.style.top = (cy - 12) + "px";
        layer.appendChild(node);
        const dx = (Math.random() - 0.5) * (mobile ? 190 : 280);
        const dy = -(115 + Math.random() * 145);
        const rot = (Math.random() - 0.5) * 52;
        if (typeof node.animate === "function") {
          node.animate(
            [
              { transform: "translate3d(0,0,0) scale(0.4) rotate(0deg)", opacity: 0 },
              { transform: "translate3d(" + (dx * 0.42).toFixed(1) + "px," + (dy * 0.45).toFixed(1) + "px,0) scale(1.16) rotate(" + (rot * 0.5).toFixed(1) + "deg)", opacity: 1, offset: 0.24 },
              { transform: "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(0.84) rotate(" + rot.toFixed(1) + "deg)", opacity: 0 },
            ],
            { duration: 1250 + Math.random() * 480, easing: "cubic-bezier(0.22, 0.82, 0.26, 1)", fill: "forwards" }
          );
        }
        setTimeout(function () { node.remove(); }, 1800);
      }
      if (seasonKey === "newyear") {
        confettiField.launchAt(cx, cy, mobile ? 14 : 24);
      }
    }

    function getCurInteract() {
      const s = resolveSeasonName(activeSeasonMode);
      return SEASON_INTERACT[s] || SEASON_INTERACT.winter;
    }

    const kissBtn = el("button", "btn btn-kiss", getCurInteract().btn);
    kissBtn.type = "button";
    const kissReply = el("p", "kiss-reply", "");
    const kissCounter = el("p", "kiss-counter", "");

    const kissTiers = [
      "ngọt ngào",
      "siêu ngọt ngào",
      "siuuuu ngọt ngào",
      "cưng xỉu up xỉu down",
      "chấn động độ dễ thương",
      "mãi keo mãi mận",
      "đỉnh nóc kịch trần",
      "ngọt hơn trà sữa full topping",
      "vượt mức đáng yêu",
      "ấm áp cả gia đình",
      "huyền thoại yêu thương",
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
      const curInt = getCurInteract();
      const cls = flash ? "kiss-count-badge is-flashing" : "kiss-count-badge";
      kissCounter.innerHTML =
        "<span>Cả nhà vừa gửi</span>" +
        '<span class="' + cls + '">' + count + " " + curInt.unit + "</span>" +
        '<span class="kiss-tier-text">' + phrase + " tới Haha</span>";
    }

    let kissCount = 0;
    try {
      kissCount = parseInt(localStorage.getItem("haha_5m_kisses") || "0", 10) || 0;
    } catch (e) {}

    if (kissCount > 0) {
      renderKissCounter(kissCount, false);
    }

    window.addEventListener("haha:theme-changed", function () {
      const curInt = getCurInteract();
      kissBtn.textContent = curInt.btn;
      if (kissCount > 0) renderKissCounter(kissCount, false);
    });

    // Khi đổi chủ đề lễ hội -> thu gọn lời chúc vừa gửi để nút gọn gàng như mới, chạm vào mới tách mở ra!
    window.__hahaResetHandlers = window.__hahaResetHandlers || [];
    window.__hahaResetHandlers.push(function () {
      kissReply.textContent = "";
    });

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
      spawnSeasonalInteractionFx(resolveSeasonName(activeSeasonMode), pos.x, pos.y);
      festiveAudio.playSparkle();
      const curInt = getCurInteract();
      kissReply.textContent = curInt.replies[(kissCount - 1) % curInt.replies.length];
      renderKissCounter(kissCount, true);

      if (kissCount >= 4 && (kissCount - 1) % 3 === 0) {
        confettiField.launchAt(pos.x, pos.y, isCompactMobile() ? 18 : 28);
        magicToast.show(
          "✦ Mốc " + kissCount + " " + curInt.unit + " — " + getKissTierPhrase(kissCount) + "! ♥",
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

    // Lời chúc của gia đình: gọn 1 khung trượt ngang tự động mỗi 5 giây + nút xổ ra xem toàn bộ 1 loạt!
    const wishItems = Array.isArray(wishes.items) ? wishes.items : [];
    const sliderShell = el("div", "wishes-slider-shell reveal");
    const topCollapseBar = el("div", "wishes-collapse-top");
    topCollapseBar.hidden = true;
    const topCollapseBtn = el("button", "wishes-expand-btn", "▴ Thu gọn gọn gàng");
    topCollapseBtn.type = "button";
    topCollapseBar.appendChild(topCollapseBtn);
    sliderShell.appendChild(topCollapseBar);

    const viewport = el("div", "wishes-slider-viewport");
    const track = el("div", "wishes-slider-track");
    const wishPhotoPool = shuffleArray(collectPuzzleImages(CONFIG.puzzle));
    const wishDots = [];
    let wishIdx = 0;
    let wishExpanded = false;
    let wishTimer = null;

    wishItems.forEach(function (item, idx) {
      const card = el("article", "wish-card");
      const bgUrl =
        item.bgPhoto ||
        (wishPhotoPool.length ? wishPhotoPool[idx % wishPhotoPool.length] : "");
      if (bgUrl) {
        attachBabyBlurBackdrop(card, bgUrl, item.bgPosition || "center 30%");
      }
      card.appendChild(el("p", "wish-message", "“" + item.message + "”"));
      card.appendChild(el("p", "wish-author", "— " + item.author));
      track.appendChild(card);
    });
    viewport.appendChild(track);
    sliderShell.appendChild(viewport);

    const sliderBar = el("div", "wishes-slider-bar");
    const dotsWrap = el("div", "wishes-dots");
    wishItems.forEach(function (_, idx) {
      const d = el("button", "wishes-dot");
      d.type = "button";
      d.setAttribute("aria-label", "Xem lời chúc số " + (idx + 1));
      d.addEventListener("click", function () {
        hapticTap(6);
        showWish(idx);
        restartWishTimer();
      });
      wishDots.push(d);
      dotsWrap.appendChild(d);
    });

    function setWishesExpanded(open, scrollBackToHeader) {
      const wasExpanded = wishExpanded;
      wishExpanded = Boolean(open);
      sliderShell.classList.toggle("is-expanded", wishExpanded);
      topCollapseBar.hidden = !wishExpanded;
      expandWishesBtn.textContent = wishExpanded
        ? "▴ Thu gọn trượt ngang"
        : "▾ Xem toàn bộ (" + wishItems.length + ")";
      if (wishExpanded) {
        clearInterval(wishTimer);
        wishTimer = null;
      } else {
        showWish(wishIdx);
        restartWishTimer();
        if (wasExpanded && scrollBackToHeader) {
          requestAnimationFrame(function () {
            const target = section.querySelector(".section-header") || sliderShell;
            const r = target.getBoundingClientRect();
            window.scrollTo({
              top: Math.max(0, window.scrollY + r.top - 58),
              behavior: prefersReducedMotion ? "auto" : "smooth",
            });
          });
        }
      }
    }

    const expandWishesBtn = el("button", "wishes-expand-btn", "▾ Xem toàn bộ (" + wishItems.length + ")");
    expandWishesBtn.type = "button";
    expandWishesBtn.addEventListener("click", function () {
      hapticTap(8);
      setWishesExpanded(!wishExpanded, true);
    });
    topCollapseBtn.addEventListener("click", function () {
      hapticTap(8);
      setWishesExpanded(false, true);
    });

    function showWish(idx) {
      if (!wishItems.length) return;
      wishIdx = ((idx % wishItems.length) + wishItems.length) % wishItems.length;
      if (!wishExpanded) {
        track.style.transform = "translate3d(-" + wishIdx * 100 + "%, 0, 0)";
      }
      wishDots.forEach(function (d, i) {
        d.classList.toggle("is-active", i === wishIdx);
      });
    }

    function restartWishTimer() {
      clearInterval(wishTimer);
      if (wishExpanded || wishItems.length <= 1 || prefersReducedMotion) return;
      wishTimer = setInterval(function () {
        if (document.hidden || wishExpanded) return;
        showWish(wishIdx + 1);
      }, 5000);
    }

    let wSwipeX0 = 0;
    viewport.addEventListener("touchstart", function (ev) {
      if (ev.touches && ev.touches[0]) wSwipeX0 = ev.touches[0].clientX;
    }, { passive: true });
    viewport.addEventListener("touchend", function (ev) {
      if (wishExpanded || !ev.changedTouches || !ev.changedTouches[0]) return;
      const dx = ev.changedTouches[0].clientX - wSwipeX0;
      if (Math.abs(dx) >= 34) {
        hapticTap(6);
        showWish(wishIdx + (dx < 0 ? 1 : -1));
        restartWishTimer();
      }
    }, { passive: true });

    sliderBar.appendChild(dotsWrap);
    sliderBar.appendChild(expandWishesBtn);
    sliderShell.appendChild(sliderBar);
    wrap.appendChild(sliderShell);

    showWish(0);
    restartWishTimer();

    window.__hahaResetHandlers = window.__hahaResetHandlers || [];
    window.__hahaResetHandlers.push(function () {
      setWishesExpanded(false);
      showWish(0);
      restartWishTimer();
    });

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
        if (c.avatar) {
          const avImg = document.createElement("img");
          avImg.className = "comment-avatar";
          avImg.src = c.avatar;
          avImg.alt = c.author || "Thành viên";
          avImg.style.objectFit = "cover";
          item.appendChild(avImg);
        } else {
          const initial = String(c.author || "H").trim().charAt(0).toUpperCase() || "H";
          item.appendChild(el("div", "comment-avatar", initial));
        }
        const content = el("div", "comment-content");
        const meta = el("div", "comment-meta");
        const authorSpan = el("span", "comment-author", c.author || "Người thân của Haha");
        if (c.provider === "google" || c.provider === "facebook") {
          const b = el("span", "comment-user-badge", c.provider === "google" ? "✓ Google" : "✓ Facebook");
          authorSpan.appendChild(b);
        }
        meta.appendChild(authorSpan);
        meta.appendChild(el("span", "comment-time", c.time || "Vừa xong"));
        content.appendChild(meta);
        if (c.status === "removed") {
          content.appendChild(
            el("p", "comment-text comment-removed-flower", "💐 Đã gửi hoa & trái tim chúc mừng bé Haha ♥")
          );
        } else {
          content.appendChild(el("p", "comment-text", c.text));
        }
        item.appendChild(content);
        feed.appendChild(item);
      });
    }

    function syncCommentsFromCloud(forceRefresh) {
      if (!commentApiUrl || typeof fetch !== "function") return;
      const bootFn = window.__hahaFetchBootstrap;
      if (typeof bootFn === "function") {
        bootFn(commentApiUrl, !!forceRefresh).then(function (boot) {
          if (!boot) return;
          const legacyRows = Array.isArray(boot.baseRows)
            ? boot.baseRows.filter(function (row) {
                return row && typeof row.text === "string" && row.text.indexOf("__HAHA_") !== 0;
              })
            : [];
          const modRows = Array.isArray(boot.comments) ? boot.comments : [];
          comments = modRows.concat(legacyRows).slice(0, 100);
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(comments)); } catch (e) {}
          renderCommentFeed();
        });
        return;
      }
      const sep = commentApiUrl.indexOf("?") === -1 ? "?" : "&";
      const basePromise = window.__hahaFetchBaseSheetRows
        ? window.__hahaFetchBaseSheetRows(commentApiUrl).catch(function () { return []; })
        : fetch(commentApiUrl).then(function (r) { return r.json(); }).catch(function () { return []; });
      Promise.all([
        basePromise,
        fetch(commentApiUrl + sep + "action=comments").then(function (r) { return r.json(); }).catch(function () { return null; }),
      ]).then(function (results) {
        const legacyRows = Array.isArray(results[0])
          ? results[0].filter(function (row) {
              return row && typeof row.text === "string" && row.text.indexOf("__HAHA_") !== 0;
            })
          : [];
        const modRows =
          results[1] && Array.isArray(results[1].comments) ? results[1].comments : [];
        const merged = modRows.concat(legacyRows).slice(0, 100);
        comments = merged;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(comments));
        } catch (e) {}
        renderCommentFeed();
      });
    }

    window.__hahaRefreshComments = syncCommentsFromCloud;
    setTimeout(syncCommentsFromCloud, 420);

    // Tự điền tên người gửi nếu khách đã đăng nhập tài khoản cá nhân
    window.addEventListener("haha:user-changed", function (ev) {
      const u = ev && ev.detail ? ev.detail : null;
      if (u && u.name && !nameInput.value.trim()) {
        nameInput.value = u.name;
      }
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const text = msgInput.value.trim();
      if (!text) return;
      const curUser = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
      const author = nameInput.value.trim() || (curUser && curUser.name) || "Người thân của Haha";
      const entry = {
        type: "comment_submit",
        id: "cmt-" + Date.now() + "-" + Math.floor(Math.random() * 10000),
        author: author,
        email: (curUser && curUser.email) || "",
        avatar: (curUser && curUser.avatar) || "",
        provider: (curUser && curUser.provider) || "guest",
        text: text,
        time: formatNowTime(),
      };
      msgInput.value = "";

      if (commentApiUrl && typeof fetch === "function") {
        submitBtn.disabled = true;
        fetch(commentApiUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(entry),
        })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            submitBtn.disabled = false;
            if (res && res.ok) {
              try {
                window.dispatchEvent(new CustomEvent("haha:user-commented", { detail: { text: text, kind: "wish" } }));
              } catch (e) {}
              const pos = getEventCoords(null, submitBtn);
              spawnSparkleHeartBurst(pos.x, pos.y);
              spawnSnowBurst(pos.x, pos.y, 12);
              festiveAudio.playSparkle();
              magicToast.show(
                "Cảm ơn bạn đã gửi lời chúc ấm áp tới Haha ♥",
                3600
              );
            } else {
              magicToast.show("Chưa gửi được lời chúc, bạn thử lại nhé.", 3000);
            }
          })
          .catch(function () {
            submitBtn.disabled = false;
            magicToast.show("Lỗi kết nối mạng, bạn thử gửi lại nhé.", 3000);
          });
      } else {
        comments.unshift(entry);
        if (comments.length > 80) comments = comments.slice(0, 80);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(comments));
        } catch (e) {}
        renderCommentFeed();
        magicToast.show("Đã gửi lời nhắn yêu thương tới Haha! ♥", 2800);
      }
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
    let subtitleEl = null;
    if (cfg.subtitle) {
      subtitleEl = el("p", "section-subtitle", cfg.subtitle);
      header.appendChild(subtitleEl);
    }
    wrap.appendChild(header);

    const shell = el("div", "puzzle-shell reveal");

    const statusBar = el("div", "puzzle-status");
    const hintText = el("span", "puzzle-hint-line", "Gợi ý: chạm hoặc vuốt mảnh cạnh ô trống");
    const movesText = el("span", "puzzle-moves");
    movesText.innerHTML = '<strong class="puzzle-moves-num">0</strong><span class="puzzle-moves-unit">bước</span>';
    statusBar.appendChild(hintText);
    statusBar.appendChild(movesText);
    shell.appendChild(statusBar);

    const mgAltHost = el("div", "mg-board-host");
    mgAltHost.hidden = true;
    shell.appendChild(mgAltHost);

    const board = el("div", "puzzle-board");
    const completeImg = document.createElement("img");
    completeImg.className = "puzzle-complete-img";
    completeImg.alt = "Ảnh hoàn chỉnh của Haha";
    const shimmer = el("div", "puzzle-shimmer");
    const previewOverlay = el("div", "puzzle-preview-overlay");
    previewOverlay.hidden = true;
    const previewImg = document.createElement("img");
    previewImg.alt = "Ảnh mẫu gợi ý xếp hình";
    const previewTag = el("span", "puzzle-preview-tag", "👁 Ảnh mẫu · chạm để xếp tiếp");
    previewOverlay.appendChild(previewImg);
    previewOverlay.appendChild(previewTag);
    board.appendChild(completeImg);
    board.appendChild(shimmer);
    board.appendChild(previewOverlay);

    // Đã bỏ hoàn toàn các vòng số 1..8 đè lên ảnh ghép cho đẹp trong trẻo!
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
      tile.appendChild(inner);
      tile.dataset.piece = String(piece);
      board.appendChild(tile);
      tileEls.push(tile);
      tileInners.push(inner);
    }

    function applySquareImage(src) {
      if (croppedCache[src]) {
        completeImg.src = croppedCache[src];
        previewImg.src = croppedCache[src];
        tileInners.forEach(function (inner) {
          inner.style.backgroundImage = 'url("' + croppedCache[src] + '")';
        });
        return;
      }
      cropImageToSquare(src, function (squareUrl) {
        croppedCache[src] = squareUrl;
        completeImg.src = squareUrl;
        previewImg.src = squareUrl;
        tileInners.forEach(function (inner) {
          inner.style.backgroundImage = 'url("' + squareUrl + '")';
        });
      });
    }

    shell.appendChild(board);

    const actions = el("div", "puzzle-actions puzzle-icon-dock");
    function makeIconBtn(iconChar, shortLabel, titleText, extraClass) {
      const btn = el("button", "puzzle-btn puzzle-icon-btn" + (extraClass ? " " + extraClass : ""));
      btn.type = "button";
      btn.setAttribute("aria-label", titleText);
      btn.title = titleText;
      btn.innerHTML =
        '<span class="puzzle-ico" aria-hidden="true">' + iconChar + '</span>' +
        '<span class="puzzle-lbl">' + shortLabel + '</span>';
      return btn;
    }
    const previewBtn = makeIconBtn("👁", "Mẫu", "Xem ảnh mẫu");
    const shuffleBtn = makeIconBtn("↻", "Xáo", "Xáo lại / Chơi lại");
    const nextPhotoBtn = makeIconBtn("🖼", "Ảnh", "Đổi ảnh khác");
    const solveBtn = makeIconBtn("✦", "Gợi ý", "Xếp giúp (3 lần free)", "puzzle-btn-magic");
    const lbToggleBtn = makeIconBtn("🏆", "Kỷ lục", "Xem Bảng Xếp Hạng");
    actions.appendChild(previewBtn);
    actions.appendChild(shuffleBtn);
    if (imagePool.length > 1) {
      actions.appendChild(nextPhotoBtn);
    }
    actions.appendChild(solveBtn);
    actions.appendChild(lbToggleBtn);
    shell.appendChild(actions);

    function setPreviewOpen(open) {
      const show = Boolean(open && !solved);
      previewOverlay.hidden = !show;
      previewBtn.classList.toggle("is-active", show);
      const lbl = previewBtn.querySelector(".puzzle-lbl");
      if (lbl) lbl.textContent = show ? "Ẩn" : "Mẫu";
    }

    previewBtn.addEventListener("click", function () {
      hapticTap(6);
      setPreviewOpen(previewOverlay.hidden);
    });
    previewOverlay.addEventListener("click", function () {
      hapticTap(6);
      setPreviewOpen(false);
    });

    const reward = el("div", "puzzle-reward");
    reward.hidden = true;
    const rewardBadgeEl = el("span", "puzzle-reward-badge", cfg.secretBadge);
    const rewardTitleEl = el("h3", "puzzle-reward-title", cfg.secretTitle);
    const rewardMsgEl = el("p", "puzzle-reward-msg", cfg.secretMessage);
    reward.appendChild(rewardBadgeEl);
    reward.appendChild(rewardTitleEl);
    reward.appendChild(rewardMsgEl);

    const SEASON_GAMES = {
      winter: {
        mode: "puzzle",
        title: "Ghép mảnh kỷ niệm Giáng Sinh",
        subtitle: "Chạm hoặc vuốt mảnh ảnh để ghép trọn khoảnh khắc Noel của Haha!",
        hint: "Gợi ý: chạm hoặc vuốt mảnh cạnh ô trống",
        badge: "✦ Chứng nhận Giáng Sinh · Bé Haha ✦",
        prizeTitle: "Quà Giáng Sinh Ấm Áp từ Haha 🎄",
        prizeMsg: "Cảm ơn ông bà và cả nhà đã hoàn thành trò chơi! Chúc cả nhà mùa Giáng Sinh an lành và ngập tràn tiếng cười bên Haha! ♥",
      },
      spring: {
        mode: "memory",
        cardBack: "🧧",
        title: "Lật Bao Lì Xì Tìm Ảnh Haha",
        subtitle: "Lật mở các phong lì xì đỏ để tìm 6 cặp ảnh giống nhau của Haha nhé!",
        hint: "Gợi ý: chạm 2 bao lì xì giống nhau để nhận lộc",
        badge: "✦ Chứng nhận Khai Xuân · Tết Nhà Haha ✦",
        prizeTitle: "Lộc Xuân An Khang & May Mắn 🧧",
        prizeMsg: "Chúc Mừng Năm Mới! Chúc ông bà và gia đình vạn sự như ý, dồi dào sức khỏe và đón mùa Xuân rực rỡ bên Haha! 🌸",
      },
      liberation: {
        mode: "wheel",
        title: "Vòng Quay Đại Lễ 30/4 · 1/5",
        subtitle: "Bấm Quay để nhận quà may mắn & lời chúc rạng rỡ từ bé Haha!",
        hint: "Gợi ý: chạm nút QUAY ở tâm vòng quay sao vàng",
        badge: "✦ Chứng nhận Đại Lễ 30/4 · Công Dân Nhí Haha ✦",
        prizeTitle: "Quà Tự Hào Đại Lễ 30/4 · 1/5 🇻🇳",
        prizeMsg: "Chúc đại gia đình kỳ nghỉ lễ 30/4 – 1/5 thật vui vẻ, bình an và đầy ắp khoảnh khắc sum vầy bên Haha! ★",
      },
      summer: {
        mode: "catch",
        targetEmoji: "🫧",
        title: "Chạm Bắt Bong Bóng 1/6",
        subtitle: "Chạm thật nhanh vào 8 bong bóng có mặt bé Haha để mở quà Thiếu Nhi!",
        hint: "Gợi ý: chạm nhanh vào các bong bóng bay lên",
        badge: "✦ Chứng nhận Thiếu Nhi 1/6 · Nắng Hè Haha ✦",
        prizeTitle: "Hộp Kẹo Ngọt & Bóng Bay 1/6 🍬",
        prizeMsg: "Chúc bé Haha và cả nhà mùa hè rực rỡ nắng vàng, tươi vui hồn nhiên và khỏe mạnh mỗi ngày nhé! ☀️",
      },
      gratitude: {
        mode: "xo",
        title: "Cờ Caro XO Sen Bình An 🪷",
        subtitle: "Chơi XO cùng người bạn trong nhà Haha hoặc đấu vui cùng nhân vật thân thiện!",
        hint: "Gợi ý: xếp đủ hàng ngang, dọc hoặc chéo để chiến thắng",
        badge: "✦ Chứng nhận Bình An & Tri Ân 27/7 ✦",
        prizeTitle: "Thiệp Hoa Sen Bình An & Yêu Thương 🪷",
        prizeMsg: "Gửi trọn lòng biết ơn và lời chúc sức khỏe, bình yên nhất tới ông bà, bố mẹ và thiên thần nhỏ Haha! ♥",
      },
      national: {
        mode: "wheel",
        title: "Vòng Quay Quốc Khánh 2/9",
        subtitle: "Quay Vòng Quay Sao Vàng để nhận thiệp mừng Tết Độc Lập cùng Haha!",
        hint: "Gợi ý: chạm nút QUAY ở giữa vòng quay may mắn",
        badge: "✦ Chứng nhận Quốc Khánh 2/9 · Bé Haha ✦",
        prizeTitle: "Thiệp Vàng Mừng Tết Độc Lập 2/9 🇻🇳",
        prizeMsg: "Chúc cả nhà ngày Quốc Khánh 2/9 thật rạng rỡ, tự hào và ngập tràn niềm vui bên công dân nhí Haha! ★",
      },
      autumn: {
        mode: "catch",
        targetEmoji: "🏮",
        title: "Bắt Đèn Lồng Đêm Trăng Rằm",
        subtitle: "Chạm bắt nhanh 8 chiếc đèn lồng Haha để mở mâm cỗ Trung Thu nhé!",
        hint: "Gợi ý: chạm nhanh đèn lồng lung linh đang bay",
        badge: "✦ Chứng nhận Đêm Hội Trăng Rằm · Haha ✦",
        prizeTitle: "Mâm Cỗ Trăng Rằm & Đèn Ông Sao 🥮",
        prizeMsg: "Trung Thu đoàn viên viên mãn — chúc ông bà, bố mẹ và chú thỏ nhỏ Haha phá cỗ thật vui dưới ánh trăng rằm! 🌕",
      },
      culture: {
        mode: "2048",
        title: "Ghép Số 2048 Di Sản Ký Ức 🏛️",
        subtitle: "Vuốt gộp các ô số cùng bậc theo tông Di Sản để chinh phục ô mục tiêu!",
        hint: "Gợi ý: vuốt 4 hướng hoặc bấm mũi tên để gộp các ô giống nhau",
        badge: "✦ Chứng nhận Di Sản Văn Hóa 23/11 · Haha ✦",
        prizeTitle: "Bức Tranh Di Sản Ký Ức Gia Đình 🏛️",
        prizeMsg: "Mỗi nụ cười của Haha là di sản vô giá của cả nhà — chúc con lớn lên nhân ái, hạnh phúc và bình an! ✦",
      },
      newyear: {
        mode: "tetris",
        blockColors: ["#F2BA36", "#E04848", "#3FA3E6", "#4AC29A", "#C084FC", "#FB923C"],
        title: "Xếp Khối Tetris Năm Mới",
        subtitle: "Xếp kín 3 hàng khối lấp lánh để mở lộc Năm Mới 1/1!",
        hint: "Gợi ý: bấm ◀ ▼ ▶ di chuyển, chạm vào khối để xoay",
        badge: "✦ Chứng nhận Khởi Đầu Năm Mới · Haha ✦",
        prizeTitle: "Lộc Khởi Đầu Năm Mới Rực Rỡ 🎆",
        prizeMsg: "Happy New Year! Chúc đại gia đình năm mới dồi dào sức khỏe, vạn sự hanh thông và luôn rộn ràng tiếng cười bên Haha! ✨",
      },
      womensday: {
        mode: "memory",
        cardBack: "💐",
        title: "Lật Hoa Hồng Tặng Bà & Mẹ 8/3",
        subtitle: "Lật mở các đóa hồng tìm 6 cặp ảnh Haha siêu cưng mừng ngày 8/3 nhé!",
        hint: "Gợi ý: chạm tìm 2 đóa hồng có ảnh Haha giống nhau",
        badge: "✦ Chứng nhận Hoa Hồng 8/3 · Bé Haha ✦",
        prizeTitle: "Bó Hoa Hồng 8/3 Tặng Bà & Mẹ 💐",
        prizeMsg: "Chúc Mẹ Ngọc, Bà nội, Bà ngoại và các cô dì luôn rạng rỡ, trẻ đẹp và ngập tràn hạnh phúc bên bé Haha! 🌹",
      },
      hungkings: {
        mode: "snake",
        foodEmoji: "🥮",
        foodName: "bánh Lạc Hồng",
        snakeHead: "#F4CF74",
        snakeBody: "#D93829",
        title: "Rắn Săn Quà Lạc Hồng 10/3",
        subtitle: "Dẫn chú rắn nhỏ ăn đủ 8 bánh lễ vật (xuyên tường an toàn) để nhận thiệp Giỗ Tổ!",
        hint: "Gợi ý: bấm mũi tên hoặc vuốt màn hình điều khiển chú rắn",
        badge: "✦ Chứng nhận Giỗ Tổ Hùng Vương 10/3 ÂL ✦",
        prizeTitle: "Thiệp Vàng Cội Nguồn Lạc Hồng 🏛️",
        prizeMsg: "Dù ai đi ngược về xuôi — chúc đại gia đình mình luôn sum vầy, bình an và tự hào bên công dân nhí Haha! 🥁",
      },
      vnwomen: {
        mode: "catch",
        targetEmoji: "🌹",
        title: "Hái Hoa Hồng 20/10 Tặng Mẹ & Bà",
        subtitle: "Chạm thật nhanh 8 đóa hoa hồng Haha để kết bó hoa siêu đẹp mừng 20/10!",
        hint: "Gợi ý: chạm nhanh vào các đóa hồng đang bay lên",
        badge: "✦ Chứng nhận Hoa Hồng 20/10 · Bé Haha ✦",
        prizeTitle: "Bó Hồng Nhung 20/10 Tặng Bà & Mẹ 🌹",
        prizeMsg: "Chúc mừng Ngày Phụ Nữ Việt Nam 20/10! Gửi trọn yêu thương và ngàn nụ cười của Haha tới Bà và Mẹ! 💖",
      },
      halloween: {
        mode: "snake",
        foodEmoji: "🎃",
        foodName: "kẹo bí ngô",
        snakeHead: "#FFE066",
        snakeBody: "#F2882E",
        title: "Rắn Săn Kẹo Bí Ngô Haha",
        subtitle: "Dẫn chú rắn đáng yêu ăn đủ 8 quả bí ngô kẹo ngọt để mở giỏ quà Halloween!",
        hint: "Gợi ý: bấm mũi tên hoặc vuốt 4 hướng săn kẹo bí ngô",
        badge: "✦ Chứng nhận Halloween Cổ Tích · Haha ✦",
        prizeTitle: "Giỏ Kẹo Ngọt Bí Ngô Halloween 🎃",
        prizeMsg: "Trick or Treat! Chúc cả nhà một đêm Halloween thật vui tươi, ấm áp và ngọt lịm tiếng cười bên chú bí ngô nhỏ Haha! 🍬",
      },
      teachersday: {
        mode: "tetris",
        blockColors: ["#F5B731", "#4A90D9", "#52C49A", "#E86D6D", "#A78BFA", "#F59E0B"],
        title: "Xếp Khối Tetris Tri Ân 20/11",
        subtitle: "Xếp đầy 3 hàng khối sắc màu để mở bó hoa hướng dương tri ân 20/11!",
        hint: "Gợi ý: bấm ◀ ▼ ▶ di chuyển, chạm vào khối để xoay",
        badge: "✦ Chứng nhận Tri Ân 20/11 · Bé Haha ✦",
        prizeTitle: "Bó Hoa Hướng Dương Tri Ân 20/11 📖",
        prizeMsg: "Mừng Ngày Nhà Giáo Việt Nam 20/11! Chúc các thầy cô cùng ông bà, bố mẹ luôn khỏe mạnh, rạng rỡ niềm vui! 🌻",
      },
    };

    let activeGameSeason = "winter";
    let activeGameCleanup = null;

    function getCurGameCfg() {
      return SEASON_GAMES[activeGameSeason] || SEASON_GAMES.winter;
    }

    const downloadBtn = el(
      "button",
      "puzzle-download-btn",
      "✦ Lưu thiệp Chứng nhận về máy"
    );
    downloadBtn.type = "button";

    function downloadCertificateCard() {
      const gCfg = getCurGameCfg();
      const currentSrc = croppedCache[imagePool[currentImageIndex]] || imagePool[currentImageIndex];
      const cs = getComputedStyle(document.documentElement);
      const accentPine = (cs.getPropertyValue("--pine") || "#1E4635").trim();
      const accentBerry = (cs.getPropertyValue("--berry") || "#8E2933").trim();
      const img = new Image();
      img.onload = function () {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 1080;
          canvas.height = 1350;
          const ctx = canvas.getContext("2d");

          const bgGrad = ctx.createLinearGradient(0, 0, 0, 1350);
          bgGrad.addColorStop(0, "#FAF4E8");
          bgGrad.addColorStop(1, "#F3E5D0");
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, 1080, 1350);

          ctx.strokeStyle = "#C69B4B";
          ctx.lineWidth = 4;
          ctx.strokeRect(42, 42, 996, 1266);
          ctx.strokeStyle = "rgba(198, 155, 75, 0.45)";
          ctx.lineWidth = 2;
          ctx.strokeRect(60, 60, 960, 1230);

          ctx.textAlign = "center";
          ctx.fillStyle = accentBerry;
          ctx.font = "700 26px 'Be Vietnam Pro', sans-serif";
          ctx.fillText(gCfg.badge, 540, 136);

          ctx.fillStyle = accentPine;
          ctx.font = "700 54px 'Playfair Display', Georgia, serif";
          ctx.fillText("Bé Phạm Nhật Duy (Haha)", 540, 212);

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

          ctx.fillStyle = accentBerry;
          ctx.font = "italic 700 42px 'Playfair Display', Georgia, serif";
          ctx.fillText(gCfg.prizeTitle, 540, 948);

          ctx.fillStyle = "#3E2F28";
          ctx.font = "400 29px 'Be Vietnam Pro', sans-serif";
          const words = String(gCfg.prizeMsg || "").split(/\s+/);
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
            ctx.fillText(ln, 540, 1018 + idx * 45);
          });

          ctx.fillStyle = accentPine;
          ctx.font = "italic 600 26px 'Playfair Display', Georgia, serif";
          ctx.fillText("✦ " + getHolidayDateLine(activeGameSeason) + " · hahaduynhat.github.io ✦", 540, 1252);

          const link = document.createElement("a");
          link.download = "thiep-chung-nhan-haha-" + activeGameSeason + ".png";
          link.href = canvas.toDataURL("image/png");
          link.click();
          festiveAudio.playSparkle();
          magicToast.show("Đã lưu tấm thiệp Chứng nhận lễ hội về máy! ✦", 2800);
        } catch (err) {
          magicToast.show("Không thể tạo ảnh thiệp trên trình duyệt này.", 2600);
        }
      };
      img.src = currentSrc;
    }

    downloadBtn.addEventListener("click", downloadCertificateCard);
    const rewardScorePill = el("div", "haha-reward-score-pill");
    rewardScorePill.hidden = true;
    const rewardExtraActions = el("div", "haha-reward-extra-actions");
    const rewardViewLbBtn = el("button", "haha-mod-btn haha-mod-btn-ghost", "🏆 Xem kỷ lục");
    rewardViewLbBtn.type = "button";
    const rewardShareRecBtn = el("button", "haha-mod-btn haha-mod-btn-primary", "📤 Chia sẻ kỷ lục");
    rewardShareRecBtn.type = "button";
    rewardExtraActions.appendChild(rewardViewLbBtn);
    rewardExtraActions.appendChild(rewardShareRecBtn);
    const lbPrompt = el("div", "haha-game-lb-prompt");
    lbPrompt.hidden = true;

    reward.appendChild(rewardScorePill);
    reward.appendChild(downloadBtn);
    reward.appendChild(rewardExtraActions);
    reward.appendChild(lbPrompt);
    shell.appendChild(reward);

    const LB_LOCAL_KEY = "haha_game_leaderboard_v2";
    let pendingGuestScore = null;
    let sessionGuestAccumulated = 0;
    let cachedLeaderboardRows = [];

    function getGameApiUrl() {
      return (typeof CONFIG !== "undefined" && CONFIG.wishes && String(CONFIG.wishes.commentApiUrl || "").trim()) || "";
    }

    const GAME_MODE_LABELS = {
      all: "Tổng tất cả trò",
      puzzle: "Ghép mảnh",
      memory: "Lật thẻ",
      wheel: "Vòng quay",
      catch: "Chạm bắt",
      tetris: "Tetris",
      snake: "Rắn săn mồi",
      2048: "2048",
      xo: "Cờ Caro XO",
    };
    const GAME_SHORT_GUIDES = {
      puzzle: "Chạm hoặc vuốt mảnh cạnh ô trống để xếp trọn ảnh Haha (Dễ: 3×3 · Khó: 4×4).",
      memory: "Lật mở 2 thẻ giống nhau để tìm trọn các cặp ảnh đáng yêu của Haha (Dễ: 6 cặp · Khó: 8 cặp).",
      wheel: "Bấm quay vòng quay lễ hội để nhận thiệp chứng nhận & điểm thưởng may mắn.",
      catch: "Chạm thật nhanh vào các bong bóng/quà bay lên (Khó: bay nhanh + né bom phạt 💣).",
      tetris: "Bấm ◀ ▼ ▶ di chuyển và chạm vào khối để xoay, xếp kín hàng để ăn điểm.",
      snake: "Vuốt hoặc bấm mũi tên dẫn chú rắn ăn đủ quà (Khó: có tường chướng ngại & nhanh hơn).",
      2048: "Vuốt 4 hướng gộp các ô giống nhau để chạm mốc 256 (Dễ) hoặc 512 (Khó).",
      xo: "Đấu Caro XO cùng người bạn online trong nhà Haha hoặc đấu vui cùng nhân vật thân thiện!",
    };
    let activeLbFilterMode = "all";
    let cachedLeaderboardsByMode = {};
    let gameRoundStartTs = Date.now();
    let usedAutoSolveThisRound = false;
    let activeDifficulty = "easy"; // "easy" | "hard"
    let activeGameModeOverride = "";
    let pendingJoinXoRoomId = "";

    function getCurrentGameMode() {
      if (activeGameModeOverride && GAME_MODE_LABELS[activeGameModeOverride]) return activeGameModeOverride;
      const gc = getCurGameCfg();
      return (gc && gc.mode) ? String(gc.mode) : "puzzle";
    }

    function getRowsForMode(modeKey) {
      const mKey = modeKey || "all";
      if (mKey !== "all" && Array.isArray(cachedLeaderboardsByMode[mKey]) && cachedLeaderboardsByMode[mKey].length) {
        return cachedLeaderboardsByMode[mKey];
      }
      if (mKey === "all") return cachedLeaderboardRows;
      // Lọc tạm từ cache nếu server chưa tách hoặc trả mảng lọc
      const filtered = cachedLeaderboardRows.filter(function (r) {
        return r && (r.gameMode === mKey || (r.modes && r.modes[mKey] > 0));
      }).map(function (r) {
        if (r.modes && r.modes[mKey] > 0) {
          return Object.assign({}, r, { score: r.modes[mKey] });
        }
        return r;
      }).sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
      return filtered;
    }

    function getOrCreateLbModal() {
      let m = document.getElementById("haha-leaderboard-modal");
      if (m) return m;
      m = el("div", "haha-mod-modal");
      m.id = "haha-leaderboard-modal";
      m.setAttribute("role", "dialog");
      m.setAttribute("aria-modal", "true");
      m.hidden = true;
      m.innerHTML =
        '<div class="haha-mod-backdrop"></div>' +
        '<div class="haha-mod-card">' +
        '  <div class="haha-mod-head">' +
        '    <div><h3 class="haha-mod-title" id="haha-lb-modal-title">🏆 Bảng Xếp Hạng</h3></div>' +
        '    <button type="button" class="haha-mod-close" aria-label="Đóng">✕</button>' +
        '  </div>' +
        '  <div class="haha-lb-mode-tabs" id="haha-lb-mode-tabs"></div>' +
        '  <div class="haha-game-lb-list" id="haha-lb-modal-list"></div>' +
        '  <div class="haha-game-lb-prompt" id="haha-lb-modal-cta" hidden></div>' +
        '  <div class="haha-mod-actions">' +
        '    <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-lb-modal-refresh">↻ Làm mới</button>' +
        '  </div>' +
        '</div>';
      document.body.appendChild(m);
      m.querySelector(".haha-mod-backdrop").addEventListener("click", function () { m.hidden = true; });
      m.querySelector(".haha-mod-close").addEventListener("click", function () { m.hidden = true; });
      m.querySelector("#haha-lb-modal-refresh").addEventListener("click", function () {
        syncGameLeaderboard(true);
      });
      const tabsEl = m.querySelector("#haha-lb-mode-tabs");
      ["puzzle", "memory", "wheel", "catch", "tetris", "snake", "2048", "xo", "all"].forEach(function (mk) {
        const b = el("button", "haha-admin-tab", GAME_MODE_LABELS[mk]);
        b.type = "button";
        b.dataset.lbMode = mk;
        b.addEventListener("click", function () {
          activeLbFilterMode = mk;
          renderLeaderboardRows(cachedLeaderboardRows, cachedLeaderboardsByMode);
        });
        tabsEl.appendChild(b);
      });
      return m;
    }

    function buildLbRowEl(r, rankIdx, curUserKey, curUserName) {
      const row = el("div", "haha-game-lb-row" + (rankIdx < 3 ? " is-top-" + (rankIdx + 1) : ""));
      const rKey = String(r.userKey || r.name || "").trim().toLowerCase();
      const isMe = !!(
        (curUserKey && rKey === curUserKey) ||
        (curUserName && String(r.name || "").trim().toLowerCase() === curUserName.toLowerCase())
      );
      if (isMe) row.classList.add("is-current-player");

      const medal = rankIdx === 0 ? "🥇" : rankIdx === 1 ? "🥈" : rankIdx === 2 ? "🥉" : "#" + (rankIdx + 1);
      row.appendChild(el("span", "haha-game-lb-rank", medal));

      let rankId = r.rankId || "";
      if (!rankId && isMe && typeof window.__hahaGetUserRankInfo === "function") {
        rankId = window.__hahaGetUserRankInfo().id;
      } else if (!rankId && typeof window.__hahaGetRankByScore === "function") {
        rankId = window.__hahaGetRankByScore(r.score || 0).id;
      }

      const avWrap = el("span", "haha-lb-av" + (rankId ? " lol-frame-" + rankId : ""));
      if (r.avatar) {
        const avImg = document.createElement("img");
        avImg.src = r.avatar;
        avImg.alt = "";
        avImg.referrerPolicy = "no-referrer";
        avImg.onerror = function () {
          avWrap.textContent = String(r.name || "H").trim().slice(0, 1).toUpperCase();
        };
        avWrap.appendChild(avImg);
      } else {
        avWrap.textContent = String(r.name || "H").trim().slice(0, 1).toUpperCase();
      }
      row.appendChild(avWrap);

      const nameWrap = el("span", "haha-game-lb-name");
      nameWrap.appendChild(el("span", "haha-game-lb-player", String(r.name || "Thành viên")));
      if (rankId && typeof window.__hahaGetRankBadgeEl === "function") {
        nameWrap.appendChild(window.__hahaGetRankBadgeEl(rankId));
      }
      if (isMe) nameWrap.appendChild(el("span", "haha-lb-you-tag", "Bạn"));
      if (r.wins) nameWrap.appendChild(el("span", "haha-lb-wins", r.wins + " ván"));
      row.appendChild(nameWrap);

      row.appendChild(el("span", "haha-game-lb-score", (r.score || 0) + " đ"));
      return row;
    }

    function populateLeaderboardList(host, rows, maxItems, emptyGameLabel) {
      if (!host) return;
      host.innerHTML = "";
      const list = Array.isArray(rows) ? rows : [];
      if (!list.length) {
        host.appendChild(el("p", "haha-mod-sub", "Chưa có kỷ lục cho " + (emptyGameLabel || "trò chơi này") + " — chơi thắng & đăng nhập để dẫn đầu Top 1 nhé!"));
        return;
      }
      const curU = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
      const curKey = curU && curU.userKey ? String(curU.userKey).trim().toLowerCase() : "";
      const curName = curU && curU.name ? String(curU.name).trim() : "";

      const sliceEnd = maxItems || list.length;
      let meShown = false;
      list.slice(0, sliceEnd).forEach(function (r, idx) {
        const row = buildLbRowEl(r, idx, curKey, curName);
        if (row.classList.contains("is-current-player")) meShown = true;
        host.appendChild(row);
      });
      if (!meShown && (curKey || curName)) {
        for (let j = sliceEnd; j < list.length; j += 1) {
          const rj = list[j];
          const rKey = String(rj.userKey || rj.name || "").trim().toLowerCase();
          if ((curKey && rKey === curKey) || (curName && String(rj.name || "").trim().toLowerCase() === curName.toLowerCase())) {
            host.appendChild(buildLbRowEl(rj, j, curKey, curName));
            break;
          }
        }
      }
    }

    function renderLeaderboardRows(rows, byModeMap) {
      cachedLeaderboardRows = Array.isArray(rows) ? rows.slice(0, 20) : [];
      if (byModeMap && typeof byModeMap === "object") {
        cachedLeaderboardsByMode = byModeMap;
      }
      const curMode = getCurrentGameMode();
      const m = document.getElementById("haha-leaderboard-modal");
      if (m) {
        const titleEl = m.querySelector("#haha-lb-modal-title");
        if (titleEl) {
          titleEl.textContent = "🏆 BXH · " + (GAME_MODE_LABELS[activeLbFilterMode] || "Nhà Haha");
        }
        m.querySelectorAll("[data-lb-mode]").forEach(function (btn) {
          btn.classList.toggle("is-active", btn.dataset.lbMode === activeLbFilterMode);
        });
        const host = m.querySelector("#haha-lb-modal-list");
        const ctaBox = m.querySelector("#haha-lb-modal-cta");
        populateLeaderboardList(host, getRowsForMode(activeLbFilterMode), 15, GAME_MODE_LABELS[activeLbFilterMode]);
        const curU = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
        if (ctaBox) {
          if (!curU || !curU.name) {
            ctaBox.innerHTML =
              '<span>Đăng nhập để lưu điểm kỷ lục của bạn!</span>' +
              '<button type="button" class="haha-mod-btn haha-mod-btn-primary" id="haha-lb-m-login">Đăng nhập</button>';
            ctaBox.hidden = false;
            const b = ctaBox.querySelector("#haha-lb-m-login");
            if (b) {
              b.addEventListener("click", function () {
                m.hidden = true;
                if (typeof window.__hahaOpenAccountModal === "function") window.__hahaOpenAccountModal();
              });
            }
          } else {
            ctaBox.hidden = true;
          }
        }
      }
      const vm = document.getElementById("haha-victory-modal");
      if (vm && !vm.hidden) {
        const vTitle = vm.querySelector("#haha-vic-lb-title");
        if (vTitle) vTitle.textContent = "🏆 BXH · " + (GAME_MODE_LABELS[curMode] || "Trò chơi");
        populateLeaderboardList(vm.querySelector("#haha-vic-lb-list"), getRowsForMode(curMode), 5, GAME_MODE_LABELS[curMode]);
      }
    }

    function openLeaderboardModal(preferredMode) {
      activeLbFilterMode = preferredMode || getCurrentGameMode();
      const m = getOrCreateLbModal();
      renderLeaderboardRows(cachedLeaderboardRows, cachedLeaderboardsByMode);
      m.hidden = false;
      syncGameLeaderboard(true);
    }
    window.__hahaOpenLeaderboardModal = openLeaderboardModal;

    function openDirectVictoryModal(gCfg, earnedScore, totalPts, isGuest) {
      const modeKey = (gCfg && gCfg.mode) ? gCfg.mode : "puzzle";
      const modeTitle = GAME_MODE_LABELS[modeKey] || "Trò chơi";
      let vm = document.getElementById("haha-victory-modal");
      if (!vm) {
        vm = el("div", "haha-mod-modal haha-victory-modal");
        vm.id = "haha-victory-modal";
        vm.setAttribute("role", "dialog");
        vm.setAttribute("aria-modal", "true");
        vm.innerHTML =
          '<div class="haha-mod-backdrop"></div>' +
          '<div class="haha-mod-card haha-victory-card">' +
          '  <button type="button" class="haha-mod-close haha-vic-close" aria-label="Đóng">✕</button>' +
          '  <div class="haha-vic-hero">' +
          '    <span class="puzzle-reward-badge" id="haha-vic-badge"></span>' +
          '    <h3 class="puzzle-reward-title" id="haha-vic-title"></h3>' +
          '    <p class="haha-vic-msg" id="haha-vic-msg"></p>' +
          '    <div class="haha-reward-score-pill" id="haha-vic-score"></div>' +
          '  </div>' +
          '  <div class="haha-vic-actions">' +
          '    <button type="button" class="haha-mod-btn haha-mod-btn-primary" id="haha-vic-share">📤 Chia sẻ kỷ lục</button>' +
          '    <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-vic-save-card">🎴 Lưu thiệp</button>' +
          '    <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-vic-replay">↻ Chơi tiếp</button>' +
          '  </div>' +
          '  <div class="haha-vic-lb-wrap">' +
          '    <div class="haha-game-lb-head">' +
          '      <h4 class="haha-game-lb-title" id="haha-vic-lb-title">🏆 Bảng Xếp Hạng</h4>' +
          '      <button type="button" class="haha-vic-full-lb" id="haha-vic-full-lb">Xem tất cả →</button>' +
          '    </div>' +
          '    <div class="haha-game-lb-list" id="haha-vic-lb-list"></div>' +
          '    <div class="haha-game-lb-prompt" id="haha-vic-login-cta" hidden></div>' +
          '  </div>' +
          '</div>';
        document.body.appendChild(vm);
        const closeVm = function () { vm.hidden = true; };
        vm.querySelector(".haha-mod-backdrop").addEventListener("click", closeVm);
        vm.querySelector(".haha-vic-close").addEventListener("click", closeVm);
        vm.querySelector("#haha-vic-share").addEventListener("click", shareRecordImageCard);
        vm.querySelector("#haha-vic-save-card").addEventListener("click", downloadCertificateCard);
        vm.querySelector("#haha-vic-replay").addEventListener("click", function () {
          vm.hidden = true;
          mountSeasonMiniGame(activeGameSeason, true);
        });
        vm.querySelector("#haha-vic-full-lb").addEventListener("click", function () {
          vm.hidden = true;
          openLeaderboardModal(getCurrentGameMode());
        });
      }
      vm.querySelector("#haha-vic-badge").textContent = gCfg.badge || "";
      vm.querySelector("#haha-vic-title").textContent = gCfg.prizeTitle || "";
      vm.querySelector("#haha-vic-msg").textContent = gCfg.prizeMsg || "";
      vm.querySelector("#haha-vic-lb-title").textContent = "🏆 BXH · " + modeTitle;
      vm.querySelector("#haha-vic-score").textContent = earnedScore <= 0
        ? "Hoàn thành bằng Xếp giúp (không cộng điểm BXH)"
        : isGuest
        ? ("+" + earnedScore + " đ (" + modeTitle + ") · Tạm tích lũy: " + totalPts + " đ")
        : ("+" + earnedScore + " đ (" + modeTitle + ") · 🏆 Tổng: " + totalPts + " đ");

      populateLeaderboardList(vm.querySelector("#haha-vic-lb-list"), getRowsForMode(modeKey), 5, modeTitle);
      const ctaEl = vm.querySelector("#haha-vic-login-cta");
      if (isGuest) {
        ctaEl.innerHTML =
          '<span>Đăng nhập để lưu <b>' + totalPts + ' điểm</b> kỷ lục của bạn!</span>' +
          '<button type="button" class="haha-mod-btn haha-mod-btn-primary" id="haha-vic-login-btn">Đăng nhập lưu điểm</button>';
        ctaEl.hidden = false;
        const lbBtn = ctaEl.querySelector("#haha-vic-login-btn");
        if (lbBtn) {
          lbBtn.addEventListener("click", function () {
            vm.hidden = true;
            if (typeof window.__hahaOpenAccountModal === "function") window.__hahaOpenAccountModal();
          });
        }
      } else {
        ctaEl.hidden = true;
      }
      vm.hidden = false;
    }

    function syncGameLeaderboard(forceRefresh) {
      if (!cachedLeaderboardRows.length) {
        try {
          const s = localStorage.getItem(LB_LOCAL_KEY);
          if (s) {
            const parsed = JSON.parse(s);
            if (Array.isArray(parsed)) cachedLeaderboardRows = parsed;
            else if (parsed && Array.isArray(parsed.all)) {
              cachedLeaderboardRows = parsed.all;
              cachedLeaderboardsByMode = parsed.byMode || {};
            }
          }
        } catch (e) {}
      }
      renderLeaderboardRows(cachedLeaderboardRows, cachedLeaderboardsByMode);
      const apiUrl = getGameApiUrl();
      if (!apiUrl || typeof fetch !== "function") return;
      const promise = (typeof window.__hahaFetchBootstrap === "function" && !forceRefresh)
        ? window.__hahaFetchBootstrap(apiUrl, false)
        : fetch(apiUrl + (apiUrl.indexOf("?") === -1 ? "?" : "&") + "action=leaderboard").then(function (r) { return r.json(); });
      promise
        .then(function (d) {
          if (d && Array.isArray(d.leaderboard)) {
            const byMode = (d.leaderboardsByMode && typeof d.leaderboardsByMode === "object") ? d.leaderboardsByMode : cachedLeaderboardsByMode;
            try { localStorage.setItem(LB_LOCAL_KEY, JSON.stringify({ all: d.leaderboard, byMode: byMode })); } catch (e) {}
            renderLeaderboardRows(d.leaderboard, byMode);
          }
        })
        .catch(function () {});
    }

    function shareRecordImageCard() {
      const curU = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
      const pName = (curU && curU.name) ? curU.name : "Khách ghé thăm";
      const totalPts = (curU && curU.totalScore) ? curU.totalScore : sessionGuestAccumulated;
      const canvas = document.createElement("canvas");
      canvas.width = 900;
      canvas.height = 540;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff8f0";
      ctx.fillRect(0, 0, 900, 540);
      ctx.strokeStyle = "#c69b4b";
      ctx.lineWidth = 10;
      ctx.strokeRect(24, 24, 852, 492);
      ctx.fillStyle = "#2c553b";
      ctx.textAlign = "center";
      ctx.font = "bold 34px sans-serif";
      ctx.fillText("🏆 CHỨNG NHẬN KỶ LỤC NHÀ HAHA", 450, 120);
      ctx.fillStyle = "#b85130";
      ctx.font = "bold 54px sans-serif";
      ctx.fillText(pName, 450, 230);
      ctx.fillStyle = "#365741";
      ctx.font = "bold 68px sans-serif";
      ctx.fillText(totalPts + " ĐIỂM", 450, 335);
      ctx.fillStyle = "#665042";
      ctx.font = "24px sans-serif";
      ctx.fillText("Cùng tham gia lập kỷ lục tại hahaduynhat.github.io ♥", 450, 445);

      canvas.toBlob(function (blob) {
        if (!blob) return;
        const file = new File([blob], "ky-luc-haha.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({
            title: "Kỷ lục Nhà Haha 🏆",
            text: pName + " vừa đạt " + totalPts + " điểm tại Web Bé Haha!",
            files: [file],
          }).catch(function () {});
          return;
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "ky-luc-haha-" + pName.replace(/\s+/g, "-") + ".png";
        a.click();
        magicToast.show("Đã lưu ảnh kỷ lục về máy để chia sẻ Zalo/Facebook! 🏆", 3000);
      }, "image/png");
    }

    function submitPlayerScore(deltaScore, gameName, gameMode) {
      const curU = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
      if (!curU || !curU.name || !deltaScore || deltaScore <= 0) return;
      const modeKey = String(gameMode || getCurrentGameMode() || "puzzle");
      const playMs = Math.max(0, Date.now() - (gameRoundStartTs || Date.now()));
      const safeDelta = Math.max(10, Math.min(280, Math.round(Number(deltaScore || 0))));
      const nextLocalTotal = Number(curU.totalScore || 0) + safeDelta;
      const nextLocalWins = Number(curU.wins || 0) + 1;
      if (typeof window.__hahaUpdateUserScore === "function") {
        window.__hahaUpdateUserScore(nextLocalTotal, nextLocalWins);
      }
      try {
        window.dispatchEvent(new CustomEvent("haha:game-won", { detail: { score: safeDelta, gameMode: modeKey, gameName: GAME_MODE_LABELS[modeKey] || gameName || "Mini-game", difficulty: activeDifficulty } }));
      } catch (e) {}
      rewardScorePill.textContent =
        "+" + safeDelta + " điểm (" + (GAME_MODE_LABELS[modeKey] || "Trò chơi") + ") · 🏆 Tổng: " + nextLocalTotal + " điểm";
      rewardScorePill.hidden = false;

      const curRankId = typeof window.__hahaGetUserRankInfo === "function" ? window.__hahaGetUserRankInfo(curU).id : "iron";
      const apiUrl = getGameApiUrl();
      if (apiUrl && typeof fetch === "function") {
        fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            type: "game_score",
            userKey: curU.userKey || String(curU.name).toLowerCase(),
            name: String(curU.name).trim().slice(0, 60),
            avatar: curU.avatar || "",
            rankId: curRankId,
            score: safeDelta,
            game: GAME_MODE_LABELS[modeKey] || gameName || "Mini-game",
            gameMode: modeKey,
            playMs: playMs,
            theme: activeGameSeason || "winter",
          }),
        })
          .then(function (r) { return r.json(); })
          .then(function (d) {
            if (d && typeof d.totalScore === "number" && typeof window.__hahaUpdateUserScore === "function") {
              window.__hahaUpdateUserScore(d.totalScore, d.wins || nextLocalWins);
              rewardScorePill.textContent =
                "+" + safeDelta + " điểm (" + (GAME_MODE_LABELS[modeKey] || "Trò chơi") + ") · 🏆 Tổng: " + d.totalScore + " điểm";
            }
            if (d && Array.isArray(d.leaderboard)) {
              const byMode = (d.leaderboardsByMode && typeof d.leaderboardsByMode === "object") ? d.leaderboardsByMode : cachedLeaderboardsByMode;
              try { localStorage.setItem(LB_LOCAL_KEY, JSON.stringify({ all: d.leaderboard, byMode: byMode })); } catch (e) {}
              renderLeaderboardRows(d.leaderboard, byMode);
            }
          })
          .catch(function () {});
      }
      lbPrompt.hidden = true;
    }

    lbToggleBtn.addEventListener("click", function () { openLeaderboardModal(getCurrentGameMode()); });
    rewardViewLbBtn.addEventListener("click", function () { openLeaderboardModal(getCurrentGameMode()); });
    rewardShareRecBtn.addEventListener("click", shareRecordImageCard);
    window.addEventListener("haha:user-changed", function (ev) {
      const u = ev && ev.detail ? ev.detail : null;
      if (u && u.name && pendingGuestScore) {
        const toSend = pendingGuestScore;
        pendingGuestScore = null;
        submitPlayerScore(toSend.score, toSend.game, toSend.gameMode);
      }
    });
    setTimeout(function () { syncGameLeaderboard(false); }, 600);

    // 1. Thẻ khởi động tối giản ngay trên trang (Nút Chơi Ngay + tên trò + ghi chú cách chơi ngắn gọn)
    const launcherCard = el("div", "haha-game-launcher reveal");
    const launcherPlayBtn = el("button", "haha-launcher-play-btn", "▶ Chơi Ngay");
    launcherPlayBtn.type = "button";
    const launcherTitleEl = el("h3", "haha-launcher-title", cfg.title);
    const launcherGuideEl = el("p", "haha-launcher-guide", GAME_SHORT_GUIDES.puzzle);
    const launcherFoot = el("div", "haha-launcher-foot");
    const launcherLbBtn = el("button", "haha-mod-btn haha-mod-btn-ghost", "🏆 Bảng Xếp Hạng");
    launcherLbBtn.type = "button";
    launcherLbBtn.addEventListener("click", function () { openLeaderboardModal(getCurrentGameMode()); });
    launcherFoot.appendChild(launcherLbBtn);
    launcherCard.appendChild(launcherPlayBtn);
    launcherCard.appendChild(launcherTitleEl);
    launcherCard.appendChild(launcherGuideEl);
    launcherCard.appendChild(launcherFoot);
    wrap.appendChild(launcherCard);
    section.appendChild(wrap);

    // 2. Cửa sổ Không Gian Chơi Mở Rộng (Fullscreen Arena Modal)
    const arenaModal = el("div", "haha-mod-modal haha-arena-modal");
    arenaModal.id = "haha-game-arena";
    arenaModal.setAttribute("role", "dialog");
    arenaModal.setAttribute("aria-modal", "true");
    arenaModal.hidden = true;
    const arenaBackdrop = el("div", "haha-mod-backdrop");
    const arenaCard = el("div", "haha-mod-card haha-arena-card");
    arenaCard.innerHTML =
      '<div class="haha-arena-head">' +
      '  <div class="haha-arena-head-title">' +
      '    <h3 class="haha-mod-title" id="haha-arena-title">🎮 Trò chơi Nhà Haha</h3>' +
      '  </div>' +
      '  <button type="button" class="haha-mod-close" id="haha-arena-close" aria-label="Đóng trò chơi">✕</button>' +
      '</div>' +
      '<div class="haha-arena-mode-bar" id="haha-arena-mode-bar"></div>' +
      '<div class="haha-arena-diff-bar">' +
      '  <span class="haha-diff-label">Độ khó:</span>' +
      '  <button type="button" class="haha-diff-btn is-active" data-diff="easy">🌱 Dễ</button>' +
      '  <button type="button" class="haha-diff-btn" data-diff="hard">🔥 Khó (×1.5 đ)</button>' +
      '</div>' +
      '<div class="haha-arena-body" id="haha-arena-body"></div>';
    arenaModal.appendChild(arenaBackdrop);
    arenaModal.appendChild(arenaCard);
    document.body.appendChild(arenaModal);

    const arenaTitleEl = arenaCard.querySelector("#haha-arena-title");
    const arenaModeBar = arenaCard.querySelector("#haha-arena-mode-bar");
    const arenaBody = arenaCard.querySelector("#haha-arena-body");
    arenaBody.appendChild(shell);

    ["puzzle", "memory", "catch", "tetris", "snake", "2048", "xo", "wheel"].forEach(function (mk) {
      const mb = el("button", "haha-admin-tab", GAME_MODE_LABELS[mk]);
      mb.type = "button";
      mb.dataset.arenaMode = mk;
      mb.addEventListener("click", function () {
        activeGameModeOverride = mk;
        pendingJoinXoRoomId = "";
        mountSeasonMiniGame(activeGameSeason, true);
        if (!arenaModal.hidden && festiveAudio && typeof festiveAudio.startGameBgm === "function") {
          festiveAudio.startGameBgm(getCurrentGameMode(), activeGameSeason);
        }
      });
      arenaModeBar.appendChild(mb);
    });

    arenaCard.querySelectorAll("[data-diff]").forEach(function (db) {
      db.addEventListener("click", function () {
        const nextD = db.dataset.diff === "hard" ? "hard" : "easy";
        if (nextD === activeDifficulty) return;
        activeDifficulty = nextD;
        arenaCard.querySelectorAll("[data-diff]").forEach(function (x) {
          x.classList.toggle("is-active", x.dataset.diff === activeDifficulty);
        });
        mountSeasonMiniGame(activeGameSeason, true);
      });
    });

    function openGameArena(forceMode, joinRoomId) {
      if (forceMode) activeGameModeOverride = forceMode;
      pendingJoinXoRoomId = joinRoomId || "";
      arenaModal.hidden = false;
      document.body.classList.add("no-scroll");
      mountSeasonMiniGame(activeGameSeason, true);
      if (festiveAudio && typeof festiveAudio.startGameBgm === "function") {
        festiveAudio.startGameBgm(getCurrentGameMode(), activeGameSeason);
      }
    }

    function closeGameArena() {
      if (arenaModal.hidden) return;
      exitGameFocus();
      if (typeof activeGameCleanup === "function") {
        activeGameCleanup();
        activeGameCleanup = null;
      }
      if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
      arenaModal.hidden = true;
      document.body.classList.remove("no-scroll");
      if (festiveAudio && typeof festiveAudio.stopGameBgm === "function") {
        festiveAudio.stopGameBgm();
      }
    }

    launcherPlayBtn.addEventListener("click", function () {
      hapticTap(10);
      openGameArena("", "");
    });
    arenaBackdrop.addEventListener("click", closeGameArena);
    arenaCard.querySelector("#haha-arena-close").addEventListener("click", closeGameArena);
    window.__hahaJoinXoRoom = function (roomId) {
      openGameArena("xo", roomId);
    };

    let posOfPiece = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    let history = [];
    let moves = 0;
    let solved = false;
    let autoSolving = false;
    let autoTimer = null;
    let freeHelpsLeft = 3;

    function syncSolveBtnLabel() {
      const solveLbl = solveBtn.querySelector(".puzzle-lbl");
      if (solveLbl) solveLbl.textContent = "Gợi ý (" + freeHelpsLeft + ")";
    }

    // Tìm đường đi ngắn nhất chuẩn xác từ trạng thái hiện tại về tranh hoàn chỉnh (Bidirectional BFS < 3ms)
    function findOptimalPuzzlePath(startPos) {
      const startKey = startPos.join("");
      const goalKey = "012345678";
      if (startKey === goalKey) return [];

      const fwd = new Map();
      fwd.set(startKey, { prev: null, move: -1 });
      const bwd = new Map();
      bwd.set(goalKey, { next: null, move: -1 });

      let qF = [startPos.slice()];
      let qB = [[0, 1, 2, 3, 4, 5, 6, 7, 8]];
      let meetKey = null;
      let visited = 2;

      function expandLevel(queue, ownMap, otherMap, isForward) {
        const nextQueue = [];
        for (let qi = 0; qi < queue.length; qi += 1) {
          const arr = queue[qi];
          const curKey = arr.join("");
          const ePos = arr[8];
          const nbs = getNeighbors(ePos);
          for (let ni = 0; ni < nbs.length; ni += 1) {
            const nbPos = nbs[ni];
            let pIdx = -1;
            for (let i = 0; i < 8; i += 1) {
              if (arr[i] === nbPos) {
                pIdx = i;
                break;
              }
            }
            if (pIdx === -1) continue;
            const nxt = arr.slice();
            nxt[pIdx] = ePos;
            nxt[8] = nbPos;
            const nKey = nxt.join("");
            if (ownMap.has(nKey)) continue;
            if (isForward) {
              ownMap.set(nKey, { prev: curKey, move: nbPos });
            } else {
              ownMap.set(nKey, { next: curKey, move: ePos });
            }
            visited += 1;
            if (otherMap.has(nKey)) {
              meetKey = nKey;
              return null;
            }
            nextQueue.push(nxt);
          }
        }
        return nextQueue;
      }

      while (qF.length && qB.length && !meetKey && visited < 28000) {
        if (qF.length <= qB.length) {
          qF = expandLevel(qF, fwd, bwd, true) || [];
        } else {
          qB = expandLevel(qB, bwd, fwd, false) || [];
        }
      }

      if (!meetKey) return null;

      const leftMoves = [];
      let cur = meetKey;
      while (cur && cur !== startKey) {
        const rec = fwd.get(cur);
        if (!rec) break;
        leftMoves.push(rec.move);
        cur = rec.prev;
      }
      leftMoves.reverse();

      const rightMoves = [];
      cur = meetKey;
      while (cur && cur !== goalKey) {
        const rec = bwd.get(cur);
        if (!rec) break;
        rightMoves.push(rec.move);
        cur = rec.next;
      }
      return leftMoves.concat(rightMoves);
    }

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
      movesText.innerHTML = solved
        ? '<strong class="puzzle-moves-num">Hoàn thành! ✦</strong>'
        : '<strong class="puzzle-moves-num">' + moves + '</strong><span class="puzzle-moves-unit">bước</span>';
    }

    // Chế độ tập trung chơi Mini-game (thuần GPU 60fps — 0% SVG mask, 0% vòng lặp rAF khi chơi!):
    // Nâng khung hộp chơi lên trên lớp tối tĩnh -> siêu mượt tuyệt đối trên mọi dòng điện thoại!
    const gameFocusDimmer = document.getElementById("game-focus-dimmer");
    let gameFocusActive = false;
    let gameFocusScrollRaf = false;

    function checkGameFocusBounds() {
      gameFocusScrollRaf = false;
      if (!gameFocusActive) return;
      const r = shell.getBoundingClientRect();
      const vh = window.innerHeight || 720;
      if (document.body.classList.contains("no-scroll") || r.bottom < vh * 0.22 || r.top > vh * 0.84) {
        exitGameFocus();
      }
    }

    function onGameFocusScroll() {
      if (!gameFocusActive || gameFocusScrollRaf) return;
      gameFocusScrollRaf = true;
      requestAnimationFrame(checkGameFocusBounds);
    }

    function enterGameFocus() {
      window.__hahaGamePlaying = true;
      if (gameFocusActive) return;
      gameFocusActive = true;
      let anc = shell.parentElement;
      while (anc && anc !== document.body) {
        anc.classList.add("has-game-focus-child");
        anc = anc.parentElement;
      }
      shell.classList.add("is-game-focused");
      if (gameFocusDimmer) gameFocusDimmer.classList.add("is-active");
      window.addEventListener("scroll", onGameFocusScroll, { passive: true });
    }

    function exitGameFocus() {
      window.__hahaGamePlaying = false;
      if (!gameFocusActive) return;
      gameFocusActive = false;
      window.removeEventListener("scroll", onGameFocusScroll);
      shell.classList.remove("is-game-focused");
      document.querySelectorAll(".has-game-focus-child").forEach(function (n) {
        n.classList.remove("has-game-focus-child");
      });
      if (gameFocusDimmer) gameFocusDimmer.classList.remove("is-active");
    }

    function showGameReward(customTitle, customMsg) {
      exitGameFocus();
      const gCfg = getCurGameCfg();
      rewardBadgeEl.textContent = gCfg.badge;
      rewardTitleEl.textContent = customTitle || gCfg.prizeTitle;
      rewardMsgEl.textContent = customMsg || gCfg.prizeMsg;
      const rect = (board.hidden ? mgAltHost : board).getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      spawnSnowBurst(cx, cy, 24);
      confettiField.launchGrandCelebration();
      snowField.flurry(3800, isCompactMobile() ? 22 : 42);
      festiveAudio.playCelebrationFanfare(true);
      setTimeout(function () {
        festiveAudio.playSeasonalMagic(activeGameSeason);
      }, 420);
      setTimeout(function () {
        reward.hidden = false;
        const curPlayerNow = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
        const isGuestNow = !(curPlayerNow && curPlayerNow.name);
        const totalShow = isGuestNow ? sessionGuestAccumulated : Number(curPlayerNow.totalScore || earnedScore);
        openDirectVictoryModal(gCfg, earnedScore, totalShow, isGuestNow);
      }, 480);

      // Tính điểm trò chơi (nhân ×1.5 ở mức Khó) & chống gian lận Xếp giúp
      const modeNow = getCurrentGameMode();
      const basePts = Math.max(60, 160 - Math.min(90, (moves || 0) * 2));
      const diffMult = activeDifficulty === "hard" ? 1.5 : 1;
      const earnedScore = usedAutoSolveThisRound ? 0 : Math.min(280, Math.round(basePts * diffMult));
      usedAutoSolveThisRound = false;
      const curPlayer = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
      if (earnedScore > 0) {
        if (curPlayer && curPlayer.name) {
          submitPlayerScore(earnedScore, gCfg.title || "Mini-game", modeNow);
        } else {
          sessionGuestAccumulated += earnedScore;
          pendingGuestScore = { score: sessionGuestAccumulated, game: gCfg.title || "Mini-game", gameMode: modeNow };
          rewardScorePill.textContent =
            "+" + earnedScore + " điểm ván này · Tạm tích lũy: " + sessionGuestAccumulated + " điểm";
          rewardScorePill.hidden = false;
          lbPrompt.innerHTML =
            '<span>Đăng nhập để lưu <b>' + sessionGuestAccumulated + ' điểm</b> kỷ lục của bạn!</span>' +
            '<button type="button" class="haha-mod-btn haha-mod-btn-primary" id="haha-lb-login-cta">Đăng nhập lưu điểm</button>';
          lbPrompt.hidden = false;
          const cta = lbPrompt.querySelector("#haha-lb-login-cta");
          if (cta) {
            cta.addEventListener("click", function () {
              if (typeof window.__hahaOpenAccountModal === "function") {
                window.__hahaOpenAccountModal();
              }
            });
          }
        }
      }

      magicToast.show("✦ Chúc mừng! Bạn đã nhận " + (customTitle || gCfg.prizeTitle) + " ✦", 3600);
    }

    function celebrateSolved() {
      solved = true;
      autoSolving = false;
      board.classList.add("is-solved");
      hintText.textContent = "Tuyệt vời! Bức hình đã liền lại hoàn chỉnh ✦";
      solveBtn.hidden = true;
      const shufLbl = shuffleBtn.querySelector(".puzzle-lbl");
      if (shufLbl) shufLbl.textContent = "Chơi lại";
      renderPositions();
      showGameReward();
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
        enterGameFocus();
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
      gameRoundStartTs = Date.now();
      usedAutoSolveThisRound = false;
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
      freeHelpsLeft = 3;
      exitGameFocus();
      posOfPiece = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      history = [];
      board.classList.remove("is-solved");
      setPreviewOpen(false);
      reward.hidden = true;
      syncSolveBtnLabel();
      solveBtn.hidden = false;
      const shufLbl2 = shuffleBtn.querySelector(".puzzle-lbl");
      if (shufLbl2) shufLbl2.textContent = "Xáo";
      hintText.textContent = getCurGameCfg().hint || "Gợi ý: chạm hoặc vuốt mảnh cạnh ô trống";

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
      if (solved || autoSolving || freeHelpsLeft <= 0) return;
      setPreviewOpen(false);
      enterGameFocus();

      const path = findOptimalPuzzlePath(posOfPiece);
      const isFinalHelp = freeHelpsLeft <= 1;
      freeHelpsLeft = Math.max(0, freeHelpsLeft - 1);
      syncSolveBtnLabel();

      if (!path || path.length === 0) {
        posOfPiece = [0, 1, 2, 3, 4, 5, 6, 7, 8];
        history = [];
        solveBtn.hidden = true;
        renderPositions();
        celebrateSolved();
        return;
      }

      autoSolving = true;
      const stepsToRun = isFinalHelp ? path.slice() : path.slice(0, 2);
      if (isFinalHelp) {
        solveBtn.hidden = true;
        hintText.textContent = "Lần trợ giúp cuối: đang dùng phép màu hoàn thiện bức ảnh... ✨";
      } else {
        hintText.textContent = "Đang gợi ý " + stepsToRun.length + " nước đi chuẩn nhất cho bạn... ✨";
      }

      let stepIdx = 0;
      function nextStep() {
        if (!autoSolving) return;
        if (stepIdx >= stepsToRun.length || isComplete()) {
          autoSolving = false;
          if (isComplete() || isFinalHelp) {
            posOfPiece = [0, 1, 2, 3, 4, 5, 6, 7, 8];
            history = [];
            solveBtn.hidden = true;
            renderPositions();
            celebrateSolved();
          } else {
            hintText.textContent =
              freeHelpsLeft === 1
                ? "Đã gợi ý 2 nước đi chuẩn! Còn 1 lần cuối (bấm là tự hoàn thiện luôn nha ✦)"
                : "Đã gợi ý 2 nước đi chuẩn! Bạn tiếp tục xếp nhé (còn " + freeHelpsLeft + " lần free) ✦";
          }
          return;
        }
        const targetPos = stepsToRun[stepIdx];
        stepIdx += 1;
        moves += 1;
        movePieceAtPos(targetPos, true, false);
        festiveAudio.playSparkle();
        autoTimer = setTimeout(nextStep, isFinalHelp ? 210 : 250);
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
      const gCfg = getCurGameCfg();
      if (gCfg.mode === "puzzle") {
        // Nếu vừa chơi xong thì bấm "Chơi lại với ảnh mới" sẽ tự đổi ảnh khác
        shuffleBoard(solved);
      } else {
        mountSeasonMiniGame(activeGameSeason, true);
      }
    });
    nextPhotoBtn.addEventListener("click", function () {
      shuffleBoard(true);
    });
    solveBtn.addEventListener("click", function () {
      usedAutoSolveThisRound = true;
      runMagicAutoSolve();
    });

    /* ---- 3 MINI-GAME LỄ HỘI CHUYÊN BIỆT THEO TỪNG CHỦ ĐỀ ---- */
    function buildMemoryGame(gCfg) {
      const grid = el("div", "mg-memory-grid" + (activeDifficulty === "hard" ? " is-hard-grid" : ""));
      const pairCount = activeDifficulty === "hard" ? 8 : 6;
      const chosen = [];
      for (let i = 0; i < pairCount; i += 1) {
        chosen.push(imagePool[(currentImageIndex + i) % Math.max(1, imagePool.length)]);
      }
      const deck = [];
      chosen.forEach(function (src, pid) {
        deck.push({ pid: pid, src: src });
        deck.push({ pid: pid, src: src });
      });
      for (let i = deck.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = deck[i];
        deck[i] = deck[j];
        deck[j] = tmp;
      }

      let matched = 0;
      let flipped = [];
      let locked = false;
      let flipTimer = null;

      function updateScore() {
        movesText.innerHTML =
          matched >= pairCount
            ? '<strong class="puzzle-moves-num">Hoàn thành! ✦</strong>'
            : '<strong class="puzzle-moves-num">' + matched + '/' + pairCount + '</strong><span class="puzzle-moves-unit">cặp</span>';
      }
      updateScore();

      deck.forEach(function (item) {
        const card = el("button", "mg-mem-card");
        card.type = "button";
        card.setAttribute("aria-label", "Lật thẻ ảnh Haha");
        card.appendChild(el("span", "mg-mem-back", gCfg.cardBack || "🧧"));
        const face = el("span", "mg-mem-face");
        const im = document.createElement("img");
        im.src = item.src;
        im.alt = "Ảnh Haha";
        im.loading = "lazy";
        im.decoding = "async";
        face.appendChild(im);
        card.appendChild(face);

        card.addEventListener("click", function (ev) {
          if (locked || card.classList.contains("is-flipped") || card.classList.contains("is-matched")) return;
          enterGameFocus();
          card.classList.add("is-flipped");
          hapticTap(8);
          festiveAudio.playSparkle();
          flipped.push({ card: card, pid: item.pid, ev: ev });
          if (flipped.length < 2) return;

          const first = flipped[0];
          const second = flipped[1];
          flipped = [];

          if (first.pid === second.pid) {
            first.card.classList.add("is-matched");
            second.card.classList.add("is-matched");
            matched += 1;
            updateScore();
            const pos = getEventCoords(second.ev, second.card);
            spawnSnowBurst(pos.x, pos.y, 12);
            if (matched >= pairCount) {
              hintText.textContent = "Tuyệt vời! Bạn đã lật trọn 6 cặp kỷ niệm của Haha ✦";
              showGameReward();
            }
          } else {
            locked = true;
            flipTimer = setTimeout(function () {
              first.card.classList.remove("is-flipped");
              second.card.classList.remove("is-flipped");
              locked = false;
            }, 680);
          }
        });
        grid.appendChild(card);
      });

      mgAltHost.appendChild(grid);
      activeGameCleanup = function () {
        if (flipTimer) clearTimeout(flipTimer);
      };
    }

    function buildCatchGame(gCfg) {
      const stage = el("div", "mg-catch-stage" + (activeDifficulty === "hard" ? " is-tall-stage" : ""));
      mgAltHost.appendChild(stage);

      const isHard = activeDifficulty === "hard";
      const goal = isHard ? 12 : 8;
      let caught = 0;
      let finished = false;
      let spawnInterval = null;
      const timers = [];

      function updateScore() {
        movesText.innerHTML =
          caught >= goal
            ? '<strong class="puzzle-moves-num">' + goal + '/' + goal + ' ✦</strong><span class="puzzle-moves-unit">Xuất sắc!</span>'
            : '<strong class="puzzle-moves-num">' + caught + '/' + goal + '</strong><span class="puzzle-moves-unit">món quà</span>';
      }
      updateScore();

      function spawnTarget() {
        if (finished || stage.childElementCount >= (isHard ? 7 : 5)) return;
        const isPenalty = isHard && Math.random() < 0.28;
        const btn = el("button", "mg-catch-target" + (isPenalty ? " is-penalty-bomb" : ""));
        btn.type = "button";
        btn.setAttribute("aria-label", isPenalty ? "Nút phạt né ra" : "Chạm bắt hình bé Haha");
        if (isPenalty) {
          btn.appendChild(el("span", "mg-bomb-ico", "💣"));
        } else {
          const photoSrc = imagePool[Math.floor(Math.random() * Math.max(1, imagePool.length))];
          const im = document.createElement("img");
          im.src = photoSrc;
          im.alt = "Haha";
          im.decoding = "async";
          btn.appendChild(im);
          btn.appendChild(el("span", "mg-catch-em", gCfg.targetEmoji || "🫧"));
        }

        const leftPct = 8 + Math.random() * 68;
        const driftX = (Math.random() - 0.5) * (isHard ? 68 : 44);
        const durMs = isHard ? (2100 + Math.random() * 750) : (3200 + Math.random() * 1000);
        btn.style.left = leftPct.toFixed(1) + "%";
        btn.style.top = (isHard ? "372px" : "332px");
        btn.style.transform = "translate3d(0, 0, 0)";
        stage.appendChild(btn);

        requestAnimationFrame(function () {
          btn.style.transition =
            "transform " + (durMs / 1000).toFixed(2) + "s linear, opacity 0.2s ease";
          btn.style.transform = "translate3d(" + driftX.toFixed(1) + "px, -455px, 0)";
        });

        let hit = false;
        btn.addEventListener("pointerdown", function (ev) {
          if (hit || finished) return;
          enterGameFocus();
          hit = true;
          if (isPenalty) {
            caught = Math.max(0, caught - 1);
            updateScore();
            hapticTap(28);
            hintText.textContent = "💥 Ối dính bom phạt (-1 điểm)! Né 💣 ra nha!";
            btn.style.opacity = "0";
            btn.style.pointerEvents = "none";
            timers.push(setTimeout(function () { btn.remove(); }, 180));
            return;
          }
          caught += 1;
          updateScore();
          hapticTap(10);
          festiveAudio.playSparkle();
          const pos = getEventCoords(ev, btn);
          spawnSnowBurst(pos.x, pos.y, 12);
          btn.style.opacity = "0";
          btn.style.pointerEvents = "none";
          const rmT = setTimeout(function () { btn.remove(); }, 180);
          timers.push(rmT);
          if (caught >= goal) {
            finished = true;
            if (spawnInterval) clearInterval(spawnInterval);
            stage.querySelectorAll(".mg-catch-target").forEach(function (n) { n.remove(); });
            hintText.textContent = "Tuyệt vời! Bạn đã bắt đủ " + goal + " món quà của Haha ✦";
            showGameReward();
          }
        });

        const autoRm = setTimeout(function () {
          if (!hit && btn.parentNode) btn.remove();
        }, durMs + 120);
        timers.push(autoRm);
      }

      timers.push(setTimeout(spawnTarget, 120));
      timers.push(setTimeout(spawnTarget, 500));
      spawnInterval = setInterval(spawnTarget, isHard ? 580 : 800);

      activeGameCleanup = function () {
        finished = true;
        if (spawnInterval) clearInterval(spawnInterval);
        timers.forEach(clearTimeout);
      };
    }

    function buildWheelGame(gCfg) {
      const segments =
        activeGameSeason === "newyear"
          ? [
              { label: "🎆 2027", title: "Pháo Hoa Chào Năm Mới 🎆", msg: "Happy New Year! Chúc gia đình Haha năm mới rực rỡ, tràn đầy may mắn và tiếng cười!" },
              { label: "✨ Vạn An", title: "Lộc Bình An Năm Mới ✨", msg: "Chúc ông bà mạnh khỏe, bố mẹ thuận lợi và bé Haha ăn ngoan chóng lớn!" },
              { label: "♥ Ôm Haha", title: "Cái Ôm Khởi Đầu Năm Mới ♥", msg: "Haha gửi tặng cả nhà cái ôm ấm áp nhất mở màn năm mới siêu hạnh phúc!" },
              { label: "🍀 Phát Tài", title: "Lộc Tài Vượng Khí 🍀", msg: "Chúc gia đình mình một năm sung túc, an khang và đón thật nhiều tin vui!" },
              { label: "🥂 Sum Vầy", title: "Khoảnh Khắc Sum Vầy 🥂", msg: "Hạnh phúc nhất là đón giao thừa và năm mới trọn vẹn bên thiên thần nhỏ Haha!" },
              { label: "⭐ Tỏa Sáng", title: "Ngôi Sao Năm Mới ⭐", msg: "Chúc Haha mỗi tháng thêm cứng cáp, thông minh và luôn rạng ngời!" },
              { label: "🎁 Quà Xinh", title: "Thiệp Vàng Khởi Đầu 🎁", msg: "Lưu ngay tấm thiệp Năm Mới bên dưới gửi khoe cả nhà nhé!" },
              { label: "🏆 Hạnh Phúc", title: "Gia Đình Hạnh Phúc Nhất 🏆", msg: "Chúc nhà mình một năm ngập tràn bình yên và yêu thương đong đầy!" },
            ]
          : activeGameSeason === "hungkings"
          ? [
              { label: "🥁 Lạc Hồng", title: "Tự Hào Con Cháu Lạc Hồng 🥁", msg: "Giỗ Tổ Hùng Vương 10/3 ÂL — chúc bé Haha lớn lên khỏe mạnh, tự tin và giàu lòng nhân ái!" },
              { label: "🏛️ Nhớ Nguồn", title: "Uống Nước Nhớ Nguồn 🏛️", msg: "Kính chúc ông bà, bố mẹ sức khỏe dồi dào, bình an và mãi là điểm tựa ấm áp của con!" },
              { label: "🪷 Bình An", title: "Quẻ Sen Hồng Bình An 🪷", msg: "Gửi muôn điều bình yên và tốt lành nhất tới đại gia đình yêu thương của Haha!" },
              { label: "♥ Sum Họp", title: "Ngày Lễ Sum Họp Ấm Áp ♥", msg: "Nghỉ lễ Giỗ Tổ thật vui và đầm ấm bên nụ cười giòn tan của chàng trai nhỏ Haha!" },
              { label: "★ Rạng Rỡ", title: "Ánh Mặt Trời Trống Đồng ★", msg: "Chúc công dân nhí Phạm Nhật Duy một đời rạng rỡ và hạnh phúc!" },
              { label: "✨ Lộc Vàng", title: "Thiệp Vàng Di Sản 10/3 ✨", msg: "Lưu ngay tấm thiệp Giỗ Tổ Hùng Vương làm kỷ niệm đầu đời cho Haha nhé!" },
              { label: "🍀 Mạnh Khỏe", title: "Sức Khỏe Dồi Dào 🍀", msg: "Chúc cả nhà từ ông bà tới bé Haha luôn khỏe mạnh và bình an từng ngày!" },
              { label: "🏆 Tự Hào", title: "Niềm Tự Hào Của Cả Nhà 🏆", msg: "Mỗi bước lớn khôn của Haha đều là niềm vui lớn nhất của ông bà và bố mẹ!" },
            ]
          : activeGameSeason === "national"
          ? [
            { label: "★ 2/9", title: "Thiệp Vàng Tết Độc Lập 2/9 🇻🇳", msg: "Chúc cả nhà ngày Quốc Khánh 2/9 thật rạng rỡ, tự hào và ngập tràn niềm vui bên công dân nhí Haha! ★" },
            { label: "★ Sao Vàng", title: "Ngôi Sao Nhỏ Của Cả Nhà ★", msg: "Haha gửi tặng ông bà và bố mẹ 100 điểm năng lượng rạng rỡ như ánh sao vàng mùa thu Hà Nội!" },
            { label: "♥ Ôm Haha", title: "Cái Ôm Thật Chặt Từ Haha ♥", msg: "Con gửi ông bà, bố mẹ cái ôm ấm áp nhất trần đời cùng tiếng cười giòn tan nhé!" },
            { label: "🎆 Pháo Hoa", title: "Đêm Pháo Hoa Rực Rỡ 🎆", msg: "Chúc gia đình mình luôn rực rỡ, hạnh phúc và đón thật nhiều tin vui ngọt ngào!" },
            { label: "✨ Quà Xinh", title: "Món Quà Bất Ngờ Từ Haha ✨", msg: "Cả nhà vừa mở trúng thẻ Quà Bí Mật — lưu ngay tấm thiệp xinh bên dưới làm kỷ niệm nhé!" },
            { label: "🍀 Bình An", title: "Quẻ Bình An & Sức Khỏe 🍀", msg: "Chúc ông bà mạnh khỏe, bố mẹ thuận lợi và bé Haha luôn hay ăn chóng lớn, ngủ ngoan!" },
            { label: "🍁 Thu Đẹp", title: "Sắc Thu Trong Trẻo Bên Con 🍁", msg: "Mùa thu năm nay thêm dịu dàng bội phần vì có nụ cười tít mắt của thiên thần nhỏ Haha!" },
            { label: "🏆 Nhí Tài", title: "Công Dân Nhí Đáng Yêu Nhất 🏆", msg: "Chúc chàng trai Phạm Nhật Duy lớn lên bản lĩnh, nhân ái và luôn là niềm tự hào của cả nhà!" },
          ]
        : [
            { label: "★ 30/4", title: "Quà Tự Hào Đại Lễ 30/4 · 1/5 🇻🇳", msg: "Chúc đại gia đình kỳ nghỉ lễ 30/4 – 1/5 thật vui vẻ, bình an và đầy ắp khoảnh khắc sum vầy bên Haha! ★" },
            { label: "♥ Nụ Cười", title: "Nụ Cười Rạng Rỡ Của Haha ♥", msg: "Chúc cả nhà những ngày nghỉ lễ tràn ngập tiếng cười giòn tan bên em bé Haha!" },
            { label: "★ Tự Hào", title: "Cờ Đỏ Sao Vàng Rực Rỡ 🇻🇳", msg: "Cùng bé Haha vẫy cờ Tổ Quốc và lưu giữ mùa đại lễ đáng nhớ đầu đời của con nhé!" },
            { label: "🎉 Sum Vầy", title: "Bữa Cơm Sum Vầy Ấm Áp 🎉", msg: "Hạnh phúc nhất là cả đại gia đình quây quần bên nhau, cùng ngắm Haha lớn lên từng ngày!" },
            { label: "✨ Quà Xinh", title: "Món Quà Đại Lễ Đặc Biệt ✨", msg: "Bạn vừa quay trúng tấm thiệp Đại Lễ — lưu về máy gửi khoe cả nhà trên Zalo ngay nhé!" },
            { label: "🍀 Vạn An", title: "Lời Chúc Vạn Sự Bình An 🍀", msg: "Chúc ông bà sức khỏe dồi dào, bố mẹ bình an và công dân nhí Haha luôn khỏe mạnh ngoan ngoãn!" },
            { label: "☀ Rực Nắng", title: "Ngày Lễ Nắng Vàng Rực Rỡ ☀️", msg: "Nắng đẹp, trời xanh và tiếng cười Haha — công thức cho kỳ nghỉ lễ tuyệt vời nhất!" },
            { label: "🏆 Quán Quân", title: "Quán Quân Đáng Yêu Nhà Haha 🏆", msg: "Trao tặng danh hiệu Gia Đình Hạnh Phúc Nhất cho đại gia đình yêu thương của bé Haha!" },
          ];

      const wrapWheel = el("div", "mg-wheel-wrap");
      wrapWheel.appendChild(el("span", "mg-wheel-pointer", "▼"));

      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 260 260");
      svg.setAttribute("class", "mg-wheel-disc");

      const sliceColors = ["#B31B26", "#D99B26", "#9E1620", "#E3AD3A", "#B31B26", "#C98D20", "#8E121B", "#DFAA35"];
      const cx = 130;
      const cy = 130;
      const r = 126;
      const count = segments.length;
      const stepDeg = 360 / count;

      segments.forEach(function (seg, idx) {
        const startA = ((idx * stepDeg - 90) * Math.PI) / 180;
        const endA = (((idx + 1) * stepDeg - 90) * Math.PI) / 180;
        const x1 = cx + r * Math.cos(startA);
        const y1 = cy + r * Math.sin(startA);
        const x2 = cx + r * Math.cos(endA);
        const y2 = cy + r * Math.sin(endA);

        const path = document.createElementNS(svgNS, "path");
        path.setAttribute(
          "d",
          "M " + cx + " " + cy + " L " + x1.toFixed(2) + " " + y1.toFixed(2) + " A " + r + " " + r + " 0 0 1 " + x2.toFixed(2) + " " + y2.toFixed(2) + " Z"
        );
        path.setAttribute("fill", sliceColors[idx % sliceColors.length]);
        path.setAttribute("stroke", "#FFF3C4");
        path.setAttribute("stroke-width", "1.5");
        svg.appendChild(path);

        // Căn chữ dọc theo trục hướng tâm giữa từng ô để tuyệt đối không đè viền chia hay chạm mép vòng!
        const midDeg = idx * stepDeg + stepDeg / 2;
        const midRad = ((midDeg - 90) * Math.PI) / 180;
        const tx = cx + r * 0.63 * Math.cos(midRad);
        const ty = cy + r * 0.63 * Math.sin(midRad);
        const textAngle = midDeg > 180 ? midDeg + 90 : midDeg - 90;
        const txt = document.createElementNS(svgNS, "text");
        txt.setAttribute("x", tx.toFixed(1));
        txt.setAttribute("y", ty.toFixed(1));
        txt.setAttribute("text-anchor", "middle");
        txt.setAttribute("dominant-baseline", "central");
        txt.setAttribute("fill", "#FFFDF4");
        txt.setAttribute("font-size", "9.5");
        txt.setAttribute("font-weight", "700");
        txt.setAttribute("transform", "rotate(" + textAngle.toFixed(1) + " " + tx.toFixed(1) + " " + ty.toFixed(1) + ")");
        txt.textContent = seg.label;
        svg.appendChild(txt);
      });

      const spinBtn = el("button", "mg-wheel-center-btn", "QUAY");
      spinBtn.type = "button";
      spinBtn.setAttribute("aria-label", "Quay vòng quay may mắn");

      wrapWheel.appendChild(svg);
      wrapWheel.appendChild(spinBtn);
      mgAltHost.appendChild(wrapWheel);

      let spinning = false;
      let curDeg = 0;
      let spinTimer = null;
      movesText.innerHTML = '<strong class="puzzle-moves-num">Sẵn sàng</strong><span class="puzzle-moves-unit">★</span>';

      spinBtn.addEventListener("click", function () {
        if (spinning) return;
        enterGameFocus();
        spinning = true;
        reward.hidden = true;
        hapticTap(12);
        festiveAudio.playSparkle();
        const extra = 1800 + Math.floor(Math.random() * 720);
        curDeg += extra;
        svg.style.transform = "rotate(" + curDeg + "deg)";
        movesText.innerHTML = '<strong class="puzzle-moves-num">Đang quay...</strong>';
        hintText.textContent = "Hồi hộp quá! Xem Haha tặng quà gì cho cả nhà nha...";

        spinTimer = setTimeout(function () {
          spinning = false;
          const norm = ((360 - (curDeg % 360)) + 360) % 360;
          const winIdx = Math.floor(norm / stepDeg) % count;
          const win = segments[winIdx] || segments[0];
          movesText.innerHTML = '<strong class="puzzle-moves-num">Trúng quà! ★</strong>';
          hintText.textContent = "Kết quả: " + win.label;
          showGameReward(win.title, win.msg);
        }, 3850);
      });

      activeGameCleanup = function () {
        if (spinTimer) clearTimeout(spinTimer);
      };
    }

    /* ---- MINI-GAME 5: XẾP KHỐI TETRIS MỞ RỘNG (10×16 CAO THOÁNG + DỄ/KHÓ) ---- */
    function buildTetrisGame(gCfg) {
      const isHard = activeDifficulty === "hard";
      const COLS = 10;
      const ROWS = 16;
      const CELL = 22;
      const GOAL_LINES = isHard ? 5 : 3;
      const COLORS = gCfg.blockColors || ["#F2BA36", "#E04848", "#3FA3E6", "#4AC29A", "#C084FC", "#FB923C"];
      const SHAPES = [
        [[1, 1, 1, 1]],
        [[1, 1], [1, 1]],
        [[0, 1, 0], [1, 1, 1]],
        [[1, 0], [1, 0], [1, 1]],
        [[0, 1], [0, 1], [1, 1]],
        [[1, 1, 0], [0, 1, 1]],
      ];

      const wrapGame = el("div", "mg-arcade-wrap");
      const stage = el("div", "mg-arcade-stage");
      const canvas = document.createElement("canvas");
      canvas.className = "mg-arcade-canvas";
      canvas.width = COLS * CELL;
      canvas.height = ROWS * CELL;
      canvas.style.width = COLS * CELL + "px";
      canvas.style.height = ROWS * CELL + "px";
      const ctx = canvas.getContext("2d");

      const overlay = el("div", "mg-arcade-overlay");
      const ovTitle = el("p", "mg-arcade-overlay-title", "🧱 Xếp kín " + GOAL_LINES + " hàng (" + (isHard ? "Khó" : "Dễ") + ") để mở quà!");
      const startBtn = el("button", "mg-arcade-start-btn", "▶ Bắt đầu chơi");
      startBtn.type = "button";
      overlay.appendChild(ovTitle);
      overlay.appendChild(startBtn);
      stage.appendChild(canvas);
      stage.appendChild(overlay);
      wrapGame.appendChild(stage);

      const ctrlRow = el("div", "mg-ctrl-row");
      const btnLeft = el("button", "mg-ctrl-btn", "◀");
      const btnDown = el("button", "mg-ctrl-btn", "▼");
      const btnRight = el("button", "mg-ctrl-btn", "▶");
      [btnLeft, btnDown, btnRight].forEach(function (b) { b.type = "button"; });
      btnLeft.setAttribute("aria-label", "Sang trái");
      btnDown.setAttribute("aria-label", "Thả nhanh");
      btnRight.setAttribute("aria-label", "Sang phải");
      ctrlRow.appendChild(btnLeft);
      ctrlRow.appendChild(btnDown);
      ctrlRow.appendChild(btnRight);
      wrapGame.appendChild(ctrlRow);
      mgAltHost.appendChild(wrapGame);

      let grid = [];
      let curPiece = null;
      let lines = 0;
      let running = false;
      let finished = false;
      let tickTimer = null;

      function emptyGrid() {
        grid = [];
        for (let r = 0; r < ROWS; r += 1) {
          grid.push(new Array(COLS).fill(null));
        }
      }

      function updateScore() {
        movesText.innerHTML =
          lines >= GOAL_LINES
            ? '<strong class="puzzle-moves-num">' + GOAL_LINES + '/' + GOAL_LINES + ' ✦</strong><span class="puzzle-moves-unit">Xuất sắc!</span>'
            : '<strong class="puzzle-moves-num">' + lines + '/' + GOAL_LINES + '</strong><span class="puzzle-moves-unit">hàng</span>';
      }

      function collides(mat, px, py) {
        for (let r = 0; r < mat.length; r += 1) {
          for (let c = 0; c < mat[r].length; c += 1) {
            if (!mat[r][c]) continue;
            const nx = px + c;
            const ny = py + r;
            if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
            if (ny >= 0 && grid[ny][nx]) return true;
          }
        }
        return false;
      }

      function spawnPiece() {
        const idx = Math.floor(Math.random() * SHAPES.length);
        const mat = SHAPES[idx].map(function (row) { return row.slice(); });
        curPiece = {
          mat: mat,
          color: COLORS[idx % COLORS.length],
          x: Math.floor((COLS - mat[0].length) / 2),
          y: 0,
        };
        if (collides(curPiece.mat, curPiece.x, curPiece.y)) {
          running = false;
          clearInterval(tickTimer);
          exitGameFocus();
          ovTitle.textContent = "Hết chỗ xếp rồi — chơi ván mới nha!";
          startBtn.textContent = "↻ Chơi lại";
          overlay.hidden = false;
        }
      }

      function drawCell(c, r, color, ghost) {
        const x = c * CELL + 1;
        const y = r * CELL + 1;
        const s = CELL - 2;
        ctx.save();
        if (ghost) ctx.globalAlpha = 0.24;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
        ctx.fillRect(x + 2, y + 2, s - 4, 4);
        ctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
        ctx.restore();
      }

      function draw() {
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
        ctx.lineWidth = 1;
        for (let c = 1; c < COLS; c += 1) {
          ctx.beginPath();
          ctx.moveTo(c * CELL + 0.5, 0);
          ctx.lineTo(c * CELL + 0.5, ROWS * CELL);
          ctx.stroke();
        }
        for (let r = 1; r < ROWS; r += 1) {
          ctx.beginPath();
          ctx.moveTo(0, r * CELL + 0.5);
          ctx.lineTo(COLS * CELL, r * CELL + 0.5);
          ctx.stroke();
        }
        for (let r = 0; r < ROWS; r += 1) {
          for (let c = 0; c < COLS; c += 1) {
            if (grid[r][c]) drawCell(c, r, grid[r][c], false);
          }
        }
        if (curPiece) {
          let gy = curPiece.y;
          while (!collides(curPiece.mat, curPiece.x, gy + 1)) gy += 1;
          for (let r = 0; r < curPiece.mat.length; r += 1) {
            for (let c = 0; c < curPiece.mat[r].length; c += 1) {
              if (!curPiece.mat[r][c]) continue;
              if (gy + r >= 0) drawCell(curPiece.x + c, gy + r, curPiece.color, true);
              if (curPiece.y + r >= 0) drawCell(curPiece.x + c, curPiece.y + r, curPiece.color, false);
            }
          }
        }
      }

      function lockAndClear() {
        for (let r = 0; r < curPiece.mat.length; r += 1) {
          for (let c = 0; c < curPiece.mat[r].length; c += 1) {
            if (curPiece.mat[r][c] && curPiece.y + r >= 0) {
              grid[curPiece.y + r][curPiece.x + c] = curPiece.color;
            }
          }
        }
        let cleared = 0;
        for (let r = ROWS - 1; r >= 0; r -= 1) {
          if (grid[r].every(Boolean)) {
            grid.splice(r, 1);
            grid.unshift(new Array(COLS).fill(null));
            cleared += 1;
            r += 1;
          }
        }
        if (cleared > 0) {
          lines += cleared;
          updateScore();
          hapticTap(14);
          festiveAudio.playSparkle();
          const rect = stage.getBoundingClientRect();
          spawnSnowBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 16);
          if (lines >= GOAL_LINES) {
            running = false;
            finished = true;
            clearInterval(tickTimer);
            curPiece = null;
            draw();
            hintText.textContent = "Tuyệt vời! Bạn đã xếp trọn 3 hàng khối rực rỡ ✦";
            showGameReward();
            return;
          }
        }
        spawnPiece();
        draw();
      }

      function moveX(dx) {
        if (!running || !curPiece) return;
        if (!collides(curPiece.mat, curPiece.x + dx, curPiece.y)) {
          curPiece.x += dx;
          hapticTap(4);
          draw();
        }
      }

      function rotatePiece() {
        if (!running || !curPiece) return;
        const m = curPiece.mat;
        const next = [];
        for (let c = 0; c < m[0].length; c += 1) {
          const row = [];
          for (let r = m.length - 1; r >= 0; r -= 1) row.push(m[r][c]);
          next.push(row);
        }
        const kicks = [0, -1, 1, -2, 2];
        for (let i = 0; i < kicks.length; i += 1) {
          if (!collides(next, curPiece.x + kicks[i], curPiece.y)) {
            curPiece.mat = next;
            curPiece.x += kicks[i];
            hapticTap(5);
            draw();
            return;
          }
        }
      }

      function stepDown() {
        if (!running || !curPiece) return;
        if (!collides(curPiece.mat, curPiece.x, curPiece.y + 1)) {
          curPiece.y += 1;
          draw();
        } else {
          lockAndClear();
        }
      }

      function startTetris() {
        clearInterval(tickTimer);
        enterGameFocus();
        emptyGrid();
        lines = 0;
        finished = false;
        running = true;
        reward.hidden = true;
        overlay.hidden = true;
        updateScore();
        spawnPiece();
        draw();
        tickTimer = setInterval(stepDown, isHard ? 320 : 500);
      }

      startBtn.addEventListener("click", function () {
        hapticTap(10);
        festiveAudio.playSparkle();
        startTetris();
      });
      btnLeft.addEventListener("click", function () { moveX(-1); });
      btnRight.addEventListener("click", function () { moveX(1); });
      btnDown.addEventListener("click", stepDown);

      let tx0 = 0;
      let ty0 = 0;
      let lastTouchEndTs = 0;
      stage.addEventListener("touchstart", function (ev) {
        if (!running || !ev.touches || !ev.touches[0]) return;
        tx0 = ev.touches[0].clientX;
        ty0 = ev.touches[0].clientY;
      }, { passive: true });
      stage.addEventListener("touchend", function (ev) {
        if (!running || !ev.changedTouches || !ev.changedTouches[0]) return;
        lastTouchEndTs = Date.now();
        const dx = ev.changedTouches[0].clientX - tx0;
        const dy = ev.changedTouches[0].clientY - ty0;
        if (Math.hypot(dx, dy) < 16) {
          rotatePiece();
        } else if (Math.abs(dx) > Math.abs(dy)) {
          moveX(dx > 0 ? 1 : -1);
        } else if (dy > 18) {
          stepDown();
          stepDown();
        }
      }, { passive: true });
      canvas.addEventListener("click", function () {
        if (!running || Date.now() - lastTouchEndTs < 450) return;
        rotatePiece();
      });

      function onKey(ev) {
        if (!running) return;
        if (ev.key === "ArrowLeft") { ev.preventDefault(); moveX(-1); }
        else if (ev.key === "ArrowRight") { ev.preventDefault(); moveX(1); }
        else if (ev.key === "ArrowUp") { ev.preventDefault(); rotatePiece(); }
        else if (ev.key === "ArrowDown") { ev.preventDefault(); stepDown(); }
      }
      document.addEventListener("keydown", onKey);

      emptyGrid();
      updateScore();
      draw();

      activeGameCleanup = function () {
        running = false;
        clearInterval(tickTimer);
        document.removeEventListener("keydown", onKey);
      };
    }

    /* ---- MINI-GAME 6: RẮN SĂN QUÀ LỄ HỘI (12×12 XUYÊN TƯỜNG THÂN THIỆN MỌI LỨA TUỔI) ---- */
    function buildSnakeGame(gCfg) {
      const isHard = activeDifficulty === "hard";
      const GRID = 14;
      const CELL = 20;
      const GOAL = isHard ? 12 : 8;
      const obstacles = isHard
        ? [{ x: 3, y: 3 }, { x: 4, y: 3 }, { x: 10, y: 3 }, { x: 3, y: 10 }, { x: 9, y: 10 }, { x: 10, y: 10 }]
        : [];
      const foodEmoji = gCfg.foodEmoji || "🎁";
      const rootCss = getComputedStyle(document.documentElement);
      const themeGold = (rootCss.getPropertyValue("--gold-bright") || "").trim();
      const themePine = (rootCss.getPropertyValue("--pine") || "").trim();
      const headColor = gCfg.snakeHead || themeGold || "#FFE066";
      const bodyColor = gCfg.snakeBody || themePine || "#4AC29A";

      const wrapGame = el("div", "mg-arcade-wrap");
      const stage = el("div", "mg-arcade-stage");
      const canvas = document.createElement("canvas");
      canvas.className = "mg-arcade-canvas";
      canvas.width = GRID * CELL;
      canvas.height = GRID * CELL;
      canvas.style.width = GRID * CELL + "px";
      canvas.style.height = GRID * CELL + "px";
      const ctx = canvas.getContext("2d");

      const overlay = el("div", "mg-arcade-overlay");
      const ovTitle = el("p", "mg-arcade-overlay-title", "🐍 Ăn đủ " + GOAL + " " + (gCfg.foodName || "món quà") + (isHard ? " (né tường đá 🪨)" : "") + "!");
      const startBtn = el("button", "mg-arcade-start-btn", "▶ Bắt đầu chơi");
      startBtn.type = "button";
      overlay.appendChild(ovTitle);
      overlay.appendChild(startBtn);
      stage.appendChild(canvas);
      stage.appendChild(overlay);
      wrapGame.appendChild(stage);

      const dpad = el("div", "mg-dpad-grid");
      const bUp = el("button", "mg-ctrl-btn mg-dpad-up", "▲");
      const bLeft = el("button", "mg-ctrl-btn mg-dpad-left", "◀");
      const bDown = el("button", "mg-ctrl-btn mg-dpad-down", "▼");
      const bRight = el("button", "mg-ctrl-btn mg-dpad-right", "▶");
      [bUp, bLeft, bDown, bRight].forEach(function (b) { b.type = "button"; });
      bUp.setAttribute("aria-label", "Đi lên");
      bLeft.setAttribute("aria-label", "Sang trái");
      bDown.setAttribute("aria-label", "Đi xuống");
      bRight.setAttribute("aria-label", "Sang phải");
      dpad.appendChild(bUp);
      dpad.appendChild(bLeft);
      dpad.appendChild(bDown);
      dpad.appendChild(bRight);
      wrapGame.appendChild(dpad);
      mgAltHost.appendChild(wrapGame);

      let snake = [{ x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }];
      let dir = { x: 1, y: 0 };
      let nextDir = { x: 1, y: 0 };
      let food = { x: 9, y: 6 };
      let eaten = 0;
      let running = false;
      let tickTimer = null;

      function updateScore() {
        movesText.innerHTML =
          eaten >= GOAL
            ? '<strong class="puzzle-moves-num">' + GOAL + '/' + GOAL + ' ✦</strong><span class="puzzle-moves-unit">Xuất sắc!</span>'
            : '<strong class="puzzle-moves-num">' + eaten + '/' + GOAL + '</strong><span class="puzzle-moves-unit">' + foodEmoji + '</span>';
      }

      function placeFood() {
        const free = [];
        for (let y = 0; y < GRID; y += 1) {
          for (let x = 0; x < GRID; x += 1) {
            if (
              !snake.some(function (s) { return s.x === x && s.y === y; }) &&
              !obstacles.some(function (o) { return o.x === x && o.y === y; })
            ) {
              free.push({ x: x, y: y });
            }
          }
        }
        if (free.length) {
          food = free[Math.floor(Math.random() * free.length)];
        }
      }

      function draw() {
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let y = 0; y < GRID; y += 1) {
          for (let x = 0; x < GRID; x += 1) {
            if ((x + y) % 2 === 0) {
              ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
              ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
            }
          }
        }
        // Vẽ tường đá chướng ngại ở mức Khó
        if (obstacles.length) {
          obstacles.forEach(function (o) {
            ctx.fillStyle = "rgba(180, 120, 90, 0.85)";
            ctx.fillRect(o.x * CELL + 2, o.y * CELL + 2, CELL - 4, CELL - 4);
            ctx.font = "13px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("🪨", o.x * CELL + CELL / 2, o.y * CELL + CELL / 2 + 1);
          });
        }
        // Vẽ mồi quà lung linh
        const fx = food.x * CELL + CELL / 2;
        const fy = food.y * CELL + CELL / 2;
        const glow = ctx.createRadialGradient(fx, fy, 2, fx, fy, CELL * 0.72);
        glow.addColorStop(0, "rgba(255, 232, 132, 0.52)");
        glow.addColorStop(1, "rgba(255, 232, 132, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(fx, fy, CELL * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "16px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(foodEmoji, fx, fy + 1);

        // Vẽ thân chú rắn tròn mượt đáng yêu
        for (let i = snake.length - 1; i >= 0; i -= 1) {
          const seg = snake[i];
          const cx = seg.x * CELL + CELL / 2;
          const cy = seg.y * CELL + CELL / 2;
          const rad = i === 0 ? CELL * 0.45 : CELL * 0.39;
          ctx.fillStyle = i === 0 ? headColor : bodyColor;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
          if (i === 0) {
            ctx.fillStyle = "#1E1612";
            ctx.beginPath();
            ctx.arc(cx + dir.x * 3 - dir.y * 3, cy + dir.y * 3 + dir.x * 3, 2, 0, Math.PI * 2);
            ctx.arc(cx + dir.x * 3 + dir.y * 3, cy + dir.y * 3 - dir.x * 3, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      function setDir(nx, ny) {
        if (!running) return;
        if (nx === -dir.x && ny === -dir.y) return;
        nextDir = { x: nx, y: ny };
        hapticTap(4);
      }

      function tick() {
        if (!running) return;
        dir = nextDir;
        const head = {
          x: (snake[0].x + dir.x + GRID) % GRID,
          y: (snake[0].y + dir.y + GRID) % GRID,
        };
        const hitSelf = snake.slice(0, -1).some(function (s) {
          return s.x === head.x && s.y === head.y;
        });
        const hitObstacle = obstacles.some(function (o) { return o.x === head.x && o.y === head.y; });
        if (hitSelf || hitObstacle) {
          running = false;
          clearInterval(tickTimer);
          exitGameFocus();
          ovTitle.textContent = hitObstacle ? "🪨 Đụng tường đá rồi! Thử lại cùng Haha nha!" : "Úi chạm đuôi rồi! Thử lại cùng Haha nha!";
          startBtn.textContent = "↻ Chơi lại";
          overlay.hidden = false;
          return;
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          eaten += 1;
          updateScore();
          hapticTap(10);
          festiveAudio.playSparkle();
          const rect = stage.getBoundingClientRect();
          spawnSnowBurst(rect.left + head.x * CELL + 16, rect.top + head.y * CELL + 16, 12);
          if (eaten >= GOAL) {
            running = false;
            clearInterval(tickTimer);
            draw();
            hintText.textContent = "Tuyệt vời! Chú rắn đã săn đủ " + GOAL + " " + (gCfg.foodName || "món quà") + " ✦";
            showGameReward();
            return;
          }
          placeFood();
        } else {
          snake.pop();
        }
        draw();
      }

      function startSnake() {
        clearInterval(tickTimer);
        enterGameFocus();
        snake = [{ x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }];
        dir = { x: 1, y: 0 };
        nextDir = { x: 1, y: 0 };
        eaten = 0;
        running = true;
        reward.hidden = true;
        overlay.hidden = true;
        placeFood();
        updateScore();
        draw();
        tickTimer = setInterval(tick, isHard ? 122 : 170);
      }

      startBtn.addEventListener("click", function () {
        hapticTap(10);
        festiveAudio.playSparkle();
        startSnake();
      });
      bUp.addEventListener("click", function () { setDir(0, -1); });
      bDown.addEventListener("click", function () { setDir(0, 1); });
      bLeft.addEventListener("click", function () { setDir(-1, 0); });
      bRight.addEventListener("click", function () { setDir(1, 0); });

      let sx0 = 0;
      let sy0 = 0;
      stage.addEventListener("touchstart", function (ev) {
        if (!running || !ev.touches || !ev.touches[0]) return;
        sx0 = ev.touches[0].clientX;
        sy0 = ev.touches[0].clientY;
      }, { passive: true });
      stage.addEventListener("touchend", function (ev) {
        if (!running || !ev.changedTouches || !ev.changedTouches[0]) return;
        const dx = ev.changedTouches[0].clientX - sx0;
        const dy = ev.changedTouches[0].clientY - sy0;
        if (Math.hypot(dx, dy) < 16) return;
        if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
        else setDir(0, dy > 0 ? 1 : -1);
      }, { passive: true });

      function onKey(ev) {
        if (!running) return;
        if (ev.key === "ArrowUp") { ev.preventDefault(); setDir(0, -1); }
        else if (ev.key === "ArrowDown") { ev.preventDefault(); setDir(0, 1); }
        else if (ev.key === "ArrowLeft") { ev.preventDefault(); setDir(-1, 0); }
        else if (ev.key === "ArrowRight") { ev.preventDefault(); setDir(1, 0); }
      }
      document.addEventListener("keydown", onKey);

      updateScore();
      draw();

      activeGameCleanup = function () {
        running = false;
        clearInterval(tickTimer);
        document.removeEventListener("keydown", onKey);
      };
    }

    /* ---- MINI-GAME 7: GHÉP ẢNH 4×4 (MỨC KHÓ · 15 MẢNH TO RÕ) ---- */
    function buildPuzzle4x4Game(gCfg) {
      const N = 4;
      const total = N * N;
      let boardArr = [];
      for (let i = 0; i < total; i += 1) boardArr.push(i);
      let emptyIdx = total - 1;
      let stepCount = 0;
      let done = false;

      // Xáo bằng bước đi hợp lệ để 100% giải được
      let prev = -1;
      for (let s = 0; s < 58; s += 1) {
        const r = Math.floor(emptyIdx / N);
        const c = emptyIdx % N;
        const nb = [];
        if (r > 0) nb.push(emptyIdx - N);
        if (r < N - 1) nb.push(emptyIdx + N);
        if (c > 0) nb.push(emptyIdx - 1);
        if (c < N - 1) nb.push(emptyIdx + 1);
        const choices = nb.filter(function (x) { return x !== prev; });
        const pick = choices[Math.floor(Math.random() * choices.length)];
        boardArr[emptyIdx] = boardArr[pick];
        boardArr[pick] = total - 1;
        prev = emptyIdx;
        emptyIdx = pick;
      }

      const gridEl = el("div", "mg-puzzle4-grid");
      mgAltHost.appendChild(gridEl);
      const srcImg = croppedCache[imagePool[currentImageIndex]] || imagePool[currentImageIndex];

      function render4x4() {
        gridEl.innerHTML = "";
        movesText.innerHTML = done
          ? '<strong class="puzzle-moves-num">Hoàn thành! ✦</strong>'
          : '<strong class="puzzle-moves-num">' + stepCount + '</strong><span class="puzzle-moves-unit">bước (4×4)</span>';
        boardArr.forEach(function (piece, idx) {
          const tile = el("button", "mg-p4-tile" + (piece === total - 1 ? " is-empty" : ""));
          tile.type = "button";
          if (piece !== total - 1) {
            const pr = Math.floor(piece / N);
            const pc = piece % N;
            tile.style.backgroundImage = 'url("' + srcImg + '")';
            tile.style.backgroundPosition = (pc * (100 / (N - 1))) + "% " + (pr * (100 / (N - 1))) + "%";
            tile.addEventListener("click", function () {
              if (done) return;
              const r = Math.floor(idx / N), c = idx % N;
              const er = Math.floor(emptyIdx / N), ec = emptyIdx % N;
              if (Math.abs(r - er) + Math.abs(c - ec) === 1) {
                boardArr[emptyIdx] = piece;
                boardArr[idx] = total - 1;
                emptyIdx = idx;
                stepCount += 1;
                hapticTap(6);
                let ok = true;
                for (let k = 0; k < total; k += 1) if (boardArr[k] !== k) ok = false;
                if (ok) {
                  done = true;
                  moves = stepCount;
                  render4x4();
                  showGameReward();
                  return;
                }
                render4x4();
              }
            });
          }
          gridEl.appendChild(tile);
        });
      }
      render4x4();
      activeGameCleanup = function () { done = true; };
    }

    /* ---- MINI-GAME 8: 2048 THEO CHỦ ĐỀ (DỄ 256 / KHÓ 512) ---- */
    function build2048Game(gCfg) {
      const isHard = activeDifficulty === "hard";
      const targetTile = isHard ? 512 : 256;
      const grid = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ];
      let score2048 = 0;
      let won = false;
      let alive = true;

      const boardEl = el("div", "mg-2048-board");
      mgAltHost.appendChild(boardEl);

      function addRandom() {
        const empties = [];
        for (let r = 0; r < 4; r += 1) {
          for (let c = 0; c < 4; c += 1) if (grid[r][c] === 0) empties.push([r, c]);
        }
        if (!empties.length) return;
        const pick = empties[Math.floor(Math.random() * empties.length)];
        grid[pick[0]][pick[1]] = Math.random() < 0.85 ? 2 : 4;
      }

      function render2048() {
        boardEl.innerHTML = "";
        let maxTile = 0;
        for (let r = 0; r < 4; r += 1) {
          for (let c = 0; c < 4; c += 1) {
            const v = grid[r][c];
            if (v > maxTile) maxTile = v;
            const cell = el("div", "mg-2048-cell v-" + v, v ? String(v) : "");
            boardEl.appendChild(cell);
          }
        }
        movesText.innerHTML = '<strong class="puzzle-moves-num">' + score2048 + ' đ</strong><span class="puzzle-moves-unit">Mục tiêu ' + targetTile + '</span>';
        if (!won && maxTile >= targetTile) {
          won = true;
          moves = Math.max(5, Math.round(40 - score2048 / 80));
          hintText.textContent = "🎉 Tuyệt đỉnh! Bạn đã đạt ô " + targetTile + "!";
          showGameReward();
        }
      }

      function slideLine(line) {
        const nonZero = line.filter(function (x) { return x > 0; });
        const out = [];
        for (let i = 0; i < nonZero.length; i += 1) {
          if (nonZero[i] === nonZero[i + 1]) {
            const merged = nonZero[i] * 2;
            out.push(merged);
            score2048 += merged;
            i += 1;
          } else {
            out.push(nonZero[i]);
          }
        }
        while (out.length < 4) out.push(0);
        return out;
      }

      function move2048(dir) {
        if (!alive) return;
        const before = JSON.stringify(grid);
        if (dir === "left") {
          for (let r = 0; r < 4; r += 1) grid[r] = slideLine(grid[r]);
        } else if (dir === "right") {
          for (let r = 0; r < 4; r += 1) grid[r] = slideLine(grid[r].slice().reverse()).reverse();
        } else if (dir === "up") {
          for (let c = 0; c < 4; c += 1) {
            const col = slideLine([grid[0][c], grid[1][c], grid[2][c], grid[3][c]]);
            for (let r = 0; r < 4; r += 1) grid[r][c] = col[r];
          }
        } else if (dir === "down") {
          for (let c = 0; c < 4; c += 1) {
            const col = slideLine([grid[3][c], grid[2][c], grid[1][c], grid[0][c]]).reverse();
            for (let r = 0; r < 4; r += 1) grid[r][c] = col[r];
          }
        }
        if (JSON.stringify(grid) !== before) {
          addRandom();
          hapticTap(6);
          render2048();
        }
      }

      let tx0 = 0, ty0 = 0;
      boardEl.addEventListener("touchstart", function (e) {
        if (!e.touches || !e.touches[0]) return;
        tx0 = e.touches[0].clientX;
        ty0 = e.touches[0].clientY;
      }, { passive: true });
      boardEl.addEventListener("touchend", function (e) {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - tx0;
        const dy = e.changedTouches[0].clientY - ty0;
        if (Math.hypot(dx, dy) < 20) return;
        if (Math.abs(dx) > Math.abs(dy)) move2048(dx > 0 ? "right" : "left");
        else move2048(dy > 0 ? "down" : "up");
      }, { passive: true });

      function on2048Key(e) {
        if (!alive) return;
        if (e.key === "ArrowLeft") { e.preventDefault(); move2048("left"); }
        else if (e.key === "ArrowRight") { e.preventDefault(); move2048("right"); }
        else if (e.key === "ArrowUp") { e.preventDefault(); move2048("up"); }
        else if (e.key === "ArrowDown") { e.preventDefault(); move2048("down"); }
      }
      document.addEventListener("keydown", on2048Key);

      addRandom();
      addRandom();
      render2048();
      activeGameCleanup = function () {
        alive = false;
        document.removeEventListener("keydown", on2048Key);
      };
    }

    /* ---- MINI-GAME 9: CỜ CARO XO (MỜI BẠN ONLINE TRONG HỆ THỐNG HAHA & ĐỐI THỦ TÊN NGƯỜI) ---- */
    function buildXoGame(gCfg, joinRoomId) {
      const HUMAN_RIVALS = [
        { name: "Chị Na Hay Cười", avatar: "🌸" },
        { name: "Anh Tí Thông Minh", avatar: "🌟" },
        { name: "Cô Mây Dịu Dàng", avatar: "☁️" },
        { name: "Bác Gấu Ấm Áp", avatar: "🧸" },
        { name: "Em Bông Lanh Lợi", avatar: "🎀" },
        { name: "Chú Sóc Nhanh Nhẹn", avatar: "🐿️" },
      ];
      const rival = HUMAN_RIVALS[Math.floor(Math.random() * HUMAN_RIVALS.length)];
      const isHard = activeDifficulty === "hard";
      let size = isHard ? 5 : 3;
      let winLen = isHard ? 4 : 3;
      let boardCells = new Array(size * size).fill("");
      let onlineRoomId = joinRoomId || "";
      let mySymbol = "X";
      let curTurn = "X";
      let peerName = rival.name;
      let gameOver = false;
      let pollTimer = null;

      const wrapXo = el("div", "mg-xo-wrap");
      const topBar = el("div", "mg-xo-topbar");
      const vsLabel = el("span", "mg-xo-vs", rival.avatar + " Đấu cùng: " + rival.name);
      const inviteBtn = el("button", "haha-mod-btn haha-mod-btn-ghost mg-xo-inv-btn", "⚔️ Mời bạn Online");
      inviteBtn.type = "button";
      topBar.appendChild(vsLabel);
      topBar.appendChild(inviteBtn);
      wrapXo.appendChild(topBar);

      const inviteBox = el("div", "mg-xo-invite-box");
      inviteBox.hidden = true;
      wrapXo.appendChild(inviteBox);

      const gridEl = el("div", "mg-xo-grid is-size-" + size);
      wrapXo.appendChild(gridEl);
      mgAltHost.appendChild(wrapXo);

      function checkWinner(arr, sz, wLen) {
        const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
        for (let r = 0; r < sz; r += 1) {
          for (let c = 0; c < sz; c += 1) {
            const sym = arr[r * sz + c];
            if (!sym) continue;
            for (let d = 0; d < dirs.length; d += 1) {
              let cnt = 1;
              for (let step = 1; step < wLen; step += 1) {
                const nr = r + dirs[d][0] * step;
                const nc = c + dirs[d][1] * step;
                if (nr >= 0 && nr < sz && nc >= 0 && nc < sz && arr[nr * sz + nc] === sym) cnt += 1;
                else break;
              }
              if (cnt >= wLen) return sym;
            }
          }
        }
        if (arr.every(function (x) { return !!x; })) return "DRAW";
        return "";
      }

      function pickAiMove() {
        const empties = [];
        for (let i = 0; i < boardCells.length; i += 1) if (!boardCells[i]) empties.push(i);
        if (!empties.length) return -1;
        // 1. Nước thắng ngay cho đối thủ ("O")
        for (let i = 0; i < empties.length; i += 1) {
          const idx = empties[i];
          boardCells[idx] = "O";
          if (checkWinner(boardCells, size, winLen) === "O") { boardCells[idx] = ""; return idx; }
          boardCells[idx] = "";
        }
        // 2. Chặn nước thắng ngay của người chơi ("X") — mức Khó chặn 100%, mức Dễ chặn 65%
        if (isHard || Math.random() < 0.65) {
          for (let j = 0; j < empties.length; j += 1) {
            const idx2 = empties[j];
            boardCells[idx2] = "X";
            if (checkWinner(boardCells, size, winLen) === "X") { boardCells[idx2] = ""; return idx2; }
            boardCells[idx2] = "";
          }
        }
        // 3. Ưu tiên ô giữa
        const center = Math.floor((size * size) / 2);
        if (!boardCells[center] && (isHard || Math.random() < 0.5)) return center;
        return empties[Math.floor(Math.random() * empties.length)];
      }

      function renderXo() {
        gridEl.className = "mg-xo-grid is-size-" + size;
        gridEl.innerHTML = "";
        movesText.innerHTML = gameOver
          ? '<strong class="puzzle-moves-num">Kết thúc!</strong>'
          : '<strong class="puzzle-moves-num">Lượt ' + (curTurn === mySymbol ? "Bạn (" + mySymbol + ")" : peerName) + '</strong>';

        boardCells.forEach(function (val, idx) {
          const cell = el("button", "mg-xo-cell" + (val ? " is-" + val.toLowerCase() : ""), val || "");
          cell.type = "button";
          cell.disabled = Boolean(val || gameOver || curTurn !== mySymbol);
          cell.addEventListener("click", function () {
            if (val || gameOver || curTurn !== mySymbol) return;
            hapticTap(8);
            if (onlineRoomId) {
              boardCells[idx] = mySymbol;
              curTurn = mySymbol === "X" ? "O" : "X";
              renderXo();
              const curU = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
              fetch(getGameApiUrl(), {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify({
                  type: "xo_move",
                  roomId: onlineRoomId,
                  userKey: curU ? curU.userKey : "",
                  index: idx,
                }),
              })
                .then(function (r) { return r.json(); })
                .then(function (d) { if (d && d.ok && d.room) applyOnlineRoom(d.room); })
                .catch(function () {});
              return;
            }
            // Đấu với nhân vật thân thiện (offline)
            boardCells[idx] = "X";
            const w1 = checkWinner(boardCells, size, winLen);
            if (w1) {
              gameOver = true;
              renderXo();
              if (w1 === "X") {
                hintText.textContent = "🎉 Bạn đã thắng " + peerName + "!";
                showGameReward();
              } else {
                hintText.textContent = "🤝 Hòa nhau kịch tính với " + peerName + "! Bấm Chơi lại nhé!";
              }
              return;
            }
            curTurn = "O";
            renderXo();
            setTimeout(function () {
              if (gameOver) return;
              const aiIdx = pickAiMove();
              if (aiIdx >= 0) boardCells[aiIdx] = "O";
              const w2 = checkWinner(boardCells, size, winLen);
              if (w2) {
                gameOver = true;
                renderXo();
                hintText.textContent = w2 === "O"
                  ? (rival.avatar + " " + peerName + " thắng ván này rồi — phục thù ngay nhé!")
                  : "🤝 Hòa nhau với " + peerName + "!";
                return;
              }
              curTurn = "X";
              renderXo();
            }, 380);
          });
          gridEl.appendChild(cell);
        });
      }

      function applyOnlineRoom(rm) {
        if (!rm) return;
        const curU = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
        const myK = curU ? String(curU.userKey || "").toLowerCase() : "";
        size = Number(rm.size || 3);
        winLen = size >= 5 ? 4 : 3;
        boardCells = Array.isArray(rm.board) ? rm.board : new Array(size * size).fill("");
        mySymbol = (String(rm.hostKey || "").toLowerCase() === myK) ? "X" : "O";
        peerName = mySymbol === "X" ? (rm.guestName || "Bạn bè") : (rm.hostName || "Bạn bè");
        curTurn = rm.turn || "X";
        vsLabel.textContent = "⚔️ Online với: " + peerName + " (Bạn là " + mySymbol + ")";
        const w = rm.winner || checkWinner(boardCells, size, winLen);
        if (w && !gameOver) {
          gameOver = true;
          clearInterval(pollTimer);
          if (w === mySymbol) {
            hintText.textContent = "🏆 Bạn đã chiến thắng " + peerName + "!";
            showGameReward();
          } else if (w === "DRAW") {
            hintText.textContent = "🤝 Hòa nhau cùng " + peerName + "!";
          } else {
            hintText.textContent = peerName + " đã thắng ván này — mời ván mới nha!";
          }
        }
        renderXo();
      }

      function startOnlinePolling(rId) {
        onlineRoomId = rId;
        clearInterval(pollTimer);
        function pullState() {
          const apiUrl = getGameApiUrl();
          if (!apiUrl || !onlineRoomId || gameOver) return;
          const sep = apiUrl.indexOf("?") === -1 ? "?" : "&";
          fetch(apiUrl + sep + "action=xo_state&roomId=" + encodeURIComponent(onlineRoomId))
            .then(function (r) { return r.json(); })
            .then(function (d) { if (d && d.ok && d.room) applyOnlineRoom(d.room); })
            .catch(function () {});
        }
        pullState();
        pollTimer = setInterval(pullState, 2600);
      }

      inviteBtn.addEventListener("click", function () {
        const curU = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
        if (!curU || !curU.userKey) {
          magicToast.show("Hãy đăng nhập để mời bạn bè trong hệ thống nhà Haha cùng chơi XO nhé!", 3000);
          return;
        }
        inviteBox.hidden = !inviteBox.hidden;
        if (inviteBox.hidden) return;
        const friends = typeof window.__hahaGetFriendsList === "function" ? window.__hahaGetFriendsList() : [];
        if (!friends.length) {
          inviteBox.innerHTML = '<p class="haha-mod-sub">Bạn chưa kết bạn với ai — hãy kết bạn trong mục <b>💬 Tin nhắn</b>, hoặc tiếp tục đấu vui cùng <b>' + escapeHtmlSafe(rival.name) + '</b> nhé!</p>';
          return;
        }
        inviteBox.innerHTML = '<div class="haha-mod-sub" style="margin-bottom:6px;">Chọn bạn trong hệ thống để gửi lời mời chơi XO (' + size + '×' + size + '):</div>' +
          friends.map(function (f) {
            return '<div class="haha-social-row"><strong>' + escapeHtmlSafe(f.name) + '</strong><button type="button" class="haha-mod-btn haha-mod-btn-primary" data-inv-xo="' + escapeHtmlSafe(f.userKey) + '" data-inv-nm="' + escapeHtmlSafe(f.name) + '">Gửi lời mời</button></div>';
          }).join("");
        inviteBox.querySelectorAll("[data-inv-xo]").forEach(function (b) {
          b.addEventListener("click", function () {
            b.disabled = true;
            fetch(getGameApiUrl(), {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({
                type: "xo_create",
                hostKey: curU.userKey,
                hostName: curU.name,
                guestKey: b.dataset.invXo,
                guestName: b.dataset.invNm,
                size: size,
              }),
            })
              .then(function (r) { return r.json(); })
              .then(function (d) {
                if (d && d.ok && d.room) {
                  inviteBox.hidden = true;
                  magicToast.show("⚔️ Đã gửi lời mời chơi XO tới " + b.dataset.invNm + "!", 2800);
                  startOnlinePolling(d.room.roomId);
                } else { b.disabled = false; }
              })
              .catch(function () { b.disabled = false; });
          });
        });
      });

      if (onlineRoomId) startOnlinePolling(onlineRoomId);
      else renderXo();

      activeGameCleanup = function () {
        gameOver = true;
        if (pollTimer) clearInterval(pollTimer);
      };
    }

    function mountSeasonMiniGame(seasonKey, forceRemount) {
      const nextSeason = seasonKey || "winter";
      const seasonChanged = nextSeason !== activeGameSeason;
      if (seasonChanged) {
        activeGameModeOverride = "";
      }
      exitGameFocus();
      if (typeof activeGameCleanup === "function") {
        activeGameCleanup();
        activeGameCleanup = null;
      }
      if (autoTimer) {
        clearTimeout(autoTimer);
        autoTimer = null;
      }
      activeGameSeason = nextSeason;
      gameRoundStartTs = Date.now();
      usedAutoSolveThisRound = false;
      const gCfg = getCurGameCfg();
      const curMode = getCurrentGameMode();
      const modeTitle = activeGameModeOverride ? (GAME_MODE_LABELS[curMode] + " · " + (SEASON_META[activeGameSeason] ? SEASON_META[activeGameSeason].shortName : "")) : gCfg.title;

      heading.textContent = gCfg.title;
      if (subtitleEl) subtitleEl.textContent = gCfg.subtitle;
      launcherTitleEl.textContent = gCfg.title;
      launcherGuideEl.textContent = GAME_SHORT_GUIDES[gCfg.mode] || gCfg.subtitle || "";
      if (arenaTitleEl) arenaTitleEl.textContent = "🎮 " + modeTitle;
      arenaModeBar.querySelectorAll("[data-arena-mode]").forEach(function (b) {
        b.classList.toggle("is-active", b.dataset.arenaMode === curMode);
      });
      hintText.textContent = GAME_SHORT_GUIDES[curMode] || gCfg.hint;
      reward.hidden = true;

      // Chỉ dựng bàn cờ thật sự khi cửa sổ Arena đang mở (khi đóng ngoài trang sẽ nhẹ 0% CPU/RAM!)
      if (arenaModal.hidden) {
        board.hidden = true;
        mgAltHost.hidden = true;
        mgAltHost.innerHTML = "";
        return;
      }

      if (curMode === "puzzle" && activeDifficulty === "easy") {
        board.hidden = false;
        mgAltHost.hidden = true;
        mgAltHost.innerHTML = "";
        actions.classList.remove("is-compact-dock");
        previewBtn.hidden = false;
        setPreviewOpen(false);
        nextPhotoBtn.hidden = imagePool.length <= 1;
        solveBtn.hidden = false;
        const sLbl = shuffleBtn.querySelector(".puzzle-lbl");
        if (sLbl) sLbl.textContent = "Xáo";
        shuffleBoard(false);
      } else {
        board.hidden = true;
        mgAltHost.hidden = false;
        mgAltHost.innerHTML = "";
        actions.classList.add("is-compact-dock");
        previewBtn.hidden = true;
        setPreviewOpen(false);
        nextPhotoBtn.hidden = curMode !== "puzzle";
        solveBtn.hidden = true;
        const sLbl2 = shuffleBtn.querySelector(".puzzle-lbl");
        if (sLbl2) sLbl2.textContent = curMode === "wheel" ? "Mới" : "Chơi lại";
        if (curMode === "puzzle") buildPuzzle4x4Game(gCfg);
        else if (curMode === "memory") buildMemoryGame(gCfg);
        else if (curMode === "catch") buildCatchGame(gCfg);
        else if (curMode === "wheel") buildWheelGame(gCfg);
        else if (curMode === "tetris") buildTetrisGame(gCfg);
        else if (curMode === "snake") buildSnakeGame(gCfg);
        else if (curMode === "2048") build2048Game(gCfg);
        else if (curMode === "xo") buildXoGame(gCfg, pendingJoinXoRoomId);
      }
    }

    mountSeasonMiniGame(resolveSeasonName(activeSeasonMode), true);
    window.addEventListener("haha:theme-changed", function (ev) {
      const s = (ev && ev.detail && ev.detail.season) || resolveSeasonName(activeSeasonMode);
      mountSeasonMiniGame(s, false);
    });
    window.__hahaResetHandlers = window.__hahaResetHandlers || [];
    window.__hahaResetHandlers.push(function () {
      mountSeasonMiniGame(resolveSeasonName(activeSeasonMode), true);
    });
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
      attachReliablePhotoLoader(img, closing.familyPhoto, photoWrap);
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
    loveSummary.style.cursor = "pointer";
    loveSummary.title = "Bấm để xem tổng số cảm xúc chi tiết";
    loveSummary.addEventListener("click", function () {
      hapticTap(8);
      photoReactions.openGlobalSummary();
    });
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
        const closingSec = document.getElementById("closing");
        if (closingSec) {
          const cr = closingSec.getBoundingClientRect();
          const vh = window.innerHeight || 720;
          if (cr.top > vh * 1.4 || cr.bottom < -vh * 0.4) return;
        }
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

    const pwaCloseBtn = el("button", "closing-pwa-btn", "📲 Cài App Bé Haha về điện thoại");
    pwaCloseBtn.type = "button";
    pwaCloseBtn.id = "closing-pwa-install-btn";
    card.appendChild(pwaCloseBtn);

    const feedbackMail = el("p", "closing-feedback-mail");
    feedbackMail.innerHTML =
      '✉ Hòm thư góp ý: <a href="mailto:vanthaiphammm@gmail.com">vanthaiphammm@gmail.com</a>';
    card.appendChild(feedbackMail);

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
      { threshold: 0.02, rootMargin: "120px 0px 80px 0px" }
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
        nowPlayingEl.classList.remove("is-pingpong-host");
        nowPlayingEl.textContent =
          (playing ? "♫ Đang phát: " : "Đang chọn: ") +
          cur.title +
          " · " +
          cur.theme.name;
        if (typeof window.__refreshPingPongText === "function") {
          window.__refreshPingPongText(70);
        }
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
        if (typeof window.__refreshPingPongText === "function") {
          window.__refreshPingPongText(80);
          setTimeout(function () { window.__refreshPingPongText(10); }, 390);
        }
      });
    }

    function closeModal() {
      modal.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("no-scroll");
      closeTimer = setTimeout(function () {
        modal.hidden = true;
      }, 190);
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
      if (season === "newyear" || themeId === "newyear-gold") {
        return { stops: ["#1A3466", "#E5B44A", "#13264D", "#F2CF78"], ink: "#FFFDF6", sub: "#FFF2CE", border: "rgba(255, 232, 152, 0.86)" };
      }
      if (season === "womensday" || season === "vnwomen" || themeId === "rose-blossom") {
        return { stops: ["#9C2850", "#E894AE", "#7D1C3E", "#F5C2D2"], ink: "#FFFDFB", sub: "#FFEBF2", border: "rgba(255, 234, 240, 0.86)" };
      }
      if (season === "hungkings") {
        return { stops: ["#8A221A", "#DDA43A", "#681610", "#ECC062"], ink: "#FFFDF6", sub: "#FFF0CE", border: "rgba(252, 224, 152, 0.86)" };
      }
      if (season === "halloween" || themeId === "halloween-magic") {
        return { stops: ["#4E2270", "#E6822E", "#381554", "#F2A84C"], ink: "#FFFDF6", sub: "#FFEDD6", border: "rgba(255, 222, 148, 0.86)" };
      }
      if (season === "teachersday" || themeId === "teachers-blue") {
        return { stops: ["#1D4B7A", "#E2AE42", "#143559", "#F2CE74"], ink: "#FFFDF8", sub: "#F5F9FF", border: "rgba(255, 242, 198, 0.86)" };
      }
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

    const FORTUNE_EMBLEM_MAP = {
      winter: "assets/seasonal/emblem-noel.jpg",
      newyear: "assets/seasonal/emblem-tet-xuan.jpg",
      spring: "assets/seasonal/emblem-tet-xuan.jpg",
      womensday: "assets/seasonal/emblem-hoa-hong.jpg",
      hungkings: "assets/seasonal/emblem-trong-dong.jpg",
      liberation: "assets/seasonal/emblem-vn-flag.jpg",
      summer: "assets/seasonal/emblem-thieu-nhi.jpg",
      gratitude: "assets/seasonal/emblem-hoa-sen.jpg",
      national: "assets/seasonal/emblem-vn-flag.jpg",
      autumn: "assets/seasonal/emblem-trung-thu.jpg",
      vnwomen: "assets/seasonal/emblem-hoa-hong.jpg",
      halloween: "assets/seasonal/emblem-halloween.jpg",
      teachersday: "assets/seasonal/emblem-nha-giao.jpg",
      culture: "assets/seasonal/emblem-trong-dong.jpg",
    };
    const fortuneEmblemCache = {};

    function getFortuneEmblemImg(seasonKey, onReady) {
      const src = FORTUNE_EMBLEM_MAP[seasonKey] || FORTUNE_EMBLEM_MAP.winter;
      if (fortuneEmblemCache[src]) {
        const cached = fortuneEmblemCache[src];
        if (cached.complete && cached.naturalWidth > 0) return cached;
        return null;
      }
      const im = new Image();
      im.decoding = "async";
      im.onload = function () {
        if (typeof onReady === "function") onReady();
      };
      im.src = src;
      fortuneEmblemCache[src] = im;
      return im.complete && im.naturalWidth > 0 ? im : null;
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

      // 1. Vẽ họa tiết biểu tượng nghệ thuật Nano Banana chìm mềm mại đặc trưng từng lễ hội (Trống Đồng, Cờ VN, Đèn Ông Sao, Đào Mai, Hoa Sen, Bí Ngô...)
      const curSeason = typeof activeSeasonMode !== "undefined" ? resolveSeasonName(activeSeasonMode) : "winter";
      const emblemImg = getFortuneEmblemImg(curSeason, function () {
        if (!isCleared && strokeCounter === 0) {
          paintGoldFoil();
        }
      });
      if (emblemImg) {
        const size = Math.min(w, h) * 0.86;
        const ex = (w - size) / 2;
        const ey = (h - size) / 2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, size * 0.49, 0, Math.PI * 2);
        ctx.clip();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = curSeason === "winter" ? 0.42 : 0.52;
        ctx.drawImage(emblemImg, ex, ey, size, size);
        ctx.restore();

        // Lớp phủ trung tâm mảnh nhẹ để họa tiết Nano Banana nổi rõ mà chữ tiêu đề vẫn sắc nét 100%
        ctx.save();
        const veil = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.min(w, h) * 0.46);
        veil.addColorStop(0, pal.stops[0] + "44");
        veil.addColorStop(0.62, pal.stops[2] + "1C");
        veil.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // 2. Họa tiết sao nhỏ lấp lánh trên lớp nhũ
      ctx.fillStyle = "rgba(255, 253, 245, 0.34)";
      for (let i = 0; i < 16; i += 1) {
        const sx = 22 + ((i * 59) % Math.max(40, w - 44));
        const sy = 22 + ((i * 73) % Math.max(40, h - 44));
        ctx.beginPath();
        ctx.arc(sx, sy, 1.6 + (i % 3), 0, Math.PI * 2);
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

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(20, 12, 6, 0.32)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;
      ctx.fillStyle = pal.ink;
      ctx.font = "700 " + titleSize + "px " + pool.foilFont;
      ctx.fillText(pool.foilTitle, w / 2, h / 2 - 20, safeTextW);

      ctx.fillStyle = pal.sub;
      ctx.font = "600 " + subSize + "px 'Be Vietnam Pro', sans-serif";
      ctx.fillText("↔ Chà ngang nhẹ để cào quẻ", w / 2, h / 2 + 12, safeTextW);
      ctx.font = "italic 500 " + (subSize - 1) + "px 'Be Vietnam Pro', sans-serif";
      ctx.fillText("(hoặc bấm Mở nhanh ở bên dưới)", w / 2, h / 2 + 34, safeTextW);
      ctx.restore();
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
      try {
        window.dispatchEvent(new CustomEvent("haha:collect-discover", { detail: { kind: "fortune", season: resolveSeasonName(activeSeasonMode) } }));
      } catch (e) {}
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
      if (strokeCounter % 14 === 0) checkClearedRatio();
    }

    // Phân biệt cử chỉ vuốt cuộn dọc vs chà ngang cào quẻ trên cảm ứng -> tuyệt đối không cào nhầm khi đang lướt trang!
    let gestureMode = "idle"; // "idle" | "pending" | "scratch" | "scroll"
    let startClientX = 0;
    let startClientY = 0;
    let activePointerId = null;

    scratchCanvas.addEventListener("pointerdown", function (e) {
      if (isCleared) return;
      if (e.pointerType === "mouse") {
        scratching = true;
        gestureMode = "scratch";
        activePointerId = e.pointerId;
        scratchAt(e.clientX, e.clientY);
        return;
      }
      gestureMode = "pending";
      scratching = false;
      activePointerId = e.pointerId;
      startClientX = e.clientX;
      startClientY = e.clientY;
    });
    scratchCanvas.addEventListener("pointermove", function (e) {
      if (isCleared || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      if (gestureMode === "pending") {
        const dx = Math.abs(e.clientX - startClientX);
        const dy = Math.abs(e.clientY - startClientY);
        if (dx * dx + dy * dy < 100) return; // Vùng đệm 10px chống chạm nhầm
        if (dy > dx * 1.05) {
          // Vuốt dọc -> nhả hoàn toàn cho trình duyệt cuộn trang!
          gestureMode = "scroll";
          scratching = false;
          return;
        }
        // Chà ngang -> bắt đầu cào mượt!
        gestureMode = "scratch";
        scratching = true;
        scratchAt(startClientX, startClientY);
        scratchAt(e.clientX, e.clientY);
        return;
      }
      if (!scratching || gestureMode !== "scratch") return;
      scratchAt(e.clientX, e.clientY);
    });
    function endScratchGesture(e) {
      if (activePointerId !== null && e && typeof e.pointerId === "number" && e.pointerId !== activePointerId) return;
      const wasScratching = scratching;
      scratching = false;
      gestureMode = "idle";
      activePointerId = null;
      if (wasScratching && !isCleared) checkClearedRatio();
    }
    window.addEventListener("pointerup", endScratchGesture);
    window.addEventListener("pointercancel", endScratchGesture);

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
    const badgeIconBox = el("span", "milestone-toggle-icon");
    badgeIconBox.setAttribute("aria-hidden", "true");
    badgeLeft.appendChild(badgeIconBox);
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
    const badgeFoot = el("div", "section-collapse-footer");
    const badgeCollapseBtn = el("button", "section-collapse-btn", "▴ Thu gọn mục này");
    badgeCollapseBtn.type = "button";
    badgeCollapseBtn.addEventListener("click", function () {
      badgesBody.hidden = true;
      badgeToggle.setAttribute("aria-expanded", "false");
      hapticTap(6);
      scrollSectionToTop(badgesSection, badgeToggle, true);
    });
    badgeFoot.appendChild(badgeCollapseBtn);
    badgesBody.appendChild(badgeFoot);

    function scrollSectionToTop(elNode, highlightBtn, isCollapsing) {
      // Ép trình duyệt cập nhật chiều cao ngay sau khi thu gọn/mở rộng rồi chủ động kéo tiêu đề vào đúng tầm nhìn thoải mái!
      void elNode.offsetHeight;
      const runScroll = function () {
        const r = elNode.getBoundingClientRect();
        const padTop = isCollapsing ? Math.max(92, Math.round(window.innerHeight * 0.16)) : 64;
        const targetY = Math.max(0, Math.round(window.scrollY + r.top - padTop));
        window.scrollTo({ top: targetY, behavior: prefersReducedMotion ? "auto" : "smooth" });
      };
      requestAnimationFrame(function () {
        requestAnimationFrame(runScroll);
      });
      if (isCollapsing) {
        setTimeout(runScroll, 110);
        if (highlightBtn) {
          highlightBtn.classList.remove("is-just-collapsed");
          void highlightBtn.offsetWidth;
          highlightBtn.classList.add("is-just-collapsed");
          setTimeout(function () { highlightBtn.classList.remove("is-just-collapsed"); }, 900);
        }
      }
    }

    badgeToggle.addEventListener("click", function () {
      const willOpen = badgesBody.hidden;
      badgesBody.hidden = !willOpen;
      badgeToggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
      festiveAudio.playSparkle();
      scrollSectionToTop(badgesSection, badgeToggle, !willOpen);
    });
    badgesSection.appendChild(badgeToggle);
    badgesSection.appendChild(badgesBody);
    accordion.appendChild(badgesSection);

    // 2. Mục gập gọn: Biểu đồ lớn khôn (ẩn mặc định, chạm mới xổ ra & tự cuộn gọn lên đầu!)
    const growthSection = el("div", "milestone-accordion-item");
    const growthToggle = el("button", "milestone-toggle-card");
    growthToggle.type = "button";
    growthToggle.setAttribute("aria-expanded", "false");
    const growthLeft = el("div", "milestone-toggle-left");
    const growthIconBox = el("span", "milestone-toggle-icon");
    growthIconBox.setAttribute("aria-hidden", "true");
    growthLeft.appendChild(growthIconBox);

    function syncMilestone3DIcons() {
      const s = resolveSeasonName(activeSeasonMode);
      const custom = typeof CONFIG !== "undefined" && CONFIG.seasonalAssets && CONFIG.seasonalAssets[s];
      const pool = (custom && Array.isArray(custom.cornerCharms) && custom.cornerCharms) || [
        "assets/seasonal/icon-santa-hat.png",
        "assets/seasonal/icon-xmas-tree.png",
      ];
      badgeIconBox.innerHTML = '<img src="' + pool[0] + '" alt="" decoding="async">';
      growthIconBox.innerHTML = '<img src="' + (pool[1] || pool[0]) + '" alt="" decoding="async">';
    }
    syncMilestone3DIcons();
    window.addEventListener("haha:theme-changed", syncMilestone3DIcons);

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
    const gTitleRow = el("div", "title-gemini-row");
    gTitleRow.appendChild(el("h3", "growth-title", "✦ Biểu đồ chỉ số phát triển"));
    let activeGrowthTopic = "weight";
    const gGeminiBtn = el("button", "inline-gemini-btn");
    gGeminiBtn.type = "button";
    gGeminiBtn.title = "Hỏi người bạn trong nhà tư vấn về mục này";
    gGeminiBtn.setAttribute("aria-label", "Hỏi người bạn trong nhà tư vấn về chỉ số phát triển");
    gGeminiBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M12 2C12.7 7.1 16.9 11.3 22 12C16.9 12.7 12.7 16.9 12 22C11.3 16.9 7.1 12.7 2 12C7.1 11.3 11.3 7.1 12 2Z"/></svg><span>Hỏi bạn</span>';
    gGeminiBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      hapticTap(8);
      if (typeof window.__openGeminiWithTopic === "function") {
        window.__openGeminiWithTopic(activeGrowthTopic);
      }
    });
    gTitleRow.appendChild(gGeminiBtn);
    gHead.appendChild(gTitleRow);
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
          valLabel.setAttribute("fill", "var(--pine, #1E4635)");
          valLabel.textContent = p.r[key] + (metric === "weight" ? "kg" : "cm");
          svg.appendChild(valLabel);

          const c = document.createElementNS(svgNS, "circle");
          c.setAttribute("cx", p.x.toFixed(1));
          c.setAttribute("cy", p.y.toFixed(1));
          c.setAttribute("r", isLast ? "8.5" : "6.8");
          c.setAttribute("fill", isLast ? "var(--berry, #8E2933)" : "var(--pine, #1E4635)");
          c.setAttribute("stroke", "#FFFDF9");
          c.setAttribute("stroke-width", "2.5");
          c.style.cursor = "pointer";
          c.addEventListener("click", function () {
            circles.forEach(function (ci) {
              ci.setAttribute("r", "6.8");
              ci.setAttribute("fill", "var(--pine, #1E4635)");
            });
            c.setAttribute("r", "8.5");
            c.setAttribute("fill", "var(--berry, #8E2933)");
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
        activeGrowthTopic = "weight";
        setActiveTab(weightTab);
        renderChart("weight");
      });
      heightTab.addEventListener("click", function () {
        activeGrowthTopic = "height";
        setActiveTab(heightTab);
        renderChart("height");
      });
      rhythmTab.addEventListener("click", function () {
        activeGrowthTopic = "rhythm";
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
    const growthFoot = el("div", "section-collapse-footer");
    const growthCollapseBtn = el("button", "section-collapse-btn", "▴ Thu gọn biểu đồ");
    growthCollapseBtn.type = "button";
    growthCollapseBtn.addEventListener("click", function () {
      growthBody.hidden = true;
      growthToggle.setAttribute("aria-expanded", "false");
      hapticTap(6);
      scrollSectionToTop(growthSection, growthToggle, true);
    });
    growthFoot.appendChild(growthCollapseBtn);
    growthBody.appendChild(growthFoot);

    growthToggle.addEventListener("click", function () {
      const willOpen = growthBody.hidden;
      growthBody.hidden = !willOpen;
      growthToggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
      if (willOpen && initChartFn) {
        initChartFn();
      }
      festiveAudio.playSparkle();
      scrollSectionToTop(growthSection, growthToggle, !willOpen);
    });

    growthSection.appendChild(growthToggle);
    growthSection.appendChild(growthBody);
    accordion.appendChild(growthSection);

    window.__hahaResetHandlers = window.__hahaResetHandlers || [];
    window.__hahaResetHandlers.push(function () {
      badgesBody.hidden = true;
      badgeToggle.setAttribute("aria-expanded", "false");
      growthBody.hidden = true;
      growthToggle.setAttribute("aria-expanded", "false");
      if (chartInitialized && typeof renderChart === "function" && typeof setActiveTab === "function") {
        setActiveTab(weightTab);
        renderChart("weight");
      }
    });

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
      const closingEl = document.getElementById("closing");
      const atClosingBottom =
        Boolean(closingEl && closingEl.getBoundingClientRect().top < window.innerHeight - 60);
      const shouldShow = y > 220 && !atClosingBottom;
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

    let fabRaf = false;
    function scheduleFabCheck() {
      if (fabRaf) return;
      fabRaf = true;
      requestAnimationFrame(function () {
        fabRaf = false;
        checkScroll();
      });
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

    window.addEventListener("scroll", scheduleFabCheck, { passive: true });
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

    const tocBtnById = {};
    entries.forEach(function (item) {
      const target = document.getElementById(item.id);
      if (!target) return;
      const li = document.createElement("li");
      const btn = el("button", "toc-item-btn");
      btn.type = "button";
      btn.setAttribute("data-toc-id", item.id);
      btn.appendChild(el("span", "toc-item-icon", item.icon));
      btn.appendChild(el("span", "", item.label));
      btn.addEventListener("click", function () {
        drawer.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        smoothScrollTo(target);
        festiveAudio.playSparkle();
      });
      tocBtnById[item.id] = btn;
      li.appendChild(btn);
      list.appendChild(li);
    });

    function getSeasonalTocPuzzleMeta(seasonKey) {
      const map = {
        winter: { icon: "🧩", label: "Ghép mảnh Giáng Sinh" },
        newyear: { icon: "🧱", label: "Xếp khối Tetris 1/1" },
        spring: { icon: "🧧", label: "Lật cặp lì xì Haha" },
        womensday: { icon: "💐", label: "Lật hoa hồng 8/3" },
        hungkings: { icon: "🐍", label: "Rắn săn quà 10/3" },
        liberation: { icon: "🎡", label: "Vòng quay Đại Lễ 30/4" },
        summer: { icon: "🫧", label: "Bắt bong bóng 1/6" },
        gratitude: { icon: "🪷", label: "Lật đóa sen bình an" },
        national: { icon: "🎡", label: "Vòng quay Quốc Khánh 2/9" },
        autumn: { icon: "🏮", label: "Bắt đèn lồng Trung Thu" },
        vnwomen: { icon: "🌹", label: "Hái hoa hồng 20/10" },
        halloween: { icon: "🐍", label: "Rắn săn kẹo bí ngô" },
        teachersday: { icon: "🧱", label: "Xếp khối Tetris 20/11" },
        culture: { icon: "🧩", label: "Ghép tranh Di Sản 23/11" },
      };
      return map[seasonKey] || map.winter;
    }
    window.__getSeasonalTocPuzzleMeta = getSeasonalTocPuzzleMeta;

    function syncTocDynamicLabels() {
      const s = resolveSeasonName(activeSeasonMode);
      const pm = getSeasonalTocPuzzleMeta(s);
      const pBtn = tocBtnById.puzzle;
      if (pBtn) {
        const ic = pBtn.querySelector(".toc-item-icon");
        const lb = pBtn.querySelector("span:last-child");
        if (ic) ic.textContent = pm.icon;
        if (lb) lb.textContent = pm.label;
      }
      const wBtn = tocBtnById.wishes;
      if (wBtn) {
        const lb = wBtn.querySelector("span:last-child");
        if (lb) lb.textContent = "Quà lễ hội & Lời chúc";
      }
    }
    syncTocDynamicLabels();
    window.addEventListener("haha:theme-changed", syncTocDynamicLabels);

    let activeTocId = "hero";
    function highlightToc(id) {
      if (!id || !tocBtnById[id]) return;
      activeTocId = id;
      Object.keys(tocBtnById).forEach(function (k) {
        tocBtnById[k].classList.toggle("is-current", k === activeTocId);
      });
      if (!drawer.hidden && typeof tocBtnById[activeTocId].scrollIntoView === "function") {
        try {
          tocBtnById[activeTocId].scrollIntoView({ behavior: "smooth", block: "center" });
        } catch (e) {}
      }
    }
    window.__setActiveTocSection = highlightToc;
    highlightToc("hero");

    function setOpen(open) {
      drawer.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        requestAnimationFrame(function () {
          highlightToc(activeTocId);
        });
      }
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
        '<svg viewBox="0 0 70 76" fill="none" aria-hidden="true">' +
        '<line x1="35" y1="2" x2="35" y2="14" stroke="#DF9E28" stroke-width="2.5"/>' +
        '<rect x="24" y="13" width="22" height="6" rx="3" fill="#DF9E28"/>' +
        '<ellipse cx="35" cy="37" rx="21" ry="20" fill="#D46C1E" stroke="#FFE082" stroke-width="2"/>' +
        '<rect x="25" y="55" width="20" height="5" rx="2.5" fill="#DF9E28"/>' +
        '<line x1="35" y1="60" x2="35" y2="73" stroke="#FFE082" stroke-width="3" stroke-linecap="round"/>' +
        "</svg>",
      snowCapSvg: "",
      roofSvg:
        '<svg viewBox="0 0 360 22" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M6 10 Q180 18 354 10" stroke="#D46C1E" stroke-width="2" fill="none" opacity="0.65"/>' +
        '<circle cx="90" cy="13" r="4.5" fill="#FFE082"/><circle cx="270" cy="13" r="4.5" fill="#FFE082"/>' +
        "</svg>",
    },
    newyear: {
      name: "Tết Dương Lịch · Khởi Đầu Năm Mới 🎆",
      shortName: "Năm Mới 1/1 🎆",
      kicker: "✦ Chúc Mừng Năm Mới · 01.01 ✦",
      themeColor: "#8C2232",
      star: "🎆",
      charms: ["🎆", "✨", "🥂", "🎊"],
      hatSvg: "",
      snowCapSvg: "",
      roofSvg: "",
    },
    womensday: {
      name: "Quốc Tế Phụ Nữ 08/03 💐",
      shortName: "8/3 Yêu Thương 💐",
      kicker: "✦ Mừng Ngày Quốc Tế Phụ Nữ 08.03 ✦",
      themeColor: "#A62B52",
      star: "🌹",
      charms: ["💐", "🌹", "🌸", "💖"],
      hatSvg: "",
      snowCapSvg: "",
      roofSvg: "",
    },
    hungkings: {
      name: "Giỗ Tổ Hùng Vương 10/03 ÂL 🏛️",
      shortName: "Giỗ Tổ 10/3 🏛️",
      kicker: "✦ Uống Nước Nhớ Nguồn · 10.03 Âm Lịch ✦",
      themeColor: "#7E3524",
      star: "🏛️",
      charms: ["🏛️", "🇻🇳", "🪷", "✦"],
      hatSvg: "",
      snowCapSvg: "",
      roofSvg: "",
    },
    liberation: {
      name: "Đại Lễ 30/04 · 01/05 🇻🇳",
      shortName: "Đại Lễ 30/4 🇻🇳",
      kicker: "✦ Tự Hào Việt Nam · 30.04 – 01.05 ✦",
      themeColor: "#A81C24",
      star: "★",
      charms: ["🇻🇳", "★", "✨", "🌸"],
      hatSvg: "",
      snowCapSvg: "",
      roofSvg: "",
    },
    gratitude: {
      name: "Tri Ân & Bình An 27/07 🪷",
      shortName: "Tri Ân 27/7 🪷",
      kicker: "✦ Bình An & Tri Ân · 27.07 ✦",
      themeColor: "#2C5E53",
      star: "🪷",
      charms: ["🪷", "🕯️", "✨", "♥"],
      hatSvg: "",
      snowCapSvg: "",
      roofSvg: "",
    },
    national: {
      name: "Quốc Khánh Việt Nam 02/09 🇻🇳",
      shortName: "Quốc Khánh 2/9 ★",
      kicker: "✦ Tết Độc Lập · 02.09 ✦",
      themeColor: "#B31B24",
      star: "★",
      charms: ["🇻🇳", "★", "🎆", "✨"],
      hatSvg: "",
      snowCapSvg: "",
      roofSvg: "",
    },
    vnwomen: {
      name: "Phụ Nữ Việt Nam 20/10 🌹",
      shortName: "20/10 Rạng Rỡ 🌹",
      kicker: "✦ Mừng Ngày Phụ Nữ Việt Nam 20.10 ✦",
      themeColor: "#A9325A",
      star: "🌹",
      charms: ["🌹", "💐", "✨", "♥"],
      hatSvg: "",
      snowCapSvg: "",
      roofSvg: "",
    },
    halloween: {
      name: "Lễ Hội Halloween 31/10 🎃",
      shortName: "Halloween 🎃",
      kicker: "✦ Đêm Hội Bí Ngô Dễ Thương 31.10 ✦",
      themeColor: "#8E4114",
      star: "🎃",
      charms: ["🎃", "🍬", "🦇", "✨"],
      hatSvg: "",
      snowCapSvg: "",
      roofSvg: "",
    },
    teachersday: {
      name: "Ngày Nhà Giáo Việt Nam 20/11 📖",
      shortName: "Tri Ân 20/11 📖",
      kicker: "✦ Tôn Sư Trọng Đạo · 20.11 ✦",
      themeColor: "#265A4B",
      star: "📖",
      charms: ["📖", "🌸", "✨", "♥"],
      hatSvg: "",
      snowCapSvg: "",
      roofSvg: "",
    },
    culture: {
      name: "Di Sản Văn Hóa Việt Nam 23/11 🥁",
      shortName: "Di Sản 23/11 🥁",
      kicker: "✦ Di Sản Ký Ức Gia Đình · 23.11 ✦",
      themeColor: "#6B4226",
      star: "🥁",
      charms: ["🥁", "🏛️", "✨", "✦"],
      hatSvg: "",
      snowCapSvg: "",
      roofSvg: "",
    },
  };

  function resolveSeasonName(mode) {
    const clean = String(mode || "auto").trim();
    if (clean && clean !== "auto" && SEASON_META[clean]) return clean;
    const now = new Date();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    if (m === 12) return "winter";
    if (m === 1 && d <= 7) return "newyear";
    if (m === 1 || m === 2) return "spring";
    if (m === 3) return "womensday";
    if (m === 4 || m === 5) return "liberation";
    if (m === 6) return "summer";
    if (m === 7) return "gratitude";
    if (m === 8 && d >= 25) return "national";
    if (m === 9 && d <= 5) return "national";
    if (m === 9 || m === 10) return "autumn";
    if (m === 11) return "culture";
    return "winter";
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
    newyear: {
      kissPrompt: "Bấm nút bên dưới để cùng bé Haha bắn pháo hoa chào đón Năm Mới rực rỡ nhé!",
      giftTag: "✦ Chào Năm Mới Rực Rỡ ✦",
      giftMsg: "Happy New Year! Chúc chàng trai nhỏ Haha và cả nhà một năm mới dồi dào sức khỏe, bình an và thật nhiều bước tiến rạng rỡ! 🎆",
      giftToast: "🎆 Happy New Year! Chúc gia đình Haha năm mới ngập tràn hạnh phúc! ♥",
      tickerBonus: "Chạm đúp bất kỳ đâu để thả pháo hoa vàng kim chào Năm Mới cùng bé Haha!",
      fortuneTitle: "Quẻ Khởi Đầu Năm Mới Từ Haha",
      fortuneSubtitle: "Cào lớp nhũ vàng năm mới để nhận lời chúc may mắn mở màn năm nay từ Haha!",
      fortuneFoilTitle: "✦ Quẻ Năm Mới 01/01 ✦",
      foilFont: "'Playfair Display', Georgia, serif",
      letterParagraphs: [
        "Mới ngày nào con còn bé xíu trong vòng tay bố mẹ, vậy mà hôm nay con đã cùng cả nhà bước sang một năm mới thật rực rỡ rồi. Năm mới có thêm tiếng cười của con khiến ngôi nhà lúc nào cũng tràn ngập yêu thương.",
        "Bố mẹ làm trang nhỏ này để lưu lại hành trình khôn lớn của con qua từng mùa lễ, để ông bà và cả nhà mở điện thoại là thấy ngay nụ cười ngọt ngào của Haha.",
        "Chúc chàng trai nhỏ của bố mẹ năm mới mạnh khỏe, ăn ngoan, ngủ sâu và đạt thật nhiều cột mốc đầu đời đáng yêu nhé!",
      ],
      fortuneCards: [
        { tag: "🎆 Quẻ Khai Niên · Vạn Sự Hanh Thông", message: "Năm mới gõ cửa cùng nụ cười rạng rỡ của Haha — chúc bạn mọi dự định năm nay đều suôn sẻ, rực rỡ và tràn đầy niềm vui!", luck: "Khởi đầu: 100% · Hanh thông: Rực rỡ" },
        { tag: "✨ Quẻ Hoàng Kim · Tài Lộc Đong Đầy", message: "Chúc ông bà sức khỏe dồi dào, bố mẹ thuận lợi thăng hoa và cả nhà luôn rộn tiếng cười bên thiên thần nhỏ Haha!", luck: "Sức khỏe: Dồi dào · Tài lộc: Sung túc" },
        { tag: "🥂 Quẻ Sum Vầy · Bình An Trọn Năm", message: "Khởi đầu năm mới thật nhẹ nhàng, an yên và ngọt ngào như ánh mắt trong veo của bé Haha vậy nhé!", luck: "Bình an: Trọn vẹn · Hạnh phúc: Viên mãn" },
      ],
    },
    womensday: {
      kissPrompt: "Cùng bé Haha gửi bó hoa hồng 8/3 ngọt ngào nhất tới Bà, Mẹ và các cô dì nhé!",
      giftTag: "✦ Món Quà Hoa Hồng 8/3 ✦",
      giftMsg: "Mừng Quốc Tế Phụ Nữ 8/3! Haha chúc Mẹ Ngọc, Bà nội, Bà ngoại và các cô dì luôn trẻ trung, xinh đẹp và hạnh phúc mỗi ngày! 💐",
      giftToast: "💐 Chúc mừng Ngày Quốc Tế Phụ Nữ 8/3! Yêu Bà và Mẹ nhiều lắm ạ! ♥",
      tickerBonus: "Chạm đúp bất kỳ đâu để tung cơn mưa cánh hoa hồng 8/3 tặng Bà & Mẹ cùng Haha!",
      fortuneTitle: "Quẻ Hoa Hồng 8/3 Từ Haha",
      fortuneSubtitle: "Cào nhẹ lớp nhũ hồng để nhận bó hoa chúc mừng 8/3 siêu ngọt từ chàng trai nhỏ Haha!",
      fortuneFoilTitle: "✦ Quẻ Hoa Hồng 08/03 ✦",
      foilFont: "'Dancing Script', 'Playfair Display', cursive",
      letterParagraphs: [
        "Nhân ngày Quốc Tế Phụ Nữ 8/3, chàng trai nhỏ Haha xin gửi lời cảm ơn ngọt ngào nhất tới Mẹ Ngọc, Bà nội, Bà ngoại — những người phụ nữ tuyệt vời đã luôn yêu thương, bế bồng và chăm chút từng giấc ngủ của con.",
        "Bố mẹ lưu giữ từng khoảnh khắc đáng yêu của con tại đây như một bó hoa kỷ niệm chẳng bao giờ phai, để mỗi lần mở ra, Bà và Mẹ lại thấy lòng ấm áp và mỉm cười thật tươi.",
        "Chúc những bông hoa đẹp nhất gia đình mình ngày 8/3 thật rạng rỡ, mạnh khỏe và mãi ngập tràn niềm vui bên Haha!",
      ],
      fortuneCards: [
        { tag: "💐 Quẻ Hồng Phấn · Rạng Rỡ 8/3", message: "Haha chúc người đọc quẻ này luôn tươi tắn, yêu đời và nhận được thật nhiều hoa, quà cùng những cái ôm ấm áp nhất!", luck: "Nhan sắc: Rạng ngời · Yêu thương: Tràn đầy" },
        { tag: "🌹 Quẻ Ngọt Ngào · Dịu Dàng", message: "Cảm ơn những bàn tay dịu dàng đã chăm lo cho cả nhà — hôm nay hãy cho phép mình nghỉ ngơi và cười thật tươi nhé!", luck: "An nhiên: 100% · Hạnh phúc: Ngọt lịm" },
        { tag: "💖 Quẻ Triệu Bông Hoa · Đong Đầy", message: "Chúc Mẹ, Bà và tất cả chị em phụ nữ ngày 8/3 thật trọn vẹn, bình an và luôn được nâng niu như đóa hoa đẹp nhất!", luck: "May mắn: Rực rỡ · Tiếng cười: Giòn tan" },
      ],
    },
    vnwomen: {
      kissPrompt: "Cùng bé Haha gửi đóa hồng nhung 20/10 thật rạng rỡ tới Bà và Mẹ yêu nhé!",
      giftTag: "✦ Quà Tặng Phụ Nữ Việt Nam 20/10 ✦",
      giftMsg: "Chúc mừng Ngày Phụ Nữ Việt Nam 20/10! Gửi trọn yêu thương, sức khỏe và ngàn nụ cười của Haha tới Mẹ Ngọc và hai Bà! 🌹",
      giftToast: "🌹 Chúc mừng ngày 20/10! Chúc Bà và Mẹ mãi rạng rỡ bên bé Haha! ♥",
      tickerBonus: "Chạm đúp bất kỳ đâu để thả ngàn cánh hoa hồng 20/10 yêu thương cùng bé Haha!",
      fortuneTitle: "Quẻ Yêu Thương 20/10 Từ Haha",
      fortuneSubtitle: "Cào lớp nhũ hoa hồng để nhận lời chúc 20/10 ngọt lịm từ bé Haha nhé!",
      fortuneFoilTitle: "✦ Quẻ Hoa Hồng 20/10 ✦",
      foilFont: "'Dancing Script', 'Playfair Display', cursive",
      letterParagraphs: [
        "Mừng Ngày Phụ Nữ Việt Nam 20/10 thật ấm áp! Cả nhà mình thật may mắn vì luôn có Bà nội, Bà ngoại và Mẹ Ngọc dịu dàng yêu thương, chăm lo từng bữa ăn giấc ngủ cho thiên thần nhỏ Haha.",
        "Mỗi bức ảnh và thước phim trên trang nhỏ này đều gói trọn tình yêu của gia đình, để dù mai sau con lớn lên, con vẫn nhớ mãi vòng tay êm ái của Bà và Mẹ.",
        "Chúc những người phụ nữ tuyệt vời của nhà Haha ngày 20/10 luôn mạnh khỏe, trẻ trung, bình an và hạnh phúc viên mãn!",
      ],
      fortuneCards: [
        { tag: "🌹 Quẻ Hồng Nhung · Duyên Dáng 20/10", message: "Chúc mừng Ngày Phụ Nữ Việt Nam 20/10! Chúc bạn luôn rạng rỡ, tự tin, hạnh phúc và gặp thật nhiều điều ngọt ngào!", luck: "Duyên dáng: 100% · Niềm vui: Vô tận" },
        { tag: "💐 Quẻ Nắng Thu · Bình Yên", message: "Tháng Mười dịu dàng có hoa thơm và có tiếng cười Haha — chúc Bà và Mẹ mãi khỏe mạnh, tươi trẻ bên cả nhà!", luck: "Sức khỏe: Dồi dào · Yêu thương: Trọn vẹn" },
        { tag: "💖 Quẻ Quà Tặng · Bất Ngờ Xinh", message: "Hôm nay sẽ có một niềm vui nho nhỏ thật đáng yêu gõ cửa — cứ mỉm cười rạng rỡ đón nhận nha!", luck: "May mắn: Đong đầy · Hạnh phúc: Rạng ngời" },
      ],
    },
    hungkings: {
      kissPrompt: "Bấm nút bên dưới để cùng công dân nhí Haha gửi lời chúc Lạc Hồng ngày Giỗ Tổ 10/3 ÂL!",
      giftTag: "✦ Giỗ Tổ Hùng Vương 10/3 ÂL ✦",
      giftMsg: "Dù ai đi ngược về xuôi, nhớ ngày Giỗ Tổ mùng mười tháng ba — chúc gia đình Haha luôn sum vầy, bình an và thịnh vượng! 🏛️",
      giftToast: "🏛️ Mừng Giỗ Tổ Hùng Vương 10/3 ÂL — gửi bình an tới đại gia đình Haha! ♥",
      tickerBonus: "Chạm đúp bất kỳ đâu để thắp sáng ánh mặt trời Trống Đồng ngày Giỗ Tổ 10/3 ÂL!",
      fortuneTitle: "Quẻ Lạc Hồng 10/3 ÂL Từ Haha",
      fortuneSubtitle: "Cào nhẹ lớp nhũ trống đồng để nhận lời chúc cội nguồn bình an từ Haha!",
      fortuneFoilTitle: "✦ Quẻ Giỗ Tổ 10/3 ÂL ✦",
      foilFont: "'Merriweather', Georgia, serif",
      letterParagraphs: [
        "Tháng ba về cùng ngày Giỗ Tổ Hùng Vương thiêng liêng — dịp để gia đình mình thêm trân quý tình thân, cội nguồn và vòng tay quây quần bên ông bà, bố mẹ và bé Haha.",
        "Bố mẹ lập cuốn nhật ký nhỏ này để lưu lại những ngày đầu đời thật đẹp của con, như một mạch nguồn yêu thương nối tiếp qua nhiều thế hệ trong gia đình.",
        "Cầu chúc đại gia đình mình luôn mạnh khỏe, bình an, chúc công dân nhí Phạm Nhật Duy lớn lên vững vàng, nhân hậu và rạng rỡ!",
      ],
      fortuneCards: [
        { tag: "🥁 Quẻ Lạc Hồng · Cội Nguồn Bền Vững", message: "Uống nước nhớ nguồn — chúc ông bà, bố mẹ và bé Haha luôn khỏe mạnh, bình an và mãi gắn kết sum vầy!", luck: "Sum vầy: 100% · Bình an: Vững bền" },
        { tag: "🏛️ Quẻ Trống Đồng · Hào Khí", message: "Ánh mặt trời Trống Đồng tỏa sáng — chúc bạn kỳ nghỉ lễ Giỗ Tổ thật vui vẻ, tràn đầy năng lượng và tin vui!", luck: "Năng lượng: Rực rỡ · May mắn: Tràn đầy" },
        { tag: "🪷 Quẻ Hoa Sen · An Khang", message: "Giữa nhịp sống hối hả, chúc cả nhà có thật nhiều phút giây thảnh thơi, ấm cúng bên tiếng cười trong veo của Haha!", luck: "An khang: Đong đầy · Hạnh phúc: Trọn vẹn" },
      ],
    },
    halloween: {
      kissPrompt: "Trick or Treat! Bấm nút bên dưới để phát thật nhiều kẹo ngọt cho chú bí ngô Haha nhé!",
      giftTag: "✦ Đêm Hội Bí Ngô Cổ Tích 31/10 ✦",
      giftMsg: "Happy Halloween! Chúc chú bí ngô nhỏ đáng yêu nhất quả đất Haha và cả nhà một buổi tối tràn ngập tiếng cười & kẹo ngọt! 🎃",
      giftToast: "🎃 Happy Halloween! Chú bí ngô Haha chúc cả nhà tối 31/10 siêu vui nha! 🍬",
      tickerBonus: "Chạm đúp bất kỳ đâu để tung kẹo ngọt & phép màu bí ngô Halloween cùng Haha!",
      fortuneTitle: "Quẻ Bí Ngô Cổ Tích 31/10",
      fortuneSubtitle: "Cào lớp nhũ tím phép màu để xem chú bí ngô nhỏ Haha tặng bí mật gì hôm nay nhé!",
      fortuneFoilTitle: "✦ Quẻ Halloween 31/10 ✦",
      foilFont: "'Baloo 2', 'Be Vietnam Pro', sans-serif",
      letterParagraphs: [
        "Happy Halloween thật dễ thương cùng thiên thần nhỏ Haha! Đêm 31/10 nhà mình chẳng có gì đáng sợ cả — chỉ có ánh đèn bí ngô ấm áp, vài viên kẹo ngọt và tiếng cười khanh khách siêu cưng của con thôi.",
        "Bố mẹ làm trang nhỏ này để lưu giữ từng biểu cảm tinh nghịch của con qua mọi lễ hội thú vị trong năm, để ông bà và cả nhà cùng ngắm con lớn lên từng ngày.",
        "Chúc chàng trai nhỏ của bố mẹ mãi hồn nhiên, khỏe mạnh, ăn ngoan ngủ yên và mang phép màu niềm vui tới mọi người xung quanh nhé!",
      ],
      fortuneCards: [
        { tag: "🎃 Quẻ Bí Ngô Cười · Kẹo Ngọt", message: "Trick or Treat! Chú bí ngô nhỏ Haha tặng bạn một túi kẹo vui vẻ — hôm nay làm gì cũng trơn tru và tràn đầy bất ngờ hay!", luck: "Độ cưng: 1000% · Bất ngờ vui: Tràn túi" },
        { tag: "🍬 Quẻ Phép Màu · Đêm Trăng Tím", message: "Hô biến hết mọi mệt mỏi! Chỉ cần ngắm nụ cười tít mắt của Haha là năng lượng hồi phục 100% ngay lập tức!", luck: "Phép màu: Vô cực · Tiếng cười: Giòn tan" },
        { tag: "⭐ Quẻ Ngôi Sao Nhỏ · Cổ Tích", message: "Chúc cả nhà đêm Halloween thật ấm áp, vui tươi và ngập tràn kỷ niệm đáng nhớ bên em bé Haha!", luck: "Ấm áp: Tuyệt đối · Hạnh phúc: Lung linh" },
      ],
    },
    teachersday: {
      kissPrompt: "Cùng bé Haha gửi những đóa hoa tri ân ấm áp nhân Ngày Nhà Giáo Việt Nam 20/11 nhé!",
      giftTag: "✦ Tri Ân Ngày Nhà Giáo 20/11 ✦",
      giftMsg: "Mừng Ngày Nhà Giáo Việt Nam 20/11! Chúc các thầy cô cùng ông bà, bố mẹ — những người thầy đầu đời của Haha — luôn mạnh khỏe và hạnh phúc! 📖",
      giftToast: "📖 Chúc mừng Ngày Nhà Giáo Việt Nam 20/11 thật ấm áp & ý nghĩa! ♥",
      tickerBonus: "Chạm đúp bất kỳ đâu để thả nắng vàng & hoa tri ân 20/11 cùng bé Haha!",
      fortuneTitle: "Quẻ Tri Ân 20/11 Từ Haha",
      fortuneSubtitle: "Cào lớp nhũ xanh lam để nhận bó hoa chúc mừng 20/11 thật ấm áp từ bé Haha!",
      fortuneFoilTitle: "✦ Quẻ Tri Ân 20/11 ✦",
      foilFont: "'Playfair Display', Georgia, serif",
      letterParagraphs: [
        "Tháng Mười Một dịu nắng về cùng Ngày Nhà Giáo Việt Nam 20/11 — dịp thật đẹp để cả nhà gửi lời tri ân tới những người thầy, người cô đáng kính, và cả ông bà, bố mẹ — những người thầy đầu tiên dạy Haha từng nụ cười, từng tiếng bi bô.",
        "Bố mẹ lưu lại từng bước trưởng thành đầu đời của con tại đây để sau này con nhìn lại và biết mình đã lớn lên trong biết bao bài học dịu dàng của gia đình.",
        "Kính chúc các thầy cô, ông bà và cả nhà ngày 20/11 dồi dào sức khỏe, an vui và luôn rạng rỡ bên chàng trai nhỏ Haha!",
      ],
      fortuneCards: [
        { tag: "📖 Quẻ Tri Ân · Bụi Phấn Vàng", message: "Mừng Ngày Nhà Giáo Việt Nam 20/11 — kính chúc các thầy cô và gia đình mình thật nhiều sức khỏe, bình an và niềm vui!", luck: "Kính mến: 100% · Bình an: Dồi dào" },
        { tag: "🌻 Quẻ Hướng Dương · Tỏa Nắng", message: "Như đóa hướng dương luôn hướng về nắng ấm — chúc Haha lớn lên ham học hỏi, thông minh và giàu lòng biết ơn!", luck: "Tri thức: Rạng ngời · Hạnh phúc: Đong đầy" },
        { tag: "💐 Quẻ Nắng Thu · Ấm Áp", message: "Một lời cảm ơn chân thành làm sáng bừng cả ngày dài — chúc bạn hôm nay nhận thật nhiều niềm vui ngọt ngào!", luck: "Cảm hứng: Tràn đầy · An nhiên: 100%" },
      ],
    },
  };

  const SEASON_GIFT_CHAPTER = {
    winter: {
      dot: "🎄",
      badge: "★ 25.12 · Giáng Sinh",
      title: "Hộp quà Giáng Sinh",
      caption: "Chương đặc biệt lưu giữ bộ ảnh ngọt ngào mừng mùa Giáng Sinh đầu tiên của bé Haha.",
      btnLabel: "Chạm để mở hộp quà Giáng Sinh ✦",
      blessingTitle: "Món quà Giáng Sinh đầu tiên cho Haha!",
      secretTitle: "Món quà Giáng Sinh 25.12.2026:",
      secretMsg: "Chúc chàng trai nhỏ của cả nhà một mùa Giáng Sinh thật ấm áp, hay cười, ăn ngoan chóng lớn trong vòng tay ông bà và bố mẹ nhé! ♥",
    },
    spring: {
      dot: "🧧",
      badge: "★ Mùng 1 Tết · Xuân Mới",
      title: "Hộp quà Lì Xì Khai Xuân",
      caption: "Chương đặc biệt lưu giữ bộ ảnh rộn ràng mừng mùa Xuân đầu tiên của Haha cùng đại gia đình.",
      btnLabel: "Chạm để mở hộp quà Tết của Haha 🧧",
      blessingTitle: "Chúc Mừng Năm Mới bé Haha yêu!",
      secretTitle: "Món quà Khai Xuân Đầu Năm:",
      secretMsg: "Chúc Mừng Năm Mới! Chúc Haha ăn ngoan chóng lớn, nhận đầy bao lì xì yêu thương và mang thật nhiều tiếng cười đầu xuân cho cả nhà! 🌸",
    },
    liberation: {
      dot: "★",
      badge: "★ 30.04 · Đại Lễ Thống Nhất",
      title: "Hộp quà Đại Lễ 30/4",
      caption: "Chương đặc biệt lưu giữ những khoảnh khắc rạng rỡ của gia đình Haha dịp đại lễ non sông.",
      btnLabel: "Chạm để mở hộp quà Đại Lễ 30/4 ★",
      blessingTitle: "Mừng Đại Lễ 30/4 · 1/5 cùng Haha!",
      secretTitle: "Món quà Đại Lễ 30/4 · 1/5:",
      secretMsg: "Mừng ngày hòa bình thống nhất — chúc chàng trai nhỏ của bố mẹ lớn lên khỏe mạnh, tự tin và luôn bình an trong yêu thương của cả nhà! 🇻🇳",
    },
    summer: {
      dot: "☀️",
      badge: "★ 01.06 · Thiếu Nhi 1/6",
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
      title: "Hộp quà Bình An 27/7",
      caption: "Chương đặc biệt lưu giữ những khung hình ấm áp nhất của Haha trong bình yên hôm nay.",
      btnLabel: "Chạm để mở hộp quà Bình An 🪷",
      blessingTitle: "Gửi trọn bình an tới gia đình Haha",
      secretTitle: "Món quà Bình An 27/7:",
      secretMsg: "Uống nước nhớ nguồn — cầu chúc ông bà, bố mẹ và bé Haha luôn mạnh khỏe, bình an và mãi gắn kết bên nhau. ♥",
    },
    national: {
      dot: "★",
      badge: "★ 02.09 · Quốc Khánh",
      title: "Hộp quà Tết Độc Lập",
      caption: "Chương đặc biệt lưu giữ bộ ảnh đáng yêu của công dân nhí Haha mừng Quốc Khánh 2/9.",
      btnLabel: "Chạm để mở hộp quà Quốc Khánh 2/9 ★",
      blessingTitle: "Mừng Quốc Khánh 2/9 cùng bé Haha!",
      secretTitle: "Món quà Quốc Khánh 2/9:",
      secretMsg: "Mừng Tết Độc Lập 2/9! Chúc công dân nhí Phạm Nhật Duy khỏe mạnh, vui vẻ, ăn ngoan chóng lớn và rạng rỡ mỗi ngày! 🇻🇳",
    },
    autumn: {
      dot: "🌕",
      badge: "★ Rằm Tháng 8 · Trung Thu",
      title: "Hộp quà Đêm Trăng Rằm",
      caption: "Chương đặc biệt lưu giữ bộ ảnh phá cỗ Trung Thu lung linh của chú thỏ nhỏ Haha.",
      btnLabel: "Chạm để mở hộp quà Trung Thu 🏮",
      blessingTitle: "Đêm Hội Trăng Rằm vui vẻ cùng Haha!",
      secretTitle: "Món quà Đêm Trăng Rằm:",
      secretMsg: "Trăng rằm tròn đầy viên mãn — chúc Haha phá cỗ thật vui bên ánh đèn ông sao và vòng tay đoàn viên ấm áp của cả nhà! 🌕",
    },
    culture: {
      dot: "🏛️",
      badge: "★ 23.11 · Di Sản VN",
      title: "Hộp quà Di Sản Ký Ức",
      caption: "Chương đặc biệt lưu giữ kho báu hình ảnh đầu đời — di sản yêu thương của gia đình Haha.",
      btnLabel: "Chạm để mở hộp quà Di Sản 23/11 ✦",
      blessingTitle: "Gìn giữ di sản ký ức đầu đời của Haha!",
      secretTitle: "Món quà Di Sản 23/11:",
      secretMsg: "Mỗi nụ cười của Haha là di sản quý giá nhất bố mẹ gìn giữ cho con suốt mai sau — chúc con lớn lên thật nhân ái và bình an! 🏛️",
    },
    newyear: {
      dot: "🎆",
      badge: "★ 01.01 · Năm Mới",
      title: "Hộp quà Chào Năm Mới",
      caption: "Chương đặc biệt lưu giữ bộ ảnh rạng rỡ mừng năm mới ngập tràn hy vọng của bé Haha.",
      btnLabel: "Chạm để mở hộp quà Năm Mới 🎆",
      blessingTitle: "Happy New Year bé Haha yêu!",
      secretTitle: "Món quà Năm Mới 01/01:",
      secretMsg: "Chúc chàng trai nhỏ Haha và đại gia đình một năm mới mạnh khỏe, bình an, vạn sự như ý và tràn đầy tiếng cười! 🎆",
    },
    womensday: {
      dot: "💐",
      badge: "★ 08.03 · Quốc Tế Phụ Nữ",
      title: "Hộp quà Hoa Hồng 8/3",
      caption: "Chương đặc biệt lưu giữ những khung hình ngọt ngào nhất dành tặng Mẹ & Bà nhân ngày 8/3.",
      btnLabel: "Chạm để mở hộp quà 8/3 💐",
      blessingTitle: "Chúc mừng 8/3 tới Bà & Mẹ yêu!",
      secretTitle: "Món quà Hoa Hồng 08/03:",
      secretMsg: "Haha gửi triệu bông hồng và nụ cười tươi nhất tới Mẹ Ngọc, Bà nội, Bà ngoại nhân Ngày Quốc Tế Phụ Nữ 8/3! 🌹",
    },
    vnwomen: {
      dot: "🌹",
      badge: "★ 20.10 · Phụ Nữ VN",
      title: "Hộp quà Yêu Thương 20/10",
      caption: "Chương đặc biệt gói trọn những khoảnh khắc dịu dàng bên Bà & Mẹ mừng ngày 20/10.",
      btnLabel: "Chạm để mở hộp quà 20/10 🌹",
      blessingTitle: "Chúc mừng 20/10 tới Bà & Mẹ yêu!",
      secretTitle: "Món quà Phụ Nữ VN 20/10:",
      secretMsg: "Chúc những người phụ nữ tuyệt vời của gia đình Haha ngày 20/10 luôn rạng rỡ, mạnh khỏe và ngập tràn hạnh phúc! 💖",
    },
    hungkings: {
      dot: "🥁",
      badge: "★ 10/3 ÂL · Giỗ Tổ",
      title: "Hộp quà Lạc Hồng 10/3",
      caption: "Chương đặc biệt lưu giữ nét đẹp sum vầy gia đình nhân dịp Giỗ Tổ Hùng Vương.",
      btnLabel: "Chạm để mở hộp quà Giỗ Tổ 🥁",
      blessingTitle: "Sum vầy ấm áp dịp Giỗ Tổ 10/3 ÂL!",
      secretTitle: "Món quà Giỗ Tổ 10/3 ÂL:",
      secretMsg: "Uống nước nhớ nguồn — chúc đại gia đình nhà Haha mãi mạnh khỏe, bình an và tự hào bên con cháu! 🏛️",
    },
    halloween: {
      dot: "🎃",
      badge: "★ 31.10 · Halloween",
      title: "Hộp quà Bí Ngô Kẹo Ngọt",
      caption: "Chương đặc biệt lưu giữ những biểu cảm siêu cưng của chú bí ngô nhỏ Haha đêm 31/10.",
      btnLabel: "Chạm để mở hộp quà Halloween 🎃",
      blessingTitle: "Happy Halloween chú bí ngô Haha!",
      secretTitle: "Món quà Halloween 31/10:",
      secretMsg: "Trick or Treat! Chúc cả nhà đêm Halloween thật vui tươi, ấm áp và ngập tràn tiếng cười giòn tan bên bé Haha! 🍬",
    },
    teachersday: {
      dot: "📖",
      badge: "★ 20.11 · Nhà Giáo VN",
      title: "Hộp quà Tri Ân 20/11",
      caption: "Chương đặc biệt gửi tặng những người thầy đầu tiên tuyệt vời nhất trong cuộc đời Haha.",
      btnLabel: "Chạm để mở hộp quà 20/11 📖",
      blessingTitle: "Tri ân Ngày Nhà Giáo Việt Nam 20/11!",
      secretTitle: "Món quà Tri Ân 20/11:",
      secretMsg: "Chúc các thầy cô cùng ông bà, bố mẹ ngày 20/11 dồi dào sức khỏe, bình an và tràn đầy niềm vui bên bé Haha! 🌻",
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

    // 1. Gợi ý khung Thơm má Haha & phụ đề Lời chúc cập nhật theo chủ đề
    const kissText = document.querySelector("#wishes .wishes-cta-text");
    if (kissText && story.kissPrompt) {
      kissText.textContent = story.kissPrompt;
    }
    const wishesSub = document.querySelector("#wishes .section-subtitle");
    if (wishesSub) {
      wishesSub.textContent = "Những lời nhắn ấm áp cả nhà gửi tặng Haha dịp " + (meta.shortName || "yêu thương") + ".";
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
    if (festiveAudio && typeof festiveAudio.switchToSeasonMusic === "function") {
      festiveAudio.switchToSeasonMusic(season, !announce);
    }
    try {
      window.dispatchEvent(new CustomEvent("haha:theme-changed"));
    } catch (e) {}
    if (announce) {
      // 1. Đóng ngay hộp nhạc & mọi bảng đang mở, đưa toàn bộ vị trí các mục về ban đầu & cuộn lên Bìa thư chủ đề mới!
      ["playlist-modal", "toc-drawer", "weather-drawer", "gemini-modal", "badge-modal", "candle-modal", "hero-cover-sheet", "story-modal", "lightbox"].forEach(function (id) {
        const node = document.getElementById(id);
        if (node && !node.hidden) {
          node.classList.remove("is-open");
          node.hidden = true;
        }
      });
      document.body.classList.remove("no-scroll");
      ["toc-toggle", "playlist-toggle", "weather-edge-tab", "gemini-toggle"].forEach(function (id) {
        const b = document.getElementById(id);
        if (b) b.setAttribute("aria-expanded", "false");
      });
      if (Array.isArray(window.__hahaResetHandlers)) {
        window.__hahaResetHandlers.forEach(function (fn) {
          try { fn(); } catch (e) {}
        });
      }
      try {
        window.scrollTo({ top: 0, behavior: "auto" });
      } catch (e) {}
      if (typeof window.__setActiveTocSection === "function") {
        window.__setActiveTocSection("hero");
      }

      requestAnimationFrame(function () {
        snowField.flurry(2200, isCompactMobile() ? 14 : 26);
        playSeasonalIntroShower(season, true);
      });
      festiveAudio.playSparkle();
      magicToast.show("Đã chuyển sang chủ đề: " + meta.name, 2600);
      try {
        window.dispatchEvent(new CustomEvent("haha:collect-discover", { detail: { kind: "theme", season: season } }));
      } catch (e) {}
      if (typeof window.__hahaCheckSpotlightsNow === "function") {
        setTimeout(window.__hahaCheckSpotlightsNow, 650);
      }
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
        liveBadge.textContent = "● " + PHASE_LABELS[phase] + " · Âm Dương";
      }
    }

    updateDaytimePhase();
    setInterval(updateDaytimePhase, 5 * 60 * 1000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) updateDaytimePhase();
    });
  }

  /* --------------------------------------------------------------------------
     HỆ THỐNG ẨN/HIỆN 3 NẤC THÔNG MINH CHO CÁC TAB ICON NGOÀI:
     - Nấc 1 (100%): Khi chạm trực tiếp vào nút icon/tab -> sáng rõ 100%
     - Nấc 2 (40%):  Sau 5s không bấm icon (hoặc khi chạm/vuốt màn hình ngoài lúc đang ẩn 0%) -> hiện dịu 40%
     - Nấc 3 (0%):   Đứng yên không chạm màn hình thêm 5s nữa -> mờ dần xuống 0% ngắm toàn cảnh!
     -------------------------------------------------------------------------- */
  function initChromeAutoDim() {
    const CHROME_SELECTOR =
      ".toc-toggle, .account-toggle, .gemini-toggle, .chapter-whisper-pill, .weather-edge-tab, .back-to-top-fab, .hint-ticker, .playlist-toggle, .sound-toggle";
    const DIM_MS = 5000;
    const HIDE_MS = 5000;
    let dimTimer = null;
    let hideTimer = null;

    function clearAllTimers() {
      clearTimeout(dimTimer);
      clearTimeout(hideTimer);
      dimTimer = null;
      hideTimer = null;
    }

    function armHideTimer() {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () {
        hideTimer = null;
        if (!document.body.classList.contains("no-scroll") && document.body.classList.contains("is-chrome-dimmed")) {
          document.body.classList.add("is-chrome-hidden");
        }
      }, HIDE_MS);
    }

    function enterDim40() {
      clearTimeout(dimTimer);
      dimTimer = null;
      if (document.body.classList.contains("no-scroll")) return;
      document.body.classList.add("is-chrome-dimmed");
      document.body.classList.remove("is-chrome-hidden");
      armHideTimer();
    }

    function armDimTimer() {
      if (dimTimer || document.body.classList.contains("is-chrome-dimmed")) return;
      dimTimer = setTimeout(function () {
        dimTimer = null;
        enterDim40();
      }, DIM_MS);
    }

    function wakeChromeFull100() {
      clearAllTimers();
      document.body.classList.remove("is-chrome-dimmed", "is-chrome-hidden");
      armDimTimer();
    }

    function onScreenActivity(wakeFromHiddenToFull) {
      if (document.body.classList.contains("no-scroll")) return;
      if (document.body.classList.contains("is-chrome-hidden")) {
        if (wakeFromHiddenToFull) {
          wakeChromeFull100();
        } else {
          enterDim40();
        }
      } else if (document.body.classList.contains("is-chrome-dimmed")) {
        armHideTimer();
      } else {
        armDimTimer();
      }
    }

    window.addEventListener("scroll", function () { onScreenActivity(false); }, { passive: true });
    // Khi nút đang sáng hoặc đang mờ (is-chrome-dimmed): KHÔNG sửa class body trong touchstart/pointerdown
    // để cú chạm đầu tiên đi thẳng vào click mở mục ngay lập tức!
    ["click", "focusin"].forEach(function (evtName) {
      document.addEventListener(
        evtName,
        function (ev) {
          if (ev.target && typeof ev.target.closest === "function" && ev.target.closest(CHROME_SELECTOR)) {
            wakeChromeFull100();
          }
        },
        { passive: true }
      );
    });
    // Chỉ dùng duy nhất pointerdown (tránh bắn lặp 2 lần cùng touchstart trên iPhone)
    document.addEventListener(
      "pointerdown",
      function (ev) {
        if (document.body.classList.contains("is-chrome-hidden")) {
          onScreenActivity(true);
          return;
        }
        if (!(ev.target && typeof ev.target.closest === "function" && ev.target.closest(CHROME_SELECTOR))) {
          onScreenActivity(false);
        }
      },
      { passive: true }
    );

    // Nhịp tỏa sáng + rung nhẹ + zoom nhấn 1.7s mỗi 8.5s cho nút Nhạc & Chủ đề (100% GPU transform/opacity -> mượt 60fps!)
    const plBtn = document.getElementById("playlist-toggle");
    if (plBtn && !prefersReducedMotion) {
      setInterval(function () {
        if (document.hidden || document.body.classList.contains("is-chrome-hidden") || document.body.classList.contains("no-scroll")) return;
        plBtn.classList.remove("is-shimmer-pulse");
        void plBtn.offsetWidth;
        plBtn.classList.add("is-shimmer-pulse");
        setTimeout(function () { plBtn.classList.remove("is-shimmer-pulse"); }, 1800);
      }, 8500);
    }

    setTimeout(armDimTimer, 1800);
  }

  function initSeasonSwitcher() {
    const selectEl = document.getElementById("season-select");
    const newcomerHint = document.getElementById("playlist-newcomer-hint");
    const playlistToggleBtn = document.getElementById("playlist-toggle");

    applySeasonAtmosphere("auto", false);

    if (selectEl) {
      selectEl.addEventListener("change", function () {
        const mode = selectEl.value || "auto";
        hapticTap(10);
        applySeasonAtmosphere(mode, true);
      });
    }

    // Hiện gợi ý tinh tế 1 lần cho người mới để dễ nhận ra bộ chủ đề lễ hội đặc sắc!
    if (newcomerHint && playlistToggleBtn) {
      let seen = false;
      try { seen = sessionStorage.getItem("haha_seen_theme_hint") === "1"; } catch (e) {}
      if (!seen) {
        setTimeout(function () {
          if (document.body.classList.contains("no-scroll")) return;
          newcomerHint.hidden = false;
          setTimeout(function () { newcomerHint.hidden = true; }, 6500);
        }, 2800);
      }
      newcomerHint.addEventListener("click", function () {
        newcomerHint.hidden = true;
        try { sessionStorage.setItem("haha_seen_theme_hint", "1"); } catch (e) {}
        playlistToggleBtn.click();
      });
      playlistToggleBtn.addEventListener("click", function () {
        newcomerHint.hidden = true;
        try { sessionStorage.setItem("haha_seen_theme_hint", "1"); } catch (e) {}
      });
    }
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
        "28/6": { icon: "👨‍👩‍👦", name: "Ngày Gia đình Việt Nam (28/6)", priority: 84 },
        "27/7": { icon: "🕯️", name: "Ngày Thương binh Liệt sĩ (27/7)", priority: 84 },
        "2/9": { icon: "🇻🇳", name: "Quốc Khánh Việt Nam (2/9)", priority: 92 },
        "20/10": { icon: "💐", name: "Ngày Phụ nữ Việt Nam (20/10)", priority: 86 },
        "31/10": { icon: "🎃", name: "Lễ hội Halloween (31/10)", priority: 80 },
        "20/11": { icon: "📚", name: "Ngày Nhà giáo Việt Nam (20/11)", priority: 86 },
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
          selectForecastDay(idx, true);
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

    function resetWeatherDrawerToTop() {
      selectedDayIdx = 0;
      if (forecastDays.length) selectForecastDay(0, false);
      const scrollBox = drawer.querySelector(".weather-drawer-scroll");
      const panelBox = drawer.querySelector(".weather-drawer-panel");
      if (scrollBox) scrollBox.scrollTop = 0;
      if (panelBox) panelBox.scrollTop = 0;
      if (stripEl) stripEl.scrollLeft = 0;
    }

    function openDrawer() {
      if (drawerCloseTimer) { clearTimeout(drawerCloseTimer); drawerCloseTimer = null; }
      edgeTab.classList.remove("is-showing-weather");
      drawer.hidden = false;
      edgeTab.setAttribute("aria-expanded", "true");
      document.body.classList.add("no-scroll");
      resetWeatherDrawerToTop();
      updateClockAndPeek();
      requestAnimationFrame(function () {
        drawer.classList.add("is-open");
        resetWeatherDrawerToTop();
      });
      setTimeout(resetWeatherDrawerToTop, 45);
      festiveAudio.playSparkle();
    }

    function closeDrawer() {
      if (drawer.hidden) return;
      drawer.classList.remove("is-open");
      edgeTab.setAttribute("aria-expanded", "false");
      document.body.classList.remove("no-scroll");
      drawerCloseTimer = setTimeout(function () {
        resetWeatherDrawerToTop();
        drawer.hidden = true;
      }, 320);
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

    // Đăng ký reset bảng Thời tiết về đầu trang & Ngày hôm nay mỗi khi đổi sang chủ đề mới!
    window.__hahaResetHandlers = window.__hahaResetHandlers || [];
    window.__hahaResetHandlers.push(function () {
      const scrollBody = drawer ? drawer.querySelector(".weather-drawer-scroll") : null;
      if (scrollBody) scrollBody.scrollTop = 0;
      if (stripEl) stripEl.scrollLeft = 0;
      selectForecastDay(0, false);
    });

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
    function syncWhisperDynamicLabels() {
      const s = resolveSeasonName(activeSeasonMode);
      if (typeof window.__getSeasonalTocPuzzleMeta === "function") {
        const pm = window.__getSeasonalTocPuzzleMeta(s);
        labelById.puzzle = pm.icon + " " + pm.label;
      }
      labelById.wishes = "🎁 Quà lễ hội & Lời chúc";
    }
    syncWhisperDynamicLabels();
    window.addEventListener("haha:theme-changed", syncWhisperDynamicLabels);
    let shown = false;

    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          if (typeof window.__setActiveTocSection === "function") {
            window.__setActiveTocSection(entry.target.id);
          }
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
     NGƯỜI BẠN AI TRONG NHÀ HAHA (14 NHÂN VẬT THÂN THUỘC BIẾN HÓA THEO 14 DỊP LỄ)
     (Tiên Tuyết Bông · Bé Bắp cùng tuổi Haha · Học Sinh Minh Thư · Thỏ Ngọc Mochi...)
     -------------------------------------------------------------------------- */
  function initGeminiAssistant() {
    const toggleBtn = document.getElementById("gemini-toggle");
    const modal = document.getElementById("gemini-modal");
    const closeBtn = document.getElementById("gemini-close");
    const settingsBtn = document.getElementById("gemini-settings-btn");
    const settingsBox = document.getElementById("gemini-settings-box");
    const keyInput = document.getElementById("gemini-key-input");
    const keySaveBtn = document.getElementById("gemini-key-save");
    const avatarEl = document.getElementById("gemini-avatar");
    const titleEl = document.getElementById("gemini-modal-title");
    const statusPill = document.getElementById("gemini-status-pill");
    const messagesEl = document.getElementById("gemini-messages");
    const suggestionsEl = document.getElementById("gemini-suggestions");
    const formEl = document.getElementById("gemini-form");
    const inputEl = document.getElementById("gemini-input");
    const micBtn = document.getElementById("gemini-mic");
    if (!toggleBtn || !modal || !messagesEl || !formEl || !inputEl) return;

    const SEASON_AI_FRIENDS = {
      winter: {
        name: "Tiên Tuyết Bông",
        shortName: "Tiên Bông",
        avatar: "🧚",
        role: "Tiên nhỏ gác cây thông nhà Haha",
        pronoun: "em / Tiên Bông",
        greeting:
          "✨ Chào cả nhà iu! Em là Tiên Tuyết Bông — vị tiên nhỏ gác cây thông Noel của nhà bé {baby} ({days} ngày tuổi) đây ạ! Mùa Giáng Sinh ấm áp rồi, ông bà và bố mẹ cứ hỏi Tiên Bông mọi chuyện về Haha hay bất cứ điều gì ngoài đời sống nhé ♥",
      },
      newyear: {
        name: "Bé Pháo Hoa Tí Hon",
        shortName: "Tí Hon",
        avatar: "🎆",
        role: "Sứ giả năm mới nhà Haha",
        pronoun: "con / Tí Hon",
        greeting:
          "🎆 Chúc mừng năm mới cả nhà! Con là Bé Pháo Hoa Tí Hon — người bạn nhỏ mang lộc khởi đầu bên nhà bé {baby} ({days} ngày tuổi) nè! Ông bà muốn hỏi chuyện gì về Haha hay năm mới cứ nhắn Tí Hon nhé ✨",
      },
      spring: {
        name: "Lân Con Đậu Đỏ",
        shortName: "Đậu Đỏ",
        avatar: "🦁",
        role: "Bạn nhỏ múa lân xông đất nhà Haha",
        pronoun: "con / Đậu Đỏ",
        greeting:
          "🏮 Chúc mừng năm mới an khang ạ! Con là Lân Con Đậu Đỏ — bạn nhỏ hay qua múa lân xông đất chơi cùng bé {baby} ({days} ngày tuổi) đây ạ! Ông bà và bố mẹ cứ hỏi Đậu Đỏ mọi thứ về Haha hay ngày Tết nhé 🧧",
      },
      womensday: {
        name: "Tiên Hoa Hồng Chi",
        shortName: "Hồng Chi",
        avatar: "🌹",
        role: "Người bạn kết hoa 8/3 nhà Haha",
        pronoun: "em / Hồng Chi",
        greeting:
          "💐 Mừng ngày 8/3 rạng rỡ! Em là Tiên Hoa Hồng Chi — người bạn chuyên kết hoa thơm tặng bà, mẹ và trông bé {baby} ({days} ngày tuổi) ạ! Cả nhà cần hỏi gì về bé hay cuộc sống cứ nhắn Hồng Chi nha 🌷",
      },
      hungkings: {
        name: "Cậu Bé Lạc An",
        shortName: "Lạc An",
        avatar: "🥁",
        role: "Bạn nhỏ giữ trống đồng kể chuyện cội nguồn",
        pronoun: "con / Lạc An",
        greeting:
          "🏛️ Con chào ông bà và bố mẹ ạ! Con là Cậu Bé Lạc An — người bạn nhỏ mê kể chuyện cội nguồn Lạc Hồng bên bé {baby} ({days} ngày tuổi) đây ạ! Cả nhà muốn hỏi về Haha, lịch sử hay đời sống cứ gọi Lạc An nhé 🥁",
      },
      liberation: {
        name: "Bồ Câu Bình Minh",
        shortName: "Bình Minh",
        avatar: "🕊️",
        role: "Chú bồ câu hòa bình nhà Haha",
        pronoun: "em / Bình Minh",
        greeting:
          "🇻🇳 Chào đại gia đình ngày Đại Lễ 30/4 – 1/5! Em là Bồ Câu Bình Minh — người bạn tung cánh hòa bình bên bé {baby} ({days} ngày tuổi) đây ạ! Cả nhà cần hỏi gì về trang web, bé Haha hay kiến thức bên ngoài cứ nhắn Bình Minh nha ★",
      },
      summer: {
        name: "Bé Bắp · Bạn Cùng Tuổi Haha",
        shortName: "Bé Bắp",
        avatar: "👶",
        role: "Bạn hàng xóm đáng yêu cùng tuổi Haha",
        pronoun: "con / Bé Bắp",
        greeting:
          "☀️ Hi hi con chào ông bà, cô chú ạ! Con là Bé Bắp — bạn hàng xóm đáng yêu cùng tuổi với bạn {baby} ({days} ngày tuổi) nè! Hai đứa tụi con hay bi bô lắm, cả nhà muốn hỏi gì về bạn Haha hay chuyện gì vui cứ nhắn Bé Bắp nha 🍼",
      },
      gratitude: {
        name: "Bé Sen Trắng An Nhiên",
        shortName: "An Nhiên",
        avatar: "🪷",
        role: "Người bạn giữ nến bình an nhà Haha",
        pronoun: "con / An Nhiên",
        greeting:
          "🪷 Con kính chào ông bà và gia đình! Con là Bé Sen Trắng An Nhiên — người bạn nhỏ dịu dàng giữ bình an cho nhà bé {baby} ({days} ngày tuổi) ạ. Cả nhà cần hỏi thăm hay tìm hiểu điều gì cứ nhắn An Nhiên nhé ♥",
      },
      national: {
        name: "Bé Sao Vàng Minh Khôi",
        shortName: "Minh Khôi",
        avatar: "⭐",
        role: "Bạn nhỏ rước cờ 2/9 cùng Haha",
        pronoun: "con / Minh Khôi",
        greeting:
          "🇻🇳 Chào cả nhà mừng Tết Độc Lập 2/9! Con là Bé Sao Vàng Minh Khôi — người bạn nhỏ rước cờ hoa bên bé {baby} ({days} ngày tuổi) đây ạ! Ông bà và bố mẹ muốn hỏi bất cứ chuyện gì cứ nhắn Minh Khôi nha ★",
      },
      autumn: {
        name: "Thỏ Ngọc Mochi",
        shortName: "Mochi",
        avatar: "🐰",
        role: "Chú thỏ nhỏ rước đèn trên cung trăng",
        pronoun: "em / Mochi",
        greeting:
          "🌕 Trung Thu vui vẻ ạ! Em là Thỏ Ngọc Mochi — từ cung trăng ghé xuống rước đèn phá cỗ cùng bé {baby} ({days} ngày tuổi) đây ạ! Ông bà muốn hỏi về Haha, lịch trăng rằm hay kể chuyện cổ tích cứ nhắn Mochi nhé 🏮",
      },
      vnwomen: {
        name: "Cô Bé Thảo Vy",
        shortName: "Thảo Vy",
        avatar: "🌷",
        role: "Người bạn nhỏ tặng hoa 20/10 nhà Haha",
        pronoun: "con / Thảo Vy",
        greeting:
          "🌹 Mừng ngày 20/10 thật dịu dàng! Con là Cô Bé Thảo Vy — người bạn nhỏ thân thiết hay qua phụ bà, phụ mẹ chăm bé {baby} ({days} ngày tuổi) ạ! Cả nhà muốn hỏi gì về Haha hay lời chúc 20/10 cứ nhắn Thảo Vy nhé 💖",
      },
      halloween: {
        name: "Bé Ma Kẹo Bông Boo",
        shortName: "Bé Boo",
        avatar: "👻",
        role: "Chú ma nhỏ đáng yêu phát kẹo nhà Haha",
        pronoun: "em / Bé Boo",
        greeting:
          "🎃 Hù… mà không sợ đâu nha! Em là Bé Ma Kẹo Bông Boo — người bạn nhỏ siêu hiền chuyên phát kẹo ngọt cho bé {baby} ({days} ngày tuổi) đây ạ! Cả nhà cần hỏi gì về Haha hay chuyện thú vị cứ nhắn Bé Boo nhé 🍬",
      },
      teachersday: {
        name: "Học Sinh Nhỏ Minh Thư",
        shortName: "Minh Thư",
        avatar: "🎒",
        role: "Cô học trò nhỏ ngoan hiền nhà Haha",
        pronoun: "con / Minh Thư",
        greeting:
          "📖 Con kính chào thầy cô, ông bà và bố mẹ ạ! Con là Học Sinh Nhỏ Minh Thư — cô học trò nhỏ chăm chỉ hay qua đọc sách kể chuyện cho bé {baby} ({days} ngày tuổi) nghe đây ạ! Cả nhà hỏi gì con cũng trả lời hết mình nhé 🌻",
      },
      culture: {
        name: "Nghệ Nhân Nhí Nam Phong",
        shortName: "Nam Phong",
        avatar: "🏛️",
        role: "Người bạn nhỏ giữ di sản nhà Haha",
        pronoun: "con / Nam Phong",
        greeting:
          "🥁 Con kính chào đại gia đình! Con là Nghệ Nhân Nhí Nam Phong — người bạn nhỏ lưu giữ ký ức và nét đẹp văn hóa cho bé {baby} ({days} ngày tuổi) ạ! Cả nhà muốn hỏi về Haha, văn hóa hay đời sống cứ nhắn Nam Phong nhé ✦",
      },
    };

    function getActiveFriend() {
      const season = resolveSeasonName(activeSeasonMode);
      return SEASON_AI_FRIENDS[season] || SEASON_AI_FRIENDS.winter;
    }

    const KEY_STORAGE = "haha_gemini_api_key_v1";
    const chatHistory = [];
    let isSending = false;
    let lastFriendSeason = "";
    let pendingFriendHandoff = false;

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
      const friend = getActiveFriend();
      if (avatarEl) avatarEl.textContent = friend.avatar;
      if (titleEl) titleEl.textContent = friend.name;
      toggleBtn.setAttribute("aria-label", "Trò chuyện cùng " + friend.name);
      toggleBtn.title = "Trò chuyện cùng " + friend.name + " (" + friend.role + ")";
      inputEl.placeholder = "Nhắn hỏi " + friend.shortName + " về Haha hoặc bất cứ điều gì...";
      if (statusPill) {
        const api = getApiConfig();
        if (api.proxyUrl || api.apiKey) {
          statusPill.textContent = "● " + friend.role + " · Gemini API riêng";
        } else {
          statusPill.textContent = "● " + friend.role + " · Hỏi đáp mọi chủ đề ✦";
        }
      }
      document.querySelectorAll(".inline-gemini-btn").forEach(function (b) {
        const base = b.dataset.baseTopicLabel || "về mục này";
        b.title = "Hỏi " + friend.shortName + " " + base;
        b.setAttribute("aria-label", "Hỏi " + friend.shortName + " " + base);
      });
    }

    function buildFriendWelcomeText() {
      const friend = getActiveFriend();
      const ctx = buildSiteContextSnapshot();
      return (
        friend.greeting
          .replace("{baby}", ctx.babyName)
          .replace("{days}", String(ctx.daysTogether)) +
        "\nCả nhà bấm nhanh 2 hàng gợi ý bên dưới hoặc gõ bất kỳ câu hỏi nào nhé!"
      );
    }

    async function askWikipediaVietnam(question) {
      const cleaned = question
        .replace(/^(cho hỏi|hỏi|giải thích|tìm hiểu|là gì|cho biết|nói về|kể về)\s+/i, "")
        .replace(/[?!.,]+$/g, "")
        .trim();
      if (!cleaned || cleaned.length < 2) return null;
      try {
        const searchUrl =
          "https://vi.wikipedia.org/w/api.php?action=query&list=search&srsearch=" +
          encodeURIComponent(cleaned) +
          "&srlimit=1&utf8=1&format=json&origin=*";
        const sRes = await fetch(searchUrl);
        if (!sRes.ok) return null;
        const sData = await sRes.json();
        const hit = sData && sData.query && sData.query.search && sData.query.search[0];
        if (!hit || !hit.title) return null;
        const sumUrl = "https://vi.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(hit.title);
        const r2 = await fetch(sumUrl);
        if (!r2.ok) return null;
        const d2 = await r2.json();
        if (d2 && d2.extract) {
          const excerpt = d2.extract.length > 480 ? d2.extract.slice(0, 475).trim() + "…" : d2.extract;
          return "📚 " + hit.title + ":\n" + excerpt + "\n\n✦ Cả nhà có thể hỏi thêm bất kỳ điều gì về bé Haha hay đời sống nhé ♥";
        }
      } catch (e) {}
      return null;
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
          "2. Chọn 14 dịp lễ Việt Nam & thế giới (Giáng Sinh, Tết, 8/3, 10/3, 30/4, 1/6, 27/7, 2/9, Trung Thu, 20/10, Halloween, 20/11, 23/11...) — toàn bộ màu sắc, nhạc, ảnh bìa Ghibli AI, lá thư, người bạn trong nhà và hiệu ứng sẽ tự đổi đồng bộ!\n" +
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
      if (/story|tin 24|24h|đăng tin|góp ảnh|tải ảnh|lời chúc|bình luận|thả tim|cảm xúc|tạo thiệp/.test(q)) {
        if (/viết.*lời chúc|gợi ý.*lời chúc|tặng lời chúc/.test(q)) {
          return (
            "💌 Mình gợi ý vài lời chúc thật ấm áp gửi bé Haha (cả nhà chọn 1 câu rồi dán vào mục Lời chúc nhé!):\n" +
            "1. “Chúc chàng trai nhỏ Haha của cả nhà hay ăn chóng lớn, ngủ ngoan giấc sâu và luôn cười tít mắt mang niềm vui đến cho ông bà, bố mẹ mỗi ngày nhé! ♥”\n" +
            "2. “Chúc thiên thần Phạm Nhật Duy mỗi tháng thêm cứng cáp, bình an, khỏe mạnh và luôn rạng rỡ năng lượng tích cực như cái tên Haha của con!”\n" +
            "3. “Ông bà gửi tới cháu yêu mười cái thơm má thật kêu — mong con một đời an nhiên, ngoan ngoãn và hạnh phúc!”"
          );
        }
        return (
          "📸 Cả nhà có thể lưu và chia sẻ kỷ niệm cực tiện:\n" +
          "• Story 24h kiểu MXH: Chạm trực tiếp vào Ảnh bìa đầu trang -> chọn “Xem Story trong ngày” hoặc “Đăng Story mới” (ảnh tự động biến mất sau đúng 24 giờ!).\n" +
          "• Xem & tải ảnh: Chạm vào bất kỳ bức ảnh nào để xem lớn, đọc “Haha thì thầm”, thả cảm xúc theo mùa lễ hội, tải về máy hoặc bấm “Tạo thiệp” gửi Zalo.\n" +
          "• Góp ảnh & lời chúc: Dùng nút “+ Góp ảnh” cuối mỗi tháng hoặc kéo xuống mục “Lời chúc của gia đình”!"
        );
      }
      if (/kể chuyện|ru ngủ|truyện|cổ tích/.test(q)) {
        return (
          "📖 Câu chuyện ru ngủ dịu dàng dành tặng bé Haha:\n" +
          "“Ngày xửa ngày xưa, trên đám mây bông mềm mại có một ngôi sao nhỏ tên là Haha. Mỗi tối khi ông trăng tròn mỉm cười, ngôi sao Haha lại gửi xuống trần gian những tia sáng ấm áp khiến bố mẹ và ông bà ai cũng thấy bình yên. Hôm nay ngôi sao nhỏ đã chơi ngoan cả ngày rồi, giờ thì khép đôi mắt tròn xoe lại, ôm giấc mơ ngọt lịm cùng làn gió êm và ngủ thật ngon nhé Haha ơi… 🌙✨”"
        );
      }
      if (/ăn dặm|6 tháng|6m|chuẩn bị ăn/.test(q)) {
        return (
          "🥗 Chuẩn bị cho bé Haha bước sang mốc 6 tháng ăn dặm thật nhẹ nhàng:\n" +
          "• Dấu hiệu sẵn sàng: Bé giữ cổ vững, ngồi có tựa tốt, hứng thú nhìn người lớn ăn và hết phản xạ đẩy lưỡi.\n" +
          "• Đồ dùng cơ bản: Ghế ăn dặm có đai an toàn, yếm máng silicon mềm, thìa silicon đầu nhỏ và khay trữ đông.\n" +
          "• Nguyên tắc vàng: Bắt đầu từ loãng đến đặc, ít đến nhiều (1–2 thìa bột/cháo rây tỉ lệ 1:10 hoặc rau củ hấp nghiền), không nêm muối/đường dưới 1 tuổi và giữ sữa vẫn là nguồn dinh dưỡng chính nhé!"
        );
      }
      if (/tăng cân|cân nặng|bú đều|biếng bú|cữ sữa|chuẩn who/.test(q)) {
        return (
          "⚖️ Gợi ý theo dõi cân nặng & dinh dưỡng bé 5–6 tháng tuổi (giai đoạn bé Haha):\n" +
          "• Theo chuẩn tham khảo WHO bé trai 5 tháng: khoảng 7.5 kg (tăng gấp đôi cân nặng sơ sinh là mốc phát triển rất đẹp!). Từ 4–6 tháng bé tăng trung bình ~450–600g/tháng.\n" +
          "• Cữ sữa lý tưởng: 5–6 cữ/ngày (tổng ~750–900 ml/ngày tùy nhu cầu từng bé), chú ý dấu hiệu đủ sữa là tã ướt đều 6+ chiếc/ngày và bé vui vẻ, nhanh nhẹn.\n" +
          "• Mẹo giúp bé bú đều: cho bé bú trong không gian yên tĩnh, bế cao đầu nhẹ sau bú để vỗ ợ hơi, không ép bé khi con đã quay đầu từ chối nhé! ♥"
        );
      }
      if (/chiều cao|vitamin d|d3|tắm nắng|cao lớn|xương/.test(q)) {
        return (
          "📏 Bí quyết hỗ trợ bé phát triển chiều cao tối ưu giai đoạn 5–12 tháng:\n" +
          "• Chuẩn WHO bé trai 5 tháng dài khoảng ~65.9 cm (tăng trung bình ~15–16 cm kể từ sơ sinh!).\n" +
          "• Giấc ngủ sâu cực kỳ quan trọng: hormone tăng trưởng (GH) tiết ra mạnh nhất từ 22h–2h sáng khi bé ngủ sâu, nên duy trì giờ đi ngủ sớm (~20h–20h30).\n" +
          "• Bổ sung Vitamin D3 (400 IU/ngày theo hướng dẫn bác sĩ nhi), kết hợp massage tay chân nhẹ nhàng và vận động nằm sấp/tập lẫy mỗi ngày giúp xương khớp cứng cáp nhé!"
        );
      }
      if (/mọc răng|tập ngồi|biết lẫy|tập trườn|cột mốc|lần đầu/.test(q)) {
        return (
          "🏅 Những cột mốc đáng yêu sắp tới của bé Haha (giai đoạn 5–9 tháng):\n" +
          "• Tháng 5–6: Lẫy thuần thục hai chiều, đẩy ngực cao bằng tay, cười thành tiếng giòn tan, biết đưa đồ chơi sang tay kia và có thể nhú chiếc răng sữa đầu tiên (nướu hơi sưng, chảy dãi nhiều).\n" +
          "• Tháng 6–7: Tập ngồi vững có tựa rồi tự ngồi, bắt đầu hành trình ăn dặm đầu đời và phát âm bi bô “ba-ba, ma-ma”.\n" +
          "• Tháng 8–9: Tập trườn, bò khám phá quanh nhà và hiểu tên gọi “Haha” khi ông bà gọi! ♥"
        );
      }
      if (/ngủ sâu|ngủ đêm|giật mình|nhịp sinh hoạt|ngủ ngày|lịch ngủ/.test(q)) {
        return (
          "🌙 Gợi ý nhịp sinh hoạt & giấc ngủ êm ái cho bé 5–6 tháng:\n" +
          "• Tổng thời lượng ngủ: ~14–15 giờ/ngày, gồm 1 giấc đêm dài (10–11 giờ) và 3 giấc ngày (mỗi giấc 45 phút – 1.5 giờ).\n" +
          "• Thời gian thức giữa các giấc (wake window): khoảng 2 – 2.5 giờ; cho bé đi ngủ ngay khi thấy dấu hiệu buồn ngủ sớm (dụi mắt, ngáp, nhìn xa xăm).\n" +
          "• Trình tự trước khi ngủ đêm: tắm ấm -> massage nhẹ -> mặc đồ thoáng -> đọc truyện/hát ru dịu êm -> tắt đèn dịu để tạo phản xạ ngủ sâu!"
        );
      }
      if (/trò chơi|tummy time|nằm sấp|giác quan|nói chuyện với bé/.test(q)) {
        return (
          "🧸 Các trò chơi tương tác giúp bé 5–6 tháng thông minh & vui vẻ mỗi ngày:\n" +
          "• Ú òa (Peek-a-boo): Giúp bé học khái niệm “vật thể vẫn tồn tại” và cười khúc khích không ngừng.\n" +
          "• Soi gương cùng con: Cho bé ngắm mình trong gương an toàn, chỉ mắt–mũi–miệng và gọi tên “Haha”.\n" +
          "• Đọc sách vải / sột soạt & đặt đồ chơi nhiều màu trước mặt lúc nằm sấp để kích thích thị giác, thính giác và cơ cổ – lưng!"
        );
      }
      if (/chăm bé|5.*6 tháng|chơi cùng bé|vận động|giấc ngủ/.test(q)) {
        return (
          "🍼 Gợi ý chăm sóc & chơi cùng bé 5–6 tháng tuổi (giai đoạn siêu đáng yêu của Haha!):\n" +
          "• Vận động: Tăng thời gian nằm sấp (tummy time) trên thảm êm, đặt đồ chơi nhiều màu sắc phía trước để khuyến khích con lẫy, với tay và tập trườn.\n" +
          "• Giao tiếp: Trò chuyện, hát ru, chơi ú òa và đáp lại mỗi khi con bi bô — bé rất thích ngắm biểu cảm gương mặt của ông bà, bố mẹ.\n" +
          "• Giấc ngủ: Tổng khoảng 14–15 giờ/ngày, giữ phòng mát thoáng (24–26°C) và ánh sáng dịu vào buổi tối."
        );
      }
      if (/ra ngoài|đi chơi|dạo chơi/.test(q)) {
        const tipEl = document.getElementById("weather-baby-tip");
        const tipText = tipEl ? tipEl.textContent : "";
        return (
          "🌤️ Kiểm tra thời tiết cho Haha ra ngoài dạo chơi hôm nay:\n" +
          "• Hiện tại: " + (ctx.weatherSummary.trim() || "Đang cập nhật thời tiết") + "\n" +
          (tipText ? "• " + tipText + "\n" : "") +
          "• Khung giờ đẹp nhất cho bé tắm nắng/dạo mát là sáng sớm (7h–9h) hoặc chiều dịu (16h–17h30), nhớ che gió và mang khăn sữa dự phòng nhé!"
        );
      }
      if (/bí mật|tính năng|mẹo|hướng dẫn|dùng|làm gì|ghibli|chiếu|hộp quà|nến|quẻ/.test(q)) {
        return (
          "✨ Những điều thú vị trên trang kỷ niệm nhà Haha:\n" +
          "• Ảnh bìa đầu tiên tích hợp Story 24h + tự biến hóa sang phong cách hoạt hình Ghibli AI theo từng dịp lễ (chạm vào để chọn Xem Story hoặc Xem 2 ảnh bìa!).\n" +
          "• Chạm 5 lần liên tiếp vào chữ HAHA đầu trang -> Mưa sticker mặt Haha + tiếng cười giòn tan!\n" +
          "• Nhấn đúp bất kỳ đâu trên màn hình -> Pháo bông & hiệu ứng lễ hội.\n" +
          "• Chạm nút ▶ Chiếu khi xem ảnh -> Trình chiếu toàn màn hình điện ảnh Ken Burns.\n" +
          "• Còn có Rút quẻ năng lượng cào nhũ vàng, Ghép ảnh 3x3, Mở Hộp Quà 3D và Thổi nến qua micro điện thoại nữa đó!"
        );
      }
      // Tính toán nhanh cơ bản (vd: 125 * 4, 2027 - 2026)
      const mathMatch = question.replace(/×/g, "*").replace(/÷/g, "/").match(/^\s*([0-9]+(?:\.[0-9]+)?)\s*([+\-*/])\s*([0-9]+(?:\.[0-9]+)?)\s*=?\s*$/);
      if (mathMatch) {
        const a = parseFloat(mathMatch[1]);
        const op = mathMatch[2];
        const b = parseFloat(mathMatch[3]);
        const res = op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : b !== 0 ? a / b : "không chia được cho 0";
        return "🧮 Kết quả là: " + (typeof res === "number" ? Number(res.toFixed(4)) : res) + " ạ!";
      }
      return null;
    }

    function buildGeminiSystemInstruction() {
      const ctx = buildSiteContextSnapshot();
      const friend = getActiveFriend();
      return (
        "Bạn là một trợ lý AI thông minh, toàn năng như Google Gemini, đang hóa thân thành một người bạn thân thuộc trong gia đình bé " +
        ctx.babyName +
        ": tên bạn là \"" +
        friend.name +
        "\" (" +
        friend.role +
        "). QUY TẮC BẮT BUỘC: Luôn trả lời bằng tiếng Việt tự nhiên, chính xác, hữu ích và LUÔN xưng hô đúng chủ ngữ \"" +
        friend.pronoun +
        "\" với ông bà, bố mẹ và cả nhà trong MỌI câu trả lời (kể cả khi trả lời câu hỏi kiến thức ngoài đời). " +
        "Thông tin thời gian thực của nhà Haha (dùng khi câu hỏi liên quan đến bé Haha hoặc trang web): bé sinh ngày " +
        ctx.birthDate +
        ", hiện " +
        ctx.daysTogether +
        " ngày tuổi (" +
        ctx.ageLine +
        "), hôm nay " +
        ctx.todayVN +
        ", chủ đề lễ hội đang bật: " +
        ctx.seasonName +
        ", " +
        ctx.lunarText +
        ", thời tiết: " +
        ctx.weatherSummary +
        ". " +
        "Trang web nhà Haha có các tính năng: ảnh bìa Ghibli AI tự chuyển sau 3s + Story 24h, hộp nhạc & 14 chủ đề lễ hội ở góc dưới phải, bảng thời tiết 10 ngày & lịch Âm Dương ở viền trái, nút mục lục ở góc trên trái, chạm 5 lần chữ HAHA, nhấn đúp bắn pháo hoa, rút quẻ năng lượng, 6 mini-game lễ hội (ghép ảnh có 3 lần xếp giúp free, lật thẻ, bắt quà, vòng quay, xếp khối Tetris, rắn săn quà), mở hộp quà 3D, thổi nến qua micro, xem ảnh lớn có nút Chiếu điện ảnh & Tạo thiệp Zalo. " +
        "Hãy trả lời tự do, chính xác và đầy đủ MỌI câu hỏi thuộc mọi lĩnh vực (khoa học, lịch sử, toán học, đời sống, chăm sóc bé, viết văn/thơ, tư vấn...) với sự ấm áp đúng tính cách của \"" +
        friend.name +
        "\"."
      );
    }

    async function askGeminiRemote(question) {
      const api = getApiConfig();
      const systemInstruction = buildGeminiSystemInstruction();

      if (api.proxyUrl) {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const tId = ctrl ? setTimeout(function () { ctrl.abort(); }, 14000) : null;
        try {
          // Dùng text/plain để gọi Google Apps Script proxy mượt 100% không bị CORS preflight trên Safari/PWA!
          const res = await fetch(api.proxyUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            signal: ctrl ? ctrl.signal : undefined,
            body: JSON.stringify({ prompt: question, systemInstruction: systemInstruction, history: chatHistory.slice(-12) }),
          });
          if (tId) clearTimeout(tId);
          if (!res.ok) throw new Error("Proxy HTTP " + res.status);
          const data = await res.json();
          if (data && data.reply) return String(data.reply).trim();
          throw new Error("Empty proxy reply");
        } catch (e) {
          if (tId) clearTimeout(tId);
          throw e;
        }
      }

      if (!api.apiKey) return null;

      const modelsToTry = [api.model || "gemini-2.5-flash"];
      if (modelsToTry.indexOf("gemini-2.0-flash") === -1) modelsToTry.push("gemini-2.0-flash");

      const contents = chatHistory.slice(-12).map(function (m) {
        return { role: m.role === "user" ? "user" : "model", parts: [{ text: m.text }] };
      });
      contents.push({ role: "user", parts: [{ text: question }] });

      for (let mIdx = 0; mIdx < modelsToTry.length; mIdx += 1) {
        const endpoint =
          "https://generativelanguage.googleapis.com/v1beta/models/" +
          encodeURIComponent(modelsToTry[mIdx]) +
          ":generateContent?key=" +
          encodeURIComponent(api.apiKey);
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const tId = ctrl ? setTimeout(function () { ctrl.abort(); }, 14000) : null;
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: ctrl ? ctrl.signal : undefined,
            body: JSON.stringify({
              system_instruction: { parts: [{ text: systemInstruction }] },
              contents: contents,
              generationConfig: { temperature: 0.7, maxOutputTokens: 640 },
            }),
          });
          if (tId) clearTimeout(tId);
          if (!res.ok) continue;
          const data = await res.json();
          const text =
            data &&
            data.candidates &&
            data.candidates[0] &&
            data.candidates[0].content &&
            data.candidates[0].content.parts &&
            data.candidates[0].content.parts.map(function (p) { return p.text || ""; }).join("").trim();
          if (text) return text;
        } catch (e) {
          if (tId) clearTimeout(tId);
        }
      }
      throw new Error("Gemini API unavailable");
    }

    async function handleQuestion(rawText) {
      const question = String(rawText || "").trim();
      if (!question || isSending) return;
      isSending = true;
      appendMessage("user", question);
      inputEl.value = "";

      const api = getApiConfig();
      const friend = getActiveFriend();
      const localMatch = answerLocally(question);
      const typingEl = appendMessage("bot", friend.avatar + " " + friend.shortName + " đang suy nghĩ...", "is-typing");

      try {
        let reply = null;

        // 1. Gọi thẳng Google Gemini chính chủ (qua Apps Script proxyUrl hoặc apiKey -> liên tục, không bao giờ bật popup Puter!)
        if (api.proxyUrl || api.apiKey) {
          try {
            reply = await askGeminiRemote(question);
          } catch (e) {}
        }

        // 2. Dự phòng thông minh tại chỗ (thông tin nhà Haha, chăm bé, thời tiết, lịch Âm, toán) luôn gắn đúng chủ ngữ nhân vật
        if (!reply && localMatch) {
          reply = friend.avatar + " " + friend.pronoun.charAt(0).toUpperCase() + friend.pronoun.slice(1) + " chia sẻ cùng cả nhà nè:\n" + localMatch;
        }

        // 3. Tra cứu Wikipedia tiếng Việt cho câu hỏi kiến thức (không đòi đăng nhập)
        if (!reply) {
          const wiki = await askWikipediaVietnam(question);
          if (wiki) {
            reply = friend.avatar + " " + friend.pronoun.charAt(0).toUpperCase() + friend.pronoun.slice(1) + " tra nhanh giúp cả nhà nhé:\n" + wiki;
          }
        }

        typingEl.remove();
        const finalReply =
          reply ||
          friend.avatar +
            " Để " +
            friend.pronoun +
            " trả lời trọn vẹn mọi câu hỏi ngoài trang web như Gemini thật không bị ngắt quãng, bố mẹ chỉ cần dán link Google Apps Script Proxy (hoặc API Key Gemini miễn phí trong nút ⚙️) là cả nhà chat thoải mái luôn nha ♥";
        appendMessage("bot", finalReply);
        chatHistory.push({ role: "user", text: question }, { role: "model", text: finalReply });
        if (typeof persistUserGeminiHistory === "function") persistUserGeminiHistory();
      } catch (err) {
        typingEl.remove();
        const fallback = localMatch
          ? friend.avatar + " " + friend.pronoun.charAt(0).toUpperCase() + friend.pronoun.slice(1) + " gửi nhanh thông tin nè:\n" + localMatch
          : friend.avatar + " Mạng đang hơi chập chờn — cả nhà thử nhắn lại cho " + friend.pronoun + " sau vài giây nha ♥";
        appendMessage("bot", fallback);
      } finally {
        isSending = false;
      }
    }

    const defaultChipsHtml = suggestionsEl ? suggestionsEl.innerHTML : "";
    const TOPIC_GUIDES = {
      weight: {
        intro:
          "⚖️ Tư vấn chuyên sâu về Cân nặng & Dinh dưỡng cho bé Haha:\n• Theo biểu đồ chuẩn tham khảo WHO bé trai 0–5 tháng: từ 3.3 kg lúc sơ sinh tăng lên ~7.5 kg ở tháng thứ 5 (+4.2 kg — hơn gấp đôi cân nặng sơ sinh!).\n• Cả nhà bấm nhanh các câu hỏi gợi ý bên dưới về tăng cân, cữ sữa hay chuẩn bị ăn dặm 6 tháng nhé ♥",
        chips: [
          { label: "⚖️ Tăng cân chuẩn 5–6 tháng", q: "Bé 5–6 tháng tăng cân bao nhiêu là đạt chuẩn WHO và mẹo giúp bé bú đều?" },
          { label: "🥗 Chuẩn bị ăn dặm 6 tháng", q: "Gợi ý chuẩn bị ăn dặm 6 tháng cho bé Haha" },
          { label: "🍼 Lượng sữa & cữ bú ngày", q: "Nhịp sinh hoạt và lượng sữa mỗi ngày cho bé 5 tháng là bao nhiêu?" },
          { label: "📏 Xem tư vấn chiều cao", q: "Bí quyết tăng chiều cao và bổ sung Vitamin D3 cho bé 5–6 tháng" },
          { label: "🏅 Mốc phát triển sắp tới", q: "Những cột mốc phát triển đáng yêu sắp tới của bé 5–9 tháng là gì?" },
          { label: "↩ Về gợi ý chung", action: "reset-chips" },
        ],
      },
      height: {
        intro:
          "📏 Tư vấn Chiều cao & Vận động cho bé Haha:\n• Theo chuẩn tham khảo WHO bé trai 0–5 tháng: bé dài từ ~49.9 cm lên ~65.9 cm (+16 cm!).\n• Giấc ngủ đêm sâu, Vitamin D3 đầy đủ và vận động tummy time mỗi ngày là 3 chìa khóa vàng giúp con cao lớn khỏe mạnh. Cả nhà chọn câu hỏi bên dưới nhé!",
        chips: [
          { label: "📏 Bí quyết tăng chiều cao & D3", q: "Bí quyết tăng chiều cao và bổ sung Vitamin D3 cho bé 5–6 tháng" },
          { label: "🌙 Giấc ngủ sâu giúp cao lớn", q: "Lịch ngủ đêm và nhịp sinh hoạt giúp bé 5 tháng ngủ sâu giấc" },
          { label: "🧸 Trò chơi vận động & lẫy", q: "Các trò chơi tương tác và nằm sấp tummy time cho bé 5–6 tháng" },
          { label: "⚖️ Hỏi về cân nặng & ăn dặm", q: "Bé 5–6 tháng tăng cân bao nhiêu là đạt chuẩn WHO?" },
          { label: "🌤️ Hôm nay tắm nắng ổn không?", q: "Thời tiết hôm nay cho bé Haha ra ngoài tắm nắng dạo chơi ổn không?" },
          { label: "↩ Về gợi ý chung", action: "reset-chips" },
        ],
      },
      rhythm: {
        intro:
          "🍼 Tư vấn Nhịp sinh hoạt, Giấc ngủ & Vui chơi (5–6 tháng):\n• Giai đoạn này bé thường ngủ 14–15 giờ/ngày, bú 5–6 cữ và chơi thức mỗi cữ khoảng 2 – 2.5 giờ.\n• Cả nhà bấm chọn chủ đề bên dưới để mình tư vấn chi tiết hơn nha ♥",
        chips: [
          { label: "🌙 Lịch ngủ ngày & ngủ đêm", q: "Lịch ngủ ngày và ngủ đêm chuẩn cho bé 5–6 tháng ngủ sâu" },
          { label: "🧸 Trò chơi kích thích giác quan", q: "Các trò chơi tương tác và nằm sấp tummy time cho bé 5–6 tháng" },
          { label: "📖 Kể chuyện ru ngủ Haha", q: "Kể 1 câu chuyện ru ngủ ngắn thật dịu dàng cho bé Haha" },
          { label: "🥗 Khi nào bắt đầu ăn dặm?", q: "Gợi ý chuẩn bị ăn dặm 6 tháng cho bé Haha" },
          { label: "⚖️ Cữ sữa & tăng cân đều", q: "Bé 5–6 tháng tăng cân bao nhiêu là đạt chuẩn WHO và mẹo giúp bé bú đều?" },
          { label: "↩ Về gợi ý chung", action: "reset-chips" },
        ],
      },
      milestones: {
        intro:
          "🏅 Góc Hành Trình & Những Lần Đầu Tiên của Haha:\n• Mỗi chiếc huy hiệu là một cột mốc vô giá từ ngày con chào đời, lần đầu biết cười, biết lẫy cho tới chiếc răng sữa sắp nhú!\n• Cả nhà muốn tìm hiểu thêm mốc phát triển nào hãy chọn ngay bên dưới nhé:",
        chips: [
          { label: "🏅 Mốc 5–9 tháng sắp tới", q: "Những cột mốc phát triển đáng yêu sắp tới của bé 5–9 tháng là gì?" },
          { label: "🧸 Cách chơi giúp con nhanh lẫy", q: "Các trò chơi tương tác và nằm sấp tummy time cho bé 5–6 tháng" },
          { label: "⚖️ Chuẩn cân nặng bé 5 tháng", q: "Bé 5–6 tháng tăng cân bao nhiêu là đạt chuẩn WHO?" },
          { label: "📏 Chuẩn chiều cao & D3", q: "Bí quyết tăng chiều cao và bổ sung Vitamin D3 cho bé 5–6 tháng" },
          { label: "🥗 Chuẩn bị bước vào ăn dặm", q: "Gợi ý chuẩn bị ăn dặm 6 tháng cho bé Haha" },
          { label: "↩ Về gợi ý chung", action: "reset-chips" },
        ],
      },
      fortune: {
        intro:
          "🎴 Góc Quẻ Năng Lượng & Lời Chúc Lễ Hội:\n• Quẻ cào nhũ vàng mỗi ngày mang theo ảnh kỷ niệm của Haha và lời chúc đổi mới hoàn toàn theo 14 dịp lễ!\n• Cả nhà có thể hỏi nhanh các gợi ý dưới đây:",
        chips: [
          { label: "💌 Viết lời chúc ấm áp tặng Haha", q: "Viết giúp 1 lời chúc thật ấm áp và ý nghĩa gửi tặng bé Haha" },
          { label: "🌙 Xem lịch Âm & ngày đẹp hôm nay", q: "Hôm nay âm lịch là ngày mấy, thời tiết ra sao?" },
          { label: "🎵 Cách đổi 14 chủ đề lễ hội", q: "Hướng dẫn cách đổi chủ đề ngày lễ và gửi thêm bài hát cho Haha" },
          { label: "✨ Các tính năng bí mật trên web", q: "Trang web nhà Haha có những tính năng bí mật thú vị nào?" },
          { label: "↩ Về gợi ý chung", action: "reset-chips" },
        ],
      },
      letter: {
        intro:
          "💌 Góc Lá Thư Gia Đình Gửi Bé Haha:\n• Lá thư tay mở cuộn mượt và tự điều chỉnh câu chữ, tem dấu theo từng mùa lễ hội trong năm.\n• Cả nhà cần mình gợi ý lời nhắn yêu thương hay chuyện ru ngủ cho Haha không?",
        chips: [
          { label: "💌 Gợi ý viết lời chúc cho Haha", q: "Viết giúp 1 lời chúc thật ấm áp và ý nghĩa gửi tặng bé Haha" },
          { label: "📖 Kể chuyện ru ngủ cho con", q: "Kể 1 câu chuyện ru ngủ ngắn thật dịu dàng cho bé Haha" },
          { label: "👶 Haha hôm nay bao nhiêu ngày?", q: "Bé Haha hôm nay được mấy tháng và bao nhiêu ngày tuổi rồi?" },
          { label: "🎵 Đổi nhạc & phong cách lễ hội", q: "Hướng dẫn cách đổi chủ đề ngày lễ và gửi thêm bài hát cho Haha" },
          { label: "↩ Về gợi ý chung", action: "reset-chips" },
        ],
      },
      timeline: {
        intro:
          "📸 Góc Hành Trình Từng Tháng & Album Ảnh Haha:\n• Cả nhà có thể xem ảnh gọn theo từng tháng, góp thêm ảnh trực tiếp, xem Story 24h hoặc tạo thiệp kỷ niệm gửi Zalo!\n• Chọn nhanh câu hỏi bên dưới nhé:",
        chips: [
          { label: "📸 Cách góp ảnh & đăng Story 24h", q: "Hướng dẫn xem Story 24h, góp ảnh mới và gửi lời chúc cho Haha" },
          { label: "✨ Tính năng Chiếu phim & Tạo thiệp", q: "Trang web nhà Haha có những tính năng bí mật thú vị nào?" },
          { label: "👶 Cột mốc tháng tới của Haha", q: "Bé Haha hôm nay được mấy tháng và bao nhiêu ngày tuổi rồi?" },
          { label: "🥗 Chuẩn bị mốc 6 tháng ăn dặm", q: "Gợi ý chuẩn bị ăn dặm 6 tháng cho bé Haha" },
          { label: "↩ Về gợi ý chung", action: "reset-chips" },
        ],
      },
      loves: {
        intro:
          "♥ Góc 5 Điều Bố Mẹ Yêu Ở Haha:\n• Lưu lại những thói quen nhỏ bé đáng yêu nhất của con trong những tháng đầu đời.\n• Cả nhà muốn khám phá thêm bí quyết tương tác & gắn kết với con không?",
        chips: [
          { label: "🧸 Trò chơi gắn kết với bé 5–6 tháng", q: "Các trò chơi tương tác và nằm sấp tummy time cho bé 5–6 tháng" },
          { label: "📖 Kể chuyện ru ngủ dịu dàng", q: "Kể 1 câu chuyện ru ngủ ngắn thật dịu dàng cho bé Haha" },
          { label: "💌 Viết lời nhắn tặng Haha", q: "Viết giúp 1 lời chúc thật ấm áp và ý nghĩa gửi tặng bé Haha" },
          { label: "🏅 Những lần đầu sắp tới của con", q: "Những cột mốc phát triển đáng yêu sắp tới của bé 5–9 tháng là gì?" },
          { label: "↩ Về gợi ý chung", action: "reset-chips" },
        ],
      },
      wishes: {
        intro:
          "🌸 Góc Lời Chúc Yêu Thương Của Đại Gia Đình:\n• Mọi lời chúc cả nhà gửi đều được lưu lại như cuốn lưu bút kỷ niệm cho Haha lớn lên đọc lại!\n• Cần mình gợi ý vài câu chúc thật hay cho ông bà, cô chú gửi bé không?",
        chips: [
          { label: "💌 Gợi ý 3 câu chúc siêu hay", q: "Viết giúp 1 lời chúc thật ấm áp và ý nghĩa gửi tặng bé Haha" },
          { label: "📸 Cách đăng Story 24h & góp ảnh", q: "Hướng dẫn xem Story 24h, góp ảnh mới và gửi lời chúc cho Haha" },
          { label: "🎵 Gửi tặng 1 bài hát cho Haha", q: "Hướng dẫn cách đổi chủ đề ngày lễ và gửi thêm bài hát cho Haha" },
          { label: "👶 Haha sắp tới cột mốc nào?", q: "Bé Haha hôm nay được mấy tháng và bao nhiêu ngày tuổi rồi?" },
          { label: "↩ Về gợi ý chung", action: "reset-chips" },
        ],
      },
    };

    function renderTopicChips(chips) {
      if (!suggestionsEl) return;
      if (!chips || !chips.length) {
        suggestionsEl.innerHTML = defaultChipsHtml;
        return;
      }
      suggestionsEl.innerHTML = "";
      chips.forEach(function (c) {
        const b = el("button", "gemini-chip", c.label);
        b.type = "button";
        if (c.action) b.dataset.action = c.action;
        if (c.q) b.setAttribute("data-q", c.q);
        suggestionsEl.appendChild(b);
      });
    }

    const MAX_CHAT_TURNS = 100; // Giới hạn tối đa 100 cuộc hội thoại/tài khoản — vượt quá tự xóa bớt phần cũ cho nhẹ!
    let loadedHistoryUserKey = "";

    function getGeminiUserKey() {
      const u = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
      return u && u.userKey ? String(u.userKey).trim().toLowerCase() : "";
    }

    function persistUserGeminiHistory() {
      const uKey = getGeminiUserKey();
      if (!uKey) return;
      // Giữ tối đa 100 cặp hội thoại (200 tin nhắn) gần nhất
      if (chatHistory.length > MAX_CHAT_TURNS * 2) {
        chatHistory.splice(0, chatHistory.length - MAX_CHAT_TURNS * 2);
      }
      try {
        localStorage.setItem("haha_gemini_chat_v2_" + uKey, JSON.stringify(chatHistory));
      } catch (e) {
        // Nếu đầy bộ nhớ, tự cắt nửa cũ nhất
        try {
          chatHistory.splice(0, Math.floor(chatHistory.length / 2));
          localStorage.setItem("haha_gemini_chat_v2_" + uKey, JSON.stringify(chatHistory));
        } catch (e2) {}
      }
    }

    function loadUserGeminiHistory(forceReload) {
      const uKey = getGeminiUserKey();
      if (!forceReload && uKey === loadedHistoryUserKey) return;
      loadedHistoryUserKey = uKey;
      chatHistory.length = 0;
      messagesEl.innerHTML = "";
      if (!uKey) return;
      try {
        const raw = localStorage.getItem("haha_gemini_chat_v2_" + uKey);
        const arr = raw ? JSON.parse(raw) : [];
        if (Array.isArray(arr) && arr.length) {
          const trimmed = arr.slice(-(MAX_CHAT_TURNS * 2));
          trimmed.forEach(function (item) {
            if (!item || !item.text) return;
            chatHistory.push({ role: item.role === "user" ? "user" : "model", text: String(item.text) });
            appendMessage(item.role === "user" ? "user" : "bot", String(item.text));
          });
        }
      } catch (e) {}
    }

    window.__hahaGetGeminiChatStats = function () {
      const uKey = getGeminiUserKey();
      if (!uKey) return { turns: 0, recent: [] };
      try {
        const raw = localStorage.getItem("haha_gemini_chat_v2_" + uKey);
        const arr = raw ? JSON.parse(raw) : [];
        const userMsgs = Array.isArray(arr) ? arr.filter(function (x) { return x && x.role === "user"; }) : [];
        return {
          turns: Math.min(MAX_CHAT_TURNS, userMsgs.length),
          recent: userMsgs.slice(-8).reverse().map(function (x) { return String(x.text || "").slice(0, 90); }),
        };
      } catch (e) {
        return { turns: 0, recent: [] };
      }
    };

    window.addEventListener("haha:user-changed", function () {
      loadUserGeminiHistory(true);
    });

    function openModal(skipWelcome) {
      loadUserGeminiHistory(false);
      modal.hidden = false;
      toggleBtn.setAttribute("aria-expanded", "true");
      document.body.classList.add("no-scroll");
      updateStatusPill();
      ensurePuterSdk();
      // Đảm bảo gợi ý luôn hiện rõ khi mở lên
      if (suggestionsEl && (!suggestionsEl.childElementCount || !skipWelcome)) {
        renderTopicChips(null);
      }
      const curSeason = resolveSeasonName(activeSeasonMode);
      const friend = getActiveFriend();
      if (!messagesEl.childElementCount) {
        const welcomeBubble = appendMessage("bot", buildFriendWelcomeText(), "is-friend-welcome");
        if (welcomeBubble) welcomeBubble.dataset.friendWelcome = "1";
        lastFriendSeason = curSeason;
        pendingFriendHandoff = false;
      } else if (pendingFriendHandoff && lastFriendSeason !== curSeason) {
        lastFriendSeason = curSeason;
        pendingFriendHandoff = false;
        if (messagesEl.childElementCount === 1 && messagesEl.firstElementChild && messagesEl.firstElementChild.dataset.friendWelcome === "1") {
          messagesEl.firstElementChild.textContent = buildFriendWelcomeText();
        } else if (!skipWelcome) {
          appendMessage(
            "bot",
            friend.avatar +
              " Chào cả nhà! " +
              friend.name +
              " (" +
              friend.role +
              ") vừa ghé nhà Haha thay ca rồi đây ạ — cả nhà cần gì cứ gọi " +
              friend.shortName +
              " nha ♥"
          );
        }
      }
      requestAnimationFrame(function () {
        messagesEl.scrollTop = messagesEl.scrollHeight;
      });
      // Không tự bật bàn phím ảo trên điện thoại để tránh che khuất lời chào & gợi ý lúc mới mở
      if (!isCompactMobile()) {
        setTimeout(function () {
          inputEl.focus();
        }, 120);
      }
    }

    window.__openGeminiWithTopic = function (topicKey) {
      const guide = TOPIC_GUIDES[topicKey];
      const friend = getActiveFriend();
      openModal(Boolean(guide));
      if (guide) {
        renderTopicChips(guide.chips);
        appendMessage("bot", friend.avatar + " " + friend.shortName + " chia sẻ cùng cả nhà:\n" + guide.intro);
      } else {
        renderTopicChips(null);
      }
    };

    window.addEventListener("haha:theme-changed", function () {
      updateStatusPill();
      const curSeason = resolveSeasonName(activeSeasonMode);
      if (lastFriendSeason && lastFriendSeason !== curSeason) {
        pendingFriendHandoff = true;
        if (!modal.hidden) {
          const friend = getActiveFriend();
          lastFriendSeason = curSeason;
          pendingFriendHandoff = false;
          if (messagesEl.childElementCount === 1 && messagesEl.firstElementChild && messagesEl.firstElementChild.dataset.friendWelcome === "1") {
            messagesEl.firstElementChild.textContent = buildFriendWelcomeText();
          } else {
            appendMessage(
              "bot",
              friend.avatar +
                " " +
                friend.name +
                " (" +
                friend.role +
                ") vừa ghé chơi cùng nhà Haha đây ạ! Cả nhà muốn hỏi gì cứ nhắn " +
                friend.shortName +
                " nha ♥"
            );
          }
        }
      }
    });
    updateStatusPill();

    let stopVoiceCapture = null;
    function closeModal() {
      if (typeof stopVoiceCapture === "function") stopVoiceCapture(true);
      if (modal.hidden) return;
      modal.hidden = true;
      toggleBtn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("no-scroll");
    }

    toggleBtn.addEventListener("click", function () {
      hapticTap(8);
      if (modal.hidden) {
        renderTopicChips(null);
        openModal(false);
      } else {
        closeModal();
      }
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
            ? "✅ Đã kết nối Gemini API riêng thành công! " + getActiveFriend().shortName + " đã sẵn sàng trò chuyện mọi chủ đề cùng cả nhà nhé ✨"
            : "Đã xóa API key riêng — " + getActiveFriend().shortName + " quay về chế độ AI tự do miễn phí nhà Haha ♥"
        );
      });
    }

    if (suggestionsEl) {
      suggestionsEl.addEventListener("click", function (ev) {
        const chip = ev.target && typeof ev.target.closest === "function" ? ev.target.closest(".gemini-chip") : null;
        if (!chip) return;
        if (chip.dataset.action === "reset-chips") {
          renderTopicChips(null);
          return;
        }
        const q = chip.getAttribute("data-q") || chip.textContent;
        handleQuestion(q);
      });
    }

    formEl.addEventListener("submit", function (ev) {
      ev.preventDefault();
      handleQuestion(inputEl.value);
    });

    function tryExecuteVoiceCommand(rawText) {
      const cmd = String(rawText || "").trim().toLowerCase();
      if (!cmd) return false;
      const friend = getActiveFriend();

      function replyAndRun(msg, fn) {
        appendMessage("user", rawText);
        appendMessage("bot", friend.avatar + " " + msg);
        if (typeof fn === "function") setTimeout(fn, 180);
        return true;
      }

      // 1. Lệnh đổi chủ đề lễ hội
      const themeMap = [
        { re: /(giáng sinh|noel|mùa đông)/, mode: "winter", label: "Giáng Sinh 🎄" },
        { re: /(tết|mùa xuân|lì xì|khai xuân)/, mode: "spring", label: "Tết Nguyên Đán 🌸" },
        { re: /(năm mới|tết dương|1\/1)/, mode: "newyear", label: "Năm Mới 1/1 🎆" },
        { re: /(phụ nữ|8\/3)/, mode: "womensday", label: "Quốc tế Phụ nữ 8/3 🌹" },
        { re: /(30\/4|1\/5|đại lễ|giải phóng)/, mode: "liberation", label: "Đại lễ 30/4 · 1/5 🇻🇳" },
        { re: /(thiếu nhi|1\/6|mùa hè)/, mode: "summer", label: "Quốc tế Thiếu nhi 1/6 ☀️" },
        { re: /(tri ân|27\/7|bình an)/, mode: "gratitude", label: "Tri ân 27/7 🪷" },
        { re: /(quốc khánh|2\/9)/, mode: "national", label: "Quốc khánh 2/9 ★" },
        { re: /(trung thu|trăng rằm|đèn lồng)/, mode: "autumn", label: "Trung Thu 🌕" },
        { re: /(di sản|23\/11|văn hóa)/, mode: "culture", label: "Di sản 23/11 🏛️" },
        { re: /(tự động|mặc định)/, mode: "auto", label: "Tự động theo ngày ✦" },
      ];
      if (/(đổi|chuyển|bật|mở|xem)\s+(chủ đề|giao diện|mùa|không khí)/.test(cmd) || /(sang|về)\s+chủ đề/.test(cmd)) {
        for (let i = 0; i < themeMap.length; i += 1) {
          if (themeMap[i].re.test(cmd)) {
            const picked = themeMap[i];
            return replyAndRun("Đã chuyển sang chủ đề " + picked.label + " rồi ạ!", function () {
              if (typeof applySeasonAtmosphere === "function") applySeasonAtmosphere(picked.mode, true);
            });
          }
        }
      }

      // 2. Lệnh điều khiển nhạc
      if (/(bật|mở|phát)\s+nhạc/.test(cmd)) {
        return replyAndRun("Đã mở nhạc nền dịu dàng cho cả nhà rồi ạ 🎵", function () {
          const btn = document.getElementById("sound-toggle");
          if (btn && !document.body.classList.contains("sound-is-playing")) btn.click();
        });
      }
      if (/(tắt|dừng|ngưng)\s+nhạc/.test(cmd)) {
        return replyAndRun("Đã tạm tắt nhạc nền rồi ạ 🔇", function () {
          const btn = document.getElementById("sound-toggle");
          if (btn && document.body.classList.contains("sound-is-playing")) btn.click();
        });
      }
      if (/(chọn|đổi)\s+(nhạc|bài|chủ đề)/.test(cmd)) {
        return replyAndRun("Mở ngay bảng chọn Nhạc & Chủ đề cho cả nhà nha 🎶", function () {
          closeModal();
          const pl = document.getElementById("playlist-toggle");
          if (pl) pl.click();
        });
      }

      // 3. Lệnh mở nhanh các khu vực / chức năng
      if (/(kỷ lục|xếp hạng|bảng điểm)/.test(cmd)) {
        return replyAndRun("Mở ngay Bảng Kỷ Lục Nhà Haha ạ 🏆", function () {
          closeModal();
          if (typeof window.__hahaOpenLeaderboardModal === "function") window.__hahaOpenLeaderboardModal();
        });
      }
      if (/(đăng nhập|tài khoản|hồ sơ)/.test(cmd)) {
        return replyAndRun("Mở khung Đăng nhập Google / Facebook ngay đây ạ 👤", function () {
          closeModal();
          if (typeof window.__hahaOpenAccountModal === "function") window.__hahaOpenAccountModal();
        });
      }
      if (/(chơi game|trò chơi|xếp hình|ghép ảnh)/.test(cmd)) {
        return replyAndRun("Đưa cả nhà tới khu Mini-game ngay đây ạ 🎮", function () {
          closeModal();
          const elGame = document.getElementById("puzzle");
          if (elGame) elGame.scrollIntoView({ behavior: "smooth", block: "center" });
        });
      }
      if (/(góp ảnh|đăng ảnh|thêm ảnh)/.test(cmd)) {
        return replyAndRun("Mở khu Album kỷ niệm để cả nhà góp ảnh cho Haha nha 📸", function () {
          closeModal();
          const elAlbum = document.getElementById("timeline");
          if (elAlbum) elAlbum.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
      if (/(lời chúc|viết chúc|nhắn nhủ)/.test(cmd)) {
        return replyAndRun("Đưa cả nhà tới Góc Lời Chúc Yêu Thương ngay ạ 💌", function () {
          closeModal();
          const elWish = document.getElementById("wishes");
          if (elWish) elWish.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
      return false;
    }

    if (micBtn) {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      let rec = null;
      let isListening = false;
      const defaultPlaceholder = inputEl.getAttribute("placeholder") || "Nhắn hoặc bấm mic để nói...";

      stopVoiceCapture = function (silent) {
        if (rec && isListening) {
          try { silent ? rec.abort() : rec.stop(); } catch (e) {}
        }
        isListening = false;
        micBtn.classList.remove("is-listening");
        inputEl.setAttribute("placeholder", defaultPlaceholder);
      };

      micBtn.addEventListener("click", function () {
        hapticTap(10);
        if (!SpeechRec) {
          magicToast.show("Trình duyệt trong app này chưa hỗ trợ Micro — hãy mở bằng Safari/Chrome hoặc dùng mic trên bàn phím nha!", 3400);
          return;
        }
        if (isListening) {
          stopVoiceCapture(false);
          return;
        }
        try {
          rec = new SpeechRec();
          rec.lang = "vi-VN";
          rec.interimResults = true;
          rec.maxAlternatives = 1;
          isListening = true;
          micBtn.classList.add("is-listening");
          inputEl.setAttribute("placeholder", "Đang nghe giọng nói của bạn...");
          let finalText = "";

          rec.onresult = function (event) {
            let interim = "";
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
              const txt = event.results[i][0] ? event.results[i][0].transcript : "";
              if (event.results[i].isFinal) finalText += txt + " ";
              else interim += txt;
            }
            inputEl.value = (finalText + interim).trim();
          };
          rec.onerror = function (ev) {
            const errCode = ev && ev.error ? ev.error : "";
            stopVoiceCapture(true);
            if (errCode === "not-allowed" || errCode === "service-not-allowed") {
              magicToast.show("Vui lòng cho phép quyền Micro để nói câu hỏi/ra lệnh nha!", 3000);
            }
          };
          rec.onend = function () {
            const spoken = (finalText || inputEl.value || "").trim();
            stopVoiceCapture(true);
            if (spoken) {
              inputEl.value = "";
              if (!tryExecuteVoiceCommand(spoken)) {
                handleQuestion(spoken);
              }
            }
          };
          rec.start();
        } catch (err) {
          stopVoiceCapture(true);
          magicToast.show("Không thể bật Micro lúc này — bạn thử gõ chữ giúp mình nha!", 2800);
        }
      });
    }

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !modal.hidden) {
        closeModal();
      }
    });
  }

  /* --------------------------------------------------------------------------
     HỆ THỐNG STORY 24 GIỜ KIỂU MẠNG XÃ HỘI TÍCH HỢP TRÊN ẢNH BÌA ĐẦU TRANG
     (Tự động xóa sạch sau đúng 24 giờ kể từ lúc đăng · Đồng bộ cả nhà qua cloud!)
     -------------------------------------------------------------------------- */
  function initHeroStorySystem() {
    const sheet = document.getElementById("hero-cover-sheet");
    const sheetClose = document.getElementById("hero-sheet-close");
    const viewStoryBtn = document.getElementById("sheet-view-story-btn");
    const storySubEl = document.getElementById("sheet-story-sub");
    const viewCoverBtn = document.getElementById("sheet-view-cover-btn");
    const addStoryBtn = document.getElementById("sheet-add-story-btn");
    const uploadForm = document.getElementById("story-upload-form");
    const fileInput = document.getElementById("story-file-input");
    const fileNameEl = document.getElementById("story-file-name");
    const authorInput = document.getElementById("story-author-input");
    const captionInput = document.getElementById("story-caption-input");
    const uploadCancel = document.getElementById("story-upload-cancel");

    const modal = document.getElementById("story-modal");
    const frame = document.getElementById("story-frame");
    const barsEl = document.getElementById("story-progress-bars");
    const authorLabel = document.getElementById("story-author-label");
    const timeLabel = document.getElementById("story-time-label");
    const addQuickBtn = document.getElementById("story-add-quick");
    const pauseBtn = document.getElementById("story-pause-btn");
    const deleteBtn = document.getElementById("story-delete-btn");
    const closeBtn = document.getElementById("story-close-btn");
    const storyImg = document.getElementById("story-img");
    const tapLeft = document.getElementById("story-tap-left");
    const tapRight = document.getElementById("story-tap-right");
    const captionEl = document.getElementById("story-caption");
    const reactRow = document.getElementById("story-react-row");

    if (!sheet || !modal) return;

    const STORAGE_KEY = "haha_stories_24h_v1";
    const SYNC_PREFIX = "__HAHA_STORY__:";
    const STORY_TTL_MS = 24 * 60 * 60 * 1000; // Tự biến mất sau đúng 24 giờ!
    const STORY_DURATION_MS = 5500;

    let stories = [];
    let currentIdx = 0;
    let isPaused = false;
    let advanceTimer = null;
    let pendingDataUrl = "";

    function pruneExpired(list) {
      const now = Date.now();
      return (Array.isArray(list) ? list : []).filter(function (st) {
        return st && st.src && typeof st.createdAt === "number" && now - st.createdAt < STORY_TTL_MS;
      });
    }

    function loadStories() {
      let localList = [];
      try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        localList = pruneExpired(raw);
      } catch (e) {}
      // Hỗ trợ thêm tin định sẵn trong CONFIG.stories (nếu có & chưa quá 24h)
      const seeded =
        typeof CONFIG !== "undefined" && Array.isArray(CONFIG.stories)
          ? CONFIG.stories
              .map(function (s) {
                const ts = typeof s.createdAt === "number" ? s.createdAt : Date.parse(s.postedAt || "");
                if (!s.src || !ts || isNaN(ts)) return null;
                return {
                  id: s.id || "seed_" + ts,
                  src: s.src,
                  author: s.author || "Bố mẹ Haha",
                  caption: s.caption || "",
                  createdAt: ts,
                  isSeeded: true,
                };
              })
              .filter(Boolean)
          : [];
      const merged = pruneExpired(seeded.concat(localList));
      merged.sort(function (a, b) { return a.createdAt - b.createdAt; });
      stories = merged;
      saveLocalStories();
      updateHeroStoryBadge();
    }

    function saveLocalStories() {
      try {
        const toSave = pruneExpired(stories.filter(function (s) { return !s.isSeeded; }));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      } catch (e) {}
    }

    function formatRelativeTime(ts) {
      const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
      const remHrs = Math.max(1, Math.ceil((STORY_TTL_MS - (Date.now() - ts)) / 3600000));
      const ago =
        diffMin < 1
          ? "Vừa xong"
          : diffMin < 60
          ? diffMin + " phút trước"
          : Math.floor(diffMin / 60) + " giờ trước";
      return ago + " · Tự ẩn sau " + remHrs + "g";
    }

    function updateHeroStoryBadge() {
      stories = pruneExpired(stories);
      const photoBox = document.querySelector("#hero .hero-photo-box");
      if (photoBox) {
        photoBox.classList.toggle("has-active-story", stories.length > 0);
        let badge = photoBox.querySelector(".hero-story-badge");
        if (stories.length > 0) {
          if (!badge) {
            badge = el("span", "hero-story-badge");
            badge.setAttribute("aria-hidden", "true");
            photoBox.appendChild(badge);
          }
          badge.innerHTML = '<span class="hero-story-dot"></span>Story 24h (' + stories.length + ")";
        } else if (badge) {
          badge.remove();
        }
      }
      if (viewStoryBtn && storySubEl) {
        viewStoryBtn.classList.toggle("has-story", stories.length > 0);
        if (stories.length > 0) {
          const newest = stories[stories.length - 1];
          const remHrs = Math.max(1, Math.ceil((STORY_TTL_MS - (Date.now() - newest.createdAt)) / 3600000));
          storySubEl.textContent = stories.length + " tin đang hiển thị · còn " + remHrs + " giờ";
        } else {
          storySubEl.textContent = "Chưa có tin hôm nay — chạm để đăng tin đầu tiên!";
        }
      }
    }

    function syncStoriesFromCloud() {
      const apiUrl = typeof CONFIG !== "undefined" && CONFIG.wishes ? String(CONFIG.wishes.commentApiUrl || "").trim() : "";
      if (!apiUrl || typeof fetch !== "function") return;
      (window.__hahaFetchBaseSheetRows
        ? window.__hahaFetchBaseSheetRows(apiUrl)
        : fetch(apiUrl).then(function (r) { return r.json(); }))
        .then(function (rows) {
          if (!Array.isArray(rows)) return;
          const byId = {};
          stories.forEach(function (s) { byId[s.id] = s; });
          let changed = false;
          rows.forEach(function (row) {
            if (!row || typeof row.text !== "string" || row.text.indexOf(SYNC_PREFIX) !== 0) return;
            try {
              const p = JSON.parse(row.text.slice(SYNC_PREFIX.length));
              if (!p || !p.id || !p.src || typeof p.createdAt !== "number") return;
              if (Date.now() - p.createdAt >= STORY_TTL_MS) return;
              if (!byId[p.id]) {
                byId[p.id] = {
                  id: p.id,
                  src: p.src,
                  author: p.author || row.author || "Gia đình Haha",
                  caption: p.caption || "",
                  createdAt: p.createdAt,
                };
                changed = true;
              }
            } catch (e) {}
          });
          if (changed) {
            stories = pruneExpired(Object.keys(byId).map(function (k) { return byId[k]; }));
            stories.sort(function (a, b) { return a.createdAt - b.createdAt; });
            saveLocalStories();
            updateHeroStoryBadge();
          }
        })
        .catch(function () {});
    }

    function openSheet(startInUploadMode) {
      updateHeroStoryBadge();
      sheet.hidden = false;
      document.body.classList.add("no-scroll");
      if (uploadForm) uploadForm.hidden = !startInUploadMode;
      if (startInUploadMode && fileInput) {
        pendingDataUrl = "";
        if (fileNameEl) fileNameEl.textContent = "Chọn ảnh từ điện thoại / máy tính...";
      }
    }

    function closeSheet() {
      if (sheet.hidden) return;
      sheet.hidden = true;
      if (uploadForm) uploadForm.hidden = true;
      if (modal.hidden) document.body.classList.remove("no-scroll");
    }

    function compressStoryImage(file, done) {
      const reader = new FileReader();
      reader.onload = function (ev) {
        const im = new Image();
        im.onload = function () {
          try {
            const maxSide = 760;
            let w = im.naturalWidth || im.width;
            let h = im.naturalHeight || im.height;
            if (w > maxSide || h > maxSide) {
              if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
              else { w = Math.round((w * maxSide) / h); h = maxSide; }
            }
            const c = document.createElement("canvas");
            c.width = w;
            c.height = h;
            c.getContext("2d").drawImage(im, 0, 0, w, h);
            done(c.toDataURL("image/jpeg", 0.72));
          } catch (err) {
            done(ev.target.result);
          }
        };
        im.onerror = function () { done(null); };
        im.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    }

    function renderStoryReactions() {
      if (!reactRow) return;
      const season = resolveSeasonName(activeSeasonMode);
      const map = {
        winter: ["❤️", "🎄", "😂", "❄️", "🎅"],
        spring: ["🧧", "🌸", "😂", "🥰", "🎆"],
        liberation: ["❤️", "🇻🇳", "⭐", "🥰", "🎉"],
        national: ["❤️", "🇻🇳", "⭐", "🥰", "🎉"],
        summer: ["☀️", "😍", "😂", "🫧", "🌻"],
        gratitude: ["🪷", "❤️", "🕯️", "🥹", "🙏"],
        autumn: ["🏮", "🌕", "😂", "🐰", "✨"],
        culture: ["🏛️", "❤️", "🪷", "🥹", "🥁"],
        newyear: ["🎆", "❤️", "😂", "✨", "🥂"],
        womensday: ["💐", "🌹", "🥰", "💖", "✨"],
        vnwomen: ["🌹", "💐", "🥰", "💖", "✨"],
        hungkings: ["🏛️", "🥁", "❤️", "🪷", "⭐"],
        halloween: ["🎃", "🍬", "😂", "🥰", "✨"],
        teachersday: ["📖", "🌻", "❤️", "💐", "✨"],
      };
      const emojis = map[season] || map.winter;
      reactRow.innerHTML = "";
      emojis.forEach(function (em) {
        const btn = el("button", "story-react-btn", em);
        btn.type = "button";
        btn.setAttribute("aria-label", "Thả cảm xúc " + em);
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          const pos = getEventCoords(ev, btn);
          spawnSparkleHeartBurst(pos.x, pos.y);
          festiveAudio.playSparkle();
          magicToast.show("Đã gửi " + em + " tới Story của Haha! ♥", 1800);
        });
        reactRow.appendChild(btn);
      });
    }

    function clearAdvance() {
      if (advanceTimer) {
        clearTimeout(advanceTimer);
        advanceTimer = null;
      }
    }

    function renderStorySlide(idx) {
      stories = pruneExpired(stories);
      if (!stories.length) {
        closeStoryViewer();
        openSheet(true);
        return;
      }
      currentIdx = Math.max(0, Math.min(idx, stories.length - 1));
      const item = stories[currentIdx];

      if (barsEl) {
        barsEl.innerHTML = "";
        stories.forEach(function (_, i) {
          const track = el("div", "story-bar-track" + (i < currentIdx ? " is-done" : i === currentIdx ? " is-active" : ""));
          track.appendChild(el("div", "story-bar-fill"));
          barsEl.appendChild(track);
        });
      }

      if (storyImg) storyImg.src = item.src;
      if (authorLabel) authorLabel.textContent = item.author || "Bé Haha";
      if (timeLabel) timeLabel.textContent = formatRelativeTime(item.createdAt);
      if (captionEl) {
        captionEl.textContent = item.caption || "";
        captionEl.hidden = !item.caption;
      }
      if (deleteBtn) deleteBtn.hidden = Boolean(item.isSeeded);

      isPaused = false;
      if (frame) frame.classList.remove("is-paused");
      if (pauseBtn) pauseBtn.textContent = "⏸";

      clearAdvance();
      advanceTimer = setTimeout(function () {
        if (modal.hidden || isPaused) return;
        if (currentIdx + 1 < stories.length) {
          renderStorySlide(currentIdx + 1);
        } else {
          closeStoryViewer();
        }
      }, STORY_DURATION_MS);
    }

    function openStoryViewer(startIdx) {
      stories = pruneExpired(stories);
      updateHeroStoryBadge();
      if (!stories.length) {
        openSheet(true);
        magicToast.show("Hôm nay chưa có Story nào — hãy chọn ảnh đăng tin 24h đầu tiên cho Haha nhé! ✨", 3000);
        return;
      }
      closeSheet();
      renderStoryReactions();
      modal.hidden = false;
      document.body.classList.add("no-scroll");
      renderStorySlide(startIdx || 0);
    }

    function closeStoryViewer() {
      clearAdvance();
      if (modal.hidden) return;
      modal.hidden = true;
      document.body.classList.remove("no-scroll");
      if (storyImg) storyImg.removeAttribute("src");
    }

    window.__openHeroCoverSheet = function () { openSheet(false); };

    if (sheetClose) sheetClose.addEventListener("click", closeSheet);
    sheet.querySelectorAll("[data-sheet-close]").forEach(function (n) { n.addEventListener("click", closeSheet); });
    if (viewCoverBtn) {
      viewCoverBtn.addEventListener("click", function () {
        closeSheet();
        if (typeof window.__openHeroCoverLightbox === "function") {
          window.__openHeroCoverLightbox();
        }
      });
    }
    if (viewStoryBtn) {
      viewStoryBtn.addEventListener("click", function () {
        openStoryViewer(0);
      });
    }
    if (addStoryBtn) {
      addStoryBtn.addEventListener("click", function () {
        if (uploadForm) uploadForm.hidden = false;
      });
    }
    if (uploadCancel) {
      uploadCancel.addEventListener("click", function () {
        if (uploadForm) uploadForm.hidden = true;
      });
    }
    if (fileInput) {
      fileInput.addEventListener("change", function () {
        const f = fileInput.files && fileInput.files[0];
        if (!f) return;
        if (fileNameEl) fileNameEl.textContent = "Đang xử lý: " + f.name + "...";
        compressStoryImage(f, function (dataUrl) {
          pendingDataUrl = dataUrl || "";
          if (fileNameEl) fileNameEl.textContent = pendingDataUrl ? "✓ Đã chọn: " + f.name : "Không đọc được ảnh này";
        });
      });
    }
    if (uploadForm) {
      uploadForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (!pendingDataUrl) {
          magicToast.show("Vui lòng chọn 1 tấm ảnh cho Story nhé!", 2200);
          return;
        }
        const st = {
          id: "st_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
          src: pendingDataUrl,
          author: (authorInput && authorInput.value.trim()) || "Gia đình Haha",
          caption: (captionInput && captionInput.value.trim()) || "",
          createdAt: Date.now(),
        };
        stories.push(st);
        saveLocalStories();
        updateHeroStoryBadge();

        // Đồng bộ nhẹ lên cloud nếu độ dài phù hợp Google Sheets (<= 42,000 ký tự)
        const apiUrl = typeof CONFIG !== "undefined" && CONFIG.wishes ? String(CONFIG.wishes.commentApiUrl || "").trim() : "";
        const serialized = SYNC_PREFIX + JSON.stringify(st);
        if (apiUrl && typeof fetch === "function" && serialized.length <= 42000) {
          try {
            fetch(apiUrl, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({ author: st.author, text: serialized, time: new Date().toISOString() }),
            }).catch(function () {});
          } catch (e) {}
        }

        pendingDataUrl = "";
        if (fileInput) fileInput.value = "";
        if (captionInput) captionInput.value = "";
        if (fileNameEl) fileNameEl.textContent = "Chọn ảnh từ điện thoại / máy tính...";
        festiveAudio.playSparkle();
        magicToast.show("✨ Đã đăng Story mới của Haha (tự ẩn sau 24 giờ)! ♥", 2800);
        openStoryViewer(stories.length - 1);
      });
    }

    if (closeBtn) closeBtn.addEventListener("click", closeStoryViewer);
    modal.querySelectorAll("[data-story-close]").forEach(function (n) { n.addEventListener("click", closeStoryViewer); });
    if (addQuickBtn) {
      addQuickBtn.addEventListener("click", function () {
        closeStoryViewer();
        openSheet(true);
      });
    }
    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        isPaused = !isPaused;
        if (frame) frame.classList.toggle("is-paused", isPaused);
        pauseBtn.textContent = isPaused ? "▶" : "⏸";
        if (isPaused) {
          clearAdvance();
        } else {
          renderStorySlide(currentIdx);
        }
      });
    }
    if (deleteBtn) {
      deleteBtn.addEventListener("click", function () {
        const cur = stories[currentIdx];
        if (!cur || cur.isSeeded) return;
        stories.splice(currentIdx, 1);
        saveLocalStories();
        updateHeroStoryBadge();
        magicToast.show("Đã xóa Story này.", 2000);
        if (stories.length) renderStorySlide(Math.min(currentIdx, stories.length - 1));
        else closeStoryViewer();
      });
    }
    if (tapLeft) {
      tapLeft.addEventListener("click", function () {
        renderStorySlide(Math.max(0, currentIdx - 1));
      });
    }
    if (tapRight) {
      tapRight.addEventListener("click", function () {
        if (currentIdx + 1 < stories.length) renderStorySlide(currentIdx + 1);
        else closeStoryViewer();
      });
    }
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (!modal.hidden) closeStoryViewer();
        else if (!sheet.hidden) closeSheet();
      } else if (!modal.hidden && ev.key === "ArrowRight") {
        if (currentIdx + 1 < stories.length) renderStorySlide(currentIdx + 1);
        else closeStoryViewer();
      } else if (!modal.hidden && ev.key === "ArrowLeft") {
        renderStorySlide(Math.max(0, currentIdx - 1));
      }
    });
    window.addEventListener("haha:theme-changed", renderStoryReactions);

    // Tự kiểm tra hết hạn 24h mỗi 5 phút
    loadStories();
    syncStoriesFromCloud();
    setInterval(updateHeroStoryBadge, 5 * 60 * 1000);
  }

  /* --------------------------------------------------------------------------
     GẮN CHIP "✦ AI" SIÊU GỌN NGAY GÓC TRÊN PHẢI .section-header (0px TỐN DIỆN TÍCH!)
     (Giữ nguyên tiêu đề căn giữa, giữ "Haha thương yêu!" 1 dòng, 0 hàng trống thừa!)
     -------------------------------------------------------------------------- */
  function attachInlineGeminiButtons() {
    function makeGeminiPill(topic, baseLabel, extraClass) {
      const btn = el("button", "inline-gemini-btn" + (extraClass ? " " + extraClass : ""));
      btn.type = "button";
      btn.dataset.baseTopicLabel = baseLabel;
      btn.title = "Hỏi người bạn trong nhà " + baseLabel;
      btn.setAttribute("aria-label", "Hỏi người bạn trong nhà " + baseLabel);
      btn.innerHTML =
        '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M12 2C12.7 7.1 16.9 11.3 22 12C16.9 12.7 12.7 16.9 12 22C11.3 16.9 7.1 12.7 2 12C7.1 11.3 11.3 7.1 12 2Z"/></svg><span>Hỏi</span>';
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        hapticTap(8);
        if (typeof window.__openGeminiWithTopic === "function") {
          window.__openGeminiWithTopic(topic);
        }
      });
      return btn;
    }

    // 1. Gắn tinh tế ở góc dưới trái chữ ký Lá thư -> giữ "Haha thương yêu!" 100% 1 dòng thoáng rộng!
    const letterSig = document.querySelector("#letter .letter-signature");
    if (letterSig && !letterSig.querySelector(":scope > .letter-ai-chip")) {
      letterSig.appendChild(makeGeminiPill("letter", "về Lá thư & lời nhắn gửi Haha", "letter-ai-chip"));
    }

    // 2. Gắn gọn ngay góc trên phải của từng .section-header (ngang hàng hoa văn ✦ ✦ ✦, 0px thừa!)
    const headerTargets = [
      { sel: "#daily-fortune .section-header", topic: "fortune", label: "về Quẻ năng lượng & ngày lễ" },
      { sel: "#milestones .section-header", topic: "milestones", label: "về Hành trình & Lần đầu tiên của Haha" },
      { sel: "#timeline .section-header", topic: "timeline", label: "về Album từng tháng & Story 24h" },
      { sel: "#five-loves .section-header", topic: "loves", label: "về 5 điều bố mẹ yêu & cách chơi cùng bé" },
      { sel: "#wishes .section-header", topic: "wishes", label: "gợi ý viết lời chúc hay gửi Haha" },
    ];
    headerTargets.forEach(function (t) {
      const hdr = document.querySelector(t.sel);
      if (!hdr || hdr.querySelector(":scope > .section-ai-chip")) return;
      hdr.appendChild(makeGeminiPill(t.topic, t.label, "section-ai-chip"));
    });
  }

  /* --------------------------------------------------------------------------
     PHÂN BIỆT THÔNG MINH MÀN HÌNH TAI THỎ / DYNAMIC ISLAND vs IPHONE X & DESKTOP
     - iPhone X (375×812) và máy không tai thỏ: giữ nguyên top mặc định (0px shift)
     - Máy có Dynamic Island / tai thỏ cao (safe-area-inset-top >= 47px) hoặc chế độ PWA/WebView
       có tai thỏ che thanh trên: tự dịch đồng bộ nút Mục lục + Viên thuốc + nút Gemini xuống vừa vặn!
     -------------------------------------------------------------------------- */
  function initSmartNotchShift() {
    function measureAndApply() {
      let safeTop = 0;
      try {
        const probe = document.createElement("div");
        probe.style.cssText =
          "position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);";
        document.body.appendChild(probe);
        safeTop = parseFloat(getComputedStyle(probe).paddingTop) || 0;
        probe.remove();
      } catch (e) {}

      const sw = Math.min(window.screen.width || 0, window.screen.height || 0);
      const sh = Math.max(window.screen.width || 0, window.screen.height || 0);
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const isTallNotchPhone = sh >= 780 && sw <= 460;
      const isStandalone =
        Boolean(window.navigator && window.navigator.standalone) ||
        (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);

      let shiftPx = 0;
      if (safeTop > 0) {
        // Mọi máy có tai thỏ / Dynamic Island trả safe-area-inset-top > 0 (cả iPhone X, 12–16 Pro, Android đục lỗ) -> dịch xuống an toàn!
        shiftPx = Math.min(62, Math.round(safeTop + 4));
      } else if (isTallNotchPhone && (isStandalone || isIOS)) {
        // Dự phòng cho Safari/PWA iOS khi env(safe-area-inset-top) chưa kịp trả về lúc khởi tạo
        shiftPx = isStandalone ? 46 : 18;
      }
      document.documentElement.style.setProperty("--notch-top-shift", shiftPx + "px");
    }

    measureAndApply();
    window.addEventListener("orientationchange", function () { setTimeout(measureAndApply, 220); }, { passive: true });
    window.addEventListener("resize", function () { setTimeout(measureAndApply, 220); }, { passive: true });
  }

  /* --------------------------------------------------------------------------
     TỰ ĐỘNG CHẠY NGANG ĐI-LẠI (PING-PONG) CHO MỌI DÒNG CHỮ DÀI BỊ CẮT "..."
     (Áp dụng toàn trang & mọi chủ đề — KHÔNG tự reset animation đang chạy!)
     -------------------------------------------------------------------------- */
  function initAutoPingPongText() {
    if (prefersReducedMotion) return;
    const TARGETS =
      ".hero-photo-caption, .polaroid-caption, .video-caption, .playlist-now-playing, .playlist-item-title, .playlist-item-artist, .playlist-item-sub, .playlist-file-name, .playlist-event-label, .whisper-text, .story-author-label, .weather-upcoming-name, .puzzle-hint-line, .chapter-title-main, .section-title";

    const observers = [];
    let isScanning = false;

    function scan() {
      if (isScanning) return;
      isScanning = true;
      try {
        document.querySelectorAll(TARGETS).forEach(function (node) {
          if (!node || !node.offsetWidth) return;
          const ws = getComputedStyle(node).whiteSpace;
          if (ws !== "nowrap") return;
          const inner = node.querySelector(":scope > .pingpong-inner");
          if (!inner && node.children.length > 0) return;
          const rawText = inner ? inner.textContent : node.textContent;
          if (!rawText || !rawText.trim()) return;

          const curW = String(node.clientWidth);
          // Nếu đang chạy ping-pong với ĐÚNG nội dung & độ rộng hiện tại -> giữ nguyên animation mượt mà, KHÔNG reset về 0%!
          if (inner && node.dataset.ppText === rawText && node.dataset.ppW === curW) {
            return;
          }

          if (inner) {
            node.textContent = rawText;
            node.classList.remove("is-pingpong-host");
          }
          delete node.dataset.ppText;
          delete node.dataset.ppW;

          const overflow = node.scrollWidth - node.clientWidth;
          if (overflow > 1) {
            const span = document.createElement("span");
            span.className = "pingpong-inner";
            span.textContent = rawText;
            span.style.setProperty("--pp-shift", "-" + Math.ceil(overflow + 12) + "px");
            const dur = Math.max(4.4, Math.min(13, 2.8 + overflow / 26));
            span.style.setProperty("--pp-dur", dur.toFixed(1) + "s");
            node.textContent = "";
            node.appendChild(span);
            node.classList.add("is-pingpong-host");
            node.dataset.ppText = rawText;
            node.dataset.ppW = curW;
          }
        });
      } finally {
        // Xóa sạch hàng đợi record do chính scan() vừa tạo ra để MutationObserver KHÔNG bao giờ tự lặp!
        observers.forEach(function (o) {
          try { o.takeRecords(); } catch (e) {}
        });
        isScanning = false;
      }
    }

    let scanTimer = null;
    function scheduleScan(delay) {
      clearTimeout(scanTimer);
      scanTimer = setTimeout(scan, delay || 140);
    }
    window.__refreshPingPongText = scheduleScan;

    window.addEventListener("resize", function () { scheduleScan(240); }, { passive: true });
    window.addEventListener("orientationchange", function () { scheduleScan(360); }, { passive: true });
    window.addEventListener("haha:theme-changed", function () { scheduleScan(220); });
    document.addEventListener(
      "click",
      function (ev) {
        if (
          ev.target &&
          typeof ev.target.closest === "function" &&
          ev.target.closest("#playlist-toggle, #weather-edge-tab, .timeline-tab-btn, .timeline-step-btn")
        ) {
          scheduleScan(240);
        }
      },
      { passive: true }
    );

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        scheduleScan(120);
      });
    }

    if ("MutationObserver" in window) {
      ["playlist-modal", "chapter-whisper-pill"].forEach(function (id) {
        const elWatch = document.getElementById(id);
        if (!elWatch) return;
        const mo = new MutationObserver(function () {
          if (!isScanning) scheduleScan(180);
        });
        mo.observe(elWatch, { childList: true, subtree: true, characterData: true });
        observers.push(mo);
      });
    }

    scheduleScan(350);
    setTimeout(scan, 1550);
    setTimeout(scan, 2900);
  }

  /* --------------------------------------------------------------------------
     HỆ THỐNG SINH VẬT & BẤT NGỜ TƯƠNG TÁC NGẪU NHIÊN THEO 14 DỊP LỄ (42+ HIỆU ỨNG)
     - Mỗi dịp lễ có >= 3 bất ngờ riêng (dùng 8 linh vật 3D Nano Banana + bong bóng/hoa/lá/máy bay...)
     - Có dấu hiệu ló đầu báo trước ở mép tiêu đề hoặc viền màn hình, tốc độ lúc thong thả lúc nhanh
     - Chỉ xuất hiện trên Trang chính, Mục lục, Thời tiết & Hộp nhạc; tự ẩn ngay khi xem ảnh hoặc phát video!
     -------------------------------------------------------------------------- */
  function initSeasonalCritters() {
    const layer = document.getElementById("critter-layer");
    if (!layer || prefersReducedMotion) return;

    let sfxCtx = null;
    function getSfxCtx() {
      try {
        if (!sfxCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          sfxCtx = new AC();
        }
        if (sfxCtx.state === "suspended") sfxCtx.resume().catch(function () {});
        return sfxCtx;
      } catch (e) {
        return null;
      }
    }

    function playCritterSfx(kind) {
      if (isMediaViewerBusy()) return;
      const ac = getSfxCtx();
      if (!ac) return;
      const now = ac.currentTime;
      try {
        if (kind === "bee-angry") {
          const osc = ac.createOscillator();
          const lfo = ac.createOscillator();
          const lfoG = ac.createGain();
          const g = ac.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(185, now);
          osc.frequency.exponentialRampToValueAtTime(340, now + 0.42);
          lfo.frequency.setValueAtTime(36, now);
          lfoG.gain.setValueAtTime(28, now);
          lfo.connect(lfoG);
          lfoG.connect(osc.frequency);
          g.gain.setValueAtTime(0.055, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(now);
          lfo.start(now);
          osc.stop(now + 0.48);
          lfo.stop(now + 0.48);
        } else if (kind === "bubble-pop") {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(320, now);
          osc.frequency.exponentialRampToValueAtTime(980, now + 0.07);
          g.gain.setValueAtTime(0.09, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(now);
          osc.stop(now + 0.09);
        } else if (kind === "cicada") {
          // Tiếng ve sầu ngân "è è èèè" rất vui tai!
          [0, 0.14, 0.28].forEach(function (off, i) {
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(2100 + i * 240, now + off);
            osc.frequency.linearRampToValueAtTime(1750 + i * 180, now + off + 0.11);
            g.gain.setValueAtTime(0.045, now + off);
            g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.12);
            osc.connect(g);
            g.connect(ac.destination);
            osc.start(now + off);
            osc.stop(now + off + 0.13);
          });
        } else if (kind === "drum") {
          [0, 0.14].forEach(function (off, idx) {
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(idx === 0 ? 155 : 210, now + off);
            osc.frequency.exponentialRampToValueAtTime(58, now + off + 0.13);
            g.gain.setValueAtTime(0.11, now + off);
            g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.15);
            osc.connect(g);
            g.connect(ac.destination);
            osc.start(now + off);
            osc.stop(now + off + 0.16);
          });
        } else {
          // Chuỗi chuông nhỏ lấp lánh nhẹ nhàng
          [660, 880, 1175].forEach(function (f, i) {
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(f, now + i * 0.055);
            g.gain.setValueAtTime(0.045, now + i * 0.055);
            g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.22);
            osc.connect(g);
            g.connect(ac.destination);
            osc.start(now + i * 0.055);
            osc.stop(now + i * 0.055 + 0.24);
          });
        }
      } catch (e) {}
    }

    function isMediaViewerBusy() {
      if (document.hidden || window.__hahaGamePlaying) return true;
      const blockers = ["lightbox", "story-modal", "cinema-modal", "gift-cinema", "snow-intro", "mystery-modal"];
      for (let i = 0; i < blockers.length; i += 1) {
        const node = document.getElementById(blockers[i]);
        if (node && !node.hidden) return true;
      }
      const vids = document.querySelectorAll("video");
      for (let i = 0; i < vids.length; i += 1) {
        if (!vids[i].paused && !vids[i].ended && vids[i].readyState > 1) return true;
      }
      return false;
    }

    // Hệ thống Hộp thoại Bí Mật Nhỏ (?) — bật ngẫu nhiên 1 bức ảnh trong Album hoặc 1 sự thật thú vị về Haha!
    const mysteryModal = document.getElementById("mystery-modal");
    const mysteryKicker = document.getElementById("mystery-modal-kicker");
    const mysteryMedia = document.getElementById("mystery-modal-media");
    const mysteryImg = document.getElementById("mystery-modal-img");
    const mysteryTitle = document.getElementById("mystery-modal-title");
    const mysteryBody = document.getElementById("mystery-modal-body");
    const mysteryQuote = document.getElementById("mystery-modal-quote");
    const mysteryOpenLbBtn = document.getElementById("mystery-open-lightbox");
    const mysteryNextBtn = document.getElementById("mystery-next-btn");
    const mysteryCloseBtn = document.getElementById("mystery-modal-close");
    let currentMysteryPhoto = null;
    let lastMysteryKey = "";

    function collectAlbumPhotosForMystery() {
      const list = [];
      if (typeof CONFIG !== "undefined" && Array.isArray(CONFIG.months)) {
        CONFIG.months.forEach(function (m) {
          if (!m || !Array.isArray(m.photos)) return;
          m.photos.forEach(function (p) {
            const file = typeof p === "string" ? p : p && p.file;
            if (!file) return;
            list.push({
              src: (m.folder || "") + String(file).trim(),
              caption: (p && p.caption) || m.title || "Khoảnh khắc đáng yêu của Haha",
              speech: (p && p.speech) || "",
              badge: m.badge || "Album Haha",
            });
          });
        });
      }
      return list;
    }

    function buildHahaRandomFacts() {
      const baby = (typeof CONFIG !== "undefined" && CONFIG.baby) || {};
      const live = computeLiveMilestone(baby.birthDate || "11/07/2026");
      const days = live ? live.daysTogether : 153;
      const weeks = Math.floor(days / 7);
      const season = resolveSeasonName(activeSeasonMode);
      const sMeta = SEASON_META[season] || SEASON_META.winter;
      return [
        {
          id: "days-live",
          title: "Haha đã bên cả nhà " + days + " ngày rồi!",
          body: "Tính từ ngày 11/07/2026 tới hôm nay, thiên thần nhỏ Phạm Nhật Duy đã đồng hành cùng ông bà và bố mẹ tròn " + days + " ngày (" + weeks + " tuần đầy ắp tiếng cười!).",
          quote: "“Mỗi ngày bên con là một trang nhật ký ngọt ngào nhất!” ♥",
        },
        {
          id: "name-meaning",
          title: "Ý nghĩa tên Phạm Nhật Duy & biệt danh Haha",
          body: "“Nhật Duy” gợi ánh mặt trời ấm áp, sáng trong và vững chãi; còn tên ở nhà “Haha” là mong ước mỗi ngày của con đều rộn ràng tiếng cười giòn tan lan tỏa niềm vui tới cả nhà!",
          quote: "“Chỉ cần gọi Haha là thấy vui liền luôn ạ!” ✨",
        },
        {
          id: "skill-spray",
          title: "Tuyệt chiêu “Lẫy & Phun Mưa” tháng thứ 4",
          body: "Haha có tài lẻ cực tinh nghịch: vừa biết lẫy khéo léo, vừa khoái chí phồng má phun mưa mỗi khi hóng chuyện làm ông bà, bố mẹ cười nghiêng ngả!",
          quote: "“Con đang tập nói chuyện siêu tốc đấy ông bà ơi!” 💦",
        },
        {
          id: "sleep-arms",
          title: "Dáng ngủ dang tay chữ V siêu cưng",
          body: "Bí mật nhỏ là mỗi lúc ngủ say nhất, chàng trai nhỏ của bố mẹ rất hay giơ hai tay dang rộng thật thoải mái — dấu hiệu của một em bé luôn cảm thấy cực kỳ an toàn và bình yên!",
          quote: "“Con ngủ ngon để lớn thật nhanh nha cả nhà!” 🌙",
        },
        {
          id: "curious-eyes",
          title: "Đôi mắt tròn xoe hóng chuyện cả thế giới",
          body: "Từ tháng thứ 3, hễ nghe giọng ông bà hay bố mẹ trò chuyện là đôi mắt sáng long lanh của Haha lại dõi theo chăm chú và bi bô đáp lời siêu đáng yêu.",
          quote: "“Chuyện gì vui cho Haha hóng ké với nào!” 👀",
        },
        {
          id: "next-milestone",
          title: "Cột mốc sắp tới: " + (live ? live.nextTargetTitle : "Haha tròn 6 tháng"),
          body: "Giai đoạn sắp tới Haha sẽ bắt đầu tập ngồi vững, chuẩn bị bước vào hành trình ăn dặm đầu đời và háo hức chờ chiếc răng sữa xinh xắn đầu tiên nhú lên!",
          quote: "“Cả nhà cùng đón chờ hành trình mới của con nhé!” 🏅",
        },
        {
          id: "secret-tip",
          title: "Mẹo bí mật ẩn trên trang nhà Haha ✨",
          body: "Bạn thử chạm 5 lần liên tiếp vào chữ HAHA ở đầu trang, hoặc nhấn đúp bất kỳ chỗ trống nào trên màn hình, hoặc mở ảnh bìa đầu trang xem Story 24h & ảnh Ghibli AI xem sao nhé!",
          quote: "“Trang web nhỏ này chứa đầy phép màu tặng ông bà đó ạ!” 🎁",
        },
        {
          id: "holiday-wish",
          title: "Lời nhắn " + (sMeta.shortName || "Lễ hội") + " từ bé Haha",
          body: "Nhân dịp " + (sMeta.name || "lễ hội yêu thương") + ", chàng trai nhỏ Haha gửi tới ông bà, bố mẹ và cả nhà ngàn nụ cười tươi rói, thật nhiều sức khỏe và bình an!",
          quote: "“Chạm vào nút Đổi chủ đề ở góc dưới phải để khám phá đủ 14 dịp lễ nhé!” ✦",
        },
      ];
    }

    function openMysterySurprise(forcePhotoOrFact) {
      if (!mysteryModal) return;
      const photos = collectAlbumPhotosForMystery();
      const facts = buildHahaRandomFacts();
      const showPhoto =
        forcePhotoOrFact === "photo"
          ? photos.length > 0
          : forcePhotoOrFact === "fact"
          ? false
          : photos.length > 0 && Math.random() < 0.52;

      const season = resolveSeasonName(activeSeasonMode);
      const sMeta = SEASON_META[season] || SEASON_META.winter;

      if (showPhoto && photos.length) {
        let pick = photos[Math.floor(Math.random() * photos.length)];
        if (photos.length > 1 && pick.src === lastMysteryKey) {
          pick = photos[(photos.indexOf(pick) + 1) % photos.length];
        }
        lastMysteryKey = pick.src;
        currentMysteryPhoto = pick;
        if (mysteryKicker) mysteryKicker.textContent = "✦ Ảnh bất ngờ · " + pick.badge + " ✦";
        if (mysteryImg) mysteryImg.src = pick.src;
        if (mysteryMedia) mysteryMedia.hidden = false;
        if (mysteryTitle) mysteryTitle.textContent = pick.caption;
        if (mysteryBody) {
          mysteryBody.textContent =
            "Một khung hình ngẫu nhiên được Quả cầu Bí ẩn mang tới cho bạn trong dịp " + (sMeta.name || "đặc biệt hôm nay") + " ♥";
        }
        const quoteText = pick.speech || "“Ông bà bấm Xem ảnh lớn để đọc trọn tâm sự mỏng của con nhé!” ✨";
        if (mysteryQuote) {
          mysteryQuote.textContent = quoteText;
          mysteryQuote.hidden = false;
        }
        if (mysteryOpenLbBtn) mysteryOpenLbBtn.hidden = false;
      } else {
        let fact = facts[Math.floor(Math.random() * facts.length)];
        if (facts.length > 1 && fact.id === lastMysteryKey) {
          fact = facts[(facts.indexOf(fact) + 1) % facts.length];
        }
        lastMysteryKey = fact.id;
        currentMysteryPhoto = photos.length ? photos[Math.floor(Math.random() * photos.length)] : null;
        if (mysteryKicker) mysteryKicker.textContent = "✦ Bí mật Haha · " + (sMeta.shortName || "Lễ hội") + " ✦";
        if (currentMysteryPhoto && mysteryImg && mysteryMedia) {
          mysteryImg.src = currentMysteryPhoto.src;
          mysteryMedia.hidden = false;
        } else if (mysteryMedia) {
          mysteryMedia.hidden = true;
        }
        if (mysteryTitle) mysteryTitle.textContent = fact.title;
        if (mysteryBody) mysteryBody.textContent = fact.body;
        if (mysteryQuote) {
          mysteryQuote.textContent = fact.quote || "";
          mysteryQuote.hidden = !fact.quote;
        }
        // Bất kỳ thẻ bí mật nào có ảnh hiển thị đều cho phép bấm "Xem ảnh lớn" (và chạm thẳng vào ảnh)!
        if (mysteryOpenLbBtn) mysteryOpenLbBtn.hidden = !currentMysteryPhoto;
      }

      mysteryModal.hidden = false;
      document.body.classList.add("no-scroll");
      festiveAudio.playSparkle();
    }

    function openCurrentMysteryInLightbox() {
      if (!currentMysteryPhoto) return;
      const pic = currentMysteryPhoto;
      const allPics = collectAlbumPhotosForMystery();
      const idx = allPics.findIndex(function (p) { return p.src === pic.src; });
      closeMysteryModal();
      if (typeof lightbox !== "undefined" && typeof lightbox.open === "function") {
        if (idx >= 0 && allPics.length) {
          lightbox.open(allPics, idx);
        } else {
          lightbox.open([{ src: pic.src, caption: pic.caption, speech: pic.speech || "" }], 0);
        }
      }
    }

    function closeMysteryModal() {
      if (!mysteryModal || mysteryModal.hidden) return;
      mysteryModal.hidden = true;
      document.body.classList.remove("no-scroll");
    }

    if (mysteryCloseBtn) mysteryCloseBtn.addEventListener("click", closeMysteryModal);
    if (mysteryModal) {
      mysteryModal.querySelectorAll("[data-mystery-close]").forEach(function (elBg) {
        elBg.addEventListener("click", closeMysteryModal);
      });
    }
    if (mysteryNextBtn) {
      mysteryNextBtn.addEventListener("click", function () {
        hapticTap(8);
        openMysterySurprise();
      });
    }
    if (mysteryOpenLbBtn) {
      mysteryOpenLbBtn.addEventListener("click", openCurrentMysteryInLightbox);
    }
    if (mysteryMedia) {
      mysteryMedia.title = "Chạm để xem ảnh lớn";
      mysteryMedia.addEventListener("click", function () {
        if (!currentMysteryPhoto) return;
        hapticTap(8);
        openCurrentMysteryInLightbox();
      });
    }

    const CRITTERS_BY_SEASON = {
      winter: [
        { type: "img", src: "assets/seasonal/critter-reindeer.png", motion: "edge-peek-roam", react: "jingle-dash", label: "Mũi đỏ lấp lánh! 🔔", sfx: "chime", particles: ["❄", "✦", "🔔", "✨"] },
        { type: "bubble", motion: "float-up", react: "bubble-pop", label: "Bông tuyết tí tách! ❄", sfx: "bubble-pop", particles: ["❄", "❅", "✧", "✦"] },
        { type: "emoji", glyph: "🎄", motion: "drift-diag", react: "bloom-cascade", label: "Ngôi sao Noel! ⭐", sfx: "chime", particles: ["⭐", "❄", "✨", "🎁"] },
      ],
      newyear: [
        { type: "emoji", glyph: "🎆", motion: "float-up", react: "bloom-cascade", label: "Chúc Mừng Năm Mới! 🎆", sfx: "drum", particles: ["✨", "⭐", "🎆", "💛"] },
        { type: "emoji", glyph: "🌟", motion: "header-peek-roam", react: "loop-spin", label: "Lộc Sao Hoàng Kim! ✦", sfx: "chime", particles: ["✦", "⭐", "✨", "🎉"] },
        { type: "bubble", motion: "float-up", react: "bubble-pop", label: "Bong bóng giao thừa! 🥂", sfx: "bubble-pop", particles: ["✨", "🎉", "⭐", "💛"] },
      ],
      spring: [
        { type: "img", src: "assets/seasonal/critter-lion.png", motion: "edge-peek-roam", react: "jingle-dash", label: "Tùng cheng! Múa lân! 🥁", sfx: "drum", particles: ["🧧", "✨", "🌸", "💛"] },
        { type: "emoji", glyph: "🧧", motion: "drift-diag", react: "bloom-cascade", label: "Lì xì may mắn! 🧧", sfx: "chime", particles: ["🪙", "✨", "🧧", "💛"] },
        { type: "emoji", glyph: "🌸", motion: "drift-slow", react: "bloom-cascade", label: "Hoa đào bung nở! 🌸", sfx: "chime", particles: ["🌸", "🌼", "✨", "🩷"] },
      ],
      womensday: [
        { type: "img", src: "assets/seasonal/critter-butterfly.png", motion: "header-peek-roam", react: "jingle-dash", label: "Cánh bướm xuân 8/3! 🦋", sfx: "chime", particles: ["🌸", "💖", "✨", "🌷"] },
        { type: "emoji", glyph: "🌹", motion: "drift-slow", react: "bloom-cascade", label: "Bông hồng tặng Bà & Mẹ! 🌹", sfx: "chime", particles: ["🌹", "🌸", "💖", "✨"] },
        { type: "bubble", motion: "float-up", react: "bubble-pop", label: "Tim hồng lấp lánh! 💖", sfx: "bubble-pop", particles: ["💖", "🌸", "✨", "💕"] },
      ],
      hungkings: [
        { type: "img", src: "assets/seasonal/critter-dove.png", motion: "edge-peek-roam", react: "jingle-dash", label: "Cánh chim Lạc Việt! 🕊️", sfx: "chime", particles: ["★", "✨", "🪷", "💛"] },
        { type: "emoji", glyph: "🍃", motion: "drift-diag", react: "leaf-reveal", revealType: "emoji", revealGlyph: "🪷", label: "Sen vàng cội nguồn! 🪷", sfx: "chime", particles: ["🍃", "🪷", "✨", "💛"] },
        { type: "emoji", glyph: "🥁", motion: "header-peek-roam", react: "jingle-dash", label: "Nhịp trống Hùng Vương! 🥁", sfx: "drum", particles: ["★", "✨", "💛", "✦"] },
      ],
      liberation: [
        { type: "img", src: "assets/seasonal/critter-dove.png", motion: "edge-peek-roam", react: "jingle-dash", label: "Bồ câu hòa bình! 🕊️", sfx: "chime", particles: ["★", "🇻🇳", "✨", "💛"] },
        { type: "bubble", motion: "float-up", react: "bubble-pop", label: "Sao vàng rạng rỡ! ★", sfx: "bubble-pop", particles: ["★", "✨", "🎉", "💛"] },
        { type: "emoji", glyph: "✈️", motion: "header-peek-roam", react: "loop-spin", label: "Bay cao bầu trời 30/4! ✦", sfx: "chime", particles: ["★", "✨", "🎉", "❤️"] },
      ],
      summer: [
        { type: "img", src: "assets/seasonal/critter-bee.png", motion: "header-peek-roam", react: "angry-zip", label: "💢 Bzzz! Giận rồi bay nha!", sfx: "bee-angry", particles: ["💢", "✨", "💛", "🌼"] },
        { type: "bubble", motion: "float-up", react: "bubble-pop", label: "Tí tách! Vỡ bong bóng! 🫧", sfx: "bubble-pop", particles: ["💧", "✨", "🫧", "⭐"] },
        { type: "emoji", glyph: "🍃", motion: "drift-diag", react: "leaf-reveal", revealType: "img", revealSrc: "assets/seasonal/critter-cicada.png", label: "Ve sầu è è bay ra nè! ☀️", sfx: "cicada", particles: ["🍃", "🌿", "✨", "☀️"] },
      ],
      gratitude: [
        { type: "emoji", glyph: "🪷", motion: "drift-slow", react: "bloom-cascade", label: "Đóa sen bình an! 🪷", sfx: "chime", particles: ["🪷", "🌸", "✨", "💛"] },
        { type: "emoji", glyph: "🌿", motion: "drift-diag", react: "leaf-reveal", revealType: "emoji", revealGlyph: "✨", label: "Đom đóm tri ân ấm áp! ✨", sfx: "chime", particles: ["🌿", "✨", "💛", "🕯️"] },
        { type: "emoji", glyph: "🕯️", motion: "float-up", react: "bloom-cascade", label: "Ánh nến bình yên 🕯️", sfx: "chime", particles: ["✨", "💛", "🪷", "⭐"] },
      ],
      national: [
        { type: "img", src: "assets/seasonal/critter-dove.png", motion: "edge-peek-roam", react: "jingle-dash", label: "Tự hào Quốc Khánh 2/9! 🕊️", sfx: "chime", particles: ["★", "🇻🇳", "✨", "💛"] },
        { type: "emoji", glyph: "✈️", motion: "header-peek-roam", react: "loop-spin", label: "Vẽ sao trên trời thu! ★", sfx: "chime", particles: ["★", "✨", "❤️", "💛"] },
        { type: "bubble", motion: "float-up", react: "bubble-pop", label: "Bóng bay ngày Độc Lập! 🎈", sfx: "bubble-pop", particles: ["★", "✨", "🎈", "💛"] },
      ],
      autumn: [
        { type: "img", src: "assets/seasonal/critter-bunny.png", motion: "header-peek-roam", react: "jingle-dash", label: "Thỏ Ngọc rước đèn nè! 🌕", sfx: "chime", particles: ["🌕", "✨", "🏮", "⭐"] },
        { type: "emoji", glyph: "🏮", motion: "float-up", react: "bloom-cascade", label: "Đèn ông sao lung linh! 🏮", sfx: "chime", particles: ["⭐", "✨", "🏮", "💛"] },
        { type: "emoji", glyph: "🍁", motion: "drift-diag", react: "leaf-reveal", revealType: "emoji", revealGlyph: "✨", label: "Đom đóm đêm trăng rằm! ✨", sfx: "chime", particles: ["🍁", "✨", "🌕", "💛"] },
      ],
      vnwomen: [
        { type: "img", src: "assets/seasonal/critter-butterfly.png", motion: "edge-peek-roam", react: "jingle-dash", label: "Bướm xuân tặng Mẹ 20/10! 🦋", sfx: "chime", particles: ["🌹", "💖", "✨", "🌸"] },
        { type: "emoji", glyph: "🌷", motion: "drift-slow", react: "bloom-cascade", label: "Cánh hoa ngát hương 20/10! 🌷", sfx: "chime", particles: ["🌷", "🌸", "💖", "✨"] },
        { type: "emoji", glyph: "🎁", motion: "float-up", react: "bloom-cascade", label: "Quà ngọt cho Bà & Mẹ! 💖", sfx: "chime", particles: ["💖", "🌹", "✨", "🎀"] },
      ],
      halloween: [
        { type: "img", src: "assets/seasonal/critter-ghost.png", motion: "edge-peek-roam", react: "jingle-dash", label: "Hihi! Cho kẹo nè! 🍬", sfx: "chime", particles: ["🍬", "🍭", "✨", "🎃"] },
        { type: "emoji", glyph: "🎃", motion: "header-peek-roam", react: "loop-spin", label: "Trick or Treat! 🎃", sfx: "drum", particles: ["🍬", "🎃", "⭐", "✨"] },
        { type: "emoji", glyph: "🍂", motion: "drift-diag", react: "leaf-reveal", revealType: "img", revealSrc: "assets/seasonal/critter-ghost.png", label: "Ú òa! Bé ma siêu cưng! 👻", sfx: "chime", particles: ["🍂", "🍬", "✨", "⭐"] },
      ],
      teachersday: [
        { type: "emoji", glyph: "🌻", motion: "drift-slow", react: "bloom-cascade", label: "Hoa hướng dương tri ân! 🌻", sfx: "chime", particles: ["🌻", "🌼", "💛", "✨"] },
        { type: "emoji", glyph: "✈️", motion: "edge-peek-roam", react: "loop-spin", label: "Máy bay giấy tuổi thơ! ✈️", sfx: "chime", particles: ["⭐", "✨", "📖", "💙"] },
        { type: "emoji", glyph: "📖", motion: "header-peek-roam", react: "bloom-cascade", label: "Ngàn lời chúc 20/11! 📖", sfx: "chime", particles: ["💛", "🌻", "✨", "❤️"] },
      ],
      culture: [
        { type: "img", src: "assets/seasonal/critter-dove.png", motion: "edge-peek-roam", react: "jingle-dash", label: "Chim Lạc bay cao! 🏛️", sfx: "chime", particles: ["✨", "💛", "🪷", "★"] },
        { type: "emoji", glyph: "🪷", motion: "drift-slow", react: "bloom-cascade", label: "Cánh sen di sản Việt! 🪷", sfx: "chime", particles: ["🪷", "🌸", "✨", "💛"] },
        { type: "emoji", glyph: "🥁", motion: "header-peek-roam", react: "jingle-dash", label: "Âm vang Trống Đồng! 🥁", sfx: "drum", particles: ["✦", "💛", "✨", "★"] },
      ],
    };

    const activeActors = new Set();
    const activeKeys = new Set();
    let nextTimer = null;
    let totalSpawnCounter = 0;

    function pickDesiredPoolSize() {
      // Tối thiểu 1 linh vật bay, khoảng 38% có 2 hình bay cùng lúc, hiếm gặp (~10%) xuất hiện tới 3 hình!
      const r = Math.random();
      if (r < 0.52) return 1;
      if (r < 0.9) return 2;
      return 3;
    }
    let desiredPoolSize = 1;

    // Màu sắc, hào quang & dấu ấn riêng biệt cho Quả cầu Bí ẩn (?) theo từng trong 14 dịp lễ!
    const MYSTERY_ORB_THEMES = {
      winter: { charm: "❄️", filter: "hue-rotate(-14deg) saturate(1.12) drop-shadow(0 8px 18px rgba(132, 214, 255, 0.65))", aura: "rgba(164, 226, 255, 0.52)", badgeBg: "#EEF8FF", ring: "#9BD6FF" },
      newyear: { charm: "🎆", filter: "hue-rotate(12deg) saturate(1.25) drop-shadow(0 8px 18px rgba(255, 206, 86, 0.68))", aura: "rgba(255, 218, 108, 0.52)", badgeBg: "#FFF8E4", ring: "#F7C948" },
      spring: { charm: "🧧", filter: "hue-rotate(-28deg) saturate(1.38) drop-shadow(0 8px 18px rgba(244, 96, 88, 0.62))", aura: "rgba(255, 194, 92, 0.54)", badgeBg: "#FFF1EC", ring: "#F45B5B" },
      womensday: { charm: "🌹", filter: "hue-rotate(-48deg) saturate(1.28) drop-shadow(0 8px 18px rgba(246, 128, 168, 0.64))", aura: "rgba(255, 168, 204, 0.54)", badgeBg: "#FFF0F5", ring: "#F484A8" },
      hungkings: { charm: "🥁", filter: "hue-rotate(-18deg) saturate(1.22) drop-shadow(0 8px 18px rgba(224, 156, 52, 0.66))", aura: "rgba(238, 184, 72, 0.52)", badgeBg: "#FBF3E2", ring: "#D49A2A" },
      liberation: { charm: "★", filter: "hue-rotate(-34deg) saturate(1.42) drop-shadow(0 8px 18px rgba(236, 58, 52, 0.64))", aura: "rgba(255, 216, 78, 0.56)", badgeBg: "#DA251D", ring: "#FFDE00" },
      summer: { charm: "☀️", filter: "hue-rotate(148deg) saturate(1.24) brightness(1.04) drop-shadow(0 8px 18px rgba(72, 204, 242, 0.66))", aura: "rgba(92, 218, 250, 0.54)", badgeBg: "#EBF9FF", ring: "#45C4EC" },
      gratitude: { charm: "🪷", filter: "hue-rotate(-62deg) saturate(1.12) drop-shadow(0 8px 18px rgba(228, 154, 186, 0.58))", aura: "rgba(244, 198, 178, 0.48)", badgeBg: "#FDF2F6", ring: "#DF96B4" },
      national: { charm: "★", filter: "hue-rotate(-32deg) saturate(1.45) drop-shadow(0 8px 18px rgba(232, 48, 42, 0.66))", aura: "rgba(255, 218, 82, 0.58)", badgeBg: "#DA251D", ring: "#FFDE00" },
      autumn: { charm: "🌕", filter: "hue-rotate(-108deg) saturate(1.26) drop-shadow(0 8px 18px rgba(176, 122, 238, 0.66))", aura: "rgba(255, 218, 114, 0.54)", badgeBg: "#F4EBFF", ring: "#C495F2" },
      vnwomen: { charm: "🌷", filter: "hue-rotate(-42deg) saturate(1.3) drop-shadow(0 8px 18px rgba(246, 134, 154, 0.64))", aura: "rgba(255, 184, 198, 0.52)", badgeBg: "#FFF1F4", ring: "#F48CA2" },
      halloween: { charm: "🎃", filter: "hue-rotate(232deg) saturate(1.32) drop-shadow(0 8px 18px rgba(168, 92, 236, 0.68))", aura: "rgba(244, 136, 48, 0.54)", badgeBg: "#2E1544", ring: "#F48830" },
      teachersday: { charm: "🌻", filter: "hue-rotate(172deg) saturate(1.18) drop-shadow(0 8px 18px rgba(68, 146, 224, 0.64))", aura: "rgba(250, 212, 98, 0.52)", badgeBg: "#EAF4FF", ring: "#DF9E2C" },
      culture: { charm: "🏛️", filter: "hue-rotate(-10deg) saturate(1.18) drop-shadow(0 8px 18px rgba(212, 152, 54, 0.64))", aura: "rgba(240, 196, 98, 0.5)", badgeBg: "#FAF2E0", ring: "#D49A2A" },
    };

    function clearActiveCritter() {
      clearTimeout(nextTimer);
      nextTimer = null;
      Array.from(activeActors).forEach(function (fn) {
        try { fn(true); } catch (e) {}
      });
      activeActors.clear();
      activeKeys.clear();
      layer.innerHTML = "";
    }

    function spawnBadgeText(x, y, text) {
      const b = document.createElement("div");
      b.className = "critter-badge-pop";
      b.textContent = text;
      const clampedX = Math.max(88, Math.min(window.innerWidth - 88, x));
      const clampedY = Math.max(54, Math.min(window.innerHeight - 64, y - 18));
      b.style.left = clampedX + "px";
      b.style.top = clampedY + "px";
      layer.appendChild(b);
      setTimeout(function () { if (b.parentNode) b.remove(); }, 1300);
    }

    function spawnCritterParticles(x, y, glyphs, cascadeDown) {
      const count = cascadeDown ? 10 : 7;
      for (let i = 0; i < count; i += 1) {
        const p = document.createElement("span");
        p.className = "critter-particle";
        p.textContent = glyphs[i % glyphs.length];
        p.style.left = x + "px";
        p.style.top = y + "px";
        p.style.opacity = "1";
        layer.appendChild(p);
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spread = cascadeDown ? 58 + Math.random() * 68 : 42 + Math.random() * 54;
        const dx = Math.cos(angle) * spread;
        const dy = cascadeDown
          ? Math.sin(angle) * 34 + 130 + Math.random() * 140
          : Math.sin(angle) * spread - 18;
        const rot = (Math.random() - 0.5) * 340;
        const dur = cascadeDown ? 1650 + Math.random() * 700 : 760 + Math.random() * 300;
        requestAnimationFrame(function () {
          p.style.transition =
            "transform " + (dur / 1000).toFixed(2) + "s cubic-bezier(0.22, 0.9, 0.32, 1), opacity " + (dur / 1000).toFixed(2) + "s ease-in";
          p.style.transform =
            "translate3d(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px, 0) rotate(" + rot.toFixed(0) + "deg) scale(" + (cascadeDown ? 0.85 : 0.45) + ")";
          p.style.opacity = "0";
        });
        setTimeout(function () { if (p.parentNode) p.remove(); }, dur + 80);
      }
    }

    function pickHeaderAnchorY() {
      const vh = window.innerHeight;
      const headers = document.querySelectorAll(".section-header, .hero-card, .closing-card");
      const visible = [];
      for (let i = 0; i < headers.length; i += 1) {
        const r = headers[i].getBoundingClientRect();
        if (r.top > 80 && r.top < vh - 140) visible.push(r.top);
      }
      if (visible.length) {
        return visible[Math.floor(Math.random() * visible.length)];
      }
      return 110 + Math.random() * Math.max(120, vh - 260);
    }

    function scheduleNext(customDelay) {
      clearTimeout(nextTimer);
      if (activeActors.size >= desiredPoolSize) return;
      const delay = typeof customDelay === "number"
        ? customDelay
        : activeActors.size === 0
        ? 3800 + Math.random() * 2600
        : 2400 + Math.random() * 3400;
      nextTimer = setTimeout(spawnOneCritter, delay);
    }

    function spawnOneCritter() {
      if (isMediaViewerBusy()) {
        scheduleNext(4500);
        return;
      }
      if (activeActors.size >= desiredPoolSize) return;

      const season = resolveSeasonName(activeSeasonMode);
      const list = CRITTERS_BY_SEASON[season] || CRITTERS_BY_SEASON.winter;
      if (!list.length) return;
      totalSpawnCounter += 1;

      // Luôn chọn sinh vật/biểu tượng KHÁC với những con đang bay trên màn hình; định kỳ thả Quả cầu Bí ẩn 3D (?) to & bay chậm quý phái!
      let cfg = null;
      let actorKey = "";
      const wantMystery = !activeKeys.has("mystery") && (totalSpawnCounter % 3 === 2 || (activeActors.size >= 1 && Math.random() < 0.24));
      if (wantMystery) {
        actorKey = "mystery";
        cfg = {
          type: "mystery",
          src: "assets/seasonal/mystery-orb-3d.png",
          motion: "edge-peek-roam",
          react: "mystery-open",
          label: "✦ Mở bí mật về Haha!",
          sfx: "chime",
          particles: ["✦", "✨", "?", "💛"],
        };
      } else {
        const candidates = [];
        for (let i = 0; i < list.length; i += 1) {
          const k = season + ":" + i;
          if (!activeKeys.has(k)) candidates.push({ idx: i, key: k });
        }
        const pickPool = candidates.length ? candidates : [{ idx: Math.floor(Math.random() * list.length), key: season + ":fallback" }];
        const chosen = pickPool[Math.floor(Math.random() * pickPool.length)];
        actorKey = chosen.key;
        cfg = list[chosen.idx];
      }
      activeKeys.add(actorKey);

      const isMysteryOrb = cfg.type === "mystery";
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const actor = document.createElement("button");
      actor.type = "button";
      actor.className = "critter-actor" + (isMysteryOrb ? " is-mystery" : "");
      actor.setAttribute(
        "aria-label",
        isMysteryOrb
          ? "Quả cầu Bí ẩn về bé Haha — chạm để khám phá ảnh hoặc sự thật ngẫu nhiên!"
          : "Bất ngờ nhỏ của lễ hội — chạm thử xem!"
      );

      if (isMysteryOrb) {
        const orbStyle = MYSTERY_ORB_THEMES[season] || MYSTERY_ORB_THEMES.winter;
        actor.style.setProperty("--orb-filter", orbStyle.filter);
        actor.style.setProperty("--orb-aura", orbStyle.aura);
        actor.style.setProperty("--orb-badge-bg", orbStyle.badgeBg);
        actor.style.setProperty("--orb-badge-ring", orbStyle.ring);
        const im = document.createElement("img");
        im.className = "critter-sprite-img";
        im.src = cfg.src;
        im.alt = "";
        im.decoding = "async";
        im.onerror = function () {
          actor.innerHTML = "";
          actor.appendChild(el("span", "critter-mystery-orb"));
        };
        actor.appendChild(im);
        const charm = el("span", "mystery-orb-charm", orbStyle.charm);
        if (season === "liberation" || season === "national") {
          charm.style.color = "#FFDE00";
          charm.style.fontWeight = "800";
        }
        actor.appendChild(charm);
      } else if (cfg.type === "img") {
        const im = document.createElement("img");
        im.className = "critter-sprite-img";
        im.src = cfg.src;
        im.alt = "";
        im.decoding = "async";
        actor.appendChild(im);
      } else if (cfg.type === "bubble") {
        actor.appendChild(el("span", "critter-soap-bubble"));
      } else {
        actor.appendChild(el("span", "critter-emoji-glyph", cfg.glyph || "✦"));
      }

      layer.appendChild(actor);

      let fromLeft = Math.random() < 0.5;
      // Quả cầu Bí ẩn (?) bay nặng nề & chậm rãi quý phái (0.45x) như 1 món quà đặc biệt!
      const speedMult = isMysteryOrb ? 0.45 : (Math.random() < 0.32 ? 1.24 : 1.0);
      const actorW = isMysteryOrb ? 64 : 44;
      let x = fromLeft ? -actorW : vw + actorW;
      let y = 110 + Math.random() * Math.max(120, vh - 260);
      let vx = 0;
      let vy = 0;
      let curveAy = 0;
      let rot = 0;
      let scale = 1;
      let phase = Math.random() * Math.PI * 2;
      let alive = true;
      let hit = false;
      let rafId = null;
      let returnTimer = null;
      let startTs = performance.now();
      let passStartTs = startTs;
      let isFlyingCritter = cfg.motion === "edge-peek-roam" || cfg.motion === "header-peek-roam";
      let peekMode = isFlyingCritter;
      const peekDuration = peekMode ? (isMysteryOrb ? 6200 : 5200) : 0;
      let peekEdgeX = fromLeft ? 4 : vw - actorW - 4;
      let peekHideX = fromLeft ? -(actorW + 4) : vw + 8;
      let anchorY = cfg.motion === "header-peek-roam" ? pickHeaderAnchorY() : y;
      // Bay lặp lại nhiều lần (3–5 lượt với linh vật bay, 2–4 lượt với bóng/hoa/lá) để gây tò mò cho tới khi được chạm!
      let remainingReturns = isFlyingCritter
        ? 3 + Math.floor(Math.random() * 3)
        : 2 + Math.floor(Math.random() * 3);

      function configureNonFlyingPass() {
        const curVw = window.innerWidth;
        const curVh = window.innerHeight;
        fromLeft = Math.random() < 0.5;
        if (cfg.motion === "float-up") {
          x = 34 + Math.random() * Math.max(100, curVw - 86);
          y = curVh + 36;
          vx = (Math.random() - 0.5) * 0.6;
          vy = -(0.85 + Math.random() * 0.55) * speedMult;
        } else if (cfg.motion === "drift-diag") {
          x = fromLeft ? 20 + Math.random() * (curVw * 0.45) : curVw * 0.5 + Math.random() * (curVw * 0.42);
          y = -36;
          vx = (fromLeft ? 0.65 : -0.65) * speedMult;
          vy = (0.85 + Math.random() * 0.45) * speedMult;
        } else {
          x = 34 + Math.random() * Math.max(100, curVw - 86);
          y = -36;
          vx = (Math.random() - 0.5) * 0.42;
          vy = (0.62 + Math.random() * 0.34) * speedMult;
        }
        peekMode = false;
      }

      function configureFlightVector(launchFromPeek) {
        const curVw = window.innerWidth;
        const curVh = window.innerHeight;
        const spd = (1.15 + Math.random() * 0.6) * speedMult;

        if (launchFromPeek) {
          // Vừa ló xong thì bay chéo lên hoặc chéo xuống uốn lượn chứ tuyệt đối không bay ngang thẳng đuột!
          const goUp = anchorY > curVh * 0.44 ? true : Math.random() < 0.45;
          vx = (fromLeft ? 1 : -1) * (spd * (0.85 + Math.random() * 0.35));
          vy = (goUp ? -1 : 1) * (spd * (0.78 + Math.random() * 0.42));
          curveAy = (goUp ? -0.0055 : -0.009) * (isMysteryOrb ? 0.35 : 1);
          return;
        }

        // Lượt bay quay lại sau vài giây: chọn ngẫu nhiên 1 trong 4 quỹ đạo bay chéo / bay lên / uốn cung!
        const route = Math.floor(Math.random() * 4);
        fromLeft = Math.random() < 0.5;
        if (route === 0) {
          x = fromLeft ? -actorW : curVw + actorW;
          y = curVh * (0.58 + Math.random() * 0.28);
          vx = (fromLeft ? 1 : -1) * (spd * (0.95 + Math.random() * 0.3));
          vy = -(spd * (0.82 + Math.random() * 0.45));
          curveAy = -0.004 * (isMysteryOrb ? 0.35 : 1);
        } else if (route === 1) {
          x = fromLeft ? -actorW : curVw + actorW;
          y = curVh * (0.12 + Math.random() * 0.28);
          vx = (fromLeft ? 1 : -1) * (spd * (0.95 + Math.random() * 0.32));
          vy = spd * (0.72 + Math.random() * 0.42);
          curveAy = -0.0085 * (isMysteryOrb ? 0.35 : 1);
        } else if (route === 2) {
          x = curVw * (0.18 + Math.random() * 0.64);
          y = curVh + actorW;
          vx = (fromLeft ? 1 : -1) * (spd * (0.45 + Math.random() * 0.4));
          vy = -(spd * (1.05 + Math.random() * 0.45));
          curveAy = 0;
        } else {
          peekEdgeX = fromLeft ? 4 : curVw - actorW - 4;
          peekHideX = fromLeft ? -(actorW + 4) : curVw + 8;
          anchorY = pickHeaderAnchorY();
          x = peekHideX;
          y = anchorY;
          peekMode = true;
          configureFlightVector(true);
          return;
        }
        peekMode = false;
      }

      if (cfg.motion === "float-up") {
        x = 34 + Math.random() * Math.max(100, vw - 86);
        y = vh + 36;
        vx = (Math.random() - 0.5) * 0.55;
        vy = -(0.85 + Math.random() * 0.55) * speedMult;
      } else if (cfg.motion === "drift-diag") {
        x = fromLeft ? 20 + Math.random() * (vw * 0.45) : vw * 0.5 + Math.random() * (vw * 0.42);
        y = -36;
        vx = (fromLeft ? 0.65 : -0.65) * speedMult;
        vy = (0.85 + Math.random() * 0.45) * speedMult;
      } else if (cfg.motion === "drift-slow") {
        x = 34 + Math.random() * Math.max(100, vw - 86);
        y = -36;
        vx = (Math.random() - 0.5) * 0.38;
        vy = (0.62 + Math.random() * 0.34) * speedMult;
      } else {
        y = anchorY;
        x = peekHideX;
        configureFlightVector(true);
      }

      const maxPassMs = isMysteryOrb ? 26000 : cfg.motion === "drift-slow" ? 16000 : 15500;
      let curPeekDur = peekDuration;

      function finishActor(silent) {
        if (!alive) return;
        alive = false;
        cancelAnimationFrame(rafId);
        window.removeEventListener("resize", onActorResize);
        if (returnTimer) {
          clearTimeout(returnTimer);
          returnTimer = null;
        }
        if (actor.parentNode) actor.remove();
        activeActors.delete(finishActor);
        activeKeys.delete(actorKey);
        if (!silent) {
          desiredPoolSize = pickDesiredPoolSize();
          scheduleNext();
        }
      }
      activeActors.add(finishActor);

      // Nếu chưa đủ số lượng mục tiêu (2 con, hoặc hiếm gặp 3 con) -> tự gọi thêm bạn đồng hành sau 2.2–4.2 giây!
      if (activeActors.size < desiredPoolSize) {
        scheduleNext(2200 + Math.random() * 2000);
      }

      function scheduleReturnPass() {
        remainingReturns -= 1;
        actor.style.opacity = "0";
        actor.style.pointerEvents = "none";
        const waitMs = 1900 + Math.random() * 1400; // Ra khỏi màn hình 1.9–3.3 giây rồi bay ngược vào lại gây tò mò!
        returnTimer = setTimeout(function () {
          returnTimer = null;
          if (!alive || hit || isMediaViewerBusy()) {
            finishActor();
            return;
          }
          passStartTs = performance.now();
          curPeekDur = 3600;
          if (isFlyingCritter) {
            configureFlightVector(false);
          } else {
            configureNonFlyingPass();
          }
          actor.style.opacity = "1";
          actor.style.pointerEvents = "auto";
          rafId = requestAnimationFrame(tick);
        }, waitMs);
      }

      let lastTickTs = 0;
      let cachedBoundsW = window.innerWidth;
      let cachedBoundsH = window.innerHeight;
      function onActorResize() {
        cachedBoundsW = window.innerWidth;
        cachedBoundsH = window.innerHeight;
      }
      window.addEventListener("resize", onActorResize, { passive: true });

      function tick(ts) {
        if (!alive) return;
        if (isMediaViewerBusy()) {
          finishActor();
          return;
        }
        const dtScale = lastTickTs ? Math.min(1.85, Math.max(0.5, (ts - lastTickTs) / 16.67)) : 1;
        lastTickTs = ts;
        const elapsed = ts - passStartTs;
        phase += (isMysteryOrb ? 0.036 : 0.062) * dtScale;

        if (!hit) {
          if (elapsed > maxPassMs) {
            if (remainingReturns > 0) {
              scheduleReturnPass();
            } else {
              finishActor();
            }
            return;
          }
          if (peekMode && elapsed < curPeekDur) {
            // Ló ra chậm rãi -> CHỮNG LẠI vài giây nhìn nghiêng qua lại tò mò -> thụt nhẹ vào -> rồi mới vút bay ra!
            const p = elapsed / curPeekDur;
            let k = 0;
            let lookRot = 0;
            let breath = 1;
            if (p < 0.16) {
              // 1. Từ từ ló đầu ra khỏi mép
              const u = p / 0.16;
              k = 1 - Math.pow(1 - u, 3);
              lookRot = (fromLeft ? 8 : -8) * k;
            } else if (p < 0.66) {
              // 2. Chững lại nhìn ngó xung quanh 2–3 giây (nghiêng đầu trái/phải siêu cưng!)
              k = 1;
              const q = (p - 0.16) / 0.5;
              lookRot = Math.sin(q * Math.PI * 2.5) * 14;
              breath = 1 + Math.sin(q * Math.PI * 3) * 0.045;
            } else if (p < 0.82) {
              // 3. Thụt nhẹ vào ẩn mình chút xíu
              const u = (p - 0.66) / 0.16;
              k = 1 - u * 0.92;
              lookRot = (fromLeft ? -6 : 6) * u;
            } else {
              // 4. Ló ra nhanh lấy đà chuẩn bị bay chéo vút vào màn hình!
              const u = (p - 0.82) / 0.18;
              k = 0.08 + u * 0.92;
              lookRot = (fromLeft ? 12 : -12) * u;
            }
            x = peekHideX + (peekEdgeX - peekHideX) * k;
            y = anchorY + Math.sin(phase * 0.9) * 2.5;
            rot = lookRot;
            scale = breath;
          } else {
            scale = 1;
            if (isFlyingCritter) {
              vy += curveAy;
              vy = Math.max(isMysteryOrb ? -1.1 : -2.6, Math.min(isMysteryOrb ? 1.1 : 2.4, vy));
              x += vx + Math.cos(phase * 0.85) * (isMysteryOrb ? 0.25 : 0.55);
              y += vy + Math.sin(phase * (isMysteryOrb ? 0.75 : 1.3)) * (isMysteryOrb ? 0.72 : 1.15);
              const tilt = Math.max(-24, Math.min(24, vy * (isMysteryOrb ? 5 : 8.5)));
              rot = isMysteryOrb ? Math.sin(phase * 0.8) * 6 : (vx >= 0 ? tilt : -tilt) + Math.sin(phase * 1.8) * 7;
            } else if (cfg.motion === "float-up") {
              x += vx + Math.sin(phase) * 0.85;
              y += vy;
              rot = Math.sin(phase * 0.9) * 8;
            } else {
              x += vx + Math.sin(phase * 0.95) * 0.82;
              y += vy;
              rot = Math.sin(phase) * 20;
            }
            const curVw = cachedBoundsW;
            const curVh = cachedBoundsH;
            if (x < -75 || x > curVw + 75 || y < -85 || y > curVh + 85) {
              if (remainingReturns > 0) {
                scheduleReturnPass();
              } else {
                finishActor();
              }
              return;
            }
          }
          const flipX = vx < 0 && cfg.type === "img" ? -1 : 1;
          actor.style.transform =
            "translate3d(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px, 0) rotate(" + rot.toFixed(1) + "deg) scale(" + (flipX * scale).toFixed(3) + ", " + scale.toFixed(3) + ")";
          rafId = requestAnimationFrame(tick);
        }
      }

      actor.addEventListener("pointerdown", function (ev) {
        if (hit || !alive) return;
        ev.stopPropagation();
        hit = true;
        actor.classList.add("is-hit");
        hapticTap(12);
        playCritterSfx(cfg.sfx || "chime");
        try {
          const hitSeason = resolveSeasonName(activeSeasonMode);
          if (cfg.react === "mystery-open") {
            window.dispatchEvent(new CustomEvent("haha:collect-discover", { detail: { kind: "mystery", season: hitSeason } }));
          } else {
            const cIdx = typeof actorKey === "string" && actorKey.indexOf(":") !== -1 ? Number(actorKey.split(":")[1]) : 0;
            window.dispatchEvent(new CustomEvent("haha:collect-discover", { detail: { kind: "critter", season: hitSeason, index: isNaN(cIdx) ? 0 : cIdx } }));
          }
        } catch (e) {}
        const cx = x + 22;
        const cy = y + 22;
        spawnBadgeText(cx, cy, cfg.label || "✦ Bất ngờ nhỏ!");

        if (cfg.react === "mystery-open") {
          spawnCritterParticles(cx, cy, cfg.particles || ["✦", "✨", "💛"], false);
          actor.style.transition = "transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.36s ease";
          actor.style.transform = "translate3d(" + x.toFixed(1) + "px, " + (y - 14).toFixed(1) + "px, 0) scale(1.65)";
          actor.style.opacity = "0";
          setTimeout(function () {
            finishActor();
            openMysterySurprise();
          }, 340);
        } else if (cfg.react === "angry-zip") {
          spawnCritterParticles(cx, cy, cfg.particles || ["💢", "✨"], false);
          // Rung giận dỗi rõ ràng rồi bay chéo đi với tốc độ vừa mắt để người xem kịp ngắm!
          let shakeCount = 0;
          const shakeInt = setInterval(function () {
            shakeCount += 1;
            const ox = (shakeCount % 2 === 0 ? 5 : -5);
            actor.style.transform =
              "translate3d(" + (x + ox).toFixed(1) + "px, " + (y - 4).toFixed(1) + "px, 0) scale(1.22)";
            if (shakeCount >= 8) {
              clearInterval(shakeInt);
              const exitX = x < vw / 2 ? vw + 120 : -120;
              const exitY = Math.max(20, y - 140);
              actor.style.transition = "transform 1.18s cubic-bezier(0.32, 0.08, 0.78, 0.45), opacity 1.18s ease";
              actor.style.transform = "translate3d(" + exitX + "px, " + exitY + "px, 0) rotate(24deg) scale(0.88)";
              actor.style.opacity = "0";
              setTimeout(finishActor, 1240);
            }
          }, 52);
        } else if (cfg.react === "bubble-pop") {
          spawnCritterParticles(cx, cy, cfg.particles || ["💧", "✨"], false);
          actor.style.transition = "transform 0.24s ease-out, opacity 0.24s ease-out";
          actor.style.transform = "translate3d(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px, 0) scale(1.5)";
          actor.style.opacity = "0";
          setTimeout(finishActor, 280);
        } else if (cfg.react === "leaf-reveal") {
          // Lá rụng xuống nhẹ nhàng, lộ chú ve sầu (hoặc đom đóm/bé ma) nhún cánh rồi mới thong thả bay chéo đi!
          spawnCritterParticles(cx, cy, cfg.particles || ["🍃", "✨"], true);
          actor.style.transition = "transform 0.95s ease-in, opacity 0.95s ease-in";
          actor.style.transform = "translate3d(" + (x + 28).toFixed(1) + "px, " + (y + 145).toFixed(1) + "px, 0) rotate(140deg) scale(0.6)";
          actor.style.opacity = "0";

          const rev = document.createElement("div");
          rev.className = "critter-actor is-hit";
          if (cfg.revealType === "img" && cfg.revealSrc) {
            const im = document.createElement("img");
            im.className = "critter-sprite-img";
            im.src = cfg.revealSrc;
            im.alt = "";
            rev.appendChild(im);
          } else {
            rev.appendChild(el("span", "critter-emoji-glyph", cfg.revealGlyph || "✨"));
          }
          rev.style.transform = "translate3d(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px, 0) scale(0.4)";
          layer.appendChild(rev);
          requestAnimationFrame(function () {
            rev.style.transition = "transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)";
            rev.style.transform = "translate3d(" + x.toFixed(1) + "px, " + (y - 18).toFixed(1) + "px, 0) scale(1.22)";
          });
          setTimeout(function () {
            const exitX = x < vw / 2 ? vw + 110 : -110;
            const exitY = Math.max(10, y - 160);
            rev.style.transition = "transform 1.48s cubic-bezier(0.28, 0.08, 0.72, 0.42), opacity 1.48s ease";
            rev.style.transform = "translate3d(" + exitX + "px, " + exitY + "px, 0) rotate(-18deg) scale(0.88)";
            rev.style.opacity = "0";
          }, 640);
          setTimeout(function () {
            if (rev.parentNode) rev.remove();
            finishActor();
          }, 2180);
        } else if (cfg.react === "bloom-cascade") {
          // Hoa nở bung rạng rỡ rồi tỏa 10 cánh hoa rơi chậm xuống hết màn hình!
          spawnCritterParticles(cx, cy, cfg.particles || ["🌸", "✨"], true);
          actor.style.transition = "transform 0.62s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.68s ease";
          actor.style.transform = "translate3d(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px, 0) scale(1.68) rotate(24deg)";
          actor.style.opacity = "0";
          setTimeout(finishActor, 720);
        } else if (cfg.react === "loop-spin") {
          spawnCritterParticles(cx, cy, cfg.particles || ["⭐", "✨"], false);
          const exitX = x < vw / 2 ? vw + 110 : -110;
          actor.style.transition = "transform 1.45s cubic-bezier(0.24, 0.72, 0.42, 1), opacity 1.45s ease";
          actor.style.transform = "translate3d(" + exitX + "px, " + Math.max(24, y - 130) + "px, 0) rotate(540deg) scale(0.82)";
          actor.style.opacity = "0";
          setTimeout(finishActor, 1520);
        } else {
          // jingle-dash: bật nhảy vui vẻ rồi thong thả lướt chéo ra ngoài để kịp ngắm!
          spawnCritterParticles(cx, cy, cfg.particles || ["✨", "⭐"], false);
          actor.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)";
          actor.style.transform = "translate3d(" + x.toFixed(1) + "px, " + (y - 22).toFixed(1) + "px, 0) scale(1.22)";
          setTimeout(function () {
            const exitX = x < vw / 2 ? vw + 110 : -110;
            actor.style.transition = "transform 1.38s cubic-bezier(0.24, 0.72, 0.38, 1), opacity 1.38s ease";
            actor.style.transform = "translate3d(" + exitX + "px, " + Math.max(24, y - 125) + "px, 0) rotate(18deg) scale(0.95)";
            actor.style.opacity = "0";
          }, 260);
          setTimeout(finishActor, 1680);
        }
      });

      rafId = requestAnimationFrame(tick);
    }

    // Canh chừng liên tục: hễ người dùng mở ảnh chi tiết (Lightbox/Story/Cinema/Mystery) hay phát video -> lập tức ẩn & tạm dừng toàn bộ!
    setInterval(function () {
      const busy = isMediaViewerBusy();
      layer.classList.toggle("is-paused", busy);
      if (busy && activeActors.size > 0) {
        clearActiveCritter();
      } else if (!busy && activeActors.size < desiredPoolSize && !nextTimer) {
        scheduleNext(1800);
      }
    }, 550);

    // Khi đổi chủ đề lễ hội -> xóa ngay sinh vật chủ đề cũ & ra mắt đồng thời 2–3 sinh vật của chủ đề mới!
    window.addEventListener("haha:theme-changed", function () {
      clearActiveCritter();
      desiredPoolSize = pickDesiredPoolSize();
      scheduleNext(4500 + Math.random() * 2000);
    });

    // Bắt đầu nhẹ nhàng sau khi mở trang 5.5 giây với 2 bạn bay đồng hành (thỉnh thoảng 3!)
    desiredPoolSize = pickDesiredPoolSize();
    scheduleNext(5500);
  }

  /* --------------------------------------------------------------------------
     HIỆU ỨNG SPOTLIGHT TỎA SÁNG GÂY CHÚ Ý KHI LƯỚT TỚI LÁ THƯ, QUẺ & HỘP QUÀ
     - Áp dụng đồng bộ cho cả 14 dịp lễ với bảng màu ánh sáng & hình 3D Nano Banana riêng biệt!
     - Lá thư: nâng nhẹ, tỏa hào quang & vệt sáng, xung quanh tối dịu thoáng qua
     - Quẻ năng lượng: tương tự lá thư + rung rung lắc nhẹ kích thích cào quẻ
     - Hộp quà bí mật: bản đặc biệt ấn tượng nhất (tối dịu sâu hơn, 2 vòng hào quang, 14 hình 3D bay lượn + chuông lấp lánh!)
     -------------------------------------------------------------------------- */
  function initScrollSpotlights() {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) return;
    const dimmer = document.getElementById("spotlight-dimmer");
    const fxLayer = document.getElementById("spotlight-fx-layer");
    if (!dimmer || !fxLayer) return;

    const SPOTLIGHT_THEMES = {
      winter: {
        glow: "rgba(255, 226, 134, 0.72)",
        ring: "radial-gradient(circle, rgba(255, 240, 178, 0.52) 0%, rgba(164, 220, 255, 0.24) 48%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(255, 244, 198, 0.92), transparent)",
        sprites: ["assets/seasonal/fx-golden-starburst-3d.png", "assets/seasonal/critter-reindeer.png", "assets/seasonal/icon-xmas-tree.png"],
        glyphs: ["❄", "✦", "❅", "⭐"],
      },
      newyear: {
        glow: "rgba(255, 214, 92, 0.78)",
        ring: "radial-gradient(circle, rgba(255, 224, 114, 0.56) 0%, rgba(255, 118, 92, 0.24) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(255, 230, 128, 0.95), transparent)",
        sprites: ["assets/seasonal/fx-golden-starburst-3d.png", "assets/seasonal/icon-tet-lantern.png"],
        glyphs: ["🎆", "✨", "⭐", "🥂"],
      },
      spring: {
        glow: "rgba(255, 196, 98, 0.76)",
        ring: "radial-gradient(circle, rgba(255, 214, 108, 0.55) 0%, rgba(244, 108, 124, 0.28) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(255, 216, 118, 0.94), transparent)",
        sprites: ["assets/seasonal/fx-rose-petals-3d.png", "assets/seasonal/icon-tet-lixi.png", "assets/seasonal/critter-lion.png"],
        glyphs: ["🌸", "🌼", "🧧", "✨"],
      },
      womensday: {
        glow: "rgba(246, 138, 172, 0.74)",
        ring: "radial-gradient(circle, rgba(255, 186, 208, 0.56) 0%, rgba(248, 214, 150, 0.26) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(255, 198, 220, 0.94), transparent)",
        sprites: ["assets/seasonal/fx-rose-petals-3d.png", "assets/seasonal/critter-butterfly.png"],
        glyphs: ["🌹", "🌸", "💖", "🌷"],
      },
      hungkings: {
        glow: "rgba(242, 196, 86, 0.76)",
        ring: "radial-gradient(circle, rgba(248, 208, 102, 0.54) 0%, rgba(196, 52, 42, 0.24) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(248, 212, 118, 0.95), transparent)",
        sprites: ["assets/seasonal/icon-dongson-drum.png", "assets/seasonal/fx-red-flag-3d.png", "assets/seasonal/critter-dove.png"],
        glyphs: ["★", "🪷", "✦", "🥁"],
      },
      liberation: {
        glow: "rgba(255, 214, 72, 0.8)",
        ring: "radial-gradient(circle, rgba(255, 220, 88, 0.56) 0%, rgba(218, 37, 29, 0.28) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(255, 226, 98, 0.96), transparent)",
        sprites: ["assets/seasonal/fx-red-flag-3d.png", "assets/seasonal/critter-dove.png", "assets/seasonal/fx-golden-starburst-3d.png"],
        glyphs: ["★", "🍂", "✨", "🎉"],
      },
      summer: {
        glow: "rgba(96, 210, 246, 0.76)",
        ring: "radial-gradient(circle, rgba(255, 232, 128, 0.5) 0%, rgba(72, 202, 242, 0.3) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(168, 240, 255, 0.95), transparent)",
        sprites: ["assets/seasonal/fx-summer-breeze-leaf-3d.png", "assets/seasonal/critter-bee.png", "assets/seasonal/icon-summer-sun.png"],
        glyphs: ["🍃", "🌼", "🫧", "☀️"],
      },
      gratitude: {
        glow: "rgba(240, 198, 134, 0.72)",
        ring: "radial-gradient(circle, rgba(255, 216, 168, 0.52) 0%, rgba(218, 148, 178, 0.24) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(255, 228, 182, 0.92), transparent)",
        sprites: ["assets/seasonal/icon-lotus-pink.png", "assets/seasonal/fx-golden-starburst-3d.png"],
        glyphs: ["🪷", "🕯️", "✨", "🌸"],
      },
      national: {
        glow: "rgba(255, 212, 68, 0.82)",
        ring: "radial-gradient(circle, rgba(255, 222, 84, 0.56) 0%, rgba(218, 37, 29, 0.3) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(255, 228, 102, 0.96), transparent)",
        sprites: ["assets/seasonal/fx-red-flag-3d.png", "assets/seasonal/critter-dove.png", "assets/seasonal/fx-golden-starburst-3d.png"],
        glyphs: ["★", "🍁", "✨", "🎆"],
      },
      autumn: {
        glow: "rgba(255, 214, 108, 0.78)",
        ring: "radial-gradient(circle, rgba(255, 224, 126, 0.56) 0%, rgba(162, 108, 228, 0.28) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(255, 232, 142, 0.95), transparent)",
        sprites: ["assets/seasonal/icon-midautumn-moon.png", "assets/seasonal/critter-bunny.png", "assets/seasonal/fx-golden-starburst-3d.png"],
        glyphs: ["🏮", "🌕", "⭐", "✨"],
      },
      vnwomen: {
        glow: "rgba(248, 146, 176, 0.76)",
        ring: "radial-gradient(circle, rgba(255, 192, 214, 0.56) 0%, rgba(252, 206, 166, 0.28) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(255, 206, 224, 0.94), transparent)",
        sprites: ["assets/seasonal/fx-rose-petals-3d.png", "assets/seasonal/critter-butterfly.png"],
        glyphs: ["🌷", "🌹", "💖", "🌸"],
      },
      halloween: {
        glow: "rgba(248, 144, 52, 0.78)",
        ring: "radial-gradient(circle, rgba(255, 172, 74, 0.52) 0%, rgba(146, 86, 224, 0.32) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(255, 216, 118, 0.95), transparent)",
        sprites: ["assets/seasonal/critter-ghost.png", "assets/seasonal/fx-golden-starburst-3d.png"],
        glyphs: ["🎃", "🍬", "✨", "⭐"],
      },
      teachersday: {
        glow: "rgba(246, 198, 76, 0.78)",
        ring: "radial-gradient(circle, rgba(255, 224, 116, 0.54) 0%, rgba(76, 148, 226, 0.28) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(255, 232, 146, 0.95), transparent)",
        sprites: ["assets/seasonal/fx-golden-starburst-3d.png", "assets/seasonal/icon-summer-sun.png"],
        glyphs: ["🌻", "📖", "✨", "⭐"],
      },
      culture: {
        glow: "rgba(236, 186, 78, 0.76)",
        ring: "radial-gradient(circle, rgba(246, 206, 108, 0.54) 0%, rgba(168, 92, 42, 0.26) 50%, transparent 72%)",
        streak: "linear-gradient(90deg, transparent, rgba(248, 216, 132, 0.94), transparent)",
        sprites: ["assets/seasonal/icon-dongson-drum.png", "assets/seasonal/icon-lotus-pink.png", "assets/seasonal/fx-golden-starburst-3d.png"],
        glyphs: ["🥁", "🪷", "✦", "✨"],
      },
    };

    const seenSpotlights = new Set(); // Ghi nhớ theo "season:key" trong phiên hiện tại -> mỗi chủ đề sáng 1 lần đầu, quay lại không lặp, F5 mới lặp lại!
    let busy = false;
    let activeTargetEl = null;
    let activeTimers = [];

    function clearTimers() {
      activeTimers.forEach(clearTimeout);
      activeTimers = [];
    }

    function cancelActiveSpotlight() {
      clearTimers();
      busy = false;
      activeTargetEl = null;
      dimmer.classList.remove("is-active", "is-epic");
      fxLayer.innerHTML = "";
      document.querySelectorAll(".is-spotlight-active").forEach(function (n) { n.classList.remove("is-spotlight-active"); });
      document.querySelectorAll(".has-spotlight-child").forEach(function (n) { n.classList.remove("has-spotlight-child"); });
    }

    function spawnSpotlightBurst(targetEl, kind, seenKey) {
      if (document.body.classList.contains("no-scroll") || window.__hahaGamePlaying) return false;
      const rect = targetEl.getBoundingClientRect();
      const vh0 = window.innerHeight || 720;
      if (rect.width < 40 || rect.height < 40 || rect.bottom < vh0 * 0.18 || rect.top > vh0 * 0.86) return false;
      if (seenKey) seenSpotlights.add(seenKey);
      const season = resolveSeasonName(activeSeasonMode);
      const st = SPOTLIGHT_THEMES[season] || SPOTLIGHT_THEMES.winter;
      const isEpic = kind === "gift";
      const isMob = isCompactMobile();
      const durMs = isEpic ? 2700 : 2400;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      busy = true;
      activeTargetEl = targetEl;
      targetEl.style.setProperty("--spot-glow", st.glow);

      // Nâng ĐÚNG khung thẻ (Lá thư / Quẻ / Hộp quà) lên trên lớp tối tĩnh -> ép .reveal.is-visible & triệt tiêu mọi Stacking Context tổ tiên -> 0% bị tối đen!
      if (targetEl.classList.contains("reveal") && !targetEl.classList.contains("is-visible")) {
        targetEl.classList.add("is-visible");
      }
      let anc = targetEl.parentElement;
      while (anc && anc !== document.body) {
        if (anc.classList.contains("reveal") && !anc.classList.contains("is-visible")) {
          anc.classList.add("is-visible");
        }
        anc.classList.add("has-spotlight-child");
        anc = anc.parentElement;
      }
      targetEl.classList.add("is-spotlight-active");
      dimmer.classList.toggle("is-epic", isEpic);
      dimmer.classList.add("is-active");

      const fxFrag = document.createDocumentFragment();

      if (isEpic && typeof festiveAudio !== "undefined" && typeof festiveAudio.playSparkle === "function") {
        festiveAudio.playSparkle();
      }

      // 1. Vầng hào quang sáng tỏa mở rộng quanh lá thư / quẻ / hộp quà (vòng đầu bung ngay ở 0ms — 0% delay!)
      const ringCount = isEpic && !isMob ? 2 : 1;
      for (let rIdx = 0; rIdx < ringCount; rIdx += 1) {
        const spawnRing = function () {
          const ring = document.createElement("div");
          ring.className = "spotlight-aura-ring";
          const diam = Math.min(window.innerWidth * 0.94, Math.max(rect.width, rect.height) * (isEpic ? 1.38 : 1.22));
          ring.style.width = diam + "px";
          ring.style.height = diam + "px";
          ring.style.left = cx + "px";
          ring.style.top = cy + "px";
          ring.style.background = st.ring;
          (rIdx === 0 ? fxFrag : fxLayer).appendChild(ring);
          setTimeout(function () { if (ring.parentNode) ring.remove(); }, 1950);
        };
        if (rIdx === 0) {
          spawnRing();
        } else {
          activeTimers.push(setTimeout(spawnRing, rIdx * 240));
        }
      }

      // 2. Các vệt sáng / luồng gió lướt ngang quanh mục theo đúng màu dịp lễ
      const streakCount = isMob ? (isEpic ? 4 : 3) : (isEpic ? 7 : 5);
      for (let i = 0; i < streakCount; i += 1) {
        const streak = document.createElement("div");
        streak.className = "spotlight-streak";
        const w = 70 + Math.random() * 80;
        const angle = -22 + Math.random() * 44;
        const startX = cx - rect.width * 0.62 + Math.random() * rect.width * 0.36;
        const startY = cy + (Math.random() - 0.5) * rect.height * 0.8;
        streak.style.width = w + "px";
        streak.style.left = startX + "px";
        streak.style.top = startY + "px";
        streak.style.background = st.streak;
        streak.style.transform = "rotate(" + angle.toFixed(1) + "deg) translate3d(-40px, 0, 0)";
        fxFrag.appendChild(streak);
        const delay = i * 35;
        activeTimers.push(
          setTimeout(function () {
            streak.style.transition = "transform 1.1s cubic-bezier(0.22, 1, 0.36, 1), opacity 1.1s ease";
            streak.style.opacity = "0.88";
            streak.style.transform = "rotate(" + angle.toFixed(1) + "deg) translate3d(" + (rect.width * 0.92).toFixed(0) + "px, 0, 0)";
            setTimeout(function () { streak.style.opacity = "0"; }, 720);
          }, delay)
        );
        activeTimers.push(setTimeout(function () { if (streak.parentNode) streak.remove(); }, delay + 1300));
      }

      // 3. Vòng xoáy hình 3D Nano Banana + biểu tượng lễ hội bay tỏa xung quanh!
      const spriteCount = isMob ? (isEpic ? 8 : 6) : (isEpic ? 12 : 8);
      for (let i = 0; i < spriteCount; i += 1) {
        const node = document.createElement("div");
        node.className = "spotlight-sprite";
        const use3dImg = st.sprites.length && (i % 2 === 0 || isEpic && i % 3 !== 2);
        if (use3dImg) {
          const im = document.createElement("img");
          im.src = st.sprites[i % st.sprites.length];
          im.alt = "";
          im.decoding = "async";
          node.appendChild(im);
          const sz = isEpic ? 30 + (i % 3) * 6 : 26 + (i % 3) * 5;
          node.style.width = sz + "px";
          node.style.height = sz + "px";
        } else {
          node.appendChild(el("span", "spot-glyph", st.glyphs[i % st.glyphs.length]));
        }

        const baseAngle = (Math.PI * 2 * i) / spriteCount + (Math.random() - 0.5) * 0.28;
        const rx0 = Math.cos(baseAngle) * (rect.width * 0.24);
        const ry0 = Math.sin(baseAngle) * (rect.height * 0.24);
        const radiusOut = Math.min(window.innerWidth * 0.44, Math.max(rect.width, rect.height) * (isEpic ? 0.72 : 0.62)) + Math.random() * 28;
        const dx = Math.cos(baseAngle) * radiusOut;
        const dy = Math.sin(baseAngle) * radiusOut - (isEpic ? 28 : 16);
        const rotEnd = (Math.random() - 0.5) * 200;

        node.style.left = (cx + rx0 - 16) + "px";
        node.style.top = (cy + ry0 - 16) + "px";
        node.style.opacity = "0";
        node.style.transform = "translate3d(0, 0, 0) scale(0.35)";
        fxFrag.appendChild(node);

        const stagger = i * (isEpic ? 26 : 30);
        activeTimers.push(
          setTimeout(function () {
            node.style.transition =
              "transform " + (isEpic ? "1.95s" : "1.65s") + " cubic-bezier(0.18, 0.84, 0.32, 1), opacity " + (isEpic ? "1.95s" : "1.65s") + " ease";
            node.style.opacity = "1";
            node.style.transform =
              "translate3d(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px, 0) rotate(" + rotEnd.toFixed(0) + "deg) scale(1.08)";
            setTimeout(function () {
              node.style.opacity = "0";
            }, isEpic ? 1280 : 1020);
          }, stagger)
        );
        activeTimers.push(setTimeout(function () { if (node.parentNode) node.remove(); }, stagger + 2100));
      }

      // 3b. Lớp VFX lễ hội bổ trợ toàn khung (luồng gió uốn lượn + lá/cánh hoa/cờ/tuyết/đèn bay khắp màn hình, tự tan sạch khi hết sáng!)
      (function spawnFullScreenFestivalVfx() {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const vfxColorMap = {
          winter: "rgba(198, 236, 255, 0.65)",
          newyear: "rgba(255, 224, 114, 0.7)",
          spring: "rgba(255, 198, 148, 0.66)",
          womensday: "rgba(255, 178, 206, 0.66)",
          hungkings: "rgba(246, 206, 102, 0.66)",
          liberation: "rgba(255, 220, 88, 0.72)",
          summer: "rgba(136, 232, 255, 0.76)",
          gratitude: "rgba(255, 218, 172, 0.62)",
          national: "rgba(255, 222, 86, 0.72)",
          autumn: "rgba(255, 226, 138, 0.66)",
          vnwomen: "rgba(255, 188, 208, 0.66)",
          halloween: "rgba(196, 136, 255, 0.66)",
          teachersday: "rgba(255, 224, 122, 0.68)",
          culture: "rgba(244, 206, 112, 0.66)",
        };
        const windColor = vfxColorMap[season] || vfxColorMap.winter;
        const isUpwardVfx = season === "gratitude" || season === "autumn" || season === "newyear";
        const windCount = isMob ? (isEpic ? 3 : 2) : (isEpic ? 5 : 4);

        // Luồng gió / dải ánh sáng cong uốn lượn bay xuyên qua khung cảnh tối dịu
        const svgNS = "http://www.w3.org/2000/svg";
        for (let wIdx = 0; wIdx < windCount; wIdx += 1) {
          const wSvg = document.createElementNS(svgNS, "svg");
          wSvg.setAttribute("class", "spotlight-wind-svg");
          wSvg.setAttribute("viewBox", "0 0 240 60");
          const wLen = Math.min(vw * 0.78, 220 + Math.random() * 140);
          wSvg.style.width = wLen.toFixed(0) + "px";
          wSvg.style.height = "54px";
          const yPos = 60 + ((vh - 140) * (wIdx + 0.5)) / windCount + (Math.random() - 0.5) * 44;
          const fromL = wIdx % 2 === 0;
          wSvg.style.left = (fromL ? -wLen * 0.6 : vw - wLen * 0.4) + "px";
          wSvg.style.top = yPos.toFixed(0) + "px";

          const path = document.createElementNS(svgNS, "path");
          path.setAttribute("d", "M 6 38 Q 70 6, 132 32 T 232 20");
          path.setAttribute("fill", "none");
          path.setAttribute("stroke", windColor);
          path.setAttribute("stroke-width", isEpic ? "3" : "2.3");
          path.setAttribute("stroke-linecap", "round");
          path.setAttribute("stroke-dasharray", "12 6 88 10");
          wSvg.appendChild(path);
          fxFrag.appendChild(wSvg);

          const startShift = fromL ? -40 : 40;
          const endShift = fromL ? vw + wLen * 0.55 : -(vw + wLen * 0.55);
          const tiltDeg = isUpwardVfx ? (fromL ? -14 : 14) : (fromL ? -6 : 6);
          wSvg.style.transform = "translate3d(" + startShift + "px, 0, 0) rotate(" + tiltDeg + "deg)";

          const dly = wIdx * 55;
          activeTimers.push(
            setTimeout(function () {
              wSvg.style.transition = "transform 1.85s cubic-bezier(0.22, 0.85, 0.36, 1), opacity 1.85s ease";
              wSvg.style.opacity = "0.86";
              wSvg.style.transform = "translate3d(" + endShift.toFixed(0) + "px, " + (isUpwardVfx ? -70 : 18) + "px, 0) rotate(" + tiltDeg + "deg)";
              setTimeout(function () { wSvg.style.opacity = "0"; }, 1180);
            }, dly)
          );
          activeTimers.push(setTimeout(function () { if (wSvg.parentNode) wSvg.remove(); }, dly + 2050));
        }

        // Hạt nguyên liệu đặc trưng từng lễ hội bay khắp màn hình (lá hè, cờ đỏ, cánh hoa, hoa tuyết, đèn lồng...)
        const vfxCount = isMob ? (isEpic ? 9 : 6) : (isEpic ? 16 : 11);
        for (let k = 0; k < vfxCount; k += 1) {
          const item = document.createElement("div");
          item.className = "spotlight-ambient-vfx";
          const useImg = st.sprites.length && k % 3 === 0;
          if (useImg) {
            const im = document.createElement("img");
            im.src = st.sprites[k % st.sprites.length];
            im.alt = "";
            im.decoding = "async";
            const sz = 22 + (k % 3) * 6;
            item.style.width = sz + "px";
            item.style.height = sz + "px";
            item.appendChild(im);
          } else {
            const sp = el("span", "", st.glyphs[k % st.glyphs.length]);
            sp.style.fontSize = (15 + (k % 3) * 4) + "px";
            item.appendChild(sp);
          }

          let sx, sy, ex, ey;
          if (isUpwardVfx) {
            sx = 18 + Math.random() * Math.max(80, vw - 36);
            sy = vh * (0.55 + Math.random() * 0.45);
            ex = sx + (Math.random() - 0.5) * 140;
            ey = sy - (160 + Math.random() * 240);
          } else {
            const leftStart = k % 2 === 0;
            sx = leftStart ? -24 + Math.random() * (vw * 0.45) : vw * 0.55 + Math.random() * (vw * 0.48);
            sy = 30 + Math.random() * Math.max(120, vh - 120);
            ex = sx + (leftStart ? 1 : -1) * (150 + Math.random() * 220);
            ey = sy + (Math.random() - 0.35) * 180;
          }
          const rotEnd = (Math.random() - 0.5) * 320;
          item.style.left = sx.toFixed(0) + "px";
          item.style.top = sy.toFixed(0) + "px";
          item.style.opacity = "0";
          item.style.transform = "translate3d(0, 0, 0) scale(0.5)";
          fxFrag.appendChild(item);

          const stg = k * 32;
          activeTimers.push(
            setTimeout(function () {
              item.style.transition = "transform 1.9s cubic-bezier(0.2, 0.82, 0.32, 1), opacity 1.9s ease";
              item.style.opacity = "0.95";
              item.style.transform =
                "translate3d(" + (ex - sx).toFixed(0) + "px, " + (ey - sy).toFixed(0) + "px, 0) rotate(" + rotEnd.toFixed(0) + "deg) scale(1.06)";
              setTimeout(function () { item.style.opacity = "0"; }, 1220);
            }, stg)
          );
          activeTimers.push(setTimeout(function () { if (item.parentNode) item.remove(); }, stg + 2100));
        }
      })();

      fxLayer.appendChild(fxFrag);

      // 4. Trả toàn bộ màn hình & thẻ về trạng thái sáng bình thường mượt mà (xóa sạch VFX bổ trợ!)
      activeTimers.push(
        setTimeout(function () {
          dimmer.classList.remove("is-active", "is-epic");
        }, durMs - 550)
      );
      activeTimers.push(
        setTimeout(function () {
          cancelActiveSpotlight();
        }, durMs + 50)
      );
      return true;
    }

    const targets = [
      {
        key: "letter",
        getEl: function () { return document.querySelector("#letter .letter-envelope"); },
        isReady: function (node) { return Boolean(node && !node.hidden); },
      },
      {
        key: "fortune",
        getEl: function () { return document.querySelector("#daily-fortune .fortune-stage"); },
        isReady: function (node) {
          if (!node) return false;
          const cv = node.querySelector(".fortune-scratch-canvas");
          return !cv || !cv.classList.contains("is-cleared");
        },
      },
      {
        key: "gift",
        getEl: function () { return document.querySelector(".chapter-special .gift-box-wrap"); },
        isReady: function (node) { return Boolean(node && !node.classList.contains("is-opened")); },
      },
    ];

    function checkSpotlightsNow() {
      const vh = window.innerHeight || 720;
      if (busy && activeTargetEl) {
        const rLive = activeTargetEl.getBoundingClientRect();
        if (document.body.classList.contains("no-scroll") || rLive.bottom < vh * 0.22 || rLive.top > vh * 0.86) {
          cancelActiveSpotlight();
        }
        return;
      }
      if (busy || window.__hahaGamePlaying || document.body.classList.contains("no-scroll")) return;
      const snowIntro = document.getElementById("snow-intro");
      if (snowIntro && !snowIntro.hidden) return;
      const curSeason = resolveSeasonName(activeSeasonMode);
      for (let i = 0; i < targets.length; i += 1) {
        const t = targets[i];
        const seenKey = curSeason + ":" + t.key;
        if (seenSpotlights.has(seenKey)) continue;
        const node = t.getEl();
        if (!node || !t.isReady(node)) continue;
        const r = node.getBoundingClientRect();
        if (r.height < 40) continue;
        const visTop = Math.max(0, r.top);
        const visBot = Math.min(vh, r.bottom);
        const visRatio = Math.max(0, visBot - visTop) / r.height;
        if (visRatio >= 0.30 && r.top < vh * 0.85 && r.bottom > vh * 0.15) {
          if (spawnSpotlightBurst(node, t.key, seenKey)) {
            break;
          }
        }
      }
    }

    const io = new IntersectionObserver(
      function () {
        checkSpotlightsNow();
      },
      { threshold: [0.15, 0.3, 0.5] }
    );

    targets.forEach(function (t) {
      const elNode = t.getEl();
      if (elNode) {
        elNode.dataset.spotlightKey = t.key;
        io.observe(elNode);
      }
    });

    let spotScrollRaf = false;
    window.addEventListener(
      "scroll",
      function () {
        if (spotScrollRaf) return;
        spotScrollRaf = true;
        requestAnimationFrame(function () {
          spotScrollRaf = false;
          checkSpotlightsNow();
        });
      },
      { passive: true }
    );

    window.__hahaCheckSpotlightsNow = checkSpotlightsNow;

    // Khi chuyển sang chủ đề khác -> chỉ dọn hiệu ứng đang chạy (KHÔNG xóa seenSpotlights!)
    // -> Chủ đề MỚI lần đầu vào vẫn tỏa sáng rực rỡ theo sắc màu chủ đề đó; quay lại chủ đề cũ không lặp nữa; F5 mới lặp lại!
    window.__hahaResetHandlers = window.__hahaResetHandlers || [];
    window.__hahaResetHandlers.push(function () {
      cancelActiveSpotlight();
    });
  }

  /* --------------------------------------------------------------------------
     HIỆU ỨNG CHIỀU SÂU TIÊU ĐỀ MỤC KHI CUỘN QUA GIỮA MÀN HÌNH
     - Cuộn xuống tới giữa màn hình -> tiêu đề hạ nhẹ xuống (+26px) & lùi nhẹ ra sau nội dung
     - Cuộn ngược lên trả về giữa màn hình -> tiêu đề tự nổi trở lại vị trí ban đầu mượt mà!
     -------------------------------------------------------------------------- */
  function initSectionHeaderDepth() {
    if (prefersReducedMotion) return;
    const headers = Array.from(document.querySelectorAll(".section > .container > .section-header"));
    if (!headers.length) return;
    let rafPending = false;

    function updateDepth() {
      rafPending = false;
      const vh = window.innerHeight || 720;
      const isMob = isCompactMobile();
      // Hạ chiều sâu sớm (từ 62% chiều cao) NHƯNG giữ sắc nét 100% ở vùng đọc giữa màn hình (tới tận 80% chiều cao = r.top >= vh * 0.20)!
      // Tách 2 pha READ toàn bộ -> WRITE toàn bộ để triệt tiêu 100% Forced Synchronous Reflow (60fps)!
      const midTrigger = vh * 0.62;
      const depthSpan = Math.max(150, vh * 0.38);
      const blurTrigger = vh * 0.20;
      const blurSpan = Math.max(82, vh * 0.17);

      const rects = new Array(headers.length);
      for (let i = 0; i < headers.length; i += 1) {
        rects[i] = headers[i].getBoundingClientRect();
      }

      for (let i = 0; i < headers.length; i += 1) {
        const h = headers[i];
        const r = rects[i];
        if (r.bottom < -120 || r.top > vh + 120) continue;
        if (r.top < midTrigger) {
          const p = Math.max(0, Math.min(1, (midTrigger - r.top) / depthSpan));
          const dy = (p * 28).toFixed(1);
          const sc = (1 - p * 0.048).toFixed(4);
          h.style.transform = "translate3d(0, " + dy + "px, 0) scale(" + sc + ")";
          if (r.top < blurTrigger) {
            const bp = Math.max(0, Math.min(1, (blurTrigger - r.top) / blurSpan));
            h.style.opacity = (1 - bp * 0.44).toFixed(3);
            if (!isMob) {
              h.style.filter = "blur(" + (bp * 1.25).toFixed(2) + "px)";
            } else if (h.style.filter) {
              h.style.filter = "";
            }
          } else {
            if (h.style.opacity) h.style.opacity = "";
            if (h.style.filter) h.style.filter = "";
          }
        } else if (h.style.transform || h.style.opacity || h.style.filter) {
          h.style.transform = "";
          h.style.opacity = "";
          h.style.filter = "";
        }
      }
    }

    function onScroll() {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(updateDepth);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.__hahaResetHandlers = window.__hahaResetHandlers || [];
    window.__hahaResetHandlers.push(function () {
      headers.forEach(function (h) {
        h.style.transform = "";
        h.style.opacity = "";
        h.style.filter = "";
      });
    });
    updateDepth();
  }

  /* --------------------------------------------------------------------------
     TỐI ƯU BỘ NHỚ RAM ĐIỆN THOẠI: CHỈ TẢI TRƯỚC TÀI NGUYÊN CỦA CHỦ ĐỀ ĐANG MỞ + 5 ICON 3D
     (Không nạp tràn 13 ảnh nền chủ đề khác vào RAM iPhone X -> giảm ~1.8 MB bộ nhớ ảnh giải mã!)
     -------------------------------------------------------------------------- */
  function preloadFestivalBackdropsOnIdle() {
    const activeSeason = resolveSeasonName(activeSeasonMode);
    const critterBySeason = {
      winter: "assets/seasonal/critter-reindeer.png",
      spring: "assets/seasonal/critter-lion.png",
      womensday: "assets/seasonal/critter-butterfly.png",
      vnwomen: "assets/seasonal/critter-butterfly.png",
      hungkings: "assets/seasonal/critter-dove.png",
      liberation: "assets/seasonal/critter-dove.png",
      national: "assets/seasonal/critter-dove.png",
      culture: "assets/seasonal/critter-dove.png",
      summer: "assets/seasonal/critter-bee.png",
      autumn: "assets/seasonal/critter-bunny.png",
      halloween: "assets/seasonal/critter-ghost.png",
    };
    const urls = [
      "assets/seasonal/love-icon-smile.png",
      "assets/seasonal/love-icon-eye.png",
      "assets/seasonal/love-icon-chat.png",
      "assets/seasonal/love-icon-moon.png",
      "assets/seasonal/love-icon-heart.png",
      "assets/seasonal/mystery-orb-3d.png",
    ];
    if (critterBySeason[activeSeason]) urls.push(critterBySeason[activeSeason]);
    if (activeSeason === "summer") urls.push("assets/seasonal/critter-cicada.png");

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
     HỆ THỐNG CÀI APP PWA BÉ HAHA (iOS SAFARI · ANDROID CHROME · ZALO IN-APP)
     - Đăng ký sw.js tăng tốc mở app & hỗ trợ xem mượt khi mạng yếu
     - Tự động ẩn toàn bộ nút cài đặt khi đã mở từ icon App ngoài màn hình chính!
     -------------------------------------------------------------------------- */
  function initPwaSystem() {
    if ("serviceWorker" in navigator) {
      let swReloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (swReloaded) return;
        try {
          if (sessionStorage.getItem("haha_sw_reloaded_v20261217f") === "1") return;
          sessionStorage.setItem("haha_sw_reloaded_v20261217f", "1");
        } catch (e) {}
        swReloaded = true;
        window.location.reload();
      });

      window.addEventListener("load", function () {
        navigator.serviceWorker
          .register("./sw.js", { updateViaCache: "none" })
          .then(function (reg) {
            reg.update().catch(function () {});
            document.addEventListener("visibilitychange", function () {
              if (document.visibilityState === "visible") {
                reg.update().catch(function () {});
              }
            });
          })
          .catch(function () {});
      });
    }

    const isStandalone =
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;

    const tocPwaBtn = document.getElementById("toc-pwa-install-btn");
    const closingPwaBtn = document.getElementById("closing-pwa-install-btn");
    const modal = document.getElementById("pwa-install-modal");
    const closeBtn = document.getElementById("pwa-modal-close");
    const stepsEl = document.getElementById("pwa-install-steps");
    const nativeBtn = document.getElementById("pwa-native-install-btn");
    const copyBtn = document.getElementById("pwa-copy-link-btn");

    function setInstallButtonsHidden(hide) {
      if (tocPwaBtn) tocPwaBtn.hidden = hide;
      if (closingPwaBtn) closingPwaBtn.hidden = hide;
    }

    if (isStandalone) {
      setInstallButtonsHidden(true);
      return;
    }

    let deferredPrompt = null;

    window.addEventListener("beforeinstallprompt", function (ev) {
      ev.preventDefault();
      deferredPrompt = ev;
      if (nativeBtn) nativeBtn.hidden = false;
    });

    window.addEventListener("appinstalled", function () {
      deferredPrompt = null;
      setInstallButtonsHidden(true);
      closePwaModal();
      magicToast.show("🎉 Đã cài App Bé Haha ♥ lên màn hình chính thành công!", 3800);
    });

    function buildStepsHtml() {
      const ua = navigator.userAgent || "";
      const isInApp = /Zalo|FBAN|FBAV|Instagram|Line|MicroMessenger|Twitter/i.test(ua);
      const isIos = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const isAndroid = /Android/i.test(ua);

      if (isInApp) {
        return (
          '<div class="pwa-step-item"><span class="pwa-step-num">1</span><span>Bạn đang mở link trong <strong>Zalo / Facebook</strong>. Hãy chạm dấu <strong>⋯</strong> ở góc trên phải rồi chọn <strong>“Mở bằng Safari”</strong> (iPhone) hoặc <strong>“Mở bằng Chrome”</strong> (Android).</span></div>' +
          '<div class="pwa-step-item"><span class="pwa-step-num">2</span><span>Sau khi mở sang Safari / Chrome, chạm lại nút <strong>📲 Cài App Bé Haha</strong> để thêm biểu tượng ra màn hình chính nhé!</span></div>'
        );
      }
      if (isIos) {
        return (
          '<div class="pwa-step-item"><span class="pwa-step-num">1</span><span>Chạm vào biểu tượng <strong>Chia sẻ (⬆️ trong ô vuông)</strong> ở thanh dưới cùng trình duyệt Safari.</span></div>' +
          '<div class="pwa-step-item"><span class="pwa-step-num">2</span><span>Kéo nhẹ xuống chọn <strong>“Thêm vào MH chính”</strong> (Add to Home Screen) → bấm <strong>Thêm</strong> là có ngay icon Bé Haha ngoài màn hình!</span></div>'
        );
      }
      if (isAndroid) {
        return (
          '<div class="pwa-step-item"><span class="pwa-step-num">1</span><span>Bấm nút <strong>“📲 Cài đặt ngay (1 chạm)”</strong> bên dưới — hoặc chạm dấu <strong>⋮</strong> góc trên phải Chrome.</span></div>' +
          '<div class="pwa-step-item"><span class="pwa-step-num">2</span><span>Chọn <strong>“Cài đặt ứng dụng”</strong> (Install app) → <strong>Cài đặt</strong> để đưa App Bé Haha ra màn hình chính nhé!</span></div>'
        );
      }
      return (
        '<div class="pwa-step-item"><span class="pwa-step-num">1</span><span>Trên máy tính, bấm nút <strong>“📲 Cài đặt ngay”</strong> bên dưới hoặc biểu tượng <strong>⊕</strong> ở góc phải thanh địa chỉ Chrome / Edge.</span></div>' +
        '<div class="pwa-step-item"><span class="pwa-step-num">2</span><span>Xác nhận <strong>Cài đặt</strong> để mở Nhật ký Bé Haha thành cửa sổ ứng dụng riêng cực gọn mượt!</span></div>'
      );
    }

    function openPwaModal() {
      if (!modal) return;
      // Nếu đang mở Mục lục thì đóng lại cho gọn mắt
      const tocDrawer = document.getElementById("toc-drawer");
      if (tocDrawer && !tocDrawer.hidden) {
        const tocClose = document.getElementById("toc-close");
        if (tocClose) tocClose.click();
      }
      if (stepsEl) stepsEl.innerHTML = buildStepsHtml();
      if (nativeBtn) nativeBtn.hidden = !deferredPrompt;
      modal.hidden = false;
      document.body.classList.add("no-scroll");
    }

    function closePwaModal() {
      if (!modal || modal.hidden) return;
      modal.hidden = true;
      document.body.classList.remove("no-scroll");
    }

    async function triggerInstallOrGuide() {
      hapticTap(8);
      if (deferredPrompt) {
        try {
          deferredPrompt.prompt();
          const res = await deferredPrompt.userChoice;
          if (res && res.outcome === "accepted") {
            deferredPrompt = null;
            return;
          }
        } catch (e) {}
      }
      openPwaModal();
    }

    if (tocPwaBtn) tocPwaBtn.addEventListener("click", triggerInstallOrGuide);
    if (closingPwaBtn) closingPwaBtn.addEventListener("click", triggerInstallOrGuide);
    if (nativeBtn) {
      nativeBtn.addEventListener("click", function () {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
      });
    }
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        const url = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            magicToast.show("Đã sao chép link hahaduynhat.github.io! Dán vào Safari / Chrome nhé ♥", 3200);
          }).catch(function () {
            magicToast.show("Link: https://hahaduynhat.github.io/", 3200);
          });
        } else {
          magicToast.show("Link: https://hahaduynhat.github.io/", 3200);
        }
      });
    }
    if (closeBtn) closeBtn.addEventListener("click", closePwaModal);
    if (modal) {
      modal.querySelectorAll("[data-pwa-close]").forEach(function (elBg) {
        elBg.addEventListener("click", closePwaModal);
      });
    }
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && modal && !modal.hidden) closePwaModal();
    });
  }

  /* --------------------------------------------------------------------------
     HỆ THỐNG TÀI KHOẢN CÁ NHÂN (GOOGLE OAUTH / FACEBOOK OAUTH / HỒ SƠ NHANH)
     - Tuyệt đối KHÔNG thu thập mật khẩu khách; OAuth 2.0 chính chủ qua Google/Meta.
     - Tài khoản vanthaiphammm@gmail.com đăng nhập Google OAuth nhận quyền Owner Admin.
     -------------------------------------------------------------------------- */
  function initUserAccountSystem() {
    const USER_STORAGE_KEY = "haha_user_profile_v1";
    const PROFILE_PREFIX = "haha_member_progress_v2_";
    const toggleBtn = document.getElementById("account-toggle");
    if (!toggleBtn) return;

    const authCfg = (typeof CONFIG !== "undefined" && CONFIG.auth) ? CONFIG.auth : {};
    const ownerEmail = String(authCfg.ownerEmail || "vanthaiphammm@gmail.com").trim().toLowerCase();
    let currentUser = null;

    // 10 Bậc Rank Liên Minh Huyền Thoại (Sắt -> Thách Đấu) theo mốc EXP công bằng & đơn điệu tăng
    const LOL_RANKS = [
      { id: "iron", name: "Sắt", minExp: 0, icon: "⚙️", color: "#767378" },
      { id: "bronze", name: "Đồng", minExp: 60, icon: "🛡️", color: "#A46441" },
      { id: "silver", name: "Bạc", minExp: 150, icon: "⚔️", color: "#8EA4B5" },
      { id: "gold", name: "Vàng", minExp: 280, icon: "👑", color: "#D9A438" },
      { id: "platinum", name: "Bạch Kim", minExp: 460, icon: "💠", color: "#2DA5A3" },
      { id: "emerald", name: "Lục Bảo", minExp: 700, icon: "❇️", color: "#1FA666" },
      { id: "diamond", name: "Kim Cương", minExp: 1000, icon: "💎", color: "#4D7BF3" },
      { id: "master", name: "Cao Thủ", minExp: 1400, icon: "🔮", color: "#9C4CE0" },
      { id: "grandmaster", name: "Đại Cao Thủ", minExp: 1900, icon: "🔥", color: "#D63447" },
      { id: "challenger", name: "Thách Đấu", minExp: 2500, icon: "🏆", color: "#F2C14E" },
    ];

    const GUEST_READ_NOTIFS_KEY = "haha_guest_read_notifs_v1";
    const PUBLIC_UPDATES = [
      {
        id: "upd_20261218_collection",
        icon: "🎁",
        title: "Ngôi nhà bé Haha có thêm Bộ Sưu Tập 14 Chủ Đề!",
        body: "Đăng nhập để lưu lại những bức thư, quẻ cào và món quà bạn khám phá được trong mỗi dịp lễ, lên bậc huy hiệu và nhận quà bất ngờ khi sưu tầm đủ nhé ♥",
        time: "Mới cập nhật",
      },
      {
        id: "upd_20261218_voice",
        icon: "🎤",
        title: "Nói chuyện bằng giọng nói với Tiên Tuyết Bông",
        body: "Ở khung trò chuyện góc trái, nay đã có nút Micro để bạn nói trực tiếp yêu cầu đổi chủ đề lễ hội, mở nhạc hay hỏi chuyện về bé Haha cực tiện lợi!",
        time: "Mới cập nhật",
      },
    ];

    // Danh mục cố định 14 Chủ đề × 7 ô sưu tập = 98 ô (ID cố định, không bao giờ mất liên kết!)
    const COLLECTION_THEMES = [
      { id: "winter", name: "Giáng Sinh ❄️", items: [
        { k: "critter:0", icon: "🦌", title: "Tuần lộc mũi đỏ", hint: "Chạm tuần lộc bay ở chủ đề Giáng Sinh" },
        { k: "critter:1", icon: "❄️", title: "Bông tuyết tí tách", hint: "Chạm bong bóng tuyết ở chủ đề Giáng Sinh" },
        { k: "critter:2", icon: "🎄", title: "Ngôi sao Noel", hint: "Chạm cây thông bay ở chủ đề Giáng Sinh" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? Noel", hint: "Chạm Quả cầu dấu hỏi ? ở chủ đề Giáng Sinh" },
        { k: "letter", icon: "💌", title: "Thư Giáng Sinh", hint: "Mở lá thư phong bì ở chủ đề Giáng Sinh" },
        { k: "fortune", icon: "🎴", title: "Quẻ Giáng Sinh", hint: "Cào quẻ năng lượng ở chủ đề Giáng Sinh" },
        { k: "gift", icon: "🎁", title: "Hộp quà Noel", hint: "Mở hộp quà bí mật ở chủ đề Giáng Sinh" },
      ]},
      { id: "newyear", name: "Năm Mới 1/1 🎆", items: [
        { k: "critter:0", icon: "🎆", title: "Pháo hoa Năm Mới", hint: "Chạm pháo hoa bay ở chủ đề Năm Mới" },
        { k: "critter:1", icon: "🌟", title: "Lộc Sao Hoàng Kim", hint: "Chạm ngôi sao bay ở chủ đề Năm Mới" },
        { k: "critter:2", icon: "🥂", title: "Bong bóng giao thừa", hint: "Chạm bong bóng ở chủ đề Năm Mới" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? Năm Mới", hint: "Chạm Quả cầu ? ở chủ đề Năm Mới" },
        { k: "letter", icon: "💌", title: "Thư Khởi Đầu", hint: "Mở lá thư ở chủ đề Năm Mới" },
        { k: "fortune", icon: "🎴", title: "Quẻ Đầu Năm", hint: "Cào quẻ ở chủ đề Năm Mới" },
        { k: "gift", icon: "🎁", title: "Hộp quà 1/1", hint: "Mở hộp quà ở chủ đề Năm Mới" },
      ]},
      { id: "spring", name: "Tết Xuân 🌸", items: [
        { k: "critter:0", icon: "🦁", title: "Lân Con Đậu Đỏ", hint: "Chạm đầu lân bay ở chủ đề Tết Xuân" },
        { k: "critter:1", icon: "🧧", title: "Bao Lì Xì Lộc", hint: "Chạm lì xì bay ở chủ đề Tết Xuân" },
        { k: "critter:2", icon: "🌸", title: "Hoa Đào Bung Nở", hint: "Chạm hoa đào ở chủ đề Tết Xuân" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? Ngày Tết", hint: "Chạm Quả cầu ? ở chủ đề Tết Xuân" },
        { k: "letter", icon: "💌", title: "Thư Khai Xuân", hint: "Mở lá thư ở chủ đề Tết Xuân" },
        { k: "fortune", icon: "🎴", title: "Quẻ Xuân An Khang", hint: "Cào quẻ ở chủ đề Tết Xuân" },
        { k: "gift", icon: "🎁", title: "Hộp quà Tết", hint: "Mở hộp quà ở chủ đề Tết Xuân" },
      ]},
      { id: "womensday", name: "8/3 💐", items: [
        { k: "critter:0", icon: "🦋", title: "Cánh bướm 8/3", hint: "Chạm cánh bướm ở chủ đề 8/3" },
        { k: "critter:1", icon: "🌹", title: "Bông hồng tặng Mẹ", hint: "Chạm bông hồng ở chủ đề 8/3" },
        { k: "critter:2", icon: "💖", title: "Tim hồng lấp lánh", hint: "Chạm bong bóng tim ở chủ đề 8/3" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? 8/3", hint: "Chạm Quả cầu ? ở chủ đề 8/3" },
        { k: "letter", icon: "💌", title: "Thư 8/3", hint: "Mở lá thư ở chủ đề 8/3" },
        { k: "fortune", icon: "🎴", title: "Quẻ Yêu Thương 8/3", hint: "Cào quẻ ở chủ đề 8/3" },
        { k: "gift", icon: "🎁", title: "Hộp quà 8/3", hint: "Mở hộp quà ở chủ đề 8/3" },
      ]},
      { id: "hungkings", name: "Giỗ Tổ 10/3 🏛️", items: [
        { k: "critter:0", icon: "🕊️", title: "Chim Lạc Việt", hint: "Chạm chim bay ở chủ đề Giỗ Tổ" },
        { k: "critter:1", icon: "🪷", title: "Sen vàng cội nguồn", hint: "Chạm lá sen ở chủ đề Giỗ Tổ" },
        { k: "critter:2", icon: "🥁", title: "Trống Hùng Vương", hint: "Chạm trống bay ở chủ đề Giỗ Tổ" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? Cội Nguồn", hint: "Chạm Quả cầu ? ở chủ đề Giỗ Tổ" },
        { k: "letter", icon: "💌", title: "Thư Giỗ Tổ", hint: "Mở lá thư ở chủ đề Giỗ Tổ" },
        { k: "fortune", icon: "🎴", title: "Quẻ Lạc Hồng", hint: "Cào quẻ ở chủ đề Giỗ Tổ" },
        { k: "gift", icon: "🎁", title: "Hộp quà 10/3", hint: "Mở hộp quà ở chủ đề Giỗ Tổ" },
      ]},
      { id: "liberation", name: "Đại Lễ 30/4 🇻🇳", items: [
        { k: "critter:0", icon: "🕊️", title: "Bồ câu hòa bình", hint: "Chạm bồ câu ở chủ đề 30/4" },
        { k: "critter:1", icon: "★", title: "Sao vàng rạng rỡ", hint: "Chạm bong bóng sao ở chủ đề 30/4" },
        { k: "critter:2", icon: "✈️", title: "Bầu trời 30/4", hint: "Chạm máy bay ở chủ đề 30/4" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? Đại Lễ", hint: "Chạm Quả cầu ? ở chủ đề 30/4" },
        { k: "letter", icon: "💌", title: "Thư Đại Lễ 30/4", hint: "Mở lá thư ở chủ đề 30/4" },
        { k: "fortune", icon: "🎴", title: "Quẻ Đại Lễ", hint: "Cào quẻ ở chủ đề 30/4" },
        { k: "gift", icon: "🎁", title: "Hộp quà 30/4", hint: "Mở hộp quà ở chủ đề 30/4" },
      ]},
      { id: "summer", name: "Thiếu Nhi 1/6 ☀️", items: [
        { k: "critter:0", icon: "🐝", title: "Ong vàng giận dỗi", hint: "Chạm chú ong ở chủ đề Mùa Hè 1/6" },
        { k: "critter:1", icon: "🫧", title: "Bong bóng xà phòng", hint: "Chạm bong bóng ở chủ đề 1/6" },
        { k: "critter:2", icon: "☀️", title: "Ve sầu mùa hè", hint: "Chạm chiếc lá ve sầu ở chủ đề 1/6" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? Nắng Hè", hint: "Chạm Quả cầu ? ở chủ đề 1/6" },
        { k: "letter", icon: "💌", title: "Thư 1/6", hint: "Mở lá thư ở chủ đề 1/6" },
        { k: "fortune", icon: "🎴", title: "Quẻ Thiếu Nhi", hint: "Cào quẻ ở chủ đề 1/6" },
        { k: "gift", icon: "🎁", title: "Hộp quà 1/6", hint: "Mở hộp quà ở chủ đề 1/6" },
      ]},
      { id: "gratitude", name: "Tri Ân 27/7 🪷", items: [
        { k: "critter:0", icon: "🪷", title: "Đóa sen bình an", hint: "Chạm đóa sen ở chủ đề 27/7" },
        { k: "critter:1", icon: "✨", title: "Đom đóm tri ân", hint: "Chạm nhánh lá ở chủ đề 27/7" },
        { k: "critter:2", icon: "🕯️", title: "Ánh nến bình yên", hint: "Chạm ngọn nến ở chủ đề 27/7" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? Bình An", hint: "Chạm Quả cầu ? ở chủ đề 27/7" },
        { k: "letter", icon: "💌", title: "Thư Tri Ân", hint: "Mở lá thư ở chủ đề 27/7" },
        { k: "fortune", icon: "🎴", title: "Quẻ Bình An", hint: "Cào quẻ ở chủ đề 27/7" },
        { k: "gift", icon: "🎁", title: "Hộp quà 27/7", hint: "Mở hộp quà ở chủ đề 27/7" },
      ]},
      { id: "national", name: "Quốc Khánh 2/9 ★", items: [
        { k: "critter:0", icon: "🕊️", title: "Bồ câu Độc Lập", hint: "Chạm bồ câu ở chủ đề 2/9" },
        { k: "critter:1", icon: "✈️", title: "Vẽ sao trời thu", hint: "Chạm máy bay ở chủ đề 2/9" },
        { k: "critter:2", icon: "🎈", title: "Bóng bay 2/9", hint: "Chạm bóng bay ở chủ đề 2/9" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? 2/9", hint: "Chạm Quả cầu ? ở chủ đề 2/9" },
        { k: "letter", icon: "💌", title: "Thư Quốc Khánh", hint: "Mở lá thư ở chủ đề 2/9" },
        { k: "fortune", icon: "🎴", title: "Quẻ Tết Độc Lập", hint: "Cào quẻ ở chủ đề 2/9" },
        { k: "gift", icon: "🎁", title: "Hộp quà 2/9", hint: "Mở hộp quà ở chủ đề 2/9" },
      ]},
      { id: "autumn", name: "Trung Thu 🌕", items: [
        { k: "critter:0", icon: "🐇", title: "Thỏ Ngọc rước đèn", hint: "Chạm Thỏ Ngọc ở chủ đề Trung Thu" },
        { k: "critter:1", icon: "🏮", title: "Đèn ông sao", hint: "Chạm đèn lồng ở chủ đề Trung Thu" },
        { k: "critter:2", icon: "🍁", title: "Đom đóm trăng rằm", hint: "Chạm lá thu ở chủ đề Trung Thu" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? Trăng Rằm", hint: "Chạm Quả cầu ? ở chủ đề Trung Thu" },
        { k: "letter", icon: "💌", title: "Thư Trung Thu", hint: "Mở lá thư ở chủ đề Trung Thu" },
        { k: "fortune", icon: "🎴", title: "Quẻ Trăng Rằm", hint: "Cào quẻ ở chủ đề Trung Thu" },
        { k: "gift", icon: "🎁", title: "Hộp quà Trung Thu", hint: "Mở hộp quà ở chủ đề Trung Thu" },
      ]},
      { id: "vnwomen", name: "20/10 🌹", items: [
        { k: "critter:0", icon: "🦋", title: "Bướm xuân tặng Mẹ", hint: "Chạm bướm ở chủ đề 20/10" },
        { k: "critter:1", icon: "🌷", title: "Hoa ngát hương", hint: "Chạm hoa tulip ở chủ đề 20/10" },
        { k: "critter:2", icon: "🎀", title: "Quà ngọt 20/10", hint: "Chạm hộp quà bay ở chủ đề 20/10" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? 20/10", hint: "Chạm Quả cầu ? ở chủ đề 20/10" },
        { k: "letter", icon: "💌", title: "Thư 20/10", hint: "Mở lá thư ở chủ đề 20/10" },
        { k: "fortune", icon: "🎴", title: "Quẻ 20/10", hint: "Cào quẻ ở chủ đề 20/10" },
        { k: "gift", icon: "🎁", title: "Hộp quà 20/10", hint: "Mở hộp quà ở chủ đề 20/10" },
      ]},
      { id: "halloween", name: "Halloween 🎃", items: [
        { k: "critter:0", icon: "👻", title: "Bé ma phát kẹo", hint: "Chạm bé ma ở chủ đề Halloween" },
        { k: "critter:1", icon: "🎃", title: "Bí ngô Trick-Treat", hint: "Chạm bí ngô ở chủ đề Halloween" },
        { k: "critter:2", icon: "🍂", title: "Chiếc lá Ú òa", hint: "Chạm lá mùa thu ở chủ đề Halloween" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? Bí Ngô", hint: "Chạm Quả cầu ? ở chủ đề Halloween" },
        { k: "letter", icon: "💌", title: "Thư Halloween", hint: "Mở lá thư ở chủ đề Halloween" },
        { k: "fortune", icon: "🎴", title: "Quẻ Halloween", hint: "Cào quẻ ở chủ đề Halloween" },
        { k: "gift", icon: "🎁", title: "Hộp quà Halloween", hint: "Mở hộp quà ở chủ đề Halloween" },
      ]},
      { id: "teachersday", name: "Nhà Giáo 20/11 📖", items: [
        { k: "critter:0", icon: "🌻", title: "Hướng dương tri ân", hint: "Chạm hoa hướng dương ở chủ đề 20/11" },
        { k: "critter:1", icon: "✈️", title: "Máy bay giấy", hint: "Chạm máy bay giấy ở chủ đề 20/11" },
        { k: "critter:2", icon: "📖", title: "Sổ lời chúc 20/11", hint: "Chạm quyển sách ở chủ đề 20/11" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? 20/11", hint: "Chạm Quả cầu ? ở chủ đề 20/11" },
        { k: "letter", icon: "💌", title: "Thư 20/11", hint: "Mở lá thư ở chủ đề 20/11" },
        { k: "fortune", icon: "🎴", title: "Quẻ Tri Ân 20/11", hint: "Cào quẻ ở chủ đề 20/11" },
        { k: "gift", icon: "🎁", title: "Hộp quà 20/11", hint: "Mở hộp quà ở chủ đề 20/11" },
      ]},
      { id: "culture", name: "Di Sản 23/11 🥁", items: [
        { k: "critter:0", icon: "🕊️", title: "Chim Lạc bay cao", hint: "Chạm Chim Lạc ở chủ đề Di Sản" },
        { k: "critter:1", icon: "🪷", title: "Sen Di Sản Việt", hint: "Chạm hoa sen ở chủ đề Di Sản" },
        { k: "critter:2", icon: "🥁", title: "Âm vang Trống Đồng", hint: "Chạm Trống Đồng ở chủ đề Di Sản" },
        { k: "mystery", icon: "❓", title: "Quả cầu ? Di Sản", hint: "Chạm Quả cầu ? ở chủ đề Di Sản" },
        { k: "letter", icon: "💌", title: "Thư Di Sản", hint: "Mở lá thư ở chủ đề Di Sản" },
        { k: "fortune", icon: "🎴", title: "Quẻ Di Sản", hint: "Cào quẻ ở chủ đề Di Sản" },
        { k: "gift", icon: "🎁", title: "Hộp quà 23/11", hint: "Mở hộp quà ở chủ đề Di Sản" },
      ]},
    ];
    const TOTAL_COLLECTIBLES = COLLECTION_THEMES.reduce(function (acc, t) { return acc + t.items.length; }, 0);

    function createEmptyProgress() {
      return {
        exp: 0,
        collected: {},
        completedThemes: {},
        themesVisited: {},
        games: {},
        reactions: { total: 0, byType: {}, dayKey: "", dayRewardedKeys: {} },
        comments: [],
        commentDayKey: "",
        commentDayExp: 0,
        notifs: [],
        readNotifIds: {},
        dailyQuestDate: "",
        lastQuestTheme: "",
        activeQuest: null,
        pendingLevelUp: null,
        cosmicClaimed: false,
        cosmicEmail: "",
        sig: "",
      };
    }

    function computeProgressIntegrity(userKey, prog) {
      const s = String(userKey || "") + "|" + Object.keys(prog.collected || {}).length + "|" + Number(prog.exp || 0) + "|haha2026";
      let h = 2166136261;
      for (let i = 0; i < s.length; i += 1) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (h >>> 0).toString(16);
    }

    let userProgress = createEmptyProgress();
    let socialState = { members: [], friends: [], incoming: [], outgoing: [], xoInvites: [], unreadDmCount: 0, messagesByFriend: {} };
    let activeChatFriend = null;
    window.__hahaGetFriendsList = function () {
      return socialState.friends || [];
    };

    function getGuestReadMap() {
      try {
        const raw = localStorage.getItem(GUEST_READ_NOTIFS_KEY);
        return raw ? (JSON.parse(raw) || {}) : {};
      } catch (e) { return {}; }
    }
    function setGuestReadMap(map) {
      try { localStorage.setItem(GUEST_READ_NOTIFS_KEY, JSON.stringify(map || {})); } catch (e) {}
    }

    function pushMemberNotif(nObj) {
      if (!currentUser || !nObj || !nObj.id) return;
      userProgress.notifs = Array.isArray(userProgress.notifs) ? userProgress.notifs : [];
      if (userProgress.notifs.some(function (x) { return x && x.id === nObj.id; })) return;
      userProgress.notifs.unshift(Object.assign({
        time: new Date().toLocaleDateString("vi-VN"),
      }, nObj));
      if (userProgress.notifs.length > 40) userProgress.notifs = userProgress.notifs.slice(0, 40);
    }

    function ensureDailyQuestNotification() {
      if (!currentUser || !currentUser.userKey) return;
      const todayKey = new Date().toISOString().slice(0, 10);
      if (userProgress.dailyQuestDate === todayKey && userProgress.activeQuest) return;

      // Tìm 1 ô chưa mở khóa trong Bộ Sưu Tập, ưu tiên đổi sang chủ đề khác chủ đề gần nhất
      const uncollectedThemes = COLLECTION_THEMES.filter(function (t) {
        return t.items.some(function (it) { return !userProgress.collected[t.id + ":" + it.k]; });
      });
      let questObj = null;
      if (uncollectedThemes.length) {
        const altThemes = uncollectedThemes.filter(function (t) { return t.id !== userProgress.lastQuestTheme; });
        const poolThemes = altThemes.length ? altThemes : uncollectedThemes;
        const chosenTheme = poolThemes[Math.floor(Math.random() * poolThemes.length)];
        const lockedItems = chosenTheme.items.filter(function (it) { return !userProgress.collected[chosenTheme.id + ":" + it.k]; });
        // Ưu tiên nhiệm vụ dễ trước (Thư / Quẻ / Hộp quà) rồi mới tới hình bay / Quả cầu ?
        const easyFirst = lockedItems.filter(function (it) { return it.k === "letter" || it.k === "fortune" || it.k === "gift"; });
        const pickedItem = (easyFirst.length ? easyFirst : lockedItems)[0];
        const targetId = chosenTheme.id + ":" + pickedItem.k;
        questObj = {
          id: "quest_" + todayKey + "_" + targetId,
          date: todayKey,
          targetId: targetId,
          themeId: chosenTheme.id,
          themeName: chosenTheme.name,
          title: "Nhiệm vụ gợi ý hôm nay · " + chosenTheme.name,
          body: "Bạn thử chuyển sang chủ đề " + chosenTheme.name + " (nút Nhạc góc phải dưới), sau đó " + pickedItem.hint.toLowerCase() + " để mở khóa " + pickedItem.icon + " " + pickedItem.title + " và nhận thêm +15 EXP thưởng nhiệm vụ nhé!",
          done: false,
        };
        userProgress.lastQuestTheme = chosenTheme.id;
      } else {
        // Khi đã mở hết 98 ô chủ đề hoặc có thêm tháng/ảnh/video mới trong tương lai -> tự mở rộng nhiệm vụ động theo CONFIG!
        const dynMonths = (typeof CONFIG !== "undefined" && Array.isArray(CONFIG.months)) ? CONFIG.months : [];
        const dynVideos = (typeof CONFIG !== "undefined" && Array.isArray(CONFIG.videos)) ? CONFIG.videos : [];
        const dynPool = [
          {
            targetId: "__win_hard_game__",
            title: "Thử thách mức Khó hôm nay 🔥",
            body: "Bấm nút Chơi Ngay, bật mức 🔥 Khó ở bất kỳ trò chơi nào (Tetris, Rắn, 2048, XO, Ghép 4×4...) để nhận ×1.5 điểm BXH và +20 EXP thưởng!",
          },
          {
            targetId: "__win_any_game__",
            title: "Nhiệm vụ vui hôm nay 🎮",
            body: "Hôm nay hãy thử thắng 1 ván mini-game bất kỳ (hoặc mời bạn đấu Cờ Caro XO) để giữ vững phong độ trên Bảng Xếp Hạng nhé ♥",
          },
        ];
        if (dynMonths.length > 6) {
          const latestM = dynMonths[dynMonths.length - 1];
          dynPool.unshift({
            targetId: "__win_any_game__",
            title: "Khám phá mốc mới: " + (latestM.title || "Tháng mới của Haha") + " 📸",
            body: "Web vừa cập nhật thêm ảnh ở " + (latestM.title || "chương mới") + " — ghé ngắm Haha và chơi 1 ván game để nhận thưởng nhé ♥",
          });
        }
        if (dynVideos.length > 0) {
          dynPool.push({
            targetId: "__win_any_game__",
            title: "Góc Video & Kỷ niệm mới 🎬",
            body: "Đừng quên ghé xem các video đáng yêu mới của Haha và hoàn thành 1 ván game để cộng thêm điểm nhé!",
          });
        }
        const pickDyn = dynPool[Math.floor(Math.random() * dynPool.length)];
        questObj = {
          id: "quest_" + todayKey + "_dyn_" + pickDyn.targetId,
          date: todayKey,
          targetId: pickDyn.targetId,
          themeId: "all",
          themeName: "Nhiệm vụ mở rộng",
          title: pickDyn.title,
          body: pickDyn.body,
          done: false,
        };
      }
      userProgress.dailyQuestDate = todayKey;
      userProgress.activeQuest = questObj;
      pushMemberNotif({
        id: questObj.id,
        kind: "quest",
        icon: "🧭",
        title: questObj.title,
        body: questObj.body,
        themeId: questObj.themeId,
      });
      saveProgressForUser(false);
    }

    function addExpAndCheckLevelUp(deltaExp) {
      const add = Math.max(0, Math.round(Number(deltaExp || 0)));
      if (!currentUser || !add) return;
      const beforeRank = computeRankFromExp(userProgress.exp);
      userProgress.exp = Number(userProgress.exp || 0) + add;
      const afterRank = computeRankFromExp(userProgress.exp);
      if (afterRank.id !== beforeRank.id) {
        userProgress.pendingLevelUp = { id: afterRank.id, name: afterRank.name, icon: afterRank.icon, exp: userProgress.exp };
        pushMemberNotif({
          id: "lvl_" + afterRank.id + "_" + Date.now(),
          kind: "levelup",
          icon: afterRank.icon,
          title: "🎉 Chúc mừng thăng hạng Bậc " + afterRank.name + "!",
          body: "Bạn vừa chạm mốc " + userProgress.exp + " EXP và mở khóa khung đại diện " + afterRank.name + " mới cực nổi bật trên toàn trang!",
        });
        magicToast.show("🎉 Thăng hạng mới: " + afterRank.icon + " Bậc " + afterRank.name + "!", 3800);
      }
    }

    function getUnreadNotificationsCount() {
      if (!currentUser) {
        const gMap = getGuestReadMap();
        return PUBLIC_UPDATES.filter(function (u) { return !gMap[u.id]; }).length;
      }
      const rMap = userProgress.readNotifIds || {};
      const localUnread = (userProgress.notifs || []).filter(function (n) { return n && n.id && !rMap[n.id]; }).length;
      const pubUnread = PUBLIC_UPDATES.filter(function (u) { return !rMap[u.id]; }).length;
      const incomingCount = (socialState.incoming || []).length;
      const xoCount = (socialState.xoInvites || []).length;
      const dmUnread = Number(socialState.unreadDmCount || 0);
      return localUnread + pubUnread + incomingCount + xoCount + dmUnread;
    }

    function loadProgressForUser(u) {
      if (!u || !u.userKey) {
        userProgress = createEmptyProgress();
        return;
      }
      try {
        const raw = localStorage.getItem(PROFILE_PREFIX + u.userKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            const base = createEmptyProgress();
            userProgress = Object.assign(base, parsed);
            userProgress.collected = userProgress.collected || {};
            userProgress.completedThemes = userProgress.completedThemes || {};
            userProgress.themesVisited = userProgress.themesVisited || {};
            userProgress.games = userProgress.games || {};
            userProgress.reactions = Object.assign({ total: 0, byType: {}, dayKey: "", dayRewardedKeys: {} }, userProgress.reactions || {});
            userProgress.reactions.dayRewardedKeys = userProgress.reactions.dayRewardedKeys || {};
            userProgress.comments = Array.isArray(userProgress.comments) ? userProgress.comments.slice(0, 40) : [];
            userProgress.notifs = Array.isArray(userProgress.notifs) ? userProgress.notifs.slice(0, 40) : [];
            userProgress.readNotifIds = userProgress.readNotifIds || {};
            // Anti-tamper check: kiểm tra chữ ký cục bộ
            const expectedSig = computeProgressIntegrity(u.userKey, userProgress);
            if (userProgress.sig && userProgress.sig !== expectedSig) {
              userProgress.exp = Math.min(Number(userProgress.exp || 0), Object.keys(userProgress.collected).length * 35 + Number(u.wins || 0) * 45);
            }
            return;
          }
        }
      } catch (e) {}
      // Tài khoản mới hoàn toàn bắt đầu tại 0 EXP (chưa thể lên cấp khi chưa có hoạt động sưu tập / thành tích)
      userProgress = createEmptyProgress();
    }

    let profileSyncTimer = null;
    function saveProgressForUser(syncCloud) {
      if (!currentUser || !currentUser.userKey) return;
      userProgress.sig = computeProgressIntegrity(currentUser.userKey, userProgress);
      try {
        localStorage.setItem(PROFILE_PREFIX + currentUser.userKey, JSON.stringify(userProgress));
      } catch (e) {}
      renderToggleIcon();
      if (syncCloud) {
        clearTimeout(profileSyncTimer);
        profileSyncTimer = setTimeout(function () {
          const apiUrl = getUserApiUrl();
          if (!apiUrl || typeof fetch !== "function" || !currentUser) return;
          const rk = computeRankFromExp(userProgress.exp);
          fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              type: "profile_sync",
              userKey: currentUser.userKey,
              name: currentUser.name,
              rankId: rk.id,
              exp: userProgress.exp,
              collectedCount: Object.keys(userProgress.collected || {}).length,
              collectedKeys: Object.keys(userProgress.collected || {}).slice(0, 120),
            }),
          }).catch(function () {});
        }, 1200);
      }
    }

    function computeRankFromExp(expVal) {
      const e = Math.max(0, Number(expVal || 0));
      let cur = LOL_RANKS[0];
      let next = LOL_RANKS[1];
      for (let i = 0; i < LOL_RANKS.length; i += 1) {
        if (e >= LOL_RANKS[i].minExp) {
          cur = LOL_RANKS[i];
          next = LOL_RANKS[i + 1] || null;
        }
      }
      const span = next ? Math.max(1, next.minExp - cur.minExp) : 1;
      const pct = next ? Math.min(100, Math.round(((e - cur.minExp) / span) * 100)) : 100;
      return {
        id: cur.id,
        name: cur.name,
        icon: cur.icon,
        color: cur.color,
        exp: e,
        nextName: next ? next.name : "Đỉnh Cao",
        nextExp: next ? next.minExp : cur.minExp,
        pct: pct,
      };
    }

    window.__hahaGetUserRankInfo = function () {
      return computeRankFromExp(currentUser ? userProgress.exp : 0);
    };
    window.__hahaGetRankByScore = function (scoreVal) {
      const approxExp = Math.max(0, Math.round(Number(scoreVal || 0) * 0.45));
      return computeRankFromExp(approxExp);
    };
    window.__hahaGetRankBadgeEl = function (rankId) {
      const found = LOL_RANKS.find(function (r) { return r.id === rankId; }) || LOL_RANKS[0];
      const tag = el("span", "lol-rank-pill lol-rank-" + found.id, found.icon + " " + found.name);
      tag.title = "Bậc hạng: " + found.name;
      return tag;
    };

    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      if (raw) currentUser = JSON.parse(raw);
    } catch (e) {}
    loadProgressForUser(currentUser);

    function getUserApiUrl() {
      return (typeof CONFIG !== "undefined" && CONFIG.wishes && String(CONFIG.wishes.commentApiUrl || "").trim()) || "";
    }

    function saveUser(u) {
      currentUser = u || null;
      try {
        if (currentUser) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
        else localStorage.removeItem(USER_STORAGE_KEY);
      } catch (e) {}
      loadProgressForUser(currentUser);
      renderToggleIcon();
      try {
        window.dispatchEvent(new CustomEvent("haha:user-changed", { detail: currentUser }));
      } catch (e) {}
    }

    function isOwnerAccount(u) {
      return !!(
        u &&
        u.provider === "google" &&
        u.googleIdToken &&
        String(u.email || "").trim().toLowerCase() === ownerEmail
      );
    }

    window.__hahaGetCurrentUser = function () {
      return currentUser;
    };
    window.__hahaIsOwnerLoggedIn = function () {
      return isOwnerAccount(currentUser);
    };
    window.__hahaUpdateUserScore = function (totalScore, wins) {
      if (!currentUser) return;
      currentUser.totalScore = Number(totalScore || 0);
      currentUser.wins = Number(wins || 0);
      try { localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser)); } catch (e) {}
    };

    // Bảng EXP công bằng tăng dần theo độ khó
    const COLLECT_EXP_BY_KIND = {
      letter: 15,
      fortune: 15,
      gift: 18,
      critter: 25,
      mystery: 35,
    };
    const GAME_EXP_BY_MODE = {
      wheel: 20,
      catch: 30,
      memory: 30,
      xo: 35,
      puzzle: 45,
      tetris: 45,
      snake: 45,
      2048: 45,
    };

    window.addEventListener("haha:collect-discover", function (ev) {
      if (!currentUser || !ev || !ev.detail) return;
      const d = ev.detail;
      const season = String(d.season || "winter");
      if (d.kind === "theme") {
        if (!userProgress.themesVisited[season]) {
          userProgress.themesVisited[season] = Date.now();
          addExpAndCheckLevelUp(10);
          saveProgressForUser(true);
        }
        return;
      }
      const itemKey = d.kind === "critter" ? ("critter:" + Number(d.index || 0)) : String(d.kind || "");
      const fullId = season + ":" + itemKey;
      const themeObj = COLLECTION_THEMES.find(function (t) { return t.id === season; });
      const itemMeta = themeObj && themeObj.items.find(function (it) { return it.k === itemKey; });
      if (!itemMeta) return;
      if (!userProgress.collected[fullId]) {
        userProgress.collected[fullId] = Date.now();
        const gained = COLLECT_EXP_BY_KIND[d.kind] || 20;
        addExpAndCheckLevelUp(gained);
        const totalDone = Object.keys(userProgress.collected).length;

        // Kiểm tra hoàn thành trọn bộ 7/7 ô của chủ đề này (+60 EXP)
        const themeDone = themeObj.items.every(function (it) { return !!userProgress.collected[season + ":" + it.k]; });
        if (themeDone && !userProgress.completedThemes[season]) {
          userProgress.completedThemes[season] = Date.now();
          addExpAndCheckLevelUp(60);
          pushMemberNotif({
            id: "theme_done_" + season,
            kind: "reward",
            icon: "🏅",
            title: "Hoàn thành trọn bộ chủ đề " + themeObj.name + "!",
            body: "Tuyệt vời! Bạn đã khám phá đủ 7/7 bí mật của chủ đề " + themeObj.name + " và nhận thưởng +60 EXP!",
          });
        }

        // Kiểm tra hoàn thành nhiệm vụ gợi ý trong ngày (+15 EXP thưởng thêm)
        if (userProgress.activeQuest && !userProgress.activeQuest.done && userProgress.activeQuest.targetId === fullId) {
          userProgress.activeQuest.done = true;
          addExpAndCheckLevelUp(15);
          pushMemberNotif({
            id: "qdone_" + userProgress.activeQuest.id,
            kind: "reward",
            icon: "✅",
            title: "Hoàn thành nhiệm vụ hôm nay! (+15 EXP)",
            body: "Giỏi quá! Hẹn bạn ngày mai với một gợi ý khám phá thú vị mới nha ♥",
          });
        }

        // Thưởng hoàn thành 100% toàn bộ 14 chủ đề (+300 EXP)
        if (totalDone >= TOTAL_COLLECTIBLES && !userProgress.completedThemes.__all__) {
          userProgress.completedThemes.__all__ = Date.now();
          addExpAndCheckLevelUp(300);
          pushMemberNotif({
            id: "all_100_cosmic",
            kind: "reward",
            icon: "🌌",
            title: "100% Bộ Sưu Tập — Dấu Hỏi Vũ Trụ đã mở!",
            body: "Bạn đã mở khóa đủ " + TOTAL_COLLECTIBLES + "/" + TOTAL_COLLECTIBLES + " bí mật! Vào tab Bộ Sưu Tập để chạm vào Dấu Hỏi Vũ Trụ nhé!",
          });
        }

        saveProgressForUser(true);
        magicToast.show("✨ Mở khóa: " + itemMeta.icon + " " + itemMeta.title + " (" + totalDone + "/" + TOTAL_COLLECTIBLES + ") +" + gained + " EXP", 3000);
      }
    });

    window.addEventListener("haha:game-won", function (ev) {
      if (!currentUser || !ev || !ev.detail) return;
      const d = ev.detail;
      const mk = String(d.gameMode || "puzzle");
      const sc = Math.max(0, Math.min(200, Number(d.score || 0)));
      if (!userProgress.games[mk]) userProgress.games[mk] = { wins: 0, totalScore: 0, best: 0, name: d.gameName || mk };
      userProgress.games[mk].wins += 1;
      userProgress.games[mk].totalScore += sc;
      if (sc > userProgress.games[mk].best) userProgress.games[mk].best = sc;
      const baseGExp = GAME_EXP_BY_MODE[mk] || 30;
      const hardBonus = d.difficulty === "hard" ? 20 : 0;
      addExpAndCheckLevelUp(baseGExp + hardBonus);
      if (
        userProgress.activeQuest &&
        !userProgress.activeQuest.done &&
        (userProgress.activeQuest.targetId === "__win_any_game__" ||
          (userProgress.activeQuest.targetId === "__win_hard_game__" && d.difficulty === "hard"))
      ) {
        userProgress.activeQuest.done = true;
        addExpAndCheckLevelUp(15);
        pushMemberNotif({
          id: "qdone_" + userProgress.activeQuest.id,
          kind: "reward",
          icon: "✅",
          title: "Hoàn thành nhiệm vụ Mini-game hôm nay! (+15 EXP)",
          body: "Chúc mừng bạn đã thắng ván chơi và nhận thưởng nhiệm vụ!",
        });
      }
      saveProgressForUser(true);
    });

    // Thả cảm xúc thoải mái kiểu Zalo, NHƯNG mỗi loại biểu cảm chỉ tính điểm 1 lần/ngày (+2 EXP/loại/ngày, tối đa 5 loại = 10 EXP/ngày)
    window.addEventListener("haha:user-reacted", function (ev) {
      if (!currentUser || !ev || !ev.detail) return;
      const rk = String(ev.detail.emojiKey || "love");
      userProgress.reactions.total = Number(userProgress.reactions.total || 0) + 1;
      userProgress.reactions.byType[rk] = Number(userProgress.reactions.byType[rk] || 0) + 1;
      const todayKey = new Date().toISOString().slice(0, 10);
      if (userProgress.reactions.dayKey !== todayKey) {
        userProgress.reactions.dayKey = todayKey;
        userProgress.reactions.dayRewardedKeys = {};
      }
      if (!userProgress.reactions.dayRewardedKeys[rk]) {
        userProgress.reactions.dayRewardedKeys[rk] = true;
        addExpAndCheckLevelUp(2);
      }
      saveProgressForUser(false);
    });

    window.addEventListener("haha:user-commented", function (ev) {
      if (!currentUser || !ev || !ev.detail) return;
      userProgress.comments.unshift({
        text: String(ev.detail.text || "").slice(0, 140),
        kind: ev.detail.kind || "wish",
        time: new Date().toLocaleDateString("vi-VN"),
      });
      if (userProgress.comments.length > 40) userProgress.comments = userProgress.comments.slice(0, 40);
      const todayKey = new Date().toISOString().slice(0, 10);
      if (userProgress.commentDayKey !== todayKey) {
        userProgress.commentDayKey = todayKey;
        userProgress.commentDayExp = 0;
      }
      if (userProgress.commentDayExp < 36) {
        userProgress.commentDayExp += 12;
        addExpAndCheckLevelUp(12);
      }
      saveProgressForUser(true);
    });

    function renderToggleIcon() {
      toggleBtn.innerHTML = "";
      LOL_RANKS.forEach(function (r) { toggleBtn.classList.remove("lol-frame-" + r.id); });
      if (currentUser && currentUser.name) {
        const rk = computeRankFromExp(userProgress.exp);
        toggleBtn.classList.add("is-logged-in", "lol-frame-" + rk.id);
        if (currentUser.avatar) {
          const img = document.createElement("img");
          img.className = "account-toggle-avatar";
          img.src = currentUser.avatar;
          img.alt = currentUser.name;
          img.referrerPolicy = "no-referrer";
          img.onerror = function () {
            if (currentUser) {
              currentUser.avatar = "";
              try { localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser)); } catch (e) {}
            }
            renderToggleIcon();
          };
          toggleBtn.appendChild(img);
        } else {
          const initials = String(currentUser.name).trim().slice(0, 2).toUpperCase();
          toggleBtn.appendChild(el("span", "account-toggle-initials", initials));
        }
        toggleBtn.title = currentUser.name + " · Hạng " + rk.name + " (" + rk.exp + " EXP)";
      } else {
        toggleBtn.innerHTML =
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.6-3.5 4.5-5 8-5s6.4 1.5 8 5"/></svg>';
        toggleBtn.classList.remove("is-logged-in");
        toggleBtn.title = "Đăng nhập / Thông báo & Hồ sơ";
      }
      const unread = getUnreadNotificationsCount();
      toggleBtn.classList.toggle("has-unread-notif", unread > 0);
      if (unread > 0) {
        toggleBtn.appendChild(el("span", "account-notif-badge", unread > 9 ? "9+" : String(unread)));
      }
    }

    // Nhịp rung rinh tỏa sáng cho nút cá nhân CHỈ KHI có thông báo chưa đọc (không có thông báo thì đứng im!)
    if (!prefersReducedMotion) {
      setInterval(function () {
        if (document.hidden || document.body.classList.contains("is-chrome-hidden") || document.body.classList.contains("no-scroll")) return;
        if (!toggleBtn.classList.contains("has-unread-notif")) return;
        toggleBtn.classList.remove("is-shimmer-pulse");
        void toggleBtn.offsetWidth;
        toggleBtn.classList.add("is-shimmer-pulse");
        setTimeout(function () { toggleBtn.classList.remove("is-shimmer-pulse"); }, 1750);
      }, 8500);
    }

    function fetchSocialInbox(onDone) {
      const apiUrl = getUserApiUrl();
      if (!apiUrl || !currentUser || !currentUser.userKey || typeof fetch !== "function") {
        if (typeof onDone === "function") onDone();
        return;
      }
      const sep = apiUrl.indexOf("?") === -1 ? "?" : "&";
      fetch(apiUrl + sep + "action=social_inbox&userKey=" + encodeURIComponent(currentUser.userKey))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.ok) {
            socialState.members = Array.isArray(d.members) ? d.members : [];
            socialState.friends = Array.isArray(d.friends) ? d.friends : [];
            socialState.incoming = Array.isArray(d.incoming) ? d.incoming : [];
            socialState.outgoing = Array.isArray(d.outgoing) ? d.outgoing : [];
            socialState.xoInvites = Array.isArray(d.xoInvites) ? d.xoInvites : [];
            socialState.unreadDmCount = Number(d.unreadDmCount || 0);
            renderToggleIcon();
          }
          if (typeof onDone === "function") onDone();
        })
        .catch(function () {
          if (typeof onDone === "function") onDone();
        });
    }

    function decodeJwtPayloadSafe(token) {
      try {
        const parts = String(token || "").split(".");
        if (parts.length < 2) return null;
        const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const jsonStr = decodeURIComponent(
          atob(b64)
            .split("")
            .map(function (c) {
              return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
            })
            .join("")
        );
        return JSON.parse(jsonStr);
      } catch (e) {
        return null;
      }
    }

    let accountModal = null;
    let activeProfileTab = "overview";
    let activeCollectionFilter = "winter";
    let activeModalScreen = "main"; // "main" | "notifications" | "messages"
    let activeSocialSubTab = "friends"; // "friends" | "search"

    function ensureAccountModal() {
      if (accountModal) return accountModal;
      const modal = el("div", "haha-mod-modal");
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-label", "Tài khoản & Thành tích nhà Haha");
      modal.hidden = true;

      const backdrop = el("div", "haha-mod-backdrop");
      const card = el("div", "haha-mod-card haha-auth-card haha-profile-hub-card");
      const isInAppWebView = /(zalo|fban|fbav|messenger|tiktok|instagram)/i.test(navigator.userAgent || "");
      card.innerHTML =
        '<div class="haha-mod-head">' +
        '  <div><h3 class="haha-mod-title" id="haha-auth-modal-heading">👤 Đăng nhập thành viên</h3></div>' +
        '  <div class="haha-head-tools">' +
        '    <button type="button" class="haha-head-icon-btn" id="haha-btn-bell" aria-label="Thông báo" title="Thông báo">' +
        '      <span aria-hidden="true">🔔</span><span class="haha-head-dot" id="haha-bell-dot" hidden></span>' +
        '    </button>' +
        '    <button type="button" class="haha-head-icon-btn" id="haha-btn-dm" aria-label="Tin nhắn bạn bè" title="Bạn bè & Tin nhắn" hidden>' +
        '      <span aria-hidden="true">💬</span><span class="haha-head-dot" id="haha-dm-dot" hidden></span>' +
        '    </button>' +
        '    <button type="button" class="haha-mod-close" aria-label="Đóng">✕</button>' +
        '  </div>' +
        '</div>' +
        '<div id="haha-levelup-flash" class="haha-levelup-flash" hidden></div>' +
        '<div id="haha-notif-view" hidden></div>' +
        '<div id="haha-dm-view" hidden></div>' +
        '<div id="haha-auth-logged-view" hidden></div>' +
        '<div id="haha-auth-guest-view">' +
        '  <div class="haha-auth-hero-box">' +
        '    <p class="haha-auth-section-title">⚡ Đăng nhập nhanh (Tài khoản khách)</p>' +
        '    <form class="haha-mod-form haha-guest-login-form" id="haha-guest-pin-form">' +
        '      <div class="haha-guest-row">' +
        '        <input type="text" id="haha-guest-name" maxlength="16" required placeholder="Tên đăng nhập (≤16 ký tự)" class="haha-mod-input" autocomplete="username">' +
        '        <input type="password" id="haha-guest-pin" inputmode="numeric" maxlength="6" minlength="4" required placeholder="Mã PIN (4–6 số)" class="haha-mod-input" autocomplete="current-password">' +
        '      </div>' +
        '      <button type="submit" class="haha-mod-btn haha-mod-btn-primary" id="haha-guest-submit">Vào tài khoản</button>' +
        '    </form>' +
        '    <div class="haha-auth-divider">hoặc đăng nhập Google / Facebook</div>' +
        '    <div id="haha-google-btn-slot"></div>' +
        '    <div class="haha-auth-providers">' +
        '      <button type="button" class="haha-auth-provider-btn" id="haha-google-fallback-btn">' +
        '        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12S6.6 21.8 12 21.8c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"/></svg>' +
        '        <span>Tiếp tục với Google</span>' +
        '      </button>' +
        '      <button type="button" class="haha-auth-provider-btn haha-auth-provider-fb" id="haha-fb-login-btn">' +
        '        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>' +
        '        <span>Tiếp tục với Facebook</span>' +
        '      </button>' +
        '    </div>' +
        (isInAppWebView
          ? '<p class="haha-mod-sub" style="margin:6px 0 0;color:#8e2933;">💡 Đang mở trong app (Zalo/Messenger): nếu Google báo lỗi, hãy bấm ⋯ → Mở bằng Safari / Chrome.</p>'
          : "") +
        '    <div class="haha-mod-status" id="haha-auth-status" aria-live="polite"></div>' +
        '  </div>' +
        '  <div class="haha-auth-benefits">' +
        '    <strong>✨ Quyền lợi thành viên:</strong>' +
        '    <ul>' +
        '      <li>Mở khóa <b>Bộ Sưu Tập 14 chủ đề</b>, lên bậc <b>Rank &amp; Khung Avatar LMHT</b>.</li>' +
        '      <li>Lưu lịch sử trò chuyện AI (tối đa 100 hội thoại), bình luận, biểu cảm cộng dồn &amp; BXH từng trò.</li>' +
        '    </ul>' +
        '  </div>' +
        '</div>';

      modal.appendChild(backdrop);
      modal.appendChild(card);
      document.body.appendChild(modal);

      function closeAcc() {
        try {
          if (document.activeElement && typeof document.activeElement.blur === "function") {
            document.activeElement.blur();
          }
        } catch (e) {}
        modal.hidden = true;
      }
      backdrop.addEventListener("click", closeAcc);
      card.querySelector(".haha-mod-close").addEventListener("click", closeAcc);

      const modalHeading = card.querySelector("#haha-auth-modal-heading");
      const bellBtn = card.querySelector("#haha-btn-bell");
      const bellDot = card.querySelector("#haha-bell-dot");
      const dmBtn = card.querySelector("#haha-btn-dm");
      const dmDot = card.querySelector("#haha-dm-dot");
      const levelUpFlashEl = card.querySelector("#haha-levelup-flash");
      const notifView = card.querySelector("#haha-notif-view");
      const dmView = card.querySelector("#haha-dm-view");
      const loggedView = card.querySelector("#haha-auth-logged-view");
      const guestView = card.querySelector("#haha-auth-guest-view");
      const googleSlot = card.querySelector("#haha-google-btn-slot");
      const googleFallbackBtn = card.querySelector("#haha-google-fallback-btn");
      const fbBtn = card.querySelector("#haha-fb-login-btn");
      const authStatusEl = card.querySelector("#haha-auth-status");
      const guestForm = card.querySelector("#haha-guest-pin-form");
      const guestNameEl = card.querySelector("#haha-guest-name");
      const guestPinEl = card.querySelector("#haha-guest-pin");
      const guestSubmitBtn = card.querySelector("#haha-guest-submit");

      function updateHeadButtons() {
        const unread = getUnreadNotificationsCount();
        if (bellDot) {
          bellDot.hidden = unread <= 0;
          bellDot.textContent = unread > 9 ? "9+" : String(unread);
        }
        if (bellBtn) bellBtn.classList.toggle("is-active", activeModalScreen === "notifications");
        if (dmBtn) {
          dmBtn.hidden = !(currentUser && currentUser.name);
          dmBtn.classList.toggle("is-active", activeModalScreen === "messages");
        }
        if (dmDot) {
          const dmCnt = (socialState.incoming || []).length + Number(socialState.unreadDmCount || 0);
          dmDot.hidden = dmCnt <= 0;
          dmDot.textContent = dmCnt > 9 ? "9+" : String(dmCnt);
        }
      }

      function markAllNotificationsRead() {
        if (!currentUser) {
          const gMap = getGuestReadMap();
          PUBLIC_UPDATES.forEach(function (u) { gMap[u.id] = true; });
          setGuestReadMap(gMap);
        } else {
          userProgress.readNotifIds = userProgress.readNotifIds || {};
          PUBLIC_UPDATES.forEach(function (u) { userProgress.readNotifIds[u.id] = true; });
          (userProgress.notifs || []).forEach(function (n) { if (n && n.id) userProgress.readNotifIds[n.id] = true; });
          saveProgressForUser(false);
        }
        renderToggleIcon();
        updateHeadButtons();
      }

      function renderNotificationsScreen() {
        if (modalHeading) modalHeading.textContent = "🔔 Thông Báo Nhà Haha";
        notifView.hidden = false;
        dmView.hidden = true;
        loggedView.hidden = true;
        guestView.hidden = true;

        // Nếu vừa lên bậc Rank mới -> bật màn chúc mừng nháy sáng nổi bật 2.4 giây rồi tự quay về bảng thông báo tổng!
        if (currentUser && userProgress.pendingLevelUp) {
          const lu = userProgress.pendingLevelUp;
          userProgress.pendingLevelUp = null;
          saveProgressForUser(false);
          levelUpFlashEl.innerHTML =
            '<div class="haha-lu-emblem">' + lu.icon + '</div>' +
            '<strong>🎉 Chúc Mừng Thăng Hạng!</strong>' +
            '<p>Bạn vừa đạt <b>Bậc ' + escapeHtmlSafe(lu.name) + '</b> (' + Number(lu.exp || 0) + ' EXP) và mở khóa khung đại diện mới!</p>' +
            '<button type="button" class="haha-mod-btn haha-mod-btn-primary" id="haha-lu-skip">Xem bảng thông báo →</button>';
          levelUpFlashEl.hidden = false;
          notifView.hidden = true;
          const finishLu = function () {
            levelUpFlashEl.hidden = true;
            notifView.hidden = false;
          };
          const skipB = levelUpFlashEl.querySelector("#haha-lu-skip");
          if (skipB) skipB.addEventListener("click", finishLu);
          setTimeout(finishLu, 2500);
        } else {
          levelUpFlashEl.hidden = true;
        }

        const isGuest = !(currentUser && currentUser.name);
        const rMap = isGuest ? getGuestReadMap() : (userProgress.readNotifIds || {});
        const itemsHtml = [];

        // 1. Lời mời kết bạn đang chờ (nếu đã đăng nhập)
        if (!isGuest && socialState.incoming && socialState.incoming.length) {
          socialState.incoming.forEach(function (req) {
            itemsHtml.push(
              '<div class="haha-notif-item is-unread">' +
              '  <div class="haha-notif-ico">🤝</div>' +
              '  <div class="haha-notif-body">' +
              '    <strong>Lời mời kết bạn từ ' + escapeHtmlSafe(req.name || req.fromKey) + '</strong>' +
              '    <p>Chấp nhận để nhắn tin trao đổi cùng nhau nhé ♥</p>' +
              '    <div class="haha-notif-btns">' +
              '      <button type="button" class="haha-mod-btn haha-mod-btn-primary" data-fr-act="accept" data-fr-key="' + escapeHtmlSafe(req.fromKey) + '">✓ Chấp nhận</button>' +
              '      <button type="button" class="haha-mod-btn haha-mod-btn-ghost" data-fr-act="decline" data-fr-key="' + escapeHtmlSafe(req.fromKey) + '">Từ chối</button>' +
              '    </div>' +
              '  </div>' +
              '</div>'
            );
          });
        }

        // 1B. Lời mời chơi Cờ Caro XO Online đang chờ
        if (!isGuest && socialState.xoInvites && socialState.xoInvites.length) {
          socialState.xoInvites.forEach(function (inv) {
            itemsHtml.push(
              '<div class="haha-notif-item is-unread is-levelup">' +
              '  <div class="haha-notif-ico">⚔️</div>' +
              '  <div class="haha-notif-body">' +
              '    <strong>' + escapeHtmlSafe(inv.hostName || "Bạn bè") + ' mời bạn đấu Cờ Caro XO (' + Number(inv.size || 3) + '×' + Number(inv.size || 3) + ')</strong>' +
              '    <p>Bấm Vào đấu ngay để so tài trực tuyến cùng nhau nhé!</p>' +
              '    <button type="button" class="haha-mod-btn haha-mod-btn-primary" data-join-xo="' + escapeHtmlSafe(inv.roomId) + '">▶ Vào đấu ngay</button>' +
              '  </div>' +
              '</div>'
            );
          });
        }

        // 2. Tin nhắn bạn bè mới chưa đọc
        if (!isGuest && socialState.unreadDmCount > 0) {
          itemsHtml.push(
            '<div class="haha-notif-item is-unread">' +
            '  <div class="haha-notif-ico">💬</div>' +
            '  <div class="haha-notif-body">' +
            '    <strong>Bạn có ' + socialState.unreadDmCount + ' tin nhắn mới từ bạn bè</strong>' +
            '    <p>Bấm vào để mở hộp thoại trò chuyện ngay nhé!</p>' +
            '    <button type="button" class="haha-mod-btn haha-mod-btn-primary" id="haha-notif-open-dm">Mở tin nhắn →</button>' +
            '  </div>' +
            '</div>'
          );
        }

        // 3. Thông báo cá nhân (nhiệm vụ ngày, thăng hạng, phần thưởng)
        if (!isGuest) {
          (userProgress.notifs || []).forEach(function (n) {
            const unread = !rMap[n.id];
            itemsHtml.push(
              '<div class="haha-notif-item' + (unread ? ' is-unread' : '') + (n.kind === 'levelup' ? ' is-levelup' : '') + '">' +
              '  <div class="haha-notif-ico">' + (n.icon || '✨') + '</div>' +
              '  <div class="haha-notif-body">' +
              '    <strong>' + escapeHtmlSafe(n.title) + '</strong>' +
              '    <p>' + escapeHtmlSafe(n.body) + '</p>' +
              '    <small>' + escapeHtmlSafe(n.time || '') + (unread ? ' · Mới' : ' · Đã xem') + '</small>' +
              '  </div>' +
              '</div>'
            );
          });
        }

        // 4. Tin cập nhật thân thiện của nhà Haha (hiển thị cho cả khách & thành viên)
        PUBLIC_UPDATES.forEach(function (u) {
          const unread = !rMap[u.id];
          itemsHtml.push(
            '<div class="haha-notif-item' + (unread ? ' is-unread' : '') + '">' +
            '  <div class="haha-notif-ico">' + u.icon + '</div>' +
            '  <div class="haha-notif-body">' +
            '    <strong>' + escapeHtmlSafe(u.title) + '</strong>' +
            '    <p>' + escapeHtmlSafe(u.body) + '</p>' +
            '    <small>' + escapeHtmlSafe(u.time) + (unread ? ' · Mới' : ' · Đã xem') + '</small>' +
            '  </div>' +
            '</div>'
          );
        });

        notifView.innerHTML =
          '<div class="haha-subscreen-bar">' +
          '  <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-notif-back">← ' + (isGuest ? 'Đăng nhập' : 'Hồ sơ của tôi') + '</button>' +
          '  <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-notif-mark-all">✓ Đánh dấu đã đọc</button>' +
          '</div>' +
          '<div class="haha-notif-list">' + (itemsHtml.join("") || '<p class="haha-mod-sub">Hiện chưa có thông báo mới nào.</p>') + '</div>';

        notifView.querySelector("#haha-notif-back").addEventListener("click", function () {
          markAllNotificationsRead();
          activeModalScreen = "main";
          renderModalState();
        });
        notifView.querySelector("#haha-notif-mark-all").addEventListener("click", function () {
          markAllNotificationsRead();
          renderNotificationsScreen();
        });
        const openDmB = notifView.querySelector("#haha-notif-open-dm");
        if (openDmB) {
          openDmB.addEventListener("click", function () {
            activeModalScreen = "messages";
            renderModalState();
          });
        }
        notifView.querySelectorAll("[data-join-xo]").forEach(function (jb) {
          jb.addEventListener("click", function () {
            const rId = jb.dataset.joinXo;
            closeAcc();
            if (typeof window.__hahaJoinXoRoom === "function") window.__hahaJoinXoRoom(rId);
          });
        });
        notifView.querySelectorAll("[data-fr-act]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            const act = btn.dataset.frAct;
            const fromKey = btn.dataset.frKey;
            const apiUrl = getUserApiUrl();
            btn.disabled = true;
            fetch(apiUrl, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({
                type: "friend_respond",
                userKey: currentUser.userKey,
                fromKey: fromKey,
                decision: act,
              }),
            })
              .then(function (r) { return r.json(); })
              .then(function () {
                magicToast.show(act === "accept" ? "🤝 Đã kết bạn thành công! Giờ bạn có thể nhắn tin rồi ♥" : "Đã từ chối lời mời.", 2600);
                fetchSocialInbox(function () { renderNotificationsScreen(); });
              })
              .catch(function () { btn.disabled = false; });
          });
        });

        // Tự động đánh dấu các thông báo đã hiển thị là đã xem để lần mở sau không bị báo lặp
        setTimeout(markAllNotificationsRead, 800);
      }

      function renderMessagesScreen() {
        if (!currentUser) {
          activeModalScreen = "main";
          renderModalState();
          return;
        }
        if (modalHeading) modalHeading.textContent = "💬 Bạn Bè & Tin Nhắn";
        dmView.hidden = false;
        notifView.hidden = true;
        levelUpFlashEl.hidden = true;
        loggedView.hidden = true;
        guestView.hidden = true;

        if (activeChatFriend) {
          const fr = activeChatFriend;
          const msgs = socialState.messagesByFriend[fr.userKey] || [];
          dmView.innerHTML =
            '<div class="haha-subscreen-bar">' +
            '  <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-dm-back-list">← Danh sách bạn</button>' +
            '  <strong class="haha-dm-peer-name">' + escapeHtmlSafe(fr.name) + '</strong>' +
            '</div>' +
            '<div class="haha-dm-thread" id="haha-dm-thread">' +
            (msgs.length
              ? msgs.map(function (m) {
                  const mine = String(m.fromKey || "").toLowerCase() === String(currentUser.userKey || "").toLowerCase();
                  return '<div class="haha-dm-bubble' + (mine ? ' is-mine' : '') + '"><span>' + escapeHtmlSafe(m.text) + '</span><small>' + escapeHtmlSafe(m.time || '') + '</small></div>';
                }).join("")
              : '<p class="haha-mod-sub" style="text-align:center;">Hãy gửi lời chào đầu tiên tới ' + escapeHtmlSafe(fr.name) + ' nhé ♥</p>') +
            '</div>' +
            '<form class="haha-dm-form" id="haha-dm-send-form">' +
            '  <input type="text" id="haha-dm-input" maxlength="300" required placeholder="Nhắn tin cho ' + escapeHtmlSafe(fr.name) + '..." class="haha-mod-input">' +
            '  <button type="submit" class="haha-mod-btn haha-mod-btn-primary" id="haha-dm-submit">Gửi</button>' +
            '</form>';

          const th = dmView.querySelector("#haha-dm-thread");
          if (th) th.scrollTop = th.scrollHeight;
          dmView.querySelector("#haha-dm-back-list").addEventListener("click", function () {
            activeChatFriend = null;
            renderMessagesScreen();
          });
          dmView.querySelector("#haha-dm-send-form").addEventListener("submit", function (ev) {
            ev.preventDefault();
            const inp = dmView.querySelector("#haha-dm-input");
            const sub = dmView.querySelector("#haha-dm-submit");
            const txt = (inp.value || "").trim().slice(0, 300);
            if (!txt) return;
            inp.value = "";
            sub.disabled = true;
            const apiUrl = getUserApiUrl();
            fetch(apiUrl, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({
                type: "dm_send",
                fromKey: currentUser.userKey,
                fromName: currentUser.name,
                toKey: fr.userKey,
                text: txt,
              }),
            })
              .then(function (r) { return r.json(); })
              .then(function (res) {
                sub.disabled = false;
                if (res && res.ok) {
                  socialState.messagesByFriend[fr.userKey] = socialState.messagesByFriend[fr.userKey] || [];
                  socialState.messagesByFriend[fr.userKey].push({
                    fromKey: currentUser.userKey,
                    text: txt,
                    time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
                  });
                  renderMessagesScreen();
                } else {
                  magicToast.show("Không thể gửi tin nhắn lúc này (cần là bạn bè & không gửi quá nhanh).", 2800);
                }
              })
              .catch(function () { sub.disabled = false; });
          });
          return;
        }

        dmView.innerHTML =
          '<div class="haha-subscreen-bar">' +
          '  <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-dm-back-profile">← Hồ sơ</button>' +
          '  <div class="haha-admin-tabs" style="margin:0;">' +
          '    <button type="button" class="haha-admin-tab' + (activeSocialSubTab === 'friends' ? ' is-active' : '') + '" data-stab="friends">👥 Bạn bè (' + (socialState.friends || []).length + ')</button>' +
          '    <button type="button" class="haha-admin-tab' + (activeSocialSubTab === 'search' ? ' is-active' : '') + '" data-stab="search">🔍 Tìm bạn</button>' +
          '  </div>' +
          '</div>' +
          '<div id="haha-dm-subbody"></div>';

        dmView.querySelector("#haha-dm-back-profile").addEventListener("click", function () {
          activeModalScreen = "main";
          renderModalState();
        });
        dmView.querySelectorAll("[data-stab]").forEach(function (b) {
          b.addEventListener("click", function () {
            activeSocialSubTab = b.dataset.stab;
            renderMessagesScreen();
          });
        });

        const subBody = dmView.querySelector("#haha-dm-subbody");
        if (activeSocialSubTab === "friends") {
          const frList = socialState.friends || [];
          if (!frList.length) {
            subBody.innerHTML = '<p class="haha-mod-sub">Bạn chưa kết bạn với ai — bấm sang tab <b>🔍 Tìm bạn</b> để kết nối cùng người thân nhé ♥</p>';
          } else {
            subBody.innerHTML = '<div class="haha-social-list">' + frList.map(function (f) {
              const rkCls = f.rankId ? (" lol-frame-" + f.rankId) : "";
              const av = f.avatar
                ? '<span class="haha-lb-av' + rkCls + '"><img src="' + escapeHtmlSafe(f.avatar) + '" referrerpolicy="no-referrer" alt=""></span>'
                : '<span class="haha-lb-av' + rkCls + '">' + escapeHtmlSafe(String(f.name || "H").slice(0, 1).toUpperCase()) + '</span>';
              return '<div class="haha-social-row">' +
                '  <div class="haha-social-user">' + av + '<div><strong>' + escapeHtmlSafe(f.name) + '</strong></div></div>' +
                '  <button type="button" class="haha-mod-btn haha-mod-btn-primary" data-chat-key="' + escapeHtmlSafe(f.userKey) + '">Nhắn tin</button>' +
                '</div>';
            }).join("") + '</div>';
            subBody.querySelectorAll("[data-chat-key]").forEach(function (btn) {
              btn.addEventListener("click", function () {
                const target = frList.find(function (x) { return x.userKey === btn.dataset.chatKey; });
                if (!target) return;
                activeChatFriend = target;
                const apiUrl = getUserApiUrl();
                if (apiUrl && typeof fetch === "function") {
                  const sep = apiUrl.indexOf("?") === -1 ? "?" : "&";
                  fetch(apiUrl + sep + "action=dm_fetch&userKey=" + encodeURIComponent(currentUser.userKey) + "&peerKey=" + encodeURIComponent(target.userKey))
                    .then(function (r) { return r.json(); })
                    .then(function (d) {
                      if (d && Array.isArray(d.messages)) {
                        socialState.messagesByFriend[target.userKey] = d.messages;
                        socialState.unreadDmCount = 0;
                        renderToggleIcon();
                        updateHeadButtons();
                        renderMessagesScreen();
                      }
                    })
                    .catch(function () {});
                }
                renderMessagesScreen();
              });
            });
          }
        } else {
          subBody.innerHTML =
            '<input type="text" id="haha-member-search-inp" placeholder="Gõ tên thành viên muốn tìm..." class="haha-mod-input" style="margin-bottom:8px;">' +
            '<div class="haha-social-list" id="haha-member-dir-list"></div>';
          const searchInp = subBody.querySelector("#haha-member-search-inp");
          const dirHost = subBody.querySelector("#haha-member-dir-list");
          function drawDir(q) {
            const cleanQ = String(q || "").trim().toLowerCase();
            const friendKeys = (socialState.friends || []).map(function (f) { return f.userKey; });
            const outKeys = (socialState.outgoing || []).map(function (f) { return f.toKey; });
            const list = (socialState.members || []).filter(function (m) {
              if (!m || m.userKey === currentUser.userKey) return false;
              if (!cleanQ) return true;
              return String(m.name || "").toLowerCase().indexOf(cleanQ) !== -1;
            }).slice(0, 25);
            if (!list.length) {
              dirHost.innerHTML = '<p class="haha-mod-sub">Không tìm thấy thành viên phù hợp.</p>';
              return;
            }
            dirHost.innerHTML = list.map(function (m) {
              const isFr = friendKeys.indexOf(m.userKey) !== -1;
              const isSent = outKeys.indexOf(m.userKey) !== -1;
              const rkCls = m.rankId ? (" lol-frame-" + m.rankId) : "";
              const av = m.avatar
                ? '<span class="haha-lb-av' + rkCls + '"><img src="' + escapeHtmlSafe(m.avatar) + '" referrerpolicy="no-referrer" alt=""></span>'
                : '<span class="haha-lb-av' + rkCls + '">' + escapeHtmlSafe(String(m.name || "H").slice(0, 1).toUpperCase()) + '</span>';
              const actionHtml = isFr
                ? '<span class="haha-mod-sub">✓ Bạn bè</span>'
                : isSent
                ? '<span class="haha-mod-sub">Đã gửi lời mời</span>'
                : '<button type="button" class="haha-mod-btn haha-mod-btn-primary" data-add-fr="' + escapeHtmlSafe(m.userKey) + '" data-add-nm="' + escapeHtmlSafe(m.name) + '">➕ Kết bạn</button>';
              return '<div class="haha-social-row"><div class="haha-social-user">' + av + '<strong>' + escapeHtmlSafe(m.name) + '</strong></div>' + actionHtml + '</div>';
            }).join("");
            dirHost.querySelectorAll("[data-add-fr]").forEach(function (b) {
              b.addEventListener("click", function () {
                const toKey = b.dataset.addFr;
                const toName = b.dataset.addNm;
                b.disabled = true;
                fetch(getUserApiUrl(), {
                  method: "POST",
                  headers: { "Content-Type": "text/plain;charset=utf-8" },
                  body: JSON.stringify({
                    type: "friend_request",
                    fromKey: currentUser.userKey,
                    fromName: currentUser.name,
                    toKey: toKey,
                    toName: toName,
                  }),
                })
                  .then(function (r) { return r.json(); })
                  .then(function () {
                    socialState.outgoing.push({ toKey: toKey });
                    magicToast.show("🤝 Đã gửi lời mời kết bạn tới " + toName + "!", 2600);
                    drawDir(searchInp.value);
                  })
                  .catch(function () { b.disabled = false; });
              });
            });
          }
          drawDir("");
          searchInp.addEventListener("input", function () { drawDir(searchInp.value); });
        }
      }

      if (bellBtn) {
        bellBtn.addEventListener("click", function () {
          activeModalScreen = activeModalScreen === "notifications" ? "main" : "notifications";
          renderModalState();
        });
      }
      if (dmBtn) {
        dmBtn.addEventListener("click", function () {
          activeChatFriend = null;
          activeModalScreen = activeModalScreen === "messages" ? "main" : "messages";
          if (activeModalScreen === "messages") fetchSocialInbox(function () { renderModalState(); });
          else renderModalState();
        });
      }

      function openCosmicRewardDialog() {
        let cm = document.getElementById("haha-cosmic-reward-modal");
        if (!cm) {
          cm = el("div", "haha-mod-modal haha-cosmic-modal");
          cm.id = "haha-cosmic-reward-modal";
          cm.setAttribute("role", "dialog");
          cm.setAttribute("aria-modal", "true");
          cm.innerHTML =
            '<div class="haha-mod-backdrop"></div>' +
            '<div class="haha-mod-card haha-cosmic-card">' +
            '  <button type="button" class="haha-mod-close haha-vic-close" aria-label="Đóng">✕</button>' +
            '  <div class="haha-cosmic-orb" id="haha-cosmic-orb-trigger" role="button" tabindex="0">?</div>' +
            '  <div id="haha-cosmic-stage-sealed">' +
            '    <h3 class="haha-cosmic-title">✦ Dấu Hỏi Vũ Trụ Đã Mở Khóa ✦</h3>' +
            '    <p class="haha-cosmic-sub">Chạm vào dấu hỏi phía trên để phát tín hiệu vào vũ trụ...</p>' +
            '  </div>' +
            '  <div id="haha-cosmic-stage-reveal" hidden>' +
            '    <h3 class="haha-cosmic-title">🌌 Đã phát tín hiệu vũ trụ — Vũ trụ đang phản hồi lại bạn!</h3>' +
            '    <p class="haha-cosmic-sub">Cảm ơn bạn thật nhiều vì đã yêu thương và khám phá trọn vẹn 100% khoảnh khắc kỷ niệm cùng bé Haha! ♥</p>' +
            '    <form class="haha-mod-form" id="haha-cosmic-email-form">' +
            '      <input type="email" id="haha-cosmic-email-input" required placeholder="Nhập email của bạn..." class="haha-mod-input">' +
            '      <div class="haha-mod-status" id="haha-cosmic-status"></div>' +
            '      <button type="submit" class="haha-mod-btn haha-mod-btn-primary" id="haha-cosmic-submit">Gửi tín hiệu ✨</button>' +
            '    </form>' +
            '  </div>' +
            '</div>';
          document.body.appendChild(cm);
          cm.querySelector(".haha-mod-backdrop").addEventListener("click", function () { cm.hidden = true; });
          cm.querySelector(".haha-vic-close").addEventListener("click", function () { cm.hidden = true; });

          const orbBtn = cm.querySelector("#haha-cosmic-orb-trigger");
          const sealedBox = cm.querySelector("#haha-cosmic-stage-sealed");
          const revealBox = cm.querySelector("#haha-cosmic-stage-reveal");
          const cForm = cm.querySelector("#haha-cosmic-email-form");
          const cInput = cm.querySelector("#haha-cosmic-email-input");
          const cStatus = cm.querySelector("#haha-cosmic-status");
          const cSubmit = cm.querySelector("#haha-cosmic-submit");

          function triggerCosmicReveal() {
            orbBtn.classList.add("is-burst");
            sealedBox.hidden = true;
            revealBox.hidden = false;
            if (currentUser && currentUser.email && !cInput.value) cInput.value = currentUser.email;
            if (typeof confettiField !== "undefined" && confettiField.launchGrandCelebration) {
              confettiField.launchGrandCelebration();
            }
            if (typeof festiveAudio !== "undefined" && festiveAudio.playCelebrationFanfare) {
              festiveAudio.playCelebrationFanfare(true);
            }
          }
          orbBtn.addEventListener("click", triggerCosmicReveal);
          orbBtn.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") triggerCosmicReveal(); });

          cForm.addEventListener("submit", function (ev) {
            ev.preventDefault();
            const emailVal = (cInput.value || "").trim();
            if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
              cStatus.textContent = "Vui lòng nhập đúng định dạng email của bạn nhé.";
              return;
            }
            const totalUnlocked = Object.keys(userProgress.collected || {}).length;
            if (totalUnlocked < TOTAL_COLLECTIBLES) {
              cStatus.textContent = "Bạn cần mở khóa đủ 100% bộ sưu tập mới có thể gửi tín hiệu.";
              return;
            }
            const apiUrl = getUserApiUrl();
            cSubmit.disabled = true;
            cStatus.textContent = "Đang gửi tín hiệu vào vũ trụ...";
            const rk = computeRankFromExp(userProgress.exp);
            fetch(apiUrl, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({
                type: "cosmic_reward_claim",
                userKey: currentUser.userKey,
                name: currentUser.name,
                email: emailVal,
                rankName: rk.name,
                exp: userProgress.exp,
                collectedCount: totalUnlocked,
                totalRequired: TOTAL_COLLECTIBLES,
              }),
            })
              .then(function (r) { return r.json(); })
              .then(function (res) {
                cSubmit.disabled = false;
                if (res && res.ok) {
                  userProgress.cosmicClaimed = true;
                  userProgress.cosmicEmail = emailVal;
                  saveProgressForUser(true);
                  cStatus.textContent = "✨ Tín hiệu đã được vũ trụ ghi nhận! Cảm ơn bạn thật nhiều ♥";
                  magicToast.show("🌌 Vũ trụ đã nhận được tín hiệu của bạn! Cảm ơn bạn thật nhiều ♥", 4000);
                } else {
                  cStatus.textContent = (res && res.error === "ALREADY_CLAIMED")
                    ? "Tài khoản này đã gửi tín hiệu vũ trụ rồi — cảm ơn bạn thật nhiều ♥"
                    : "Không thể gửi tín hiệu lúc này, bạn thử lại sau giây lát nhé.";
                }
              })
              .catch(function () {
                cSubmit.disabled = false;
                cStatus.textContent = "Mạng đang hơi chập chờn — bạn thử bấm Gửi lại nhé.";
              });
          });
        }
        cm.hidden = false;
      }

      function renderProfileBody() {
        const bodyHost = loggedView.querySelector("#haha-profile-tab-body");
        if (!bodyHost || !currentUser) return;
        const rk = computeRankFromExp(userProgress.exp);
        const collectedCount = Object.keys(userProgress.collected || {}).length;
        const collectPct = Math.round((collectedCount / TOTAL_COLLECTIBLES) * 100);
        const chatStats = typeof window.__hahaGetGeminiChatStats === "function" ? window.__hahaGetGeminiChatStats() : { turns: 0, recent: [] };

        if (activeProfileTab === "overview") {
          bodyHost.innerHTML =
            '<div class="haha-rank-card lol-card-' + rk.id + '">' +
            '  <div class="haha-rank-card-top">' +
            '    <span class="haha-rank-emblem">' + rk.icon + '</span>' +
            '    <div class="haha-rank-meta">' +
            '      <strong>Hạng ' + escapeHtmlSafe(rk.name) + '</strong>' +
            '      <span>' + rk.exp + ' EXP' + (rk.nextExp > rk.exp ? ' · Cần ' + (rk.nextExp - rk.exp) + ' EXP lên ' + escapeHtmlSafe(rk.nextName) : ' · Đỉnh cao tối thượng ✦') + '</span>' +
            '    </div>' +
            '  </div>' +
            '  <div class="haha-rank-bar"><div class="haha-rank-bar-fill" style="width:' + rk.pct + '%;background:' + rk.color + '"></div></div>' +
            '</div>' +
            '<div class="haha-stat-grid">' +
            '  <div class="haha-stat-tile"><strong>' + collectedCount + '/' + TOTAL_COLLECTIBLES + '</strong><span>Bộ sưu tập (' + collectPct + '%)</span></div>' +
            '  <div class="haha-stat-tile"><strong>' + Number(currentUser.totalScore || 0) + ' đ</strong><span>Điểm trò chơi (' + Number(currentUser.wins || 0) + ' ván)</span></div>' +
            '  <div class="haha-stat-tile"><strong>' + Number((userProgress.reactions && userProgress.reactions.total) || 0) + '</strong><span>Cảm xúc đã thả</span></div>' +
            '  <div class="haha-stat-tile"><strong>' + chatStats.turns + '/100</strong><span>Hội thoại AI</span></div>' +
            '</div>' +
            '<div class="haha-lol-tiers-strip">' +
            LOL_RANKS.map(function (r) {
              const reached = userProgress.exp >= r.minExp;
              return '<span class="haha-tier-dot' + (r.id === rk.id ? ' is-now' : reached ? ' is-done' : '') + '" title="' + r.name + ' (' + r.minExp + ' EXP)">' + r.icon + '</span>';
            }).join("") +
            '</div>';
        } else if (activeProfileTab === "collection") {
          const allDone = collectedCount >= TOTAL_COLLECTIBLES;
          const activeThemeObj = COLLECTION_THEMES.find(function (t) { return t.id === activeCollectionFilter; }) || COLLECTION_THEMES[0];
          const themeUnlocked = activeThemeObj.items.filter(function (it) {
            return !!userProgress.collected[activeThemeObj.id + ":" + it.k];
          }).length;

          bodyHost.innerHTML =
            (allDone
              ? '<div class="haha-cosmic-banner">' +
                '  <span>🌌 Đã mở khóa 100% Bộ Sưu Tập (' + TOTAL_COLLECTIBLES + '/' + TOTAL_COLLECTIBLES + ')!</span>' +
                '  <button type="button" class="haha-mod-btn haha-mod-btn-primary" id="haha-open-cosmic-btn">❓ Mở Dấu Hỏi Vũ Trụ</button>' +
                '</div>'
              : '<div class="haha-collect-progress-head"><span>Tiến độ khám phá toàn trang: <b>' + collectedCount + '/' + TOTAL_COLLECTIBLES + '</b> (' + collectPct + '%)</span><span>🔒 Đủ 100% mở khóa Quà Vũ Trụ ❓</span></div>') +
            '<div class="haha-collect-themes" id="haha-collect-theme-pills">' +
            COLLECTION_THEMES.map(function (t) {
              const cnt = t.items.filter(function (it) { return !!userProgress.collected[t.id + ":" + it.k]; }).length;
              return '<button type="button" class="haha-admin-tab' + (t.id === activeThemeObj.id ? ' is-active' : '') + '" data-col-theme="' + t.id + '">' +
                escapeHtmlSafe(t.name) + ' (' + cnt + '/' + t.items.length + ')</button>';
            }).join("") +
            '</div>' +
            '<div class="haha-collect-sub">Chủ đề <b>' + escapeHtmlSafe(activeThemeObj.name) + '</b>: đã mở ' + themeUnlocked + '/' + activeThemeObj.items.length + ' ô</div>' +
            '<div class="haha-collect-grid">' +
            activeThemeObj.items.map(function (it) {
              const isOpen = !!userProgress.collected[activeThemeObj.id + ":" + it.k];
              return '<div class="haha-collect-slot' + (isOpen ? ' is-unlocked' : ' is-locked') + '" title="' + escapeHtmlSafe(isOpen ? it.title : it.hint) + '">' +
                '  <span class="haha-slot-ico">' + (isOpen ? it.icon : '🔒') + '</span>' +
                '  <span class="haha-slot-name">' + escapeHtmlSafe(isOpen ? it.title : 'Chưa khám phá') + '</span>' +
                '  <span class="haha-slot-hint">' + escapeHtmlSafe(isOpen ? '✓ Đã sở hữu' : it.hint) + '</span>' +
                '</div>';
            }).join("") +
            '</div>';

          bodyHost.querySelectorAll("[data-col-theme]").forEach(function (b) {
            b.addEventListener("click", function () {
              activeCollectionFilter = b.dataset.colTheme;
              renderProfileBody();
            });
          });
          const cosmicBtn = bodyHost.querySelector("#haha-open-cosmic-btn");
          if (cosmicBtn) cosmicBtn.addEventListener("click", openCosmicRewardDialog);
        } else if (activeProfileTab === "history") {
          const gameKeys = Object.keys(userProgress.games || {});
          const gameRowsHtml = gameKeys.length
            ? gameKeys.map(function (gk) {
                const g = userProgress.games[gk];
                return '<div class="haha-hist-row"><span>🎮 ' + escapeHtmlSafe(g.name || gk) + '</span><strong>' + Number(g.totalScore || 0) + ' đ (' + Number(g.wins || 0) + ' ván)</strong></div>';
              }).join("")
            : '<p class="haha-mod-sub">Chưa có lịch sử thắng ván nào — thử chơi mini-game ngay nhé!</p>';

          const reactByType = (userProgress.reactions && userProgress.reactions.byType) || {};
          const reactChips = Object.keys(reactByType).map(function (rkKey) {
            return '<span class="haha-react-chip-stat">' + escapeHtmlSafe(rkKey) + ': ×' + reactByType[rkKey] + '</span>';
          }).join("") || '<span class="haha-mod-sub">Chưa thả cảm xúc nào.</span>';

          const cmtRowsHtml = (userProgress.comments || []).length
            ? userProgress.comments.slice(0, 8).map(function (c) {
                return '<div class="haha-hist-row"><span>💬 ' + escapeHtmlSafe(c.text) + '</span><small>' + escapeHtmlSafe(c.time || "") + '</small></div>';
              }).join("")
            : '<p class="haha-mod-sub">Chưa có bình luận / lời chúc nào từ tài khoản này.</p>';

          const chatRowsHtml = chatStats.recent.length
            ? chatStats.recent.map(function (q) {
                return '<div class="haha-hist-row"><span>✨ ' + escapeHtmlSafe(q) + '</span></div>';
              }).join("")
            : '<p class="haha-mod-sub">Chưa có cuộc trò chuyện nào với trợ lý AI.</p>';

          bodyHost.innerHTML =
            '<div class="haha-hist-sec"><h4>🏆 Thành tích từng trò chơi</h4>' + gameRowsHtml + '</div>' +
            '<div class="haha-hist-sec"><h4>❤️ Biểu cảm đã thả (' + Number((userProgress.reactions && userProgress.reactions.total) || 0) + ' lượt)</h4><div class="haha-react-breakdown">' + reactChips + '</div></div>' +
            '<div class="haha-hist-sec"><h4>💌 Lịch sử bình luận gần đây</h4>' + cmtRowsHtml + '</div>' +
            '<div class="haha-hist-sec"><h4>🧚 Lịch sử trò chuyện AI (' + chatStats.turns + '/100)</h4>' + chatRowsHtml + '</div>';
        } else if (activeProfileTab === "settings") {
          const isGuestAcc = currentUser.provider === "guest" || currentUser.provider === "local";
          bodyHost.innerHTML =
            (isGuestAcc
              ? '<div class="haha-hist-sec">' +
                '  <h4>🔐 Đổi Mã PIN đăng nhập nhanh</h4>' +
                '  <form class="haha-mod-form" id="haha-change-pin-form">' +
                '    <input type="password" id="haha-old-pin" inputmode="numeric" minlength="4" maxlength="6" required placeholder="Mã PIN hiện tại" class="haha-mod-input">' +
                '    <input type="password" id="haha-new-pin" inputmode="numeric" minlength="4" maxlength="6" required placeholder="Mã PIN mới (4–6 số)" class="haha-mod-input">' +
                '    <input type="password" id="haha-confirm-pin" inputmode="numeric" minlength="4" maxlength="6" required placeholder="Nhập lại Mã PIN mới" class="haha-mod-input">' +
                '    <div class="haha-mod-status" id="haha-pin-change-status"></div>' +
                '    <button type="submit" class="haha-mod-btn haha-mod-btn-primary" id="haha-pin-change-btn">Cập nhật Mã PIN</button>' +
                '  </form>' +
                '</div>'
              : '<p class="haha-mod-sub">Tài khoản đăng nhập trực tiếp qua <b>' + escapeHtmlSafe(currentUser.provider) + '</b> — mật khẩu được bảo vệ bởi máy chủ ' + escapeHtmlSafe(currentUser.provider) + '.</p>') +
            '<div class="haha-mod-actions" style="margin-top:12px;">' +
            (isOwnerAccount(currentUser)
              ? '<button type="button" class="haha-mod-btn haha-mod-btn-primary" id="haha-open-owner-panel">🛡️ Mở Quản trị Owner</button>'
              : "") +
            '  <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-user-logout-btn">Đăng xuất</button>' +
            '</div>';

          const pinForm = bodyHost.querySelector("#haha-change-pin-form");
          if (pinForm) {
            pinForm.addEventListener("submit", function (ev) {
              ev.preventDefault();
              const oldP = (bodyHost.querySelector("#haha-old-pin").value || "").trim();
              const newP = (bodyHost.querySelector("#haha-new-pin").value || "").trim();
              const cfP = (bodyHost.querySelector("#haha-confirm-pin").value || "").trim();
              const stEl = bodyHost.querySelector("#haha-pin-change-status");
              const btnEl = bodyHost.querySelector("#haha-pin-change-btn");
              if (newP.length < 4 || newP !== cfP) {
                stEl.textContent = "Mã PIN mới phải từ 4–6 số và trùng khớp cả 2 ô.";
                return;
              }
              const apiUrl = getUserApiUrl();
              btnEl.disabled = true;
              stEl.textContent = "Đang xác thực & đổi Mã PIN...";
              fetch(apiUrl, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify({
                  type: "user_change_pin",
                  userKey: currentUser.userKey,
                  oldPin: oldP,
                  newPin: newP,
                }),
              })
                .then(function (r) { return r.json(); })
                .then(function (res) {
                  btnEl.disabled = false;
                  if (res && res.ok) {
                    pinForm.reset();
                    stEl.textContent = "✅ Đổi Mã PIN thành công!";
                    magicToast.show("🔐 Đã đổi Mã PIN thành công!", 2600);
                  } else if (res && res.error === "WRONG_USER_PIN") {
                    stEl.textContent = "Mã PIN hiện tại chưa đúng.";
                  } else if (res && res.error === "RATE_LIMITED") {
                    stEl.textContent = "Thử sai quá nhiều lần — vui lòng đợi vài phút rồi thử lại.";
                  } else {
                    stEl.textContent = "Không thể đổi Mã PIN lúc này, thử lại sau nhé.";
                  }
                })
                .catch(function () {
                  btnEl.disabled = false;
                  stEl.textContent = "Mạng đang gián đoạn, bạn thử lại nhé.";
                });
            });
          }

          const ownerOpen = bodyHost.querySelector("#haha-open-owner-panel");
          if (ownerOpen) {
            ownerOpen.addEventListener("click", function () {
              modal.hidden = true;
              if (typeof window.__hahaOpenAdminPanel === "function") window.__hahaOpenAdminPanel();
            });
          }
          const logoutBtn = bodyHost.querySelector("#haha-user-logout-btn");
          if (logoutBtn) {
            logoutBtn.addEventListener("click", function () {
              saveUser(null);
              renderModalState();
              magicToast.show("Đã đăng xuất tài khoản.", 2400);
            });
          }
        }
      }

      function renderModalState() {
        updateHeadButtons();
        if (activeModalScreen === "notifications") {
          renderNotificationsScreen();
          return;
        }
        if (activeModalScreen === "messages" && currentUser && currentUser.name) {
          renderMessagesScreen();
          return;
        }
        notifView.hidden = true;
        dmView.hidden = true;
        levelUpFlashEl.hidden = true;

        if (currentUser && currentUser.name) {
          ensureDailyQuestNotification();
          if (modalHeading) modalHeading.textContent = "🏅 Hồ Sơ & Thành Tích Cá Nhân";
          loggedView.hidden = false;
          guestView.hidden = true;
          const rk = computeRankFromExp(userProgress.exp);
          const ownerTag = isOwnerAccount(currentUser)
            ? '<span class="haha-owner-badge">★ Owner Admin</span>'
            : "";
          const providerLabel =
            currentUser.provider === "google"
              ? "Google"
              : currentUser.provider === "facebook"
              ? "Facebook"
              : "Tài khoản khách";
          const avHtml = currentUser.avatar
            ? '<div class="haha-auth-avatar-wrap lol-frame-' + rk.id + '"><img class="haha-auth-avatar-lg" src="' + escapeHtmlSafe(currentUser.avatar) + '" referrerpolicy="no-referrer" alt=""></div>'
            : '<div class="haha-auth-avatar-wrap lol-frame-' + rk.id + '"><div class="haha-auth-avatar-lg">' +
              escapeHtmlSafe(String(currentUser.name).trim().slice(0, 2).toUpperCase()) +
              "</div></div>";
          loggedView.innerHTML =
            '<div class="haha-auth-profile-banner">' +
            avHtml +
            '  <div class="haha-profile-head-meta">' +
            '    <div class="haha-profile-name-row"><strong>' + escapeHtmlSafe(currentUser.name) + '</strong>' +
            '      <span class="lol-rank-pill lol-rank-' + rk.id + '">' + rk.icon + ' ' + escapeHtmlSafe(rk.name) + '</span>' +
            '    </div>' +
            '    <div class="haha-mod-sub">' + providerLabel + ' · ' + rk.exp + ' EXP</div>' +
            ownerTag +
            '  </div>' +
            '</div>' +
            '<div class="haha-admin-tabs haha-profile-tabs">' +
            '  <button type="button" class="haha-admin-tab' + (activeProfileTab === "overview" ? " is-active" : "") + '" data-ptab="overview">🏅 Tổng quan</button>' +
            '  <button type="button" class="haha-admin-tab' + (activeProfileTab === "collection" ? " is-active" : "") + '" data-ptab="collection">🎁 Bộ sưu tập</button>' +
            '  <button type="button" class="haha-admin-tab' + (activeProfileTab === "history" ? " is-active" : "") + '" data-ptab="history">📜 Lịch sử</button>' +
            '  <button type="button" class="haha-admin-tab' + (activeProfileTab === "settings" ? " is-active" : "") + '" data-ptab="settings">⚙️ Tài khoản</button>' +
            '</div>' +
            '<div id="haha-profile-tab-body"></div>';

          loggedView.querySelectorAll("[data-ptab]").forEach(function (tb) {
            tb.addEventListener("click", function () {
              activeProfileTab = tb.dataset.ptab;
              loggedView.querySelectorAll("[data-ptab]").forEach(function (x) {
                x.classList.toggle("is-active", x.dataset.ptab === activeProfileTab);
              });
              renderProfileBody();
            });
          });
          renderProfileBody();
        } else {
          if (modalHeading) modalHeading.textContent = "👤 Đăng nhập thành viên";
          loggedView.hidden = true;
          guestView.hidden = false;
        }
      }

      function syncCloudScoreAfterOAuth(uObj) {
        const apiUrl = getUserApiUrl();
        if (!apiUrl || typeof fetch !== "function" || !uObj) return;
        fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            type: "user_auth",
            userKey: uObj.userKey,
            name: uObj.name,
            avatar: uObj.avatar || "",
            provider: uObj.provider || "google",
          }),
        })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res && res.ok) {
              if (typeof window.__hahaUpdateUserScore === "function") {
                window.__hahaUpdateUserScore(res.totalScore || 0, res.wins || 0);
              }
              if (res.profile && typeof res.profile === "object") {
                if (Number(res.profile.exp || 0) > userProgress.exp) userProgress.exp = Number(res.profile.exp || 0);
                if (Array.isArray(res.profile.collectedKeys)) {
                  res.profile.collectedKeys.forEach(function (ck) {
                    if (ck) userProgress.collected[ck] = userProgress.collected[ck] || Date.now();
                  });
                }
                saveProgressForUser(false);
              }
              renderModalState();
            }
          })
          .catch(function () {});
      }

      // 1. Form Đăng nhập tài khoản khách (Tên ≤ 16 ký tự + Mã PIN, chống trùng tên, tiếp tục lịch sử cũ)
      if (guestForm) {
        guestForm.addEventListener("submit", function (ev) {
          ev.preventDefault();
          const nameVal = (guestNameEl.value || "").trim().slice(0, 16);
          const pinVal = (guestPinEl.value || "").trim();
          if (!nameVal) {
            authStatusEl.textContent = "Vui lòng nhập tên đăng nhập (tối đa 16 ký tự).";
            return;
          }
          if (!/^\d{4,6}$/.test(pinVal)) {
            authStatusEl.textContent = "Mã PIN cần gồm 4 đến 6 chữ số để bảo vệ tài khoản của bạn.";
            return;
          }
          const userKey = "guest_" + nameVal.toLowerCase().replace(/\s+/g, "_");
          const apiUrl = getUserApiUrl();
          guestSubmitBtn.disabled = true;
          authStatusEl.textContent = "Đang xác thực tài khoản...";

          function finishGuestLogin(res) {
            const uObj = {
              userKey: userKey,
              name: nameVal,
              email: "",
              avatar: "",
              provider: "guest",
              totalScore: Number((res && res.totalScore) || 0),
              wins: Number((res && res.wins) || 0),
            };
            saveUser(uObj);
            if (res && res.profile && typeof res.profile === "object") {
              if (Number(res.profile.exp || 0) > userProgress.exp) userProgress.exp = Number(res.profile.exp || 0);
              if (Array.isArray(res.profile.collectedKeys)) {
                res.profile.collectedKeys.forEach(function (ck) {
                  if (ck) userProgress.collected[ck] = userProgress.collected[ck] || Date.now();
                });
              }
              saveProgressForUser(false);
            }
            guestPinEl.value = "";
            closeAcc();
            magicToast.show("Chào mừng " + nameVal + " trở lại nhà Haha ♥", 2800);
          }

          if (apiUrl && typeof fetch === "function") {
            fetch(apiUrl, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({
                type: "user_auth",
                userKey: userKey,
                name: nameVal,
                pin: pinVal,
                provider: "guest",
              }),
            })
              .then(function (r) { return r.json(); })
              .then(function (res) {
                guestSubmitBtn.disabled = false;
                if (res && res.ok) {
                  finishGuestLogin(res);
                } else if (res && res.error === "WRONG_USER_PIN") {
                  authStatusEl.textContent = "Tên này đã có người đăng ký — hãy nhập đúng Mã PIN của bạn hoặc chọn tên khác.";
                } else if (res && res.error === "RATE_LIMITED") {
                  authStatusEl.textContent = "Nhập sai quá nhiều lần — vui lòng đợi vài phút rồi thử lại.";
                } else {
                  authStatusEl.textContent = "Không thể xác thực lúc này, bạn thử lại nhé.";
                }
              })
              .catch(function () {
                guestSubmitBtn.disabled = false;
                finishGuestLogin({});
              });
          } else {
            guestSubmitBtn.disabled = false;
            finishGuestLogin({});
          }
        });
      }

      // 2. Google Identity Services OAuth 2.0 chính chủ (không giới hạn 16 ký tự)
      const gClientId = String(authCfg.googleClientId || "").trim();
      if (gClientId) {
        const s = document.createElement("script");
        s.src = "https://accounts.google.com/gsi/client";
        s.async = true;
        s.defer = true;
        s.onload = function () {
          if (window.google && window.google.accounts && window.google.accounts.id) {
            window.google.accounts.id.initialize({
              client_id: gClientId,
              callback: function (resp) {
                const payload = decodeJwtPayloadSafe(resp && resp.credential);
                if (!payload) return;
                const uObj = {
                  userKey: String(payload.email || payload.sub || payload.name).toLowerCase(),
                  name: String(payload.name || payload.email || "Thành viên").trim().slice(0, 60),
                  email: payload.email || "",
                  avatar: payload.picture || "",
                  provider: "google",
                  googleIdToken: resp.credential,
                };
                saveUser(uObj);
                syncCloudScoreAfterOAuth(uObj);
                closeAcc();
                magicToast.show("Chào mừng " + uObj.name + " ♥", 2800);
              },
            });
            window.google.accounts.id.renderButton(googleSlot, {
              theme: "outline",
              size: "large",
              width: "100%",
              text: "continue_with",
            });
            googleFallbackBtn.hidden = true;
          }
        };
        document.head.appendChild(s);
        googleFallbackBtn.addEventListener("click", function () {
          if (window.google && window.google.accounts && window.google.accounts.id) {
            window.google.accounts.id.prompt();
          } else if (authStatusEl) {
            authStatusEl.textContent = "Đang tải dịch vụ Google, bạn đợi 1 giây rồi chạm lại nhé...";
          }
        });
      } else {
        googleFallbackBtn.addEventListener("click", function () {
          if (authStatusEl) authStatusEl.textContent = "Chưa gắn googleClientId trong content.js.";
        });
      }

      // 3. Facebook Login SDK chính chủ (không giới hạn 16 ký tự)
      const fbAppId = String(authCfg.facebookAppId || "").trim();
      fbBtn.addEventListener("click", function () {
        if (!fbAppId) {
          if (authStatusEl) authStatusEl.textContent = "Chưa gắn facebookAppId trong content.js.";
          return;
        }
        function doFbLogin() {
          if (!window.FB) return;
          window.FB.login(
            function (response) {
              if (response && response.authResponse) {
                window.FB.api("/me", { fields: "id,name,picture.type(large)" }, function (me) {
                  if (!me || !me.name) return;
                  const uObj = {
                    userKey: "fb-" + (me.id || me.name.toLowerCase()),
                    name: String(me.name).trim().slice(0, 60),
                    email: "",
                    avatar: (me.picture && me.picture.data && me.picture.data.url) || "",
                    provider: "facebook",
                  };
                  saveUser(uObj);
                  syncCloudScoreAfterOAuth(uObj);
                  closeAcc();
                  magicToast.show("Xin chào " + uObj.name + "! ♥", 2800);
                });
              }
            },
            { scope: "public_profile" }
          );
        }
        if (window.FB) {
          doFbLogin();
        } else {
          if (authStatusEl) authStatusEl.textContent = "Đang kết nối Facebook...";
          window.fbAsyncInit = function () {
            window.FB.init({ appId: fbAppId, cookie: true, xfbml: false, version: "v19.0" });
            doFbLogin();
          };
          const fbScript = document.createElement("script");
          fbScript.src = "https://connect.facebook.net/vi_VN/sdk.js";
          fbScript.async = true;
          document.head.appendChild(fbScript);
        }
      });

      modal.__refresh = renderModalState;
      accountModal = modal;
      return modal;
    }

    function openAccountModal() {
      if (currentUser && currentUser.name) {
        ensureDailyQuestNotification();
      }
      const m = ensureAccountModal();
      const hasAlert = getUnreadNotificationsCount() > 0 || !!(currentUser && userProgress.pendingLevelUp);
      activeModalScreen = hasAlert ? "notifications" : "main";
      m.__refresh();
      m.hidden = false;
      if (currentUser && currentUser.name) {
        fetchSocialInbox(function () {
          if (!m.hidden && activeModalScreen === "notifications") m.__refresh();
        });
      }
    }
    window.__hahaOpenAccountModal = openAccountModal;
    toggleBtn.addEventListener("click", openAccountModal);

    if (currentUser && currentUser.name) {
      ensureDailyQuestNotification();
      setTimeout(function () { fetchSocialInbox(); }, 1800);
    }
    renderToggleIcon();
    if (currentUser) {
      setTimeout(function () {
        try {
          window.dispatchEvent(new CustomEvent("haha:user-changed", { detail: currentUser }));
        } catch (e) {}
      }, 250);
    }
  }

  /* --------------------------------------------------------------------------
     ĐỒNG BỘ GÓP ẢNH (CÓ DUYỆT + BÁO GMAIL) & BẢNG DUYỆT ADMIN KHÓA CỨNG
     Quy tắc bất biến:
       - Không lưu ADMIN_PIN trong code frontend; xác thực hoàn toàn phía Apps Script.
       - Ảnh góp mới vào trạng thái "pending" (chưa hiện công khai), tự báo Gmail.
       - Admin trên web CHỈ được xem/sửa/duyệt/từ chối mục đang "pending".
       - Khi đã "approved" -> KHÓA CỨNG, không có nút xóa hay sửa từ web.
     -------------------------------------------------------------------------- */
  function initCloudPhotoAndAdminSystem() {
    function getApiUrl() {
      if (typeof CONFIG === "undefined" || !CONFIG.wishes) return "";
      return String(CONFIG.wishes.commentApiUrl || "").trim();
    }

    function getChapterOptions() {
      const list = (typeof CONFIG !== "undefined" && Array.isArray(CONFIG.months)) ? CONFIG.months : [];
      return list.map(function (m, idx) {
        const cid = String(m.id || ("month-" + idx));
        const label = (m.badge ? m.badge + " — " : "") + (m.title || cid);
        return { id: cid, label: label };
      });
    }

    function formatNowTimeStr() {
      const now = new Date();
      return (
        String(now.getHours()).padStart(2, "0") +
        ":" +
        String(now.getMinutes()).padStart(2, "0") +
        " · " +
        String(now.getDate()).padStart(2, "0") +
        "/" +
        String(now.getMonth() + 1).padStart(2, "0") +
        "/" +
        now.getFullYear()
      );
    }

    function compressPhotoForCloud(file, done) {
      const reader = new FileReader();
      reader.onload = function (ev) {
        const img = new Image();
        img.onload = function () {
          try {
            const maxSide = 840;
            let w = img.naturalWidth || img.width;
            let h = img.naturalHeight || img.height;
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
            ctx.drawImage(img, 0, 0, w, h);
            const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
            const base64 = dataUrl.indexOf(",") !== -1 ? dataUrl.split(",")[1] : "";
            done({ base64: base64, dataUrl: dataUrl });
          } catch (err) {
            done(null);
          }
        };
        img.onerror = function () { done(null); };
        img.src = ev.target.result;
      };
      reader.onerror = function () { done(null); };
      reader.readAsDataURL(file);
    }

    // 1. Tải toàn bộ ảnh góp ĐÃ DUYỆT từ 1 request hợp nhất (?action=bootstrap) và gắn vào từng chương
    function syncApprovedCloudPhotos(forceRefresh) {
      const apiUrl = getApiUrl();
      if (!apiUrl || typeof fetch !== "function") return Promise.resolve();
      const bootFn = window.__hahaFetchBootstrap;
      const promise = typeof bootFn === "function"
        ? bootFn(apiUrl, !!forceRefresh)
        : fetch(apiUrl + (apiUrl.indexOf("?") === -1 ? "?" : "&") + "action=photos").then(function (r) { return r.json(); });
      return promise
        .then(function (data) {
          if (!data || !Array.isArray(data.photos)) return;
          const byChapter = {};
          data.photos.forEach(function (p) {
            const cid = String(p.chapterId || "month-0");
            if (!byChapter[cid]) byChapter[cid] = [];
            byChapter[cid].push(p);
          });
          const hooks = window.__hahaChapterPhotoHooks || {};
          Object.keys(hooks).forEach(function (cid) {
            try {
              hooks[cid](byChapter[cid] || []);
            } catch (e) {}
          });
        })
        .catch(function () {});
    }

    // 2. Hộp thoại "+ Góp ảnh" gửi lên hàng đợi CHỜ DUYỆT (tự báo Gmail cho bố mẹ)
    let contribModal = null;
    let activeChapterInfo = { id: "month-0", badge: "Tháng 1" };
    let isUploadingPhoto = false;

    function ensureContributeModal() {
      if (contribModal) return contribModal;
      const modal = el("div", "haha-mod-modal");
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-label", "Góp ảnh kỷ niệm cho Haha");
      modal.hidden = true;

      const backdrop = el("div", "haha-mod-backdrop");
      const card = el("div", "haha-mod-card");
      card.innerHTML =
        '<div class="haha-mod-head">' +
        '  <div>' +
        '    <h3 class="haha-mod-title">📷 Góp ảnh cho Haha</h3>' +
        '    <p class="haha-mod-sub" id="haha-contrib-chapter-label"></p>' +
        '  </div>' +
        '  <button type="button" class="haha-mod-close" aria-label="Đóng">✕</button>' +
        '</div>' +
        '<form class="haha-mod-form" id="haha-contrib-form">' +
        '  <label class="haha-mod-label">Chọn ảnh (tối đa 3 ảnh)' +
        '    <input type="file" id="haha-contrib-files" accept="image/*" multiple required class="haha-mod-file">' +
        '  </label>' +
        '  <div class="haha-crop-box" id="haha-contrib-crop-box" hidden>' +
        '    <div class="haha-crop-stage" id="haha-contrib-crop-stage"><img id="haha-contrib-crop-img" alt="Căn khung vuông"></div>' +
        '    <div class="haha-crop-nudge-row">' +
        '      <button type="button" class="haha-crop-nudge-btn" data-nudge="-8,0" aria-label="Sang trái">←</button>' +
        '      <button type="button" class="haha-crop-nudge-btn" data-nudge="0,-8" aria-label="Lên trên">↑</button>' +
        '      <button type="button" class="haha-crop-nudge-btn" data-nudge="reset" aria-label="Căn giữa">⊙</button>' +
        '      <button type="button" class="haha-crop-nudge-btn" data-nudge="0,8" aria-label="Xuống dưới">↓</button>' +
        '      <button type="button" class="haha-crop-nudge-btn" data-nudge="8,0" aria-label="Sang phải">→</button>' +
        '    </div>' +
        '  </div>' +
        '  <input type="text" id="haha-contrib-author" maxlength="50" placeholder="Tên người gửi..." class="haha-mod-input">' +
        '  <input type="text" id="haha-contrib-caption" maxlength="160" placeholder="Chú thích ngắn (tùy chọn)..." class="haha-mod-input">' +
        '  <div class="haha-mod-status" id="haha-contrib-status" aria-live="polite"></div>' +
        '  <div class="haha-mod-actions">' +
        '    <button type="button" class="haha-mod-btn haha-mod-btn-ghost" data-contrib-close>Hủy</button>' +
        '    <button type="submit" class="haha-mod-btn haha-mod-btn-primary" id="haha-contrib-submit">Đăng ảnh</button>' +
        '  </div>' +
        '</form>';

      modal.appendChild(backdrop);
      modal.appendChild(card);
      document.body.appendChild(modal);

      function closeModal() {
        if (isUploadingPhoto) return;
        modal.hidden = true;
      }
      backdrop.addEventListener("click", closeModal);
      card.querySelector(".haha-mod-close").addEventListener("click", closeModal);
      card.querySelector("[data-contrib-close]").addEventListener("click", closeModal);

      const form = card.querySelector("#haha-contrib-form");
      const filesInput = card.querySelector("#haha-contrib-files");
      const cropBox = card.querySelector("#haha-contrib-crop-box");
      const cropStage = card.querySelector("#haha-contrib-crop-stage");
      const cropImg = card.querySelector("#haha-contrib-crop-img");
      const authorInput = card.querySelector("#haha-contrib-author");
      const captionInput = card.querySelector("#haha-contrib-caption");
      const statusEl = card.querySelector("#haha-contrib-status");
      const submitBtn = card.querySelector("#haha-contrib-submit");

      let posX = 50;
      let posY = 50;
      function applyCropPos() {
        posX = Math.max(0, Math.min(100, Math.round(posX)));
        posY = Math.max(0, Math.min(100, Math.round(posY)));
        cropImg.style.objectPosition = posX + "% " + posY + "%";
      }
      card.querySelectorAll("[data-nudge]").forEach(function (nBtn) {
        nBtn.addEventListener("click", function () {
          const v = nBtn.getAttribute("data-nudge");
          if (v === "reset") { posX = 50; posY = 50; }
          else {
            const parts = v.split(",");
            posX += Number(parts[0] || 0);
            posY += Number(parts[1] || 0);
          }
          applyCropPos();
        });
      });

      // Hỗ trợ chạm kéo trực tiếp ngón tay / chuột trên khung vuông 1:1
      let dragStart = null;
      cropStage.addEventListener("pointerdown", function (ev) {
        dragStart = { x: ev.clientX, y: ev.clientY, px: posX, py: posY };
        if (cropStage.setPointerCapture) cropStage.setPointerCapture(ev.pointerId);
      });
      cropStage.addEventListener("pointermove", function (ev) {
        if (!dragStart) return;
        const dx = ev.clientX - dragStart.x;
        const dy = ev.clientY - dragStart.y;
        posX = dragStart.px - dx * 0.5;
        posY = dragStart.py - dy * 0.5;
        applyCropPos();
      });
      ["pointerup", "pointercancel"].forEach(function (evName) {
        cropStage.addEventListener(evName, function () { dragStart = null; });
      });

      filesInput.addEventListener("change", function () {
        const f0 = filesInput.files && filesInput.files[0];
        if (!f0) {
          cropBox.hidden = true;
          return;
        }
        posX = 50;
        posY = 50;
        applyCropPos();
        const reader = new FileReader();
        reader.onload = function (ev) {
          cropImg.src = ev.target.result;
          cropBox.hidden = false;
        };
        reader.readAsDataURL(f0);
      });

      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (isUploadingPhoto) return;
        const apiUrl = getApiUrl();
        if (!apiUrl) {
          statusEl.textContent = "Chưa cấu hình đường dẫn đồng bộ ảnh.";
          return;
        }
        const selected = Array.prototype.slice.call(filesInput.files || []).slice(0, 3);
        if (!selected.length) {
          statusEl.textContent = "Bạn hãy chọn ít nhất 1 tấm ảnh nhé.";
          return;
        }

        const author = authorInput.value.trim() || "Người thân của Haha";
        const caption = captionInput.value.trim() || "Ảnh gia đình vừa góp ♥";
        const chapterId = activeChapterInfo.id || "month-0";

        isUploadingPhoto = true;
        submitBtn.disabled = true;
        submitBtn.textContent = "Đang gửi...";
        statusEl.textContent = "Đang tải " + selected.length + " ảnh lên...";

        let sentOk = 0;
        let failed = 0;

        function sendNext(idx) {
          if (idx >= selected.length) {
            isUploadingPhoto = false;
            submitBtn.disabled = false;
            submitBtn.textContent = "Đăng ảnh";
            if (sentOk > 0) {
              form.reset();
              cropBox.hidden = true;
              modal.hidden = true;
              magicToast.show(
                "Cảm ơn bạn đã gửi " + sentOk + " ảnh kỷ niệm cho Haha ♥",
                3600
              );
              festiveAudio.playSparkle();
            } else {
              statusEl.textContent =
                "Chưa gửi được ảnh (kiểm tra mạng hoặc thử ảnh nhẹ hơn nhé).";
            }
            return;
          }

          const f = selected[idx];
          compressPhotoForCloud(f, function (res) {
            if (!res || !res.base64 || res.base64.length > 2100000) {
              failed += 1;
              sendNext(idx + 1);
              return;
            }
            const photoId =
              "photo-" + Date.now() + "-" + Math.floor(Math.random() * 10000);
            const curU = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
            function sendToAppsScript(payloadObj) {
              fetch(apiUrl, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify(payloadObj),
              })
                .then(function (r) { return r.json(); })
                .then(function (json) {
                  if (json && json.ok) sentOk += 1;
                  else failed += 1;
                  sendNext(idx + 1);
                })
                .catch(function () {
                  failed += 1;
                  sendNext(idx + 1);
                });
            }

            if (curU && curU.usePersonalDrive && curU.googleAccessToken) {
              // Tùy chọn lưu ảnh vào chính Google Drive của khách (fallback về Drive Admin nếu lỗi)
              const boundary = "haha_bnd_" + Date.now();
              const metaPart = JSON.stringify({ name: f.name || photoId + ".jpg", mimeType: "image/jpeg" });
              const bodyMultipart =
                "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
                metaPart + "\r\n--" + boundary + "\r\nContent-Type: image/jpeg\r\nContent-Transfer-Encoding: base64\r\n\r\n" +
                res.base64 + "\r\n--" + boundary + "--";
              fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {
                method: "POST",
                headers: {
                  Authorization: "Bearer " + curU.googleAccessToken,
                  "Content-Type": "multipart/related; boundary=" + boundary,
                },
                body: bodyMultipart,
              })
                .then(function (r) { return r.json(); })
                .then(function (up) {
                  if (!up || !up.id) throw new Error("drive_fail");
                  return fetch("https://www.googleapis.com/drive/v3/files/" + up.id + "/permissions", {
                    method: "POST",
                    headers: {
                      Authorization: "Bearer " + curU.googleAccessToken,
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ role: "reader", type: "anyone" }),
                  }).then(function () { return up.id; });
                })
                .then(function (userFileId) {
                  sendToAppsScript({
                    type: "photo_link",
                    id: photoId,
                    chapterId: chapterId,
                    author: author,
                    caption: caption,
                    thumbPos: posX + "% " + posY + "%",
                    fileId: userFileId,
                    time: formatNowTimeStr(),
                  });
                })
                .catch(function () {
                  sendToAppsScript({
                    type: "photo_file",
                    id: photoId,
                    chapterId: chapterId,
                    author: author,
                    caption: caption,
                    thumbPos: posX + "% " + posY + "%",
                    fileName: f.name || photoId + ".jpg",
                    mimeType: "image/jpeg",
                    dataBase64: res.base64,
                    time: formatNowTimeStr(),
                  });
                });
            } else {
              sendToAppsScript({
                type: "photo_file",
                id: photoId,
                chapterId: chapterId,
                author: author,
                caption: caption,
                thumbPos: posX + "% " + posY + "%",
                fileName: f.name || photoId + ".jpg",
                mimeType: "image/jpeg",
                dataBase64: res.base64,
                time: formatNowTimeStr(),
              });
            }
          });
        }

        sendNext(0);
      });

      contribModal = modal;
      return modal;
    }

    window.__hahaOpenContributeModal = function (chapterInfo) {
      activeChapterInfo = chapterInfo || { id: "month-0", badge: "Mục kỷ niệm" };
      const modal = ensureContributeModal();
      const label = modal.querySelector("#haha-contrib-chapter-label");
      const statusEl = modal.querySelector("#haha-contrib-status");
      const authorEl = modal.querySelector("#haha-contrib-author");
      const curUser = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
      if (authorEl && curUser && curUser.name && !authorEl.value.trim()) {
        authorEl.value = curUser.name;
      }
      if (label) {
        label.textContent = "Mục đang chọn: " + (activeChapterInfo.badge || activeChapterInfo.id);
      }
      if (statusEl) statusEl.textContent = "";
      modal.hidden = false;
    };

    // 2.5. Tải Video góp ĐÃ DUYỆT (dùng chung 1 request ?action=bootstrap) & Hộp thoại "+ Góp video"
    function syncApprovedCloudVideos(forceRefresh) {
      const apiUrl = getApiUrl();
      if (!apiUrl || typeof fetch !== "function") return Promise.resolve();
      const bootFn = window.__hahaFetchBootstrap;
      const promise = typeof bootFn === "function"
        ? bootFn(apiUrl, !!forceRefresh)
        : fetch(apiUrl + (apiUrl.indexOf("?") === -1 ? "?" : "&") + "action=videos").then(function (r) { return r.json(); });
      return promise
        .then(function (data) {
          if (data && Array.isArray(data.videos) && typeof window.__hahaVideoCloudHook === "function") {
            window.__hahaVideoCloudHook(data.videos);
          }
        })
        .catch(function () {});
    }

    let videoModal = null;
    let isUploadingVideo = false;
    function ensureVideoContributeModal() {
      if (videoModal) return videoModal;
      const modal = el("div", "haha-mod-modal");
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-label", "Góp video kỷ niệm cho Haha");
      modal.hidden = true;

      const authCfg = (typeof CONFIG !== "undefined" && CONFIG.auth) ? CONFIG.auth : {};
      const largeFormUrl = String(authCfg.largeVideoDriveFormUrl || "").trim();

      const backdrop = el("div", "haha-mod-backdrop");
      const card = el("div", "haha-mod-card");
      card.innerHTML =
        '<div class="haha-mod-head">' +
        '  <div><h3 class="haha-mod-title">🎬 Góp video cho Haha</h3></div>' +
        '  <button type="button" class="haha-mod-close" aria-label="Đóng">✕</button>' +
        '</div>' +
        '<form class="haha-mod-form" id="haha-video-contrib-form">' +
        '  <label class="haha-mod-label">Chọn video ngắn (≤ 12 MB)' +
        '    <input type="file" id="haha-vcontrib-file" accept="video/*" class="haha-mod-file">' +
        '  </label>' +
        '  <input type="url" id="haha-vcontrib-link" placeholder="Hoặc dán link Google Drive (video dài không giới hạn)..." class="haha-mod-input">' +
        (largeFormUrl
          ? '<a class="haha-mod-btn haha-mod-btn-ghost" target="_blank" rel="noopener" href="' + largeFormUrl + '">☁️ Tải video lớn lên Drive</a>'
          : "") +
        '  <input type="text" id="haha-vcontrib-author" maxlength="50" placeholder="Tên người gửi..." class="haha-mod-input">' +
        '  <input type="text" id="haha-vcontrib-caption" maxlength="160" placeholder="Chú thích ngắn (tùy chọn)..." class="haha-mod-input">' +
        '  <div class="haha-mod-status" id="haha-vcontrib-status" aria-live="polite"></div>' +
        '  <div class="haha-mod-actions">' +
        '    <button type="button" class="haha-mod-btn haha-mod-btn-ghost" data-vcontrib-close>Hủy</button>' +
        '    <button type="submit" class="haha-mod-btn haha-mod-btn-primary" id="haha-vcontrib-submit">Đăng video</button>' +
        '  </div>' +
        '</form>';

      modal.appendChild(backdrop);
      modal.appendChild(card);
      document.body.appendChild(modal);

      function closeV() { if (!isUploadingVideo) modal.hidden = true; }
      backdrop.addEventListener("click", closeV);
      card.querySelector(".haha-mod-close").addEventListener("click", closeV);
      card.querySelector("[data-vcontrib-close]").addEventListener("click", closeV);

      const vForm = card.querySelector("#haha-video-contrib-form");
      const vFileIn = card.querySelector("#haha-vcontrib-file");
      const vLinkIn = card.querySelector("#haha-vcontrib-link");
      const vAuthorIn = card.querySelector("#haha-vcontrib-author");
      const vCapIn = card.querySelector("#haha-vcontrib-caption");
      const vStatus = card.querySelector("#haha-vcontrib-status");
      const vSubmit = card.querySelector("#haha-vcontrib-submit");

      vForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (isUploadingVideo) return;
        const apiUrl = getApiUrl();
        if (!apiUrl) return;
        const file = vFileIn.files && vFileIn.files[0];
        const link = vLinkIn.value.trim();
        if (!file && !link) {
          vStatus.textContent = "Bạn hãy chọn file video hoặc dán link Google Drive nhé.";
          return;
        }
        const author = vAuthorIn.value.trim() || "Người thân của Haha";
        const caption = vCapIn.value.trim() || "Video gia đình vừa góp ♥";
        const videoId = "vid-" + Date.now() + "-" + Math.floor(Math.random() * 10000);

        if (link) {
          isUploadingVideo = true;
          vSubmit.disabled = true;
          vStatus.textContent = "Đang gửi link video vào hàng đợi duyệt...";
          fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              type: "video_link",
              id: videoId,
              author: author,
              caption: caption,
              driveUrl: link,
              time: formatNowTimeStr(),
            }),
          })
            .then(function (r) { return r.json(); })
            .then(function (json) {
              isUploadingVideo = false;
              vSubmit.disabled = false;
              if (json && json.ok) {
                vForm.reset();
                modal.hidden = true;
                magicToast.show("Cảm ơn bạn đã gửi video kỷ niệm cho Haha ♥", 3600);
              } else {
                vStatus.textContent = "Link không hợp lệ hoặc chưa gửi được, bạn kiểm tra lại nhé.";
              }
            })
            .catch(function () {
              isUploadingVideo = false;
              vSubmit.disabled = false;
              vStatus.textContent = "Lỗi mạng, vui lòng thử lại.";
            });
          return;
        }

        if (file.size > 12 * 1024 * 1024) {
          vStatus.textContent =
            "Video nặng hơn 12 MB (" +
            (file.size / (1024 * 1024)).toFixed(1) +
            " MB). Hãy tải lên Google Drive rồi dán link chia sẻ vào ô Cách 2 để không giới hạn dung lượng nhé!";
          return;
        }

        isUploadingVideo = true;
        vSubmit.disabled = true;
        vStatus.textContent = "Đang tải video lên Google Drive của Admin...";
        const reader = new FileReader();
        reader.onload = function () {
          const resStr = String(reader.result || "");
          const base64 = resStr.indexOf(",") !== -1 ? resStr.split(",")[1] : "";
          fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              type: "video_file",
              id: videoId,
              author: author,
              caption: caption,
              fileName: file.name || videoId + ".mp4",
              mimeType: file.type || "video/mp4",
              dataBase64: base64,
              time: formatNowTimeStr(),
            }),
          })
            .then(function (r) { return r.json(); })
            .then(function (json) {
              isUploadingVideo = false;
              vSubmit.disabled = false;
              if (json && json.ok) {
                vForm.reset();
                modal.hidden = true;
                magicToast.show("Cảm ơn bạn đã gửi video kỷ niệm cho Haha ♥", 3600);
              } else {
                vStatus.textContent = "Chưa tải được video, bạn thử lại hoặc dùng Cách 2 nhé.";
              }
            })
            .catch(function () {
              isUploadingVideo = false;
              vSubmit.disabled = false;
              vStatus.textContent = "Lỗi mạng khi tải video, thử lại nhé.";
            });
        };
        reader.readAsDataURL(file);
      });

      videoModal = modal;
      return modal;
    }

    window.__hahaOpenVideoContributeModal = function () {
      const m = ensureVideoContributeModal();
      const authorEl = m.querySelector("#haha-vcontrib-author");
      const curUser = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
      if (authorEl && curUser && curUser.name && !authorEl.value.trim()) {
        authorEl.value = curUser.name;
      }
      const st = m.querySelector("#haha-vcontrib-status");
      if (st) st.textContent = "";
      m.hidden = false;
    };

    // 3. Bảng Duyệt Admin ẩn (?admin=1 hoặc chạm 7 lần con dấu lá thư)
    //    CHỈ chỉnh sửa & duyệt mục "pending"; đã duyệt là KHÓA CỨNG (không có nút xóa/sửa)
    const ADMIN_SESSION_KEY = "haha_admin_pin_session_v1";
    let adminModal = null;

    function getSessionPin() {
      try {
        return sessionStorage.getItem(ADMIN_SESSION_KEY) || "";
      } catch (e) {
        return "";
      }
    }

    function setSessionPin(pin) {
      try {
        if (pin) sessionStorage.setItem(ADMIN_SESSION_KEY, pin);
        else sessionStorage.removeItem(ADMIN_SESSION_KEY);
      } catch (e) {}
    }

    function postAdmin(payload) {
      const apiUrl = getApiUrl();
      if (!apiUrl) return Promise.resolve({ ok: false, error: "NO_API_URL" });
      return fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      })
        .then(function (r) { return r.json(); })
        .catch(function () { return { ok: false, error: "NETWORK_ERROR" }; });
    }

    function ensureAdminModal() {
      if (adminModal) return adminModal;
      const modal = el("div", "haha-mod-modal");
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-label", "Bảng duyệt Admin an toàn");
      modal.hidden = true;

      const backdrop = el("div", "haha-mod-backdrop");
      const card = el("div", "haha-mod-card haha-mod-card-wide");
      card.innerHTML =
        '<div class="haha-mod-head">' +
        '  <div><h3 class="haha-mod-title">🛡️ Quản trị Admin</h3></div>' +
        '  <button type="button" class="haha-mod-close" aria-label="Đóng">✕</button>' +
        '</div>' +
        '<div id="haha-admin-auth-view">' +
        '  <form class="haha-mod-form" id="haha-admin-login-form">' +
        '    <input type="password" id="haha-admin-pin-input" autocomplete="off" required placeholder="Nhập mã Admin PIN..." class="haha-mod-input">' +
        '    <input type="text" id="haha-admin-reviewer-input" maxlength="40" placeholder="Tên người duyệt (tùy chọn)" class="haha-mod-input">' +
        '    <div class="haha-mod-status" id="haha-admin-login-status" aria-live="polite"></div>' +
        '    <div class="haha-mod-actions">' +
        '      <button type="submit" class="haha-mod-btn haha-mod-btn-primary" id="haha-admin-login-btn">Đăng nhập</button>' +
        '    </div>' +
        '  </form>' +
        '</div>' +
        '<div id="haha-admin-queue-view" hidden>' +
        '  <div class="haha-admin-toolbar">' +
        '    <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-admin-refresh-btn">↻ Tải lại</button>' +
        '    <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-admin-add-btn">+ Ảnh</button>' +
        '    <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-admin-add-video-btn">+ Video</button>' +
        '    <button type="button" class="haha-mod-btn haha-mod-btn-ghost" id="haha-admin-logout-btn">Đăng xuất</button>' +
        '  </div>' +
        '  <div class="haha-admin-tabs" id="haha-admin-tabs">' +
        '    <button type="button" class="haha-admin-tab is-active" data-admin-tab="photos">📷 Ảnh chờ</button>' +
        '    <button type="button" class="haha-admin-tab" data-admin-tab="videos">🎬 Video chờ</button>' +
        '    <button type="button" class="haha-admin-tab" data-admin-tab="comments">💌 Bình luận chờ</button>' +
        '    <button type="button" class="haha-admin-tab" data-admin-tab="owner" id="haha-admin-owner-tab" hidden>🛡️ Quản lý đã duyệt (Owner)</button>' +
        '  </div>' +
        '  <div class="haha-mod-status" id="haha-admin-queue-status" aria-live="polite"></div>' +
        '  <div class="haha-admin-list" id="haha-admin-list"></div>' +
        '</div>';

      modal.appendChild(backdrop);
      modal.appendChild(card);
      document.body.appendChild(modal);

      const authView = card.querySelector("#haha-admin-auth-view");
      const queueView = card.querySelector("#haha-admin-queue-view");
      const loginForm = card.querySelector("#haha-admin-login-form");
      const pinInput = card.querySelector("#haha-admin-pin-input");
      const reviewerInput = card.querySelector("#haha-admin-reviewer-input");
      const loginStatus = card.querySelector("#haha-admin-login-status");
      const loginBtn = card.querySelector("#haha-admin-login-btn");
      const queueStatus = card.querySelector("#haha-admin-queue-status");
      const listEl = card.querySelector("#haha-admin-list");
      const ownerTabBtn = card.querySelector("#haha-admin-owner-tab");
      let activeAdminTab = "photos";
      let cachedQueueData = { pending: [], pendingVideos: [], pendingComments: [], approvedAll: [], isOwner: false };

      function getAdminAuthPayload() {
        const curUser = typeof window.__hahaGetCurrentUser === "function" ? window.__hahaGetCurrentUser() : null;
        return {
          adminPin: getSessionPin(),
          googleIdToken: (curUser && curUser.googleIdToken) || "",
        };
      }

      card.querySelectorAll("[data-admin-tab]").forEach(function (tBtn) {
        tBtn.addEventListener("click", function () {
          activeAdminTab = tBtn.getAttribute("data-admin-tab") || "photos";
          card.querySelectorAll("[data-admin-tab]").forEach(function (b) {
            b.classList.toggle("is-active", b === tBtn);
          });
          renderActiveAdminTab();
        });
      });

      function closeAdmin() { modal.hidden = true; }
      backdrop.addEventListener("click", closeAdmin);
      card.querySelector(".haha-mod-close").addEventListener("click", closeAdmin);

      function showAuth(msg) {
        authView.hidden = false;
        queueView.hidden = true;
        loginStatus.textContent = msg || "";
      }

      function renderPendingList(items) {
        listEl.innerHTML = "";
        if (!items || !items.length) {
          queueStatus.textContent = "Hiện không có ảnh nào đang chờ duyệt.";
          return;
        }
        queueStatus.textContent =
          "Có " + items.length + " ảnh đang chờ duyệt (bạn có thể sửa chú thích trước khi bấm Duyệt):";
        const chapters = getChapterOptions();

        items.forEach(function (item) {
          const row = el("div", "haha-admin-item");

          const thumb = document.createElement("img");
          thumb.className = "haha-admin-thumb";
          thumb.src = item.imageUrl;
          thumb.alt = item.caption || "Ảnh chờ duyệt";
          thumb.loading = "lazy";
          row.appendChild(thumb);

          const body = el("div", "haha-admin-item-body");
          const metaLine = el(
            "div",
            "haha-admin-meta",
            "ID: " + item.id + (item.createdAt ? " · " + item.createdAt : "")
          );
          body.appendChild(metaLine);

          const chSelect = document.createElement("select");
          chSelect.className = "haha-mod-input";
          chapters.forEach(function (opt) {
            const o = document.createElement("option");
            o.value = opt.id;
            o.textContent = opt.label;
            if (opt.id === item.chapterId) o.selected = true;
            chSelect.appendChild(o);
          });
          body.appendChild(chSelect);

          const authorIn = document.createElement("input");
          authorIn.type = "text";
          authorIn.className = "haha-mod-input";
          authorIn.maxLength = 60;
          authorIn.value = item.author || "";
          authorIn.placeholder = "Tên người gửi";
          body.appendChild(authorIn);

          const captionIn = document.createElement("input");
          captionIn.type = "text";
          captionIn.className = "haha-mod-input";
          captionIn.maxLength = 180;
          captionIn.value = item.caption || "";
          captionIn.placeholder = "Chú thích ảnh";
          body.appendChild(captionIn);

          const btns = el("div", "haha-admin-item-actions");
          const saveBtn = el("button", "haha-mod-btn haha-mod-btn-ghost", "Lưu sửa");
          saveBtn.type = "button";
          const approveBtn = el("button", "haha-mod-btn haha-mod-btn-primary", "✓ Duyệt & Khóa");
          approveBtn.type = "button";
          const rejectBtn = el("button", "haha-mod-btn haha-mod-btn-danger", "Từ chối");
          rejectBtn.type = "button";

          function setRowBusy(busy) {
            saveBtn.disabled = busy;
            approveBtn.disabled = busy;
            rejectBtn.disabled = busy;
          }

          saveBtn.addEventListener("click", function () {
            setRowBusy(true);
            const auth = getAdminAuthPayload();
            postAdmin({
              type: "admin_update_pending",
              adminPin: auth.adminPin,
              googleIdToken: auth.googleIdToken,
              targetId: item.id,
              chapterId: chSelect.value,
              author: authorIn.value.trim(),
              caption: captionIn.value.trim(),
            }).then(function (res) {
              setRowBusy(false);
              if (res && res.ok) {
              try {
                window.dispatchEvent(new CustomEvent("haha:user-commented", { detail: { text: text, kind: "wish" } }));
              } catch (e) {}
                magicToast.show("Đã lưu chỉnh sửa cho ảnh chờ duyệt!", 2500);
              } else {
                magicToast.show(
                  res && res.error === "LOCKED_AFTER_APPROVAL"
                    ? "Mục này đã được duyệt và khóa cứng!"
                    : "Chưa lưu được, thử lại nhé.",
                  3200
                );
              }
            });
          });

          approveBtn.addEventListener("click", function () {
            if (
              !window.confirm(
                "Xác nhận DUYỆT ảnh này lên web công khai? Sau khi duyệt, ảnh sẽ khóa cứng trên web (muốn sửa/gỡ phải vào Google Sheets/Drive bằng tài khoản liên kết)."
              )
            ) {
              return;
            }
            setRowBusy(true);
            const auth = getAdminAuthPayload();
            postAdmin({
              type: "admin_review",
              adminPin: auth.adminPin,
              googleIdToken: auth.googleIdToken,
              targetId: item.id,
              decision: "approve",
              chapterId: chSelect.value,
              author: authorIn.value.trim(),
              caption: captionIn.value.trim(),
              reviewer: (reviewerInput.value || "").trim() || "Admin Web",
            }).then(function (res) {
              if (res && res.ok) {
              try {
                window.dispatchEvent(new CustomEvent("haha:user-commented", { detail: { text: text, kind: "wish" } }));
              } catch (e) {}
                row.remove();
                magicToast.show("Đã duyệt & khóa cứng ảnh lên web công khai! ♥", 3200);
                syncApprovedCloudPhotos();
                if (!listEl.children.length) {
                  queueStatus.textContent = "Hiện không có ảnh nào đang chờ duyệt.";
                }
              } else {
                setRowBusy(false);
                magicToast.show(
                  res && res.error === "LOCKED_AFTER_APPROVAL"
                    ? "Ảnh này đã khóa cứng trước đó!"
                    : "Không duyệt được (kiểm tra PIN hoặc mạng).",
                  3200
                );
              }
            });
          });

          rejectBtn.addEventListener("click", function () {
            if (!window.confirm("Từ chối ảnh đang chờ duyệt này? Ảnh sẽ không hiện lên web.")) {
              return;
            }
            setRowBusy(true);
            const auth = getAdminAuthPayload();
            postAdmin({
              type: "admin_review",
              adminPin: auth.adminPin,
              googleIdToken: auth.googleIdToken,
              targetId: item.id,
              decision: "reject",
              reviewer: (reviewerInput.value || "").trim() || "Admin Web",
            }).then(function (res) {
              if (res && res.ok) {
              try {
                window.dispatchEvent(new CustomEvent("haha:user-commented", { detail: { text: text, kind: "wish" } }));
              } catch (e) {}
                row.remove();
                magicToast.show("Đã từ chối ảnh chờ duyệt.", 2600);
                if (!listEl.children.length) {
                  queueStatus.textContent = "Hiện không có ảnh nào đang chờ duyệt.";
                }
              } else {
                setRowBusy(false);
                magicToast.show("Chưa xử lý được, thử lại nhé.", 2800);
              }
            });
          });

          btns.appendChild(saveBtn);
          btns.appendChild(approveBtn);
          btns.appendChild(rejectBtn);
          body.appendChild(btns);
          row.appendChild(body);
          listEl.appendChild(row);
        });
      }

      function renderPendingVideos(items) {
        listEl.innerHTML = "";
        if (!items || !items.length) {
          queueStatus.textContent = "Hiện không có video nào đang chờ duyệt.";
          return;
        }
        queueStatus.textContent = "Có " + items.length + " video đang chờ duyệt:";
        items.forEach(function (v) {
          const row = el("div", "haha-admin-item");
          const body = el("div", "haha-admin-item-body");
          body.appendChild(el("div", "haha-admin-meta", "ID: " + v.id + " · " + (v.createdAt || "")));
          body.appendChild(el("div", "", "👤 " + (v.author || "Người thân") + " — " + (v.caption || "")));
          if (v.previewUrl || v.driveUrl) {
            const link = el("a", "haha-removed-btn", "▶ Xem trước video trên Drive");
            link.href = v.driveUrl || v.previewUrl;
            link.target = "_blank";
            link.rel = "noopener";
            body.appendChild(link);
          }
          const btns = el("div", "haha-admin-item-actions");
          const appBtn = el("button", "haha-mod-btn haha-mod-btn-primary", "✓ Duyệt & Khóa");
          appBtn.type = "button";
          const rejBtn = el("button", "haha-mod-btn haha-mod-btn-danger", "Từ chối");
          rejBtn.type = "button";
          function reviewVid(dec) {
            if (!window.confirm(dec === "approve" ? "Duyệt video này lên web công khai?" : "Từ chối video này?")) return;
            appBtn.disabled = true;
            rejBtn.disabled = true;
            const auth = getAdminAuthPayload();
            postAdmin({
              type: "admin_review_video",
              adminPin: auth.adminPin,
              googleIdToken: auth.googleIdToken,
              targetId: v.id,
              decision: dec,
              reviewer: (reviewerInput.value || "").trim() || "Admin Web",
            }).then(function (res) {
              if (res && res.ok) {
              try {
                window.dispatchEvent(new CustomEvent("haha:user-commented", { detail: { text: text, kind: "wish" } }));
              } catch (e) {}
                row.remove();
                magicToast.show(dec === "approve" ? "Đã duyệt video lên web! ♥" : "Đã từ chối video.", 2800);
                syncApprovedCloudVideos();
              } else {
                appBtn.disabled = false;
                rejBtn.disabled = false;
                magicToast.show("Chưa xử lý được video.", 2800);
              }
            });
          }
          appBtn.addEventListener("click", function () { reviewVid("approve"); });
          rejBtn.addEventListener("click", function () { reviewVid("reject"); });
          btns.appendChild(appBtn);
          btns.appendChild(rejBtn);
          body.appendChild(btns);
          row.appendChild(body);
          listEl.appendChild(row);
        });
      }

      function renderPendingComments(items) {
        listEl.innerHTML = "";
        if (!items || !items.length) {
          queueStatus.textContent = "Hiện không có bình luận nào đang chờ duyệt.";
          return;
        }
        queueStatus.textContent = "Có " + items.length + " bình luận đang chờ duyệt:";
        items.forEach(function (c) {
          const row = el("div", "haha-admin-item");
          const body = el("div", "haha-admin-item-body");
          body.appendChild(el("div", "haha-admin-meta", "ID: " + c.id + " · " + (c.author || "") + " · " + (c.time || "")));
          const txtIn = document.createElement("input");
          txtIn.type = "text";
          txtIn.className = "haha-mod-input";
          txtIn.value = c.text || "";
          body.appendChild(txtIn);
          const btns = el("div", "haha-admin-item-actions");
          const appBtn = el("button", "haha-mod-btn haha-mod-btn-primary", "✓ Duyệt & Khóa");
          appBtn.type = "button";
          const rejBtn = el("button", "haha-mod-btn haha-mod-btn-danger", "Từ chối");
          rejBtn.type = "button";
          function reviewCmt(dec) {
            appBtn.disabled = true;
            rejBtn.disabled = true;
            const auth = getAdminAuthPayload();
            postAdmin({
              type: "admin_review_comment",
              adminPin: auth.adminPin,
              googleIdToken: auth.googleIdToken,
              targetId: c.id,
              text: txtIn.value.trim(),
              decision: dec,
              reviewer: (reviewerInput.value || "").trim() || "Admin Web",
            }).then(function (res) {
              if (res && res.ok) {
              try {
                window.dispatchEvent(new CustomEvent("haha:user-commented", { detail: { text: text, kind: "wish" } }));
              } catch (e) {}
                row.remove();
                magicToast.show(dec === "approve" ? "Đã duyệt bình luận lên mọi chủ đề! ♥" : "Đã từ chối bình luận.", 2800);
                if (typeof window.__hahaRefreshComments === "function") window.__hahaRefreshComments();
              } else {
                appBtn.disabled = false;
                rejBtn.disabled = false;
                magicToast.show("Chưa xử lý được bình luận.", 2800);
              }
            });
          }
          appBtn.addEventListener("click", function () { reviewCmt("approve"); });
          rejBtn.addEventListener("click", function () { reviewCmt("reject"); });
          btns.appendChild(appBtn);
          btns.appendChild(rejBtn);
          body.appendChild(btns);
          row.appendChild(body);
          listEl.appendChild(row);
        });
      }

      function renderOwnerApprovedManager(items) {
        listEl.innerHTML = "";
        if (!cachedQueueData.isOwner) {
          queueStatus.textContent = "Chỉ tài khoản Owner (vanthaiphammm@gmail.com) mới có quyền gỡ nội dung đã duyệt.";
          return;
        }
        if (!items || !items.length) {
          queueStatus.textContent = "Chưa có nội dung đóng góp đã duyệt nào.";
          return;
        }
        queueStatus.textContent =
          "Quyền Owner (vanthaiphammm@gmail.com): Gỡ ảnh/video sẽ chuyển thành thẻ phản hồi lịch sự; gỡ bình luận sẽ chuyển thành lời gửi hoa & tim ♥";
        items.forEach(function (it) {
          const row = el("div", "haha-admin-item");
          const body = el("div", "haha-admin-item-body");
          const kindLabel = it.kind === "photo" ? "📷 Ảnh" : it.kind === "video" ? "🎬 Video" : "💌 Bình luận";
          body.appendChild(el("div", "haha-admin-meta", kindLabel + " · ID: " + it.id + " · " + (it.author || "")));
          body.appendChild(el("div", "", it.label || ""));
          const btns = el("div", "haha-admin-item-actions");
          const remBtn = el("button", "haha-mod-btn haha-mod-btn-danger", "🗑 Gỡ nội dung này (Owner)");
          remBtn.type = "button";
          remBtn.addEventListener("click", function () {
            if (!window.confirm("Xác nhận dùng quyền Owner để gỡ mục này khỏi web công khai?")) return;
            remBtn.disabled = true;
            const auth = getAdminAuthPayload();
            postAdmin({
              type: "owner_remove",
              adminPin: auth.adminPin,
              googleIdToken: auth.googleIdToken,
              kind: it.kind,
              targetId: it.id,
            }).then(function (res) {
              if (res && res.ok) {
              try {
                window.dispatchEvent(new CustomEvent("haha:user-commented", { detail: { text: text, kind: "wish" } }));
              } catch (e) {}
                row.remove();
                magicToast.show("Owner đã gỡ nội dung thành công!", 2800);
                syncApprovedCloudPhotos();
                syncApprovedCloudVideos();
                if (typeof window.__hahaRefreshComments === "function") window.__hahaRefreshComments();
              } else {
                remBtn.disabled = false;
                magicToast.show("Không đủ quyền Owner hoặc lỗi mạng.", 3000);
              }
            });
          });
          btns.appendChild(remBtn);
          body.appendChild(btns);
          row.appendChild(body);
          listEl.appendChild(row);
        });
      }

      function renderActiveAdminTab() {
        if (activeAdminTab === "videos") renderPendingVideos(cachedQueueData.pendingVideos);
        else if (activeAdminTab === "comments") renderPendingComments(cachedQueueData.pendingComments);
        else if (activeAdminTab === "owner") renderOwnerApprovedManager(cachedQueueData.approvedAll);
        else renderPendingList(cachedQueueData.pending);
      }

      function loadPendingQueue() {
        const auth = getAdminAuthPayload();
        if (!auth.adminPin && !auth.googleIdToken) {
          showAuth("");
          return;
        }
        authView.hidden = true;
        queueView.hidden = false;
        queueStatus.textContent = "Đang tải danh sách chờ duyệt...";
        listEl.innerHTML = "";

        postAdmin({
          type: "admin_list_pending",
          adminPin: auth.adminPin,
          googleIdToken: auth.googleIdToken,
        }).then(function (res) {
          if (res && res.ok) {
            cachedQueueData = {
              pending: Array.isArray(res.pending) ? res.pending : [],
              pendingVideos: Array.isArray(res.pendingVideos) ? res.pendingVideos : [],
              pendingComments: Array.isArray(res.pendingComments) ? res.pendingComments : [],
              approvedAll: Array.isArray(res.approvedAll) ? res.approvedAll : [],
              isOwner: !!res.isOwner,
            };
            if (ownerTabBtn) ownerTabBtn.hidden = !cachedQueueData.isOwner;
            if (!cachedQueueData.isOwner && activeAdminTab === "owner") activeAdminTab = "photos";
            renderActiveAdminTab();
          } else {
            setSessionPin("");
            showAuth(
              res && res.error === "ADMIN_PIN_NOT_CONFIGURED"
                ? "Bạn chưa đặt ADMIN_PIN trong Script Properties trên Google Apps Script."
                : "Mã Admin PIN không đúng hoặc phiên đã hết hạn."
            );
          }
        });
      }

      loginForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const pin = pinInput.value.trim();
        if (!pin) return;
        loginBtn.disabled = true;
        loginStatus.textContent = "Đang xác thực mã Admin phía máy chủ...";
        postAdmin({ type: "admin_verify", adminPin: pin }).then(function (res) {
          loginBtn.disabled = false;
          if (res && res.ok) {
            setSessionPin(pin);
            pinInput.value = "";
            loadPendingQueue();
          } else if (res && res.error === "ADMIN_PIN_NOT_CONFIGURED") {
            loginStatus.textContent =
              "Chưa cài ADMIN_PIN trên Google Apps Script (xem Bước 2 trong file hướng dẫn).";
          } else {
            loginStatus.textContent = "Mã Admin PIN không chính xác.";
          }
        });
      });

      card.querySelector("#haha-admin-refresh-btn").addEventListener("click", loadPendingQueue);
      card.querySelector("#haha-admin-add-btn").addEventListener("click", function () {
        const opts = getChapterOptions();
        const first = opts[0] || { id: "month-0", label: "Tháng 1" };
        modal.hidden = true;
        if (typeof window.__hahaOpenContributeModal === "function") {
          window.__hahaOpenContributeModal({ id: first.id, badge: first.label });
        }
      });
      card.querySelector("#haha-admin-add-video-btn").addEventListener("click", function () {
        modal.hidden = true;
        if (typeof window.__hahaOpenVideoContributeModal === "function") {
          window.__hahaOpenVideoContributeModal();
        }
      });
      card.querySelector("#haha-admin-logout-btn").addEventListener("click", function () {
        setSessionPin("");
        showAuth("Đã đăng xuất khỏi chế độ duyệt Admin.");
      });

      modal.__openAdmin = function () {
        modal.hidden = false;
        const auth = getAdminAuthPayload();
        if (auth.adminPin || auth.googleIdToken) loadPendingQueue();
        else showAuth("");
      };

      adminModal = modal;
      return modal;
    }

    function openAdminModal() {
      const modal = ensureAdminModal();
      modal.__openAdmin();
    }

    // Lối vào ẩn 1: ?admin=1 hoặc #admin
    try {
      const params = new URLSearchParams(window.location.search || "");
      if (params.get("admin") === "1" || window.location.hash === "#admin") {
        setTimeout(openAdminModal, 500);
      }
    } catch (e) {}

    // Lối vào ẩn 2: chạm nhanh 7 lần vào con dấu lá thư (không ảnh hưởng cú chạm đơn của ông bà)
    let stampTaps = 0;
    let stampTimer = null;
    document.addEventListener("click", function (ev) {
      const target = ev.target && ev.target.closest ? ev.target.closest("#letter .letter-stamp") : null;
      if (!target) return;
      stampTaps += 1;
      if (stampTimer) clearTimeout(stampTimer);
      stampTimer = setTimeout(function () { stampTaps = 0; }, 2400);
      if (stampTaps >= 7) {
        stampTaps = 0;
        openAdminModal();
      }
    });

    // Lối vào 3 (rõ ràng): Nút "Duyệt ảnh (Admin)" ở cuối mục lục nhanh (#toc-drawer)
    const tocAdminBtn = document.getElementById("toc-admin-open-btn");
    if (tocAdminBtn) {
      tocAdminBtn.addEventListener("click", function () {
        const tocClose = document.getElementById("toc-close");
        if (tocClose) tocClose.click();
        openAdminModal();
      });
    }

    // Expose mở bảng Admin cho Owner sau khi đăng nhập Google OAuth
    window.__hahaOpenAdminPanel = openAdminModal;

    // Tải ảnh & video đã duyệt (trì hoãn nhẹ để ưu tiên 60fps khung hình đầu tiên trên iPhone)
    setTimeout(syncApprovedCloudPhotos, 220);
    setTimeout(syncApprovedCloudVideos, 650);
  }

  /* --------------------------------------------------------------------------
     GỘP CACHE 1 REQUEST DUY NHẤT (?action=bootstrap) + SWR CACHE CỤC BỘ
     -> Tăng chịu tải đồng thời từ <10 người lên >100 người, 0 nghẽn mạng iPhone!
     -------------------------------------------------------------------------- */
  window.__hahaFetchBootstrap = (function () {
    const SWR_KEY = "haha_bootstrap_swr_v1";
    let cachedUrl = "";
    let cachedAt = 0;
    let cachedPromise = null;

    return function (apiUrl, forceRefresh) {
      const now = Date.now();
      if (!forceRefresh && cachedPromise && cachedUrl === apiUrl && now - cachedAt < 20000) {
        return cachedPromise;
      }
      cachedUrl = apiUrl;
      cachedAt = now;
      const sep = apiUrl.indexOf("?") === -1 ? "?" : "&";
      cachedPromise = fetch(apiUrl + sep + "action=bootstrap")
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data && data.ok && data.isBootstrap) {
            try { localStorage.setItem(SWR_KEY, JSON.stringify(data)); } catch (e) {}
            return data;
          }
          // Fallback tương thích nếu Apps Script chưa lên v5
          return Promise.all([
            fetch(apiUrl).then(function (r) { return r.json(); }).catch(function () { return []; }),
            fetch(apiUrl + sep + "action=photos").then(function (r) { return r.json(); }).catch(function () { return { photos: [] }; }),
            fetch(apiUrl + sep + "action=videos").then(function (r) { return r.json(); }).catch(function () { return { videos: [] }; }),
            fetch(apiUrl + sep + "action=comments").then(function (r) { return r.json(); }).catch(function () { return { comments: [] }; }),
            fetch(apiUrl + sep + "action=leaderboard").then(function (r) { return r.json(); }).catch(function () { return { leaderboard: [] }; }),
          ]).then(function (arr) {
            return {
              ok: true,
              baseRows: Array.isArray(arr[0]) ? arr[0] : [],
              photos: (arr[1] && arr[1].photos) || [],
              videos: (arr[2] && arr[2].videos) || [],
              comments: (arr[3] && arr[3].comments) || [],
              leaderboard: (arr[4] && arr[4].leaderboard) || [],
            };
          });
        })
        .catch(function () {
          try {
            const raw = localStorage.getItem(SWR_KEY);
            if (raw) return JSON.parse(raw);
          } catch (e) {}
          return { ok: false, baseRows: [], photos: [], videos: [], comments: [], leaderboard: [] };
        });
      return cachedPromise;
    };
  })();

  window.__hahaFetchBaseSheetRows = function (apiUrl) {
    return window.__hahaFetchBootstrap(apiUrl, false).then(function (boot) {
      return (boot && Array.isArray(boot.baseRows)) ? boot.baseRows : [];
    });
  };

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
    initHeroStorySystem();
    attachInlineGeminiButtons();
    initGeminiAssistant();
    initSmartNotchShift();
    initChromeAutoDim();
    initAutoPingPongText();
    initShakeGlobe();
    initGlobalDoubleClickMagic();
    initSeasonalCritters();
    initScrollSpotlights();
    initSectionHeaderDepth();
    initPwaSystem();
    preloadFestivalBackdropsOnIdle();
    photoReactions.syncFromCloud();
    initUserAccountSystem();
    initCloudPhotoAndAdminSystem();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
