# Outcry: portfolio of Prakyath Tejsundar

A personal market floor. Projects are listings, skills are sectors, and contact is an order ticket.
The colours come from the pink sheets that over-the-counter quotes used to be printed on, set against
quote-board green. The name comes from open outcry, when traders shouted prices across the floor.

## What is real and what is illustration

- **Attention chart:** plots which project is open on the board during this visit, measured in the browser tab and never
  sent or stored. A short tour changes the open project until the visitor picks one. It is not a performance figure.
- **Tech depth table:** the stacks listed for the four projects, nothing else.
- **Skills map:** area is the number of skills listed per sector, not proficiency.
- **EMI calculator:** the standard reducing-balance formula, written for this page. It is not FINVISTA's code.
- **ALTER-EGO points and the Dose Doctor / DoseDost pairing:** illustrations, labelled as such on the page.

## Controls

`/` or `Ctrl/Cmd K` opens the command palette, `1` to `4` switch the board, and "Pause motion" stops the animation.
Reduced-motion settings are respected. All project, skill and contact content is plain HTML and works without JavaScript.

## Run

    python3 -m http.server 8107

Then open http://localhost:8107. There is no build step. On GitHub Pages, serve the branch root.

## Credits

- Archivo variable font by The Archivo Project Authors, SIL Open Font License 1.1 (`assets/fonts/OFL.txt`).
- No JavaScript libraries. The code, demos and rosette (`assets/rosette.svg`) are original.

## Inspiration

Found through web search. The pages themselves could not be opened from the build environment, so these informed the
direction only, from their search summaries. No code, art or text was taken.

- https://www.framer.com/marketplace/templates/commitfolio/ (projects as shares, amber on black; this design deliberately goes elsewhere)
- https://adminlte.io/blog/trading-dashboard-design-examples/
- https://contra.com/p/FcOUrlbX-equinox-trading-dashboard-uiux-design-concept (a light trading dashboard)
- https://github.com/vincelwt/gloomberb (keyboard-driven finance terminal)
- https://en.wikipedia.org/wiki/Open_outcry
