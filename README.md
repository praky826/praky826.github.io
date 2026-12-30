# Issue One: a comic-book portfolio

Prakyath Tejsundar's portfolio as a 16-page comic. Cover, origin story, a two-page cutaway of "the workshop" (skills),
four story arcs (Alter-Ego, Finvista, Dose Doctor, DoseDost), a letters page with a clip-out coupon, and a back cover.

## Reading it
- **Book view** (default on wide screens): turn pages with the arrow keys, the scroll wheel, a swipe, or the bar at the bottom.
- **Panel by panel**: the camera moves from panel to panel with the arrow keys. Esc leaves it.
- **Scroll view**: every page laid out in one long scroll.
- **Phones**: panels reflow into a single column, with no page turning needed.
- Click or tap any panel for its sound effect. The photo switches between halftone and full colour.
- With JavaScript off, all 16 pages still show in order. Reduced-motion settings turn off animation and page flips.
- Deep links: `#origin`, `#workshop`, `#alter-ego`, `#finvista`, `#dose-doctor`, `#dosedost`, `#letters`
  (the old `#about`, `#skills`, `#projects`, `#contact` still work).

## Run
Static files, no build step: `python3 -m http.server 8000`, then open http://localhost:8000.
On GitHub Pages, serve the branch root.

## Made with
- Hand-written HTML, CSS and JavaScript, with no libraries.
- All illustrations are original inline SVG. Halftone ramps are rows of round-capped dashed strokes.
- The QR codes are real and point to the GitHub profile and project repos (generated with segno, BSD licence).
- `art/photo-halftone.webp` is a two-colour halftone screen of a crop of `photo.jpeg`. The face is not altered or redrawn.
- Fonts, self-hosted under the SIL Open Font License (licences in `fonts/`): Dela Gothic One, Shantell Sans, Bungee, Chango.

## Inspiration
Ideas only; no code, art or text was copied. These were found through web search and read as search summaries,
because the pages themselves could not be opened from the build environment.
- Ponpon Mania case study: https://www.awwwards.com/ponpon-mania-a-comic-that-breathes-through-web-interaction.html
- Framer community post on a projects section built as a comic book: https://www.framer.com/community/posts/XAwtiHQvMtKMrXAERkSBs2/
- Codrops, Page Flip Layout: https://tympanus.net/codrops/2018/11/12/page-flip-layout
- Comic layouts with CSS Grid and CSS Shapes: https://levelup.gitconnected.com/super-hero-layout-combining-css-grid-and-css-shapes-26a60acef643
