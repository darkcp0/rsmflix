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
      'footer.about': 'About',

      /* my films */
      'row.myfilms': 'My films',
      'myfilm.badge': 'My film',
      'myfilm.play': 'Play film',
      'myfilm.fullscreen': 'Full screen',
      'myfilm.story': 'About this film',
      'myfilm.openVideo': 'Open the video',
      'myfilm.loading': 'Loading film',
      'myfilm.playerError': 'The video did not load.',
      'myfilm.playerErrorBody': 'The link may be wrong or the file may be missing. Open it directly to check.',
      'myfilm.notFound': 'This film is not here.',
      'myfilm.notFoundBody': 'It may have been removed from My films.',
      'myfilm.embedNote': 'This film plays from an external player.',
      'footer.admin': 'Admin',

      /* admin page */
      'admin.pageTitle': 'Admin — RSMFLIX',
      'admin.heading': 'Film admin',
      'admin.intro': 'Add your own films here. Each one appears in a "My films" row on the front page, and anyone visiting the site can watch it.',
      'admin.backToSite': 'Back to the site',
      'admin.gateTitle': 'Connect with a GitHub token',
      'admin.gateIntro': 'This page writes to the repository darkcp0/rsmflix through the GitHub API, so it needs a fine-grained personal access token. The token is held in memory for this tab only and is sent only to api.github.com. It is gone when you close or reload the tab, so you paste it again next time.',
      'admin.step1': 'Open GitHub, then Settings, Developer settings, Personal access tokens, Fine-grained tokens, Generate new token.',
      'admin.step2': 'Repository access: Only select repositories, then darkcp0/rsmflix.',
      'admin.step3': 'Permissions, Repository permissions, Contents: Read and write. Nothing else is needed.',
      'admin.step4': 'Generate the token, copy it (it starts with github_pat_) and paste it below.',
      'admin.openTokenPage': 'Open GitHub token settings',
      'admin.tokenLabel': 'Personal access token',
      'admin.tokenPlaceholder': 'github_pat_…',
      'admin.tokenSave': 'Save and connect',
      'admin.tokenConnecting': 'Checking the token…',
      'admin.tokenBad': 'GitHub did not accept this token. Check that you copied all of it and that it has not expired.',
      'admin.tokenNoWrite': 'This token can read the repository but not write to it. Give it Contents: Read and write.',
      'admin.tokenNet': 'Could not reach api.github.com. Check your connection and try again.',
      'admin.tokenNote': 'The token is kept only until you close this tab: nothing saves it on this device, so you paste it again next time. It is a write token, and every project on darkcp0.github.io shares one origin, so any other page there could read a saved copy. It goes only to api.github.com, it is never written into the site or the repository, and you never share it in chat or anywhere else. The TMDB key below is different: it can only read public catalogue data, so this device remembers it.',
      'admin.connected': 'Connected as @{user}',
      'admin.repo': 'Repository {repo}, branch {branch}',
      'admin.changeToken': 'Change token',
      'admin.forget': 'Forget token',
      'admin.refresh': 'Reload list',
      'admin.listTitle': 'Your films',
      'admin.count': '{n} films',
      'admin.emptyTitle': 'No films yet',
      'admin.emptyBody': 'Start with the form below: the title, then a poster image and the video file (or paste links), then press Save film. Your film appears in the "My films" row on the front page once GitHub publishes the change.',
      'admin.newTitle': 'Add a film',
      'admin.editTitle': 'Edit film',
      'admin.edit': 'Edit',
      'admin.view': 'View',
      'admin.delete': 'Delete',
      'admin.deleteConfirm': 'Delete "{title}"? It is removed from the site and its files are deleted from the repository.',
      'admin.deleting': 'Deleting…',
      'admin.deleted': 'Deleted. The site updates in about a minute.',
      'admin.fieldTitle': 'Title',
      'admin.fieldTitleAr': 'Arabic title (optional)',
      'admin.fieldYear': 'Year',
      'admin.fieldDescription': 'Description',
      'admin.fieldDescriptionAr': 'Arabic description (optional)',
      'admin.fieldSlug': 'Link name',
      'admin.slugHint': 'The film link is #/my/{slug}. Lowercase letters, numbers and dashes.',
      'admin.posterLabel': 'Poster image',
      'admin.posterFile': 'Upload an image',
      'admin.posterUrl': 'or paste an image URL',
      'admin.videoLabel': 'Video',
      'admin.videoFile': 'Upload the video file',
      'admin.videoUrl': 'or paste a video URL',
      'admin.videoHint': 'A direct .mp4 file plays in the site player. A YouTube or Vimeo link is embedded.',
      'admin.fileNone': 'No file chosen',
      'admin.save': 'Save film',
      'admin.saveChanges': 'Save changes',
      'admin.saving': 'Saving…',
      'admin.cancel': 'Cancel',
      'admin.reset': 'Start a new film',
      'admin.saved': 'Saved. GitHub Pages publishes the change in about a minute.',
      'admin.savedLink': 'Open the site',
      'admin.errTitle': 'Add a title.',
      'admin.errVideo': 'Add the video: upload a file or paste a URL.',
      'admin.errYear': 'The year must be four digits.',
      'admin.errSlug': 'The link name can only use lowercase letters, numbers and dashes.',
      'admin.errSlugTaken': 'Another film already uses this link name.',
      'admin.errGeneric': 'GitHub refused the request: {message}',
      'admin.errNetwork': 'The request did not go through. Check your connection and try again.',
      'admin.errAuth': 'The token is no longer valid. Paste a new one.',
      'admin.errTooBig': 'GitHub refuses files over 100 MB. Compress the video, or upload it elsewhere and paste the URL.',
      'admin.sizeWarn': 'This file is {size}. GitHub refuses files over 100 MB, and large videos make the page slow on phones. Upload it anyway?',
      'admin.sizeBlock': 'This file is {size}, over the 100 MB limit GitHub enforces. The upload would fail. Use a video URL, or compress the video first.',
      'admin.sizeBig': 'This file is {size}. It can upload, but GitHub Pages has a 1 GB site limit and big videos are slow on mobile data. A video URL is usually the better choice.',
      'admin.uploadAnyway': 'Upload anyway',
      'admin.stepPreparing': 'Preparing {name}…',
      'admin.stepPoster': 'Uploading poster',
      'admin.stepVideo': 'Uploading video',
      'admin.stepManifest': 'Updating myfilms.json',
      'admin.stepDelete': 'Deleting files',
      'admin.stepDone': 'Done',
      'admin.stepFailed': 'Failed',
      'admin.manifestNote': 'The list lives in myfilms.json at the repository root.',
      'detail.where': 'Where to watch (Morocco)',
      'detail.whereNote': 'Streaming availability for Morocco from TMDB. It changes often.',
      'admin.tmdbTitle': 'TMDB key (optional)',
      'admin.tmdbIntro': 'TMDB adds richer details: cast, Arabic synopses, trailers and the streaming services that carry a title in Morocco. This key can only read public catalogue data, so this device remembers it and it keeps working after you close the tab; visitors without it still get the catalogue exactly as before.',
      'admin.tmdbSteps': 'Create a free account on themoviedb.org, open Settings, API, request an API key as a developer, then copy the API Key (v3 auth) or the API Read Access Token (v4 auth).',
      'admin.tmdbOpen': 'Open TMDB API settings',
      'admin.tmdbLabel': 'API key or read token',
      'admin.tmdbPlaceholder': 'v3 key or v4 read token',
      'admin.tmdbSave': 'Save key',
      'admin.tmdbClear': 'Remove key',
      'admin.tmdbOn': 'TMDB is on for this device.',
      'admin.tmdbOff': 'No TMDB key. The site uses the catalogue only.',
      'admin.tmdbChecking': 'Checking the key…',
      'admin.tmdbBad': 'TMDB refused this key. Check that you copied all of it.',
      'admin.ovTitle': 'Catalogue overrides',
      'admin.ovIntro': 'Change how any catalogue film or series appears, or hide it. Look a title up by its IMDb id, then override the title, description or poster. The override is stored in overrides.json in the repository and applied everywhere that title appears.',
      'admin.ovIdLabel': 'IMDb id',
      'admin.ovIdHint': 'For example tt0111161. It is the tt number in the title page address on IMDb.',
      'admin.ovLoad': 'Load title',
      'admin.ovLooking': 'Looking the title up…',
      'admin.ovUnknown': 'No catalogue record with that id. You can still save an override for it.',
      'admin.ovNeedId': 'Enter an IMDb id first, like tt0111161.',
      'admin.ovPosterLabel': 'Poster URL',
      'admin.ovHide': 'Hide this title everywhere',
      'admin.ovHint': 'Leave a field empty to keep the catalogue value.',
      'admin.ovSave': 'Save override',
      'admin.ovSaved': 'Override saved. The site updates in about a minute.',
      'admin.ovList': 'Current overrides',
      'admin.ovEmpty': 'No overrides yet.',
      'admin.ovHiddenTag': 'hidden',
      'admin.ovRemoveConfirm': 'Remove the override for {title}? The catalogue version comes back.',
      'admin.ovRemoved': 'Override removed.',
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
      'footer.about': 'عن الموقع',

      /* أفلامي */
      'row.myfilms': 'أفلامي',
      'myfilm.badge': 'فيلمي',
      'myfilm.play': 'شاهد الفيلم',
      'myfilm.fullscreen': 'ملء الشاشة',
      'myfilm.story': 'عن هذا الفيلم',
      'myfilm.openVideo': 'افتح الفيديو',
      'myfilm.loading': 'جارٍ تحميل الفيلم',
      'myfilm.playerError': 'لم يُحمَّل الفيديو.',
      'myfilm.playerErrorBody': 'قد يكون الرابط خاطئًا أو الملف مفقودًا. افتحه مباشرة للتأكد.',
      'myfilm.notFound': 'هذا الفيلم غير موجود.',
      'myfilm.notFoundBody': 'ربما أُزيل من أفلامي.',
      'myfilm.embedNote': 'يُشغَّل هذا الفيلم من مشغّل خارجي.',
      'footer.admin': 'الإدارة',

      /* صفحة الإدارة */
      'admin.pageTitle': 'الإدارة — RSMFLIX',
      'admin.heading': 'إدارة الأفلام',
      'admin.intro': 'أضف أفلامك من هنا. يظهر كل فيلم في صف «أفلامي» على الصفحة الرئيسية، ويمكن لكل زائر أن يشاهده.',
      'admin.backToSite': 'العودة إلى الموقع',
      'admin.gateTitle': 'الاتصال برمز GitHub',
      'admin.gateIntro': 'هذه الصفحة تكتب في مستودع darkcp0/rsmflix عبر واجهة GitHub، ولذلك تحتاج رمز وصول شخصيًا محدّد النطاق. يبقى الرمز في الذاكرة لهذا التبويب فقط، ويُرسل إلى api.github.com فقط. يختفي عند إغلاق التبويب أو تحديث الصفحة، فتلصقه من جديد في المرة القادمة.',
      'admin.step1': 'افتح GitHub ثم Settings ثم Developer settings ثم Personal access tokens ثم Fine-grained tokens ثم Generate new token.',
      'admin.step2': 'في Repository access اختر Only select repositories ثم darkcp0/rsmflix.',
      'admin.step3': 'في Permissions ثم Repository permissions اجعل Contents على Read and write. لا حاجة لصلاحية أخرى.',
      'admin.step4': 'أنشئ الرمز وانسخه (يبدأ بـ github_pat_) والصقه أدناه.',
      'admin.openTokenPage': 'افتح إعدادات الرموز في GitHub',
      'admin.tokenLabel': 'رمز الوصول الشخصي',
      'admin.tokenPlaceholder': 'github_pat_…',
      'admin.tokenSave': 'حفظ واتصال',
      'admin.tokenConnecting': 'جارٍ التحقق من الرمز…',
      'admin.tokenBad': 'لم يقبل GitHub هذا الرمز. تأكد من نسخه كاملًا وأنه لم تنته صلاحيته.',
      'admin.tokenNoWrite': 'هذا الرمز يقرأ المستودع ولا يكتب فيه. امنحه Contents: Read and write.',
      'admin.tokenNet': 'تعذّر الوصول إلى api.github.com. تحقق من الاتصال وحاول مرة أخرى.',
      'admin.tokenNote': 'يبقى الرمز حتى تغلق هذا التبويب فقط: لا شيء يحفظه على جهازك، فتلصقه من جديد في المرة القادمة. وهو رمز كتابة، وكل مشاريع darkcp0.github.io تتشارك النطاق نفسه، فأي صفحة أخرى هناك تستطيع قراءة نسخة محفوظة منه. يُرسل إلى api.github.com فقط، ولا يُكتب في الموقع ولا في المستودع، ولا تشاركه في الدردشة أو في أي مكان آخر. أما مفتاح TMDB أدناه فمختلف: فهو يقرأ بيانات الكتالوج العامة فقط، ولذلك يتذكره هذا الجهاز.',
      'admin.connected': 'متصل باسم @{user}',
      'admin.repo': 'المستودع {repo}، الفرع {branch}',
      'admin.changeToken': 'تغيير الرمز',
      'admin.forget': 'حذف الرمز',
      'admin.refresh': 'تحديث القائمة',
      'admin.listTitle': 'أفلامك',
      'admin.count': '{n} فيلم',
      'admin.emptyTitle': 'لا توجد أفلام بعد',
      'admin.emptyBody': 'ابدأ بالنموذج أدناه: العنوان، ثم صورة الملصق وملف الفيديو (أو الصق روابط)، ثم اضغط حفظ الفيلم. يظهر الفيلم في صف «أفلامي» على الصفحة الرئيسية بعد أن ينشر GitHub التغيير.',
      'admin.newTitle': 'إضافة فيلم',
      'admin.editTitle': 'تعديل فيلم',
      'admin.edit': 'تعديل',
      'admin.view': 'عرض',
      'admin.delete': 'حذف',
      'admin.deleteConfirm': 'حذف «{title}»؟ سيُزال من الموقع وتُحذف ملفاته من المستودع.',
      'admin.deleting': 'جارٍ الحذف…',
      'admin.deleted': 'تم الحذف. يتحدّث الموقع بعد دقيقة تقريبًا.',
      'admin.fieldTitle': 'العنوان',
      'admin.fieldTitleAr': 'العنوان بالعربية (اختياري)',
      'admin.fieldYear': 'السنة',
      'admin.fieldDescription': 'الوصف',
      'admin.fieldDescriptionAr': 'الوصف بالعربية (اختياري)',
      'admin.fieldSlug': 'اسم الرابط',
      'admin.slugHint': 'رابط الفيلم هو ‎#/my/{slug}‎. أحرف إنجليزية صغيرة وأرقام وشرطات.',
      'admin.posterLabel': 'صورة الملصق',
      'admin.posterFile': 'ارفع صورة',
      'admin.posterUrl': 'أو الصق رابط صورة',
      'admin.videoLabel': 'الفيديو',
      'admin.videoFile': 'ارفع ملف الفيديو',
      'admin.videoUrl': 'أو الصق رابط فيديو',
      'admin.videoHint': 'ملف ‎.mp4‎ مباشر يعمل في مشغّل الموقع. رابط يوتيوب أو فيميو يُضمَّن داخل الصفحة.',
      'admin.fileNone': 'لم يُختر ملف',
      'admin.save': 'حفظ الفيلم',
      'admin.saveChanges': 'حفظ التعديلات',
      'admin.saving': 'جارٍ الحفظ…',
      'admin.cancel': 'إلغاء',
      'admin.reset': 'فيلم جديد',
      'admin.saved': 'تم الحفظ. ينشر GitHub Pages التغيير بعد دقيقة تقريبًا.',
      'admin.savedLink': 'افتح الموقع',
      'admin.errTitle': 'أضف عنوانًا.',
      'admin.errVideo': 'أضف الفيديو: ارفع ملفًا أو الصق رابطًا.',
      'admin.errYear': 'يجب أن تكون السنة أربعة أرقام.',
      'admin.errSlug': 'اسم الرابط يقبل الأحرف الإنجليزية الصغيرة والأرقام والشرطات فقط.',
      'admin.errSlugTaken': 'اسم الرابط مستخدم لفيلم آخر.',
      'admin.errGeneric': 'رفض GitHub الطلب: {message}',
      'admin.errNetwork': 'لم يمرّ الطلب. تحقق من الاتصال وحاول مرة أخرى.',
      'admin.errAuth': 'الرمز لم يعد صالحًا. الصق رمزًا جديدًا.',
      'admin.errTooBig': 'يرفض GitHub الملفات التي تتجاوز 100 ميغابايت. اضغط الفيديو أو ارفعه في مكان آخر والصق الرابط.',
      'admin.sizeWarn': 'حجم هذا الملف {size}. يرفض GitHub الملفات التي تتجاوز 100 ميغابايت، والفيديوهات الكبيرة تُبطئ الصفحة على الهاتف. هل تريد رفعه على أي حال؟',
      'admin.sizeBlock': 'حجم هذا الملف {size}، وهو يتجاوز حد 100 ميغابايت الذي يفرضه GitHub. سيفشل الرفع. استخدم رابط فيديو أو اضغط الفيديو أولًا.',
      'admin.sizeBig': 'حجم هذا الملف {size}. يمكن رفعه، لكن حد الموقع على GitHub Pages هو 1 غيغابايت والفيديوهات الكبيرة بطيئة على بيانات الهاتف. رابط الفيديو خيار أفضل عادةً.',
      'admin.uploadAnyway': 'ارفع على أي حال',
      'admin.stepPreparing': 'جارٍ تجهيز {name}…',
      'admin.stepPoster': 'جارٍ رفع الملصق',
      'admin.stepVideo': 'جارٍ رفع الفيديو',
      'admin.stepManifest': 'جارٍ تحديث myfilms.json',
      'admin.stepDelete': 'جارٍ حذف الملفات',
      'admin.stepDone': 'تم',
      'admin.stepFailed': 'فشل',
      'admin.manifestNote': 'القائمة محفوظة في myfilms.json في جذر المستودع.',
      'detail.where': 'أين تشاهده (المغرب)',
      'detail.whereNote': 'توفر المشاهدة في المغرب من TMDB، ويتغيّر باستمرار.',
      'admin.tmdbTitle': 'مفتاح TMDB (اختياري)',
      'admin.tmdbIntro': 'يضيف TMDB تفاصيل أغنى: طاقم التمثيل والملخصات العربية والإعلانات ومنصات البث المتوفرة في المغرب. هذا المفتاح يقرأ بيانات الكتالوج العامة فقط، فيتذكره هذا الجهاز ويظل يعمل بعد إغلاق التبويب، ويظل الزوار الآخرون يرون الكتالوج كما هو.',
      'admin.tmdbSteps': 'أنشئ حسابًا مجانيًا على themoviedb.org، ثم Settings ثم API، واطلب مفتاح API كمطوّر، ثم انسخ API Key (v3) أو API Read Access Token (v4).',
      'admin.tmdbOpen': 'افتح إعدادات API في TMDB',
      'admin.tmdbLabel': 'مفتاح API أو رمز القراءة',
      'admin.tmdbPlaceholder': 'مفتاح v3 أو رمز v4',
      'admin.tmdbSave': 'حفظ المفتاح',
      'admin.tmdbClear': 'حذف المفتاح',
      'admin.tmdbOn': 'TMDB مفعّل على هذا الجهاز.',
      'admin.tmdbOff': 'لا يوجد مفتاح TMDB. الموقع يستخدم الكتالوج فقط.',
      'admin.tmdbChecking': 'جارٍ التحقق من المفتاح…',
      'admin.tmdbBad': 'رفض TMDB هذا المفتاح. تأكد من نسخه كاملًا.',
      'admin.ovTitle': 'تعديلات الكتالوج',
      'admin.ovIntro': 'غيّر طريقة ظهور أي فيلم أو مسلسل من الكتالوج، أو أخفه. ابحث عن العنوان بمعرّف IMDb ثم عدّل العنوان أو الوصف أو الملصق. يُحفظ التعديل في overrides.json داخل المستودع ويُطبَّق في كل مكان يظهر فيه العنوان.',
      'admin.ovIdLabel': 'معرّف IMDb',
      'admin.ovIdHint': 'مثال: tt0111161، وهو رقم tt في رابط صفحة العنوان على IMDb.',
      'admin.ovLoad': 'تحميل العنوان',
      'admin.ovLooking': 'جارٍ البحث عن العنوان…',
      'admin.ovUnknown': 'لا يوجد سجل في الكتالوج بهذا المعرّف. يمكنك مع ذلك حفظ تعديل له.',
      'admin.ovNeedId': 'أدخل معرّف IMDb أولًا، مثل tt0111161.',
      'admin.ovPosterLabel': 'رابط الملصق',
      'admin.ovHide': 'إخفاء هذا العنوان في كل مكان',
      'admin.ovHint': 'اترك الحقل فارغًا للإبقاء على قيمة الكتالوج.',
      'admin.ovSave': 'حفظ التعديل',
      'admin.ovSaved': 'تم حفظ التعديل. يتحدّث الموقع بعد دقيقة تقريبًا.',
      'admin.ovList': 'التعديلات الحالية',
      'admin.ovEmpty': 'لا توجد تعديلات بعد.',
      'admin.ovHiddenTag': 'مخفي',
      'admin.ovRemoveConfirm': 'حذف تعديل {title}؟ ستعود نسخة الكتالوج.',
      'admin.ovRemoved': 'تم حذف التعديل.',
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
