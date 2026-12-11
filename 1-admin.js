/* RSMFLIX — admin: GitHub writes for My films and catalogue overrides,
   plus the optional TMDB key. No backend: everything goes to api.github.com.
   The token and the TMDB key are held in memory for this page session only:
   never localStorage, sessionStorage, IndexedDB, cookies or the URL. */
(function () {
  'use strict';

  var I = window.RSMi18n;
  var t = function (k, v) { return I.t(k, v); };

  var OWNER = 'darkcp0';
  var REPO = 'rsmflix';
  var BRANCH = 'main';
  var API = 'https://api.github.com';
  /* Older builds saved the token in localStorage. It is a write token and
     every project on darkcp0.github.io shares this origin, so nothing here
     may persist it. The old key is kept only so it can be purged. */
  var LEGACY_TOKEN_KEY = 'rsmflix.admin.token';
  var MANIFEST = 'myfilms.json';
  var OVERRIDES = 'overrides.json';
  var SITE = './';

  var state = {
    token: '',
    user: '',
    manifest: { version: 1, films: [] },
    manifestSha: null,
    overrides: { version: 1, titles: [] },
    overridesSha: null,
    editingSlug: null,
    ovId: ''
  };

  function $(id) { return document.getElementById(id); }

  function setMsg(node, text, kind) {
    if (!node) return;
    node.textContent = text || '';
    node.className = 'msg' + (kind ? ' msg--' + kind : '');
  }

  function fmtSize(bytes) {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function slugify(text) {
    var s = String(text || '').toLowerCase();
    try { s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    s = s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
    return s;
  }

  function b64encodeBytes(bytes) {
    var chunk = 0x8000;
    var out = '';
    for (var i = 0; i < bytes.length; i += chunk) {
      out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(out);
  }

  function b64encodeText(text) {
    return b64encodeBytes(new TextEncoder().encode(text));
  }

  function b64decodeText(b64) {
    var bin = atob(String(b64 || '').replace(/\s+/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function readFileBytes(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        resolve(new Uint8Array(reader.result));
      };
      reader.onerror = function () { reject(new Error('read-failed')); };
      reader.readAsArrayBuffer(file);
    });
  }

  function encPath(path) {
    return path.split('/').map(encodeURIComponent).join('/');
  }

  /* ---------------- GitHub API ---------------- */

  function api(path, opts) {
    opts = opts || {};
    var headers = {
      'Authorization': 'Bearer ' + state.token,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };
    if (opts.body) headers['Content-Type'] = 'application/json';
    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store'
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) {}
        if (!res.ok) {
          var err = new Error((data && data.message) || ('HTTP ' + res.status));
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  function readJsonFile(path) {
    return api('/repos/' + OWNER + '/' + REPO + '/contents/' + encPath(path) + '?ref=' + BRANCH)
      .then(function (file) {
        var text = b64decodeText(file.content || '');
        var data = {};
        try { data = text ? JSON.parse(text) : {}; } catch (e) { data = {}; }
        return { data: data, sha: file.sha };
      })
      .catch(function (err) {
        if (err.status === 404) return { data: null, sha: null };
        throw err;
      });
  }

  function writeJsonFile(path, data, message, sha) {
    var body = {
      message: message,
      content: b64encodeText(JSON.stringify(data, null, 2) + '\n'),
      branch: BRANCH
    };
    if (sha) body.sha = sha;
    return api('/repos/' + OWNER + '/' + REPO + '/contents/' + encPath(path), {
      method: 'PUT',
      body: body
    });
  }

  function fileSha(path) {
    return api('/repos/' + OWNER + '/' + REPO + '/contents/' + encPath(path) + '?ref=' + BRANCH)
      .then(function (file) { return file.sha; })
      .catch(function (err) {
        if (err.status === 404) return null;
        throw err;
      });
  }

  /* Upload with real progress: XHR reports the body as it goes out. */
  function putFile(path, bytes, message, onProgress) {
    return fileSha(path).then(function (sha) {
      return new Promise(function (resolve, reject) {
        var body = {
          message: message,
          content: b64encodeBytes(bytes),
          branch: BRANCH
        };
        if (sha) body.sha = sha;
        var xhr = new XMLHttpRequest();
        xhr.open('PUT', API + '/repos/' + OWNER + '/' + REPO + '/contents/' + encPath(path));
        xhr.setRequestHeader('Authorization', 'Bearer ' + state.token);
        xhr.setRequestHeader('Accept', 'application/vnd.github+json');
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.upload.onprogress = function (e) {
          if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
        };
        xhr.onload = function () {
          var data = null;
          try { data = JSON.parse(xhr.responseText); } catch (e) {}
          if (xhr.status >= 200 && xhr.status < 300) { resolve(data); return; }
          var err = new Error((data && data.message) || ('HTTP ' + xhr.status));
          err.status = xhr.status;
          reject(err);
        };
        xhr.onerror = function () { reject(new Error('network')); };
        xhr.send(JSON.stringify(body));
      });
    });
  }

  function deleteFile(path, message) {
    return fileSha(path).then(function (sha) {
      if (!sha) return null;
      return api('/repos/' + OWNER + '/' + REPO + '/contents/' + encPath(path), {
        method: 'DELETE',
        body: { message: message, sha: sha, branch: BRANCH }
      });
    });
  }

  /* ---------------- connection ---------------- */

  /* The token lives in state.token, in memory, until the tab is closed or
     reloaded. Nothing writes it to storage. */
  function purgeStoredToken() {
    try { localStorage.removeItem(LEGACY_TOKEN_KEY); } catch (e) {}
    try { sessionStorage.removeItem(LEGACY_TOKEN_KEY); } catch (e) {}
  }

  function forgetToken() {
    purgeStoredToken();
    state.token = '';
    state.user = '';
    $('app').hidden = true;
    $('gate-panel').hidden = false;
    $('token-input').value = '';
    setMsg($('gate-msg'), '', '');
  }

  function connect(token) {
    state.token = String(token || '').trim();
    if (!state.token) {
      setMsg($('gate-msg'), t('admin.tokenBad'), 'err');
      return Promise.resolve(false);
    }
    setMsg($('gate-msg'), t('admin.tokenConnecting'), 'busy');
    return api('/repos/' + OWNER + '/' + REPO).then(function (repo) {
      var perms = repo && repo.permissions;
      if (perms && perms.push === false) {
        setMsg($('gate-msg'), t('admin.tokenNoWrite'), 'err');
        return false;
      }
      return api('/user').then(function (user) {
        return (user && user.login) || 'darkcp0';
      }).catch(function () { return 'darkcp0'; }).then(function (login) {
        state.user = login;
        setMsg($('gate-msg'), '', '');
        enterApp();
        return true;
      });
    }).catch(function (err) {
      state.token = '';
      if (err && (err.status === 401 || err.status === 403)) setMsg($('gate-msg'), t('admin.tokenBad'), 'err');
      else if (err && err.status === 404) setMsg($('gate-msg'), t('admin.tokenNoWrite'), 'err');
      else setMsg($('gate-msg'), t('admin.tokenNet'), 'err');
      return false;
    });
  }

  function enterApp() {
    $('gate-panel').hidden = true;
    $('app').hidden = false;
    $('status-user').textContent = t('admin.connected', { user: state.user || 'darkcp0' });
    $('status-repo').textContent = t('admin.repo', { repo: OWNER + '/' + REPO, branch: BRANCH });
    refreshAll();
    renderTmdbState();
  }

  function refreshAll() {
    return Promise.all([loadManifest(), loadOverrides()]).then(function () {
      renderFilms();
      renderOverrides();
    }).catch(function (err) {
      setMsg($('save-msg'), t('admin.errGeneric', { message: (err && err.message) || '' }), 'err');
    });
  }

  /* ---------------- TMDB key (browser only) ---------------- */

  function renderTmdbState() {
    var on = window.RSMTMDB && window.RSMTMDB.enabled();
    setMsg($('tmdb-msg'), on ? t('admin.tmdbOn') : t('admin.tmdbOff'), on ? 'ok' : '');
    if (on) {
      var k = window.RSMTMDB.key();
      $('tmdb-input').value = '';
      $('tmdb-input').placeholder = k.slice(0, 10) + '…';
    } else {
      $('tmdb-input').placeholder = t('admin.tmdbPlaceholder');
    }
  }

  function saveTmdbKey(value) {
    var k = String(value || '').trim();
    if (!k) { setMsg($('tmdb-msg'), t('admin.tmdbBad'), 'err'); return; }
    setMsg($('tmdb-msg'), t('admin.tmdbChecking'), 'busy');
    window.RSMTMDB.checkKey(k).then(function () {
      window.RSMTMDB.setKey(k);
      renderTmdbState();
      setMsg($('tmdb-msg'), t('admin.tmdbOn'), 'ok');
    }).catch(function (err) {
      var msg = err && err.message === 'tmdb-invalid' ? t('admin.tmdbBad') : t('admin.errNetwork');
      setMsg($('tmdb-msg'), msg, 'err');
    });
  }

  /* ---------------- language ---------------- */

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
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      var active = btn.getAttribute('data-lang') === I.lang();
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.toggle('is-active', active);
    });
    document.title = t('admin.pageTitle');
    $('slug-hint').textContent = t('admin.slugHint', { slug: ($('f-slug').value || 'my-film') });
  }

  function wireLanguage() {
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-lang');
        if (next === I.lang()) return;
        I.set(next);
        applyStatic();
        if (!$('app').hidden) {
          renderFilms();
          renderOverrides();
          renderTmdbState();
          if (state.editingSlug) $('film-form-title').textContent = t('admin.editTitle');
        }
      });
    });
    applyStatic();
  }

  /* ---------------- step log ---------------- */

  function StepLog(host) {
    this.host = host;
    this.rows = {};
    host.hidden = false;
    host.textContent = '';
  }
  StepLog.prototype.add = function (id, label) {
    var state = document.createElement('span');
    state.className = 'step-state';
    state.textContent = '·';
    var text = document.createElement('span');
    text.textContent = label;
    var row = document.createElement('div');
    row.className = 'step-row';
    row.appendChild(state);
    row.appendChild(text);
    this.host.appendChild(row);
    this.rows[id] = { row: row, state: state, text: text };
    return this.rows[id];
  };
  StepLog.prototype.start = function (id) {
    var r = this.rows[id];
    if (!r) return;
    r.row.className = 'step-row is-active';
    r.state.textContent = '•';
  };
  StepLog.prototype.progress = function (id, pct) {
    var r = this.rows[id];
    if (!r) return;
    var bar = r.row.querySelector('.bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'bar';
      bar.appendChild(document.createElement('span'));
      r.row.appendChild(bar);
    }
    bar.firstChild.style.width = Math.max(0, Math.min(100, Math.round(pct * 100))) + '%';
  };
  StepLog.prototype.done = function (id) {
    var r = this.rows[id];
    if (!r) return;
    r.row.className = 'step-row is-done';
    r.state.textContent = '✓';
  };
  StepLog.prototype.fail = function (id) {
    var r = this.rows[id];
    if (!r) return;
    r.row.className = 'step-row is-error';
    r.state.textContent = '✕';
  };

  function errText(err) {
    if (!err) return t('admin.errNetwork');
    if (err.status === 401 || err.status === 403) return t('admin.errAuth');
    if (err.status === 413) return t('admin.errTooBig');
    if (err.status === 422) return t('admin.errGeneric', { message: err.message || '422' });
    if (err.message === 'network') return t('admin.errNetwork');
    return t('admin.errGeneric', { message: err.message || '' });
  }

  /* ---------------- My films ---------------- */

  function loadManifest() {
    return readJsonFile(MANIFEST).then(function (res) {
      var data = res.data;
      if (!data || !Array.isArray(data.films)) data = { version: 1, films: [] };
      state.manifest = data;
      state.manifestSha = res.sha;
    });
  }

  function films() { return (state.manifest && state.manifest.films) || []; }

  function renderFilms() {
    var list = $('film-list');
    var items = films();
    list.textContent = '';
    $('films-empty').hidden = items.length > 0;
    items.forEach(function (film) {
      var li = document.createElement('li');
      li.className = 'film-item';

      var img = document.createElement('img');
      img.className = 'film-thumb';
      img.alt = '';
      img.loading = 'lazy';
      if (film.poster) img.src = film.poster;
      li.appendChild(img);

      var meta = document.createElement('div');
      meta.className = 'film-meta';
      var name = document.createElement('div');
      name.className = 'film-name';
      name.textContent = film.title || film.slug;
      var sub = document.createElement('div');
      sub.className = 'film-sub';
      sub.textContent = [film.year || '', film.videoKind === 'external' ? 'URL' : 'MP4', '#' + film.slug]
        .filter(Boolean).join(' · ');
      meta.appendChild(name);
      meta.appendChild(sub);
      li.appendChild(meta);

      var actions = document.createElement('div');
      actions.className = 'film-actions';

      var view = document.createElement('a');
      view.className = 'btn btn-ghost btn-small';
      view.href = SITE + '#/my/' + encodeURIComponent(film.slug);
      view.target = '_blank';
      view.rel = 'noopener';
      view.textContent = t('admin.view');
      actions.appendChild(view);

      var edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn btn-ghost btn-small';
      edit.textContent = t('admin.edit');
      edit.addEventListener('click', function () { startEdit(film); });
      actions.appendChild(edit);

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn-ghost btn-small';
      del.textContent = t('admin.delete');
      del.addEventListener('click', function () { removeFilm(film); });
      actions.appendChild(del);

      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  function resetForm() {
    state.editingSlug = null;
    $('film-form').reset();
    $('film-form-title').textContent = t('admin.newTitle');
    $('save-btn').textContent = t('admin.save');
    $('cancel-edit').hidden = true;
    $('poster-name').textContent = t('admin.fileNone');
    $('video-name').textContent = t('admin.fileNone');
    $('poster-warn').hidden = true;
    $('video-warn').hidden = true;
    $('save-log').hidden = true;
    setMsg($('save-msg'), '', '');
    $('slug-hint').textContent = t('admin.slugHint', { slug: 'my-film' });
  }

  function startEdit(film) {
    resetForm();
    state.editingSlug = film.slug;
    $('f-title').value = film.title || '';
    $('f-title-ar').value = film.titleAr || '';
    $('f-year').value = film.year || '';
    $('f-slug').value = film.slug || '';
    $('f-desc').value = film.description || '';
    $('f-desc-ar').value = film.descriptionAr || '';
    if (film.videoKind === 'external') $('f-video-url').value = film.video || '';
    if (film.poster && /^https?:/i.test(film.poster)) $('f-poster-url').value = film.poster;
    $('film-form-title').textContent = t('admin.editTitle');
    $('save-btn').textContent = t('admin.saveChanges');
    $('cancel-edit').hidden = false;
    $('slug-hint').textContent = t('admin.slugHint', { slug: film.slug });
    $('film-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function extOf(file, fallback) {
    var name = String((file && file.name) || '');
    var m = name.match(/\.([A-Za-z0-9]{2,5})$/);
    return m ? m[1].toLowerCase() : fallback;
  }

  function saveFilm(event) {
    event.preventDefault();
    var title = $('f-title').value.trim();
    var year = $('f-year').value.trim();
    var desc = $('f-desc').value.trim();
    var descAr = $('f-desc-ar').value.trim();
    var posterFile = $('f-poster-file').files[0] || null;
    var videoFile = $('f-video-file').files[0] || null;
    var posterUrl = $('f-poster-url').value.trim();
    var videoUrl = $('f-video-url').value.trim();
    var existing = null;
    films().forEach(function (f) { if (f.slug === state.editingSlug) existing = f; });

    setMsg($('save-msg'), '', '');

    if (!title) { setMsg($('save-msg'), t('admin.errTitle'), 'err'); $('f-title').focus(); return; }
    if (year && !/^\d{4}$/.test(year)) { setMsg($('save-msg'), t('admin.errYear'), 'err'); return; }
    var hasVideo = !!(videoFile || videoUrl || (existing && existing.video));
    if (!hasVideo) { setMsg($('save-msg'), t('admin.errVideo'), 'err'); return; }

    if (videoFile && videoFile.size > 100 * 1024 * 1024) {
      setMsg($('save-msg'), t('admin.errTooBig'), 'err');
      return;
    }
    if (videoFile && videoFile.size > 90 * 1024 * 1024) {
      if (!window.confirm(t('admin.sizeWarn', { size: fmtSize(videoFile.size) }))) return;
    }

    var slug = slugify($('f-slug').value || title) || ('film-' + Date.now());
    var clash = null;
    films().forEach(function (f) { if (f.slug === slug && f.slug !== state.editingSlug) clash = f; });
    if (clash) { setMsg($('save-msg'), t('admin.errSlugTaken'), 'err'); return; }

    var entry = {
      slug: slug,
      title: title,
      titleAr: $('f-title-ar').value.trim(),
      year: year,
      description: desc,
      descriptionAr: descAr,
      poster: existing ? existing.poster || '' : '',
      video: existing ? existing.video || '' : '',
      videoKind: existing ? existing.videoKind || 'file' : 'file',
      added: (existing && existing.added) || new Date().toISOString(),
      updated: new Date().toISOString()
    };

    var log = new StepLog($('save-log'));
    if (posterFile) log.add('poster', t('admin.stepPoster'));
    if (videoFile) log.add('video', t('admin.stepVideo'));
    log.add('manifest', t('admin.stepManifest'));

    $('save-btn').disabled = true;
    setMsg($('save-msg'), t('admin.saving'), 'busy');

    var chain = Promise.resolve();

    if (posterFile) {
      chain = chain.then(function () {
        log.start('poster');
        return readFileBytes(posterFile).then(function (bytes) {
          var path = 'films/' + slug + '/poster.' + extOf(posterFile, 'jpg');
          return putFile(path, bytes, 'Poster for ' + title, function (p) { log.progress('poster', p); })
            .then(function () { entry.poster = path; log.done('poster'); });
        });
      });
    } else if (posterUrl) {
      entry.poster = posterUrl;
    }

    if (videoFile) {
      chain = chain.then(function () {
        log.start('video');
        return readFileBytes(videoFile).then(function (bytes) {
          var path = 'films/' + slug + '/video.' + extOf(videoFile, 'mp4');
          return putFile(path, bytes, 'Video for ' + title, function (p) { log.progress('video', p); })
            .then(function () { entry.video = path; entry.videoKind = 'file'; log.done('video'); });
        });
      });
    } else if (videoUrl) {
      entry.video = videoUrl;
      entry.videoKind = 'external';
    }

    chain = chain.then(function () {
      log.start('manifest');
      var list = films().filter(function (f) { return f.slug !== slug; });
      list.push(entry);
      var next = { version: 1, updated: new Date().toISOString(), films: list };
      var message = (state.editingSlug ? 'Update film: ' : 'Add film: ') + title;
      return writeJsonFile(MANIFEST, next, message, state.manifestSha).then(function (res) {
        state.manifest = next;
        state.manifestSha = res && res.content ? res.content.sha : state.manifestSha;
        log.done('manifest');
      });
    });

    chain.then(function () {
      $('save-btn').disabled = false;
      setMsg($('save-msg'), t('admin.saved'), 'ok');
      resetForm();
      renderFilms();
    }).catch(function (err) {
      $('save-btn').disabled = false;
      var active = $('save-log').querySelector('.step-row.is-active');
      if (active) { active.className = 'step-row is-error'; active.querySelector('.step-state').textContent = '✕'; }
      setMsg($('save-msg'), errText(err), 'err');
      loadManifest().then(renderFilms).catch(function () {});
    });
  }

  function removeFilm(film) {
    if (!window.confirm(t('admin.deleteConfirm', { title: film.title || film.slug }))) return;
    setMsg($('save-msg'), t('admin.deleting'), 'busy');
    var log = new StepLog($('save-log'));
    log.add('files', t('admin.stepDelete'));
    log.add('manifest', t('admin.stepManifest'));
    log.start('files');

    api('/repos/' + OWNER + '/' + REPO + '/contents/' + encPath('films/' + film.slug) + '?ref=' + BRANCH)
      .then(function (listing) {
        var files = Array.isArray(listing) ? listing : [];
        return files.reduce(function (p, f) {
          return p.then(function () {
            return deleteFile(f.path, 'Remove film files: ' + (film.title || film.slug)).catch(function () {});
          });
        }, Promise.resolve());
      })
      .catch(function () {})
      .then(function () {
        log.done('files');
        log.start('manifest');
        var list = films().filter(function (f) { return f.slug !== film.slug; });
        var next = { version: 1, updated: new Date().toISOString(), films: list };
        return writeJsonFile(MANIFEST, next, 'Remove film: ' + (film.title || film.slug), state.manifestSha)
          .then(function (res) {
            state.manifest = next;
            state.manifestSha = res && res.content ? res.content.sha : state.manifestSha;
            log.done('manifest');
          });
      })
      .then(function () {
        setMsg($('save-msg'), t('admin.deleted'), 'ok');
        renderFilms();
        if (state.editingSlug === film.slug) resetForm();
      })
      .catch(function (err) {
        setMsg($('save-msg'), errText(err), 'err');
        loadManifest().then(renderFilms).catch(function () {});
      });
  }

  /* ---------------- Catalogue overrides ---------------- */

  function loadOverrides() {
    return readJsonFile(OVERRIDES).then(function (res) {
      var data = res.data;
      if (!data || !Array.isArray(data.titles)) data = { version: 1, titles: [] };
      state.overrides = data;
      state.overridesSha = res.sha;
    });
  }

  function overrideList() { return (state.overrides && state.overrides.titles) || []; }

  function overrideById(id) {
    var found = null;
    overrideList().forEach(function (o) { if (o.id === id) found = o; });
    return found;
  }

  function renderOverrides() {
    var list = $('ov-list');
    var items = overrideList();
    list.textContent = '';
    $('ov-empty').hidden = items.length > 0;
    items.forEach(function (o) {
      var li = document.createElement('li');
      li.className = 'film-item';

      var meta = document.createElement('div');
      meta.className = 'film-meta';
      var name = document.createElement('div');
      name.className = 'film-name';
      name.textContent = o.title || o.id;
      var sub = document.createElement('div');
      sub.className = 'film-sub';
      sub.textContent = [o.id, o.hidden ? t('admin.ovHiddenTag') : ''].filter(Boolean).join(' · ');
      meta.appendChild(name);
      meta.appendChild(sub);
      li.appendChild(meta);

      var actions = document.createElement('div');
      actions.className = 'film-actions';

      var edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn btn-ghost btn-small';
      edit.textContent = t('admin.edit');
      edit.addEventListener('click', function () {
        $('ov-id').value = o.id;
        openOverrideEditor(o.id, null);
      });
      actions.appendChild(edit);

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn-ghost btn-small';
      del.textContent = t('admin.delete');
      del.addEventListener('click', function () { removeOverride(o); });
      actions.appendChild(del);

      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  function cinemetaMeta(id) {
    var base = 'https://v3-cinemeta.strem.io/meta/';
    var tryType = function (type) {
      return fetch(base + type + '/' + encodeURIComponent(id) + '.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { return d && d.meta ? { meta: d.meta, type: type } : null; })
        .catch(function () { return null; });
    };
    return tryType('movie').then(function (hit) { return hit || tryType('series'); });
  }

  function openOverrideEditor(id, found) {
    state.ovId = id;
    var existing = overrideById(id) || {};
    $('ov-editor').hidden = false;
    $('ov-id').value = id;

    var poster = $('ov-poster');
    var current = (found && found.meta) || {};
    var posterSrc = existing.poster || current.poster || '';
    poster.src = posterSrc;
    poster.alt = '';
    poster.hidden = !posterSrc;
    $('ov-now').textContent = existing.title || current.name || id;
    $('ov-type').textContent = found
      ? (found.type === 'series' ? t('card.series') : t('card.film')) + (current.releaseInfo ? ' · ' + String(current.releaseInfo).slice(0, 4) : '')
      : t('admin.ovUnknown');

    $('ov-title-input').value = existing.title || '';
    $('ov-title-ar').value = existing.titleAr || '';
    $('ov-desc').value = existing.description || '';
    $('ov-desc-ar').value = existing.descriptionAr || '';
    $('ov-poster-url').value = existing.poster || '';
    $('ov-hide').checked = !!existing.hidden;
    setMsg($('ov-save-msg'), '', '');
    $('ov-log').hidden = true;
    $('ov-editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function saveOverride() {
    var id = String($('ov-id').value || '').trim();
    if (!/^tt\d{5,}$/.test(id)) { setMsg($('ov-msg'), t('admin.ovNeedId'), 'err'); return; }
    var entry = {
      id: id,
      title: $('ov-title-input').value.trim(),
      titleAr: $('ov-title-ar').value.trim(),
      description: $('ov-desc').value.trim(),
      descriptionAr: $('ov-desc-ar').value.trim(),
      poster: $('ov-poster-url').value.trim(),
      hidden: $('ov-hide').checked
    };
    var empty = !entry.title && !entry.titleAr && !entry.description && !entry.descriptionAr && !entry.poster && !entry.hidden;
    var list = overrideList().filter(function (o) { return o.id !== id; });
    if (!empty) list.push(entry);

    var next = { version: 1, updated: new Date().toISOString(), titles: list };
    var log = new StepLog($('ov-log'));
    log.add('manifest', t('admin.stepManifest'));
    log.start('manifest');

    writeJsonFile(OVERRIDES, next, (empty ? 'Clear override: ' : 'Override title: ') + id, state.overridesSha)
      .then(function (res) {
        state.overrides = next;
        state.overridesSha = res && res.content ? res.content.sha : state.overridesSha;
        log.done('manifest');
        setMsg($('ov-save-msg'), t('admin.ovSaved'), 'ok');
        renderOverrides();
      })
      .catch(function (err) {
        log.fail('manifest');
        setMsg($('ov-save-msg'), errText(err), 'err');
        loadOverrides().then(renderOverrides).catch(function () {});
      });
  }

  function removeOverride(o) {
    if (!window.confirm(t('admin.ovRemoveConfirm', { title: o.title || o.id }))) return;
    var list = overrideList().filter(function (x) { return x.id !== o.id; });
    var next = { version: 1, updated: new Date().toISOString(), titles: list };
    writeJsonFile(OVERRIDES, next, 'Remove override: ' + o.id, state.overridesSha)
      .then(function (res) {
        state.overrides = next;
        state.overridesSha = res && res.content ? res.content.sha : state.overridesSha;
        setMsg($('ov-msg'), t('admin.ovRemoved'), 'ok');
        renderOverrides();
        if (state.ovId === o.id) $('ov-editor').hidden = true;
      })
      .catch(function (err) {
        setMsg($('ov-msg'), errText(err), 'err');
        loadOverrides().then(renderOverrides).catch(function () {});
      });
  }

  /* ---------------- wiring ---------------- */

  var MB = 1024 * 1024;

  function fileChanged(input, nameEl, warnEl) {
    var f = input.files && input.files[0];
    if (!f) {
      nameEl.textContent = t('admin.fileNone');
      warnEl.hidden = true;
      return;
    }
    nameEl.textContent = f.name + ' · ' + fmtSize(f.size);
    if (f.size > 100 * MB) {
      warnEl.textContent = t('admin.sizeBlock', { size: fmtSize(f.size) });
      warnEl.className = 'warn';
      warnEl.hidden = false;
    } else if (f.size > 90 * MB) {
      warnEl.textContent = t('admin.sizeWarn', { size: fmtSize(f.size) });
      warnEl.className = 'warn';
      warnEl.hidden = false;
    } else if (f.size > 25 * MB) {
      warnEl.textContent = t('admin.sizeBig', { size: fmtSize(f.size) });
      warnEl.className = 'warn warn--soft';
      warnEl.hidden = false;
    } else {
      warnEl.hidden = true;
    }
  }

  function wire() {
    $('token-form').addEventListener('submit', function (e) {
      e.preventDefault();
      connect($('token-input').value);
    });

    $('btn-forget').addEventListener('click', forgetToken);
    $('btn-change-token').addEventListener('click', function () {
      $('app').hidden = true;
      $('gate-panel').hidden = false;
      $('token-input').value = '';
      setMsg($('gate-msg'), '', '');
      $('token-input').focus();
    });

    $('tmdb-form').addEventListener('submit', function (e) {
      e.preventDefault();
      saveTmdbKey($('tmdb-input').value);
    });
    $('tmdb-clear').addEventListener('click', function () {
      window.RSMTMDB.setKey('');
      $('tmdb-input').value = '';
      renderTmdbState();
      setMsg($('tmdb-msg'), t('admin.tmdbOff'), '');
    });

    $('film-form').addEventListener('submit', saveFilm);
    $('cancel-edit').addEventListener('click', resetForm);
    $('reset-form').addEventListener('click', resetForm);

    $('f-title').addEventListener('input', function () {
      if (state.editingSlug) return;
      if (!$('f-slug').value || $('f-slug').dataset.auto !== 'off') {
        $('f-slug').value = slugify($('f-title').value);
        $('f-slug').dataset.auto = 'on';
        $('slug-hint').textContent = t('admin.slugHint', { slug: $('f-slug').value || 'my-film' });
      }
    });
    $('f-slug').addEventListener('input', function () {
      $('f-slug').dataset.auto = 'off';
      $('slug-hint').textContent = t('admin.slugHint', { slug: $('f-slug').value || 'my-film' });
    });

    $('f-poster-file').addEventListener('change', function () {
      fileChanged(this, $('poster-name'), $('poster-warn'));
    });
    $('f-video-file').addEventListener('change', function () {
      fileChanged(this, $('video-name'), $('video-warn'));
    });

    $('ov-lookup').addEventListener('submit', function (e) {
      e.preventDefault();
      var id = String($('ov-id').value || '').trim();
      if (!/^tt\d{5,}$/.test(id)) { setMsg($('ov-msg'), t('admin.ovNeedId'), 'err'); return; }
      setMsg($('ov-msg'), t('admin.ovLooking'), 'busy');
      cinemetaMeta(id).then(function (found) {
        setMsg($('ov-msg'), found ? '' : t('admin.ovUnknown'), found ? '' : 'err');
        openOverrideEditor(id, found);
      });
    });

    $('ov-save').addEventListener('click', saveOverride);
    $('ov-cancel').addEventListener('click', function () {
      $('ov-editor').hidden = true;
      $('ov-id').value = '';
      setMsg($('ov-msg'), '', '');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    purgeStoredToken();
    wireLanguage();
    wire();
    renderTmdbState();
  });
})();

