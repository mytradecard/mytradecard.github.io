/* My TradeCard service worker: opens offline, keeps the app fresh when online */
var V = 'tradecard-v4';
var SCOPE = self.registration.scope;
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
var HOME = new URL('index.html', SCOPE).href;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* serve from cache right away, refresh the cache in the background */
function swr(req) {
  return caches.open(V).then(function (c) {
    return c.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);

  /* never touch auth helper pages or the domain-verification file */
  if (u.origin === location.origin && (u.pathname.indexOf('/__/') === 0 || u.pathname.indexOf('/.well-known/') === 0)) return;

  /* page loads: network first, fall back to the saved copy (also on 404 / 5xx, so the app never shows an error page) */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          /* other pages (privacy, delete account) must not replace the saved app */
          if (u.href.split(/[?#]/)[0] !== HOME && u.pathname !== new URL(SCOPE).pathname) return res;
          var copy = res.clone();
          caches.open(V).then(function (c) { c.put(HOME, copy); });
          return res;
        }
        return caches.match(HOME).then(function (h) { return h || res; });
      }).catch(function () {
        return caches.match(HOME).then(function (h) { return h || caches.match('./'); });
      })
    );
    return;
  }

  /* app files, fonts and the Firebase scripts: cache first, update quietly */
  if (u.origin === location.origin || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com' ||
      (u.hostname === 'www.gstatic.com' && u.pathname.indexOf('/firebasejs/') === 0)) {
    e.respondWith(swr(req));
  }
  /* everything else (Firestore, sign-in calls) goes straight to the network */
});
