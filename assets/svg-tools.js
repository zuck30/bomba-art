/* bomba art — svg extraction, sanitizing, validation and format helpers (no dependencies) */
(function (global) {
  'use strict';

  var SHAPE_RE = /<(rect|circle|ellipse|path|polygon|polyline|line)\b/gi;
  var GRADIENT_RE = /<(linearGradient|radialGradient)\b/gi;
  var BLOCKED_TAGS = {
    script: true, foreignobject: true, iframe: true, object: true, embed: true,
    image: true, use: true, style: true, link: true, meta: true, audio: true,
    video: true, canvas: true
  };

  function extractSvg(text) {
    if (!text) return '';
    var s = String(text).trim();
    // some models answer with json: {"svg":"<svg ...>"}
    if (s.charAt(0) === '{') {
      try {
        var obj = JSON.parse(s);
        if (obj && typeof obj.svg === 'string') s = obj.svg;
        else if (obj && typeof obj === 'object') {
          var key = Object.keys(obj).find(function (k) { return typeof obj[k] === 'string' && obj[k].indexOf('<svg') !== -1; });
          if (key) s = obj[key];
        }
      } catch (e) {}
    }
    s = s.replace(/^```[a-z0-9-]*\s*/i, '').replace(/\s*```\s*$/i, '');
    s = s.replace(/<\?xml[\s\S]*?\?>/gi, '').replace(/<!DOCTYPE[\s\S]*?>/gi, '').trim();
    var m = s.match(/<svg\b[\s\S]*?<\/svg\s*>/i);
    if (!m) return '';
    return m[0].trim();
  }

  function stripBadAttrs(el) {
    var attrs = Array.prototype.slice.call(el.attributes || []);
    attrs.forEach(function (attr) {
      var name = attr.name.toLowerCase();
      var value = attr.value;
      if (name.indexOf('on') === 0) { el.removeAttribute(attr.name); return; }
      if (name === 'href' || name === 'xlink:href') {
        if (!/^\s*#/.test(value)) el.removeAttribute(attr.name);
        return;
      }
      if (/^\s*(javascript|data|vbscript):/i.test(value) && name !== 'xmlns') { el.removeAttribute(attr.name); return; }
      if (/url\(\s*['"]?(?!#)/i.test(value)) { el.removeAttribute(attr.name); return; }
    });
  }

  function sanitizeSvg(raw) {
    if (!raw) return { ok: false, error: 'empty response' };
    if (typeof DOMParser === 'undefined') return { ok: false, error: 'sanitizer needs a browser' };
    var doc;
    try {
      doc = new DOMParser().parseFromString(raw, 'image/svg+xml');
    } catch (e) {
      return { ok: false, error: 'could not parse svg' };
    }
    var parseError = doc.querySelector('parsererror');
    if (parseError) {
      var msg = (parseError.textContent || 'invalid xml').replace(/\s+/g, ' ').trim().slice(0, 200);
      return { ok: false, error: 'invalid xml: ' + msg };
    }
    var root = doc.documentElement;
    if (!root || root.localName.toLowerCase() !== 'svg') return { ok: false, error: 'response is not an svg' };

    stripBadAttrs(root);
    var all = Array.prototype.slice.call(root.querySelectorAll('*'));
    all.forEach(function (el) {
      var tag = el.localName.toLowerCase();
      if (BLOCKED_TAGS[tag]) { el.remove(); return; }
      stripBadAttrs(el);
    });

    // drop comments to keep the output clean
    var walker = doc.createTreeWalker(root, 128, null, false);
    var comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    comments.forEach(function (c) { if (c.parentNode) c.parentNode.removeChild(c); });

    var svg;
    try {
      svg = new XMLSerializer().serializeToString(root).trim();
    } catch (e) {
      return { ok: false, error: 'could not serialize svg' };
    }
    return { ok: true, svg: svg };
  }

  function tagHas400(tag) {
    return /\bwidth\s*=\s*["']?400["']?/i.test(tag) && /\bheight\s*=\s*["']?400["']?/i.test(tag);
  }

  function validateSvg(svg) {
    var errors = [];
    var warnings = [];
    if (!svg || typeof svg !== 'string') {
      return { ok: false, errors: ['no svg markup'], warnings: [], stats: { shapes: 0, gradients: 0, strokedPaths: 0, ids: 0 } };
    }
    var open = svg.match(/<svg\b[^>]*>/i);
    if (!open) {
      errors.push('no <svg> root element');
    } else {
      if (!/viewBox\s*=\s*["']\s*0 0 400 400\s*["']/i.test(open[0])) errors.push('root viewBox should be "0 0 400 400"');
      if (!/preserveAspectRatio\s*=\s*["']xMidYMid slice["']/i.test(open[0])) errors.push('root needs preserveAspectRatio="xMidYMid slice"');
      if (!/aria-hidden\s*=\s*["']true["']|role\s*=\s*["']img["']/i.test(open[0])) errors.push('root needs aria-hidden="true" or role="img"');
    }

    // transparent canvas
    var rects = svg.match(/<rect\b[^>]*>/gi) || [];
    for (var i = 0; i < rects.length; i++) {
      if (tagHas400(rects[i]) && /\bfill\s*=/i.test(rects[i]) && !/\bfill\s*=\s*["']none["']/i.test(rects[i])) {
        errors.push('full-viewbox background rect: canvas must be transparent');
        break;
      }
    }
    if (/<linearGradient[^>]*id\s*=\s*["'][^"']*-bg["']/i.test(svg)) errors.push('background gradient def: canvas must be transparent');

    // external references and effects that hide weak drawing
    if (/<image\b/i.test(svg)) errors.push('external reference: <image> is not allowed');
    if (/<use\b[^>]*href\s*=\s*["'](?!#)/i.test(svg)) errors.push('external reference in <use>');
    if (/url\(\s*['"]?https?:/i.test(svg)) errors.push('remote url(...) reference');
    if (/<filter\b/i.test(svg)) errors.push('contains <filter>');
    if (/<radialGradient\b/i.test(svg)) errors.push('radial gradient: use a crafted scene instead of a glow');
    if (/<script\b/i.test(svg)) errors.push('contains <script>');
    if (/<foreignObject\b/i.test(svg)) errors.push('contains <foreignObject>');
    if (/<text\b/i.test(svg)) errors.push('contains <text>: artworks should not depend on fonts');
    if (/<clipPath\b/i.test(svg)) warnings.push('contains <clipPath>: check it is really needed');
    if (/<style\b/i.test(svg)) warnings.push('contains <style>: keep styles in host css');

    var shapes = (svg.match(SHAPE_RE) || []).length;
    var gradients = (svg.match(GRADIENT_RE) || []).length;
    var lowOpacityCircles = (svg.match(/<circle\b[^>]*opacity\s*=\s*["'](?:0?\.\d+)["']/gi) || []).length;
    var strokedPaths = (svg.match(/<path\b[^>]*stroke\s*=/gi) || []).length;

    if (shapes < 20) errors.push('only ' + shapes + ' shapes: needs at least 20 for a layered bomba scene');
    if (gradients > 4) warnings.push(gradients + ' gradients: keep only metal and screen ramps');
    if (lowOpacityCircles > shapes * 0.35) warnings.push('many low-opacity circles: possible gradient-blob slop');
    if (strokedPaths < 1) errors.push('no stroked path: add a scene-native stroked detail such as a chart line or cable');

    // unique ids and resolved url(#id) references
    var ids = new Set();
    var idMatches = svg.matchAll(/\bid\s*=\s*["']([^"']+)["']/g);
    for (var m of idMatches) {
      if (ids.has(m[1])) errors.push('duplicate id "' + m[1] + '"');
      ids.add(m[1]);
    }
    var refMatches = svg.matchAll(/url\(\s*#([^)\s'"]+)\s*\)/g);
    for (var r of refMatches) {
      if (!ids.has(r[1])) errors.push('unresolved url(#' + r[1] + ')');
    }

    // palette and style guardrails (warnings only)
    if (/\b(?:fill|stroke)\s*=\s*["'](?:#fff|#ffffff|white)["']/i.test(svg)) {
      // white highlights are part of the style, no warning needed
    }
    if (/<ellipse[^>]*rx\s*=\s*["']200["'][^>]*fill\s*=\s*["']#/i.test(svg)) warnings.push('large ellipse background: keep the canvas transparent');

    return {
      ok: errors.length === 0,
      errors: errors,
      warnings: warnings,
      stats: {
        shapes: shapes,
        gradients: gradients,
        strokedPaths: strokedPaths,
        ids: ids.size
      }
    };
  }

  function scopeIds(svg, scope) {
    var safe = String(scope || 's').replace(/[^a-zA-Z0-9_-]/g, '-');
    return String(svg)
      .replace(/\bid="([^"]+)"/g, function (m, id) { return 'id="' + safe + '-' + id + '"'; })
      .replace(/url\(#([^)]+)\)/g, function (m, id) { return 'url(#' + safe + '-' + id + ')'; })
      .replace(/\bhref="#([^"]+)"/g, function (m, id) { return 'href="#' + safe + '-' + id + '"'; });
  }

  function camelAttr(name) {
    if (name === 'class') return 'className';
    if (name === 'for') return 'htmlFor';
    if (name === 'style') return 'style';
    if (name.indexOf('data-') === 0 || name.indexOf('aria-') === 0) return name;
    if (name.indexOf(':') !== -1) {
      return name.replace(/^xlink:/, 'xlink').replace(/:([a-z])/g, function (m, c) { return c.toUpperCase(); });
    }
    return name.replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); });
  }

  function svgToJsx(svg) {
    var jsx = String(svg).replace(/<([a-zA-Z][\w:-]*)([^>]*)>/g, function (m, tag, attrs) {
      var next = attrs.replace(/([a-zA-Z_:][\w:.-]*)\s*=\s*"([^"]*)"/g, function (am, name, value) {
        return camelAttr(name) + '="' + value + '"';
      });
      return '<' + tag + next + '>';
    });
    // add a props spread to the root svg so callers can pass className / style / width
    var start = jsx.indexOf('<svg');
    if (start !== -1) {
      var end = jsx.indexOf('>', start);
      if (end !== -1) jsx = jsx.slice(0, end) + ' {...props}' + jsx.slice(end);
    }
    var indented = jsx.split('\n').map(function (line) { return '    ' + line; }).join('\n');
    return 'export function SceneArtwork(props) {\n  return (\n' + indented + '\n  );\n}\n';
  }

  function svgToHtml(svg) {
    var indented = String(svg).split('\n').map(function (line) { return '  ' + line; }).join('\n');
    return '<figure class="bomba-art" style="margin:0;max-width:400px">\n' + indented + '\n</figure>\n';
  }

  function titleFromPrompt(prompt) {
    var words = String(prompt || '').trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
    if (!words.length) return 'untitled scene';
    var title = words.slice(0, 6).join(' ').replace(/[.,;:!?]+$/, '').toLowerCase();
    if (words.length > 6) title += '…';
    return title;
  }

  function slugify(text) {
    var slug = String(text || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
    return slug || 'bomba-artwork';
  }

  function downloadSvg(svg, filename) {
    var blob = new Blob([svg + '\n'], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'bomba-artwork.svg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function svgWithSize(svg, size) {
    var open = String(svg).match(/<svg\b[^>]*>/i);
    if (!open) return svg;
    var tag = open[0];
    var clean = tag.replace(/\s(?:width|height)\s*=\s*["'][^"']*["']/gi, '').replace(/\s*>$/, '>');
    var sized = clean.slice(0, -1).replace(/\s+$/, '') + ' width="' + size + '" height="' + size + '">';
    return svg.replace(tag, sized);
  }

  function svgToPngBlob(svg, size) {
    size = size || 1200;
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        try {
          var canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          var ctx = canvas.getContext('2d');
          // leave the canvas transparent; the svg has no background rect
          ctx.clearRect(0, 0, size, size);
          ctx.drawImage(img, 0, 0, size, size);
          canvas.toBlob(function (blob) {
            if (!blob) { reject(new Error('could not encode png')); return; }
            resolve(blob);
          }, 'image/png');
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = function () { reject(new Error('could not render svg as png')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgWithSize(svg, size));
    });
  }

  function downloadPng(svg, filename, size) {
    return svgToPngBlob(svg, size).then(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename || 'bomba-artwork.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });
  }

  global.BombaSvg = {
    extractSvg: extractSvg,
    sanitizeSvg: sanitizeSvg,
    validateSvg: validateSvg,
    scopeIds: scopeIds,
    svgToJsx: svgToJsx,
    svgToHtml: svgToHtml,
    svgWithSize: svgWithSize,
    svgToPngBlob: svgToPngBlob,
    titleFromPrompt: titleFromPrompt,
    slugify: slugify,
    downloadSvg: downloadSvg,
    downloadPng: downloadPng
  };
})(typeof window !== 'undefined' ? window : globalThis);
