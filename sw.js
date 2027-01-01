/* OQAVIRA service worker.
   Pages and files are loaded from the network first, so you always get the
   newest version after an update. The saved copy is used only when the phone
   is offline. Supabase and other websites are never stored. */

const CACHE = "oqavira-shell-v7";

const SHELL = [
    "./",
    "index.html",
    "style.css",
    "app.js",
    "manifest.webmanifest",
    "icon-192.png",
    "icon-512.png"
];

self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(CACHE).then(function (cache) {
            return Promise.all(SHELL.map(function (url) {
                return cache.add(url).catch(function () {});
            }));
        }).then(function () { return self.skipWaiting(); })
    );
});

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys
                .filter(function (key) { return key !== CACHE && key !== CACHE + "-img"; })
                .map(function (key) { return caches.delete(key); }));
        }).then(function () { return self.clients.claim(); })
    );
});

self.addEventListener("fetch", function (event) {

    const request = event.request;
    if (request.method !== "GET") return;

    const url = new URL(request.url);

    /* Supabase public pictures: show the saved copy at once, refresh it in the background */
    if (url.origin !== self.location.origin) {
        if (/\/storage\/v1\/(object|render\/image)\/public\//.test(url.pathname) && request.destination === "image") {
            event.respondWith(
                caches.open(CACHE + "-img").then(function (cache) {
                    return cache.match(request).then(function (hit) {
                        const fresh = fetch(request).then(function (response) {
                            if (response && (response.ok || response.type === "opaque")) cache.put(request, response.clone());
                            return response;
                        }).catch(function () { return hit; });
                        return hit || fresh;
                    });
                })
            );
        }
        return;
    }

    /* Network first, but on a slow connection use the saved copy after 2.5 seconds
       (the fresh copy still downloads in the background and is saved for next time) */
    /* the app page ("/" and "/index.html") is kept under one name; every other page (like /services/...) is kept as itself */
    const isApp = request.mode === "navigate" && (url.pathname === "/" || url.pathname === "/index.html");
    const key = isApp ? "index.html" : request;

    event.respondWith(
        caches.match(key).then(function (cached) {
            const network = fetch(request).then(function (response) {
                if (response && response.ok) {
                    const copy = response.clone();
                    caches.open(CACHE).then(function (cache) { cache.put(key, copy); });
                }
                return response;
            });
            if (!cached) return network.catch(function () { return caches.match("index.html"); });
            const slow = new Promise(function (resolve) { setTimeout(function () { resolve(cached); }, 2500); });
            return Promise.race([network.catch(function () { return cached; }), slow]);
        })
    );
});


/* ---------- phone notifications ---------- */
self.addEventListener("push", function (event) {

    let note = { title: "OQAVIRA", body: "You have a new notification", tag: "oq", url: "./" };
    try { if (event.data) note = Object.assign(note, event.data.json()); } catch (e) { /* use the default text */ }

    event.waitUntil(self.registration.showNotification(note.title, {
        body: note.body,
        icon: "icon-192.png",
        badge: "icon-192.png",
        tag: note.tag,
        renotify: true,
        requireInteraction: !!note.call,
        vibrate: note.call ? [300, 200, 300, 200, 300] : [120],
        data: { url: note.url || "./" }
    }));
});

self.addEventListener("notificationclick", function (event) {

    event.notification.close();
    const url = (event.notification.data && event.notification.data.url) || "./";

    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
            for (const client of list) {
                if ("focus" in client) {
                    client.postMessage({ oq: "open", url: url });
                    return client.focus();
                }
            }
            return self.clients.openWindow(url);
        })
    );
});
