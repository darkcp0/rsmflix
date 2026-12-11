/* RSMFLIX — core: data, catalogue index, hero, rows, detail, router */
(function () {
  'use strict';

  var I = window.RSMi18n;
  var t = function (k, v) { return I.t(k, v); };

  var API = 'https://v3-cinemeta.strem.io';
  var POSTER = function (id, size) { return 'https://images.metahub.space/poster/' + size + '/' + id + '/img'; };
  var BACKDROP = function (id, size) { return 'https://images.metahub.space/background/' + size + '/' + id + '/img'; };
  var LOGO = function (id, size) { return 'https://images.metahub.space/logo/' + size + '/' + id + '/img'; };
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');
  var NOW_YEAR = new Date().getFullYear();
  var ROW_MAX_PAGES = 4;

  /* ============================================================
     Helpers
     ============================================================ */

  function h(tag, props) {
    var node = document.createElement(tag);
    var kids = Array.prototype.slice.call(arguments, 2);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : v);
      });
    }
    kids.forEach(function (kid) {
      if (Array.isArray(kid)) {
        kid.forEach(function (k2) { if (k2) node.appendChild(k2); });
        return;
      }
      if (kid === null || kid === undefined || kid === false) return;
      node.appendChild(typeof kid === 'object' ? kid : document.createTextNode(String(kid)));
    });
    return node;
  }

  var NS = 'http://www.w3.org/2000/svg';
  function svg(paths, cls, viewBox) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', viewBox || '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    if (cls) s.setAttribute('class', cls);
    paths.forEach(function (d) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      s.appendChild(p);
    });
    return s;
  }

  var ICON = {
    play: ['M8 5.2v13.6L19 12z'],
    info: ['M12 3a9 9 0 100 18 9 9 0 000-18z', 'M12 11v5', 'M12 8.2v.1'],
    star: ['M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z'],
    chevronLeft: ['M15 5l-7 7 7 7'],
    chevronRight: ['M9 5l7 7-7 7'],
    external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5'],
    link: ['M10 13a5 5 0 007 0l2-2a5 5 0 00-7-7l-1 1', 'M14 11a5 5 0 00-7 0l-2 2a5 5 0 007 7l1-1']
  };

  /* Meta rows are spaced by the flex gap, so nothing has to carry a
     separator that could wrap onto the next line on narrow screens. */
  function joinDots(nodes) {
    return nodes.filter(Boolean);
  }

  function ratingOf(item) {
    if (!item) return null;
    var raw = item.imdbRating;
    if (raw === undefined || raw === null || raw === '') return null;
    var n = Number(raw);
    return isFinite(n) && n > 0 ? n.toFixed(1) : null;
  }

  function ratingNumber(item) {
    var r = ratingOf(item);
    return r === null ? null : Number(r);
  }

  function yearOf(item) {
    if (!item) return '';
    if (item.releaseInfo) return String(item.releaseInfo).slice(0, 4);
    if (item.year) return String(item.year).slice(0, 4);
    if (item.released) return String(item.released).slice(0, 4);
    return '';
  }

  function yearNumber(item) {
    var m = String(yearOf(item)).match(/\d{4}/);
    return m ? Number(m[0]) : null;
  }

  function genresOf(item) {
    if (!item) return [];
    var g = item.genre || item.genres || [];
    return Array.isArray(g) ? g.filter(Boolean) : [];
  }

  function typeOf(item, fallback) { return (item && item.type) || fallback || 'movie'; }
  function idOf(item) { return (item && (item.id || item.imdb_id)) || ''; }

  function initialsOf(name) {
    var parts = String(name || '?').trim().split(/\s+/).slice(0, 2);
    return parts.map(function (p) { return p.charAt(0).toUpperCase(); }).join('') || '?';
  }

  function announce(msg) {
    var region = document.getElementById('live-region');
    if (!region) return;
    region.textContent = '';
    setTimeout(function () { region.textContent = msg; }, 100);
  }

  /* ============================================================
     Title folding and ranking

     Search must put the film people mean first: "matrix" has to find
     The Matrix before Matrix of Evil. Folding strips case, Latin and
     Arabic diacritics, alef/ya/ta-marbuta variants and punctuation;
     articles ("The", "A", "Le", "La", "El", "ال") are ignored in a
     second pass so "godfather" matches "The Godfather".
     ============================================================ */

  var ARTICLES = ['the', 'a', 'an', 'le', 'la', 'les', 'el', 'il', 'lo', 'los', 'las', 'der', 'die', 'das', 'un', 'une', 'al'];
  var ARTICLE_RE = new RegExp('^(' + ARTICLES.join('|') + ')\\s+');

  function fold(str) {
    var s = String(str || '').toLowerCase();
    try { s = s.normalize('NFKD'); } catch (e) {}
    return s
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u064b-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064a')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u2018\u2019\u201b\u02bc'`´]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stripArticles(str) {
    var s = fold(str);
    var prev;
    do {
      prev = s;
      s = s.replace(ARTICLE_RE, '');
      if (s.indexOf('\u0627\u0644') === 0 && s.length > 3) s = s.slice(2);
    } while (s !== prev && s.length > 1);
    return s.trim();
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var prev = new Array(b.length + 1);
    var cur = new Array(b.length + 1);
    for (var j = 0; j <= b.length; j++) prev[j] = j;
    for (var i = 1; i <= a.length; i++) {
      cur[0] = i;
      for (var k = 1; k <= b.length; k++) {
        var cost = a.charAt(i - 1) === b.charAt(k - 1) ? 0 : 1;
        cur[k] = Math.min(prev[k] + 1, cur[k - 1] + 1, prev[k - 1] + cost);
      }
      var tmp = prev; prev = cur; cur = tmp;
    }
    return prev[b.length];
  }

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function scoreTitle(title, query) {
    if (!title || !query) return 0;
    var tf = fold(title);
    var qf = fold(query);
    if (!tf || !qf) return 0;
    var pairs = [
      [tf, qf],
      [stripArticles(title), stripArticles(query)],
      [tf.replace(/\s/g, ''), qf.replace(/\s/g, '')]
    ];
    var best = 0;
    for (var i = 0; i < pairs.length; i++) {
      var tt = pairs[i][0];
      var qq = pairs[i][1];
      if (!tt || !qq) continue;
      var s = 0;
      if (tt === qq) {
        s = 1000;
      } else if (tt.indexOf(qq) === 0) {
        s = 840 - Math.min(140, tt.length - qq.length);
      } else if (new RegExp('(^| )' + escapeRe(qq) + '( |$)').test(tt)) {
        s = 780;
      } else if (new RegExp('(^| )' + escapeRe(qq)).test(tt)) {
        s = 720 - Math.min(60, tt.length - qq.length);
      } else if (tt.indexOf(qq) > 0) {
        s = 520;
      } else {
        var tokens = qq.split(' ').filter(Boolean);
        if (tokens.length > 1 && tokens.every(function (tok) { return tt.indexOf(tok) >= 0; })) {
          s = 470;
        } else if (qq.length >= 4 && Math.abs(tt.length - qq.length) <= Math.max(3, Math.round(qq.length * 0.4))) {
          var d = levenshtein(tt, qq);
          var tol = Math.max(1, Math.round(qq.length * 0.25));
          if (d <= tol) s = 320 - d * 12;
        }
      }
      if (s > best) best = s;
    }
    return best;
  }

  /* ============================================================
     Metadata source
     ============================================================ */

  var catalogCache = new Map();
  var metaCache = new Map();

  function fetchJSON(url, timeoutMs) {
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs || 14000) : null;
    return fetch(url, controller ? { signal: controller.signal, mode: 'cors' } : { mode: 'cors' })
      .then(function (res) {
        if (timer) clearTimeout(timer);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        throw err;
      });
  }

  function getCatalog(type, catalog) {
    var key = type + '/' + catalog;
    if (!catalogCache.has(key)) {
      var p = fetchJSON(API + '/catalog/' + type + '/' + catalog + '.json').then(function (d) {
        var metas = applyOverrides(d && Array.isArray(d.metas) ? d.metas : []);
        indexAddMany(metas, type);
        return metas;
      });
      catalogCache.set(key, p);
      p.catch(function () { catalogCache.delete(key); });
    }
    return catalogCache.get(key);
  }

  function getMeta(type, id) {
    var key = type + '/' + id;
    if (!metaCache.has(key)) {
      var p = fetchJSON(API + '/meta/' + type + '/' + id + '.json').then(function (d) {
        return applyOverride((d && d.meta) || null);
      });
      metaCache.set(key, p);
      p.catch(function () { metaCache.delete(key); });
    }
    return metaCache.get(key);
  }

  /* ============================================================
     Catalogue index
     ============================================================ */

  var indexMap = new Map();
  var indexListeners = [];
  var indexTimer = null;

  function indexAddMany(metas, typeHint) {
    if (!metas || !metas.length) return 0;
    var added = 0;
    for (var i = 0; i < metas.length; i++) {
      var m = applyOverride(metas[i]);
      if (!m) continue;
      var id = idOf(m);
      if (!id) continue;
      var type = typeOf(m, typeHint);
      var key = type + ':' + id;
      var existing = indexMap.get(key);
      var rating = ratingNumber(m);
      var year = yearNumber(m);
      var genres = genresOf(m);
      if (existing) {
        if (!existing.rating && rating) existing.rating = rating;
        if (!existing.year && year) existing.year = year;
        if ((!existing.genres || !existing.genres.length) && genres.length) existing.genres = genres;
        if (!existing.popularity && m.popularity) existing.popularity = Number(m.popularity) || 0;
        continue;
      }
      indexMap.set(key, {
        id: id,
        type: type,
        name: m.name || '',
        year: year,
        rating: rating,
        genres: genres,
        popularity: Number(m.popularity) || 0,
        poster: m.posterOverride || m.poster || POSTER(id, 'medium'),
        raw: m
      });
      added++;
    }
    if (added) notifyIndex();
    return added;
  }

  function notifyIndex() {
    clearTimeout(indexTimer);
    indexTimer = setTimeout(function () {
      indexListeners.forEach(function (fn) { try { fn(indexMap.size); } catch (e) {} });
    }, 200);
  }

  function onIndexChange(fn) {
    indexListeners.push(fn);
    return function () {
      indexListeners = indexListeners.filter(function (f) { return f !== fn; });
    };
  }

  /* Progressive index build. Stage one (the popular and genre catalogs)
     lands in a couple of seconds and makes search usable immediately;
     stage two keeps paging the popularity list in the background so the
     catalogue gets deep without blocking the first paint. */
  var GENRE_SEEDS = ['Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 'Documentary', 'Drama',
    'Family', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Thriller'];
  var SERIES_GENRES = ['Drama', 'Comedy', 'Crime', 'Sci-Fi', 'Mystery', 'Animation', 'Documentary', 'Reality-TV'];

  function fastPlan() {
    var plan = [];
    var p;
    for (p = 0; p < 10; p++) plan.push({ type: 'movie', catalog: 'top' + (p ? '/skip=' + p * 50 : '') });
    for (p = 0; p < 6; p++) plan.push({ type: 'series', catalog: 'top' + (p ? '/skip=' + p * 50 : '') });
    GENRE_SEEDS.forEach(function (g) {
      plan.push({ type: 'movie', catalog: 'top/genre=' + g });
    });
    SERIES_GENRES.forEach(function (g) { plan.push({ type: 'series', catalog: 'top/genre=' + g }); });
    return plan;
  }

  function deepPlan() {
    var plan = [];
    var p;
    for (p = 12; p <= 28; p++) plan.push({ type: 'movie', catalog: 'top/skip=' + p * 50 });
    for (p = 6; p <= 16; p++) plan.push({ type: 'series', catalog: 'top/skip=' + p * 50 });
    return plan;
  }

  var stageFast = { started: false, done: false };
  var stageDeep = { started: false, done: false };
  var progressFns = [];
  var queue = [];
  var running = false;

  function emitProgress() {
    var done = stageDeep.done;
    progressFns.forEach(function (fn) { try { fn(indexMap.size, done); } catch (e) {} });
  }

  function runPlan(plan, stage, next) {
    stage.started = true;
    var cursor = 0;
    var active = 0;
    var finished = 0;
    var CONCURRENCY = 6;

    function pump() {
      while (active < CONCURRENCY && cursor < plan.length) {
        (function (job) {
          active++;
          getCatalog(job.type, job.catalog).catch(function () { return []; }).then(function () {
            active--;
            finished++;
            if (finished % 8 === 0) emitProgress();
            pump();
          });
        })(plan[cursor++]);
      }
      if (cursor >= plan.length && active === 0) {
        stage.done = true;
        emitProgress();
        next();
      }
    }
    pump();
  }

  function drain() {
    if (running) return;
    var next = queue.shift();
    if (!next) return;
    running = true;
    runPlan(next.plan, next.stage, function () {
      running = false;
      drain();
    });
  }

  function deepBuild(onProgress) {
    if (onProgress) progressFns.push(onProgress);
    if (stageFast.started) {
      if (onProgress) onProgress(indexMap.size, stageDeep.done);
      return;
    }
    queue.push({ plan: fastPlan(), stage: stageFast });
    queue.push({ plan: deepPlan(), stage: stageDeep });
    drain();
  }

  /* Search asks for the deep stage; the front page never waits for it. */
  function requestDeep(onProgress) {
    if (onProgress) progressFns.push(onProgress);
    deepBuild(null);
    if (!stageDeep.started && !queue.some(function (j) { return j.stage === stageDeep; })) {
      queue.push({ plan: deepPlan(), stage: stageDeep });
      drain();
    }
  }

  /* Search over the index: scored, ranked, deduped. */
  function searchIndex(query, limit) {
    var q = String(query || '').trim();
    if (!q) return [];
    var out = [];
    indexMap.forEach(function (item) {
      var s = scoreTitle(item.name, q);
      if (!s) return;
      out.push({ item: item, score: s });
    });
    out.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      var ra = a.item.rating === null ? 0 : a.item.rating;
      var rb = b.item.rating === null ? 0 : b.item.rating;
      if (rb !== ra) return rb - ra;
      return (b.item.popularity || 0) - (a.item.popularity || 0);
    });
    return out.slice(0, limit || 40);
  }

  /* ============================================================
     Images and cards
     ============================================================ */

  var FILM_ICON = ['M4 4h16a1 1 0 011 1v14a1 1 0 01-1 1H4a1 1 0 01-1-1V5a1 1 0 011-1z',
    'M7.5 4v16M16.5 4v16', 'M3 9h4.5M3 15h4.5M16.5 9H21M16.5 15H21'];

  /* Poster art: try the requested size, then a smaller one, then a quiet
     film-strip placeholder. Initials are kept only as the accessible name. */
  function smartImage(src, alt, opts) {
    opts = opts || {};
    var wrap = h('div', { class: 'art-wrap' });
    var img = document.createElement('img');
    var retried = false;
    img.loading = opts.eager ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.alt = '';
    img.addEventListener('load', function () {
      img.classList.add('is-loaded');
      wrap.classList.add('art-ready');
    });
    img.addEventListener('error', function () {
      if (opts.retrySrc && !retried) {
        retried = true;
        img.src = opts.retrySrc;
        return;
      }
      img.remove();
      wrap.classList.add('art-ready');
      var fallback = h('div', { class: (opts.fallbackClass || 'card-fallback') + ' card-fallback--art' });
      fallback.setAttribute('role', 'img');
      fallback.setAttribute('aria-label', alt || '');
      fallback.appendChild(svg(FILM_ICON, 'art-placeholder-icon', '0 0 24 24'));
      wrap.appendChild(fallback);
    });
    img.src = src;
    wrap.appendChild(img);
    return wrap;
  }

  function ratingBadge(item) {
    var r = ratingOf(item);
    if (r) {
      return h('span', { class: 'card-badge', 'aria-label': 'IMDb ' + r },
        svg(ICON.star), h('span', { class: 'num', dir: 'ltr', text: r }));
    }
    return h('span', { class: 'card-badge card-badge--none', title: t('card.noRating'), 'aria-label': t('card.noRating') }, 'NR');
  }

  function createCard(item, type, opts) {
    opts = opts || {};
    var id = idOf(item);
    var ty = typeOf(item, type);
    var year = yearOf(item);
    var name = titleOf(item) || t('card.untitled');
    var card = h('a', { class: 'card', href: item.__href || ('#/title/' + ty + '/' + id) });

    var art = h('div', { class: 'card-art' });
    art.appendChild(smartImage(posterOf(item, 'medium'), name, {
      fallbackClass: 'card-fallback',
      retrySrc: item.posterOverride ? null : POSTER(id, 'small'),
      eager: !!opts.eager
    }));
    art.appendChild(ratingBadge(item));
    card.appendChild(art);

    var sub = [];
    if (year) sub.push(year);
    sub.push(ty === 'series' ? t('card.series') : t('card.film'));

    card.appendChild(h('div', { class: 'card-body' },
      h('div', { class: 'card-name', text: name }),
      h('div', { class: 'card-sub' },
        year ? h('span', { class: 'num', dir: 'ltr', text: year }) : null,
        year ? document.createTextNode(' · ') : null,
        document.createTextNode(ty === 'series' ? t('card.series') : t('card.film'))
      )
    ));
    card.setAttribute('aria-label', name + (year ? ', ' + year : '') + ', ' + (ty === 'series' ? t('card.series') : t('card.film')));
    return card;
  }

  function skeletonCard() {
    return h('div', { class: 'card card--skeleton', 'aria-hidden': 'true' },
      h('div', { class: 'card-art skeleton' }),
      h('div', { class: 'card-body' },
        h('div', { class: 'skeleton', style: 'height:9px;border-radius:4px;width:82%;margin-bottom:5px' }),
        h('div', { class: 'skeleton', style: 'height:8px;border-radius:4px;width:44%' })
      ));
  }

  /* ============================================================
     Hero
     ============================================================ */

  var heroEl = document.getElementById('hero');
  var heroToken = 0;

  function makeLogo(src, alt, cls) {
    var img = document.createElement('img');
    img.className = cls;
    img.alt = alt || '';
    img.decoding = 'async';
    img.src = src;
    return img;
  }

  function pickHero(metas) {
    var pool = (metas || []).filter(function (m) {
      return m && m.name && m.description && m.background;
    });
    pool.sort(function (a, b) {
      var ya = yearNumber(a) || 0;
      var yb = yearNumber(b) || 0;
      if (yb !== ya) return yb - ya;
      var ra = ratingNumber(a) || 0;
      var rb = ratingNumber(b) || 0;
      return rb - ra;
    });
    return pool[0] || (metas || [])[0] || null;
  }

  function renderHero(type) {
    var token = ++heroToken;
    heroEl.hidden = false;
    heroEl.classList.add('is-loading');
    heroEl.setAttribute('aria-busy', 'true');
    heroEl.setAttribute('aria-label', t('hero.loading'));
    heroEl.textContent = '';

    getCatalog(type, 'top').then(function (metas) {
      if (token !== heroToken) return;
      heroEl.classList.remove('is-loading');
      heroEl.removeAttribute('aria-busy');
      var pick = pickHero(metas);
      if (!pick) { heroEl.hidden = true; return; }
      buildHero(pick, type);
    }).catch(function () {
      if (token !== heroToken) return;
      heroEl.classList.remove('is-loading');
      heroEl.removeAttribute('aria-busy');
      heroEl.hidden = true;
    });
  }

  function buildHero(item, type) {
    var id = idOf(item);
    var ty = typeOf(item, type);
    var rating = ratingOf(item);
    var year = yearOf(item);
    var genres = genresOf(item).slice(0, 3);
    var title = titleOf(item) || t('card.untitled');
    var trailer = trailerOf(item);

    heroEl.textContent = '';
    heroEl.setAttribute('aria-label', title);

    var media = h('div', { class: 'hero-media' });
    var bg = document.createElement('img');
    bg.alt = '';
    bg.decoding = 'async';
    bg.fetchPriority = 'high';
    bg.addEventListener('load', function () { bg.classList.add('is-loaded'); });
    bg.src = backdropOf(item, 'large');
    media.appendChild(bg);
    heroEl.appendChild(media);

    var content = h('div', { class: 'hero-content' });
    content.appendChild(h('p', { class: 'hero-eyebrow', text: t('hero.featured') }));

    var logo = makeLogo(LOGO(id, 'large'), title, 'hero-logo');
    logo.addEventListener('error', function () {
      logo.remove();
      content.appendChild(h('h1', { class: 'hero-title', text: title }));
    });
    content.appendChild(logo);

    var metaRow = h('div', { class: 'hero-meta' });
    joinDots([
      rating ? h('span', { class: 'rating' }, svg(ICON.star), h('span', { class: 'num', dir: 'ltr', text: rating })) : null,
      year ? h('span', { class: 'num', dir: 'ltr', text: year }) : null,
      item.runtime ? h('span', { class: 'num', dir: 'ltr', text: String(item.runtime) }) : null,
      genres.length ? h('span', { text: genres.map(function (g) { return I.genre(g); }).join(' · ') }) : null,
      h('span', { text: ty === 'series' ? t('card.series') : t('card.film') })
    ]).forEach(function (node) { metaRow.appendChild(node); });
    content.appendChild(metaRow);

    var heroText = synopsisOf(item);
    if (heroText) {
      var heroSynopsis = h('p', { class: 'hero-synopsis', text: heroText });
      content.appendChild(heroSynopsis);
      if (I.isRTL()) {
        fetchArabicSynopsis(id).then(function (text) {
          if (!text) return;
          heroSynopsis.textContent = text.length > 320 ? text.slice(0, 317).replace(/\s+\S*$/, '') + '…' : text;
        });
      }
    }

    var actions = h('div', { class: 'hero-actions' });
    if (trailer) {
      actions.appendChild(h('a', {
        class: 'btn btn-primary', href: '#/title/' + ty + '/' + id + '?play=1'
      }, svg(ICON.play), document.createTextNode(t('hero.playTrailer'))));
    } else {
      actions.appendChild(h('a', {
        class: 'btn btn-primary', href: youtubeSearchUrl(title, year), target: '_blank', rel: 'noopener noreferrer'
      }, svg(ICON.play), document.createTextNode(t('hero.findTrailer'))));
    }
    actions.appendChild(h('a', {
      class: 'btn btn-ghost', href: '#/title/' + ty + '/' + id
    }, svg(ICON.info), document.createTextNode(t('hero.moreInfo'))));
    content.appendChild(actions);

    heroEl.appendChild(content);
  }

  /* ============================================================
     Trailers
     ============================================================ */

  function validYt(id) {
    return typeof id === 'string' && /^[A-Za-z0-9_-]{6,20}$/.test(id);
  }

  function trailerOf(meta) {
    if (!meta) return null;
    var i;
    if (Array.isArray(meta.trailerStreams)) {
      for (i = 0; i < meta.trailerStreams.length; i++) {
        var s = meta.trailerStreams[i];
        if (s && validYt(s.ytId)) return s.ytId;
      }
    }
    if (Array.isArray(meta.trailers)) {
      for (i = 0; i < meta.trailers.length; i++) {
        var tr = meta.trailers[i];
        if (tr && validYt(tr.source)) return tr.source;
      }
    }
    if (validYt(meta.trailer)) return meta.trailer;
    return null;
  }

  function youtubeSearchUrl(title, year) {
    var q = String(title || '') + (year ? ' ' + year : '') + ' official trailer';
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
  }

  function mountTrailer(slot, ytId, title) {
    slot.textContent = '';
    var frame = h('div', { class: 'trailer-frame' });
    var iframe = document.createElement('iframe');
    var origin = /^https?:$/.test(location.protocol) ? '&origin=' + encodeURIComponent(location.origin) : '';
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + ytId +
      '?autoplay=1&rel=0&modestbranding=1&playsinline=1&hl=' + I.lang() + origin;
    iframe.title = t('detail.trailer') + ': ' + title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.setAttribute('frameborder', '0');
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.appendChild(iframe);
    slot.appendChild(frame);
    slot.appendChild(h('p', { class: 'trailer-note' },
      t('detail.trailerNote'), ' ',
      h('a', {
        class: 'link-inline', href: 'https://www.youtube.com/watch?v=' + ytId,
        target: '_blank', rel: 'noopener noreferrer'
      }, t('detail.openOnYouTube'), svg(ICON.external, 'icon-inline'))
    ));
  }

  /* ============================================================
     Arabic synopsis (Wikipedia / Wikidata)

     Cinemeta's meta response carries no translations, so an Arabic
     storyline comes from the Arabic Wikipedia article linked to the
     IMDb id through Wikidata. Cached per title and per session.
     ============================================================ */

  var arCache = new Map();

  function arStorageGet(key) {
    try {
      var raw = localStorage.getItem('rsmflix.ar.' + key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.text) return null;
      if (Date.now() - parsed.at > 7 * 24 * 3600 * 1000) return null;
      return parsed.text;
    } catch (e) { return null; }
  }

  function arStorageSet(key, text) {
    try { localStorage.setItem('rsmflix.ar.' + key, JSON.stringify({ text: text, at: Date.now() })); } catch (e) {}
  }

  function fetchArabicSynopsis(imdbId) {
    if (!/^tt\d+$/.test(imdbId)) return Promise.resolve(null);
    if (arCache.has(imdbId)) return arCache.get(imdbId);
    var cached = arStorageGet(imdbId);
    if (cached) {
      var resolved = Promise.resolve(cached);
      arCache.set(imdbId, resolved);
      return resolved;
    }
    var sparql = 'SELECT ?article WHERE { ?item wdt:P345 "' + imdbId +
      '". ?article schema:about ?item; schema:isPartOf <https://ar.wikipedia.org/>. } LIMIT 1';
    var p = fetchJSON('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(sparql), 9000)
      .then(function (data) {
        var rows = (data && data.results && data.results.bindings) || [];
        if (!rows.length) return null;
        var url = rows[0].article.value;
        var title = decodeURIComponent(url.split('/wiki/')[1] || '');
        return fetchJSON('https://ar.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title), 9000)
          .then(function (sum) { return sum && sum.extract ? String(sum.extract).trim() : null; });
      })
      .then(function (text) {
        if (text && text.length > 40) {
          arStorageSet(imdbId, text);
          return text;
        }
        return null;
      })
      .catch(function () { return null; });
    arCache.set(imdbId, p);
    return p;
  }

  /* Public surface shared with search.js */
  window.RSM = {
    API: API,
    POSTER: POSTER,
    BACKDROP: BACKDROP,
    LOGO: LOGO,
    NOW_YEAR: NOW_YEAR,
    h: h,
    svg: svg,
    ICON: ICON,
    t: t,
    createCard: createCard,
    skeletonCard: skeletonCard,
    ratingBadge: ratingBadge,
    ratingOf: ratingOf,
    ratingNumber: ratingNumber,
    yearOf: yearOf,
    yearNumber: yearNumber,
    genresOf: genresOf,
    typeOf: typeOf,
    idOf: idOf,
    announce: announce,
    getCatalog: getCatalog,
    getMeta: getMeta,
    posterOf: posterOf,
    backdropOf: backdropOf,
    titleOf: titleOf,
    overrideFor: overrideFor,
    isTmdbId: isTmdbId,
    fetchJSON: fetchJSON,
    fold: fold,
    scoreTitle: scoreTitle,
    searchIndex: searchIndex,
    trailerOf: trailerOf,
    youtubeSearchUrl: youtubeSearchUrl,
    index: {
      all: function () { return Array.from(indexMap.values()); },
      size: function () { return indexMap.size; },
      addMany: indexAddMany,
      onChange: onIndexChange,
      deepBuild: deepBuild,
      requestDeep: requestDeep,
      isDone: function () { return stageFast.done && stageDeep.done; }
    },
    setSearchHandler: function (fn) { searchHandler = fn; if (pendingSearch) { var p = pendingSearch; pendingSearch = null; fn(p); } },
    openDetail: openDetail,
    rerender: rerenderAll
  };

  /* ============================================================
     Rows
     ============================================================ */

  var ROWS = {
    home: [
      { key: 'myfilms', kind: 'myfilms' },
      { key: 'newReleases', kind: 'new' },
      { key: 'legendary', kind: 'classics' },
      { key: 'trendingMovies', kind: 'catalog', type: 'movie', catalog: 'top' },
      { key: 'trendingSeries', kind: 'catalog', type: 'series', catalog: 'top' },
      { key: 'topRatedMovies', kind: 'topRated', type: 'movie' },
      { key: 'action', kind: 'catalog', type: 'movie', catalog: 'top/genre=Action' },
      { key: 'comedy', kind: 'catalog', type: 'movie', catalog: 'top/genre=Comedy' },
      { key: 'newSeries', kind: 'new', type: 'series' },
      { key: 'scifi', kind: 'catalog', type: 'movie', catalog: 'top/genre=Sci-Fi' },
      { key: 'drama', kind: 'catalog', type: 'series', catalog: 'top/genre=Drama' },
      { key: 'crime', kind: 'catalog', type: 'series', catalog: 'top/genre=Crime' },
      { key: 'classics90s', kind: 'range', from: 1990, to: 1999 },
      { key: 'horror', kind: 'catalog', type: 'movie', catalog: 'top/genre=Horror' },
      { key: 'animation', kind: 'catalog', type: 'movie', catalog: 'top/genre=Animation' },
      { key: 'thriller', kind: 'catalog', type: 'movie', catalog: 'top/genre=Thriller' },
      { key: 'topRatedSeries', kind: 'topRated', type: 'series' },
      { key: 'romance', kind: 'catalog', type: 'movie', catalog: 'top/genre=Romance' },
      { key: 'documentary', kind: 'catalog', type: 'movie', catalog: 'top/genre=Documentary' },
      { key: 'family', kind: 'catalog', type: 'movie', catalog: 'top/genre=Family' },
      { key: 'mystery', kind: 'catalog', type: 'series', catalog: 'top/genre=Mystery' }
    ],
    movies: [
      { key: 'newReleases', kind: 'new', type: 'movie' },
      { key: 'legendary', kind: 'classics', type: 'movie' },
      { key: 'trendingMovies', kind: 'catalog', type: 'movie', catalog: 'top' },
      { key: 'topRatedMovies', kind: 'topRated', type: 'movie' },
      { key: 'action', kind: 'catalog', type: 'movie', catalog: 'top/genre=Action' },
      { key: 'comedy', kind: 'catalog', type: 'movie', catalog: 'top/genre=Comedy' },
      { key: 'drama', kind: 'catalog', type: 'movie', catalog: 'top/genre=Drama' },
      { key: 'scifi', kind: 'catalog', type: 'movie', catalog: 'top/genre=Sci-Fi' },
      { key: 'thriller', kind: 'catalog', type: 'movie', catalog: 'top/genre=Thriller' },
      { key: 'horror', kind: 'catalog', type: 'movie', catalog: 'top/genre=Horror' },
      { key: 'animation', kind: 'catalog', type: 'movie', catalog: 'top/genre=Animation' },
      { key: 'crime', kind: 'catalog', type: 'movie', catalog: 'top/genre=Crime' },
      { key: 'classics90s', kind: 'range', type: 'movie', from: 1990, to: 1999 },
      { key: 'romance', kind: 'catalog', type: 'movie', catalog: 'top/genre=Romance' },
      { key: 'documentary', kind: 'catalog', type: 'movie', catalog: 'top/genre=Documentary' },
      { key: 'family', kind: 'catalog', type: 'movie', catalog: 'top/genre=Family' },
      { key: 'fantasy', kind: 'catalog', type: 'movie', catalog: 'top/genre=Fantasy' }
    ],
    series: [
      { key: 'newSeries', kind: 'new', type: 'series' },
      { key: 'trendingSeries', kind: 'catalog', type: 'series', catalog: 'top' },
      { key: 'topRatedSeries', kind: 'topRated', type: 'series' },
      { key: 'legendary', kind: 'classics', type: 'series' },
      { key: 'drama', kind: 'catalog', type: 'series', catalog: 'top/genre=Drama' },
      { key: 'comedy', kind: 'catalog', type: 'series', catalog: 'top/genre=Comedy' },
      { key: 'crime', kind: 'catalog', type: 'series', catalog: 'top/genre=Crime' },
      { key: 'scifi', kind: 'catalog', type: 'series', catalog: 'top/genre=Sci-Fi' },
      { key: 'mystery', kind: 'catalog', type: 'series', catalog: 'top/genre=Mystery' },
      { key: 'animation', kind: 'catalog', type: 'series', catalog: 'top/genre=Animation' },
      { key: 'documentary', kind: 'catalog', type: 'series', catalog: 'top/genre=Documentary' },
      { key: 'action', kind: 'catalog', type: 'series', catalog: 'top/genre=Action' }
    ]
  };

  var rowsEl = document.getElementById('rows');

  function indexSelect(def) {
    var types = def.type ? [def.type] : ['movie', 'series'];
    var out = [];
    indexMap.forEach(function (item) {
      if (types.indexOf(item.type) === -1) return;
      if (def.kind === 'new') {
        if (!item.year || item.year < NOW_YEAR - 1) return;
      } else if (def.kind === 'classics') {
        if (!item.rating || item.rating < 7.9) return;
        if (!item.year || item.year > 2000) return;
      } else if (def.kind === 'topRated') {
        if (!item.rating || item.rating < 7.5) return;
      } else if (def.kind === 'range') {
        if (!item.year || item.year < def.from || item.year > def.to) return;
      }
      out.push(item);
    });
    out.sort(function (a, b) {
      if (def.kind === 'new') {
        var ya = a.year || 0;
        var yb = b.year || 0;
        if (yb !== ya) return yb - ya;
        var ra = a.rating || 0;
        var rb = b.rating || 0;
        if (rb !== ra) return rb - ra;
        return (b.popularity || 0) - (a.popularity || 0);
      }
      var r1 = a.rating || 0;
      var r2 = b.rating || 0;
      if (r2 !== r1) return r2 - r1;
      var pop = (b.popularity || 0) - (a.popularity || 0);
      if (pop) return pop;
      return (b.year || 0) - (a.year || 0);
    });
    return out.slice(0, 40);
  }

  function startIndexRow(def, section, scroller) {
    var lastSignature = '';
    var lastPaint = 0;
    var timer = null;

    function paint(force) {
      var list = indexSelect(def);
      var signature = list.length + ':' + (list[0] ? list[0].id : '');
      if (!list.length) {
        if (force) section.hidden = true;
        return;
      }
      if (!force && signature === lastSignature) return;
      lastSignature = signature;
      section.hidden = false;
      scroller.textContent = '';
      var frag = document.createDocumentFragment();
      list.forEach(function (it) { frag.appendChild(createCard(it.raw, it.type)); });
      scroller.appendChild(frag);
    }

    paint(true);
    onIndexChange(function () {
      var now = Date.now();
      if (now - lastPaint > 1200) {
        lastPaint = now;
        paint(false);
      } else if (!timer) {
        timer = setTimeout(function () { timer = null; lastPaint = Date.now(); paint(false); }, 1200);
      }
    });
  }

  function rowLabel(def) {
    var label = t('row.' + def.key);
    return label === 'row.' + def.key ? def.key : label;
  }

  function buildRow(def) {
    if (def.kind === 'myfilms') return buildMyFilmsRow(def);
    var label = rowLabel(def);
    var section = h('section', { class: 'row', 'aria-label': label });
    var scroller = h('div', {
      class: 'row-scroller', tabindex: '0', role: 'group',
      'aria-label': label
    });

    var head = h('div', { class: 'row-head' },
      h('h2', { class: 'row-title', text: label }),
      h('span', { class: 'row-hint', text: def.type === 'series' ? t('card.series') : def.type === 'movie' ? t('card.film') : '' })
    );
    var prev = h('button', {
      class: 'row-arrow row-arrow--prev', type: 'button',
      'aria-label': t('row.scrollLeft', { name: label }),
      onclick: function () { scrollRow(scroller, -1); }
    }, svg(ICON.chevronLeft));
    var next = h('button', {
      class: 'row-arrow row-arrow--next', type: 'button',
      'aria-label': t('row.scrollRight', { name: label }),
      onclick: function () { scrollRow(scroller, 1); }
    }, svg(ICON.chevronRight));

    section.appendChild(head);
    section.appendChild(scroller);
    section.appendChild(prev);
    section.appendChild(next);

    scroller.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); scrollRow(scroller, I.isRTL() ? -1 : 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); scrollRow(scroller, I.isRTL() ? 1 : -1); }
    });

    if (def.kind !== 'catalog') {
      for (var s = 0; s < 6; s++) scroller.appendChild(skeletonCard());
      startIndexRow(def, section, scroller);
      return section;
    }

    for (var k = 0; k < 7; k++) scroller.appendChild(skeletonCard());

    var page = 0;
    var step = 50;
    var loading = false;
    var exhausted = false;
    var seen = {};

    function appendItems(metas, isFirst) {
      var frag = document.createDocumentFragment();
      var count = 0;
      metas.forEach(function (m) {
        var id = idOf(m);
        if (!id || seen[id]) return;
        seen[id] = 1;
        frag.appendChild(createCard(m, def.type, { eager: isFirst && count < 6 }));
        count++;
      });
      scroller.appendChild(frag);
    }

    function loadPage() {
      if (loading || exhausted) return;
      loading = true;
      var catalog = def.catalog + (page === 0 ? '' : '/skip=' + (page * step));
      getCatalog(def.type, catalog).then(function (metas) {
        if (page === 0) {
          scroller.textContent = '';
          if (!metas.length) { section.hidden = true; loading = false; exhausted = true; return; }
        }
        if (!metas.length) exhausted = true;
        if (metas.length) {
          if (page > 0) step = metas.length;
          appendItems(metas, page === 0);
        }
        page++;
        loading = false;
      }).catch(function () {
        loading = false;
        exhausted = true;
        if (page === 0) {
          scroller.textContent = '';
          section.appendChild(h('div', { class: 'state state--row' },
            h('p', null, h('strong', { text: t('state.rowError') + ' ' }), t('state.rowErrorHint')),
            h('button', {
              class: 'btn btn-ghost btn-small', type: 'button',
              onclick: function () {
                var st = section.querySelector('.state');
                if (st) st.remove();
                exhausted = false;
                page = 0;
                for (var j = 0; j < 6; j++) scroller.appendChild(skeletonCard());
                loadPage();
              }
            }, t('state.retry'))
          ));
        }
      });
    }

    var started = false;
    function start() {
      if (started) return;
      started = true;
      loadPage();
    }

    scroller.addEventListener('scroll', function () {
      if (def.catalog !== 'top' || page >= ROW_MAX_PAGES) return;
      var pos = Math.abs(scroller.scrollLeft) + scroller.clientWidth;
      if (pos > scroller.scrollWidth - 900) loadPage();
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { io.disconnect(); start(); }
        });
      }, { rootMargin: '600px 0px' });
      io.observe(section);
    } else {
      start();
    }
    return section;
  }

  function scrollRow(scroller, dir) {
    var amount = Math.max(scroller.clientWidth * 0.8, 240) * (I.isRTL() ? -1 : 1);
    scroller.scrollBy({ left: dir * amount, behavior: REDUCED.matches ? 'auto' : 'smooth' });
  }

  function renderRows(view) {
    rowsEl.hidden = false;
    rowsEl.textContent = '';
    var frag = document.createDocumentFragment();
    (ROWS[view] || ROWS.home).forEach(function (def) { frag.appendChild(buildRow(def)); });
    rowsEl.appendChild(frag);
  }

  /* ============================================================
     Detail modal
     ============================================================ */

  var modal = document.getElementById('detail-modal');
  var panel = document.getElementById('detail-panel');
  var detailContent = document.getElementById('detail-content');
  var closeBtn = document.getElementById('detail-close');
  var lastFocused = null;
  var detailToken = 0;
  var currentDetail = null;

  function openDetail(type, id, opts) {
    opts = opts || {};
    if (!id) return;
    var wasOpen = !modal.hidden;
    if (!wasOpen) lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('is-locked');
    if (!wasOpen) closeBtn.focus();
    currentDetail = { type: type, id: id };
    loadDetail(type, id, !!opts.playTrailer);
  }

  function closeDetail() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('is-locked');
    detailContent.textContent = '';
    currentDetail = null;
    detailToken++;
    if (lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus(); } catch (e) {}
    }
    lastFocused = null;
  }

  function detailSkeleton() {
    detailContent.textContent = '';
    var skel = h('div', { class: 'detail-skeleton' });
    skel.appendChild(h('div', { class: 'skeleton', style: 'height:220px;border-radius:14px' }));
    skel.appendChild(h('div', { class: 'skeleton line', style: 'width:60%' }));
    skel.appendChild(h('div', { class: 'skeleton line', style: 'width:88%' }));
    skel.appendChild(h('div', { class: 'skeleton line', style: 'width:74%' }));
    detailContent.appendChild(skel);
  }

  function detailError(message, hint, retry) {
    detailContent.textContent = '';
    detailContent.appendChild(h('div', { class: 'detail-body' },
      h('div', { class: 'state' },
        h('p', null, h('strong', { text: message }), ' ', hint || ''),
        h('button', { class: 'btn btn-ghost btn-small', type: 'button', onclick: retry }, t('detail.retry'))
      )
    ));
  }

  function loadDetail(type, id, playTrailer) {
    var token = ++detailToken;
    detailSkeleton();
    panel.setAttribute('aria-busy', 'true');

    var base = isTmdbId(id) ? tmdbMeta(id) : getMeta(type, id);
    var extraP = Promise.resolve(null);
    if (tmdbReady() && !isTmdbId(id)) {
      extraP = window.RSMTMDB.byImdb(id).catch(function () { return null; });
    }

    Promise.all([base, extraP]).then(function (both) {
      if (token !== detailToken) return;
      panel.removeAttribute('aria-busy');
      var meta = both[0];
      if (meta && both[1]) meta = mergeTmdb(meta, both[1]);
      if (!meta) {
        detailError(t('detail.notFound'), '', function () { loadDetail(type, id, playTrailer); });
        return;
      }
      renderDetail(meta, type, id, playTrailer);
    }).catch(function () {
      if (token !== detailToken) return;
      panel.removeAttribute('aria-busy');
      detailError(t('detail.error'), t('detail.errorHint'), function () { loadDetail(type, id, playTrailer); });
    });
  }

  function setMetaFor(meta, id, title) {
    document.title = title + ' — RSMFLIX';
    var desc = meta.description ? String(meta.description).slice(0, 180) : '';
    var pairs = [
      ['meta[property="og:title"]', 'content', title + ' — RSMFLIX'],
      ['meta[property="og:description"]', 'content', desc],
      ['meta[property="og:image"]', 'content', backdropOf(meta, 'large')],
      ['meta[property="og:url"]', 'content', location.href],
      ['meta[name="twitter:title"]', 'content', title + ' — RSMFLIX'],
      ['meta[name="twitter:description"]', 'content', desc],
      ['meta[name="twitter:image"]', 'content', backdropOf(meta, 'large')]
    ];
    pairs.forEach(function (pair) {
      var el = document.querySelector(pair[0]);
      if (el && pair[2] !== undefined) el.setAttribute(pair[1], pair[2]);
    });
  }

  function factRow(label, value) {
    return h('div', { class: 'fact' }, h('dt', { text: label }), h('dd', { text: value }));
  }

  function renderDetail(meta, type, id, playTrailer) {
    var ty = typeOf(meta, type);
    var title = titleOf(meta) || t('card.untitled');
    var rating = ratingOf(meta);
    var year = yearOf(meta);
    var genres = genresOf(meta);
    var trailer = trailerOf(meta) || meta.__tmdbTrailer || null;

    setMetaFor(meta, id, title);
    detailContent.textContent = '';

    var hero = h('div', { class: 'detail-hero' });
    var bg = document.createElement('img');
    bg.className = 'backdrop';
    bg.alt = '';
    bg.decoding = 'async';
    bg.addEventListener('load', function () { bg.classList.add('is-loaded'); });
    bg.src = backdropOf(meta, 'large');
    hero.appendChild(bg);

    var head = h('div', { class: 'detail-head' });
    var posterWrap = h('div', { class: 'detail-poster' });
    var poster = document.createElement('img');
    poster.alt = '';
    poster.loading = 'lazy';
    poster.decoding = 'async';
    poster.addEventListener('error', function () {
      poster.remove();
      posterWrap.appendChild(h('div', { class: 'card-fallback', text: initialsOf(title) }));
    });
    poster.src = posterOf(meta, 'large');
    posterWrap.appendChild(poster);
    head.appendChild(posterWrap);

    var heading = h('div', { class: 'detail-heading' });
    var titleEl = h('h2', { id: 'detail-heading', class: 'detail-title', text: title });
    var logo = makeLogo(LOGO(id, 'large'), '', 'detail-logo');
    logo.addEventListener('load', function () { titleEl.classList.add('visually-hidden'); });
    logo.addEventListener('error', function () { logo.remove(); });
    heading.appendChild(logo);
    heading.appendChild(titleEl);

    var badges = h('div', { class: 'detail-badges' });
    joinDots([
      rating
        ? h('span', { class: 'rating' }, svg(ICON.star), h('span', { class: 'num', dir: 'ltr', text: rating }))
        : h('span', { class: 'rating rating--none', text: t('card.noRating') }),
      year ? h('span', { class: 'num', dir: 'ltr', text: year }) : null,
      meta.runtime ? h('span', { class: 'num', dir: 'ltr', text: String(meta.runtime) }) : null,
      h('span', { text: ty === 'series' ? t('card.series') : t('card.film') }),
      meta.status ? h('span', { text: String(meta.status) }) : null
    ]).forEach(function (node) { badges.appendChild(node); });
    heading.appendChild(badges);

    head.appendChild(heading);
    hero.appendChild(head);
    detailContent.appendChild(hero);

    var body = h('div', { class: 'detail-body' });

    var actions = h('div', { class: 'detail-actions' });
    if (trailer) {
      actions.appendChild(h('button', {
        class: 'btn btn-primary', type: 'button',
        onclick: function () { mountTrailer(trailerSlot, trailer, title); }
      }, svg(ICON.play), document.createTextNode(t('detail.playTrailer'))));
    }
    actions.appendChild(h('a', {
      class: 'btn btn-ghost', href: youtubeSearchUrl(title, year), target: '_blank', rel: 'noopener noreferrer'
    }, svg(ICON.external), document.createTextNode(trailer ? t('detail.openOnYouTube') : t('detail.findTrailer'))));
    actions.appendChild(h('button', {
      class: 'btn btn-ghost btn-icon', type: 'button', 'aria-label': t('detail.share'), title: t('detail.share'),
      onclick: function () { copyLink(); }
    }, svg(ICON.link)));
    body.appendChild(actions);

    var trailerSlot = h('div', { class: 'trailer' });
    body.appendChild(trailerSlot);

    var synopsisText = synopsisOf(meta);
    if (synopsisText) {
      var synopsis = h('section', { class: 'detail-section' },
        h('h3', { text: t('detail.synopsis') }),
        h('p', { class: 'detail-synopsis', text: synopsisText })
      );
      body.appendChild(synopsis);
    }

    if (I.isRTL() && !meta.__arSynopsis) {
      var arSlot = h('p', { class: 'detail-synopsis detail-synopsis--ar', hidden: true });
      body.appendChild(arSlot);
      fetchArabicSynopsis(id).then(function (text) {
        if (!text || detailToken === 0) return;
        arSlot.textContent = text;
        arSlot.hidden = false;
      });
    }

    var facts = [];
    if (genres.length) facts.push([t('detail.genres'), genres.map(function (g) { return I.genre(g); }).join(', ')]);
    if (meta.director && meta.director.length) facts.push([t('detail.director'), [].concat(meta.director).join(', ')]);
    if (meta.writer && meta.writer.length) facts.push([t('detail.writer'), [].concat(meta.writer).slice(0, 4).join(', ')]);
    if (meta.country) facts.push([t('detail.country'), [].concat(meta.country).join(', ')]);
    if (meta.released) facts.push([t('detail.released'), String(meta.released).slice(0, 10)]);
    if (meta.awards) facts.push([t('detail.awards'), String(meta.awards)]);

    if (facts.length) {
      var dl = h('dl', { class: 'detail-facts' });
      facts.forEach(function (pair) { dl.appendChild(factRow(pair[0], pair[1])); });
      body.appendChild(h('section', { class: 'detail-section' },
        h('h3', { text: t('detail.details') }), dl));
    }

    if (meta.__providers && meta.__providers.length) {
      var prov = h('div', { class: 'providers' });
      meta.__providers.slice(0, 10).forEach(function (p) {
        var chip = h('span', { class: 'provider' });
        if (p.logo) {
          var logo = document.createElement('img');
          logo.className = 'provider-logo';
          logo.alt = '';
          logo.loading = 'lazy';
          logo.decoding = 'async';
          logo.src = p.logo;
          logo.addEventListener('error', function () { logo.remove(); });
          chip.appendChild(logo);
        }
        chip.appendChild(h('span', { class: 'provider-name', text: p.name }));
        prov.appendChild(chip);
      });
      body.appendChild(h('section', { class: 'detail-section' },
        h('h3', { text: t('detail.where') }), prov,
        h('p', { class: 'trailer-note', text: t('detail.whereNote') })));
    }

    if (meta.cast && meta.cast.length) {
      var cast = h('div', { class: 'cast' });
      meta.cast.slice(0, 12).forEach(function (person) {
        cast.appendChild(h('span', { class: 'cast-chip' },
          h('span', { class: 'cast-avatar', 'aria-hidden': 'true', text: initialsOf(person) }),
          h('span', { class: 'cast-name', text: person })
        ));
      });
      body.appendChild(h('section', { class: 'detail-section' },
        h('h3', { text: t('detail.cast') }), cast));
    }

    if (ty === 'series' && Array.isArray(meta.videos) && meta.videos.length) {
      body.appendChild(buildSeasons(meta.videos));
    }

    detailContent.appendChild(body);

    if (playTrailer) {
      if (trailer) mountTrailer(trailerSlot, trailer, title);
      else trailerSlot.appendChild(noTrailerCard(title, year));
    } else if (!trailer) {
      trailerSlot.appendChild(noTrailerCard(title, year));
    }
  }

  function noTrailerCard(title, year) {
    return h('div', { class: 'trailer-fallback' },
      h('strong', { text: t('detail.noTrailer') }),
      h('span', { text: t('detail.noTrailerBody') }),
      h('a', {
        class: 'btn btn-ghost btn-small', href: youtubeSearchUrl(title, year),
        target: '_blank', rel: 'noopener noreferrer'
      }, svg(ICON.external), document.createTextNode(t('detail.findTrailer')))
    );
  }

  function copyLink() {
    var url = location.href;
    var done = function () { announce(t('detail.share')); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(done);
    } else {
      done();
    }
  }

  function buildSeasons(videos) {
    var bySeason = new Map();
    videos.forEach(function (v) {
      if (!v) return;
      var s = Number(v.season);
      if (!isFinite(s)) return;
      if (!bySeason.has(s)) bySeason.set(s, []);
      bySeason.get(s).push(v);
    });
    var seasons = Array.from(bySeason.keys()).sort(function (a, b) { return a - b; });
    if (!seasons.length) return h('div');

    var section = h('section', { class: 'detail-section', 'aria-label': t('detail.episodes') });
    var bar = h('div', { class: 'season-bar' });
    bar.appendChild(h('h3', { text: t('detail.episodes') }));
    var select = h('select', { class: 'season-select', id: 'season-select', 'aria-label': t('detail.chooseSeason') });
    seasons.forEach(function (s) {
      var eps = bySeason.get(s);
      var countLabel = eps.length === 1 ? t('detail.episodeOne') : t('detail.episodeMany', { n: eps.length });
      select.appendChild(h('option', {
        value: String(s),
        text: (s === 0 ? t('detail.specials') : t('detail.season', { n: s })) + ' (' + countLabel + ')'
      }));
    });
    bar.appendChild(select);
    section.appendChild(bar);

    var list = h('div', { class: 'episodes' });
    section.appendChild(list);

    function paint(s) {
      list.textContent = '';
      var eps = (bySeason.get(s) || []).slice().sort(function (a, b) { return Number(a.number) - Number(b.number); });
      eps.forEach(function (ep) {
        var row = h('article', { class: 'episode' });
        var thumb = h('div', { class: 'episode-thumb' });
        if (ep.thumbnail) {
          var im = document.createElement('img');
          im.loading = 'lazy';
          im.decoding = 'async';
          im.alt = '';
          im.addEventListener('load', function () { im.classList.add('is-loaded'); });
          im.src = ep.thumbnail;
          thumb.appendChild(im);
        }
        row.appendChild(thumb);

        var main = h('div', { class: 'episode-main' });
        var line = h('div', { class: 'episode-title' });
        line.appendChild(h('span', { class: 'episode-num num', dir: 'ltr', text: 'E' + (ep.number || '?') }));
        line.appendChild(document.createTextNode(ep.name || t('card.untitled')));
        var er = ep.rating ? Number(ep.rating) : NaN;
        if (isFinite(er) && er > 0) {
          line.appendChild(h('span', { class: 'episode-rating' }, svg(ICON.star), h('span', { class: 'num', dir: 'ltr', text: er.toFixed(1) })));
        }
        main.appendChild(line);
        if (ep.overview || ep.description) {
          main.appendChild(h('p', { class: 'episode-overview', text: ep.overview || ep.description }));
        }
        var aired = ep.firstAired || ep.released;
        if (aired) main.appendChild(h('p', { class: 'episode-date num', dir: 'ltr', text: String(aired).slice(0, 10) }));
        row.appendChild(main);
        list.appendChild(row);
      });
    }

    var first = seasons.indexOf(1) >= 0 ? 1 : seasons[0];
    select.value = String(first);
    select.addEventListener('change', function () { paint(Number(select.value)); });
    paint(first);
    return section;
  }

  function dismissDetail() {
    if (location.hash.indexOf('#/title/') === 0 || location.hash.indexOf('#/my/') === 0) location.hash = lastListHash || '#/';
    else closeDetail();
  }

  closeBtn.addEventListener('click', dismissDetail);
  modal.addEventListener('mousedown', function (e) {
    if (e.target === modal) dismissDetail();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modal.hidden) {
      e.preventDefault();
      dismissDetail();
      return;
    }
    if (e.key === 'Tab' && !modal.hidden) {
      var focusables = panel.querySelectorAll('a[href], button:not([disabled]), select, iframe, [tabindex]:not([tabindex="-1"])');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ============================================================
     Overrides — edits the owner made from /admin.html

     overrides.json holds one record per title, keyed by IMDb id:
     title, titleAr, description, descriptionAr, poster, hidden.
     They are applied at the data layer so every surface (rows,
     hero, search, detail) shows the same edited title.
     ============================================================ */

  var overrides = { map: {}, loaded: false, promise: null };

  function loadOverrides() {
    if (overrides.promise) return overrides.promise;
    overrides.promise = fetchJSON('overrides.json?v=' + Date.now(), 6000).then(function (data) {
      var list = data && Array.isArray(data.titles) ? data.titles : [];
      list.forEach(function (o) {
        if (o && o.id) overrides.map[String(o.id)] = o;
      });
      overrides.loaded = true;
    }).catch(function () { overrides.loaded = true; });
    return overrides.promise;
  }

  function overrideFor(id) {
    if (!id) return null;
    return overrides.map[String(id)] || null;
  }

  /* A copy carrying the owner's edits, or null when the title is hidden. */
  function applyOverride(meta) {
    if (!meta) return null;
    var ov = overrideFor(idOf(meta));
    if (!ov) return meta;
    if (ov.hidden) return null;
    var out = {};
    Object.keys(meta).forEach(function (k) { out[k] = meta[k]; });
    if (ov.title) out.name = ov.title;
    if (ov.titleAr) out.nameAr = ov.titleAr;
    if (ov.description) out.description = ov.description;
    if (ov.descriptionAr) out.descriptionAr = ov.descriptionAr;
    if (ov.poster) out.posterOverride = ov.poster;
    out.hasOverride = true;
    return out;
  }

  function applyOverrides(list) {
    var out = [];
    (list || []).forEach(function (m) {
      var r = applyOverride(m);
      if (r) out.push(r);
    });
    return out;
  }

  function posterOf(item, size) {
    if (item && item.posterOverride) return item.posterOverride;
    return POSTER(idOf(item), size || 'medium');
  }

  function backdropOf(item, size) {
    if (item && item.backdropOverride) return item.backdropOverride;
    return BACKDROP(idOf(item), size || 'large');
  }

  /* Titles the owner typed in Arabic are used when the site is in Arabic. */
  function titleOf(item) {
    if (!item) return '';
    if (I.lang() === 'ar' && item.nameAr) return item.nameAr;
    return item.name || '';
  }

  function synopsisOf(item) {
    if (!item) return '';
    if (I.lang() === 'ar' && item.descriptionAr) return item.descriptionAr;
    return item.description || '';
  }

  /* ============================================================
     My films — the manifest the owner fills from /admin.html
     ============================================================ */

  var MYFILMS_MANIFEST = 'myfilms.json';
  var myFilms = { films: [], promise: null };

  function absoluteUrl(path) {
    if (!path) return '';
    if (/^(https?:|data:|blob:)/i.test(path)) return path;
    try { return new URL(path, document.baseURI).href; } catch (e) { return path; }
  }

  function normalizeFilms(data) {
    var list = data && Array.isArray(data.films) ? data.films : [];
    var out = [];
    list.forEach(function (f) {
      if (!f || !f.slug || !f.title) return;
      var video = f.video || f.videoUrl || '';
      if (!video) return;
      out.push({
        slug: String(f.slug),
        title: String(f.title),
        titleAr: f.titleAr ? String(f.titleAr) : '',
        year: f.year ? String(f.year) : '',
        description: f.description ? String(f.description) : '',
        descriptionAr: f.descriptionAr ? String(f.descriptionAr) : '',
        poster: absoluteUrl(f.poster || ''),
        video: absoluteUrl(video),
        videoKind: f.videoKind || (f.videoUrl ? 'external' : 'file'),
        added: f.added || ''
      });
    });
    return out;
  }

  function loadMyFilms() {
    if (myFilms.promise) return myFilms.promise;
    myFilms.promise = fetchJSON(MYFILMS_MANIFEST + '?v=' + Date.now(), 9000).then(function (data) {
      myFilms.films = normalizeFilms(data);
      return myFilms.films;
    }).catch(function () {
      myFilms.films = [];
      return myFilms.films;
    });
    return myFilms.promise;
  }

  function findFilm(slug) {
    for (var i = 0; i < myFilms.films.length; i++) {
      if (myFilms.films[i].slug === slug) return myFilms.films[i];
    }
    return null;
  }

  function filmTitle(film) {
    if (I.lang() === 'ar' && film.titleAr) return film.titleAr;
    return film.title;
  }

  function filmDescription(film) {
    if (I.lang() === 'ar' && film.descriptionAr) return film.descriptionAr;
    return film.description || '';
  }

  function createFilmCard(film, opts) {
    opts = opts || {};
    var title = filmTitle(film);
    var card = h('a', { class: 'card', href: '#/my/' + encodeURIComponent(film.slug) });
    var art = h('div', { class: 'card-art' });
    art.appendChild(smartImage(film.poster, title, {
      fallbackClass: 'card-fallback',
      eager: !!opts.eager
    }));
    art.appendChild(h('span', { class: 'card-badge card-badge--play', 'aria-hidden': 'true' }, svg(ICON.play)));
    card.appendChild(art);
    card.appendChild(h('div', { class: 'card-body' },
      h('div', { class: 'card-name', text: title }),
      h('div', { class: 'card-sub' },
        film.year ? h('span', { class: 'num', dir: 'ltr', text: film.year }) : null,
        film.year ? document.createTextNode(' · ') : null,
        document.createTextNode(t('myfilm.badge'))
      )
    ));
    card.setAttribute('aria-label', title + (film.year ? ', ' + film.year : '') + ', ' + t('myfilm.badge'));
    return card;
  }

  function buildMyFilmsRow(def) {
    var label = rowLabel(def);
    var section = h('section', { class: 'row', 'aria-label': label, hidden: true });
    var scroller = h('div', { class: 'row-scroller', tabindex: '0', role: 'group', 'aria-label': label });

    section.appendChild(h('div', { class: 'row-head' },
      h('h2', { class: 'row-title', text: label }),
      h('span', { class: 'row-hint', text: t('myfilm.badge') })
    ));
    section.appendChild(scroller);
    section.appendChild(h('button', {
      class: 'row-arrow row-arrow--prev', type: 'button',
      'aria-label': t('row.scrollLeft', { name: label }),
      onclick: function () { scrollRow(scroller, -1); }
    }, svg(ICON.chevronLeft)));
    section.appendChild(h('button', {
      class: 'row-arrow row-arrow--next', type: 'button',
      'aria-label': t('row.scrollRight', { name: label }),
      onclick: function () { scrollRow(scroller, 1); }
    }, svg(ICON.chevronRight)));

    scroller.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); scrollRow(scroller, I.isRTL() ? -1 : 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); scrollRow(scroller, I.isRTL() ? 1 : -1); }
    });

    function paint() {
      var films = myFilms.films;
      scroller.textContent = '';
      if (!films.length) { section.hidden = true; return; }
      var frag = document.createDocumentFragment();
      films.forEach(function (f, i) { frag.appendChild(createFilmCard(f, { eager: i < 6 })); });
      scroller.appendChild(frag);
      section.hidden = false;
    }

    loadMyFilms().then(paint);
    return section;
  }

  /* ============================================================
     TMDB (optional)

     The key lives in the owner's browser only, so the richer
     layer enriches the site on the device that holds it. With no
     key, nothing here runs and Cinemeta stays the only source.
     ============================================================ */

  function tmdbReady() {
    return !!(window.RSMTMDB && window.RSMTMDB.enabled());
  }

  function isTmdbId(id) { return /^tmdb-(movie|tv)-\d+$/.test(String(id || '')); }

  function tmdbMeta(id) {
    var parts = String(id).split('-');
    if (!tmdbReady()) return Promise.reject(new Error('tmdb-unavailable'));
    return window.RSMTMDB.detail(parts[1], parts[2]).then(function (data) {
      return window.RSMTMDB.toMeta(data, parts[1]);
    });
  }

  /* Merge TMDB facts into a catalogue meta without overwriting what
     the catalogue already knows. */
  function mergeTmdb(meta, extra) {
    if (!extra) return meta;
    var out = {};
    Object.keys(meta).forEach(function (k) { out[k] = meta[k]; });
    if (!out.description && extra.overview) out.description = extra.overview;
    if (I.lang() === 'ar' && extra.overviewAr) { out.description = extra.overviewAr; out.__arSynopsis = true; }
    if ((!out.cast || !out.cast.length) && extra.cast && extra.cast.length) out.cast = extra.cast;
    if ((!out.director || !out.director.length) && extra.director) out.director = extra.director;
    if ((!out.genre || !out.genre.length) && extra.genre) out.genre = extra.genre;
    if (!out.imdbRating && extra.rating) out.imdbRating = extra.rating;
    if (!out.runtime && extra.runtime) out.runtime = extra.runtime;
    if (!trailerOf(out) && extra.trailer) out.__tmdbTrailer = extra.trailer;
    if (!out.posterOverride && extra.poster) out.posterOverride = extra.poster;
    if (!out.backdropOverride && extra.backdrop) out.backdropOverride = extra.backdrop;
    if (extra.providers && extra.providers.length) out.__providers = extra.providers;
    return out;
  }

  /* ============================================================
     My-film detail: the full video, no IMDb rating block
     ============================================================ */

  function embedFor(url) {
    var u = String(url || '');
    var yt = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/);
    if (yt) {
      return {
        kind: 'iframe',
        src: 'https://www.youtube-nocookie.com/embed/' + yt[1] + '?rel=0&modestbranding=1&playsinline=1',
        external: u
      };
    }
    var vm = u.match(/vimeo\.com\/(?:video\/)?(\d{5,12})/);
    if (vm) return { kind: 'iframe', src: 'https://player.vimeo.com/video/' + vm[1] + '?dnt=1', external: u };
    var gd = u.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{10,})/);
    if (gd) return { kind: 'iframe', src: 'https://drive.google.com/file/d/' + gd[1] + '/preview', external: u };
    return { kind: 'video', src: u };
  }

  function setFilmMeta(title, desc, poster) {
    document.title = title + ' — RSMFLIX';
    var pairs = [
      ['meta[property="og:title"]', 'content', title + ' — RSMFLIX'],
      ['meta[property="og:description"]', 'content', String(desc || '').slice(0, 180)],
      ['meta[property="og:image"]', 'content', poster || ''],
      ['meta[property="og:url"]', 'content', location.href],
      ['meta[name="twitter:title"]', 'content', title + ' — RSMFLIX'],
      ['meta[name="twitter:description"]', 'content', String(desc || '').slice(0, 180)],
      ['meta[name="twitter:image"]', 'content', poster || '']
    ];
    pairs.forEach(function (pair) {
      var el = document.querySelector(pair[0]);
      if (el) el.setAttribute(pair[1], pair[2]);
    });
  }

  function openMyFilm(slug, opts) {
    opts = opts || {};
    if (!slug) return;
    var wasOpen = !modal.hidden;
    if (!wasOpen) lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('is-locked');
    if (!wasOpen) closeBtn.focus();
    currentDetail = { type: 'my', id: slug };
    var token = ++detailToken;
    detailSkeleton();
    panel.setAttribute('aria-busy', 'true');
    loadMyFilms().then(function () {
      if (token !== detailToken) return;
      panel.removeAttribute('aria-busy');
      var film = findFilm(slug);
      if (!film) {
        detailError(t('myfilm.notFound'), t('myfilm.notFoundBody'), function () { openMyFilm(slug, opts); });
        return;
      }
      renderMyFilm(film, opts);
    });
  }

  function renderMyFilm(film, opts) {
    var title = filmTitle(film);
    var desc = filmDescription(film);
    setFilmMeta(title, desc, film.poster);
    detailContent.textContent = '';

    var hero = h('div', { class: 'detail-hero detail-hero--poster' });
    if (film.poster) {
      var bg = document.createElement('img');
      bg.className = 'backdrop backdrop--poster';
      bg.alt = '';
      bg.decoding = 'async';
      bg.addEventListener('load', function () { bg.classList.add('is-loaded'); });
      bg.src = film.poster;
      hero.appendChild(bg);
    }

    var head = h('div', { class: 'detail-head' });
    var posterWrap = h('div', { class: 'detail-poster' });
    if (film.poster) {
      var poster = document.createElement('img');
      poster.alt = '';
      poster.decoding = 'async';
      poster.src = film.poster;
      poster.addEventListener('error', function () {
        poster.remove();
        posterWrap.appendChild(h('div', { class: 'card-fallback', text: initialsOf(title) }));
      });
      posterWrap.appendChild(poster);
    } else {
      posterWrap.appendChild(h('div', { class: 'card-fallback', text: initialsOf(title) }));
    }
    head.appendChild(posterWrap);

    var heading = h('div', { class: 'detail-heading' });
    heading.appendChild(h('h2', { id: 'detail-heading', class: 'detail-title', text: title }));
    var badges = h('div', { class: 'detail-badges' });
    joinDots([
      film.year ? h('span', { class: 'num', dir: 'ltr', text: film.year }) : null,
      h('span', { text: t('myfilm.badge') })
    ]).forEach(function (node) { badges.appendChild(node); });
    heading.appendChild(badges);
    head.appendChild(heading);
    hero.appendChild(head);
    detailContent.appendChild(hero);

    var body = h('div', { class: 'detail-body' });

    var playerSlot = h('div', { class: 'player' });
    var embed = embedFor(film.video);
    var videoEl = null;

    if (embed.kind === 'iframe') {
      var frame = h('div', { class: 'trailer-frame' });
      var iframe = document.createElement('iframe');
      iframe.src = embed.src;
      iframe.title = title;
      iframe.loading = 'lazy';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      iframe.setAttribute('allowfullscreen', '');
      iframe.setAttribute('frameborder', '0');
      frame.appendChild(iframe);
      playerSlot.appendChild(frame);
      playerSlot.appendChild(h('p', { class: 'trailer-note' }, t('myfilm.embedNote') + ' ',
        h('a', { href: embed.external, target: '_blank', rel: 'noopener noreferrer' }, t('myfilm.openVideo'))));
    } else {
      var wrap = h('div', { class: 'player-frame' });
      videoEl = document.createElement('video');
      videoEl.className = 'player-video';
      videoEl.controls = true;
      videoEl.preload = 'metadata';
      videoEl.setAttribute('playsinline', '');
      videoEl.setAttribute('webkit-playsinline', '');
      videoEl.playsInline = true;
      if (film.poster) videoEl.setAttribute('poster', film.poster);
      videoEl.src = film.video;
      videoEl.addEventListener('error', function () {
        wrap.textContent = '';
        wrap.appendChild(h('div', { class: 'player-error' },
          h('strong', { text: t('myfilm.playerError') }),
          h('span', { text: t('myfilm.playerErrorBody') }),
          h('a', { class: 'btn btn-ghost btn-small', href: film.video, target: '_blank', rel: 'noopener noreferrer' },
            svg(ICON.external), document.createTextNode(t('myfilm.openVideo')))
        ));
      });
      wrap.appendChild(videoEl);
      playerSlot.appendChild(wrap);
    }

    var actions = h('div', { class: 'detail-actions' });
    actions.appendChild(h('button', {
      class: 'btn btn-primary', type: 'button',
      onclick: function () {
        if (videoEl) {
          try { videoEl.play(); } catch (e) {}
          if (videoEl.requestFullscreen) {
            videoEl.requestFullscreen().catch(function () {});
          } else if (videoEl.webkitEnterFullscreen) {
            videoEl.webkitEnterFullscreen();
          }
        }
        playerSlot.scrollIntoView({ behavior: REDUCED.matches ? 'auto' : 'smooth', block: 'center' });
      }
    }, svg(ICON.play), document.createTextNode(t('myfilm.play'))));

    if (videoEl) {
      actions.appendChild(h('button', {
        class: 'btn btn-ghost', type: 'button',
        onclick: function () {
          if (videoEl.webkitEnterFullscreen) { videoEl.webkitEnterFullscreen(); return; }
          if (videoEl.requestFullscreen) videoEl.requestFullscreen().catch(function () {});
        }
      }, document.createTextNode(t('myfilm.fullscreen'))));
    }

    actions.appendChild(h('button', {
      class: 'btn btn-ghost btn-icon', type: 'button', 'aria-label': t('detail.share'), title: t('detail.share'),
      onclick: function () { copyLink(); }
    }, svg(ICON.link)));
    body.appendChild(actions);
    body.appendChild(playerSlot);

    if (desc) {
      body.appendChild(h('section', { class: 'detail-section' },
        h('h3', { text: t('myfilm.story') }),
        h('p', { class: 'detail-synopsis', text: desc })
      ));
    }

    detailContent.appendChild(body);

    if (opts.play && videoEl) {
      try { videoEl.play(); } catch (e) {}
    }
  }

  /* ============================================================
     Router
     ============================================================ */

  var currentView = null;
  var lastListHash = '#/';
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var resultsEl = document.getElementById('results');
  var notFoundEl = document.getElementById('notfound');
  var searchHandler = null;
  var pendingSearch = null;

  function parseHash() {
    var raw = location.hash || '#/';
    if (raw.charAt(0) === '#') raw = raw.slice(1);
    var qi = raw.indexOf('?');
    var path = qi >= 0 ? raw.slice(0, qi) : raw;
    var qs = qi >= 0 ? raw.slice(qi + 1) : '';
    var params = {};
    qs.split('&').forEach(function (pair) {
      if (!pair) return;
      var eq = pair.indexOf('=');
      var k = eq >= 0 ? pair.slice(0, eq) : pair;
      var v = eq >= 0 ? pair.slice(eq + 1) : '';
      try {
        params[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' '));
      } catch (e) { params[k] = v; }
    });
    var segs = path.split('/').filter(function (s) { return s.length > 0; }).map(function (s) {
      try { return decodeURIComponent(s); } catch (e) { return s; }
    });
    return { segs: segs, params: params };
  }

  function setNav(view) {
    navLinks.forEach(function (a) {
      if (a.getAttribute('data-view') === view) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function showNotFound() {
    heroEl.hidden = true;
    rowsEl.hidden = true;
    resultsEl.hidden = true;
    notFoundEl.hidden = false;
    setNav('');
    document.title = t('state.notFoundTitle') + ' — RSMFLIX';
  }

  function showBrowse(view, force) {
    notFoundEl.hidden = true;
    resultsEl.hidden = true;
    rowsEl.hidden = false;
    if (currentView !== view || force) {
      currentView = view;
      renderHero(view === 'series' ? 'series' : 'movie');
      renderRows(view);
    }
    setNav(view);
    var suffix = view === 'movies' ? ' — ' + t('nav.movies') : view === 'series' ? ' — ' + t('nav.series') : '';
    document.title = 'RSMFLIX' + suffix;
  }

  function route(force) {
    var parsed = parseHash();
    var segs = parsed.segs;
    if (segs[0] === 'my' && segs.length >= 2) {
      if (currentView === null) showBrowse('home');
      notFoundEl.hidden = true;
      openMyFilm(segs[1], { play: parsed.params.play === '1' });
      return;
    }
    if (segs[0] === 'title' && segs.length >= 3) {
      if (currentView === null) showBrowse('home');
      notFoundEl.hidden = true;
      openDetail(segs[1], segs[2], { playTrailer: parsed.params.play === '1' });
      return;
    }
    closeDetail();
    if (segs[0] === 'search') {
      currentView = 'search';
      lastListHash = location.hash;
      heroEl.hidden = true;
      rowsEl.hidden = true;
      notFoundEl.hidden = true;
      resultsEl.hidden = false;
      setNav('search');
      if (searchHandler) searchHandler(parsed.params);
      else pendingSearch = parsed.params;
      return;
    }
    if (segs.length && ['movies', 'series'].indexOf(segs[0]) === -1) {
      showNotFound();
      return;
    }
    var view = segs[0] === 'movies' ? 'movies' : segs[0] === 'series' ? 'series' : 'home';
    lastListHash = location.hash || '#/';
    showBrowse(view, force);
  }

  window.addEventListener('hashchange', function () {
    var wasBrowse = rowsEl.hidden === false;
    route(false);
    if (!wasBrowse || location.hash.indexOf('#/title/') !== 0) {
      try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) { window.scrollTo(0, 0); }
    }
  });

  /* ============================================================
     Language wiring
     ============================================================ */

  function applyStatic() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    var nav = document.getElementById('main-nav');
    if (nav) nav.setAttribute('aria-label', t('nav.browse'));
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      var active = btn.getAttribute('data-lang') === I.lang();
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.toggle('is-active', active);
    });
  }

  function rerenderAll() {
    applyStatic();
    if (currentDetail && !modal.hidden) {
      if (currentDetail.type === 'my') openMyFilm(currentDetail.id, {});
      else loadDetail(currentDetail.type, currentDetail.id, false);
      return;
    }
    currentView = null;
    route(true);
  }

  function wireLanguage() {
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-lang');
        if (next === I.lang()) return;
        I.set(next);
        rerenderAll();
      });
    });
    applyStatic();
  }

  /* ============================================================
     Boot
     ============================================================ */

  var header = document.getElementById('site-header');
  function onScroll() {
    if (window.scrollY > 24) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  document.addEventListener('DOMContentLoaded', function () {
    onScroll();
    wireLanguage();

    var booted = false;
    function boot() {
      if (booted) return;
      booted = true;
      route(false);
      if (!location.hash) {
        try { history.replaceState(null, '', '#/'); } catch (e) {}
      }
      /* Warm the index once the front page is interactive. */
      var start = function () { deepBuild(null); };
      if ('requestIdleCallback' in window) setTimeout(function () { requestIdleCallback(start, { timeout: 2000 }); }, 900);
      else setTimeout(start, 1200);
    }

    /* Overrides are tiny, but the page never waits long for them. */
    setTimeout(boot, 1500);
    loadOverrides().then(boot, boot);
  });

  window.addEventListener('offline', function () { announce(t('state.offline')); });
})();

