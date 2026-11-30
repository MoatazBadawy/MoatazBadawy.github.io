# Moataz Badawy — Portfolio

Personal portfolio of Moataz Badawy, Android Engineer (Kotlin, Jetpack Compose, Kotlin Multiplatform).

Live at **[moatazbadawy.github.io](https://moatazbadawy.github.io)**.

## How the site is built

Plain HTML, CSS and JavaScript with no build step. GitHub Pages publishes the `master` branch root as it is.

| Path | What it holds |
| --- | --- |
| `index.html` | The page: hero, about, experience, apps, open source (projects + contributions), reading list, contact |
| `404.html` | Page shown for missing URLs |
| `site/css/main.css` | Design system and all component styles (light and dark themes) |
| `site/js/main.js` | Theme toggle, mobile menu, scrollspy, email link |
| `site/js/sections.js` | Renders the GitHub, contributions and reading-list sections; refreshes star counts live from the GitHub API |
| `site/data/github.js` | Featured repositories, other repositories and merged pull requests (snapshot) |
| `site/data/articles.js` | The 20-article reading list |
| `site/img/` | Photo, icons and the social preview image |

## Editing

- **Reading list:** edit `site/data/articles.js`. Each entry has a title, author, source, URL, year, read time, track (`android` or `engineering`), category and a short summary.
- **Repositories and contributions:** edit `site/data/github.js`. Star and follower counts update live in the browser, so only descriptions and the list itself need hand edits.
- **Text, experience and apps:** edit `index.html` directly.

Preview locally:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## App data lives here too

These folders and files at the repository root are read live by my mobile apps through this domain. Keep their paths unchanged:

`AfternoonHadith/`, `AyenAltareeq/`, `Data/`, `DataHadith/`, `Mohareb/`, `QuranLock/`, `QuranStatus/`, `RadioQuran/`, `hadith.json`, `kotrin.json`, `app-ads.txt`.
