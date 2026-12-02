# Aditya Kakade — Portfolio

Static portfolio site for [adityak1507.github.io](https://adityak1507.github.io/). Plain HTML, CSS and JavaScript with no build step. Fonts are self-hosted; the only external request is to the public GitHub API.

## What moves

- Load sequence in the hero, then sections reveal as you scroll; figures count up and result bars fill in.
- The request trace autoplays through three scenarios (pauses on hover, focus, off-screen or hidden tab; stops when a visitor picks one).
- A canvas behind the hero shows requests travelling along a grid.
- Skills: highlighted chips show where each skill is used on the page and jump to it.
- Live GitHub data: "Latest commit" in the hero (only shown if within 30 days) and "Updated … ago" on each project. Cached in localStorage for 15 minutes; if the API fails the elements stay hidden.
- Everything respects `prefers-reduced-motion` and the page reads fully without JavaScript.

## Structure

```
index.html                       page content
assets/css/style.css             styles; light and dark theme tokens at the top
assets/js/main.js                theme toggle, request-trace demo, copy email, active nav link
assets/fonts/                    IBM Plex Sans and IBM Plex Mono (SIL Open Font License, see OFL.txt)
assets/img/favicon.svg
assets/img/og.png                1200x630 link preview for LinkedIn, Slack, X
assets/Aditya_Kakade_Resume.pdf
.nojekyll                        tells GitHub Pages to serve files as-is
```

## Preview locally

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Updating

- All content lives in `index.html`: experience, projects, research, skills, education, contact.
- To replace the résumé, overwrite `assets/Aditya_Kakade_Resume.pdf` (keep the file name so every link keeps working).
- The hero trace is driven by the `SCENARIOS` object in `assets/js/main.js`. Its timings are illustrative; swap in numbers from a real run of the gateway if you want them to be measured.
- Colors live in the `:root` and `:root[data-theme="dark"]` blocks at the top of `style.css`.
- Skill links come from `data-skills` on experience and project blocks in `index.html`; add a skill id there and give the matching chip `data-skill="<id>"` to make it clickable.
- Project repo stats come from the `data-repo` attribute on each `.gh-meta` span.
