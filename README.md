# Lunch for Prakyath

Prakyath Tejsundar's portfolio as a small side-scrolling pixel-art game, with a "Skip the game" page that holds the same content.

**The idea.** Tiffo, a walking steel tiffin carrier, has one day to bring Prakyath lunch. You walk a railway line from 06:00 to 21:00 and each stop is a section of the portfolio. The clock, the sky and the music change as you walk.

| Stop | Time | Place |
| --- | --- | --- |
| About | 06:00 | A station platform: notice board and ticket office (education) |
| Skills | 10:00 | A spice bazaar: five stalls, 19 skill jars to collect |
| Achievement | 14:00 | A clockwork hill where the rain falls up, for a Reverse Coding runner-up |
| Projects | 18:00 | A street of four buildings. ALTER-EGO is a cinema with a live mirror; FINVISTA is a bank whose windows form a chart; Dose Doctor and DoseDost swap capsules along a wire |
| Contact | 21:00 | Letterbox, signal box, call box and a front door |

## Controls

- Keyboard: arrows or A/D walk, Shift runs, Space/Up/W jumps, Down drops through a ledge, E or Enter opens, Esc closes, M sound, R skips to the page, 1 to 5 travel.
- Touch: on-screen buttons. Mouse or tap: click the ground to walk there, or a building to walk over and open it.
- Sound is off until you turn it on.

## Run it

No build step. Open `index.html`, or serve the folder:

    python3 -m http.server 8110

`#play` opens the game; `#about`, `#skills`, `#achievement`, `#projects` and `#contact` open the page at that section.

## How it is made

- `index.html`: all the content. Game panels are copied from this markup, so text is edited in one place.
- `js/art.js`: draws every sprite, building, hill and sky in code. `js/game.js`: movement, camera, panels. `js/audio.js`: the original tune and effects (Web Audio). `js/font.js`: in-world lettering.
- `art/`: stills exported from the game by `tools/bake-art.js` (needs Playwright). Run it again after changing the art.
- With JavaScript off, the page shows instead of the game. With reduced motion set, weather, drift and screen transitions are off.

## Credits

The hero, world, art and music are original and made for this site. No game engine or library is used.

Fonts, all under the SIL Open Font License 1.1 (notes in `vendor/fonts/`): Jersey 10, Atkinson Hyperlegible, and Silkscreen (rasterised to bitmaps in `js/font.js`).

## Inspiration

Found through search listings; the sites themselves could not be opened from the build environment. Used for ideas only, with no code, art or text taken.

- Peter Oravec's portfolio, a site explored as a pixel-art world: https://www.awwwards.com/sites/peteroravec-com-portfolio
- 5051 Punk Band, side-scroll navigation with pixel walkers: https://www.awwwards.com/inspiration/pixel-walkers-side-scroll-navigation-5051-punk-band
- Bruno Simon's drivable project navigation: https://www.awwwards.com/inspiration/3d-game-project-navigation-bruno-simon
- Pixel Arcade, a Framer template with a live HUD: https://www.framer.com/marketplace/templates/pixel-arcade/
- A gamified retro portfolio write-up: https://dev.to/mewmewdevart/i-built-a-retro-gamified-portfolio-yes-with-pixel-art-games-windows-95-vibes-589k
