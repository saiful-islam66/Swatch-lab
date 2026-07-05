# Swatch Lab

A color palette generator and WCAG accessibility checker, built with plain HTML, CSS, and JavaScript — no frameworks, no build step, no dependencies beyond a Google Fonts link.

**Live demo:** add your GitHub Pages link here once deployed, e.g. `https://<your-username>.github.io/swatch-lab/`

## What it does

- **Generate a palette** from any base color using five classic color-theory harmony rules: Complementary, Analogous, Triadic, Monochrome, and Shades.
- **Check accessibility** — pick any two colors from your palette as a text/background pair and see the real WCAG contrast ratio, with pass/fail badges for AA and AAA at both normal and large text sizes.
- **Live preview** — a sample card renders your chosen pair in actual use, so you can judge readability by eye too.
- **Export** — copy your palette as ready-to-paste CSS custom properties (`--swatch-1` through `--swatch-5`).
- **Dark mode** — toggle the app's own theme (does not affect your generated palette).
- **Copy any swatch** — click a paint chip to copy its hex code to your clipboard.

## How to use

1. Pick a base color with the color picker, or type a hex code directly.
2. Choose a harmony rule — the palette updates instantly.
3. Click any chip to copy its hex code.
4. In the accessibility section, pick a text color and a background color from your palette.
5. Read the contrast ratio and pass/fail badges, and check the live preview card.
6. Click "Export as CSS" to copy the whole palette as CSS variables.

Click **"How this works"** in the app itself for a full explanation of the harmony rules and WCAG standards.

## Files

- `index.html` — structure and content
- `style.css` — all styling, including light/dark theme variables
- `script.js` — color math, palette generation, contrast calculation, and all interactivity

## Running locally

No build step needed. Just open `index.html` in a browser, or serve the folder with any static file server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploying to GitHub Pages

1. Push these files to a GitHub repository (they can live at the repo root).
2. Go to **Settings → Pages**.
3. Under **Source**, choose **Deploy from a branch**, pick your default branch and the `/ (root)` folder.
4. Save — your live URL will appear at the top of that page after a minute or two.

## Accessibility notes

Contrast ratios are calculated using the official WCAG 2.x relative luminance formula (not an approximation). Thresholds used:

| Standard | Text size | Minimum ratio |
|---|---|---|
| AA | Normal | 4.5:1 |
| AA | Large (18pt+ or 14pt+ bold) | 3:1 |
| AAA | Normal | 7:1 |
| AAA | Large | 4.5:1 |

## License

Free to use, modify, and adapt for your own projects.
