/* Installation de l'application et lecture hors ligne */
(function () {
  // Dans l'APK Android, tout le livre est déjà dans l'application
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) return;
  var btn = document.querySelector('.pwa-install'), st = document.querySelector('.pwa-status'), help = document.querySelector('.pwa-help');
  var installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var deferred = null;
  function refresh() { if (btn) btn.hidden = installed || !(deferred || isIOS || !('onbeforeinstallprompt' in window)); }
  function say(t) { if (st) { st.textContent = t; st.hidden = false; } }

  addEventListener('beforeinstallprompt', function (e) { if (!btn) return; e.preventDefault(); deferred = e; refresh(); });
  addEventListener('appinstalled', function () { installed = true; deferred = null; refresh(); });
  if (btn) btn.addEventListener('click', function () {
    if (deferred) { var d = deferred; deferred = null; d.prompt(); d.userChoice.then(refresh); return; }
    help.innerHTML = isIOS
      ? 'Touchez l\'icône <b>Partager</b>, puis <b>« Sur l\'écran d\'accueil »</b>, puis <b>« Ajouter »</b>.'
      : 'Ouvrez le menu du navigateur (<b>⋮</b> ou <b>☰</b>), puis choisissez <b>« Installer »</b> ou <b>« Ajouter à l\'écran d\'accueil »</b>.';
    help.hidden = !help.hidden;
  });
  refresh();

  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  var ready = false;
  navigator.serviceWorker.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.type === 'pwa-progress' && !ready) say('Téléchargement pour la lecture hors ligne… ' + Math.floor(100 * d.done / d.total) + ' %');
  });
  navigator.serviceWorker.register('sw.js').catch(function () {});
  // « ready » n'arrive que lorsque tout le livre est enregistré sur l'appareil
  navigator.serviceWorker.ready.then(function () { ready = true; say('✓ Livre entier disponible hors ligne'); });
})();
