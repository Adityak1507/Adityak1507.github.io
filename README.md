# Aditya Kakade — Portfolio

Source for [adityak1507.github.io](https://adityak1507.github.io/). It's a single static page with no framework and no build step besides unlocking the photos. Fonts are self-hosted, so the page makes no external requests.

## What's on the page

- A hero with three polaroids that drop in when the page loads.
- Experience, projects and research, with figures taken from the résumé.
- An interactive walk-through of how the inference gateway handles a request (exact cache, semantic cache, LinUCB router, replicas and a circuit breaker).
- **Memory lane:** a road on a map grid that draws itself as you scroll. A "you are here" marker rides along it, each stop is pinned to the date its photos were taken, and the prints develop into full colour as the marker reaches them. Tap a photo to flip it into a postcard with a stamp, a postmark and the date.
- A contact section laid out as an airmail postcard.
- Motion turns off for visitors who have `prefers-reduced-motion` set.

## Photos are not in this repo

The photos are my own and are not licensed for reuse. The repo holds them only as `photos.enc`, an AES-256 encrypted archive. Cloning or downloading the code gives you that locked file, not the pictures.

When something is pushed to `main`, `.github/workflows/deploy.yml` unlocks `photos.enc` using the `PHOTOS_KEY` repository secret and publishes the assembled site to GitHub Pages. The unlocked photos exist only inside the deployed site.

One-time setup:

1. Go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
2. Go to **Settings → Secrets and variables → Actions → New repository secret**. Add a secret named `PHOTOS_KEY` that holds the photo key.

## Structure

```
index.html                     page content, styles and script
assets/fonts/                  Courier Prime, Kalam (SIL OFL 1.1), Special Elite (Apache 2.0)
assets/img/favicon.svg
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
2. In `index.html`, add the photo to the `P` object and put its id in a stop in `STOPS`. Stops are listed oldest first and every stop needs a date.
3. Run `PHOTOS_KEY='your key' ./scripts/pack-photos.sh`, then commit `photos.enc` and `index.html`.

## Updating

- All content lives in `index.html`.
- To replace the résumé, overwrite `assets/Aditya_Kakade_Resume.pdf` and keep the file name.
- Colours are set in `:root` at the top of the first `<style>` block.
