<p align="center">
  <img src="assets/logo.svg" width="160" alt="bomba art logo">
</p>

# bomba art

[![artworks](https://img.shields.io/badge/artworks-23-161616)](sources/artworks.json)
[![license](https://img.shields.io/badge/license-mit-black)](LICENSE)

layered 400 × 400 inline svg artworks in the bomba style, plus a static web studio where you bring your own ai api key, describe a scene, and get a checked svg back for your website.

bomba art is its own project, separate from `bomba-icons`. no login, no backend, no runtime. every artwork is a plain transparent svg file.

## what is here

- **studio** at `/`: pick a provider, paste your api key, write a scene brief, optionally select a shipped artwork as the style reference, and generate. results are sanitized, checked against the bomba rules, repaired up to two times by the model when a check fails, and can be copied as `svg`, `html` or `jsx` or downloaded as a file.
- **gallery** at `/gallery/`: all shipped artworks in a searchable grid with paper, night and sky preview surfaces. each artwork has a detail page with copy, download, source and previous/next links.
- **recent generations**: the last 12 results are kept in your browser's local storage so you can reopen them without spending another request.

## providers

| provider | endpoint | models field |
| --- | --- | --- |
| `openai` | `api.openai.com/v1/chat/completions` | `gpt-4.1`, `gpt-4o`, `gpt-4.1-mini`, `o4-mini` or any model on your account |
| `anthropic` | `api.anthropic.com/v1/messages` | `claude-sonnet-4-5`, `claude-opus-4-5`, `claude-haiku-4-5` or any model on your account |
| `gemini` | `generativelanguage.googleapis.com/v1beta` | `gemini-2.5-pro`, `gemini-2.5-flash`, `gemini-2.0-flash` |
| `openrouter` | `openrouter.ai/api/v1/chat/completions` | any openrouter model id such as `anthropic/claude-sonnet-4.5` |
| `custom` | your own base url + `/chat/completions` | any openai-compatible server: ollama, lm studio, vllm or a gateway |

the model field is a free text input with suggestions, so new model names work without a code change.

## privacy

the site is static. your api key and recent generations are stored only in `localStorage` in your browser. requests go directly from the browser to the provider you choose. there is no bomba server to receive them. use the eye button to reveal the key, switch provider to keep separate keys, or clear site data to remove everything.

## development

node 20+ runs the build, checks and preview server. there are no npm dependencies.

```sh
npm run verify   # build dist/ and validate every artwork svg
npm run dev      # serve dist/ at http://localhost:4173 (pass a port to override)
```

`src/layout.html` and `src/pages/` are the templates. `scripts/build.mjs` renders them into `dist/` as `index.html`, `gallery/index.html` and `gallery/<name>/index.html`, copies `assets/` and raw `artworks/*.svg`, and writes `dist/data/artworks.json` plus `dist/data/artworks.js` (`window.BOMBA_ARTWORKS`).

pushing `main` runs `.github/workflows/pages.yml`, which runs `npm run verify` and deploys `dist/` to github pages.

## adding an artwork

add `artworks/<name>.svg` with `viewBox="0 0 400 400"`, `preserveAspectRatio="xMidYMid slice"` and `aria-hidden="true"` on the root, then register it in `sources/artworks.json` (array order is showcase order) and run `npm run verify`.

keep the canvas transparent: no full-viewbox background rect, no `-bg` gradients, no filters, radial gradients, clip paths, rasters, external references or text. use two-stop linear gradients for metal and screens only, prefix every gradient id per scene, and include at least 20 shapes plus at least one stroked path. see `STYLE.md` for the full set of rules the studio's checker enforces on generated art.

## how the studio checks generated svg

`assets/svg-tools.js` extracts the first `<svg>...</svg>` block from the model response, parses and sanitizes it in the browser (strips scripts, event handlers, remote references and blocked elements), validates it against the bomba rules, and feeds violations back to the model for up to two repair attempts. the same module converts the result to `html` and `jsx`. stats, warnings and errors appear under the preview.

## license

mit
