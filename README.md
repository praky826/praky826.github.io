# 01 Neon Netrunner

A portfolio for Prakyath Tejsundar as a drone flight through a rainy night district. The city is built from the CV:

- **The name** is a rooftop neon gantry. Scrolling flies you underneath it.
- **Skills** are the signs of a market street. Pick one in the directory and the HUD locks onto that sign.
- **Projects** are holograms on rooftops, each a small diagram of what the project does: Koodu is its logo with small groups of people circling it, ALTER-EGO two profiles of light, you and your AI twin, in conversation, Dose Doctor a QR-style sheet around a clinic cross (ornamental, not scannable), DoseDost a capsule in a ring of doses. The last two are joined by a data link because they are two halves of one system. "Inspect hologram" moves in and lets you spin it (drag, or arrow keys; Esc to leave).
- **Project panels** are data cartridges. The contacts on the edge are the tech stack.
- **Contact** is the uplink mast, looking back over everything you flew past.

The altitude and heading instruments read the real camera.

## Run

ES modules need a server; opening the file directly shows the plain page.

```
python3 -m http.server 8101
```

No build step. For GitHub Pages, serve the branch root.

Browsers may keep old files for a few minutes. When any file in `js/` changes, raise every `?v=` number for `js/` in `index.html` (the import map and the `main.js` script tag) together, so visitors never get a mix of old and new.

## Reaching the content without the city

- "Plain view" in the header turns the 3D off and stacks the page.
- With no WebGL or no JavaScript you get the same readable page over a still image.
- `prefers-reduced-motion` replaces the flight with cuts between fixed views and freezes rain and traffic.
- Quality steps down by itself on slow devices. `?q=0` to `?q=3` pins a level.

## Files

`js/city.js` city layout, `js/shaders.js` materials, `js/signs.js` signs, `js/holograms.js` project holograms, `js/main.js` camera, HUD, interaction.

All geometry and textures are generated in code. `photo.jpeg` is cropped and colour graded in CSS only.

## Inspiration

Ideas only; no code, art or text was taken. These were read through search results and summaries, because the pages themselves could not be opened from the build environment.

- They Call Me Giulio, a cinematic cyberpunk portfolio: https://tympanus.net/codrops/2026/04/14/they-call-me-giulio-the-making-of-a-cinematic-cyberpunk-portfolio/
- Odessis, one city across eight chapters (native scroll, separately damped camera): https://discourse.threejs.org/t/odessis-one-reversible-three-js-city-across-eight-chapters/93981
- NX64, a portfolio as a tower at night: https://contra.com/p/lqYvA3EF-nx64-3-d-portfolio-website-built-with-threejs
- Crafting Scroll Based Animations in Three.js: https://tympanus.net/codrops/2022/01/05/crafting-scroll-based-animations-in-three-js/
- FUI / HUD style notes: https://trends.daisyui.com/trend/fui-hud/

## Vendored

- three.js r170 and addons, MIT: `vendor/three/LICENSE`
- Saira, Bungee, Tilt Neon, SIL Open Font License 1.1: `vendor/fonts/LICENSES.txt`
