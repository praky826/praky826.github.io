# Sticker Bomb: Prakyath Tejsundar's portfolio

A loud, light, neo-brutalist portfolio built from two materials. **Paper** has an ink border and a hard shadow. **Vinyl** has a white die-cut edge and can be peeled off.

## What to play with
- Each letter of the name is a sticker. Drag one off and it drops into the pile; "Fix my name" puts the letters back.
- The hero pile is real 2D physics (matter-js). Throw things, or press "Shake the pile".
- Every skill peels off its backing sheet and leaves a dashed outline.
- The round button in the corner slaps a sticker on the page. Click it, or drag one out. Double-click a sticker to remove it, or use "Peel all off".
- The doodles watch the pointer.

All doodles are original inline SVGs. The photo is `photo.jpeg` with its background masked out, cropped, evenly brightened and given a sticker border; the face is not altered.

## Accessibility and fallbacks
All content is plain HTML and reads without JavaScript. The nav has a motion pause button, and `prefers-reduced-motion` is respected (the pile starts already settled). The play buttons work from the keyboard; dragging is an optional extra.

## Run
Static, no build step: `python3 -m http.server 8104`, then open http://localhost:8104. On GitHub Pages, serve the branch root.

## Inspiration
Ideas only; no code, art or text was copied. The gallery sites could not be opened from the build environment, so these were read as search listings and summaries, not visited:
- https://www.framer.com/community/marketplace/templates/grower/ (sticker illustrations, ticker)
- https://www.framer.com/marketplace/components/sticker-board/ (draggable die-cut stickers)
- https://osmo.supply/resource/draggable-stickers
- https://www.awwwards.com/case-study-stas-bondar-25.html (letters with physics)
- https://www.awwwards.com/inspiration/about-studio-alphonse (draggable stickers)
- https://trends.daisyui.com/trend/scrapbook-sticker-ui/

## Credits
matter-js (MIT) in `vendor/`; Bagel Fat One and Gabarito (OFL) in `fonts/`.
