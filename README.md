# RSMFLIX

A movie and series catalogue for browsing: ratings, cast, storylines and trailers, in English and Arabic.

**Live:** https://darkcp0.github.io/rsmflix/

Metadata only. RSMFLIX hosts no video, streams nothing and offers no download links; every trailer plays from YouTube.

## What it does

**Search by name.** Typing a title ranks it the way people expect: exact matches first, then titles that start with the query, then word matches, then close misspellings. Leading articles (`The`, `A`, `Le`, `La`, `El`, `ال`) are ignored when comparing, so `godfather` finds *The Godfather*. Results show poster, title, year and type. Three sources feed a search:

1. the local catalogue index (instant, scored in the browser);
2. Cinemeta's own search catalogues, which also handle misspellings;
3. Wikipedia and Wikidata, used for Arabic titles and for queries the catalogue cannot resolve (the Arabic article is matched to its IMDb id through Wikidata).

**Trailers everywhere.** A title with a trailer gets an inline player. The iframe is only created when the visitor asks for it, loads from `youtube-nocookie.com`, allows fullscreen and always keeps an "Open on YouTube" link for region-blocked or age-gated videos. A title with no trailer gets a YouTube search link instead of a dead player.

**Arabic and English.** Every interface string, row title, button, filter and empty state is translated. Arabic runs right to left: mirrored rows and arrows, right-aligned text, mirrored header and controls, isolated numerals so ratings never reorder. The language follows the browser on the first visit, the switch is remembered, and `?lang=ar` gives a shareable Arabic link. Film titles stay in their original language; the Arabic storyline comes from the Arabic Wikipedia article when one exists.

**Front page.** A featured hero, then rows for new releases, legendary classics (rating 8.0+, released up to 2000), trending movies and series, top rated titles, 1990s favourites and genre rows.

**Catalogue.** The index builds in two stages: popular and genre catalogues first (about 1,000 titles within a couple of seconds), then the popularity list is paged deeper in the background, reaching roughly 2,300 unique titles. Filtering by type, genre, year and rating runs over that index in the browser, so filter changes are instant.

## Sources

| Source | Used for |
| --- | --- |
| [Cinemeta](https://v3-cinemeta.strem.io) | catalogues, titles, ratings, cast, crew, awards, episode lists, trailer ids |
| [Metahub](https://images.metahub.space) | posters, backdrops, title logos |
| [Wikipedia](https://ar.wikipedia.org) + [Wikidata](https://query.wikidata.org) | Arabic titles and storylines, and search for titles the catalogue cannot find |
| [YouTube](https://www.youtube.com) | trailer playback and trailer search |

All four are keyless public endpoints. The site is plain static files; there is no server, no build step and no tracking.

## Files

```
index.html    shell, meta tags, language bootstrap
styles.css    design system, rows, detail view, Arabic/RTL rules
i18n.js       English and Arabic strings, genre names, language state
app.js        data layer, catalogue index and ranking, hero, rows, detail view, router
search.js     search view, filters, multi-source search
favicon.svg   icon
```

## Routes

```
#/                     front page
#/movies               movies only
#/series               series only
#/search?q=...         search with filters (?type, genre, from, to, rating, sort)
#/title/movie/tt0068646  title detail (add ?play=1 to open the trailer)
anything else          a 404 page with a way back
```

## Local development

Any static server works:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly from disk mostly works, but YouTube refuses to embed from a `file://` page, so use a server to check trailers.

## Known limits

- Cinemeta carries no Arabic synopses, so an Arabic storyline depends on an Arabic Wikipedia article existing for that title; otherwise the original synopsis is shown.
- IMDb's suggestion endpoint (`v2.sg.media-imdb.com/suggestion`) would give better fuzzy search, but it sends no CORS headers, so a static page cannot call it.
- Some catalogue entries have no poster and no rating on IMDb; those cards show initials and `NR`.
- The index is rebuilt on every page load (about 80 requests in the background); nothing is cached between visits beyond the chosen language and Arabic storylines.
- Trailer availability depends on YouTube and on the region the visitor is in.
