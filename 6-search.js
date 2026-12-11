/* RSMFLIX — search: ranking, catalogue filters, Wikipedia fallback */
(function () {
  'use strict';

  var R = window.RSM;
  var I = window.RSMi18n;
  var t = function (k, v) { return I.t(k, v); };
  if (!R) return;

  var PAGE_SIZE = 60;
  var GENRE_BASE = ['Action', 'Adventure', 'Animation', 'Biography', 'Comedy', 'Crime', 'Documentary',
    'Drama', 'Family', 'Fantasy', 'History', 'Horror', 'Music', 'Mystery', 'Romance', 'Sci-Fi',
    'Sport', 'Thriller', 'War', 'Western'];

  var ui = {
    results: document.getElementById('results'),
    grid: document.getElementById('results-grid'),
    title: document.getElementById('results-title'),
    count: document.getElementById('results-count'),
    state: document.getElementById('results-state'),
    foot: document.getElementById('results-foot'),
    loadMore: document.getElementById('load-more'),
    filters: document.getElementById('filters'),
    fields: document.getElementById('filters-fields'),
    toggle: document.getElementById('filters-toggle'),
    badge: document.getElementById('filter-badge'),
    clear: document.getElementById('filters-clear'),
    chips: document.getElementById('active-filters'),
    status: document.getElementById('index-status'),
    form: document.getElementById('search-form'),
    input: document.getElementById('search-input'),
    clearInput: document.getElementById('search-clear')
  };

  var filters = { q: '', type: '', genre: '', from: '', to: '', rating: '', sort: 'relevance' };
  var matches = [];
  var rendered = 0;
  var mounted = false;
  var indexDone = false;
  var searchTimer = null;
  var inputTimer = null;
  var repaintTimer = null;
  var lastQuery = '';
  var lastCatalogQuery = '';
  var lastWikiQuery = '';
  var apiResults = [];
  var wikiResults = [];
  var tmdbResults = [];
  var lastTmdbQuery = '';
  var apiLoading = false;
  var wikiLoading = false;
  var apiFailed = false;

  /* ---------------- helpers ---------------- */

  function fmt(n) { return I.num(n); }

  function parseIntOrNull(v) {
    var n = parseInt(v, 10);
    return isFinite(n) ? n : null;
  }

  function hasArabic(str) { return /[\u0600-\u06FF]/.test(str || ''); }

  function genreOptions() {
    var seen = {};
    GENRE_BASE.forEach(function (g) { seen[g] = true; });
    R.index.all().forEach(function (item) {
      (item.genres || []).forEach(function (g) { if (g) seen[g] = true; });
    });
    return Object.keys(seen).sort(function (a, b) { return a.localeCompare(b); });
  }

  /* ---------------- result model ---------------- */

  function toResult(meta, type, source) {
    var id = R.idOf(meta);
    if (!id) return null;
    return {
      id: id,
      type: R.typeOf(meta, type),
      name: meta.name || '',
      year: R.yearNumber(meta),
      rating: R.ratingNumber(meta),
      popularity: Number(meta.popularity) || 0,
      genres: R.genresOf(meta),
      raw: meta,
      source: source || 'catalogue'
    };
  }

  function mergeResults(query) {
    var q = String(query || '').trim();
    var map = new Map();

    function add(res, sourceRank) {
      if (!res) return;
      var key = res.type + ':' + res.id;
      var existing = map.get(key);
      var score = q ? R.scoreTitle(res.name, q) : 0;
      /* Wikipedia matches arrive by article relation, not by title text,
         so they keep a floor score and rank below textual matches. */
      if (sourceRank === 2 && q && !score) score = 180;
      var entry = {
        res: res,
        score: score,
        sourceRank: sourceRank
      };
      if (!existing) { map.set(key, entry); return; }
      /* Keep the best score; prefer the richer catalogue record. */
      if (score > existing.score) existing.score = score;
      if (sourceRank < existing.sourceRank) existing.sourceRank = sourceRank;
      if (!existing.res.raw.poster && res.raw.poster) existing.res.raw.poster = res.raw.poster;
      if (!existing.res.rating && res.rating) existing.res.rating = res.rating;
    }

    if (q) {
      R.searchIndex(q, 200).forEach(function (hit) { add(toResult(hit.item.raw, hit.item.type, 'catalogue'), 0); });
      apiResults.forEach(function (res) { add(res, 1); });
      tmdbResults.forEach(function (res) { add(res, 1); });
      wikiResults.forEach(function (res) { add(res, 2); });
    } else {
      R.index.all().forEach(function (item) { add(toResult(item.raw, item.type, 'catalogue'), 0); });
    }

    var out = [];
    map.forEach(function (entry) {
      var res = entry.res;
      if (q && !entry.score) return;
      out.push({ res: res, score: entry.score, source: res.source });
    });
    return out;
  }

  function matchesFilters(res) {
    if (filters.type && res.type !== filters.type) return false;
    if (filters.genre && (res.genres || []).indexOf(filters.genre) === -1) return false;
    var from = parseIntOrNull(filters.from);
    var to = parseIntOrNull(filters.to);
    if (from !== null || to !== null) {
      if (!res.year) return false;
      if (from !== null && res.year < from) return false;
      if (to !== null && res.year > to) return false;
    }
    var minRating = parseFloat(filters.rating);
    if (isFinite(minRating) && minRating > 0) {
      if (res.rating === null || res.rating < minRating) return false;
    }
    return true;
  }

  function sortResults(list) {
    var sort = filters.sort || 'relevance';
    var copy = list.slice();
    copy.sort(function (a, b) {
      var A = a.res;
      var B = b.res;
      if (sort === 'rating') {
        var ra = A.rating === null ? -1 : A.rating;
        var rb = B.rating === null ? -1 : B.rating;
        if (rb !== ra) return rb - ra;
        return (B.popularity || 0) - (A.popularity || 0);
      }
      if (sort === 'newest' || sort === 'oldest') {
        var ya = A.year === null ? -1 : A.year;
        var yb = B.year === null ? -1 : B.year;
        if (ya !== yb) return sort === 'newest' ? yb - ya : ya - yb;
        var r2a = A.rating === null ? -1 : A.rating;
        var r2b = B.rating === null ? -1 : B.rating;
        return r2b - r2a;
      }
      if (sort === 'name') return A.name.localeCompare(B.name, I.lang());
      if (b.score !== a.score) return b.score - a.score;
      if (a.sourceRank !== b.sourceRank) return a.sourceRank - b.sourceRank;
      var r3a = A.rating === null ? -1 : A.rating;
      var r3b = B.rating === null ? -1 : B.rating;
      if (r3b !== r3a) return r3b - r3a;
      return (B.popularity || 0) - (A.popularity || 0);
    });
    return copy;
  }

  function compute() {
    var merged = mergeResults(filters.q).filter(function (entry) { return matchesFilters(entry.res); });
    return sortResults(merged);
  }

  /* ---------------- rendering ---------------- */

  function activeFilterCount() {
    var n = 0;
    ['type', 'genre', 'from', 'to', 'rating'].forEach(function (k) { if (filters[k]) n++; });
    if (filters.sort && filters.sort !== 'relevance') n++;
    return n;
  }

  function renderChips() {
    ui.chips.textContent = '';
    var chips = [];
    if (filters.type) chips.push(['type', filters.type === 'series' ? t('search.typeSeries') : t('search.typeMovie')]);
    if (filters.genre) chips.push(['genre', I.genre(filters.genre)]);
    if (filters.from && filters.to) chips.push(['year', filters.from + ' - ' + filters.to]);
    else if (filters.from) chips.push(['from', t('search.from') + ' ' + filters.from]);
    else if (filters.to) chips.push(['to', t('search.to') + ' ' + filters.to]);
    if (filters.rating) chips.push(['rating', t('search.ratingPlus', { n: filters.rating })]);
    if (filters.sort && filters.sort !== 'relevance') {
      var key = 'search.sort' + filters.sort.charAt(0).toUpperCase() + filters.sort.slice(1);
      chips.push(['sort', t(key)]);
    }
    chips.forEach(function (pair) {
      var key = pair[0];
      ui.chips.appendChild(h('button', {
        class: 'chip', type: 'button',
        'aria-label': t('search.removeFilter', { name: pair[1] }),
        onclick: function () {
          if (key === 'year') { filters.from = ''; filters.to = ''; }
          else if (key === 'sort') filters.sort = 'relevance';
          else filters[key] = '';
          syncControls();
          commit();
        }
      }, h('span', { text: pair[1] }), h('span', { class: 'chip-x', 'aria-hidden': 'true', text: '×' })));
    });
    ui.badge.hidden = activeFilterCount() === 0;
    ui.badge.textContent = String(activeFilterCount());
  }

  function updateHeading() {
    ui.title.textContent = '';
    var q = (filters.q || '').trim();
    if (q) {
      ui.title.appendChild(document.createTextNode(t('search.resultsFor', { q: '' }).replace(/\s*\{q\}\s*$/, ' ').trim() + ' '));
      ui.title.appendChild(h('span', { class: 'q', text: q, dir: 'auto' }));
    } else {
      ui.title.appendChild(document.createTextNode(activeFilterCount() ? t('search.filtered') : t('search.browseAll')));
    }
  }

  function countText(total) {
    if (apiLoading || wikiLoading) return total ? fmt(total) + ' · ' + t('search.counting') : t('search.counting');
    if (!total) return '';
    return total === 1 ? t('search.countOne') : t('search.countMany', { n: fmt(total) });
  }

  function renderList(reset) {
    if (reset) {
      ui.grid.textContent = '';
      rendered = 0;
    }
    var slice = matches.slice(rendered, rendered + PAGE_SIZE);
    if (!slice.length && rendered === 0) return;
    var frag = document.createDocumentFragment();
    slice.forEach(function (entry) { frag.appendChild(R.createCard(entry.res.raw, entry.res.type)); });
    ui.grid.appendChild(frag);
    rendered += slice.length;
    ui.foot.hidden = rendered >= matches.length;
    enrichMissingRatings(slice);
  }

  /* Catalogue search results arrive without ratings or posters. Pull the
     detail record for the first cards on screen and patch them in place. */
  var enriched = {};
  function enrichMissingRatings(slice) {
    var budget = 0;
    slice.forEach(function (entry) {
      if (budget >= 12) return;
      var res = entry.res;
      if (R.isTmdbId && R.isTmdbId(res.id)) return;
      if (res.rating !== null && res.raw && res.raw.poster) return;
      var key = res.type + ':' + res.id;
      if (enriched[key]) return;
      enriched[key] = true;
      budget++;
      R.getMeta(res.type, res.id).then(function (meta) {
        if (!meta) return;
        res.rating = R.ratingNumber(meta);
        res.year = R.yearNumber(meta) || res.year;
        R.index.addMany([meta], res.type);
        var card = ui.grid.querySelector('.card[href="#/title/' + res.type + '/' + res.id + '"]');
        if (!card) return;
        var art = card.querySelector('.card-art');
        if (!art) return;
        var old = art.querySelector('.card-badge');
        if (old) old.remove();
        art.appendChild(R.ratingBadge(meta));
        var img = art.querySelector('img');
        if (img && meta.poster) img.src = meta.poster;
      }).catch(function () {});
    });
  }

  function paint(reset) {
    updateHeading();
    renderChips();
    ui.count.textContent = countText(matches.length);

    if (!matches.length) {
      ui.grid.textContent = '';
      rendered = 0;
      ui.foot.hidden = true;
      showEmpty();
      return;
    }
    ui.state.hidden = true;
    if (reset || rendered === 0) {
      renderList(true);
    } else {
      renderList(false);
    }
    ui.foot.hidden = rendered >= matches.length;
  }

  function showEmpty() {
    ui.state.hidden = false;
    ui.state.textContent = '';
    var q = (filters.q || '').trim();
    if (!q && !activeFilterCount()) {
      ui.state.appendChild(h('p', null,
        h('strong', { text: t('search.emptyTitle') }), ' ', t('search.emptyBody')));
      return;
    }
    if (apiLoading || wikiLoading) {
      ui.state.appendChild(h('p', { text: t('search.counting') + '…' }));
      return;
    }
    ui.state.appendChild(h('p', null,
      h('strong', { text: q ? t('search.noResults', { q: q }) : t('search.noResultsFilters') }), ' ',
      activeFilterCount() ? t('search.widen') : t('search.tryAnother')
    ));
    var actions = h('div', { class: 'state-actions' });
    if (activeFilterCount()) {
      actions.appendChild(h('button', {
        class: 'btn btn-ghost btn-small', type: 'button',
        onclick: function () { clearAll(); }
      }, t('search.clearFilters')));
    }
    if (actions.childNodes.length) ui.state.appendChild(actions);
  }

  /* ---------------- controls ---------------- */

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
      if (kid === null || kid === undefined || kid === false) return;
      node.appendChild(typeof kid === 'object' ? kid : document.createTextNode(String(kid)));
    });
    return node;
  }

  function buildControls() {
    ui.fields.textContent = '';

    /* Type */
    var typeField = h('div', { class: 'field field--segment' });
    typeField.appendChild(h('span', { class: 'field-label', text: t('search.type') }));
    var group = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': t('search.type') });
    [['', t('search.typeAll')], ['movie', t('search.typeMovie')], ['series', t('search.typeSeries')]].forEach(function (pair) {
      var rid = 'facet-type-' + (pair[0] || 'all');
      var input = h('input', {
        type: 'radio', name: 'facet-type', id: rid, value: pair[0],
        checked: (filters.type || '') === pair[0]
      });
      input.addEventListener('change', function () {
        if (input.checked) { filters.type = pair[0]; commit(); }
      });
      group.appendChild(h('label', { class: 'segment', for: rid }, input, h('span', { text: pair[1] })));
    });
    typeField.appendChild(group);
    ui.fields.appendChild(typeField);

    /* Genre */
    var genreField = h('div', { class: 'field' });
    genreField.appendChild(h('label', { class: 'field-label', for: 'facet-genre', text: t('search.genre') }));
    var genreSelect = h('select', { class: 'field-select', id: 'facet-genre' });
    genreSelect.appendChild(h('option', { value: '', text: t('search.anyGenre') }));
    genreOptions().forEach(function (g) {
      genreSelect.appendChild(h('option', { value: g, text: I.genre(g) }));
    });
    genreSelect.value = filters.genre || '';
    genreSelect.addEventListener('change', function () {
      filters.genre = genreSelect.value;
      commit();
    });
    genreField.appendChild(genreSelect);
    ui.fields.appendChild(genreField);

    /* Year range */
    var yearField = h('div', { class: 'field field--range' });
    yearField.appendChild(h('span', { class: 'field-label', text: t('search.year') }));
    var row = h('div', { class: 'range-row' });
    ['from', 'to'].forEach(function (which) {
      var sel = h('select', {
        class: 'field-select', id: 'facet-' + which,
        'aria-label': which === 'from' ? t('search.from') : t('search.to')
      });
      sel.appendChild(h('option', { value: '', text: which === 'from' ? t('search.from') : t('search.to') }));
      for (var y = R.NOW_YEAR + 1; y >= 1950; y--) sel.appendChild(h('option', { value: String(y), text: String(y) }));
      sel.value = filters[which] || '';
      sel.addEventListener('change', function () {
        filters[which] = sel.value;
        if (filters.from && filters.to && Number(filters.from) > Number(filters.to)) {
          if (which === 'from') filters.to = filters.from;
          else filters.from = filters.to;
          syncControls();
        }
        commit();
      });
      row.appendChild(sel);
    });
    yearField.appendChild(row);
    ui.fields.appendChild(yearField);

    /* Rating */
    var ratingField = h('div', { class: 'field' });
    ratingField.appendChild(h('label', { class: 'field-label', for: 'facet-rating', text: t('search.rating') }));
    var ratingSelect = h('select', { class: 'field-select', id: 'facet-rating' });
    ratingSelect.appendChild(h('option', { value: '', text: t('search.anyRating') }));
    [5, 6, 7, 8, 9].forEach(function (n) {
      ratingSelect.appendChild(h('option', { value: String(n), text: t('search.ratingPlus', { n: n }) }));
    });
    ratingSelect.value = filters.rating || '';
    ratingSelect.addEventListener('change', function () {
      filters.rating = ratingSelect.value;
      commit();
    });
    ratingField.appendChild(ratingSelect);
    ui.fields.appendChild(ratingField);

    /* Sort */
    var sortField = h('div', { class: 'field' });
    sortField.appendChild(h('label', { class: 'field-label', for: 'facet-sort', text: t('search.sort') }));
    var sortSelect = h('select', { class: 'field-select', id: 'facet-sort' });
    [['relevance', 'sortRelevance'], ['rating', 'sortRating'], ['newest', 'sortNewest'], ['oldest', 'sortOldest'], ['name', 'sortName']]
      .forEach(function (pair) {
        sortSelect.appendChild(h('option', { value: pair[0], text: t('search.' + pair[1]) }));
      });
    sortSelect.value = filters.sort || 'relevance';
    sortSelect.addEventListener('change', function () {
      filters.sort = sortSelect.value;
      commit();
    });
    sortField.appendChild(sortSelect);
    ui.fields.appendChild(sortField);
  }

  function syncControls() {
    buildControls();
    if (ui.input.value !== filters.q) ui.input.value = filters.q;
    ui.clearInput.hidden = !filters.q;
  }

  function buildHash() {
    var parts = [];
    if (filters.q) parts.push('q=' + encodeURIComponent(filters.q));
    ['type', 'genre', 'from', 'to', 'rating'].forEach(function (k) {
      if (filters[k]) parts.push(k + '=' + encodeURIComponent(filters[k]));
    });
    if (filters.sort && filters.sort !== 'relevance') parts.push('sort=' + encodeURIComponent(filters.sort));
    return '#/search' + (parts.length ? '?' + parts.join('&') : '');
  }

  function commit() {
    var hash = buildHash();
    if (location.hash !== hash) {
      try { history.replaceState(null, '', hash); } catch (e) { location.hash = hash; }
    }
    matches = compute();
    paint(true);
    document.title = (filters.q ? filters.q + ' — ' : '') + 'RSMFLIX';
    if (filters.q) runRemoteSearch(filters.q);
  }

  function clearAll() {
    filters = { q: filters.q, type: '', genre: '', from: '', to: '', rating: '', sort: 'relevance' };
    syncControls();
    commit();
  }

  /* ---------------- remote tiers ---------------- */

  function runRemoteSearch(query) {
    var q = query.trim();
    if (q.length < 2) return;

    /* Optional TMDB layer: only runs when a key is set in this browser. */
    if (window.RSMTMDB && window.RSMTMDB.enabled() && q !== lastTmdbQuery) {
      lastTmdbQuery = q;
      window.RSMTMDB.search(q).then(function (metas) {
        tmdbResults = [];
        (metas || []).forEach(function (m) {
          var res = toResult(m, m.type, 'tmdb');
          if (res) tmdbResults.push(res);
        });
        matches = compute();
        paint(true);
      }).catch(function () {});
    }

    /* Tier 1: Cinemeta's own search catalogues (movie + series). */
    if (q !== lastCatalogQuery) {
      lastCatalogQuery = q;
      apiResults = [];
      apiLoading = true;
      apiFailed = false;
      var before = R.index.size();
      Promise.allSettled([
        R.getCatalog('movie', 'top/search=' + encodeURIComponent(q)),
        R.getCatalog('series', 'top/search=' + encodeURIComponent(q))
      ]).then(function (settled) {
        apiLoading = false;
        var failed = settled.every(function (s) { return s.status === 'rejected'; });
        apiFailed = failed;
        apiResults = [];
        settled.forEach(function (s) {
          if (s.status !== 'fulfilled' || !s.value) return;
          s.value.forEach(function (meta) {
            var res = toResult(meta, R.typeOf(meta, 'movie'), 'catalogue');
            if (res) apiResults.push(res);
          });
        });
        if (R.index.size() !== before || apiResults.length) {
          matches = compute();
          paint(true);
        } else {
          paint(false);
        }
        maybeWikipedia(q);
      });
      return;
    }
    maybeWikipedia(q);
  }

  /* Tier 2: Wikipedia + Wikidata, for Arabic titles and for queries the
     catalogue search cannot resolve. Two searches per query ("<q> فيلم" and
     "<q> مسلسل") because the film article rarely carries the bare name. */
  function wikiTitles(api, term) {
    return R.fetchJSON(api + '?action=query&list=search&srsearch=' + encodeURIComponent(term) +
      '&srlimit=5&format=json&origin=*', 9000)
      .then(function (data) {
        return ((data && data.query && data.query.search) || []).map(function (r) { return r.title; });
      })
      .catch(function () { return []; });
  }

  function maybeWikipedia(q) {
    if (!q || apiLoading) return;
    var weak = apiResults.length === 0 || (apiResults.length && R.scoreTitle(apiResults[0].name, q) < 400);
    if (!hasArabic(q) && !weak) return;
    if (q === lastWikiQuery) return;
    lastWikiQuery = q;
    wikiLoading = true;
    paint(false);

    var arabic = hasArabic(q);
    var lang = arabic ? 'ar' : 'en';
    var api = 'https://' + lang + '.wikipedia.org/w/api.php';
    var terms = arabic ? [q, q + ' فيلم', q + ' مسلسل'] : [q, q + ' film'];

    Promise.all(terms.map(function (term) { return wikiTitles(api, term); }))
      .then(function (lists) {
        var seen = {};
        var titles = [];
        lists.forEach(function (list) {
          list.forEach(function (title) {
            if (seen[title]) return;
            seen[title] = 1;
            titles.push(title);
          });
        });
        if (!titles.length) return [];
        return R.fetchJSON(api + '?action=query&prop=pageprops&titles=' + encodeURIComponent(titles.slice(0, 12).join('|')) +
          '&format=json&origin=*', 9000).then(function (pp) {
          var pages = (pp && pp.query && pp.query.pages) || {};
          return Object.keys(pages)
            .map(function (k) { return pages[k].pageprops && pages[k].pageprops.wikibase_item; })
            .filter(Boolean)
            .slice(0, 10);
        });
      })
      .then(function (qids) {
        if (!qids.length) return [];
        return R.fetchJSON('https://www.wikidata.org/w/api.php?action=wbgetentities&ids=' +
          encodeURIComponent(qids.join('|')) + '&props=claims&format=json&origin=*', 9000)
          .then(function (data) {
            var entities = (data && data.entities) || {};
            var out = [];
            Object.keys(entities).forEach(function (qid) {
              var claims = (entities[qid] && entities[qid].claims) || {};
              var imdb = claims.P345 && claims.P345[0] && claims.P345[0].mainsnak &&
                claims.P345[0].mainsnak.datavalue && claims.P345[0].mainsnak.datavalue.value;
              if (!imdb || !/^tt\d+$/.test(imdb)) return;
              var p31 = (claims.P31 || []).map(function (c) {
                return c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value &&
                  c.mainsnak.datavalue.value.id;
              }).filter(Boolean);
              var seriesLike = p31.some(function (id) {
                return ['Q5398426', 'Q1259759', 'Q581714', 'Q63952888', 'Q117467246', 'Q2026714'].indexOf(id) >= 0;
              });
              out.push({ imdb: imdb, type: seriesLike ? 'series' : 'movie' });
            });
            return out.slice(0, 5);
          });
      })
      .then(function (candidates) {
        if (!candidates.length) return [];
        return Promise.all(candidates.map(function (c) {
          return R.getMeta(c.type, c.imdb).then(function (meta) {
            if (meta) return toResult(meta, c.type, 'wikipedia');
            var other = c.type === 'movie' ? 'series' : 'movie';
            return R.getMeta(other, c.imdb).then(function (m2) {
              return m2 ? toResult(m2, other, 'wikipedia') : null;
            });
          }).catch(function () { return null; });
        }));
      })
      .then(function (list) {
        wikiLoading = false;
        wikiResults = list.filter(Boolean);
        if (wikiResults.length) {
          matches = compute();
          paint(true);
        } else {
          paint(false);
        }
      })
      .catch(function () {
        wikiLoading = false;
        paint(false);
      });
  }

  /* ---------------- index progress ---------------- */

  function setStatus() {
    var size = R.index.size();
    if (!size) { ui.status.textContent = ''; return; }
    ui.status.textContent = indexDone
      ? t('search.indexed', { n: fmt(size) })
      : t('search.indexing', { n: fmt(size) });
  }

  function onProgress(size, done) {
    indexDone = !!done;
    setStatus();
    if (done) {
      matches = compute();
      paint(false);
      return;
    }
    if (repaintTimer === null) {
      repaintTimer = setTimeout(function () {
        repaintTimer = null;
        if (ui.results.hidden) return;
        matches = compute();
        paint(false);
      }, 1400);
    }
  }

  /* ---------------- header search ---------------- */

  function wireHeader() {
    ui.form.addEventListener('submit', function (e) {
      e.preventDefault();
      filters.q = ui.input.value.trim();
      commit();
    });

    ui.input.addEventListener('input', function () {
      var value = ui.input.value;
      ui.clearInput.hidden = !value.trim();
      clearTimeout(inputTimer);
      inputTimer = setTimeout(function () {
        var q = value.trim();
        if (location.hash.indexOf('#/search') !== 0) {
          filters = { q: q, type: '', genre: '', from: '', to: '', rating: '', sort: 'relevance' };
          location.hash = buildHash();
          return;
        }
        if (q === filters.q) return;
        filters.q = q;
        commit();
      }, 380);
    });

    ui.clearInput.addEventListener('click', function () {
      ui.input.value = '';
      ui.clearInput.hidden = true;
      ui.input.focus();
      filters.q = '';
      if (location.hash.indexOf('#/search') === 0) commit();
    });
  }

  /* ---------------- show ---------------- */

  function show(params) {
    if (!mounted) {
      mounted = true;
      wireHeader();
      ui.toggle.addEventListener('click', function () {
        var open = ui.filters.hidden;
        ui.filters.hidden = !open;
        ui.toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      ui.clear.addEventListener('click', clearAll);
      ui.filters.addEventListener('submit', function (e) { e.preventDefault(); commit(); });
      ui.loadMore.addEventListener('click', function () {
        renderList(false);
        if (rendered >= matches.length) ui.foot.hidden = true;
      });
      R.index.onChange(function () {
        if (ui.results.hidden) return;
        matches = compute();
        paint(false);
        setStatus();
      });
      I.onChange(function () {
        buildControls();
        updateHeading();
        paint(true);
        setStatus();
      });
    }

    filters = {
      q: (params.q || '').trim(),
      type: params.type === 'movie' || params.type === 'series' ? params.type : '',
      genre: params.genre || '',
      from: params.from || '',
      to: params.to || '',
      rating: params.rating || '',
      sort: ['relevance', 'rating', 'newest', 'oldest', 'name'].indexOf(params.sort) >= 0 ? params.sort : 'relevance'
    };
    lastCatalogQuery = '';
    lastWikiQuery = '';
    apiResults = [];
    wikiResults = [];
    apiLoading = false;
    wikiLoading = false;
    syncControls();
    if (activeFilterCount() > 0) {
      ui.filters.hidden = false;
      ui.toggle.setAttribute('aria-expanded', 'true');
    }
    matches = compute();
    paint(true);
    setStatus();

    R.index.requestDeep(onProgress);
    if (R.index.isDone()) {
      indexDone = true;
      setStatus();
    }

    if (filters.q) {
      runRemoteSearch(filters.q);
    } else if (!activeFilterCount() && window.matchMedia('(min-width: 760px)').matches) {
      ui.input.focus({ preventScroll: true });
    }
  }

  R.setSearchHandler(show);
})();

