# Prakyath Tejsundar: Swiss editorial

A portfolio in the Swiss International manner: twelve columns, one typeface (Schibsted Grotesk), black, white and a single green.

**The idea.** Four projects, one system. Every project figure is drawn from the same 144 modules on the same grid. As you scroll through the case spreads the plate stays in place and its modules rearrange:

- ALTER-EGO: points gather into topic clusters, mirrored into a twin
- FINVISTA: assets above the line, liabilities below, alerts turn round
- Dose Doctor: a code field whose empty corner holds the patient
- DoseDost: seven days, four doses a day

The figures are original and illustrative; they do not chart real data. Press the green tile at the top to step through all four. "Show grid" reveals the twelve columns the page is set on.

## Run

No build step. Any static server works, including GitHub Pages from the branch root:

    python3 -m http.server 8000

## Files

- `index.html`, `style.css`, `main.js`
- `figures.js`: the module arrangements. After editing, run `node tools/export-figures.js` to refresh the static SVGs in `assets/`, which are shown when JavaScript is unavailable.
- `assets/portrait.jpg`: `photo.jpeg`, cropped and converted to greyscale only
- `vendor/`: GSAP 3.15.1 (see `vendor/LICENSES.md`); `fonts/`: Schibsted Grotesk, OFL 1.1

Reduced-motion preferences are respected: figures switch without animating.

## Inspiration

Ideas only; no code, art or text was taken. These sites could not be opened from the build environment, so they were studied through search summaries rather than first-hand.

- Stefan Vitasović portfolio, Codrops (Swiss print influence, offset grids): https://tympanus.net/codrops/2025/03/05/case-study-stefan-vitasovic-portfolio-2025/
- Corentin Bernadou portfolio, Abduzeedo (Swiss editorial design in code): https://abduzeedo.com/node/89093
- Swiss Love, Framer template (12 columns, one accent): https://www.framer.com/marketplace/templates/swiss-love/
- Swiss Grid, Swiper Studio: https://studio.swiperjs.com/templates/swiss-grid
- Lessons From Swiss Style Graphic Design, Smashing Magazine: https://www.smashingmagazine.com/2009/07/17/lessons-from-swiss-style-graphic-design/
- Karl Gerstner's book "Designing Programmes", for the idea of one rule set producing many designs
