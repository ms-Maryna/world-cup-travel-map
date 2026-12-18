const mh_cachePrefix = "mh_worldCupTravel_" + self.registration.scope + "_"
const mh_cacheName = mh_cachePrefix + "v10"
const mh_cacheFiles = [
    "index.html",
    "css/style.css",
    "fonts/Inter-Regular.ttf",
    "fonts/Inter-Bold.ttf",
    "js/app.js",
    "data/worldcup.json",
    "data/worldcup-data.js",
    "manifest.json",
    "images/appIcon.svg",
    "images/heroTravel.svg",
    "images/hero-world-cup.webp",
    "images/toronto.webp",
    "images/vancouver.webp",
    "images/mexicoCity.webp",
    "images/newYork.webp",
    "images/losAngeles.webp",
    "images/dallas.webp",
    "images/sanFrancisco.webp",
    "images/kansasCity.webp",
    "images/guadalajara.webp",
    "images/PHOTO_CREDITS.md",
    "images/toronto.svg",
    "images/vancouver.svg",
    "images/mexicoCity.svg",
    "images/newYork.svg",
    "images/losAngeles.svg",
    "images/dallas.svg",
    "images/stadiumCard.svg",
    "images/attractionCard.svg",
    "images/foodCard.svg",
    "images/hotelCard.svg",
    "images/currencyCard.svg",
    "images/translateCard.svg"
]

// Update the project files immediately when a new version is installed.
self.addEventListener("install", event => {
    event.waitUntil(caches.open(mh_cacheName)
        .then(cache => cache.addAll(mh_cacheFiles))
        .then(() => self.skipWaiting()))
})

self.addEventListener("activate", event => {
    event.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(key => key.startsWith(mh_cachePrefix) && key !== mh_cacheName).map(key => caches.delete(key))))
        .then(() => self.clients.claim()))
})

self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return
    const url = new URL(event.request.url)
    // Google Maps and other online services must use their own network requests.
    if (!url.href.startsWith(self.registration.scope)) return
    // Prefer the current app files over older cached versions.
    event.respondWith(fetch(event.request).then(response => {
        if (response.ok) {
            const copy = response.clone()
            caches.open(mh_cacheName).then(cache => cache.put(event.request, copy))
        }
        return response
    }).catch(() => caches.open(mh_cacheName).then(cache => cache.match(event.request))))
})
