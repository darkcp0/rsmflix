/* RSMFLIX — core: data, catalogue index, hero, rows, detail, router */
(function () {
  'use strict';

  var API = 'https://v3-cinemeta.strem.io';
  var POSTER = function (id, size) { return 'https://images.metahub.space/poster/' + size + '/' + id + '/img'; };
  var BACKDROP = function (id, size) { return 'https://images.metahub.space/background/' + size + '/' + id + '/img'; };
  var LOGO = function (id, size) { return 'https://images.metahub.space/logo/' + size + '/' + id + '/img'; };
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ROW_MAX_PAGES = 4;

  /* ============================================================
     Small helpers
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
        else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : v);
      });
    }
    kids.forEach(function (kid) {
      if (Array.isArray(kid)) { kid.forEach(function (k2) { if (k2) node.appendChild(k2); }); return; }
      if (kid === null || kid === undefined || kid === false) return;
      node.appendChild(typeof kid === 'object' ? kid : document.createTextNode(String(kid)));
    });
    return node;
  }

  function svg(paths, cls, viewBox) {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', viewBox || '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    if (cls) s.setAttribute('class', cls);
    paths.forEach(function (d) {
      var p = document.createElementNS(ns, 'path');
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
    chevronRight: ['M9 5l7 7-7 7']
  };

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
    if (item.releaseInfo) return String(item.releaseInfo);
    if (item.year) return String(item.year);
    if (item.released) return String(item.released).slice(0, 4);
    return '';
  }

  function yearNumber(item) {
    var label = yearOf(item);
    var m = String(label).match(/\d{4}/);
    return m ? Number(m[0]) : null;
  }

  function genresOf(item) {
    if (!item) return [];
    var g = item.genre || item.genres || [];
    return Array.isArray(g) ? g.filter(Boolean) : [];
  }

  function trailerIdOf(meta) {
    if (!meta) return null;
    var valid = function (v) { return typeof v === 'string' && /^[A-Za-z0-9_-]{6,20}$/.test(v); };
    var i;
    if (Array.isArray(meta.trailerStreams)) {
      for (i = 0; i < meta.trailerStreams.length; i++) {
        if (meta.trailerStreams[i] && valid(meta.trailerStreams[i].ytId)) return meta.trailerStreams[i].ytId;
      }
    }
    if (Array.isArray(meta.trailers)) {
      for (i = 0; i < meta.trailers.length; i++) {
        if (meta.trailers[i] && valid(meta.trailers[i].source)) return meta.trailers[i].source;
      }
    }
    if (valid(meta.trailer)) return meta.trailer;
    return null;
  }

  function initialsOf(name) {
    var parts = String(name || '?').trim().split(/\s+/).slice(0, 2);
    return parts.map(function (p) { return p.charAt(0).toUpperCase(); }).join('') || '?';
  }

  function typeOf(item, fallback) { return (item && item.type) || fallback || 'movie'; }
  function idOf(item) { return (item && (item.id || item.imdb_id)) || ''; }

  function announce(msg) {
    var region = document.getElementById('live-region');
    if (!region) return;
    region.textContent = '';
    setTimeout(function () { region.textContent = msg; }, 100);
  }

  /* ============================================================
     Metadata source
     ============================================================ */

  var catalogCache = new Map();
  var metaCache = new Map();

  function fetchJSON(url) {
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }

  function getCatalog(type, catalog) {
    var key = type + '/' + catalog;
    if (!catalogCache.has(key)) {
      var p = fetchJSON(API + '/catalog/' + type + '/' + catalog + '.json').then(function (d) {
        var metas = d && Array.isArray(d.metas) ? d.metas : [];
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
        return (d && d.meta) || null;
      });
      metaCache.set(key, p);
      p.catch(function () { metaCache.delete(key); });
    }
    return metaCache.get(key);
  }

  /* ============================================================
     Catalogue index

     Every catalog page the site loads feeds one in-memory index of
     normalised titles. Filtering and counting happen over that index,
     so a filter change is instant and never re-hits the API.

     Providers: a provider is a metadata source that contributes titles
     and may add its own facets. Cinemeta is the only provider today and
     it carries no platform/streaming-service data, so the `platform`
     facet stays declared-but-empty and the UI hides it. Adding a
     provider later means pushing another entry here with its own
     `facets` and normaliser; nothing in the search view changes.
     ============================================================ */

  var PROVIDERS = [
    {
      id: 'cinemeta',
      label: 'IMDb metadata via Cinemeta',
      facets: ['type', 'genre', 'year', 'rating', 'sort'],
      normalise: function (item) {
        var id = idOf(item);
        if (!id) return null;
        return {
          id: id,
          type: typeOf(item, 'movie'),
          name: item.name || '',
          year: yearNumber(item),
          yearLabel: yearOf(item),
          rating: ratingNumber(item),
          genres: genresOf(item),
          popularity: Number(item.popularity) || 0,
          provider: 'cinemeta',
          raw: item
        };
      }
    }
  ];

  var indexMap = new Map();
  var indexListeners = [];
  var indexDirty = false;
  var indexTimer = null;

  function indexAddMany(metas, typeHint) {
    if (!metas || !metas.length) return 0;
    var added = 0;
    for (var i = 0; i < metas.length; i++) {
      var norm = PROVIDERS[0].normalise(metas[i]);
      if (!norm) continue;
      var key = norm.type + ':' + norm.id;
      var existing = indexMap.get(key);
      if (existing) {
        // Keep the richest copy: a later payload may carry a rating or description.
        if (!existing.rating && norm.rating) existing.rating = norm.rating;
        if (!existing.year && norm.year) existing.year = norm.year;
        if ((!existing.genres || !existing.genres.length) && norm.genres.length) existing.genres = norm.genres;
        continue;
      }
      indexMap.set(key, norm);
      added++;
    }
    if (added) notifyIndex();
    return added;
  }

  function notifyIndex() {
    indexDirty = true;
    clearTimeout(indexTimer);
    indexTimer = setTimeout(function () {
      if (!indexDirty) return;
      indexDirty = false;
      indexListeners.forEach(function (fn) { try { fn(indexMap.size); } catch (e) {} });
    }, 180);
  }

  function onIndexChange(fn) {
    indexListeners.push(fn);
    return function () {
      indexListeners = indexListeners.filter(function (f) { return f !== fn; });
    };
  }

  /* Deep index build: pulls year, rating and genre catalogs (with paging)
     so filters have a real catalogue behind them instead of one screen. */
  var deepStarted = false;
  var deepDone = false;

  function deepPlan() {
    var plan = [];
    var movieGenres = ['Action', 'Adventure', 'Comedy', 'Crime', 'Drama', 'Horror', 'Sci-Fi', 'Thriller',
      'Romance', 'Animation', 'Documentary', 'Mystery', 'Family', 'Fantasy'];
    var seriesGenres = ['Drama', 'Comedy', 'Crime', 'Sci-Fi', 'Mystery', 'Animation', 'Documentary', 'Reality'];
    ['movie', 'series'].forEach(function (t) {
      for (var p = 0; p < 16; p++) plan.push({ type: t, catalog: 'top' + (p ? '/skip=' + p * 50 : '') });
      for (var r = 0; r < 3; r++) plan.push({ type: t, catalog: 'imdbRating' + (r ? '/skip=' + r * 50 : '') });
    });
    movieGenres.forEach(function (g) { plan.push({ type: 'movie', catalog: 'top/genre=' + g }); });
    seriesGenres.forEach(function (g) { plan.push({ type: 'series', catalog: 'top/genre=' + g }); });
    return plan;
  }

  function deepBuild(onProgress) {
    if (deepStarted) {
      if (onProgress) onProgress(indexMap.size, deepDone);
      return;
    }
    deepStarted = true;
    var plan = deepPlan();
    var cursor = 0;
    var active = 0;
    var CONCURRENCY = 4;

    function pump() {
      while (active < CONCURRENCY && cursor < plan.length) {
        (function (job) {
          active++;
          getCatalog(job.type, job.catalog).catch(function () {
            return [];
          }).then(function () {
            active--;
            if (onProgress) onProgress(indexMap.size, false);
            pump();
          });
        })(plan[cursor++]);
      }
      if (cursor >= plan.length && active === 0) {
        deepDone = true;
        if (onProgress) onProgress(indexMap.size, true);
      }
    }
    pump();
  }

  /* ============================================================
     Cards
     ============================================================ */

  function smartImage(src, alt, opts) {
    opts = opts || {};
    var wrap = h('div', { class: 'art-wrap' });
    var img = document.createElement('img');
    img.loading = opts.eager ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.alt = '';
    img.addEventListener('load', function () {
      img.classList.add('is-loaded');
      wrap.classList.add('art-ready');
    });
    img.addEventListener('error', function () {
      img.remove();
      wrap.classList.add('art-ready');
      wrap.appendChild(h('div', { class: opts.fallbackClass || 'card-fallback', text: initialsOf(alt) }));
    });
    img.src = src;
    wrap.appendChild(img);
    return wrap;
  }

  function ratingBadge(item) {
    var r = ratingOf(item);
    if (r) return h('span', { class: 'card-badge' }, svg(ICON.star), document.createTextNode(r));
    return h('span', {
      class: 'card-badge card-badge--none',
      title: 'No rating yet',
      'aria-label': 'No rating yet'
    }, 'NR');
  }

  function createCard(item, type, opts) {
    opts = opts || {};
    var id = idOf(item);
    var t = typeOf(item, type);
    var year = yearOf(item);
    var card = h('a', { class: 'card', href: '#/title/' + t + '/' + id });

    var art = h('div', { class: 'card-art' });
    art.appendChild(smartImage(POSTER(id, 'medium'), item.name || '', { fallbackClass: 'card-fallback', eager: !!opts.eager }));
    art.appendChild(ratingBadge(item));
    card.appendChild(art);

    var sub = [];
    if (year) sub.push(year);
    sub.push(t === 'series' ? 'Series' : 'Film');

    card.appendChild(h('div', { class: 'card-body' },
      h('div', { class: 'card-name', text: item.name || 'Untitled' }),
      h('div', { class: 'card-sub', text: sub.join(' · ') })
    ));
    card.setAttribute('aria-label', (item.name || 'Untitled') + (year ? ', ' + year : '') + (t === 'series' ? ', series' : ', film'));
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

  function makeLogo(src, alt, cls) {
    var img = document.createElement('img');
    img.className = cls;
    img.alt = alt || '';
    img.decoding = 'async';
    img.src = src;
    return img;
  }

  var heroEl = document.getElementById('hero');
  var heroToken = 0;

  function renderHero(type) {
    var token = ++heroToken;
    heroEl.hidden = false;
    heroEl.classList.add('is-loading');
    heroEl.setAttribute('aria-busy', 'true');
    heroEl.textContent = '';

    getCatalog(type, 'top').then(function (metas) {
      if (token !== heroToken) return;
      heroEl.classList.remove('is-loading');
      heroEl.removeAttribute('aria-busy');
      var pick = null;
      for (var i = 0; i < metas.length && i < 10; i++) {
        var m = metas[i];
        if (m && m.name && m.description) { pick = m; if (m.logo && m.background) break; }
      }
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
    var t = typeOf(item, type);
    var rating = ratingOf(item);
    var year = yearOf(item);
    var genres = genresOf(item).slice(0, 3);
    var title = item.name || 'Untitled';

    heroEl.textContent = '';

    var media = h('div', { class: 'hero-media' });
    var bg = document.createElement('img');
    bg.alt = '';
    bg.decoding = 'async';
    bg.addEventListener('load', function () { bg.classList.add('is-loaded'); });
    bg.src = BACKDROP(id, 'large');
    media.appendChild(bg);
    heroEl.appendChild(media);

    var content = h('div', { class: 'hero-content' });

    var logo = makeLogo(LOGO(id, 'large'), title, 'hero-logo');
    logo.addEventListener('error', function () {
      logo.remove();
      content.insertBefore(h('h1', { class: 'hero-title', text: title }), content.firstChild);
    });
    content.appendChild(logo);

    var metaRow = h('div', { class: 'hero-meta' });
    if (rating) metaRow.appendChild(h('span', { class: 'rating' }, svg(ICON.star), document.createTextNode(rating)));
    else metaRow.appendChild(h('span', { class: 'rating rating--none', text: 'No rating yet' }));
    if (year) metaRow.appendChild(h('span', { text: year }));
    if (item.runtime) {
      metaRow.appendChild(h('span', { class: 'dot' }));
      metaRow.appendChild(h('span', { text: String(item.runtime) }));
    }
    if (genres.length) {
      metaRow.appendChild(h('span', { class: 'dot' }));
      metaRow.appendChild(h('span', { text: genres.join(' · ') }));
    }
    metaRow.appendChild(h('span', { class: 'dot' }));
    metaRow.appendChild(h('span', { text: t === 'series' ? 'Series' : 'Film' }));
    content.appendChild(metaRow);

    if (item.description) content.appendChild(h('p', { class: 'hero-synopsis', text: item.description }));

    var actions = h('div', { class: 'hero-actions' });
    actions.appendChild(h('button', {
      class: 'btn btn-primary', type: 'button',
      onclick: function () { openDetail(t, id, { playTrailer: true }); }
    }, svg(ICON.play), document.createTextNode('Play trailer')));
    actions.appendChild(h('button', {
      class: 'btn btn-ghost', type: 'button',
      onclick: function () { openDetail(t, id); }
    }, svg(ICON.info), document.createTextNode('More info')));
    content.appendChild(actions);

    heroEl.appendChild(content);
  }

  /* ============================================================
     Rows
     ============================================================ */

  var ROWS = {
    home: [
      { title: 'Trending movies', type: 'movie', catalog: 'top' },
      { title: 'Trending series', type: 'series', catalog: 'top' },
      { title: 'Top rated movies', type: 'movie', catalog: 'imdbRating' },
      { title: 'Action & adventure', type: 'movie', catalog: 'top/genre=Action' },
      { title: 'Comedy', type: 'movie', catalog: 'top/genre=Comedy' },
      { title: 'Sci-Fi', type: 'movie', catalog: 'top/genre=Sci-Fi' },
      { title: 'Drama series', type: 'series', catalog: 'top/genre=Drama' },
      { title: 'Crime series', type: 'series', catalog: 'top/genre=Crime' },
      { title: 'Horror', type: 'movie', catalog: 'top/genre=Horror' },
      { title: 'Animation', type: 'movie', catalog: 'top/genre=Animation' },
      { title: 'Romance', type: 'movie', catalog: 'top/genre=Romance' },
      { title: 'Top rated series', type: 'series', catalog: 'imdbRating' },
      { title: 'Mystery series', type: 'series', catalog: 'top/genre=Mystery' },
      { title: 'Thriller', type: 'movie', catalog: 'top/genre=Thriller' },
      { title: 'New releases', type: 'movie', index: { fromYear: 2026 } }
    ],
    movies: [
      { title: 'Trending movies', type: 'movie', catalog: 'top' },
      { title: 'Top rated', type: 'movie', catalog: 'imdbRating' },
      { title: 'Action & adventure', type: 'movie', catalog: 'top/genre=Action' },
      { title: 'Comedy', type: 'movie', catalog: 'top/genre=Comedy' },
      { title: 'Drama', type: 'movie', catalog: 'top/genre=Drama' },
      { title: 'Sci-Fi', type: 'movie', catalog: 'top/genre=Sci-Fi' },
      { title: 'Horror', type: 'movie', catalog: 'top/genre=Horror' },
      { title: 'Animation', type: 'movie', catalog: 'top/genre=Animation' },
      { title: 'Romance', type: 'movie', catalog: 'top/genre=Romance' },
      { title: 'Thriller', type: 'movie', catalog: 'top/genre=Thriller' },
      { title: 'Crime', type: 'movie', catalog: 'top/genre=Crime' },
      { title: 'Documentary', type: 'movie', catalog: 'top/genre=Documentary' },
      { title: 'New releases', type: 'movie', index: { fromYear: 2026 } },
      { title: 'New in 2025', type: 'movie', index: { fromYear: 2025, toYear: 2025 } }
    ],
    series: [
      { title: 'Trending series', type: 'series', catalog: 'top' },
      { title: 'Top rated', type: 'series', catalog: 'imdbRating' },
      { title: 'Drama', type: 'series', catalog: 'top/genre=Drama' },
      { title: 'Comedy', type: 'series', catalog: 'top/genre=Comedy' },
      { title: 'Crime', type: 'series', catalog: 'top/genre=Crime' },
      { title: 'Sci-Fi', type: 'series', catalog: 'top/genre=Sci-Fi' },
      { title: 'Mystery', type: 'series', catalog: 'top/genre=Mystery' },
      { title: 'Animation', type: 'series', catalog: 'top/genre=Animation' },
      { title: 'Documentary', type: 'series', catalog: 'top/genre=Documentary' },
      { title: 'New series', type: 'series', index: { fromYear: 2025 } }
    ]
  };

  var rowsEl = document.getElementById('rows');

  /* Rows built from the local catalogue index (year filters have no API
     equivalent: Cinemeta's catalogs cannot filter by year). */
  function startIndexRow(def, section, scroller) {
    var lastCount = -1;
    var lastPaint = 0;
    var timer = null;

    function select() {
      var from = def.index.fromYear || 0;
      var to = def.index.toYear || 9999;
      var list = [];
      indexMap.forEach(function (item) {
        if (item.type !== def.type) return;
        if (!item.year || item.year < from || item.year > to) return;
        list.push(item);
      });
      list.sort(function (a, b) {
        if (b.year !== a.year) return b.year - a.year;
        var ra = a.rating === null ? -1 : a.rating;
        var rb = b.rating === null ? -1 : b.rating;
        if (rb !== ra) return rb - ra;
        return b.popularity - a.popularity;
      });
      return list.slice(0, 40);
    }

    function paint(force) {
      var list = select();
      if (!list.length) { section.hidden = true; return; }
      if (!force && list.length === lastCount) return;
      lastCount = list.length;
      section.hidden = false;
      scroller.textContent = '';
      var frag = document.createDocumentFragment();
      list.forEach(function (it) { frag.appendChild(createCard(it.raw, it.type)); });
      scroller.appendChild(frag);
    }

    paint(true);
    onIndexChange(function () {
      var now = Date.now();
      if (now - lastPaint > 1400) {
        lastPaint = now;
        paint(false);
      } else if (!timer) {
        timer = setTimeout(function () { timer = null; lastPaint = Date.now(); paint(false); }, 1400);
      }
    });
  }

  function buildRow(def) {
    var section = h('section', { class: 'row', 'aria-label': def.title });
    var scroller = h('div', { class: 'row-scroller', tabindex: '0', role: 'group', 'aria-label': def.title + ' carousel' });

    var head = h('div', { class: 'row-head' },
      h('h2', { class: 'row-title', text: def.title }),
      h('span', { class: 'row-hint', text: def.type === 'series' ? 'Series' : 'Films' })
    );
    var prev = h('button', {
      class: 'row-arrow row-arrow--prev', type: 'button', 'aria-label': 'Scroll ' + def.title + ' left',
      onclick: function () { scrollRow(scroller, -1); }
    }, svg(ICON.chevronLeft));
    var next = h('button', {
      class: 'row-arrow row-arrow--next', type: 'button', 'aria-label': 'Scroll ' + def.title + ' right',
      onclick: function () { scrollRow(scroller, 1); }
    }, svg(ICON.chevronRight));

    section.appendChild(head);
    section.appendChild(scroller);
    section.appendChild(prev);
    section.appendChild(next);

    for (var i = 0; i < 7; i++) scroller.appendChild(skeletonCard());

    if (def.index) {
      startIndexRow(def, section, scroller);
      return section;
    }

    var page = 0;
    var step = 100;
    var loading = false;
    var exhausted = false;
    var seen = {};
    var started = false;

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
      return count;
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
        if (metas.length) { step = metas.length; appendItems(metas, page === 0); }
        page++;
        loading = false;
      }).catch(function () {
        loading = false;
        exhausted = true;
        if (page === 0) {
          scroller.textContent = '';
          section.appendChild(h('div', { class: 'state' },
            h('p', null, h('strong', { text: 'This row did not load. ' }), 'Check your connection and try again.'),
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
            }, 'Retry')
          ));
        }
      });
    }

    function start() {
      if (started) return;
      started = true;
      loadPage();
    }

    scroller.addEventListener('scroll', function () {
      if (page >= ROW_MAX_PAGES) return;
      if (scroller.scrollLeft + scroller.clientWidth > scroller.scrollWidth - 900) loadPage();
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
    var amount = Math.max(scroller.clientWidth * 0.8, 240);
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

  function openDetail(type, id, opts) {
    opts = opts || {};
    if (!id) return;
    var wasOpen = !modal.hidden;
    if (!wasOpen) lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('is-locked');
    if (!wasOpen) closeBtn.focus();
    loadDetail(type, id, !!opts.playTrailer);
  }

  function closeDetail() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('is-locked');
    detailContent.textContent = '';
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

  function detailError(message, retry) {
    detailContent.textContent = '';
    detailContent.appendChild(h('div', { class: 'detail-body' },
      h('p', { class: 'detail-synopsis', text: message }),
      h('button', { class: 'btn btn-ghost btn-small', type: 'button', onclick: retry }, 'Try again')
    ));
  }

  function loadDetail(type, id, playTrailer) {
    var token = ++detailToken;
    detailSkeleton();
    panel.setAttribute('aria-busy', 'true');

    getMeta(type, id).then(function (meta) {
      if (token !== detailToken) return;
      panel.removeAttribute('aria-busy');
      if (!meta) {
        detailError('We could not load this title right now.', function () { loadDetail(type, id, playTrailer); });
        return;
      }
      renderDetail(meta, type, id, playTrailer);
    }).catch(function () {
      if (token !== detailToken) return;
      panel.removeAttribute('aria-busy');
      detailError('We could not load this title. Check your connection and try again.', function () {
        loadDetail(type, id, playTrailer);
      });
    });
  }

  function renderDetail(meta, type, id, playTrailer) {
    var t = typeOf(meta, type);
    var title = meta.name || 'Untitled';
    var rating = ratingOf(meta);
    var year = yearOf(meta);
    var genres = genresOf(meta);
    var trailer = trailerIdOf(meta);

    detailContent.textContent = '';

    var hero = h('div', { class: 'detail-hero' });
    var bg = document.createElement('img');
    bg.className = 'backdrop';
    bg.alt = '';
    bg.decoding = 'async';
    bg.addEventListener('load', function () { bg.classList.add('is-loaded'); });
    bg.src = BACKDROP(id, 'large');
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
    poster.src = POSTER(id, 'large');
    posterWrap.appendChild(poster);
    head.appendChild(posterWrap);

    var heading = h('div', { class: 'detail-heading' });
    var titleEl = h('h2', { id: 'detail-heading', class: 'visually-hidden', text: title });
    var logo = makeLogo(LOGO(id, 'large'), '', 'detail-logo');
    logo.addEventListener('error', function () {
      logo.remove();
      titleEl.className = '';
    });
    heading.appendChild(logo);
    heading.appendChild(titleEl);

    var badges = h('div', { class: 'detail-badges' });
    if (rating) badges.appendChild(h('span', { class: 'rating' }, svg(ICON.star), document.createTextNode(rating)));
    else badges.appendChild(h('span', { class: 'rating rating--none', text: 'No rating yet' }));
    if (year) badges.appendChild(h('span', { text: year }));
    if (meta.runtime) { badges.appendChild(h('span', { class: 'dot' })); badges.appendChild(h('span', { text: String(meta.runtime) })); }
    badges.appendChild(h('span', { class: 'dot' }));
    badges.appendChild(h('span', { text: t === 'series' ? 'Series' : 'Film' }));
    if (meta.status) { badges.appendChild(h('span', { class: 'dot' })); badges.appendChild(h('span', { text: String(meta.status) })); }
    heading.appendChild(badges);

    head.appendChild(heading);
    hero.appendChild(head);
    detailContent.appendChild(hero);

    var body = h('div', { class: 'detail-body' });

    var actions = h('div', { class: 'detail-actions' });
    var trailerSlot = h('div', { class: 'trailer' });
    if (trailer) {
      actions.appendChild(h('button', {
        class: 'btn btn-primary', type: 'button',
        onclick: function () { mountTrailer(trailerSlot, trailer, title); }
      }, svg(ICON.play), document.createTextNode('Play trailer')));
    }
    body.appendChild(actions);

    if (meta.description) {
      body.appendChild(h('section', { class: 'detail-section' },
        h('h3', { text: 'Synopsis' }),
        h('p', { class: 'detail-synopsis', text: meta.description })
      ));
    }

    if (trailer) {
      body.appendChild(trailerSlot);
      if (playTrailer) mountTrailer(trailerSlot, trailer, title);
    } else {
      trailerSlot.appendChild(h('div', { class: 'trailer-fallback' },
        h('strong', { text: 'No trailer available' }),
        h('span', { text: 'There is no trailer for this title in the catalogue yet.' })
      ));
      body.appendChild(trailerSlot);
    }

    var facts = [];
    if (genres.length) facts.push(['Genres', genres.join(', ')]);
    if (meta.director && meta.director.length) facts.push(['Director', [].concat(meta.director).join(', ')]);
    if (meta.writer && meta.writer.length) facts.push(['Writer', [].concat(meta.writer).slice(0, 4).join(', ')]);
    if (meta.cast && meta.cast.length) facts.push(['Cast', meta.cast.slice(0, 10).join(', ')]);
    if (meta.country) facts.push(['Country', [].concat(meta.country).join(', ')]);
    if (meta.awards) facts.push(['Awards', String(meta.awards)]);

    if (facts.length) {
      var dl = h('dl', { class: 'detail-facts' });
      facts.forEach(function (pair) {
        dl.appendChild(h('div', null, h('dt', { text: pair[0] }), h('dd', { text: pair[1] })));
      });
      body.appendChild(h('section', { class: 'detail-section' }, h('h3', { text: 'Details' }), dl));
    }

    if (t === 'series' && Array.isArray(meta.videos) && meta.videos.length) {
      body.appendChild(buildSeasons(meta.videos));
    }

    detailContent.appendChild(body);
  }

  function mountTrailer(slot, ytId, title) {
    slot.textContent = '';
    var frame = h('div', { class: 'trailer-frame' });
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube.com/embed/' + ytId + '?autoplay=1&rel=0&modestbranding=1';
    iframe.title = 'Trailer for ' + title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.appendChild(iframe);
    slot.appendChild(frame);
    slot.appendChild(h('p', { class: 'trailer-note' },
      'Trailer may not be available in every region. ',
      h('a', { href: 'https://www.youtube.com/watch?v=' + ytId, target: '_blank', rel: 'noopener noreferrer' }, 'Open on YouTube')
    ));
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

    var section = h('section', { class: 'detail-section', 'aria-label': 'Episodes' });
    var bar = h('div', { class: 'season-bar' });
    bar.appendChild(h('h3', { text: 'Episodes' }));
    var select = h('select', { class: 'season-select', id: 'season-select', 'aria-label': 'Choose a season' });
    seasons.forEach(function (s) {
      var eps = bySeason.get(s);
      select.appendChild(h('option', {
        value: String(s),
        text: (s === 0 ? 'Specials' : 'Season ' + s) + ' (' + eps.length + (eps.length === 1 ? ' episode' : ' episodes') + ')'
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
        line.appendChild(h('span', { class: 'episode-num', text: 'E' + (ep.number || '?') }));
        line.appendChild(document.createTextNode(ep.name || 'Untitled episode'));
        var er = ep.rating ? Number(ep.rating) : NaN;
        if (isFinite(er) && er > 0) line.appendChild(h('span', { class: 'episode-rating', text: '★ ' + er.toFixed(1) }));
        main.appendChild(line);
        if (ep.overview || ep.description) {
          main.appendChild(h('p', { class: 'episode-overview', text: ep.overview || ep.description }));
        }
        var aired = ep.firstAired || ep.released;
        if (aired) main.appendChild(h('p', { class: 'episode-date', text: String(aired).slice(0, 10) }));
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
    if (location.hash.indexOf('#/title/') === 0) location.hash = lastListHash || '#/';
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
     Router
     ============================================================ */

  var currentView = null;
  var lastListHash = '#/';
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var resultsEl = document.getElementById('results');
  var rowsWrap = document.getElementById('rows');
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
      } catch (e) {
        params[k] = v;
      }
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

  function showBrowse(view) {
    resultsEl.hidden = true;
    rowsWrap.hidden = false;
    if (currentView !== view) {
      currentView = view;
      renderHero(view === 'series' ? 'series' : 'movie');
      renderRows(view);
    }
    setNav(view);
    document.title = view === 'movies' ? 'Movies — RSMFLIX' : view === 'series' ? 'Series — RSMFLIX' : 'RSMFLIX — Movies & Series';
  }

  function route() {
    var parsed = parseHash();
    var segs = parsed.segs;
    if (segs[0] === 'title' && segs.length >= 3) {
      if (currentView === null) showBrowse('home');
      openDetail(segs[1], segs[2]);
      return;
    }
    closeDetail();
    if (segs[0] === 'search') {
      currentView = 'search';
      lastListHash = location.hash;
      heroEl.hidden = true;
      rowsWrap.hidden = true;
      resultsEl.hidden = false;
      setNav('search');
      if (searchHandler) searchHandler(parsed.params);
      else pendingSearch = parsed.params;
      return;
    }
    var view = segs[0] === 'movies' ? 'movies' : segs[0] === 'series' ? 'series' : 'home';
    lastListHash = location.hash || '#/';
    showBrowse(view);
  }

  function setSearchHandler(fn) {
    searchHandler = fn;
    if (pendingSearch) {
      var params = pendingSearch;
      pendingSearch = null;
      fn(params);
    }
  }

  window.addEventListener('hashchange', route);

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
    route();
    if (!location.hash) location.replace('#/');
  });

  window.addEventListener('offline', function () {
    announce('You are offline. Some rows may not load.');
  });

  /* Public surface used by search.js */
  window.RSM = {
    API: API,
    POSTER: POSTER,
    h: h,
    svg: svg,
    ICON: ICON,
    createCard: createCard,
    skeletonCard: skeletonCard,
    ratingOf: ratingOf,
    yearOf: yearOf,
    genresOf: genresOf,
    typeOf: typeOf,
    idOf: idOf,
    announce: announce,
    getCatalog: getCatalog,
    getMeta: getMeta,
    index: {
      all: function () { return Array.from(indexMap.values()); },
      size: function () { return indexMap.size; },
      addMany: indexAddMany,
      onChange: onIndexChange
    },
    deepBuild: deepBuild,
    providers: PROVIDERS,
    setSearchHandler: setSearchHandler
  };
})();
