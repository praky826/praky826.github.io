# Orbit: a small solar system of projects

Portfolio of Prakyath Tejsundar. Every project is a low-poly world you can fly to, spin and plant things on.

## Concept

It is space, but at four in the afternoon. The sky is mango, peach, pistachio or lilac depending on where you are, the sun is smiling, and each world is built out of what the project does:

- **Home:** a house, the campus, a runner-up cup, and a windmill for workflow automation.
- **ALTER-EGO:** a character meeting its see-through twin in a mirror, with a ring of video tiles for the watch history.
- **FINVISTA:** a bar-chart skyline, an alert bell, a tax hall, a piggy bank and a ring of coins.
- **Dose Doctor and DoseDost:** neighbouring worlds with capsules shuttling between them, because the two apps sync.
- **Skills:** five floating islands, one per group.
- **Contact:** a mailbox, a branching tree (GitHub) and two linked towers (LinkedIn). Those landmarks are real links.

Everything is modelled in code from primitives. There are no model files and no images in the 3D view, and the photo is only cropped to a circle in the page text.

## Getting around

| Do this | And |
| --- | --- |
| Click a world, a dot in the dock, or `←` `→` | fly there |
| Scroll | read the text, then travel to the next world |
| Drag, pinch | spin a world, zoom |
| Click a label | turn to that landmark |
| Tap the ground | something native to that world grows |
| `Esc` | close a label, then go back to the overview |

**Read as a page** (top right) switches to a normal scrolling page with the same content, also at `?view=page`. The same page appears automatically without JavaScript or WebGL. With reduced motion turned on, travel is a short fade and nothing moves by itself.

## Run

No build step. ES modules need a server, so opening the file directly shows the page version.

```
python3 -m http.server 8102
```

## Files

- `index.html`: all the content
- `style.css`: layout, plus one sky and ink palette per world
- `js/kit.js`: modelling kit and planet terrain
- `js/worlds.js`: the worlds; `js/scene.js`: camera, light, input; `js/main.js`: page wiring
- `img/`: renders of the worlds, used by the page version. If you change a world, `window.__orbit.still(id, w, h)` in the console returns a fresh PNG data URL (reload afterwards).

## Inspiration

These were found through web search. The build environment blocked the sites themselves, so only search descriptions were read. No code, art or text was taken from them.

- Landfall, a tiny-planet portfolio template: https://www.framer.com/marketplace/templates/landfall/
- G-ser Portfolio, Little World: https://discourse.threejs.org/t/g-ser-portfolio-little-world/98143
- An open world space experience as a portfolio: https://discourse.threejs.org/t/an-open-world-space-experience-as-a-portfolio/74951
- James Murray 3D Portfolio: https://www.awwwards.com/sites/james-murray-3d-portfolio
- 3D planet exploration, Made By Yuma: https://www.awwwards.com/inspiration/3d-orbit-control-made-by-yuma

## Licences

- three.js r188, MIT, bundled and minified in `vendor/three.min.js` (`vendor/three.LICENSE.txt`)
- Bagel Fat One and Figtree, SIL Open Font License 1.1 (`fonts/*.LICENSE.txt`)
