/* RSMFLIX — advanced search and filtering over the catalogue index */
(function () {
  'use strict';

  var R = window.RSM;
  if (!R) return;

  var PAGE_SIZE = 60;
  var GENRE_BASE = ['Action', 'Adventure', 'Animation', 'Biography', 'Comedy', 'Crime', 'Documentary',
    'Drama', 'Family', 'Fantasy', 'History', 'Horror', 'Music', 'Mystery', 'Romance', 'Sci-Fi',
    'Sport', 'Thriller', 'War', 'Western'];

  /* ------------------------------------------------------------------
     Facets. The search view is generated from this list, so a facet a
     provider cannot fill simply has no options and is not rendered.
     `platform` is declared and intentionally empty: Cinemeta carries no
     streaming-service data. A second provider that knows which service
     carries a title can add values here and the control appears.
     ------------------------------------------------------------------ */
  var FACETS = [
    {
      key: 'type', label: 'Type', control: 'segment',
      options: [{ value: '', label: 'All' }, { value: 'movie', label: 'Movies' }, { value: 'series', label: 'Series' }]
    },
    {
      key: 'genre', label: 'Genre', control: 'select', dynamic: 'genres',
      options: [{ value: '', label: 'Any genre' }]
    },
    {
      key: 'year', label: 'Year', control: 'range',
      from: 2026, to: 1950,
      note: 'Year is not a filter the catalogue API supports, so it runs over the titles loaded in the index.'
    },
    {
      key: 'rating', label: 'Minimum rating', control: 'select',
      options: [
        { value: '', label: 'Any rating' },
        { value: '5', label: '5.0 and up' },
        { value: '6', label: '6.0 and up' },
        { value: '7', label: '7.0 and up' },
        { value: '8', label: '8.0 and up' },
        { value: '9', label: '9.0 and up' }
      ]
    },
    {
      key: 'sort', label: 'Sort by', control: 'select',
      options: [
        { value: 'relevance', label: 'Most relevant' },
        { value: 'rating', label: 'Highest rated' },
        { value: 'newest', label: 'Newest first' },
        { value: 'oldest', label: 'Oldest first' },
        { value: 'name', label: 'Name (A–Z)' }
      ]
    },
    {
      key: 'platform', label: 'Streaming platform', control: 'select',
      options: [],
      note: 'Not available from this catalogue source.'
    }
  ];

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
    headerForm: document.getElementById('search-form'),
    headerInput: document.getElementById('search-input'),
    headerClear: document.getElementById('search-clear')
  };

  var filters = { q: '', type: '', genre: '', from: '', to: '', rating: '', sort: 'relevance' };
  var matches = [];
  var rendered = 0;
  var indexing = false;
  var indexDone = false;
  var searchTimer = null;
  var repaintTimer = null;
  var lastApiQuery = null;
  var mounted = false;

  /* ---------------- helpers ---------------- */

  function fmt(n) { return Number(n).toLocaleString('en-US'); }

  function parseIntOrNull(v) {
    var n = parseInt(v, 10);
    return isFinite(n) ? n : null;
  }

  function genreOptions() {
    var seen = {};
    GENRE_BASE.forEach(function (g) { seen[g] = true; });
    R.index.all().forEach(function (item) {
      item.genres.forEach(function (g) { if (g) seen[g] = true; });
    });
    return Object.keys(seen).sort(function (a, b) { return a.localeCompare(b); });
  }

  /* ---------------- filter + sort ---------------- */

  function relevanceScore(item, q) {
    if (!q) return 0;
    var name = item.name.toLowerCase();
    var idx = name.indexOf(q);
    if (idx === 0) return 3;
    if (idx > 0) return 2;
    var words = name.split(/\s+/);
    for (var i = 0; i < words.length; i++) if (words[i].indexOf(q) === 0) return 2;
    return 1;
  }

  function matchesFilters(item, f, q) {
    if (f.type && item.type !== f.type) return false;
    if (f.genre && item.genres.indexOf(f.genre) === -1) return false;
    var from = parseIntOrNull(f.from);
    var to = parseIntOrNull(f.to);
    if (from !== null || to !== null) {
      if (!item.year) return false;
      if (from !== null && item.year < from) return false;
      if (to !== null && item.year > to) return false;
    }
    var minRating = parseFloat(f.rating);
    if (isFinite(minRating) && minRating > 0) {
      if (item.rating === null || item.rating < minRating) return false;
    }
    if (q && item.name.toLowerCase().indexOf(q) === -1) return false;
    return true;
  }

  function sortMatches(list, f, q) {
    var sort = f.sort || 'relevance';
    var scored = list.map(function (item) {
      return { item: item, score: relevanceScore(item, q) };
    });
    scored.sort(function (a, b) {
      var A = a.item;
      var B = b.item;
      if (sort === 'rating') {
        var ra = A.rating === null ? -1 : A.rating;
        var rb = B.rating === null ? -1 : B.rating;
        if (rb !== ra) return rb - ra;
        return B.popularity - A.popularity;
      }
      if (sort === 'newest' || sort === 'oldest') {
        var ya = A.year === null ? -1 : A.year;
        var yb = B.year === null ? -1 : B.year;
        if (ya !== yb) return sort === 'newest' ? yb - ya : ya - yb;
        var r2a = A.rating === null ? -1 : A.rating;
        var r2b = B.rating === null ? -1 : B.rating;
        return r2b - r2a;
      }
      if (sort === 'name') return A.name.localeCompare(B.name);
      if (b.score !== a.score) return b.score - a.score;
      var r3a = A.rating === null ? -1 : A.rating;
      var r3b = B.rating === null ? -1 : B.rating;
      if (r3b !== r3a) return r3b - r3a;
      return B.popularity - A.popularity;
    });
    return scored.map(function (s) { return s.item; });
  }

  function compute() {
    var q = (filters.q || '').trim().toLowerCase();
    var base = R.index.all();
    var list = base.filter(function (item) { return matchesFilters(item, filters, q); });
    return sortMatches(list, filters, q);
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
    if (filters.type) chips.push(['type', filters.type === 'series' ? 'Series' : 'Movies']);
    if (filters.genre) chips.push(['genre', filters.genre]);
    if (filters.from && filters.to) chips.push(['year', filters.from + '–' + filters.to]);
    else if (filters.from) chips.push(['from', 'From ' + filters.from]);
    else if (filters.to) chips.push(['to', 'Up to ' + filters.to]);
    if (filters.rating) chips.push(['rating', filters.rating + '.0+ rating']);
    if (filters.sort && filters.sort !== 'relevance') {
      var label = filters.sort === 'rating' ? 'Highest rated'
        : filters.sort === 'newest' ? 'Newest first'
        : filters.sort === 'oldest' ? 'Oldest first' : 'Name A–Z';
      chips.push(['sort', label]);
    }
    chips.forEach(function (pair) {
      var key = pair[0];
      var btn = h('button', {
        class: 'chip', type: 'button',
        'aria-label': 'Remove filter ' + pair[1],
        onclick: function () {
          if (key === 'year') { filters.from = ''; filters.to = ''; }
          else if (key === 'sort') filters.sort = 'relevance';
          else filters[key] = '';
          syncControls();
          commit();
        }
      }, h('span', { text: pair[1] }), h('span', { class: 'chip-x', 'aria-hidden': 'true', text: '×' }));
      ui.chips.appendChild(btn);
    });
    ui.badge.hidden = activeFilterCount() === 0;
    ui.badge.textContent = String(activeFilterCount());
  }

  function updateHeading() {
    ui.title.textContent = '';
    var q = (filters.q || '').trim();
    if (q) {
      ui.title.appendChild(document.createTextNode('Results for '));
      ui.title.appendChild(h('span', { class: 'q', text: '\u201c' + q + '\u201d' }));
    } else {
      ui.title.appendChild(document.createTextNode(activeFilterCount() ? 'Filtered catalogue' : 'Browse the catalogue'));
    }
  }

  function renderList(reset) {
    if (reset) {
      ui.grid.textContent = '';
      rendered = 0;
    }
    var slice = matches.slice(rendered, rendered + PAGE_SIZE);
    if (!slice.length && rendered === 0) return;
    var frag = document.createDocumentFragment();
    slice.forEach(function (item) { frag.appendChild(R.createCard(item.raw, item.type)); });
    ui.grid.appendChild(frag);
    rendered += slice.length;
    ui.foot.hidden = rendered >= matches.length;
  }

  function paint(reset) {
    updateHeading();
    renderChips();

    var total = matches.length;
    var indexSize = R.index.size();
    var countText;
    if (total === 0) countText = '';
    else if (total === 1) countText = '1 title';
    else countText = fmt(total) + ' titles';
    if (indexing && !indexDone) {
      countText += (countText ? ' · ' : '') + 'indexing ' + fmt(indexSize) + ' titles so far';
    }
    ui.count.textContent = countText;

    if (!total) {
      ui.grid.textContent = '';
      rendered = 0;
      ui.foot.hidden = true;
      showEmpty();
      return;
    }
    ui.state.hidden = true;
    if (reset) renderList(true);
    else if (rendered === 0) renderList(true);
    else {
      // Keep what the reader already has, then extend it to the new total.
      while (rendered < Math.min(matches.length, Math.max(PAGE_SIZE, rendered))) {
        var before = rendered;
        renderList(false);
        if (rendered === before) break;
      }
      ui.foot.hidden = rendered >= matches.length;
    }
  }

  function showEmpty() {
    ui.state.hidden = false;
    ui.state.textContent = '';
    var q = (filters.q || '').trim();
    ui.state.appendChild(h('p', null,
      h('strong', { text: q ? 'No titles matched ' + q + '.' : 'No titles match these filters.' }),
      ' ',
      activeFilterCount() ? 'Try widening the filters.' : 'Try another spelling or a shorter title.'
    ));
    if (activeFilterCount()) {
      ui.state.appendChild(h('button', {
        class: 'btn btn-ghost btn-small', type: 'button',
        onclick: function () { clearAll(); }
      }, 'Clear all filters'));
    }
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

    FACETS.forEach(function (facet) {
      var options = facet.options || [];
      if (facet.dynamic === 'genres') {
        options = [{ value: '', label: 'Any genre' }].concat(genreOptions().map(function (g) {
          return { value: g, label: g };
        }));
      }
      if (!options.length) return; // A facet no provider can fill stays hidden.

      var id = 'facet-' + facet.key;
      var field = h('div', { class: 'field field--' + facet.control });

      if (facet.control === 'segment') {
        field.appendChild(h('span', { class: 'field-label', text: facet.label }));
        var group = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': facet.label });
        options.forEach(function (opt) {
          var rid = id + '-' + (opt.value || 'all');
          var input = h('input', {
            type: 'radio', name: 'type', id: rid, value: opt.value,
            checked: (filters.type || '') === opt.value
          });
          input.addEventListener('change', function () {
            if (input.checked) { filters.type = opt.value; commit(); }
          });
          group.appendChild(h('label', { class: 'segment', for: rid }, input, h('span', { text: opt.label })));
        });
        field.appendChild(group);
      } else if (facet.control === 'range') {
        field.appendChild(h('span', { class: 'field-label', text: facet.label }));
        var row = h('div', { class: 'range-row' });
        ['from', 'to'].forEach(function (which) {
          var sid = id + '-' + which;
          var sel = h('select', { class: 'field-select', id: sid, 'aria-label': (which === 'from' ? 'From year' : 'To year') });
          sel.appendChild(h('option', { value: '', text: which === 'from' ? 'From' : 'To' }));
          for (var y = facet.from; y >= facet.to; y--) {
            sel.appendChild(h('option', { value: String(y), text: String(y) }));
          }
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
        field.appendChild(row);
      } else {
        var selId = id;
        field.appendChild(h('label', { class: 'field-label', for: selId, text: facet.label }));
        var select = h('select', { class: 'field-select', id: selId });
        options.forEach(function (opt) {
          select.appendChild(h('option', { value: String(opt.value), text: opt.label }));
        });
        select.value = facet.key === 'sort' ? (filters.sort || 'relevance') : (filters[facet.key] || '');
        select.addEventListener('change', function () {
          if (facet.key === 'sort') filters.sort = select.value;
          else filters[facet.key] = select.value;
          commit();
        });
        field.appendChild(select);
      }

      if (facet.note) field.appendChild(h('span', { class: 'field-note', text: facet.note }));
      ui.fields.appendChild(field);
    });
  }

  function syncControls() {
    buildControls();
    if (ui.headerInput.value !== filters.q) ui.headerInput.value = filters.q;
    ui.headerClear.hidden = !filters.q;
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

  function commit(pushHash) {
    var hash = buildHash();
    if (location.hash !== hash) {
      try { history.replaceState(null, '', hash); } catch (e) { location.hash = hash; }
    }
    matches = compute();
    paint(true);
    document.title = (filters.q ? filters.q + ' — ' : '') + 'Search — RSMFLIX';
    if (filters.q) fetchApiSearch(filters.q);
  }

  function clearAll() {
    filters = { q: filters.q, type: '', genre: '', from: '', to: '', rating: '', sort: 'relevance' };
    syncControls();
    commit();
  }

  /* ---------------- API search (fills gaps the index does not hold) ---------------- */

  function fetchApiSearch(q) {
    var query = q.trim();
    if (query.length < 2 || query === lastApiQuery) return;
    lastApiQuery = query;
    var before = R.index.size();
    Promise.allSettled([
      R.getCatalog('movie', 'top/search=' + encodeURIComponent(query)),
      R.getCatalog('series', 'top/search=' + encodeURIComponent(query))
    ]).then(function () {
      if (R.index.size() !== before) {
        matches = compute();
        paint(true);
      }
    });
  }

  /* ---------------- index progress ---------------- */

  function setStatus(text) {
    ui.status.textContent = text || '';
  }

  function onProgress(size, done) {
    indexDone = !!done;
    if (!done) {
      setStatus('Indexing catalogue… ' + fmt(size) + ' titles');
      if (repaintTimer === null) {
        repaintTimer = setTimeout(function () {
          repaintTimer = null;
          matches = compute();
          paint(false);
        }, 1200);
      }
    } else {
      setStatus(fmt(size) + ' titles indexed');
      matches = compute();
      paint(false);
    }
  }

  /* ---------------- header search wiring ---------------- */

  function wireHeader() {
    ui.headerForm.addEventListener('submit', function (e) {
      e.preventDefault();
      filters.q = ui.headerInput.value.trim();
      commit();
      if (!location.hash.indexOf('#/search')) return;
    });

    ui.headerInput.addEventListener('input', function () {
      var value = ui.headerInput.value.trim();
      ui.headerClear.hidden = !value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        if (location.hash.indexOf('#/search') !== 0) {
          filters = { q: value, type: '', genre: '', from: '', to: '', rating: '', sort: 'relevance' };
          location.hash = buildHash();
          return;
        }
        filters.q = value;
        commit();
      }, 520);
    });

    ui.headerClear.addEventListener('click', function () {
      ui.headerInput.value = '';
      ui.headerClear.hidden = true;
      ui.headerInput.focus();
      filters.q = '';
      if (location.hash.indexOf('#/search') === 0) commit();
    });
  }

  /* ---------------- public: show ---------------- */

  function show(params) {
    if (!mounted) {
      mounted = true;
      buildControls();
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
        if (!indexDone) setStatus('Indexing catalogue… ' + fmt(R.index.size()) + ' titles');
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
    lastApiQuery = null;
    syncControls();
    if (activeFilterCount() > 0) {
      ui.filters.hidden = false;
      ui.toggle.setAttribute('aria-expanded', 'true');
    }
    matches = compute();
    paint(true);
    updateHeading();

    if (!indexing) {
      indexing = true;
      setStatus('Indexing catalogue… ' + fmt(R.index.size()) + ' titles');
      R.deepBuild(onProgress);
    } else {
      setStatus(indexDone ? fmt(R.index.size()) + ' titles indexed' : 'Indexing catalogue… ' + fmt(R.index.size()) + ' titles');
    }

    if (filters.q) fetchApiSearch(filters.q);

    // Deep-link focus: put the caret in the search box when the reader asked for search.
    if (!filters.q && !activeFilterCount() && window.matchMedia('(min-width: 760px)').matches) {
      ui.headerInput.focus({ preventScroll: true });
    }
  }

  R.setSearchHandler(show);
})();
