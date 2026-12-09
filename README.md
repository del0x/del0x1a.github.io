# 0x1A

Github pages blog with a minimal static site generator.

## [ SPECS ]
- **Core:** Python 3.14
- **Templating:** staticjinja (Jinja2)
- **Styling:** Custom CSS
- **Deployment:** GitHub Pages

## [ WORKFLOW ]
1.  Create note: `touch notes/new-entry.md`
2.  Add metadata block (title, date, tags, resources).
3.  Execute build: `make build`
4.  Develop locally with aut updates `make dev`

## [ DESIGNS ]
The live site uses an open notebook layout with serif headings, plain top navigation, a pixel monogram, a cat-powered dithered solar system, and personal-web buttons. The rolling cat, drive belt, and orbits pause together with the sun control and respect reduced-motion preferences. A small workbench section pairs what is being made with a keyboard sketch and a related note. Earlier designs are kept as branches:

| Branch | Design |
|---|---|
| `design/original` | Parchment, bronze and forest green, with PSX themes |
| `design/editorial` | Minimalist Japanese editorial: off-white, ink, vermilion |
| `design/windows-weblog` | Early-2000s weblog with Windows-style beveled windows |
| `design/zine` | Photocopied zine: paper, black ink, orange spot colour, taped slips |

Try one with `git switch design/<name>`, then `make build` and `make serve`. To publish one, merge or reset `main` to that branch and push; GitHub Pages serves `docs/`.

## [ PROJECT GOALS ]
- [x] Custom terminal-style bullets (>>)
- [x] Automated resource list parsing
- [x] Add a surprise to the ??? page
- [x] Make the kitty "interactable"
- [ ] Move to self-hosted VPS / Docker
- [ ] Add RSS feed generation
- [ ] Build searchable tags