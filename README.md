<p align="center">
  <img src="assets/logo.svg" width="160" alt="Bomba Art logo">
</p>

# Bomba Art

[![artworks](https://img.shields.io/badge/artworks-18-161616)](sources/artworks.json)
[![license](https://img.shields.io/badge/license-mit-black)](LICENSE)

Layered 400 × 400 inline SVG artworks in the Bomba style, plus a static web studio where you bring your own AI API key, describe a scene, and get a checked SVG back for your website.

Bomba Art is its own project, separate from `bomba-icons`. No login, no backend, no runtime. Every artwork is a plain transparent SVG file.

## What is here

- **Studio** at `/`: pick a provider, paste your API key, write a scene brief, and generate. The Bomba style recipe and a fixed reference artwork are included automatically, and a forget keys button clears every saved key from the browser. Results are sanitized, checked against the Bomba rules, repaired up to two times by the model when a check fails, and can be copied as `svg`, `html` or `jsx`, downloaded as `.svg`, or downloaded as a transparent-background `.png`.
- **Gallery** at `/gallery/`: all shipped artworks in a searchable grid with paper, night and sky preview surfaces. Each artwork has a detail page with copy, download, source and previous/next links.
- **Recent generations**: the last 12 results are kept in your browser's local storage so you can reopen them without spending another request.

## Providers

| Provider | Endpoint | Models field |
| --- | --- | --- |
| `openai` | `api.openai.com/v1/chat/completions` | `gpt-4.1`, `gpt-4o`, `gpt-4.1-mini`, `o4-mini` or any model on your account |
| `anthropic` | `api.anthropic.com/v1/messages` | `claude-sonnet-4-5`, `claude-opus-4-5`, `claude-haiku-4-5` or any model on your account |
| `gemini` | `generativelanguage.googleapis.com/v1beta` | `gemini-2.5-pro`, `gemini-2.5-flash`, `gemini-2.0-flash` |
| `deepseek` | `api.deepseek.com/chat/completions` | `deepseek-flash` (V4.1 Flash 1214), `deepseek-v4-pro` |
| `custom` | your own base URL + `/chat/completions` | any OpenAI-compatible server: Ollama, LM Studio, vLLM or a gateway |

The model field is a free text input with suggestions, so new model names work without a code change.

## Privacy

The site is static. Your API key and recent generations are stored only in `localStorage` in your browser. Requests go directly from the browser to the provider you choose. There is no Bomba server to receive them. Use the eye button to reveal the key, switch provider to keep separate keys, press forget keys to remove all saved keys, or clear site data to remove everything.

## Development

Node 20+ runs the build, checks and preview server. There are no npm dependencies.

```sh
npm run verify   # build dist/ and validate every artwork svg
npm run dev      # serve dist/ at http://localhost:4173 (pass a port to override)
```

`src/layout.html` and `src/pages/` are the templates. `scripts/build.mjs` renders them into `dist/` as `index.html`, `gallery/index.html` and `gallery/<name>/index.html`, copies `assets/` and raw `artworks/*.svg`, and writes `dist/data/artworks.json` plus `dist/data/artworks.js` (`window.BOMBA_ARTWORKS`).

Pushing `main` runs `.github/workflows/pages.yml`, which runs `npm run verify` and deploys `dist/` to GitHub Pages.

## Adding an artwork

Add `artworks/<name>.svg` with `viewBox="0 0 400 400"`, `preserveAspectRatio="xMidYMid slice"` and `aria-hidden="true"` on the root, then register it in `sources/artworks.json` (array order is showcase order) and run `npm run verify`.

Keep the canvas transparent: no full-viewbox background rect, no `-bg` gradients, no filters, radial gradients, clip paths, rasters, external references or text. Use two-stop linear gradients for metal and screens only, prefix every gradient ID per scene, and include at least 20 shapes plus at least one stroked path. See `STYLE.md` for the full set of rules the studio's checker enforces on generated art.

## How the studio checks generated SVG

`assets/svg-tools.js` extracts the first `<svg>...</svg>` block from the model response, parses and sanitizes it in the browser (strips scripts, event handlers, remote references and blocked elements), validates it against the Bomba rules, and feeds violations back to the model for up to two repair attempts. The same module converts the result to `html` and `jsx`. Stats, warnings and errors appear under the preview.

## License

MIT
