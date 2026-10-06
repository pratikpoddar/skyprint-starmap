# Skyprint - star map poster generator

Enter a date, time and place; get a poster-quality map of the night sky as it looked then. Real star positions (HYG catalogue), constellation lines, Milky Way, Moon phase and planets (approximate, about 1 degree). Custom title and dedication, themes, print sizes, export to print-ready PDF and PNG (300 DPI, optional bleed).

Live: https://skyprint-starmap.netlify.app/

## Layout
- `site/` - static site (vanilla JS, no build step). `index.html`, `css/`, `js/` (astro.js, render.js, app.js, data files), `privacy.html`, `og.png`.
- `scripts/build.sh` - substitutes the site URL, adds sitemap, optional analytics snippet.
- `scripts/deploy.sh` - zips and deploys to Netlify via API (needs a token; not included).

Run locally: serve `site/` with any static server, e.g. `python3 -m http.server -d site`.
