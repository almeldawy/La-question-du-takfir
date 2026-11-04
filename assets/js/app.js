/* La question du takfîr — logique du site (multi-pages)
   Données : window.LIVRE (assets/js/sommaire.js)
   Stockage local : thème, taille du texte, position de lecture, marque-pages, sommaire masqué. */
(function () {
  'use strict';
  const L = window.LIVRE;
  const S = L.sections, T = L.toc;
  const $ = (id) => document.getElementById(id);
  const PAGE = document.body.dataset.sid || 'cover';
  const cur = S.findIndex((s) => s.id === PAGE);

  /* ---------- stockage ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('takfir:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('takfir:' + k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fileOf = (sid) => (S.find((s) => s.id === sid) || {}).file;
  const wide = () => matchMedia('(min-width:1080px)').matches;

  function toast(m) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = m;
    document.body.appendChild(t); setTimeout(() => t.remove(), 1800);
  }

  /* ---------- thème et taille du texte ---------- */
  const themes = ['system', 'light', 'dark'];
  let theme = store.get('theme', 'system');
  const applyTheme = (t) => t === 'system' ? document.documentElement.removeAttribute('data-theme') : document.documentElement.setAttribute('data-theme', t);
  applyTheme(theme);
  $('btn-th').onclick = () => {
    theme = themes[(themes.indexOf(theme) + 1) % 3]; applyTheme(theme); store.set('theme', theme);
    toast(theme === 'system' ? 'Thème du système' : theme === 'light' ? 'Thème clair' : 'Thème sombre');
  };
  let fs = store.get('fs', matchMedia('(min-width:1080px)').matches ? 1.2 : 1.08);
  const applyFs = () => document.documentElement.style.setProperty('--fs', fs + 'rem');
  applyFs();
  $('btn-fm').onclick = () => { fs = Math.max(0.9, +(fs - 0.06).toFixed(2)); applyFs(); store.set('fs', fs); };
  $('btn-fp').onclick = () => { fs = Math.min(1.5, +(fs + 0.06).toFixed(2)); applyFs(); store.set('fs', fs); };

  /* ---------- sommaire latéral ---------- */
  function buildToc() {
    let h = '<a href="index.html" data-s="cover" class="l1 solo">Couverture</a>', open = false;
    for (const [l, tt, s, a] of T) {
      const href = fileOf(s) + (a ? '#' + a : '');
      if (l === 1) {
        if (open) h += '</div></div>';
        h += `<div class="grp"><div class="gh"><button class="car" aria-label="Déplier ou replier" aria-expanded="false">▸</button><a href="${href}" data-s="${s}" class="l1">${esc(tt)}</a></div><div class="kids">`;
        open = true;
      } else {
        h += `<a href="${href}" data-s="${s}" data-a="${a || ''}" class="l${l}">${esc(tt)}</a>`;
      }
    }
    if (open) h += '</div></div>';
    $('toclist').innerHTML = h;
    $('toclist').querySelectorAll('a').forEach((a) => a.classList.toggle('cur', a.dataset.s === PAGE && !a.dataset.a));
    const c = $('toclist').querySelector('a.cur');
    const g = c && c.closest('.grp');
    if (g) { g.classList.add('open'); g.querySelector('.car').setAttribute('aria-expanded', 'true'); }
    if (c) requestAnimationFrame(() => c.scrollIntoView({ block: 'center' }));
  }
  buildToc();
  $('toclist').addEventListener('click', (e) => {
    const c = e.target.closest('.car');
    if (c) {
      e.preventDefault();
      const g = c.closest('.grp'); g.classList.toggle('open');
      c.setAttribute('aria-expanded', g.classList.contains('open'));
      return;
    }
    if (e.target.closest('a')) closeD();
  });

  function openD(tab) { $('drawer').classList.add('open'); $('shade').hidden = false; showTab(tab || 'toc'); }
  function closeD() { if (wide()) return; $('drawer').classList.remove('open'); $('shade').hidden = true; }
  function showTab(t) {
    $('toclist').hidden = t !== 'toc'; $('bmlist').hidden = t !== 'bm';
    $('tab-toc').classList.toggle('on', t === 'toc'); $('tab-bm').classList.toggle('on', t === 'bm');
    if (t === 'bm') renderBm();
  }
  if (store.get('sideoff', false)) document.body.classList.add('side-off');
  $('btn-toc').onclick = () => {
    if (wide()) store.set('sideoff', document.body.classList.toggle('side-off'));
    else openD('toc');
  };
  $('btn-close').onclick = closeD; $('shade').onclick = closeD;
  $('tab-toc').onclick = () => showTab('toc'); $('tab-bm').onclick = () => showTab('bm');
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeD(); });

  /* ---------- progression de lecture ---------- */
  const frac = () => { const h = document.documentElement.scrollHeight - innerHeight; return h > 0 ? Math.min(1, Math.max(0, scrollY / h)) : 1; };
  let saveT = null;
  function progress() {
    const tot = cur < 0 ? 0 : (cur + frac()) / S.length;
    $('progbar').style.width = (tot * 100).toFixed(1) + '%';
    $('pct').textContent = Math.round(tot * 100) + ' %';
    if (cur >= 0) { clearTimeout(saveT); saveT = setTimeout(() => store.set('pos', { s: PAGE, y: frac() }), 300); }
  }
  addEventListener('scroll', progress, { passive: true });
  addEventListener('resize', progress);

  /* reprise à une position précise : page.html?y=0.42 n'est pas utilisé ; on passe par sessionStorage */
  function goTo(sid, y) {
    try { sessionStorage.setItem('takfir:jump', JSON.stringify({ s: sid, y })); } catch (e) { /* rien */ }
    location.href = fileOf(sid);
  }
  function applyJump() {
    let j = null;
    try { j = JSON.parse(sessionStorage.getItem('takfir:jump') || 'null'); sessionStorage.removeItem('takfir:jump'); } catch (e) { /* rien */ }
    if (j && j.s === PAGE && !location.hash) {
      requestAnimationFrame(() => { scrollTo(0, j.y * (document.documentElement.scrollHeight - innerHeight)); progress(); });
    }
  }

  /* ---------- marque-pages ---------- */
  function nearestHeading() {
    let best = null;
    document.querySelectorAll('#page h3[id], #page h4[id], #page h5[id]').forEach((h) => { if (h.getBoundingClientRect().top < 140) best = h; });
    return best;
  }
  function updCount() { const n = store.get('bm', []).length; $('bmcount').textContent = n ? '(' + n + ')' : ''; }
  $('btn-bm').onclick = () => {
    if (cur < 0) { toast('Ouvrez un chapitre pour poser un marque-page'); return; }
    const h = nearestHeading(), list = store.get('bm', []);
    list.unshift({ s: PAGE, y: frac(), t: S[cur].title, h: h ? h.textContent : '', d: Date.now() });
    store.set('bm', list.slice(0, 60)); updCount(); toast('Marque-page ajouté');
  };
  function renderBm() {
    const list = store.get('bm', []);
    if (!list.length) {
      $('bmlist').innerHTML = '<p class="empty">Aucun marque-page. Pendant la lecture, touchez « 🔖 Marquer » pour enregistrer l\'endroit où vous êtes.</p>';
      return;
    }
    $('bmlist').innerHTML = list.map((b, i) =>
      `<div class="bm"><a href="#" data-i="${i}">${esc(b.h || b.t)}<small>${esc(b.h ? b.t : '')} · ${Math.round(b.y * 100)} % du chapitre · ${new Date(b.d).toLocaleDateString('fr-FR')}</small></a><button data-del="${i}" aria-label="Supprimer">✕</button></div>`
    ).join('');
  }
  $('bmlist').addEventListener('click', (e) => {
    const a = e.target.closest('a[data-i]'), d = e.target.closest('button[data-del]'), list = store.get('bm', []);
    if (a) { e.preventDefault(); const b = list[+a.dataset.i]; goTo(b.s, b.y); }
    if (d) { list.splice(+d.dataset.del, 1); store.set('bm', list); updCount(); renderBm(); }
  });
  updCount();

  /* ---------- page d'accueil : bouton « Reprendre » ---------- */
  const r = $('go-resume');
  if (r) {
    const p = store.get('pos', null), s = p && S.find((x) => x.id === p.s);
    if (s) { r.hidden = false; r.querySelector('span').textContent = s.title.slice(0, 48); r.onclick = () => goTo(p.s, p.y); }
  }

  /* ---------- fenêtre des notes ---------- */
  (function () {
    let pop = null, anchor = null;
    function close() { if (pop) { pop.remove(); pop = null; } if (anchor) { anchor.setAttribute('aria-expanded', 'false'); anchor = null; } }
    function place() {
      if (!pop || !anchor) return;
      const r = anchor.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, m = 12;
      let left = Math.min(Math.max(m, r.left + r.width / 2 - w / 2), innerWidth - w - m);
      let top = r.bottom + 8, below = true;
      if (top + h > innerHeight - m && r.top - h - 8 > m) { top = r.top - h - 8; below = false; }
      pop.style.left = left + 'px'; pop.style.top = top + 'px';
      pop.classList.toggle('up', !below);
      pop.style.setProperty('--ax', (r.left + r.width / 2 - left) + 'px');
    }
    document.addEventListener('click', function (e) {
      const a = e.target.closest('sup.fn a');
      if (a) {
        e.preventDefault();
        if (anchor === a) { close(); return; }
        close();
        const id = a.getAttribute('href').slice(1), li = document.getElementById(id);
        if (!li) return;
        const c = li.cloneNode(true); c.querySelectorAll('.back').forEach((x) => x.remove());
        pop = document.createElement('div');
        pop.className = 'notepop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Note ' + a.textContent);
        pop.innerHTML = '<div class="np-h"><span>Note ' + a.textContent + '</span><button class="np-x" aria-label="Fermer">✕</button></div><div class="np-b"></div><a class="np-go" href="#' + id + '">Voir dans la liste des notes ↓</a>';
        pop.querySelector('.np-b').innerHTML = c.innerHTML;
        document.body.appendChild(pop);
        anchor = a; a.setAttribute('aria-expanded', 'true');
        place();
        pop.querySelector('.np-x').onclick = close;
        pop.querySelector('.np-go').onclick = function (ev) { ev.preventDefault(); close(); li.scrollIntoView({ block: 'center' }); li.classList.add('flash'); setTimeout(() => li.classList.remove('flash'), 1600); };
        return;
      }
      if (pop && !e.target.closest('.notepop')) close();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    addEventListener('scroll', place, { passive: true });
    addEventListener('resize', place);
  })();

  applyJump();
  progress();
})();
