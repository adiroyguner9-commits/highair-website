/* A refresh keeps the picture (owner, 31 Dec 2026: "שאני עושה רפרש אני בכלל רואה סגול ומשהו נטען", and then for every
   system of ours). The page that goes away leaves a still picture of itself; the page that loads as its refresh shows it at
   once and takes it off when the real page under it is complete. The data on the real page is always read again.

   The same file in both repos (the app's tests compare them):
   · app, data-keep="worker": the picture holds customers' details, so it never touches the disk. The service worker keeps it
     in memory (src/sw.js), for the same window and the same sign-in, once, a minute at most. Signed out, there is none.
   · website, data-keep="tab": public pages, in this tab's own storage, with every field empty.
   Plain old JavaScript in a file of its own: it runs before the page's code, and the app's CSP lets no inline script run. */
(function () {
  var W = window, D = document, H = D.documentElement;
  if (W.top !== W || W.__haPicture) return;
  var worker = !!(D.currentScript && D.currentScript.getAttribute('data-keep') === 'worker');
  var KEY = 'ha-picture', GROUND = 'ha-ground', FRESH_MS = 60000, GIVE_UP_MS = 7000, QUIET_MS = 220, ASK_MS = 400;
  var LATE = '.skeleton,[aria-busy="true"],#ha-pre';   // #ha-pre: the website's first drawing of a page, before its code
  var api = W.__haPicture = { shown: false };

  function reload() { try { return performance.getEntriesByType('navigation')[0].type === 'reload'; } catch (e) { return false; } }
  function box() { return sessionStorage.getItem('ha_window_scoped') === '1' ? sessionStorage : localStorage; }   // src/utils/authStore.js
  function token() { var b = box(); return (/^\/leads(\/|$)/.test(location.pathname) && b.getItem('ha_session__leads')) || b.getItem('ha_session') || ''; }
  function role(t) { try { return JSON.parse(atob(t.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).role || ''; } catch (e) { return ''; } }
  function slot() { var t = token(); return t ? 'picture|' + location.pathname + '|' + (sessionStorage.getItem('ha_window_id') || '') + '|' + t : ''; }
  function sw() { return navigator.serviceWorker && navigator.serviceWorker.controller; }
  function solid(b) { return b && !/^rgba\(0, 0, 0, 0\) none/.test(b) ? b : ''; }

  /* ── leaving: the picture ── */
  function rules() {
    var out = [];
    [].forEach.call(D.styleSheets, function (s) {
      if (s.disabled || (s.ownerNode && s.ownerNode.closest && s.ownerNode.closest('body'))) return;   // a <style> inside the page travels with it
      try { var t = [].map.call(s.cssRules, function (r) { return r.cssText; }).join('\n'); out.push(s.media && s.media.mediaText ? '@media ' + s.media.mediaText + '{' + t + '}' : t); } catch (e) { /* another site's sheet */ }
    });
    return out.join('\n').replace(/<\/style/gi, '<\\/style');
  }
  function frame(f) {   // a page of ours inside the page (the Finance Center in the admin): its own still picture
    try {
      var d = f.contentDocument, c = still(d.documentElement);
      return '<!doctype html>' + c.outerHTML;
    } catch (e) { return ''; }
  }
  function still(node) {
    var copy = node.cloneNode(true), a = [node].concat([].slice.call(node.querySelectorAll('*'))), b = [copy].concat([].slice.call(copy.querySelectorAll('*'))), drop = [];
    for (var i = 0; i < a.length; i++) {
      var o = a[i], c = b[i], t = o.tagName;
      if (o.scrollTop || o.scrollLeft) c.setAttribute('data-was', o.scrollTop + ' ' + o.scrollLeft);
      if (t === 'INPUT') {
        if (o.type === 'checkbox' || o.type === 'radio') { if (o.checked) c.setAttribute('checked', ''); else c.removeAttribute('checked'); }
        else if (worker && o.type !== 'password' && o.type !== 'file') c.setAttribute('value', o.value); else c.removeAttribute('value');
        c.removeAttribute('autofocus');
      } else if (t === 'TEXTAREA') c.textContent = worker ? o.value : '';
      else if (t === 'OPTION') { if (o.selected) c.setAttribute('selected', ''); else c.removeAttribute('selected'); }
      else if (t === 'CANVAS') { try { var p = D.createElement('img'); p.src = o.toDataURL(); p.setAttribute('style', c.getAttribute('style') || ''); p.className = c.className; if (!p.style.width) p.style.width = o.clientWidth + 'px'; c.parentNode.replaceChild(p, c); } catch (e) { /* blank */ } }
      else if (t === 'VIDEO' || t === 'AUDIO') { c.removeAttribute('src'); c.removeAttribute('autoplay'); [].forEach.call(c.querySelectorAll('source'), function (s) { drop.push(s); }); }
      else if (t === 'IFRAME') { var inner = frame(o); c.removeAttribute('src'); c.setAttribute('sandbox', 'allow-same-origin'); if (inner) c.setAttribute('srcdoc', inner); }
      else if (t === 'IMG') { c.removeAttribute('loading'); if (o.currentSrc) { c.removeAttribute('srcset'); c.removeAttribute('sizes'); c.setAttribute('src', o.currentSrc); } }
      else if (t === 'SCRIPT' || t === 'NOSCRIPT' || (t === 'LINK' && o.rel !== 'stylesheet')) drop.push(c);
    }
    drop.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    return copy;
  }
  function attrs(el) { var o = {}; [].forEach.call(el.attributes, function (x) { if (x.name !== 'id') o[x.name] = x.value; }); return o; }
  function ground() {   // the colour most of the page's foot stands on, whatever menu runs down its side
    var n = {}, best = '';
    [0.03, 0.27, 0.5, 0.73, 0.97].forEach(function (x) {
      for (var el = D.elementFromPoint(W.innerWidth * x, W.innerHeight - 2), g = ''; el && el !== H; el = el.parentElement) { g = solid(getComputedStyle(el).background); if (g && el.clientHeight > W.innerHeight * 0.5) break; g = ''; }
      if (g) { n[g] = (n[g] || 0) + 1; if (n[g] > (n[best] || 0)) best = g; }
    });
    return best;
  }
  function take() {
    var root = D.getElementById('root'); if (!root || !root.firstElementChild || root.querySelector('[aria-label="Loading"][aria-busy="true"],#ha-pre')) return null;
    var html = [].filter.call(D.body.children, function (n) { return n === root || (worker && !/^(SCRIPT|STYLE|NOSCRIPT|LINK)$/.test(n.tagName) && n.id !== 'ha-splash' && n.id !== KEY); })
      .map(function (n) { var c = still(n); if (n === root) { c.removeAttribute('id'); c.setAttribute('data-root', ''); } return c.outerHTML; }).join('');
    return { at: Date.now(), path: location.pathname + location.search, w: W.innerWidth, top: W.scrollY, html: html, css: rules(), page: attrs(H), body: attrs(D.body), back: solid(getComputedStyle(D.body).background) || ground() };
  }
  W.addEventListener('pagehide', function (e) {
    if (e.persisted || api.shown) return;   // kept whole by the browser, or refreshed again before the page was complete
    try {
      var g = ground(), r = worker ? role(token()) : '';
      if (g) sessionStorage.setItem(GROUND, JSON.stringify({ path: location.pathname, g: g }));
      if (g && r && r !== 'customer' && W.innerWidth > 760) localStorage.setItem(GROUND + ':' + location.pathname + ':' + r, g);
      if (!worker) { var p = take(); if (p) sessionStorage.setItem(KEY, JSON.stringify(p)); else sessionStorage.removeItem(KEY); return; }
      var k = slot(), s = k && sw(); if (!s) return;
      var pic = take(); if (pic) s.postMessage({ type: 'HOLD', key: k, data: pic });
    } catch (err) { /* the next page loads as it always did */ }
  });

  /* ── arriving ── */
  function withBody(go) {
    if (D.body) { go(); return; }
    var m = new MutationObserver(function () { if (D.body) { m.disconnect(); go(); } });
    m.observe(H, { childList: true });
  }
  function paint(g) {
    var s = D.createElement('style'); s.setAttribute('data-ha-ground', '');
    s.textContent = 'html body{background:' + g + '!important}html body::before,html body::after{display:none!important}#ha-splash{display:none!important}';
    D.head.appendChild(s); H.setAttribute('data-ha-ground', '');
    return function () { if (s.parentNode) s.parentNode.removeChild(s); H.removeAttribute('data-ha-ground'); };
  }
  function show(p) {
    if (!p || api.shown || Date.now() - p.at > FRESH_MS || p.path !== location.pathname + location.search || Math.abs(p.w - W.innerWidth) > 1) return;
    withBody(function () {
      var root = D.getElementById('root'); if (worker && root && root.firstElementChild && !root.querySelector(LATE) && !root.querySelector('[aria-busy]')) return;   // the page is quicker than its picture
      api.shown = true;
      /* the marks the styles hang on (day or night, a wide frame): put on now, and taken off again if the page did not set them itself */
      var mine = [], claimed = {};
      [[H, p.page], [D.body, p.body]].forEach(function (x, i) { Object.keys(x[1]).forEach(function (n) { if (n === 'data-ha-ground' || x[0].getAttribute(n) === x[1][n]) return; mine.push([x[0], n, x[0].getAttribute(n), i + n]); x[0].setAttribute(n, x[1][n]); }); });
      var seen = new MutationObserver(function (l) { l.forEach(function (r) { claimed[(r.target === H ? 0 : 1) + r.attributeName] = 1; }); });
      seen.observe(H, { attributes: true }); if (D.body) seen.observe(D.body, { attributes: true }); seen.takeRecords();

      var css = D.createElement('style'); css.setAttribute('data-ha-picture', '');
      css.textContent = p.css + '\n#ha-picture{position:fixed;inset:0;overflow:hidden;z-index:2147482000;background:' + (p.back || '#fff') + '}#ha-picture>[data-root]{width:100%;min-height:100vh;position:relative;z-index:1}#ha-picture *,#ha-picture *::before,#ha-picture *::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important}#ha-splash{display:none!important}';
      var pic = D.createElement('div'); pic.id = KEY; pic.setAttribute('aria-hidden', 'true'); pic.setAttribute('inert', ''); pic.innerHTML = p.html;
      D.head.appendChild(css); D.body.appendChild(pic);
      pic.scrollTop = p.top;
      [].forEach.call(pic.querySelectorAll('[data-was]'), function (n) { var v = n.getAttribute('data-was').split(' '); n.scrollTop = +v[0]; n.scrollLeft = +v[1]; });

      var t0 = Date.now(), last = t0, timer, quiet = new MutationObserver(function () { last = Date.now(); }), HANDS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
      function watch() { root = D.getElementById('root'); if (root) quiet.observe(root, { childList: true, subtree: true, characterData: true }); }
      function off() {
        if (!api.shown) return; api.shown = false;
        clearInterval(timer); quiet.disconnect(); seen.disconnect(); HANDS.forEach(function (h) { W.removeEventListener(h, hand, true); });
        mine.forEach(function (m) { if (claimed[m[3]]) return; if (m[2] == null) m[0].removeAttribute(m[1]); else m[0].setAttribute(m[1], m[2]); });
        [pic, css].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        if (api.bare) api.bare();
      }
      function hand() { if (root && root.firstElementChild) off(); }   // somebody wants to work: the page itself, ready or not
      function inView(n) { var r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < W.innerHeight && r.right > 0 && r.left < W.innerWidth; }
      function moving() { try { return D.getAnimations().some(function (a) { var e = a.effect, n = e && e.target; return a.playState === 'running' && n && !pic.contains(n) && e.getComputedTiming().iterations !== Infinity && inView(n); }); } catch (e) { return false; } }
      function waits() {   // what the page under it still waits for, in a word; '' = complete
        if (!root || !root.firstElementChild || root.querySelector('#ha-pre')) return 'code';
        if (Date.now() - last < QUIET_MS) return 'changing';
        if ([].some.call(root.querySelectorAll(LATE), inView)) return 'data';
        if ([].some.call(root.querySelectorAll('img'), function (n) { return !n.complete && inView(n); })) return 'photos';
        if (p.top > 0 && Math.abs(W.scrollY - p.top) > 2 && Date.now() - t0 < 2500) return 'place';
        if (D.fonts && D.fonts.status === 'loading') return 'fonts';
        return moving() ? 'moving' : '';
      }
      watch(); HANDS.forEach(function (h) { W.addEventListener(h, hand, { capture: true, passive: true }); });
      timer = setInterval(function () { if (!root) watch(); api.waits = waits(); if (!api.waits || Date.now() - t0 > GIVE_UP_MS) off(); }, 60);
      api.off = off;
    });
  }

  try {
    var up = D.getElementById('root'); if (up && up.firstElementChild) return;   // loaded late, over a page that already stands: only its leaving counts
    var again = reload(), g = '', r0 = worker ? role(token()) : '';
    if (again) { var was = JSON.parse(sessionStorage.getItem(GROUND) || 'null'); if (was && was.path === location.pathname && (!worker || token())) g = was.g; }
    else if (r0 && r0 !== 'customer' && W.innerWidth > 760) g = localStorage.getItem(GROUND + ':' + location.pathname + ':' + r0) || '';   // a first opening: a staff page's own colour, not the customers' purple
    if (g && !H.hasAttribute('data-lc-door')) {
      var bare = paint(g); api.bare = bare;
      /* once the page stands by itself (or the sign-in screen came instead), its own background again */
      var till = Date.now() + GIVE_UP_MS, look = setInterval(function () { var root = D.getElementById('root'); if (Date.now() > till || (!api.shown && root && root.firstElementChild && !root.querySelector('[data-bare]'))) { clearInterval(look); if (!api.shown) bare(); } }, 200);
    }
    if (again && !worker) { var kept = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); if (kept) show(JSON.parse(kept)); }
    if (again && worker) {
      var key = slot(), ctl = key && sw();
      if (ctl) {
        /* Nothing of the new page is drawn until the answer is here (a few hundredths of a second): the browser keeps the old
           page on the screen meanwhile, so there is nothing to see between the two. */
        var wait = D.createElement('style'), late = false, line = new MessageChannel();
        wait.textContent = '#root,#ha-splash{visibility:hidden!important}'; D.head.appendChild(wait);
        var go = function () { late = true; if (wait.parentNode) wait.parentNode.removeChild(wait); };
        setTimeout(go, ASK_MS);
        line.port1.onmessage = function (e) { line.port1.close(); if (!late) { try { show(e.data); } finally { go(); } } };
        ctl.postMessage({ type: 'TAKE', key: key }, [line.port2]);
      }
    }
  } catch (e) { /* the ordinary start */ }
})();
