# THE GUIDE banner as the site header

Design approved by Erin on 30 December 2026, from mockups on the live pages.

## Why

The navy header with the chevron mark felt bland. THE GUIDE banner
(`design-assets/the-guide/`) already has the site's character, so it becomes the header.

## What readers see

- **Desktop homepage (from 901px):** a full masthead: "Erin's" and "American Visa" in red
  handwriting, THE GUIDE, sparkles, the London to USA line and "Powered by members in London".
  A 56px navy menu bar sits under it. The masthead scrolls away and the bar stays; the small
  wordmark appears in the bar once the masthead is out of sight.
- **Phones, and every other page:** a white one-row header (84px, or 68px up to 900px wide) with
  the small wordmark, the menu, and the line along the bottom. No "Erin's" and no tagline.
- The line has nine marks, one for each stage. The original banner has ten.

## Approaches

| Option | Trade-off |
|---|---|
| A. White, one row | Closest to the banner, adds 4px on phones |
| B. Full masthead on every page | Most character, but pushes the text down on every page |
| C. Navy, one row | Smallest change, but the red and blue turn pink and pale blue |

Erin picked B on the desktop homepage and A everywhere else, and kept "American Visa".

## Browser tab icon

Erin picked A on 30 December 2026: the banner's red and blue sparkles on a white tile
(`public/favicon.svg`), replacing the chevrons. The others were a navy tile, a red tile and no
tile. The banner's third, smallest sparkle is left out because it is a speck at 16px.

## Link preview image

Erin picked C on 30 December 2026: a large THE GUIDE with "American Visa" on white, the homepage
headline and the address, without "Erin's" or the route line, which are too small to read in a
chat. `scripts/og-image-source.html` is the source and has the command to render it. The old
`og-home.png` stays so that links shared earlier keep their picture.

## Build notes

- Real text and inline SVG, not the PNG, so it stays sharp and readable on phones.
- The masthead is in `index.html`, so it does not push the page down as it loads. The header is
  still built by `nav.js` and styled by `nav.css`. `--sticky-offset` is the one header height.
- Everyday words stay as they are: links, labels, menu order and the skip link do not change.

## Art brief

Adapted by hand from the approved banner. Nothing was generated.

- Type: Source Serif 4 bold for THE GUIDE; Nothing You Could Do for the handwriting
- Colors: `--color-ink`, `--color-mark`, `--color-brand-blue`; on navy `--color-mark-on-blue`
  and `--color-on-blue-faint`
- Output: HTML, CSS and inline SVG
