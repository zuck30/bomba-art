/* bomba art — site interactions (no dependencies) */
(function () {
  'use strict';

  var ART_DATA = window.BOMBA_ARTWORKS || { artworks: [] };
  var SVG = window.BombaSvg;
  var BASE = window.BOMBA_BASE || '';
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function asset(path) { return BASE + path; }

  var UI_ICONS = {
    search: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.8" fill="currentColor" fill-opacity="0.18" data-duo=""/><path d="M15.9 15.9l4.7 4.7"/></svg>',
    moon: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" fill="currentColor" fill-opacity="0.18" data-duo=""/></svg>',
    sun: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.8" fill="currentColor" stroke="none"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></svg>',
    copy: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.6" fill="currentColor" fill-opacity="0.18" data-duo=""/><path d="M6.5 4h6.5a2.5 2.5 0 0 1 2.5 2.5V8"/><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4M4 6.5v6.7a2.5 2.5 0 0 0 2.5 2.5H8"/></svg>',
    check: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/><path d="M6.2 10.8l3.4 3.4 7.2-7.4"/></svg>',
    x: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
    'arrow-left': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/><path d="M10.8 7.4L6.5 12l4.3 4.6z" fill="currentColor" stroke="none"/></svg>',
    'arrow-right': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/><path d="M13.2 7.4L17.5 12l-4.3 4.6z" fill="currentColor" stroke="none"/></svg>',
    hamster: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="8" r="1.5" fill="currentColor" fill-opacity="0.18" data-duo=""/><circle cx="16.5" cy="8" r="1.5" fill="currentColor" fill-opacity="0.18" data-duo=""/><circle cx="12" cy="13" r="6" fill="currentColor" fill-opacity="0.18" data-duo=""/><circle cx="10.3" cy="12" r="0.9" fill="currentColor" stroke="none"/><circle cx="13.7" cy="12" r="0.9" fill="currentColor" stroke="none"/><ellipse cx="12" cy="15.5" rx="2.2" ry="1.6" fill="currentColor" fill-opacity="0.18" data-duo=""/><circle cx="12" cy="15" r="0.8" fill="currentColor" stroke="none"/><polygon points="10.8,17 12.8,17 11.8,18.5" fill="currentColor" stroke="none"/><path d="M8 19v1.5M16 19v1.5"/></svg>',
    archive: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4.5" width="16" height="4.5" rx="1.5" fill="currentColor" fill-opacity="0.18" data-duo=""/><path d="M5.5 9v9.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9"/><path d="M10 13.5h4"/></svg>',
    monitor: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12.5" rx="2.8" fill="currentColor" fill-opacity="0.18" data-duo=""/><path d="M12 17v3.5M8 20.5h8"/><path d="M5.5 14.5h13"/></svg>',
    brush: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18l8.5-8.5a2 2 0 0 1 3 0l.5.5a2 2 0 0 1 0 3L9.5 21.5z" fill="currentColor" fill-opacity="0.18" data-duo=""/><path d="M14.5 6.5l3 3"/><path d="M6 18l-2 2 1-4z" fill="currentColor" stroke="none"/></svg>',
    'git-branch': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6.5" cy="5.5" r="2.2" fill="currentColor" fill-opacity="0.18" data-duo=""/><circle cx="6.5" cy="18.5" r="2.2" fill="currentColor" fill-opacity="0.18" data-duo=""/><circle cx="17.5" cy="8.5" r="2.2" fill="currentColor" stroke="none"/><path d="M6.5 7.7v8.6"/><path d="M17.5 10.7c0 3.4-4.6 4.4-11 5.6"/></svg>',
    eye: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12c2.2-3.7 5.4-5.8 9-5.8s6.8 2.1 9 5.8c-2.2 3.7-5.4 5.8-9 5.8S5.2 15.7 3 12z" fill="currentColor" fill-opacity="0.18" data-duo=""/><circle cx="12" cy="12" r="2.7" fill="currentColor" stroke="none"/></svg>',
    'eye-off': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12c2.2-3.7 5.4-5.8 9-5.8s6.8 2.1 9 5.8c-2.2 3.7-5.4 5.8-9 5.8S5.2 15.7 3 12z" fill="currentColor" fill-opacity="0.18" data-duo=""/><path d="M4 4l16 16"/><path d="M9.6 6.6A9.7 9.7 0 0 1 12 6.2c3.6 0 6.8 2.1 9 5.8-.7 1.2-1.6 2.2-2.6 3"/><path d="M14.6 15.4A2.7 2.7 0 0 1 9.3 13"/><path d="M6.4 8.4C4.9 9.5 3.7 10.9 3 12c1.5 2.6 4 4.4 6.8 5.2"/></svg>',
    download: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v12M7.5 11l4.5 4.5 4.5-4.5M4 17v1.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V17"/><path d="M8.6 11.4L12 14.4l3.4-3z" fill="currentColor" stroke="none"/></svg>',
    trash: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9h14M9.5 9V6.5a1.5 1.5 0 0 1 1.5-1.5h2a1.5 1.5 0 0 1 1.5 1.5V9" fill="currentColor" fill-opacity="0.18" data-duo=""/><path d="M6.5 9l1 10a2 2 0 0 0 2 1.8h5a2 2 0 0 0 2-1.8l1-10" fill="currentColor" fill-opacity="0.18" data-duo=""/><path d="M10 12.5v5M14 12.5v5" fill="currentColor" fill-opacity="0.18" data-duo=""/></svg>'
  };
  function uiIcon(name) { return UI_ICONS[name] || ''; }

  var artByName = new Map(ART_DATA.artworks.map(function (a) { return [a.name, a]; }));

  /* ── clipboard + toast ─────────────────────────────────────── */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }
  var baseHtml = new WeakMap();
  function setBtn(btn, html) {
    if (!btn) return;
    baseHtml.set(btn, html);
    clearTimeout(btn._t);
    btn.classList.remove('copied');
    btn.innerHTML = html;
  }
  function flashCopied(btn, label) {
    if (!btn) return;
    var restore = baseHtml.get(btn) || btn.innerHTML;
    clearTimeout(btn._t);
    btn.classList.add('copied');
    btn.innerHTML = uiIcon('check') + '<span>' + esc(label || 'copied') + '</span>';
    btn._t = setTimeout(function () {
      btn.classList.remove('copied');
      btn.innerHTML = restore;
    }, 1600);
  }

  /* ── theme ─────────────────────────────────────────────────── */
  var root = document.documentElement;
  var themeBtn = $('#theme-toggle');
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  function applyTheme(dark) {
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    if (themeMeta) themeMeta.setAttribute('content', dark ? '#0f0f11' : '#fafffd');
  }
  function renderThemeBtn() {
    if (!themeBtn) return;
    var dark = root.getAttribute('data-theme') === 'dark';
    themeBtn.innerHTML = uiIcon(dark ? 'moon' : 'sun');
    themeBtn.setAttribute('aria-label', 'toggle theme');
    themeBtn.title = dark ? 'switch to light theme' : 'switch to dark theme';
  }
  function toggleTheme() {
    var next = root.getAttribute('data-theme') !== 'dark';
    applyTheme(next);
    try { localStorage.setItem('bomba-art-theme', next ? 'dark' : 'light'); } catch (e) {}
    renderThemeBtn();
  }
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
  if (darkQuery.addEventListener) {
    darkQuery.addEventListener('change', function (e) {
      var stored = null;
      try { stored = localStorage.getItem('bomba-art-theme'); } catch (err) {}
      if (stored) return;
      applyTheme(e.matches);
      renderThemeBtn();
    });
  }

  /* ── artworks gallery index ────────────────────────────────── */
  var artGrid = $('#art-grid');
  var homeGrid = $('#home-art-grid');
  var surfaceSwitch = $('#surface-switch');
  var artSearch = $('#art-search');
  var artClear = $('#art-clear');
  var artEmpty = $('#art-empty');
  var artState = { query: '' };
  var gallerySurface = 'sky';
  try {
    var storedSurface = localStorage.getItem('bomba-art-surface');
    if (['paper', 'night', 'sky'].indexOf(storedSurface) !== -1) gallerySurface = storedSurface;
  } catch (e) {}

  function filterArtworks() {
    var tokens = artState.query.toLowerCase().replace(/&/g, ' and ').split(/\s+/).filter(Boolean);
    return ART_DATA.artworks.filter(function (art) {
      if (!tokens.length) return true;
      var hay = (art.title + ' ' + art.name + ' ' + art.description + ' ' + (art.tags || []).join(' ')).toLowerCase();
      return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
    });
  }

  function artCardHtml(art, scopePrefix) {
    return '<article class="art-card">' +
      '<a class="art-card-open" href="' + esc(asset('gallery/' + art.name + '/')) + '" aria-label="open artwork: ' + esc(art.title) + '">' +
        '<span class="art-stage"><span class="art-mount" aria-hidden="true">' + SVG.scopeIds(art.svg, scopePrefix + '-' + art.name) + '</span></span>' +
        '<span class="art-card-meta">' +
          '<span>' +
            '<span class="art-card-title">' + esc(art.title) + '</span>' +
            '<span class="art-card-desc">' + esc(art.description) + '</span>' +
          '</span>' +
        '</span>' +
      '</a>' +
    '</article>';
  }

  function renderArtGrid() {
    if (!artGrid) return;
    artGrid.dataset.surface = gallerySurface;
    if (surfaceSwitch) {
      $$('button', surfaceSwitch).forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.surface === gallerySurface ? 'true' : 'false');
      });
    }
    var results = filterArtworks();
    artGrid.innerHTML = results.map(function (art) { return artCardHtml(art, 'idx'); }).join('');
    if (artEmpty) {
      var none = results.length === 0;
      artEmpty.hidden = !none;
      artGrid.hidden = none;
      if (none) {
        $('#art-empty-query').textContent = artState.query ? '\u201C' + artState.query + '\u201D' : 'this search';
      }
    }
    if (artClear) artClear.hidden = !artState.query;
  }

  if (surfaceSwitch) surfaceSwitch.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-surface]');
    if (!btn) return;
    gallerySurface = btn.dataset.surface;
    renderArtGrid();
    try { localStorage.setItem('bomba-art-surface', gallerySurface); } catch (err) {}
  });
  if (artSearch) artSearch.addEventListener('input', function () {
    artState.query = artSearch.value.trim();
    renderArtGrid();
  });
  if (artSearch) artSearch.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && artSearch.value) {
      e.stopPropagation();
      artSearch.value = '';
      artState.query = '';
      renderArtGrid();
    }
  });
  if (artClear) artClear.addEventListener('click', function () {
    artSearch.value = '';
    artState.query = '';
    renderArtGrid();
    artSearch.focus();
  });
  if ($('#art-empty-reset')) $('#art-empty-reset').addEventListener('click', function () {
    artSearch.value = '';
    artState.query = '';
    renderArtGrid();
    artSearch.focus();
  });

  if (homeGrid) {
    var featured = ['analytics-desk', 'terminal-desk', 'credit-cards', 'iphone-18', 'macbook-air', 'design-system'];
    var picks = featured.map(function (n) { return artByName.get(n); }).filter(Boolean);
    if (picks.length < 6) {
      ART_DATA.artworks.forEach(function (a) { if (picks.length < 6 && picks.indexOf(a) === -1) picks.push(a); });
    }
    homeGrid.innerHTML = picks.slice(0, 6).map(function (art) { return artCardHtml(art, 'home'); }).join('');
  }

  /* ── artwork detail page ───────────────────────────────────── */
  var artDetailBox = $('.art-detail');
  var artPreview = $('#art-preview');
  var artMount = $('#art-preview-mount');
  var artTitleEl = $('#dlg-art-title');
  var artDescEl = $('#dlg-art-desc');
  var artCodeEl = $('#dlg-art-code');
  var artCopyBtn = $('#dlg-art-copy');
  var artDownload = $('#dlg-art-download');
  var artPrevBtn = $('#dlg-art-prev');
  var artNextBtn = $('#dlg-art-next');
  var artDetail = { name: null, surface: 'sky' };

  var ART_SURFACES = [
    { id: 'night', label: 'night', color: '#0E222C' },
    { id: 'paper', label: 'paper', color: '#F1ECE2' },
    { id: 'sky', label: 'sky', color: '#D9ECF4' }
  ];
  var artSwatches = $('#art-surface-swatches');
  if (artSwatches) {
    artSwatches.innerHTML = ART_SURFACES.map(function (s) {
      return '<button type="button" class="swatch" data-art-surface="' + s.id + '" style="--sw:' + s.color + '" aria-label="' + s.label + ' surface" title="' + s.label + '" aria-pressed="' + (s.id === artDetail.surface) + '"></button>';
    }).join('');
    artSwatches.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-art-surface]');
      if (!btn) return;
      artDetail.surface = btn.dataset.artSurface;
      $$('[data-art-surface]', artSwatches).forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      if (artPreview) artPreview.dataset.surface = artDetail.surface;
    });
  }

  function renderArtworkPage() {
    if (!artDetailBox) return;
    var art = artByName.get(artDetailBox.dataset.artwork);
    if (!art) return;
    artDetail.name = art.name;
    var idx = ART_DATA.artworks.indexOf(art);

    if (artTitleEl) artTitleEl.textContent = art.title;
    if (artDescEl) artDescEl.textContent = art.description;
    if (artPreview) artPreview.dataset.surface = artDetail.surface;
    if (artMount) artMount.innerHTML = SVG.scopeIds(art.svg, 'page');
    if (artCodeEl) artCodeEl.textContent = art.svg;
    $$('[data-art-surface]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.artSurface === artDetail.surface ? 'true' : 'false');
    });
    if (artCopyBtn) setBtn(artCopyBtn, uiIcon('copy') + '<span>copy svg</span>');
    if (artDownload) {
      artDownload.href = asset('artworks/' + art.name + '.svg');
      artDownload.setAttribute('download', art.name + '.svg');
    }

    var prev = ART_DATA.artworks[idx - 1];
    var next = ART_DATA.artworks[idx + 1];
    if (artPrevBtn) {
      if (prev) {
        artPrevBtn.href = asset('gallery/' + prev.name + '/');
        artPrevBtn.hidden = false;
        setBtn(artPrevBtn, uiIcon('arrow-left') + '<span>' + esc(prev.title) + '</span>');
      } else {
        artPrevBtn.hidden = true;
        artPrevBtn.removeAttribute('href');
      }
    }
    if (artNextBtn) {
      if (next) {
        artNextBtn.href = asset('gallery/' + next.name + '/');
        artNextBtn.hidden = false;
        setBtn(artNextBtn, '<span>' + esc(next.title) + '</span>' + uiIcon('arrow-right'));
      } else {
        artNextBtn.hidden = true;
        artNextBtn.removeAttribute('href');
      }
    }
  }
  if (artCopyBtn) artCopyBtn.addEventListener('click', function () {
    var art = artByName.get(artDetail.name);
    if (!art) return;
    copyText(art.svg).then(function (ok) {
      if (!ok) { toast('copy failed — open the source and copy manually'); return; }
      toast('copied ' + art.title + ' svg');
      flashCopied(artCopyBtn, 'copied');
    });
  });

  /* ── usage section tabs + copy ─────────────────────────────── */
  var usageTabs = $$('[data-usage-tab]');
  var usagePanels = $$('[data-usage-panel]');
  var usageCopyBtn = $('#usage-copy');
  var usageCurrent = 'html';
  var usageExample = artByName.get('macbook-air') || ART_DATA.artworks[0];
  if (usageExample && SVG) {
    var htmlPanel = document.querySelector('[data-usage-panel="html"]');
    var jsxPanel = document.querySelector('[data-usage-panel="jsx"]');
    if (htmlPanel) htmlPanel.textContent = SVG.svgToHtml(usageExample.svg);
    if (jsxPanel) jsxPanel.textContent = SVG.svgToJsx(usageExample.svg);
  }
  function renderUsage() {
    if (!usageTabs.length) return;
    usageTabs.forEach(function (t) {
      var on = t.dataset.usageTab === usageCurrent;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    usagePanels.forEach(function (p) { p.hidden = p.dataset.usagePanel !== usageCurrent; });
    if (usageCopyBtn) setBtn(usageCopyBtn, uiIcon('copy') + '<span>copy ' + usageCurrent + '</span>');
  }
  usageTabs.forEach(function (t) {
    t.addEventListener('click', function () {
      usageCurrent = t.dataset.usageTab;
      renderUsage();
    });
  });
  if (usageCopyBtn) usageCopyBtn.addEventListener('click', function () {
    var panel = document.querySelector('[data-usage-panel="' + usageCurrent + '"]');
    if (!panel) return;
    copyText(panel.textContent).then(function (ok) {
      if (ok) { toast('copied ' + usageCurrent + ' snippet'); flashCopied(usageCopyBtn, 'copied'); }
      else toast('copy failed — select the code and copy manually');
    });
  });

  // roving tabindex + arrow keys for every tablist
  $$('[role="tablist"]').forEach(function (list) {
    list.addEventListener('keydown', function (e) {
      var tabs = $$('[role="tab"]', list).filter(function (t) { return !t.disabled; });
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      var n = i;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = tabs.length - 1;
      else return;
      e.preventDefault();
      tabs[n].focus();
      tabs[n].click();
    });
  });

  /* ── mobile navigation ─────────────────────────────────────── */
  var navToggle = $('#nav-toggle');
  var mainNav = $('#main-nav');
  function setNavOpen(open) {
    if (!mainNav || !navToggle) return;
    mainNav.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('nav-open', open);
    if (open) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
  }
  function closeNav() { if (mainNav && mainNav.classList.contains('open')) setNavOpen(false); }
  if (navToggle) navToggle.addEventListener('click', function () {
    setNavOpen(!mainNav.classList.contains('open'));
  });
  if (mainNav) mainNav.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeNav();
  });
  document.addEventListener('click', function (e) {
    if (!mainNav || !mainNav.classList.contains('open')) return;
    if (!mainNav.contains(e.target) && !navToggle.contains(e.target)) closeNav();
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 768) closeNav();
  });

  /* ── command palette ───────────────────────────────────────── */
  var palette = $('#commandPalette');
  var paletteInput = $('#commandInput');
  var paletteList = $('#commandList');
  var paletteOpenBtn = $('#open-command');
  var paletteMatches = [];
  var paletteActive = 0;
  var paletteReturnFocus = null;

  var paletteCommands = [
    { label: 'studio', kind: 'section', terms: 'studio generate ai api key prompt scene', hash: '#studio' },
    { label: 'gallery', kind: 'section', terms: 'gallery artworks scenes illustrations', path: 'gallery/' },
    { label: 'shipped artworks', kind: 'section', terms: 'shipped featured examples', hash: '#shipped' },
    { label: 'usage', kind: 'section', terms: 'usage embed copy code html jsx', hash: '#usage' },
    { label: 'toggle theme', kind: 'action', terms: 'theme dark light mode switch', action: 'theme' }
  ].concat(
    ART_DATA.artworks.map(function (art) {
      return { label: art.title, kind: 'artwork', terms: art.title + ' ' + art.name + ' ' + (art.tags || []).join(' '), path: 'gallery/' + art.name + '/' };
    })
  );

  function renderPalette() {
    if (!paletteInput || !paletteList) return;
    var tokens = paletteInput.value.trim().toLowerCase().replace(/&/g, ' and ').split(/\s+/).filter(Boolean);
    paletteMatches = paletteCommands.filter(function (cmd) {
      var hay = (cmd.label + ' ' + cmd.kind + ' ' + cmd.terms).toLowerCase();
      return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
    });
    if (paletteActive >= paletteMatches.length) paletteActive = Math.max(0, paletteMatches.length - 1);
    if (!paletteMatches.length) {
      paletteList.innerHTML = '<li class="command-empty" role="presentation">no matches</li>';
      paletteInput.removeAttribute('aria-activedescendant');
      return;
    }
    paletteList.innerHTML = paletteMatches.map(function (cmd, i) {
      return '<li class="command-item' + (i === paletteActive ? ' active' : '') + '" id="command-hit-' + i + '" role="option" aria-selected="' + (i === paletteActive) + '" data-index="' + i + '">' +
        '<span class="command-label-text">' + esc(cmd.label) + '</span>' +
        '<span class="command-kind">' + esc(cmd.kind) + '</span>' +
      '</li>';
    }).join('');
    paletteInput.setAttribute('aria-activedescendant', 'command-hit-' + paletteActive);
  }

  function runPaletteCommand(cmd) {
    if (!cmd) return;
    closePalette(false);
    if (cmd.action === 'theme') {
      toggleTheme();
    } else if (cmd.path) {
      location.href = asset(cmd.path);
    } else if (cmd.hash) {
      var target = document.querySelector(cmd.hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        try { history.replaceState(null, '', cmd.hash); } catch (e) {}
      } else {
        location.href = asset('') + cmd.hash;
      }
    }
  }

  function openPalette() {
    if (!palette) return;
    closeNav();
    paletteReturnFocus = document.activeElement;
    paletteInput.value = '';
    paletteActive = 0;
    palette.classList.add('open');
    palette.setAttribute('aria-hidden', 'false');
    renderPalette();
    requestAnimationFrame(function () { paletteInput.focus(); });
  }
  function closePalette(restore) {
    if (!palette || !palette.classList.contains('open')) return;
    palette.classList.remove('open');
    palette.setAttribute('aria-hidden', 'true');
    if (restore !== false && paletteReturnFocus && paletteReturnFocus.focus) paletteReturnFocus.focus();
  }
  if (paletteOpenBtn) paletteOpenBtn.addEventListener('click', openPalette);
  if (paletteInput) {
    paletteInput.addEventListener('input', function () {
      paletteActive = 0;
      renderPalette();
    });
    paletteInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (paletteMatches.length) paletteActive = (paletteActive + 1) % paletteMatches.length;
        renderPalette();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (paletteMatches.length) paletteActive = (paletteActive - 1 + paletteMatches.length) % paletteMatches.length;
        renderPalette();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        runPaletteCommand(paletteMatches[paletteActive]);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closePalette();
      }
    });
  }
  if (paletteList) {
    paletteList.addEventListener('click', function (e) {
      var li = e.target.closest('.command-item');
      if (!li) return;
      runPaletteCommand(paletteMatches[Number(li.dataset.index)]);
    });
    paletteList.addEventListener('mousemove', function (e) {
      var li = e.target.closest('.command-item');
      if (!li) return;
      var idx = Number(li.dataset.index);
      if (idx !== paletteActive) {
        paletteActive = idx;
        renderPalette();
      }
    });
  }
  if (palette) palette.addEventListener('click', function (e) {
    if (e.target === palette) closePalette();
  });
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette && palette.classList.contains('open')) closePalette();
      else openPalette();
    } else if (e.key === 'Escape' && palette && palette.classList.contains('open')) {
      e.preventDefault();
      closePalette();
    } else if (e.key === '/' && !typing) {
      if (artSearch) {
        e.preventDefault();
        artSearch.focus();
      }
    }
  });

  /* ── boot ──────────────────────────────────────────────────── */
  $$('[data-ui-icon]').forEach(function (el) { el.innerHTML = uiIcon(el.dataset.uiIcon); });
  if (artClear) artClear.innerHTML = uiIcon('x');
  renderThemeBtn();

  /* ── hero typewriter ───────────────────────────────────────── */
  var heroTyped = $('#hero-typed');
  if (heroTyped && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var heroPhrases = [
      'describe a scene, get an inline svg.',
      'bring your own ai api key, no login.',
      'transparent canvas, 400 × 400 viewBox.',
      'copy svg, html or jsx straight into your site.'
    ];
    var phraseIdx = 0;
    var charIdx = 0;
    var deleting = false;
    var tick = function () {
      var phrase = heroPhrases[phraseIdx];
      if (!deleting) {
        charIdx++;
        heroTyped.textContent = phrase.slice(0, charIdx);
        if (charIdx === phrase.length) {
          deleting = true;
          setTimeout(tick, 1900);
          return;
        }
        setTimeout(tick, 42);
      } else {
        charIdx--;
        heroTyped.textContent = phrase.slice(0, charIdx);
        if (charIdx === 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % heroPhrases.length;
          setTimeout(tick, 320);
          return;
        }
        setTimeout(tick, 22);
      }
    };
    heroTyped.textContent = '';
    setTimeout(tick, 600);
  }

  renderArtGrid();
  renderUsage();
  renderArtworkPage();

  window.BombaUI = {
    uiIcon: uiIcon,
    toast: toast,
    copyText: copyText,
    setBtn: setBtn,
    flashCopied: flashCopied,
    esc: esc,
    asset: asset,
    base: BASE,
    artByName: artByName,
    ART_DATA: ART_DATA
  };
})();
