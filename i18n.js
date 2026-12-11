/* RSMFLIX — interface localisation (English + Arabic) */
(function () {
  'use strict';

  var STORAGE_KEY = 'rsmflix.lang';
  var SUPPORTED = ['en', 'ar'];

  var STRINGS = {
    en: {
      /* shell */
      'site.tagline': 'Movies and series, all in one place',
      'nav.home': 'Home',
      'nav.movies': 'Movies',
      'nav.series': 'Series',
      'nav.browse': 'Browse',
      'a11y.skip': 'Skip to content',
      'a11y.main': 'Main content',
      'lang.label': 'Language',
      'lang.switchTo': 'Switch to Arabic',
      'lang.current': 'English',
      'search.label': 'Search movies and series',
      'search.placeholder': 'Search movies and series',
      'search.clear': 'Clear search',
      'search.submit': 'Search',

      /* hero */
      'hero.featured': 'Featured',
      'hero.playTrailer': 'Play trailer',
      'hero.moreInfo': 'More info',
      'hero.findTrailer': 'Find trailer',
      'hero.loading': 'Loading featured title',

      /* cards and rows */
      'card.film': 'Film',
      'card.series': 'Series',
      'card.noRating': 'No rating yet',
      'card.untitled': 'Untitled',
      'row.scrollLeft': 'Scroll {name} backwards',
      'row.scrollRight': 'Scroll {name} forwards',
      'row.newReleases': 'New releases',
      'row.newThisYear': 'New in {year}',
      'row.legendary': 'Legendary classics',
      'row.trendingMovies': 'Trending movies',
      'row.trendingSeries': 'Trending series',
      'row.topRatedMovies': 'Top rated movies',
      'row.topRatedSeries': 'Top rated series',
      'row.newSeries': 'New series',
      'row.action': 'Action and adventure',
      'row.comedy': 'Comedy',
      'row.drama': 'Drama',
      'row.scifi': 'Sci-Fi',
      'row.horror': 'Horror',
      'row.animation': 'Animation',
      'row.thriller': 'Thriller',
      'row.crime': 'Crime',
      'row.romance': 'Romance',
      'row.mystery': 'Mystery',
      'row.documentary': 'Documentary',
      'row.family': 'Family',
      'row.fantasy': 'Fantasy',
      'row.classics90s': '1990s favourites',
      'row.arabicCinema': 'Arabic cinema',

      /* detail */
      'detail.close': 'Close details',
      'detail.synopsis': 'Storyline',
      'detail.synopsisAr': 'Storyline (Arabic)',
      'detail.details': 'Details',
      'detail.genres': 'Genres',
      'detail.director': 'Director',
      'detail.writer': 'Writers',
      'detail.cast': 'Cast',
      'detail.country': 'Country',
      'detail.awards': 'Awards',
      'detail.runtime': 'Runtime',
      'detail.released': 'Released',
      'detail.status': 'Status',
      'detail.trailer': 'Trailer',
      'detail.playTrailer': 'Play trailer',
      'detail.trailerNote': 'Trailer plays from YouTube. It may be region blocked or age restricted.',
      'detail.openOnYouTube': 'Open on YouTube',
      'detail.noTrailer': 'No inline trailer',
      'detail.noTrailerBody': 'This title has no trailer in the catalogue. Search YouTube instead.',
      'detail.findTrailer': 'Find trailer on YouTube',
      'detail.episodes': 'Episodes',
      'detail.season': 'Season {n}',
      'detail.specials': 'Specials',
      'detail.episodeOne': '1 episode',
      'detail.episodeMany': '{n} episodes',
      'detail.episode': 'Episode {n}',
      'detail.chooseSeason': 'Choose a season',
      'detail.noEpisodes': 'No episode list for this title.',
      'detail.loading': 'Loading details',
      'detail.error': 'This title could not be loaded.',
      'detail.errorHint': 'Check your connection and try again.',
      'detail.retry': 'Try again',
      'detail.notFound': 'We could not find this title.',
      'detail.share': 'Copy link',

      /* search */
      'search.resultsFor': 'Results for {q}',
      'search.filtered': 'Filtered catalogue',
      'search.browseAll': 'Browse the catalogue',
      'search.countOne': '1 title',
      'search.countMany': '{n} titles',
      'search.counting': 'searching',
      'search.indexing': 'Indexing catalogue: {n} titles',
      'search.indexed': '{n} titles indexed',
      'search.noResults': 'No titles matched {q}.',
      'search.noResultsFilters': 'No titles match these filters.',
      'search.tryAnother': 'Try a shorter title, another spelling, or an Arabic title.',
      'search.widen': 'Try widening the filters.',
      'search.clearFilters': 'Clear all filters',
      'search.filters': 'Filters',
      'search.apply': 'Apply filters',
      'search.clearAll': 'Clear all',
      'search.loadMore': 'Load more',
      'search.removeFilter': 'Remove filter {name}',
      'search.suggestions': 'Suggestions',
      'search.didYouMean': 'Did you mean',
      'search.fromWikipedia': 'Found via Wikipedia',
      'search.type': 'Type',
      'search.typeAll': 'All',
      'search.typeMovie': 'Movies',
      'search.typeSeries': 'Series',
      'search.genre': 'Genre',
      'search.anyGenre': 'Any genre',
      'search.year': 'Year',
      'search.from': 'From',
      'search.to': 'To',
      'search.rating': 'Minimum rating',
      'search.anyRating': 'Any rating',
      'search.ratingPlus': '{n}.0 and up',
      'search.sort': 'Sort by',
      'search.sortRelevance': 'Most relevant',
      'search.sortRating': 'Highest rated',
      'search.sortNewest': 'Newest first',
      'search.sortOldest': 'Oldest first',
      'search.sortName': 'Name (A-Z)',
      'search.yearNote': 'Year runs over the titles loaded in the index.',
      'search.error': 'Search could not reach the catalogue.',
      'search.retry': 'Retry',
      'search.emptyTitle': 'Nothing to search yet',
      'search.emptyBody': 'Type a film or series name in the search box.',

      /* states */
      'state.offline': 'You are offline. Some rows may not load.',
      'state.rowError': 'This row did not load.',
      'state.rowErrorHint': 'Check your connection and try again.',
      'state.retry': 'Retry',
      'state.notFoundTitle': 'Page not found',
      'state.notFoundBody': 'That address does not exist on RSMFLIX.',
      'state.notFoundCta': 'Back to the front page',
      'footer.note': 'Metadata from IMDb via Cinemeta, with Arabic titles and synopses from Wikipedia. RSMFLIX hosts and streams no video.',
      'footer.browse': 'Browse',
      'footer.about': 'About'
    },

    ar: {
      'site.tagline': 'أفلام ومسلسلات في مكان واحد',
      'nav.home': 'الرئيسية',
      'nav.movies': 'أفلام',
      'nav.series': 'مسلسلات',
      'nav.browse': 'تصفح',
      'a11y.skip': 'انتقل إلى المحتوى',
      'a11y.main': 'المحتوى الرئيسي',
      'lang.label': 'اللغة',
      'lang.switchTo': 'التبديل إلى الإنجليزية',
      'lang.current': 'العربية',
      'search.label': 'ابحث عن أفلام ومسلسلات',
      'search.placeholder': 'ابحث عن فيلم أو مسلسل',
      'search.clear': 'مسح البحث',
      'search.submit': 'بحث',

      'hero.featured': 'مميّز',
      'hero.playTrailer': 'شاهد الإعلان',
      'hero.moreInfo': 'مزيد من المعلومات',
      'hero.findTrailer': 'ابحث عن الإعلان',
      'hero.loading': 'جارٍ تحميل العنوان المميز',

      'card.film': 'فيلم',
      'card.series': 'مسلسل',
      'card.noRating': 'بدون تقييم',
      'card.untitled': 'بدون عنوان',
      'row.scrollLeft': 'مرّر {name} إلى اليمين',
      'row.scrollRight': 'مرّر {name} إلى اليسار',
      'row.newReleases': 'إصدارات جديدة',
      'row.newThisYear': 'جديد {year}',
      'row.legendary': 'كلاسيكيات خالدة',
      'row.trendingMovies': 'أفلام رائجة',
      'row.trendingSeries': 'مسلسلات رائجة',
      'row.topRatedMovies': 'أعلى الأفلام تقييمًا',
      'row.topRatedSeries': 'أعلى المسلسلات تقييمًا',
      'row.newSeries': 'مسلسلات جديدة',
      'row.action': 'أكشن ومغامرة',
      'row.comedy': 'كوميديا',
      'row.drama': 'دراما',
      'row.scifi': 'خيال علمي',
      'row.horror': 'رعب',
      'row.animation': 'رسوم متحركة',
      'row.thriller': 'إثارة',
      'row.crime': 'جريمة',
      'row.romance': 'رومانسي',
      'row.mystery': 'غموض',
      'row.documentary': 'وثائقي',
      'row.family': 'عائلي',
      'row.fantasy': 'فانتازيا',
      'row.classics90s': 'روائع التسعينيات',
      'row.arabicCinema': 'سينما عربية',

      'detail.close': 'إغلاق التفاصيل',
      'detail.synopsis': 'القصة',
      'detail.synopsisAr': 'القصة بالعربية',
      'detail.details': 'التفاصيل',
      'detail.genres': 'التصنيف',
      'detail.director': 'المخرج',
      'detail.writer': 'الكتابة',
      'detail.cast': 'طاقم التمثيل',
      'detail.country': 'البلد',
      'detail.awards': 'الجوائز',
      'detail.runtime': 'المدة',
      'detail.released': 'تاريخ العرض',
      'detail.status': 'الحالة',
      'detail.trailer': 'الإعلان',
      'detail.playTrailer': 'شاهد الإعلان',
      'detail.trailerNote': 'يُعرض الإعلان من يوتيوب، وقد يكون محجوبًا في بعض الدول أو مقيّدًا بالعمر.',
      'detail.openOnYouTube': 'افتح على يوتيوب',
      'detail.noTrailer': 'لا يوجد إعلان مدمج',
      'detail.noTrailerBody': 'لا يتوفر إعلان لهذا العنوان في الكتالوج. ابحث عنه على يوتيوب.',
      'detail.findTrailer': 'ابحث عن الإعلان على يوتيوب',
      'detail.episodes': 'الحلقات',
      'detail.season': 'الموسم {n}',
      'detail.specials': 'حلقات خاصة',
      'detail.episodeOne': 'حلقة واحدة',
      'detail.episodeMany': '{n} حلقة',
      'detail.episode': 'الحلقة {n}',
      'detail.chooseSeason': 'اختر موسمًا',
      'detail.noEpisodes': 'لا توجد قائمة حلقات لهذا العنوان.',
      'detail.loading': 'جارٍ تحميل التفاصيل',
      'detail.error': 'تعذّر تحميل هذا العنوان.',
      'detail.errorHint': 'تحقق من الاتصال ثم حاول مرة أخرى.',
      'detail.retry': 'إعادة المحاولة',
      'detail.notFound': 'لم نعثر على هذا العنوان.',
      'detail.share': 'نسخ الرابط',

      'search.resultsFor': 'نتائج البحث عن {q}',
      'search.filtered': 'الكتالوج المفلتر',
      'search.browseAll': 'تصفح الكتالوج',
      'search.countOne': 'عنوان واحد',
      'search.countMany': '{n} عنوان',
      'search.counting': 'جارٍ البحث',
      'search.indexing': 'جارٍ فهرسة الكتالوج: {n} عنوان',
      'search.indexed': '{n} عنوان في الفهرس',
      'search.noResults': 'لا نتائج لـ {q}.',
      'search.noResultsFilters': 'لا توجد عناوين تطابق هذه العوامل.',
      'search.tryAnother': 'جرّب عنوانًا أقصر أو كتابة مختلفة أو اسمًا بالعربية.',
      'search.widen': 'جرّب توسيع نطاق التصفية.',
      'search.clearFilters': 'مسح كل العوامل',
      'search.filters': 'تصفية',
      'search.apply': 'تطبيق التصفية',
      'search.clearAll': 'مسح الكل',
      'search.loadMore': 'المزيد',
      'search.removeFilter': 'إزالة عامل {name}',
      'search.suggestions': 'اقتراحات',
      'search.didYouMean': 'هل تقصد',
      'search.fromWikipedia': 'من ويكيبيديا',
      'search.type': 'النوع',
      'search.typeAll': 'الكل',
      'search.typeMovie': 'أفلام',
      'search.typeSeries': 'مسلسلات',
      'search.genre': 'التصنيف',
      'search.anyGenre': 'كل التصنيفات',
      'search.year': 'السنة',
      'search.from': 'من',
      'search.to': 'إلى',
      'search.rating': 'أدنى تقييم',
      'search.anyRating': 'أي تقييم',
      'search.ratingPlus': '{n}.0 وأعلى',
      'search.sort': 'ترتيب',
      'search.sortRelevance': 'الأكثر صلة',
      'search.sortRating': 'الأعلى تقييمًا',
      'search.sortNewest': 'الأحدث أولًا',
      'search.sortOldest': 'الأقدم أولًا',
      'search.sortName': 'الاسم (أ-ي)',
      'search.yearNote': 'السنة تعمل على العناوين المحمّلة في الفهرس.',
      'search.error': 'تعذّر الوصول إلى الكتالوج.',
      'search.retry': 'إعادة المحاولة',
      'search.emptyTitle': 'لا شيء للبحث بعد',
      'search.emptyBody': 'اكتب اسم فيلم أو مسلسل في خانة البحث.',

      'state.offline': 'أنت غير متصل. قد لا تُحمّل بعض الصفوف.',
      'state.rowError': 'تعذّر تحميل هذا الصف.',
      'state.rowErrorHint': 'تحقق من الاتصال ثم حاول مرة أخرى.',
      'state.retry': 'إعادة المحاولة',
      'state.notFoundTitle': 'الصفحة غير موجودة',
      'state.notFoundBody': 'هذا العنوان غير موجود على RSMFLIX.',
      'state.notFoundCta': 'العودة إلى الصفحة الرئيسية',
      'footer.note': 'البيانات من IMDb عبر Cinemeta، والعناوين والقصص العربية من ويكيبيديا. لا يستضيف RSMFLIX أي فيديو ولا يبثّه.',
      'footer.browse': 'تصفح',
      'footer.about': 'عن الموقع'
    }
  };

  /* Genre names in the interface language. Keys are Cinemeta's genre strings. */
  var GENRES = {
    ar: {
      'Action': 'أكشن', 'Adventure': 'مغامرة', 'Animation': 'رسوم متحركة', 'Biography': 'سيرة ذاتية',
      'Comedy': 'كوميديا', 'Crime': 'جريمة', 'Documentary': 'وثائقي', 'Drama': 'دراما',
      'Family': 'عائلي', 'Fantasy': 'فانتازيا', 'History': 'تاريخي', 'Horror': 'رعب',
      'Music': 'موسيقى', 'Musical': 'موسيقي', 'Mystery': 'غموض', 'Romance': 'رومانسي',
      'Sci-Fi': 'خيال علمي', 'Science Fiction': 'خيال علمي', 'Short': 'قصير', 'Sport': 'رياضة',
      'Thriller': 'إثارة', 'War': 'حرب', 'Western': 'غرب أمريكي', 'Reality-TV': 'واقع',
      'Talk-Show': 'حوار', 'Game-Show': 'مسابقات', 'News': 'أخبار', 'Adult': 'للبالغين',
      'Film-Noir': 'فيلم نوار', 'Kids': 'أطفال', 'Superhero': 'أبطال خارقون'
    }
  };

  var listeners = [];
  var lang = 'en';

  function normalizeLang(value) {
    if (!value) return null;
    var v = String(value).toLowerCase().split(/[-_]/)[0];
    return SUPPORTED.indexOf(v) >= 0 ? v : null;
  }

  function detect() {
    var fromUrl = null;
    try {
      fromUrl = normalizeLang(new URLSearchParams(location.search).get('lang'));
    } catch (e) {}
    if (fromUrl) return fromUrl;
    var stored = null;
    try { stored = normalizeLang(localStorage.getItem(STORAGE_KEY)); } catch (e) {}
    if (stored) return stored;
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    return normalizeLang(nav) || 'en';
  }

  function t(key, vars) {
    var table = STRINGS[lang] || STRINGS.en;
    var str = table[key];
    if (str === undefined) str = STRINGS.en[key];
    if (str === undefined) return key;
    if (!vars) return str;
    return str.replace(/\{(\w+)\}/g, function (m, name) {
      return vars[name] === undefined || vars[name] === null ? m : String(vars[name]);
    });
  }

  function genreName(name) {
    var table = GENRES[lang];
    if (table && table[name]) return table[name];
    return name;
  }

  /* Counts stay in Western digits: Morocco and most Arabic web interfaces use them. */
  function fmtNum(n) {
    try { return new Intl.NumberFormat('en-US').format(n); } catch (e) { return String(n); }
  }

  function dir() { return lang === 'ar' ? 'rtl' : 'ltr'; }
  function isRTL() { return lang === 'ar'; }
  function current() { return lang; }

  function applyDocument() {
    var html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', dir());
    html.classList.toggle('is-rtl', isRTL());
    var meta = document.querySelector('meta[name="description"]');
    if (meta && lang === 'ar') {
      meta.setAttribute('content', 'RSMFLIX: كتالوج أفلام ومسلسلات مع التقييمات وطاقم التمثيل والقصة والإعلانات.');
    }
  }

  function set(value, opts) {
    var next = normalizeLang(value);
    if (!next || next === lang) return false;
    lang = next;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
    applyDocument();
    listeners.forEach(function (fn) {
      try { fn(lang); } catch (e) {}
    });
    if (opts && opts.silent) return true;
    return true;
  }

  function toggle() { set(lang === 'ar' ? 'en' : 'ar'); }

  function onChange(fn) {
    listeners.push(fn);
    return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
  }

  lang = detect();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyDocument, { once: true });
  } else {
    applyDocument();
  }

  window.RSMi18n = {
    t: t,
    genre: genreName,
    num: fmtNum,
    lang: current,
    dir: dir,
    isRTL: isRTL,
    set: set,
    toggle: toggle,
    onChange: onChange,
    supported: SUPPORTED
  };
})();
