# RSMFLIX

A movie and series catalogue for browsing: ratings, cast, storylines and trailers, in English and Arabic.

**Live:** https://darkcp0.github.io/rsmflix/

**Admin:** https://darkcp0.github.io/rsmflix/admin.html

The catalogue itself hosts no video: trailers play from YouTube. The only video the site hosts is what the owner adds to **My films** himself.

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
index.html      shell, meta tags, language bootstrap
styles.css      design system, rows, detail view, Arabic/RTL rules
i18n.js         English and Arabic strings, genre names, language state
app.js          data layer, catalogue index and ranking, hero, rows, detail view, router, My films
search.js       search view, filters, multi-source search
tmdb.js         optional TMDB layer (only runs when a key is set in the browser)
admin.html      admin page shell
admin.css       admin styles
admin.js        admin logic: GitHub writes, My films, overrides, TMDB key
myfilms.json    the owner's own films, read by the front page
overrides.json  catalogue edits, keyed by IMDb id
favicon.svg     icon
```

## Routes

```
#/                     front page
#/movies               movies only
#/series               series only
#/search?q=...         search with filters (?type, genre, from, to, rating, sort)
#/title/movie/tt0068646  title detail (add ?play=1 to open the trailer)
#/my/<slug>            one of My films, with the full video
anything else          a 404 page with a way back
```

## My films and the admin page

`/admin.html` writes to this repository through the GitHub API. It needs a fine-grained personal access token, pasted once and kept in that browser's localStorage; it is sent only to `api.github.com` and is never committed. The page is useless without a token.

To create the token: GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token, repository access **Only select repositories → darkcp0/rsmflix**, permission **Contents: Read and write**. Nothing else is needed.

**Adding a film.** Title, optional Arabic title, year, description, optional Arabic description, a poster (upload or URL) and the video (upload a file or paste a URL). Saving commits `films/<slug>/poster.<ext>` and `films/<slug>/video.<ext>` and rewrites `myfilms.json`. Entries can be edited and deleted afterwards; deleting also removes the files. A film appears in the "My films" row on the front page, and the row disappears again when `myfilms.json` has no entries.

**Size limits.** GitHub refuses any file over 100 MB, so the admin blocks those and warns from 90 MB up (and again from 25 MB, because GitHub Pages has a 1 GB site limit and large videos are slow on phones). For anything big, paste a video URL instead: a direct `.mp4` plays in the site player, and a YouTube, Vimeo or Google Drive link is embedded.

## Catalogue overrides

`overrides.json` holds one record per title, keyed by IMDb id: `title`, `titleAr`, `description`, `descriptionAr`, `poster`, `hidden`. The admin page edits it. Overrides are applied at the data layer, so a renamed title shows the new name in rows, the hero, search results and the detail view, and a hidden title disappears everywhere.

## Optional TMDB layer

The admin page accepts a TMDB API key (v3 key or v4 read token). It is stored in the browser only, never in this repository, so the richer layer runs on the device that holds the key and every other visitor gets the Cinemeta catalogue unchanged. With a key, TMDB adds cast, Arabic synopses, trailers, watch providers for Morocco, and its own search results. Without one, or with a wrong one, every request fails quietly and the site behaves exactly as before.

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

