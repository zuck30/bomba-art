/* bomba art — ai studio: bring your own key, describe a scene, get a checked inline svg */
(function () {
  'use strict';

  var UI = window.BombaUI;
  var SVG = window.BombaSvg;
  var ART_DATA = window.BOMBA_ARTWORKS || { artworks: [] };
  if (!UI || !SVG) return;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var esc = UI.esc;

  var STORE_KEY = 'bomba-art-ai';
  var HISTORY_KEY = 'bomba-art-history';
  var MAX_HISTORY = 12;

  var PROVIDERS = {
    openai: {
      label: 'openai',
      models: ['gpt-4.1', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4o-mini', 'o4-mini'],
      defaultModel: 'gpt-4.1',
      keyPlaceholder: 'sk-...',
      note: 'your key is saved only in this browser and sent straight to openai.'
    },
    anthropic: {
      label: 'anthropic',
      models: ['claude-sonnet-4-5', 'claude-opus-4-5', 'claude-haiku-4-5', 'claude-sonnet-4-20250514'],
      defaultModel: 'claude-sonnet-4-5',
      keyPlaceholder: 'sk-ant-...',
      note: 'your key is saved only in this browser and sent straight to anthropic from your browser.'
    },
    gemini: {
      label: 'gemini',
      models: ['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'],
      defaultModel: 'gemini-2.5-flash',
      keyPlaceholder: 'AIza...',
      note: 'your key is saved only in this browser and sent straight to google ai studio.'
    },
    deepseek: {
      label: 'deepseek',
      models: ['deepseek-flash', 'deepseek-v4-pro'],
      defaultModel: 'deepseek-flash',
      keyPlaceholder: 'sk-...',
      note: 'your key is saved only in this browser and sent straight to deepseek.'
    },
    custom: {
      label: 'custom',
      models: ['llama3.1', 'qwen2.5-coder', 'mistral-small3.1', 'gpt-4o-mini'],
      defaultModel: '',
      keyPlaceholder: 'optional for local models',
      note: 'any openai-compatible endpoint works: ollama, lm studio, vllm, or your own gateway. the key is optional for local models.',
      needsBase: true
    }
  };

  /* ── settings ──────────────────────────────────────────────── */
  var state = { provider: 'openai', keys: {}, models: {}, baseUrl: '' };
  try {
    var rawSettings = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    if (rawSettings && typeof rawSettings === 'object') {
      if (PROVIDERS[rawSettings.provider]) state.provider = rawSettings.provider;
      if (rawSettings.keys && typeof rawSettings.keys === 'object') state.keys = rawSettings.keys;
      if (rawSettings.models && typeof rawSettings.models === 'object') state.models = rawSettings.models;
      if (typeof rawSettings.baseUrl === 'string') state.baseUrl = rawSettings.baseUrl;
    }
  } catch (e) {}
  function saveSettings() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ── history ───────────────────────────────────────────────── */
  var history = [];
  try {
    var rawHistory = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    if (Array.isArray(rawHistory)) {
      history = rawHistory.filter(function (item) {
        return item && typeof item.svg === 'string' && typeof item.id === 'string' && item.svg.indexOf('<svg') !== -1;
      }).slice(0, MAX_HISTORY);
    }
  } catch (e) {}
  function saveHistory() {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch (e) {
      // local storage is small in some browsers: drop the oldest until it fits
      while (history.length > 1) {
        history.pop();
        try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); return; } catch (err) {}
      }
      try { localStorage.removeItem(HISTORY_KEY); } catch (err2) {}
    }
  }

  /* ── prompt ────────────────────────────────────────────────── */
  var STYLE_REFERENCE = 'macbook-air';
  function buildSystemPrompt() {
    return [
      'You are bomba art, an illustrator who hand-builds layered flat inline SVG artworks for websites. You answer with ONE complete SVG document and nothing else.',
      '',
      'OUTPUT FORMAT',
      '- Return only raw SVG markup. Start with <svg ...> and end with </svg>. No markdown fences, no explanations, no prose before or after.',
      '- Root element: <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">',
      '- Do not put width or height on the root element.',
      '',
      'HARD RULES (an automated checker rejects violations)',
      '1. Transparent canvas: no full-canvas background rect (width 400 and height 400 with a fill), and no gradient id ending in "-bg". The host page supplies the surface behind the artwork.',
      '2. Build a real, recognizable scene with at least 24 shapes (20 is the hard floor). Include at least one stroked <path> for a chart line, cable, or scene detail.',
      '3. Forbidden elements: <text>, <tspan>, <image>, <use>, <filter>, <radialGradient>, <clipPath>, <style>, <script>, <foreignObject>, and any external reference. Never draw lettering; show text as rounded bars and rules.',
      '4. Linear gradients belong on screens and metal bodies only. Use two stops, prefix every gradient id per scene (for example bmG-screen and bmG-metal), keep ids unique inside the file, resolve every url(#id), and use at most 4 gradients.',
      '5. Every element must depict something. No gradient blobs, orbit rings, random star/dot backgrounds, glows, or decorative noise. Do not add ambient yellow sticky notes or coffee cups.',
      '',
      'STYLE',
      '- Flat layered illustration built back to front: ground shadow or desk edge, then main device or subject, then screen UI, then physical details, then small accents.',
      '- Palette: deep teal #07465F, screen blue ramp #0B7FA8 to #07465F, sky #88CBE4, orange #F47D41 and yellow #F1C74F as small accents, ink #171310, paper white #FFFFFF; metals #EAF2F6, #B4C7D3, #A9C4D3, #DCE7ED.',
      '- Yellow is a small accent for dots, suns and highlights only. Never use yellow as a large fill.',
      '- Line family: strokes 2 to 3 units with round caps and joins. Corner radii: 9 to 12 on device shells, 4 to 6 on screens and cards, 2 to 3 on keys and chips.',
      '- Screens show believable UI: a toolbar with three window dots, cards, a side panel, a bar or line chart, short rounded rule blocks instead of text, and at least one accent block.',
      '- Devices show physical detail: bezel, camera dot, chin, stand, base, keyboard key grid, trackpad, ports, cables.',
      '- Center the subject with breathing room inside the 400 x 400 canvas and keep the corners transparent.',
      '- Use simple SVG primitives: rect, circle, ellipse, path, polygon, polyline, line. Use <g> transforms only when they belong to an object.',
      '- Match the craft level and visual language of the reference artwork, but draw a brand new scene. Never copy the reference composition or its geometry.',
      '',
      'SIGNATURE INGREDIENTS (always use these; the style is fixed, not chosen by the user)',
      '- Deep teal #07465F: device shells, screen bezels, dark UI panels, ground shadows. Sky #88CBE4: secondary UI bars, highlights, cables. Orange #F47D41: primary action buttons, hot dots, accent cards. Yellow #F1C74F: small highlight dots, chart lines and suns only.',
      '- Screen ramp: linearGradient from #0B7FA8 at top-left to #07465F at bottom-right. Metal ramp: #EAF2F6 at top to #B4C7D3 at bottom.',
      '- Every screen UI: top bar with three 2 to 3 unit window dots (orange, yellow, sky), a white translucent header strip at 14 percent opacity, a side panel at 10 to 12 percent white, KPI cards at 16 percent white, rounded text bars at 35 to 70 percent white opacity.',
      '- Every device: dark teal bezel with inset screen, camera dot, chin, stand, base, white specular top-edge strip at 50 to 65 percent opacity, soft ground ellipse in #07465F at 10 to 12 percent opacity.',
      '- Metal and white surfaces: #EDF4F7 and #DCE7ED fills with #A9C4D3 strokes at 2 units and #B4C7D3 shadows.',
      '- Composition: the subject fills about 70 to 85 percent of the canvas width and rests on a horizontal desk line around y=322 to 338 or a clean ground shadow, with transparent corners.'
    ].join('\n');
  }

  function buildUserMessage(prompt, reference) {
    var parts = ['SCENE BRIEF\n' + prompt];
    if (reference) {
      parts.push('STYLE REFERENCE — study the palette, line weight, radii, layering and level of detail only. Do not copy this scene or its shapes. The new artwork must depict the scene brief above.\n\n' + reference.svg);
    }
    parts.push('Return only the raw <svg> document for the scene brief.');
    return parts.join('\n\n');
  }

  function repairMessage(validation) {
    var lines = [];
    if (validation.errors && validation.errors.length) {
      lines.push('Your previous SVG failed the bomba art checker:');
      validation.errors.forEach(function (e) { lines.push('- ' + e); });
    } else {
      lines.push('Your previous answer did not contain a complete valid <svg>...</svg> document.');
    }
    lines.push('');
    lines.push('Fix every issue and return the complete corrected SVG only. Keep the same scene, palette and detail level. Start with <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"> and end with </svg>. No markdown fences, no explanation.');
    return lines.join('\n');
  }

  /* ── provider calls ────────────────────────────────────────── */
  function normalizeModel(provider, model) {
    var raw = String(model || '').trim();
    if (provider !== 'deepseek') return raw;
    var key = raw.toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (!key) return raw;
    if (key.indexOf('flash') !== -1 || key.indexOf('chat') !== -1 || key.indexOf('reasoner') !== -1) return 'deepseek-flash';
    if (key.indexOf('pro') !== -1) return 'deepseek-v4-pro';
    return raw;
  }
  function splitMessages(messages) {
    var system = messages.filter(function (m) { return m.role === 'system'; }).map(function (m) { return m.content; }).join('\n\n');
    var rest = messages.filter(function (m) { return m.role !== 'system'; }).map(function (m) { return { role: m.role, content: m.content }; });
    return { system: system, rest: rest };
  }
  function readApiError(res, text) {
    var message = '';
    var code = '';
    try {
      var data = JSON.parse(text);
      var err = data && data.error;
      if (err) {
        if (typeof err === 'string') message = err;
        else message = err.message || err.type || '';
        code = err.code || err.status || '';
      }
      if (!message && data && typeof data.message === 'string') message = data.message;
      if (!message && data && data.promptFeedback && data.promptFeedback.blockReason) message = 'blocked: ' + data.promptFeedback.blockReason;
    } catch (e) {
      message = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    }
    var out = new Error(message || ('request failed with status ' + res.status));
    out.status = res.status;
    out.code = code;
    return out;
  }
  function contentFromOpenAi(data) {
    var msg = data && data.choices && data.choices[0] && data.choices[0].message;
    if (!msg) return '';
    if (typeof msg.content === 'string') return msg.content;
    if (Array.isArray(msg.content)) {
      return msg.content.map(function (c) { return typeof c === 'string' ? c : (c && (c.text || '')); }).join('');
    }
    return '';
  }
  function callProvider(provider, model, key, baseUrl, messages, signal) {
    var split = splitMessages(messages);

    if (provider === 'anthropic') {
      return fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: signal,
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: model,
          max_tokens: 8192,
          system: split.system,
          messages: split.rest.map(function (m) { return { role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }; })
        })
      }).then(function (res) {
        return res.text().then(function (text) {
          if (!res.ok) throw readApiError(res, text);
          var data = JSON.parse(text);
          var blocks = (data && data.content) || [];
          return blocks.filter(function (b) { return b && b.type === 'text'; }).map(function (b) { return b.text || ''; }).join('\n');
        });
      });
    }

    if (provider === 'gemini') {
      var modelPath = String(model).replace(/^models\//, '');
      var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modelPath) + ':generateContent?key=' + encodeURIComponent(key);
      var body = {
        contents: split.rest.map(function (m) {
          return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] };
        }),
        generationConfig: { maxOutputTokens: 8192 }
      };
      if (split.system) body.systemInstruction = { parts: [{ text: split.system }] };
      return fetch(url, {
        method: 'POST',
        signal: signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body)
      }).then(function (res) {
        return res.text().then(function (text) {
          if (!res.ok) throw readApiError(res, text);
          var data = JSON.parse(text);
          var candidate = data && data.candidates && data.candidates[0];
          var parts = candidate && candidate.content && candidate.content.parts;
          var out = Array.isArray(parts) ? parts.map(function (p) { return p && p.text ? p.text : ''; }).join('') : '';
          if (!out && data && data.promptFeedback && data.promptFeedback.blockReason) {
            throw new Error('gemini blocked the prompt (' + data.promptFeedback.blockReason + ')');
          }
          return out;
        });
      });
    }

    // openai, deepseek and custom openai-compatible endpoints
    var endpoint;
    if (provider === 'custom') {
      endpoint = String(baseUrl || '').trim().replace(/\/+$/, '') + '/chat/completions';
    } else if (provider === 'deepseek') {
      endpoint = 'https://api.deepseek.com/chat/completions';
    } else {
      endpoint = 'https://api.openai.com/v1/chat/completions';
    }
    var headers = { 'content-type': 'application/json' };
    if (key) headers.Authorization = 'Bearer ' + key;
    return fetch(endpoint, {
      method: 'POST',
      signal: signal,
      headers: headers,
      body: JSON.stringify({
        model: model,
        messages: messages.map(function (m) { return { role: m.role, content: m.content }; })
      })
    }).then(function (res) {
      return res.text().then(function (text) {
        if (!res.ok) throw readApiError(res, text);
        var data = JSON.parse(text);
        var content = contentFromOpenAi(data);
        if (!content && data && data.choices && data.choices[0] && data.choices[0].finish_reason === 'length') {
          throw new Error('the model hit its output limit before finishing the svg');
        }
        return content;
      });
    });
  }

  /* ── DOM ───────────────────────────────────────────────────── */
  var form = $('#studio-form');
  if (!form) return;
  var providerSwitch = $('#provider-switch');
  var modelInput = $('#studio-model');
  var modelList = $('#studio-model-list');
  var keyInput = $('#studio-key');
  var keyToggle = $('#key-toggle');
  var baseField = $('#base-url-field');
  var baseInput = $('#studio-base');
  var keyNote = $('#key-note');
  var forgetBtn = $('#forget-keys');
  var promptInput = $('#studio-prompt');
  var chips = $('#prompt-chips');
  var generateBtn = $('#studio-generate');
  var cancelBtn = $('#studio-cancel');
  var statusEl = $('#studio-status');
  var errorsEl = $('#studio-errors');
  var preview = $('#studio-preview');
  var previewMount = $('#studio-preview-mount');
  var surfaceSwitch = $('#studio-surface-switch');
  var resultBox = $('#studio-result');
  var resultTitle = $('#studio-result-title');
  var resultPrompt = $('#studio-result-prompt');
  var checksEl = $('#studio-checks');
  var codeEl = $('#studio-code');
  var copyBtn = $('#studio-copy');
  var downloadBtn = $('#studio-download');
  var downloadPngBtn = $('#studio-download-png');
  var formatTabs = $$('[data-result-format]');
  var historyWrap = $('#studio-history');
  var historyGrid = $('#studio-history-grid');
  var clearHistoryBtn = $('#clear-history');

  var current = null;
  var currentValidation = null;
  var currentFormat = 'svg';
  var busy = false;
  var controller = null;
  var timer = null;

  /* ── provider UI ───────────────────────────────────────────── */
  function renderProviders() {
    providerSwitch.innerHTML = Object.keys(PROVIDERS).map(function (id) {
      return '<button type="button" data-provider="' + esc(id) + '" aria-pressed="' + (id === state.provider ? 'true' : 'false') + '">' + esc(PROVIDERS[id].label) + '</button>';
    }).join('');
  }
  function syncProviderUI(resetKeyVisibility) {
    var cfg = PROVIDERS[state.provider];
    $$('button', providerSwitch).forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.provider === state.provider ? 'true' : 'false');
    });
    modelList.innerHTML = cfg.models.map(function (m) { return '<option value="' + esc(m) + '"></option>'; }).join('');
    modelInput.value = state.models[state.provider] || cfg.defaultModel || '';
    modelInput.placeholder = cfg.defaultModel || 'model name';
    keyInput.value = state.keys[state.provider] || '';
    keyInput.placeholder = cfg.keyPlaceholder || 'api key';
    baseField.hidden = !cfg.needsBase;
    baseInput.value = state.baseUrl || '';
    keyNote.textContent = cfg.note;
    syncForgetBtn();
    if (resetKeyVisibility) {
      keyInput.type = 'password';
      keyToggle.setAttribute('aria-pressed', 'false');
      keyToggle.setAttribute('aria-label', 'show api key');
      keyToggle.innerHTML = UI.uiIcon('eye');
    }
  }
  function syncForgetBtn() {
    if (forgetBtn) forgetBtn.disabled = !Object.keys(state.keys).some(function (k) { return Boolean(state.keys[k]); });
  }
  keyToggle.innerHTML = UI.uiIcon('eye');
  keyToggle.addEventListener('click', function () {
    var show = keyInput.type === 'password';
    keyInput.type = show ? 'text' : 'password';
    keyToggle.setAttribute('aria-pressed', show ? 'true' : 'false');
    keyToggle.setAttribute('aria-label', show ? 'hide api key' : 'show api key');
    keyToggle.innerHTML = UI.uiIcon(show ? 'eye-off' : 'eye');
  });
  renderProviders();
  syncProviderUI(false);

  providerSwitch.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-provider]');
    if (!btn || busy) return;
    var next = btn.dataset.provider;
    if (!PROVIDERS[next]) return;
    state.provider = next;
    saveSettings();
    syncProviderUI(true);
  });
  modelInput.addEventListener('input', function () {
    state.models[state.provider] = modelInput.value.trim();
    saveSettings();
  });
  keyInput.addEventListener('input', function () {
    state.keys[state.provider] = keyInput.value.trim();
    saveSettings();
    syncForgetBtn();
  });
  baseInput.addEventListener('input', function () {
    state.baseUrl = baseInput.value.trim();
    saveSettings();
  });

  /* ── forget saved keys ─────────────────────────────────────── */
  if (forgetBtn) forgetBtn.addEventListener('click', function () {
    state.keys = {};
    saveSettings();
    syncProviderUI(true);
    UI.toast('saved api keys forgotten');
  });

  /* ── prompt helpers ────────────────────────────────────────── */
  if (chips) chips.addEventListener('click', function (e) {
    var chip = e.target.closest('.chip[data-prompt]');
    if (!chip) return;
    promptInput.value = chip.dataset.prompt;
    promptInput.focus();
  });

  /* ── preview surface ───────────────────────────────────────── */
  if (surfaceSwitch) surfaceSwitch.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-surface]');
    if (!btn) return;
    preview.dataset.surface = btn.dataset.surface;
    $$('button', surfaceSwitch).forEach(function (b) {
      b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    });
  });

  /* ── initial sample preview ────────────────────────────────── */
  (function initSample() {
    var sample = UI.artByName.get('design-system') || UI.artByName.get('analytics-desk') || ART_DATA.artworks[0];
    if (!sample) return;
    previewMount.innerHTML = SVG.scopeIds(sample.svg, 'sample');
  })();

  /* ── result rendering ──────────────────────────────────────── */
  function codeFor(format) {
    if (!current) return '';
    if (format === 'html') return SVG.svgToHtml(current.svg);
    if (format === 'jsx') return SVG.svgToJsx(current.svg);
    return current.svg;
  }
  function renderResultCode() {
    formatTabs.forEach(function (tab) {
      var on = tab.dataset.resultFormat === currentFormat;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
    });
    codeEl.textContent = codeFor(currentFormat);
    UI.setBtn(copyBtn, UI.uiIcon('copy') + '<span>copy ' + currentFormat + '</span>');
  }
  function renderChecks(v) {
    var items = [];
    if (v.ok) items.push({ cls: 'ok', text: 'bomba check passed' });
    else items.push({ cls: 'bad', text: v.errors.length + ' issue' + (v.errors.length === 1 ? '' : 's') + ' left after repair' });
    if (v.stats && v.stats.shapes) items.push({ cls: 'ok', text: v.stats.shapes + ' shapes' });
    if (v.stats && typeof v.stats.gradients === 'number') items.push({ cls: 'ok', text: v.stats.gradients + ' gradient' + (v.stats.gradients === 1 ? '' : 's') });
    if (v.stats && v.stats.strokedPaths) items.push({ cls: 'ok', text: v.stats.strokedPaths + ' stroked path' + (v.stats.strokedPaths === 1 ? '' : 's') });
    if (v.warnings && v.warnings.length) {
      v.warnings.forEach(function (w) { items.push({ cls: 'warn', text: w }); });
    }
    if (v.errors && v.errors.length) {
      v.errors.forEach(function (err) { items.push({ cls: 'bad', text: err }); });
    }
    checksEl.innerHTML = items.map(function (it) {
      return '<span class="studio-check studio-check--' + it.cls + '">' + esc(it.text) + '</span>';
    }).join('');
  }
  function renderResult() {
    if (!current) return;
    var v = currentValidation || { ok: true, errors: [], warnings: [], stats: current.stats || {} };
    resultBox.hidden = false;
    resultTitle.textContent = current.title;
    resultPrompt.textContent = current.prompt;
    renderChecks(v);
    renderResultCode();
    previewMount.innerHTML = SVG.scopeIds(current.svg, 'gen-' + current.id);
  }
  if (formatTabs.length) formatTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      if (!current) return;
      currentFormat = tab.dataset.resultFormat;
      renderResultCode();
    });
  });
  if (copyBtn) copyBtn.addEventListener('click', function () {
    if (!current) return;
    var text = codeFor(currentFormat);
    UI.copyText(text).then(function (ok) {
      if (!ok) { UI.toast('copy failed — select the code and copy manually'); return; }
      UI.toast('copied ' + currentFormat + ' for ' + current.title);
      UI.flashCopied(copyBtn, 'copied');
    });
  });
  if (downloadBtn) downloadBtn.addEventListener('click', function () {
    if (!current) return;
    SVG.downloadSvg(current.svg, SVG.slugify(current.title) + '.svg');
    UI.toast('downloaded ' + SVG.slugify(current.title) + '.svg');
  });
  if (downloadPngBtn) downloadPngBtn.addEventListener('click', function () {
    if (!current) return;
    var slug = SVG.slugify(current.title);
    downloadPngBtn.disabled = true;
    SVG.downloadPng(current.svg, slug + '.png', 1200).then(function () {
      UI.toast('downloaded ' + slug + '.png · transparent background');
    }, function (err) {
      UI.toast('png download failed' + (err && err.message ? ': ' + err.message : ''));
    }).then(function () {
      downloadPngBtn.disabled = false;
    });
  });

  /* ── history rendering ─────────────────────────────────────── */
  function renderHistory() {
    if (!historyWrap || !historyGrid) return;
    historyWrap.hidden = history.length === 0;
    historyGrid.innerHTML = history.map(function (item) {
      var label = item.title || SVG.titleFromPrompt(item.prompt);
      return '<article class="art-card studio-history-card">' +
        '<button class="art-card-open studio-history-open" type="button" data-history-id="' + esc(item.id) + '" aria-label="open generation: ' + esc(label) + '">' +
          '<span class="art-stage"><span class="art-mount" aria-hidden="true">' + SVG.scopeIds(item.svg, 'hist-' + item.id) + '</span></span>' +
          '<span class="art-card-meta"><span>' +
            '<span class="art-card-title">' + esc(label) + '</span>' +
            '<span class="art-card-desc">' + esc(item.prompt) + '</span>' +
          '</span></span>' +
        '</button>' +
        '<button class="studio-history-delete icon-btn" type="button" data-history-delete="' + esc(item.id) + '" aria-label="delete generation: ' + esc(label) + '" title="delete">' + UI.uiIcon('trash') + '</button>' +
      '</article>';
    }).join('');
  }
  if (historyGrid) historyGrid.addEventListener('click', function (e) {
    var del = e.target.closest('[data-history-delete]');
    if (del) {
      e.preventDefault();
      e.stopPropagation();
      var delId = del.dataset.historyDelete;
      history = history.filter(function (item) { return item.id !== delId; });
      saveHistory();
      renderHistory();
      if (current && current.id === delId) UI.toast('removed from recent generations');
      else UI.toast('generation removed');
      return;
    }
    var open = e.target.closest('[data-history-id]');
    if (!open || busy) return;
    var item = history.find(function (h) { return h.id === open.dataset.historyId; });
    if (!item) return;
    current = item;
    currentValidation = SVG.validateSvg(item.svg);
    currentFormat = 'svg';
    renderResult();
    clearErrors();
    setStatus('loaded “' + item.title + '” from recent generations.', '');
    var previewTop = preview.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top: previewTop, behavior: 'smooth' });
  });
  if (clearHistoryBtn) clearHistoryBtn.addEventListener('click', function () {
    if (!history.length) return;
    history = [];
    saveHistory();
    renderHistory();
    UI.toast('cleared recent generations');
  });

  /* ── status + errors ───────────────────────────────────────── */
  function setStatus(text, tone) {
    statusEl.textContent = text;
    statusEl.dataset.tone = tone || '';
  }
  function clearErrors() {
    errorsEl.hidden = true;
    errorsEl.innerHTML = '';
  }
  function showError(message, hints) {
    errorsEl.hidden = false;
    var html = '<strong>' + esc(message) + '</strong>';
    if (hints && hints.length) {
      html += '<ul>' + hints.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>';
    }
    errorsEl.innerHTML = html;
  }
  function errorHints(err) {
    var hints = [];
    if (err && (err.status === 401 || err.status === 403)) {
      hints.push('check that the api key is correct and has access to the selected model.');
    } else if (err && err.status === 429) {
      hints.push('rate limit or out of quota: wait a moment or check your provider billing.');
    } else if (err && err.status === 404) {
      hints.push('the model name may not exist for this provider. check the model field.');
    }
    if (err && err.name === 'TypeError') {
      hints.push('the request could not reach the provider. this is often a network issue or a provider blocking direct browser requests (cors).');
    }
    return hints;
  }

  function setBusy(on) {
    busy = on;
    generateBtn.disabled = on;
    cancelBtn.hidden = !on;
    $$('button', providerSwitch).forEach(function (b) { b.disabled = on; });
    modelInput.disabled = on;
    keyInput.disabled = on;
    baseInput.disabled = on;
    promptInput.disabled = on;
    if (on) {
      clearErrors();
      cancelBtn.textContent = 'cancel';
    }
  }

  /* ── generate ──────────────────────────────────────────────── */
  function validateInputs(prompt) {
    if (!prompt) {
      setStatus('write a description of the scene first.', 'error');
      promptInput.focus();
      return false;
    }
    var cfg = PROVIDERS[state.provider];
    var model = modelInput.value.trim();
    var key = keyInput.value.trim();
    var base = baseInput.value.trim();
    if (!model) {
      setStatus('set a model name for ' + cfg.label + '.', 'error');
      modelInput.focus();
      return false;
    }
    if (!cfg.needsBase && !key) {
      setStatus('paste your ' + cfg.label + ' api key to generate.', 'error');
      keyInput.focus();
      return false;
    }
    if (cfg.needsBase && !base) {
      setStatus('set a base url for your custom endpoint, for example http://localhost:11434/v1.', 'error');
      baseInput.focus();
      return false;
    }
    return true;
  }

  async function generate(prompt) {
    var provider = state.provider;
    var model = normalizeModel(provider, modelInput.value.trim());
    if (model !== modelInput.value.trim()) modelInput.value = model;
    var key = keyInput.value.trim();
    var base = baseInput.value.trim();
    state.models[provider] = model;
    state.keys[provider] = key;
    if (provider === 'custom') state.baseUrl = base;
    saveSettings();

    var reference = UI.artByName.get(STYLE_REFERENCE) || ART_DATA.artworks[0] || null;
    var messages = [
      { role: 'system', content: buildSystemPrompt() },
      { role: 'user', content: buildUserMessage(prompt, reference) }
    ];

    controller = new AbortController();
    var startedAt = Date.now();
    var pendingLabel = 'asking ' + model + '…';
    setBusy(true);
    setStatus(pendingLabel);
    clearTimeout(timer);
    timer = setInterval(function () {
      if (!busy) return;
      var secs = Math.round((Date.now() - startedAt) / 1000);
      setStatus(pendingLabel + ' ' + secs + 's');
    }, 1000);

    try {
      var raw = await callProvider(provider, model, key, base, messages, controller.signal);
      var sanitized = null;
      var validation = null;
      var attempts = 0;
      var maxRepairs = 2;
      for (;;) {
        var extracted = SVG.extractSvg(raw);
        var san = SVG.sanitizeSvg(extracted);
        if (!san.ok) {
          sanitized = null;
          validation = {
            ok: false,
            errors: [san.error === 'empty response' ? 'response did not contain an <svg>...</svg> block' : san.error],
            warnings: [],
            stats: { shapes: 0, gradients: 0, strokedPaths: 0, ids: 0 }
          };
        } else {
          sanitized = san.svg;
          validation = SVG.validateSvg(sanitized);
        }
        if (validation.ok || attempts >= maxRepairs) break;
        attempts++;
        pendingLabel = 'checking svg · repairing (' + attempts + '/' + maxRepairs + ')…';
        setStatus(pendingLabel);
        messages.push({ role: 'assistant', content: raw });
        messages.push({ role: 'user', content: repairMessage(validation) });
        raw = await callProvider(provider, model, key, base, messages, controller.signal);
      }

      if (!sanitized) {
        throw new Error((validation && validation.errors && validation.errors.join('; ')) || 'the model did not return a usable svg');
      }

      var item = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        title: SVG.titleFromPrompt(prompt),
        prompt: prompt,
        svg: sanitized,
        provider: provider,
        model: model,
        createdAt: Date.now(),
        stats: validation.stats,
        warnings: validation.warnings,
        errors: validation.errors
      };
      current = item;
      currentValidation = validation;
      currentFormat = 'svg';
      renderResult();
      history = [item].concat(history.filter(function (h) { return h.id !== item.id; })).slice(0, MAX_HISTORY);
      saveHistory();
      renderHistory();
      if (validation.ok) {
        setStatus('done in ' + Math.max(1, Math.round((Date.now() - startedAt) / 1000)) + 's · bomba check passed.', 'ok');
      } else {
        setStatus('done · check found ' + validation.errors.length + ' issue' + (validation.errors.length === 1 ? '' : 's') + ' to review.', 'warn');
        showError('the svg rendered, but it still has check issues:', validation.errors);
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        setStatus('generation cancelled.', '');
      } else {
        var message = (err && err.message) ? err.message : 'something went wrong';
        setStatus('generation failed.', 'error');
        showError(message, errorHints(err));
      }
    } finally {
      clearInterval(timer);
      timer = null;
      controller = null;
      setBusy(false);
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var prompt = promptInput.value.trim();
    if (!validateInputs(prompt)) return;
    generate(prompt);
  });
  cancelBtn.addEventListener('click', function () {
    if (controller) controller.abort();
  });

  renderHistory();
})();
