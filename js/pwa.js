let deferredPrompt;

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => {
                console.log('[PWA] Service Worker registrado.');

                // Forzar verificación inmediata con el servidor
                reg.update();

                // Detectar si hay una nueva versión lista
                reg.addEventListener('updatefound', () => {
                    const installingWorker = reg.installing;
                    if (installingWorker) {
                        installingWorker.addEventListener('statechange', () => {
                            if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                console.log('[PWA] Nueva versión disponible y activada.');
                            }
                        });
                    }
                });
            })
            .catch(err => console.error('[PWA] Error en SW:', err));
    });

    // Cuando el nuevo Service Worker toma el control, recargar al instante para ver los cambios
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
            refreshing = true;
            console.log('[PWA] Actualizando página automáticamente con la versión más reciente...');
            window.location.reload();
        }
    });

    // Cada vez que el usuario reanuda o enfoca la app en el celular, comprobar si hay cambios en Render
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.serviceWorker.controller) {
            navigator.serviceWorker.ready.then(reg => reg.update());
        }
    });
}

// Escuchar el evento de instalación para el banner
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;

    // Mostrar banner de instalación después de 3 segundos
    setTimeout(() => {
        showInstallBanner();
    }, 3000);
});

function showInstallBanner() {
    if (document.getElementById('pwa-install-banner')) return;

    const banner = document.createElement('div');
    banner.id = 'pwa-install-banner';
    banner.innerHTML = `
    <span>🚗 <strong>AutoGuest</strong><br><small style="font-weight:400;opacity:0.85;">Instala la app en tu dispositivo</small></span>
    <div style="display:flex; gap:10px; align-items:center; flex-shrink:0;">
      <button class="install-btn" id="installPwaBtn">Instalar</button>
      <button style="background:none; border:none; color:#f39c12; font-size:22px; cursor:pointer; line-height:1; padding:0 4px;" id="closePwaBtn">×</button>
    </div>
  `;
    document.body.appendChild(banner);

    // Trigger reflow for animation
    setTimeout(() => banner.classList.add('show'), 10);

    const installBtn = document.getElementById('installPwaBtn');
    if (installBtn) {
        installBtn.addEventListener('click', async () => {
            banner.classList.remove('show');
            if (deferredPrompt) {
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                console.log(`User response to install prompt: ${outcome}`);
                deferredPrompt = null;
            }
        });
    }

    const closeBtn = document.getElementById('closePwaBtn');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            banner.classList.remove('show');
        });
    }
}
