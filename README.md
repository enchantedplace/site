# enchanted.place

The website for **enchanted.place**: designing experiences of belonging.

It's a plain static site: HTML, CSS and a little JavaScript. There's no build step and nothing to install, so it runs on any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages).

## Pages

| File | Page |
| --- | --- |
| `index.html` | Home: a headline written by a leaf, three falling leaves, light that follows the pointer |
| `practices.html` | Programs for communities and organizations, case studies, public walks |
| `journeys.html` | Upcoming journeys |
| `objects.html` | Objects |
| `about.html` | Why "enchanted", vision and mission, Cyndi's story, FAQ |
| `404.html` | Not-found page |

## Structure

```
assets/
  css/
    base.css    shared palette (CSS variables), type, header, footer, buttons, cards
    pages.css   inner-page pieces (photo heroes, case studies, letter, FAQ)
    home.css    home page layout and every animation
  js/
    home.js     pointer light, water ripples, header that turns light on scroll
  images/       photos, logos, the leaf drawing and the paper-grain texture
.github/workflows/deploy.yml   publishes to GitHub Pages on every push to main
```

Fonts come from Google Fonts: **IM Fell English** (serif headings), **Give You Glory** (handwritten) and **Zen Kaku Gothic New** (body).

### Animations

Everything moves with CSS, in `home.css`:

- The opening line fades in. The second line is written on while the leaf "pen" draws it (`ep-penmove`, `ep-pentilt`, `ep-writeon`).
- The amber aura breathes, and the buttons glow on hover.
- The headline fades out as you scroll away. The three leaves fall in as they come into view. These use scroll-driven animations (`animation-timeline: view()`). Browsers without support show them in place, unanimated.
- Ripples spread under each leaf and under the pointer on the water.
- With `prefers-reduced-motion`, the motion is turned off.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
npm start
```

Then open http://localhost:3000. Any static server works, for example:

```bash
python3 -m http.server 3000
```

## Deploy to GitHub Pages

1. Create a repository on GitHub and push this folder to its `main` branch:

   ```bash
   git remote add origin https://github.com/<you>/<repo>.git
   ```

   ```bash
   git push -u origin main
   ```

2. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The **Deploy to GitHub Pages** workflow runs on every push to `main`. The site will be live at `https://<you>.github.io/<repo>/`.

All links and asset paths are relative, so the site works at a sub-path like this, and on a custom domain too. To use a custom domain, add a `CNAME` file containing the domain, then set the domain under **Settings → Pages**.
