# enchanted.place

Designing experiences of belonging.

This is the website for [enchanted.place](https://enchanted.place) — forest bathing practices, journeys, and objects meant to open the senses and bring attention back to what feels sacred.

## What’s on the site

| Page | What’s there |
| --- | --- |
| **Home** | A leaf that writes the headline, falling leaves, soft light that follows you |
| **Practices** | Programs for communities and organizations, case studies, public walks |
| **Journeys** | Upcoming journeys |
| **Objects** | Objects |
| **Gatherings** | Upcoming events (each hides itself the day after it ends), books, and research in plain words |
| **Small walks** (`/gatherings/walks/`, under Gatherings, not in the menu itself, also linked from Practices and the cost question) | Dates people can register and pay for on the site, and a one-on-one request form. How it works: [registration/README.md](registration/README.md) |
| **About** | Why “enchanted,” vision and mission, Cyndi’s story |
| **Questions** (`/questions/`, not in the menu) | Every question, plus one page per question at `/questions/<question>/` |
| **Nature connectedness** (`/nature-connectedness/`, not in the menu, linked from About) | A six-statement quiz with an instant score. Nothing is saved or sent |
| **Land acknowledgement** (`/land-acknowledgement/`) | Linked from every footer |

Each page lives in its own folder (`about/index.html` is enchanted.place/about/). The old `about.html`-style files only forward to the new addresses, so links already shared keep working. Links inside the site start with `/`.

## Look and feel

Warm paper tones, handwritten and serif type, and quiet motion — a leaf drawing the opening line, leaves that settle as you scroll, ripples on water. Motion respects “reduce motion” settings in the browser.

## Preview on your computer

Links start with `/`, so open the site through a local server rather than by double-clicking. From this folder run:

```bash
npm start
```

Then visit http://localhost:3000

## Publishing

The site is simple files (HTML, CSS, a little JavaScript) — no complicated build. It’s set up to publish automatically to GitHub Pages when changes are pushed to `main`. Live at **https://enchanted.place**.
