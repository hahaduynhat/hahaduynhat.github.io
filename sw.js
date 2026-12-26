/* ==========================================================================
   Service Worker — App PWA Nhật ký lớn khôn của bé Haha (hahaduynhat.github.io)
   - Network-First cho HTML/CSS/JS/manifest -> Luôn nhận bản cập nhật mới nhất ngay khi mở app!
   - Stale-While-Revalidate cho ảnh/icon/nhạc nhẹ -> Mở tức thì 0.1s, xem lại mượt cả khi mạng yếu!
   - Không can thiệp video .mp4 (tránh lỗi Range Request trên iOS Safari) và API ngoài (thời tiết, YouTube, AI).
   ========================================================================== */
const CACHE_NAME = "haha-pwa-v20261226a";
const CORE_PRECACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./assets/photos/cover.jpg",
  "./assets/photos/app-icon-192.png",
  "./assets/photos/app-icon-512.jpg",
  "./assets/photos/pwa-android.png",
  "./assets/photos/pwa-apple.png",
  "./assets/photos/pwa-windows.png",
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(function (cache) {
        return cache.addAll(CORE_PRECACHE);
      })
      .catch(function () { })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys.map(function (k) {
            if (k !== CACHE_NAME) return caches.delete(k);
            return null;
          })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (!req || req.method !== "GET") return;

  const url = new URL(req.url);
  // Chỉ cache tài nguyên cùng tên miền hahaduynhat.github.io (bỏ qua YouTube, Open-Meteo, Puter AI, Google Fonts...)
  if (url.origin !== self.location.origin) return;

  // Bỏ qua video .mp4/.mov hoặc Range Request để phát video mượt chuẩn 100% trên iOS Safari
  if (req.headers.has("range") || /\.(mp4|mov)(\?|$)/i.test(url.pathname)) return;

  const isDocumentOrCode =
    req.mode === "navigate" ||
    /\.(html|css|js|json)(\?|$)/i.test(url.pathname) ||
    url.pathname === "/" ||
    url.pathname.endsWith("/");

  if (isDocumentOrCode) {
    // Network-First kèm cache: "no-cache" -> Ép iPhone Safari PWA luôn lấy bản mới nhất từ GitHub ngay khi có mạng!
    event.respondWith(
      fetch(new Request(req, { cache: "no-cache" }))
        .then(function (networkRes) {
          if (networkRes && networkRes.ok && networkRes.type === "basic") {
            const clone = networkRes.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, clone).catch(function () { });
            });
          }
          return networkRes;
        })
        .catch(function () {
          return caches.match(req).then(function (cached) {
            if (cached) return cached;
            if (req.mode === "navigate") return caches.match("./index.html");
            return Response.error();
          });
        })
    );
    return;
  }

  // Ảnh & âm thanh nhẹ: Cache-First + âm thầm làm mới nền (Stale-While-Revalidate) -> Mở app siêu nhanh!
  if (/\.(jpg|jpeg|png|webp|svg|mp3|wav)(\?|$)/i.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(function (cache) {
        return cache.match(req).then(function (cached) {
          const fetchPromise = fetch(req)
            .then(function (netRes) {
              if (netRes && netRes.ok && netRes.type === "basic") {
                cache.put(req, netRes.clone()).catch(function () { });
              }
              return netRes;
            })
            .catch(function () {
              return cached;
            });
          return cached || fetchPromise;
        });
      })
    );
  }
});
