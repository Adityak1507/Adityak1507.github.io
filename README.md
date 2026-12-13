# Aditya Kakade — Portfolio

Source for [adityak1507.github.io](https://adityak1507.github.io/). It's a static multi-page site with no framework and no build step besides unlocking the photos. Fonts are self-hosted, so the pages make no external requests.

## Pages

| Page | What's on it |
| --- | --- |
| `index.html` | Hero with three polaroids, the two questions behind the site, and milestone signposts to every other page |
| `experience.html` | Zycus internship with key figures, education, toolkit |
| `projects.html` | Inference gateway (with an interactive routing walk-through), strategy agent with an eval harness, MedRAG |
| `research.html` | The routing and admission-control simulator and its results |
| `memory-lane.html` | A road on a map grid that draws itself as you scroll, past dated stops whose polaroids develop into colour and flip into postcards |
| `contact.html` | An airmail postcard with email, LinkedIn, GitHub and the résumé |
| `404.html` | A "wrong turn" page for broken links |

## What moves

- Moving between pages animates: the content slides in while the header stays put, and the red pin in the menu glides to the current page. This uses cross-document view transitions; browsers without them just load the page normally.
- Page titles type themselves out.
- Links are prerendered when a visitor hovers them, so pages open almost instantly in Chromium browsers.
- The home polaroids drop in once per visit.
- Every page ends with a road sign that points to the next page.
- Motion turns off for visitors who have `prefers-reduced-motion` set.

## Photos are not in this repo

The photos are my own and are not licensed for reuse. The repo holds them only as `photos.enc`, an AES-256 encrypted archive. Cloning or downloading the code gives you that locked file, not the pictures.

When something is pushed to `main`, `.github/workflows/deploy.yml` unlocks `photos.enc` using the `PHOTOS_KEY` repository secret and publishes the assembled site to GitHub Pages. The unlocked photos exist only inside the deployed site.

One-time setup:

1. Go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
2. Go to **Settings → Secrets and variables → Actions → New repository secret**. Add a secret named `PHOTOS_KEY` that holds the photo key.

## Structure

```
*.html                         one file per page; header and footer are repeated in each
assets/css/site.css            all styles; colours are in :root at the top
assets/js/data.js              photo details (P) and memory-lane stops (STOPS)
assets/js/site.js              typed titles, postcard lightbox, photo save guard, copy email
assets/js/lane.js              memory-lane road
assets/js/demo.js              gateway walk-through on the projects page
assets/fonts/                  Courier Prime, Kalam (SIL OFL 1.1), Special Elite (Apache 2.0)
assets/img/favicon.svg
assets/img/topo.svg            contour-line background
assets/img/og.png              1200x630 link preview (contains no photos)
assets/Aditya_Kakade_Resume.pdf
photos.enc                     encrypted img/ folder
scripts/pack-photos.sh         img/ -> photos.enc
scripts/unpack-photos.sh       photos.enc -> img/
.github/workflows/deploy.yml   unlocks the photos and deploys to Pages
```

## Preview locally

```
PHOTOS_KEY='your key' ./scripts/unpack-photos.sh
python -m http.server 8000
```

Then open http://localhost:8000. The `img/` folder is gitignored, so it can't be committed by accident.

## Adding or changing photos

1. Unpack the photos (see above), then add the new files to `img/` as `name-s.webp` (about 760px on the long edge) and `name-l.webp` (about 1700px).
2. In `assets/js/data.js`, add the photo to the `P` object and put its id in a stop in `STOPS`. Stops are listed oldest first and every stop needs a date. If the number of stops changes, update the Memory lane milestone on `index.html`.
3. Run `PHOTOS_KEY='your key' ./scripts/pack-photos.sh`, then commit `photos.enc` and `assets/js/data.js`.

## Updating

- Page content lives in each page's HTML file.
- The menu and footer are repeated in every page, so a change to them has to be made in each file.
- To replace the résumé, overwrite `assets/Aditya_Kakade_Resume.pdf` and keep the file name.
- Colours are set in `:root` at the top of `assets/css/site.css`.
