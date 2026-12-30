# 08 · Ink

Prakyath Tejsundar's portfolio as an East Asian handscroll: one long ink landscape, mounted on silk, that you unroll as you read.

- **Wide screens** read it as a *handscroll*, left to right. Mouse wheel, trackpad, arrow keys, Page Up/Down, Home/End and Tab all move along it. The small skiff on the silk rail shows where you are.
- **Phones and tall screens** read it as a *hanging scroll*, top to bottom, with ordinary scrolling.

## The passages

| Passage | Why this picture |
| --- | --- |
| Skills | Five bamboo stalks, one per field. Each has exactly as many segments as skills listed beside it. It is a count, not a rating. |
| ALTER-EGO | A mountain and its reflection: the digital twin. |
| FINVISTA | Terraced fields with a long view behind. |
| Dose Doctor and DoseDost | Two banks joined by one bridge, a doctor and a patient meeting on it. |
| Contact | The sheet is washed dark. The moon is simply paper left bare. |

The red seal is a Latin "PT" monogram. No Chinese, Japanese or Korean text is imitated.

## How it is painted

- `tools/paint.py` is a small brush engine (washes, dry strokes, mist, pigment pooling). `tools/scenes.py` uses it to paint every picture. Nothing is traced or sampled.
- Each painting also gets an *arrival map* (`*-t.webp`) recording when the ink reached each spot. A WebGL2 shader in `script.js` uses it to let the ink bloom, creep and sharpen as you arrive. Once dry, it is swapped for the plain image and the animation loop sleeps.
- With a mouse, the pointer trails diluted ink that dries. Click bare paper to let a drop fall.
- The portrait is `photo.jpeg`, cropped, toned to ink and paper, and given a brushed round edge. The face is not altered.

Fallbacks: without WebGL, without JavaScript, or with reduced motion, the finished paintings and all text are shown directly.

## Run

```sh
python3 -m http.server 8108   # then open http://localhost:8108
```

No build step and no JavaScript libraries. To repaint: `pip install numpy scipy pillow && python3 tools/scenes.py` (optionally with names, e.g. `hero night`).

## Inspiration

Ideas only; no code, art or text was copied. These pages could not be opened from the build environment, so they were consulted through search summaries only.

- Motoyoshi Takamitsu case study, Codrops: horizontal pacing, little decoration. https://tympanus.net/codrops/?p=88189
- On-scroll revealing WebGL images, Codrops: scroll-driven shader reveals. https://tympanus.net/codrops/2024/02/07/on-scroll-revealing-webgl-image-explorations/
- DANZAN horizontal scroll, Awwwards. https://www.awwwards.com/inspiration/horizontal-scroll-danzan-1
- {Shan, Shui}* by Lingdong Huang: the idea of a generated landscape scroll. https://github.com/LingDong-/shan-shui-inf
- The tradition itself: Song and Yuan dynasty handscrolls.

## Licences

Font: Shippori Mincho, SIL Open Font License 1.1 (`fonts/OFL.txt`), Latin subset from Fontsource.
