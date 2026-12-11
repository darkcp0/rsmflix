/* RSMFLIX — optional TMDB layer.

   The key is optional and private: it is held in memory for the current
   page session only, set from /admin.html, and is never written to
   localStorage, sessionStorage, IndexedDB, cookies or the URL. With no key
   nothing here runs and the site keeps working on Cinemeta alone. Every
   failure path returns null or an empty list so a wrong key can never
   break a page. */
(function () {
  'use strict';

  /* Older builds saved the key in localStorage; the old name is kept only
     so a saved copy can be purged. */
  var LEGACY_KEY_STORAGE = 'rsmflix.tmdb.key';
  var memoryKey = '';
  var BASE = 'https://api.themoviedb.org/3';
  var IMG = 'https://image.tmdb.org/t/p';
  var REGION = 'MA';

  var cache = new Map();

  function purgeStored() {
    try { localStorage.removeItem(LEGACY_KEY_STORAGE); } catch (e) {}
    try { sessionStorage.removeItem(LEGACY_KEY_STORAGE); } catch (e) {}
  }

  function readKey() { return memoryKey; }

  function enabled() { return readKey().length > 8; }

  function isV4(k) { return /^ey[A-Za-z0-9_-]+\./.test(k); }

  function lang() {
    var I = window.RSMi18n;
    return I && I.lang() === 'ar' ? 'ar' : 'en-US';
  }

  function request(path, params) {
    var k = readKey();
    if (!k) return Promise.reject(new Error('tmdb-no-key'));
    var qs = [];
    var p = params || {};
    Object.keys(p).forEach(function (name) {
      if (p[name] === undefined || p[name] === null || p[name] === '') return;
      qs.push(encodeURIComponent(name) + '=' + encodeURIComponent(p[name]));
    });
    var headers = { Accept: 'application/json' };
    if (isV4(k)) headers.Authorization = 'Bearer ' + k;
    else qs.push('api_key=' + encodeURIComponent(k));

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 9000) : null;

    return fetch(BASE + path + (qs.length ? '?' + qs.join('&') : ''), {
      headers: headers,
      cache: 'no-store',
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error('tmdb-' + res.status);
      return res.json();
    }).catch(function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  /* A v3 key (32 hex characters) or a v4 read token (a JWT) both work. */
  function checkKey(k) {
    var value = String(k || '').trim();
    if (!value) return Promise.reject(new Error('tmdb-no-key'));
    var headers = { Accept: 'application/json' };
    var url = BASE + '/configuration';
    if (isV4(value)) headers.Authorization = 'Bearer ' + value;
    else url += '?api_key=' + encodeURIComponent(value);
    return fetch(url, { headers: headers, cache: 'no-store' }).then(function (res) {
      if (res.status === 401) throw new Error('tmdb-invalid');
      if (!res.ok) throw new Error('tmdb-' + res.status);
      return res.json();
    });
  }

  function img(path, size) {
    return path ? IMG + '/' + (size || 'w500') + path : '';
  }

  function yearOf(data) {
    var d = data.release_date || data.first_air_date || '';
    return d ? String(d).slice(0, 4) : '';
  }

  function trailerOf(data) {
    var list = (data.videos && data.videos.results) || [];
    var pick = null;
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      if (!v || v.site !== 'YouTube' || !v.key) continue;
      if (v.type === 'Trailer' && (!pick || pick.type !== 'Trailer')) pick = v;
      else if (!pick) pick = v;
    }
    return pick ? pick.key : null;
  }

  function providersOf(data) {
    var block = data['watch/providers'];
    var region = block && block.results ? block.results[REGION] : null;
    if (!region) return [];
    var groups = ['flatrate', 'free', 'ads'];
    var seen = {};
    var out = [];
    groups.forEach(function (g) {
      (region[g] || []).forEach(function (p) {
        if (!p || !p.provider_name || seen[p.provider_id]) return;
        seen[p.provider_id] = 1;
        out.push({ name: p.provider_name, logo: img(p.logo_path, 'w92') });
      });
    });
    return out;
  }

  function creditsOf(data) {
    var crew = (data.credits && data.credits.crew) || [];
    var cast = (data.credits && data.credits.cast) || [];
    var directors = crew.filter(function (c) { return c.job === 'Director'; }).map(function (c) { return c.name; });
    return {
      cast: cast.slice(0, 12).map(function (c) { return c.name; }).filter(Boolean),
      director: directors.filter(Boolean)
    };
  }

  function runtimeOf(data, media) {
    if (media === 'tv') {
      var ep = (data.episode_run_time || [])[0];
      var seasons = data.number_of_seasons;
      if (ep) return ep + ' min';
      if (seasons) return seasons + (seasons === 1 ? ' season' : ' seasons');
      return '';
    }
    return data.runtime ? data.runtime + ' min' : '';
  }

  /* Everything the detail view can use, from one TMDB payload. */
  function extract(data, media) {
    if (!data || data.id === undefined) return null;
    var credits = creditsOf(data);
    var ar = lang() === 'ar';
    return {
      imdbId: (data.external_ids && data.external_ids.imdb_id) || '',
      overview: data.overview || '',
      overviewAr: ar ? (data.overview || '') : '',
      cast: credits.cast,
      director: credits.director,
      genre: (data.genres || []).map(function (g) { return g.name; }),
      rating: data.vote_average ? Number(data.vote_average).toFixed(1) : null,
      runtime: runtimeOf(data, media),
      poster: img(data.poster_path, 'w500'),
      backdrop: img(data.backdrop_path, 'original'),
      trailer: trailerOf(data),
      providers: providersOf(data)
    };
  }

  /* A TMDB record shaped like a Cinemeta meta, so every existing
     card and the detail view render it without special cases. */
  function toMeta(data, media) {
    var ex = extract(data, media);
    if (!ex) return null;
    var meta = {
      id: 'tmdb-' + media + '-' + data.id,
      type: media === 'tv' ? 'series' : 'movie',
      name: data.title || data.name || '',
      releaseInfo: yearOf(data),
      description: ex.overview,
      genre: ex.genre,
      cast: ex.cast,
      director: ex.director,
      runtime: ex.runtime,
      posterOverride: ex.poster,
      backdropOverride: ex.backdrop,
      __tmdbTrailer: ex.trailer,
      __providers: ex.providers
    };
    if (ex.rating) meta.imdbRating = ex.rating;
    if (ex.imdbId) meta.imdb_id = ex.imdbId;
    if (lang() === 'ar' && ex.overview) meta.__arSynopsis = true;
    return meta;
  }

  function detail(media, id) {
    var key = media + ':' + id + ':' + lang();
    if (!cache.has(key)) {
      var p = request('/' + media + '/' + encodeURIComponent(id), {
        language: lang(),
        append_to_response: 'credits,videos,watch/providers,external_ids'
      });
      cache.set(key, p);
      p.catch(function () { cache.delete(key); });
    }
    return cache.get(key);
  }

  function byImdb(imdbId) {
    if (!enabled() || !imdbId || !/^tt\d+$/.test(String(imdbId))) return Promise.resolve(null);
    var key = 'find:' + imdbId + ':' + lang();
    if (!cache.has(key)) {
      var p = request('/find/' + encodeURIComponent(imdbId), {
        external_source: 'imdb_id',
        language: lang()
      }).then(function (d) {
        var movie = (d && d.movie_results && d.movie_results[0]) || null;
        var tv = (d && d.tv_results && d.tv_results[0]) || null;
        var hit = movie ? { media: 'movie', id: movie.id } : tv ? { media: 'tv', id: tv.id } : null;
        if (!hit) return null;
        return detail(hit.media, hit.id).then(function (data) { return extract(data, hit.media); });
      });
      cache.set(key, p);
      p.catch(function () { cache.delete(key); });
    }
    return cache.get(key);
  }

  function search(query) {
    if (!enabled()) return Promise.resolve([]);
    var q = String(query || '').trim();
    if (q.length < 2) return Promise.resolve([]);
    return request('/search/multi', {
      query: q,
      language: lang(),
      include_adult: 'false',
      page: 1
    }).then(function (d) {
      var out = [];
      ((d && d.results) || []).forEach(function (r) {
        var media = r.media_type === 'tv' ? 'tv' : r.media_type === 'movie' ? 'movie' : null;
        if (!media) return;
        out.push({
          id: 'tmdb-' + media + '-' + r.id,
          type: media === 'tv' ? 'series' : 'movie',
          name: r.title || r.name || '',
          releaseInfo: (r.release_date || r.first_air_date || '').slice(0, 4),
          imdbRating: r.vote_average ? Number(r.vote_average).toFixed(1) : null,
          description: r.overview || '',
          posterOverride: img(r.poster_path, 'w342')
        });
      });
      return out.slice(0, 20);
    }).catch(function () { return []; });
  }

  purgeStored();

  window.RSMTMDB = {
    enabled: enabled,
    key: readKey,
    checkKey: checkKey,
    setKey: function (k) {
      memoryKey = String(k || '').trim();
      cache.clear();
    },
    purgeStored: purgeStored,
    search: search,
    byImdb: byImdb,
    detail: detail,
    toMeta: toMeta,
    extract: extract,
    region: REGION
  };
})();

