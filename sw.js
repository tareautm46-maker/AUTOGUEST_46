// AutoGuest Service Worker v2 - Modo Ultra Rápido (Network-First)
const CACHE_NAME = 'autoguest-live-v2';

// 1. Activar de inmediato sin esperar a que se cierren pestañas
self.addEventListener('install', event => {
    self.skipWaiting();
});

// 2. Tomar el control inmediato de todos los clientes y limpiar cachés anteriores
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.map(key => {
                    if (key !== CACHE_NAME) {
                        console.log('[SW] Eliminando caché antigua:', key);
                        return caches.delete(key);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// 3. Estrategia Network-First: SIEMPRE consultar al servidor primero para obtener los cambios al instante.
// Solo si el usuario está completamente sin internet (offline), responde con la caché.
self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);

    // Las llamadas a la API NUNCA se cachean
    if (url.pathname.startsWith('/api/')) {
        return;
    }

    // Solo interceptar peticiones GET
    if (event.request.method !== 'GET') {
        return;
    }

    // Estrategia Network-First con timeout corto
    event.respondWith(
        fetch(event.request)
            .then(networkResponse => {
                // Si la red responde exitosamente, actualizamos la copia de respaldo offline
                if (networkResponse && networkResponse.status === 200) {
                    const responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, responseClone);
                    });
                }
                return networkResponse;
            })
            .catch(() => {
                // Si falla la red (ejemplo: sin señal en el celular), usar la caché de respaldo
                return caches.match(event.request);
            })
    );
});
