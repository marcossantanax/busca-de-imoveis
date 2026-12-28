/* Busca de Imóveis Perto de Mim — service worker.
   Guarda o app para abrir sem internet e, quando há conexão, busca a
   versão nova na rede primeiro (a cópia guardada só entra se a rede falhar). */
var CACHE = "imoveis-v2026-12-28";
var APP_SHELL = [
  "./index.html",
  "./",
  "./manifest.webmanifest",
  "./icon.svg",
            ];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return Promise.all(APP_SHELL.map(function(u){return cache.add(u).catch(function(){});})); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // portais e mapa: direto na rede

  if (req.mode === "navigate") {
    // Online: sempre a versão mais nova. Offline: a cópia guardada.
    event.respondWith(
      fetch(req).then(function (res) {
        var copia = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put("./index.html",
  "./",
  "./manifest.webmanifest",
  "./icon.svg", copia); });
        return res;
      }).catch(function () {
        return caches.match("./index.html");
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (guardado) {
      var rede = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copia = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copia); });
        }
        return res;
      }).catch(function () { return guardado; });
      return guardado || rede;
    })
  );
});
