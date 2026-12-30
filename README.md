# CRT terminal

Portfolio of Prakyath Tejsundar. The browser window is the front panel of an 80-column terminal. The glass runs a working
shell, and the same content prints out below on green-bar paper for anyone who would rather just read.

## Run it

    python3 -m http.server 8000

Then open http://localhost:8000. There is no build step, and it works from the root of a GitHub Pages branch.
(Opening `index.html` straight from disk shows the printed page only, because browsers block JS modules there.)

## What is in it

- **Display** (`js/crt.js`): plain WebGL. Text is drawn to a canvas, then passed through phosphor afterglow, bloom,
  scanlines, tube curvature and a power-off collapse. Clicks are bent by the same curve, so links on the glass line up.
- **Terminal** (`js/term.js`): character grid, word wrap, scrollback, links, line drawing.
- **Shell** (`js/shell.js`): files and folders, `ls cd cat open tree grep`, pipes, `;` and `&&`, Tab completion, history, suggestions.
  Unlisted: `reverse` (a reverse-coding puzzle), `scope`, `degauss`, `banner <text>`, `sudo hire prakyath`.
- **Portrait** (`js/art.js`): `photo.jpeg` cropped square and dithered to four beam levels, or `photo ascii`, `photo tone`.
- **Paper** (`index.html`): ordinary HTML and the only copy of the content. The shell reads its files from it, so edit text there.

No typing needed: use the keys under the screen or click anything underlined. Without WebGL the text canvas shows directly
(`?nogl` forces this). Without JavaScript the paper is still complete. Reduced-motion settings stop flicker, boot and trails.

## Inspiration

Ideas only; no code, text or artwork was copied. The pages could not be opened from the build environment, so these were
seen as search listings and summaries.

- Retro CRT terminal website with WebGL, Remo H. Jansen: https://dev.to/remojansen/building-a-retro-crt-terminal-website-with-webgl-and-github-copilot-claude-opus-35-3jfd
- Ilnaz Khasanshin portfolio, projects as TV channels: https://www.awwwards.com/sites/ilnaz-khasanshin-portfolio
- A low-poly room where you fly into the CRT: https://discourse.threejs.org/t/a-low-poly-room-where-you-fly-into-the-crt/92694
- Aligning an interactive terminal inside a curved WebGL monitor: https://discourse.threejs.org/t/perfectly-aligning-an-interactive-css3d-terminal-inside-a-curved-webgl-crt-monitor/90601
- webshell, command conventions: https://github.com/nasan016/webshell

## Licences

No JavaScript libraries. Fonts in `vendor/fonts` are VT323, IBM Plex Mono and Archivo Narrow, all SIL Open Font License 1.1
(licence texts beside them).
