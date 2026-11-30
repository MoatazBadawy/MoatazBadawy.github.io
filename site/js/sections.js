/* Moataz Badawy portfolio · site/js/sections.js
   Renders the data-driven parts from window.PORTFOLIO (site/data/github.js, site/data/articles.js):
     [data-gh] profile numbers · #repo-featured (projects) · #contrib-list · #reading-list
   Each part renders on its own: a missing container is skipped, missing data leaves a short note.
   Fields the simplified design doesn't show (badges, topics, forks, `more`, PR titles, summaries) stay in the data.
   Afterwards the GitHub numbers refresh live from the REST API (6 h localStorage cache). Add ?nolive to the page
   URL to skip the cache and the network and see the snapshot only. #gh-stats[data-source] says which is shown. */
(function () {
  'use strict';

  var DATA = window.PORTFOLIO || {};
  var PROFILE_URL = 'https://github.com/MoatazBadawy';
  var API_URL = 'https://api.github.com/users/MoatazBadawy';
  var CACHE_KEY = 'pf:gh:v1';
  var CACHE_TTL = 6 * 60 * 60 * 1000;   // 6 hours
  var API_TIMEOUT = 6000;               // ms, both requests together
  var FEATURED = 3;                     // projects shown from github.js `featured`, in data order
  var TRACKS = [['android', 'Android & Kotlin'], ['engineering', 'Software engineering']];
  var NEW_TAB = '<span class="sr-only"> (opens in new tab)</span>';
  // Visual "·" separator; the sr-only comma keeps screen readers from running two values together.
  var SEP = '<span class="sr-only">, </span><span aria-hidden="true"> · </span>';
  var own = Object.prototype.hasOwnProperty;

  /* ---------- Helpers ---------- */

  function byId(id) { return document.getElementById(id); }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Escaped name with soft wrap points after "_" and between camelCase words ("TeamsTask|Project").
  function breakable(name) { return esc(name).replace(/_/g, '_<wbr>').replace(/([a-z])([A-Z])/g, '$1<wbr>$2'); }

  // Only https: URLs become links.
  function safeUrl(url) { return typeof url === 'string' && /^https:\/\/\S+$/i.test(url) ? url : ''; }

  // External link opening in a new tab (announced to screen readers); plain text if the URL isn't https.
  function link(url, cls, inner) {
    var href = safeUrl(url), attr = cls ? ' class="' + cls + '"' : '';
    return href
      ? '<a' + attr + ' href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + inner + NEW_TAB + '</a>'
      : '<span' + attr + '>' + inner + '</span>';
  }

  // 650 -> "650", 12400 -> "12.4k"; anything that isn't a number -> "—". Output is always HTML-safe.
  function num(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    return n >= 1000 ? Math.round(n / 100) / 10 + 'k' : String(n);
  }

  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  // "★ 27", read as "27 stars". Elements carrying data-stat="stars" are rewritten by the live refresh.
  function stars(n) {
    return '<span aria-hidden="true">★ </span>' + num(n) + '<span class="sr-only"> ' + (n === 1 ? 'star' : 'stars') + '</span>';
  }

  // Short note in place of a list that has no data (error) or nothing to show (empty).
  function showNote(el, isError, what, onGitHub) {
    var tag = el.tagName === 'UL' || el.tagName === 'OL' ? 'li' : 'p';
    var role = tag === 'p' ? ' role="' + (isError ? 'alert' : 'status') + '"' : '';   // no roles on <li>
    el.innerHTML = '<' + tag + ' class="note"' + role + '>' +
      (isError ? 'Couldn’t load ' + esc(what) + '. ' : 'Nothing to show here yet. ') +
      (onGitHub ? 'Everything is on <a class="link" href="' + PROFILE_URL + '">GitHub</a>.' : 'Try refreshing the page.') +
      '</' + tag + '>';
    el.removeAttribute('aria-busy');
  }

  // Renders one container independently. Returns the container when it rendered, otherwise null.
  function section(id, data, what, onGitHub, render) {
    var el = byId(id);
    if (!el) return null;
    try {
      if (data == null) showNote(el, true, what, onGitHub);
      else if (Array.isArray(data) && !data.length) showNote(el, false, what, onGitHub);
      else { render(el, data); el.removeAttribute('aria-busy'); return el; }
    } catch (err) {
      showNote(el, true, what, onGitHub);
      if (window.console) console.error(err);
    }
    return null;
  }

  /* ---------- [data-gh]: profile numbers (static snapshot markup in index.html) ---------- */

  function setNumbers(values) {
    [['repos', values.repos], ['followers', values.followers], ['stars', values.stars]].forEach(function (pair) {
      var el = document.querySelector('[data-gh="' + pair[0] + '"]');
      if (el && typeof pair[1] === 'number' && isFinite(pair[1])) el.textContent = num(pair[1]);
    });
  }

  /* ---------- #repo-featured: projects ---------- */

  function project(r) {
    var name = String(r.name || '');
    return '<li class="project" data-repo="' + esc(name.toLowerCase()) + '">' +
      '<div class="project__head"><h4 class="project__name">' + link(r.url, '', esc(r.title || name)) + '</h4>' +
      '<span class="project__stars" data-stat="stars">' + stars(r.stars) + '</span></div>' +
      (r.description ? '<p class="project__desc">' + esc(r.description) + '</p>' : '') + '</li>';
  }

  /* ---------- #contrib-list: one row per repository, linking to its merged PRs ---------- */

  function contribution(c, user) {
    var repo = String(c.repo || ''), slash = repo.indexOf('/');
    var count = Array.isArray(c.prs) ? c.prs.length : 0;
    var base = safeUrl(c.url).replace(/\/+$/, '');
    var prs = base ? base + '/pulls?q=' + encodeURIComponent('is:pr is:merged author:' + user) : '';
    return '<li>' + link(prs, 'contrib',
      '<span class="contrib__repo">' + (slash > 0 ? '<span class="contrib__owner">' + esc(repo.slice(0, slash + 1)) + '</span>' : '') +
      '<span class="contrib__name">' + breakable(repo.slice(slash + 1)) + '</span></span><span class="sr-only">, </span>' +
      '<span class="contrib__count">' + plural(count, 'merged PR') + '</span>') + '</li>';
  }

  /* ---------- #reading-list: two lists grouped by `track` (articles keep their data order) ---------- */

  function readItem(a) {
    var meta = [a.source ? esc(a.source) : '', a.readMinutes ? esc(a.readMinutes) + ' min read' : ''].filter(Boolean).join(SEP);
    // The visible title sits in its own block: the out-of-flow sr-only hint would otherwise stop Chrome balancing its lines.
    var title = '<span class="read__title">' + esc(a.title) + (a.favorite ? '<span class="star" aria-hidden="true"> ★</span>' : '') + '</span>' +
      (a.favorite ? '<span class="sr-only">, personal favourite</span>' : '');
    return '<li class="read">' + link(a.url, 'read__link', title) + (meta ? '<p class="read__meta">' + meta + '</p>' : '') + '</li>';
  }

  function renderReading(el, articles) {
    var groups = TRACKS.map(function (t) { return { key: t[0], label: t[1], items: [] }; });
    var other = { label: 'More reading', items: [] };   // any article with an unknown track
    articles.forEach(function (a) {
      var group = groups.filter(function (g) { return g.key === a.track; })[0] || other;
      group.items.push(a);
    });
    el.innerHTML = groups.concat(other).filter(function (g) { return g.items.length; }).map(function (g, i) {
      var id = 'reading-group-' + (i + 1);
      return '<div class="reading__group"><h3 class="reading__title" id="' + id + '">' + esc(g.label) + '</h3>' +
        '<ul class="reads" aria-labelledby="' + id + '">' + g.items.map(readItem).join('') + '</ul></div>';
    }).join('');
  }

  /* ---------- Live GitHub refresh (progressive enhancement) ---------- */

  function readCache() {
    try {
      var c = JSON.parse(window.localStorage.getItem(CACHE_KEY));
      var age = c ? Date.now() - c.t : -1;
      return c && c.list && age >= 0 && age < CACHE_TTL ? c : null;
    } catch (e) { return null; }
  }

  function writeCache(live) {
    try { window.localStorage.setItem(CACHE_KEY, JSON.stringify(live)); } catch (e) { /* storage blocked or full */ }
  }

  // Fetches the profile and the owned repos in parallel. Resolves to the trimmed payload that is cached.
  function fetchLive() {
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, API_TIMEOUT);
    var init = { headers: { Accept: 'application/vnd.github+json' }, signal: ctrl ? ctrl.signal : undefined };
    function get(url) {
      return fetch(url, init).then(function (res) {
        if (!res.ok) throw new Error('GitHub API ' + res.status);   // 403/429 when rate-limited
        return res.json();
      });
    }
    return Promise.all([get(API_URL), get(API_URL + '/repos?per_page=100&type=owner')]).then(function (r) {
      clearTimeout(timer);
      var user = r[0] || {}, repos = r[1];
      if (!Array.isArray(repos)) throw new Error('Unexpected GitHub response');
      var live = { t: Date.now(), repos: user.public_repos, followers: user.followers, stars: 0, list: {} };
      repos.forEach(function (repo) {
        if (!repo || typeof repo.name !== 'string') return;
        if (!repo.fork) live.stars += Number(repo.stargazers_count) || 0;
        live.list[repo.name.toLowerCase()] = [repo.stargazers_count, repo.forks_count];   // same shape as before: [stars, forks]
      });
      if (repos.length >= 100) live.stars = null;   // more than one page: the sum would be short, keep the snapshot total
      return live;
    }, function (err) {
      clearTimeout(timer);
      if (ctrl) ctrl.abort();   // stop the other request too
      throw err;
    });
  }

  function applyLive(live) {
    setNumbers(live);
    // Project stars, matched by repo name (case-insensitive).
    each(document.querySelectorAll('[data-repo]'), function (el) {
      var key = el.getAttribute('data-repo');
      var counts = own.call(live.list, key) ? live.list[key] : null;
      var target = counts && el.querySelector('[data-stat="stars"]');
      if (target && typeof counts[0] === 'number') target.innerHTML = stars(counts[0]);
    });
  }

  function markSource(source) {
    var box = byId('gh-stats');
    if (box) box.setAttribute('data-source', source);
  }

  function refreshGitHub() {
    markSource('snapshot');
    if (/[?&]nolive(?:[=&]|$)/.test(window.location.search)) return;   // QA: snapshot only
    var cached = readCache();
    if (cached) { applyLive(cached); markSource('live'); return; }
    if (!window.fetch || !window.Promise) return;
    fetchLive().then(function (live) {
      writeCache(live);
      applyLive(live);
      markSource('live');
    }).catch(function () { /* offline, timed out or rate-limited: the snapshot stays */ });
  }

  /* ---------- Init ---------- */

  function init() {
    var gh = DATA.github || null;
    var user = (gh && gh.username) || 'MoatazBadawy';
    if (gh && gh.stats) setNumbers({ repos: gh.stats.publicRepos, followers: gh.stats.followers, stars: gh.stats.totalStars });
    section('repo-featured', gh && gh.featured, 'the projects', true, function (el, list) {
      el.innerHTML = list.slice(0, FEATURED).map(project).join('');
    });
    section('contrib-list', gh && gh.contributions, 'the contributions', true, function (el, list) {
      el.innerHTML = list.map(function (c) { return contribution(c, user); }).join('');
    });
    section('reading-list', DATA.articles, 'the reading list', false, renderReading);

    try { if (gh) refreshGitHub(); } catch (e) { /* the snapshot stays */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
