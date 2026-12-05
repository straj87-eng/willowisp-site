/* Will-O-Wisp website: opt-in analytics consent (GA4 proposal v3).
   Nothing from Google loads until the visitor clicks "Accept analytics".
   No library, no dependency. */
(function () {
  'use strict';
  var MEASUREMENT_ID = 'G-XXXXXXXXXX';      // GA4 web stream ID
  var CONSENT_VERSION = 1;                  // bump when the policy changes: everyone is asked again
  var MAX_AGE_MS = 182 * 24 * 60 * 60 * 1000; // 6 months
  var KEY = 'wisp_consent';

  var enabled = /^G-[A-Z0-9]{6,}$/.test(MEASUREMENT_ID) && MEASUREMENT_ID !== 'G-XXXXXXXXXX';
  if (!enabled) return; // no ID configured: no bar, no link, no analytics

  var gpc = navigator.globalPrivacyControl === true;

  function read() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!r || r.v !== CONSENT_VERSION || !r.t || Date.now() - r.t > MAX_AGE_MS) return null;
      return r;
    } catch (e) { return null; }
  }
  function save(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ c: choice, v: CONSENT_VERSION, t: Date.now() })); } catch (e) {}
  }
  function deleteGaCookies() {
    var host = location.hostname, parts = host.split('.');
    var domains = ['', host, '.' + host];
    if (parts.length > 1) domains.push('.' + parts.slice(-2).join('.'));
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (/^_ga/.test(name)) {
        domains.forEach(function (d) {
          document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
        });
      }
    });
  }
  function loadGa() {
    if (window.__wispGaLoaded) return;
    window.__wispGaLoaded = true;
    window['ga-disable-' + MEASUREMENT_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: 15552000
    });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(MEASUREMENT_ID);
    document.head.appendChild(s);
  }
  function withdraw() {
    window['ga-disable-' + MEASUREMENT_ID] = true;
    if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'denied' });
    deleteGaCookies();
  }

  var css = '.wisp-cb{position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:640px;margin:0 auto;background:#0B1430;color:#E6EEFF;border-radius:14px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.35);font:15px/1.45 Lexend,Arial,sans-serif}' +
    '.wisp-cb p{margin:0 0 10px}.wisp-cb a{color:#9CD2FF}.wisp-cb .row{display:flex;gap:10px;flex-wrap:wrap}' +
    '.wisp-cb button{flex:1 1 140px;min-height:44px;border-radius:10px;border:2px solid #56CCF2;font:600 15px Lexend,Arial,sans-serif;cursor:pointer;background:#fff;color:#0B1430}' +
    '.wisp-cb button:focus-visible,.wisp-cs:focus-visible{outline:3px solid #F5C04A;outline-offset:2px}' +
    '.wisp-cs{background:none;border:0;padding:0;color:#CFE0FF;font:inherit;text-decoration:underline;cursor:pointer}';

  function showBar() {
    if (document.querySelector('.wisp-cb')) return;
    var bar = document.createElement('div');
    bar.className = 'wisp-cb';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Cookie choice');
    if (gpc) {
      bar.innerHTML = '<p>Your browser asks sites not to track you, so analytics is off. <a href="privacy.html#website-analytics">Privacy policy</a></p>' +
        '<div class="row"><button type="button" data-a="ok">OK</button></div>';
    } else {
      bar.innerHTML = '<p>We’d like to use Google Analytics cookies to see which pages help people. No ads, no selling data. Analytics is only for visitors aged 18 or over. <a href="privacy.html#website-analytics">Privacy policy</a></p>' +
        '<div class="row"><button type="button" data-a="accept">Accept analytics</button><button type="button" data-a="decline">Decline</button></div>';
    }
    bar.addEventListener('click', function (e) {
      var a = e.target && e.target.getAttribute && e.target.getAttribute('data-a');
      if (!a) return;
      if (a === 'accept') { save('granted'); bar.remove(); loadGa(); }
      else if (a === 'decline') { var had = !!window.__wispGaLoaded; save('denied'); withdraw(); bar.remove(); if (had) location.reload(); }
      else if (a === 'ok') { save('gpc'); bar.remove(); }
    });
    document.body.appendChild(bar);
  }

  function addSettingsLink() {
    var wrap = document.querySelector('footer.site .wrap');
    if (!wrap || wrap.querySelector('.wisp-cs')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'wisp-cs';
    b.textContent = 'Cookie settings';
    b.addEventListener('click', function () {
      var r = read();
      if (r && r.c === 'granted') { withdraw(); try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); return; }
      showBar();
    });
    wrap.appendChild(b);
  }

  function init() {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    addSettingsLink();
    var r = read();
    if (gpc) { withdraw(); if (!r || r.c !== 'gpc') showBar(); return; }
    if (r && r.c === 'granted') loadGa();
    else if (r && r.c === 'denied') withdraw();
    else showBar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
