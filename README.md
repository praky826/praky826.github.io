# PrakyathOS

A portfolio in the shape of a small, original desktop operating system.

## Concept

The visual language comes from Vellore's part of the world, not from any existing operating system.

- **Kolam wallpaper.** Kolams are line drawings looped around a grid of dots. `js/kolam.js` generates them: each neighbouring pair of dots is either tied or untied, and the engine walks the resulting loops. The boot screen, wallpaper, Menu mark and the Kolam app all use it. Click an empty part of the desktop to retie the wallpaper.
- **Sari-border chrome.** Title bars and the taskbar end in a stepped temple-border edge. Colours are silk pink, marigold, indigo, leaf and peacock blue.
- **Bitmap portrait.** `portrait-bitmap.png` is a cropped, ordered-dither recolour of `photo.jpeg`. "Full colour" shows the photo itself.
- **Projects** opens as a file explorer with a small animated scene per project. A numbered skill opens the projects that use it.
- **Unrun** is a small reverse-coding puzzle, a nod to the Reverse Coding runner-up place at Yantra'26.
- **On phones** the page becomes a handheld device: a home screen, full-screen apps and three hardware keys. The browser's Back button works.

## Reaching the content without the desktop

Open `index.html?plain` (also in Menu, in Display, and as the first Tab stop) for an ordinary page. The same page appears when JavaScript is off.

Keyboard: Tab moves through windows, Esc closes one. Each window's corner grip moves it with arrow keys and resizes it with Shift and arrow keys. With reduced motion on, the boot sequence and animations are skipped.

## Run

No build step. Serve the folder and open it:

    python3 -m http.server 8105

## Files

- `index.html`: all content
- `css/os.css`: plain page, desktop and handheld styles
- `js/os.js`: windows, handheld shell, wallpaper, settings
- `js/kolam.js`, `js/unrun.js`, `js/icons.js`, `js/art.js`: kolam engine, puzzle, icons, project scenes

## Inspiration

Ideas only; no code, art or text was taken. These were read through search summaries, because the sites themselves were not reachable from the build environment.

- Poolsuite / Poolside FM: https://www.creativeboom.com/work/poolside-fm-gets-a-refresh-with-a-90s-operating-system-in-your-browser-with-super-summer-music-and-vhs-visuals/
- PRIME OS: https://www.awwwards.com/sites/prime-os
- Navigable portfolio in a retro desktop interface: https://www.awwwards.com/inspiration/navigable-portfolio-in-retro-desktop-interface
- Robby Yeager's marketing portfolio: https://www.awwwards.com/sites/robby-yeagers-marketing-portfolio
- Vintage OS: https://www.framer.com/marketplace/templates/vintage-os/

## Licences

No JavaScript libraries are used. Fonts are self-hosted under the SIL Open Font License 1.1: Jersey 10 (`fonts/OFL-jersey-10.txt`) and Anek Latin by Ek Type (`fonts/OFL-anek-latin.txt`).
