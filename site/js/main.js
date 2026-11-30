/* Moataz Badawy portfolio · site/js/main.js
   Classic script, loaded with `defer` after site/data/*.js and before site/js/sections.js. JS <-> CSS hooks:
     - theme toggle   html[data-theme], .theme-toggle[aria-pressed], meta[name="theme-color"]
     - mobile menu    .site-header.is-open + .nav-toggle[aria-expanded]
     - scrollspy      .site-nav__link[aria-current="true"]
     - email          [data-user][data-domain] -> mailto: link + visible address
     - footer year    #year
   The inline script in <head> has already added html.js and applied a saved theme; this file adds
   html.js-ready when it has run (the head script falls back to the no-JS layout otherwise).
   Creates no globals. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var THEME_KEY = 'theme';
  var THEME_COLOR = { light: '#F6F5F0', dark: '#0E110F' };

  function one(selector, scope) { return (scope || doc).querySelector(selector); }
  function all(selector, scope) { return Array.prototype.slice.call((scope || doc).querySelectorAll(selector)); }
  function media(query) { return window.matchMedia ? window.matchMedia(query) : null; }
  function onMediaChange(list, handler) {
    if (!list) return;
    if (list.addEventListener) list.addEventListener('change', handler);
    else if (list.addListener) list.addListener(handler); /* Safari < 14 */
  }

  /* Theme ---------------------------------------------------------------
     No data-theme = follow the system. Choosing the opposite of the system saves an override;
     choosing the system's own theme clears it, so the page follows the system again. */
  function readSavedTheme() {
    try {
      var t = window.localStorage.getItem(THEME_KEY);
      return t === 'light' || t === 'dark' ? t : null;
    } catch (e) { return null; }
  }
  function saveTheme(theme) {
    try {
      if (theme) window.localStorage.setItem(THEME_KEY, theme);
      else window.localStorage.removeItem(THEME_KEY);
    } catch (e) { /* storage blocked: the choice lasts for this page view */ }
  }

  function initTheme() {
    var toggle = one('.theme-toggle');
    var systemDark = media('(prefers-color-scheme: dark)');
    var metas = all('meta[name="theme-color"]');

    function systemTheme() { return systemDark && systemDark.matches ? 'dark' : 'light'; }
    function forcedTheme() {
      var t = root.getAttribute('data-theme');
      return t === 'light' || t === 'dark' ? t : null;
    }
    function activeTheme() { return forcedTheme() || systemTheme(); }

    function sync() {
      var forced = forcedTheme();
      if (toggle) {
        /* A toggle button keeps its label; the state lives in aria-pressed (true = dark). */
        toggle.setAttribute('aria-label', 'Dark theme');
        toggle.setAttribute('aria-pressed', activeTheme() === 'dark' ? 'true' : 'false');
      }
      metas.forEach(function (meta) {
        var scheme = /dark/.test(meta.getAttribute('media') || '') ? 'dark' : 'light';
        meta.setAttribute('content', THEME_COLOR[forced || scheme]);
      });
    }

    function setTheme(theme) {
      if (theme === systemTheme()) {
        root.removeAttribute('data-theme');
        saveTheme(null);
      } else {
        root.setAttribute('data-theme', theme);
        saveTheme(theme);
      }
      sync();
    }

    if (toggle) {
      toggle.addEventListener('click', function () {
        setTheme(activeTheme() === 'dark' ? 'light' : 'dark');
      });
    }
    onMediaChange(systemDark, sync);
    window.addEventListener('storage', function (event) { /* another tab changed the theme */
      if (event.key !== null && event.key !== THEME_KEY) return;
      var saved = readSavedTheme();
      if (saved) root.setAttribute('data-theme', saved);
      else root.removeAttribute('data-theme');
      sync();
    });
    sync();
  }

  /* Mobile menu (below 1024px) ------------------------------------------- */
  function initMenu() {
    var header = one('.site-header');
    var toggle = header && one('.nav-toggle', header);
    var nav = toggle && doc.getElementById(toggle.getAttribute('aria-controls'));
    if (!header || !toggle || !nav) return;
    var desktop = media('(min-width: 64em)');

    function isOpen() { return toggle.getAttribute('aria-expanded') === 'true'; }

    function open(moveFocus) {
      header.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      if (moveFocus) {
        var first = one('a[href]', nav);
        if (first) first.focus();
      }
    }

    function close(returnFocus) {
      if (!isOpen()) return;
      header.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      if (returnFocus) toggle.focus();
    }

    toggle.addEventListener('click', function (event) {
      if (isOpen()) { close(false); return; }
      /* The links sit before the button in the DOM, so a keyboard user (click with detail 0)
         is taken to the first link; pointer users keep focus where it was. */
      open(event.detail === 0);
    });

    nav.addEventListener('click', function (event) {
      var target = event.target;
      if (target && target.closest && target.closest('a[href]')) close(false);
    });

    doc.addEventListener('keydown', function (event) {
      if ((event.key === 'Escape' || event.key === 'Esc') && isOpen()) {
        event.preventDefault();
        close(true);
      }
    });

    doc.addEventListener('click', function (event) {
      if (isOpen() && !header.contains(event.target)) close(false);
    });

    header.addEventListener('focusout', function (event) {
      if (isOpen() && event.relatedTarget && !header.contains(event.relatedTarget)) close(false);
    });

    onMediaChange(desktop, function (event) {
      if (event.matches) close(false);
    });
  }

  /* Scrollspy: the nav link of the section being read gets aria-current ---- */
  function initScrollSpy() {
    var header = one('.site-header');
    var links = all('.site-nav__link[href^="#"]');
    var sections = all('main section[id]');
    var activeId;
    var queued = false;
    if (!links.length || !sections.length) return;

    function markActive(id) {
      if (id === activeId) return;
      activeId = id;
      links.forEach(function (link) {
        if (id && link.getAttribute('href') === '#' + id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }

    function update() {
      queued = false;
      var y = window.pageYOffset || root.scrollTop || 0;
      var viewport = window.innerHeight || root.clientHeight;
      var headerHeight = header ? header.offsetHeight : 0;
      /* The active section is the last one whose top has passed a line 30% down the visible
         area; the hero has no nav link, so it clears the indicator. At the very bottom the
         last section wins, even when it is too short to reach the line. */
      var line = headerHeight + (viewport - headerHeight) * 0.3;
      var current = null;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top <= line) current = sections[i].id;
        else break;
      }
      if (y + viewport >= root.scrollHeight - 2) current = sections[sections.length - 1].id;
      markActive(current);
    }

    function request() {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('load', request);
    update();
  }

  /* Email: the markup carries only data-user / data-domain ----------------- */
  function initEmail() {
    all('[data-user][data-domain]').forEach(function (el) {
      var address = el.getAttribute('data-user') + '@' + el.getAttribute('data-domain');
      var label = one('[data-email-label]', el) || el;
      label.textContent = address;
      if (el.tagName === 'A') {
        el.setAttribute('href', 'mailto:' + address);
        el.removeAttribute('aria-disabled');
      }
    });
  }

  function initYear() {
    var year = doc.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  /* Boot: one failing feature must not take the others down. */
  function run(feature) {
    try { feature(); } catch (error) {
      if (window.console && console.error) console.error(error);
    }
  }

  function init() {
    run(initTheme);
    run(initMenu);
    run(initScrollSpy);
    run(initEmail);
    run(initYear);
    root.classList.add('js-ready');
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
