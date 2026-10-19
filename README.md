# Aditya Kakade — Portfolio

Static portfolio site (HTML/CSS/vanilla JS, no build step), ready for GitHub Pages.

## Structure

```
index.html                     page content
assets/css/style.css           styles, light/dark tokens
assets/js/main.js              interactions (reveal, counters, filter, theme, nav)
assets/img/favicon.svg
assets/Aditya_Kakade_Resume.pdf
.nojekyll                      tells GitHub Pages to serve files as-is
```

## Preview locally

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Updating

All content lives in `index.html`. To replace the résumé, overwrite `assets/Aditya_Kakade_Resume.pdf`.
