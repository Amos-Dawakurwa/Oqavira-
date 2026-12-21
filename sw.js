/* OQAVIRA service worker.
   Pages and files are loaded from the network first, so you always get the
   newest version after an update. The saved copy is used only when the phone
   is offline. Supabase and other websites are never stored. */

const CACHE = "oqavira-shell-v5";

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

    event.respondWith(
        fetch(request).then(function (response) {
            if (response && response.ok) {
                const copy = response.clone();
                caches.open(CACHE).then(function (cache) {
                    cache.put(request.mode === "navigate" ? "index.html" : request, copy);
                });
            }
            return response;
        }).catch(function () {
            return caches.match(request).then(function (cached) {
                return cached || caches.match("index.html");
            });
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
