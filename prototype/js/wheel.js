/* =========================================================
   色温白平衡助手 · 色轮页签交互
   ---------------------------------------------------------
   · 颜色计算全部走 color-core.js；
   · 页面文案来自 APP_CONFIG.ui.wheel；
   · 配色角度 / 步进取自 APP_CONFIG.wheel.harmonyRules；
   · 不在本文件里写死场景、名称或配色文案。
   ========================================================= */

(function () {
  'use strict';

  var C = window.ColorCore;
  var CONFIG = window.APP_CONFIG;
  if (!C || !CONFIG || !CONFIG.wheel || !CONFIG.ui || !CONFIG.ui.wheel) {
    return;
  }

  var UI = CONFIG.ui.wheel;
  var WHEEL = CONFIG.wheel;
  var RULES = WHEEL.harmonyRules || [];
  var NAMED = WHEEL.namedColors || [];
  var RANGES = WHEEL.ranges || {};
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var REDUCED_MOTION = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  var byId = function (id) {
    return document.getElementById(id);
  };

  function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value).replace(
      /[&<>"']/g,
      function (character) {
        return {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[character];
      }
    );
  }

  function format(template, values) {
    return String(template || '').replace(/\{(\w+)\}/g, function (match, key) {
      return values && values[key] !== undefined ? String(values[key]) : match;
    });
  }

  function pad2(number) {
    return String(number).padStart(2, '0');
  }

  var els = {};
  var sliderRefs = {};
  var sliderKeys = ['h', 's', 'l'];
  var state = loadColorState();
  var cards = [];
  var activeCard = 0;
  var scrollTarget = null;
  var scrollEndTimer = 0;
  var deckFrame = 0;
  var wheelFrame = 0;
  var copyTimer = 0;
  var saveTimer = 0;
  var activePointerId = null;
  var lastWheelL = null;
  var lastWheelSize = 0;
  var imageCache = new Map();
  var geometryCache = new Map();
  var scratchContext = null;
  var miniWheelBackground = null;
  var nameCache = new Map();

  var ACTION_ICON =
    '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3.2 8.8 8.8 3.2M4.4 3.2h4.4v4.4" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function loadColorState() {
    try {
      var raw = localStorage.getItem(WHEEL.storageKey);
      if (raw) {
        var saved = JSON.parse(raw);
        if (saved && typeof saved === 'object') {
          return C.normalizeHsl(saved);
        }
      }
    } catch (error) {
      /* file:// 或隐私模式可能禁用 localStorage，不影响使用。 */
    }
    return C.normalizeHsl(WHEEL.defaultColor);
  }

  function saveStateSoon() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(function () {
      try {
        localStorage.setItem(
          WHEEL.storageKey,
          JSON.stringify({ h: state.h, s: state.s, l: state.l })
        );
      } catch (error) {
        /* 忽略本地存储失败 */
      }
    }, 180);
  }

  /* ---------- 页面结构（全部文案均取自 data.js） -------------------------- */

  function sliderMarkup(key) {
    var range = RANGES[key] || { min: 0, max: 100, step: 1 };
    var definitions = {
      h: {
        id: 'Hue',
        label: UI.hueLabel,
        en: UI.hueEn,
        unit: UI.hueUnit,
        numberAria: UI.hueNumberAria,
        rangeAria: UI.hueRangeAria
      },
      s: {
        id: 'Saturation',
        label: UI.saturationLabel,
        en: UI.saturationEn,
        unit: UI.saturationUnit,
        numberAria: UI.saturationNumberAria,
        rangeAria: UI.saturationRangeAria
      },
      l: {
        id: 'Lightness',
        label: UI.lightnessLabel,
        en: UI.lightnessEn,
        unit: UI.lightnessUnit,
        numberAria: UI.lightnessNumberAria,
        rangeAria: UI.lightnessRangeAria
      }
    };
    var def = definitions[key];
    return (
      '<div class="wc-control-row wc-control-row--' +
      key +
      '">' +
      '<div class="wc-control-head">' +
      '<label class="wc-control-label" for="' +
      def.id +
      'Range">' +
      '<span class="wc-control-key" aria-hidden="true">' +
      key.toUpperCase() +
      '</span>' +
      '<span class="wc-control-text">' +
      '<span class="wc-control-name">' +
      escapeHtml(def.label) +
      '</span>' +
      '<span class="wc-control-en">' +
      escapeHtml(def.en) +
      '</span>' +
      '</span>' +
      '</label>' +
      '<div class="wc-control-value">' +
      '<input id="' +
      def.id +
      'Number" type="number" inputmode="numeric" min="' +
      range.min +
      '" max="' +
      range.max +
      '" step="' +
      range.step +
      '" value="' +
      state[key] +
      '" aria-label="' +
      escapeHtml(def.numberAria) +
      '" autocomplete="off">' +
      '<span class="wc-control-unit" aria-hidden="true">' +
      escapeHtml(def.unit) +
      '</span>' +
      '</div>' +
      '</div>' +
      '<input id="' +
      def.id +
      'Range" class="wc-range wc-range--' +
      key +
      '" type="range" min="' +
      range.min +
      '" max="' +
      range.max +
      '" step="' +
      range.step +
      '" value="' +
      state[key] +
      '" aria-label="' +
      escapeHtml(def.rangeAria) +
      '">' +
      '</div>'
    );
  }

  function panelMarkup() {
    var dots = RULES.map(function (rule, index) {
      return (
        '<button class="wc-dot" type="button" data-index="' +
        index +
        '" aria-label="' +
        escapeHtml(rule.title) +
        '" title="' +
        escapeHtml(rule.title) +
        '"></button>'
      );
    }).join('');

    return (
      '<section class="wc-studio" id="wheelStudio" aria-labelledby="wcStudioTitle">' +
      '<header class="wc-head">' +
      '<div class="wc-heading"><span class="wc-kicker">' +
      escapeHtml(UI.studioKicker) +
      '</span><h2 id="wcStudioTitle">' +
      escapeHtml(UI.studioTitle) +
      '</h2></div>' +
      '<p class="wc-tip"><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5.1 3.4 9.6 5.2-4.1 1.2-1.6 4.2L5.1 3.4Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="m10.6 9.8 3.4 4.2M14.3 15.6l1.5 1.1M16 12.6l1.6.2M10.7 16.3l-.3 1.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/></svg><span>' +
      escapeHtml(UI.wheelTip) +
      '</span></p>' +
      '</header>' +
      '<div class="wc-stage">' +
      '<svg id="wheelTicks" class="wc-ticks" viewBox="0 0 420 420" aria-hidden="true" focusable="false"></svg>' +
      '<div id="wheelOrb" class="wc-orb" role="slider" tabindex="0" aria-label="' +
      escapeHtml(UI.wheelAria) +
      '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
      state.s +
      '" aria-valuetext="" aria-describedby="wheelHelp">' +
      '<canvas id="colorWheel" class="wc-canvas" width="512" height="512" aria-hidden="true"></canvas>' +
      '<span id="wheelMarker" class="wc-marker" aria-hidden="true"></span>' +
      '</div>' +
      '</div>' +
      '<p id="wheelHelp" class="wc-sr-only">' +
      escapeHtml(UI.wheelHelp) +
      '</p>' +
      '<div class="wc-controls" role="group" aria-label="' +
      escapeHtml(UI.controlsAria) +
      '">' +
      sliderMarkup('h') +
      sliderMarkup('s') +
      sliderMarkup('l') +
      '</div>' +
      '</section>' +
      '<section class="wc-preview" id="previewPanel" aria-labelledby="wcPreviewTitle">' +
      '<header class="wc-head wc-preview-head">' +
      '<div class="wc-heading"><span class="wc-kicker">' +
      escapeHtml(UI.previewKicker) +
      '</span><h2 id="wcPreviewTitle">' +
      escapeHtml(UI.currentTitle) +
      '</h2></div>' +
      '<span class="wc-live"><i aria-hidden="true"></i>' +
      escapeHtml(UI.liveBadge) +
      '</span>' +
      '</header>' +
      '<div id="previewBlock" class="wc-preview-block">' +
      '<span class="wc-preview-tag"><i aria-hidden="true"></i>' +
      escapeHtml(UI.previewTag) +
      '</span>' +
      '<span id="previewHex" class="wc-preview-hex"></span>' +
      '<span class="wc-preview-glyph" aria-hidden="true">Aa</span>' +
      '</div>' +
      '<div class="wc-current">' +
      '<div class="wc-current-head">' +
      '<div class="wc-name-group">' +
      '<span class="wc-mini-label">' +
      escapeHtml(UI.nameKicker) +
      '</span>' +
      '<div class="wc-name-row"><h3 id="colorName" lang="en"></h3><span id="colorDistance" class="wc-name-distance"></span></div>' +
      '<span class="wc-name-source">' +
      escapeHtml(UI.nameSource) +
      '</span>' +
      '</div>' +
      '<button id="copyHslButton" class="wc-copy" type="button">' +
      '<svg class="wc-copy-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="7" y="7" width="9.2" height="9.2" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M13 7V5.8a2 2 0 0 0-2-2H5.8a2 2 0 0 0-2 2V12a2 2 0 0 0 2 2H7" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>' +
      '<svg class="wc-check" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4.2 10.4 3.7 3.7 7.9-8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span id="copyButtonLabel">' +
      escapeHtml(UI.copyHsl) +
      '</span>' +
      '</button>' +
      '</div>' +
      '<div class="wc-values">' +
      '<div class="wc-hsl"><span class="wc-hsl-tag" aria-hidden="true">HSL</span><code id="hslValue"></code></div>' +
      '<div class="wc-meta">' +
      '<span class="wc-meta-item"><span class="wc-meta-label">HEX</span> <strong id="hexValue"></strong></span>' +
      '<span class="wc-meta-dot" aria-hidden="true"></span>' +
      '<span class="wc-meta-item"><span class="wc-meta-label">RGB</span> <strong id="rgbValue"></strong></span>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</section>' +
      '<section class="wc-harmonies" id="harmonies" aria-labelledby="wcHarmoniesTitle">' +
      '<header class="wc-harmonies-head">' +
      '<div><span class="wc-kicker">' +
      escapeHtml(UI.harmoniesKicker) +
      '</span><h2 id="wcHarmoniesTitle" class="wc-harmonies-title">' +
      escapeHtml(UI.harmoniesTitle) +
      '</h2></div>' +
      '<span class="wc-hcount">' +
      escapeHtml(UI.harmoniesMeta) +
      '</span>' +
      '</header>' +
      '<p class="wc-harmonies-intro">' +
      escapeHtml(UI.harmoniesIntro) +
      '</p>' +
      '<div id="paletteDeck" class="wc-deck" role="region" aria-roledescription="carousel" aria-label="' +
      escapeHtml(UI.deckAria) +
      '" tabindex="0">' +
      '<div id="paletteTrack" class="wc-deck-track"></div>' +
      '</div>' +
      '<p id="deckStatus" class="wc-sr-only wc-deck-status" aria-live="polite"></p>' +
      '<div class="wc-deck-footer">' +
      '<div class="wc-deck-dots" role="group">' +
      dots +
      '</div>' +
      '<span id="deckCounter" class="wc-deck-counter" aria-hidden="true"></span>' +
      '<div class="wc-deck-arrows">' +
      '<button id="deckPrev" class="wc-arrow" type="button" aria-label="' +
      escapeHtml(UI.previous) +
      '"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m9.8 3.2-4.6 4.8 4.6 4.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<button id="deckNext" class="wc-arrow" type="button" aria-label="' +
      escapeHtml(UI.next) +
      '"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m6.2 3.2 4.6 4.8-4.6 4.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '</div>' +
      '</div>' +
      '<p class="wc-palette-note">' +
      escapeHtml(UI.paletteNote) +
      '</p>' +
      '<details class="wc-standards"><summary>' +
      escapeHtml(UI.standardsSummary) +
      '</summary><p>' +
      escapeHtml(UI.standardsBody) +
      '</p></details>' +
      '</section>'
    );
  }

  function cacheElements() {
    els.panel = byId('wheelPanel');
    els.panelWrapper = byId('panel-wheel');
    els.studio = byId('wheelStudio');
    els.colorWheel = byId('colorWheel');
    els.wheelOrb = byId('wheelOrb');
    els.wheelMarker = byId('wheelMarker');
    els.wheelTicks = byId('wheelTicks');
    els.previewBlock = byId('previewBlock');
    els.previewHex = byId('previewHex');
    els.colorName = byId('colorName');
    els.colorDistance = byId('colorDistance');
    els.hslValue = byId('hslValue');
    els.hexValue = byId('hexValue');
    els.rgbValue = byId('rgbValue');
    els.copyHslButton = byId('copyHslButton');
    els.copyButtonLabel = byId('copyButtonLabel');
    els.paletteDeck = byId('paletteDeck');
    els.paletteTrack = byId('paletteTrack');
    els.deckStatus = byId('deckStatus');
    els.deckCounter = byId('deckCounter');
    els.deckPrev = byId('deckPrev');
    els.deckNext = byId('deckNext');
    sliderRefs = {
      h: { range: byId('HueRange'), number: byId('HueNumber') },
      s: { range: byId('SaturationRange'), number: byId('SaturationNumber') },
      l: { range: byId('LightnessRange'), number: byId('LightnessNumber') }
    };
  }

  /* ---------- 文案、图标与反馈 ------------------------------------------- */

  function showToast(message) {
    if (window.WBGuide && typeof window.WBGuide.showToast === 'function') {
      window.WBGuide.showToast(message, 1900);
      return;
    }
    var toast = byId('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-show');
    window.setTimeout(function () {
      toast.classList.remove('is-show');
    }, 1900);
  }

  function nearestColor(rgb) {
    var key = rgb.join(',');
    if (!nameCache.has(key)) {
      nameCache.set(key, C.nearestNamedColor(rgb, NAMED));
      if (nameCache.size > 500) {
        nameCache.delete(nameCache.keys().next().value);
      }
    }
    return nameCache.get(key);
  }

  /* ---------- 色环刻度 ---------------------------------------------------- */

  function buildWheelTicks() {
    var fragment = document.createDocumentFragment();
    var cx = 210;
    var cy = 210;

    for (var hue = 0; hue < 360; hue += 10) {
      var major = hue % 30 === 0;
      var radians = (hue * Math.PI) / 180;
      var inner = 185.2;
      var outer = major ? 192.6 : 190.1;
      var line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', (cx + Math.cos(radians) * inner).toFixed(2));
      line.setAttribute('y1', (cy - Math.sin(radians) * inner).toFixed(2));
      line.setAttribute('x2', (cx + Math.cos(radians) * outer).toFixed(2));
      line.setAttribute('y2', (cy - Math.sin(radians) * outer).toFixed(2));
      line.setAttribute('class', major ? 'wc-tick is-major' : 'wc-tick');
      fragment.appendChild(line);
    }

    (WHEEL.hueLabels || []).forEach(function (item) {
      var radians = (Number(item.hue) * Math.PI) / 180;
      var radius = 203.5;
      var label = document.createElementNS(SVG_NS, 'text');
      label.setAttribute('x', (cx + Math.cos(radians) * radius).toFixed(2));
      label.setAttribute('y', (cy - Math.sin(radians) * radius).toFixed(2));
      label.setAttribute('class', 'wc-angle-label');
      label.setAttribute('dominant-baseline', 'central');
      label.textContent = item.label;
      fragment.appendChild(label);
    });

    els.wheelTicks.replaceChildren(fragment);
  }

  /* ---------- 主色环 Canvas ----------------------------------------------- */

  function getWheelGeometry(size) {
    var cached = geometryCache.get(size);
    if (cached) return cached;

    var count = size * size;
    var hue = new Float32Array(count);
    var saturation = new Float32Array(count);
    var alpha = new Uint8ClampedArray(count);
    var radius = size / 2;

    for (var y = 0; y < size; y += 1) {
      var ny = (y + 0.5 - radius) / radius;
      for (var x = 0; x < size; x += 1) {
        var nx = (x + 0.5 - radius) / radius;
        var distance = Math.sqrt(nx * nx + ny * ny);
        var coverage = (1 - distance) * radius + 0.5;
        if (coverage <= 0) continue;

        var index = y * size + x;
        alpha[index] = coverage >= 1 ? 255 : Math.round(coverage * 255);
        saturation[index] = Math.min(1, distance);

        var degrees = (Math.atan2(-ny, nx) * 180) / Math.PI;
        if (degrees < 0) degrees += 360;
        hue[index] = degrees;
      }
    }

    var geometry = { size: size, hue: hue, saturation: saturation, alpha: alpha };
    geometryCache.set(size, geometry);
    if (geometryCache.size > 2) {
      geometryCache.delete(geometryCache.keys().next().value);
    }
    return geometry;
  }

  /**
   * 当前 L 下的 HSL 切片：色相绕圆，饱和度由中心向边缘递增。
   * 像素公式与 color-core.hslToRgb（CSS Color 4）一致。
   */
  function getWheelImage(size, lightness) {
    var key = size + ':' + lightness;
    var cached = imageCache.get(key);
    if (cached) return cached;

    var geometry = getWheelGeometry(size);
    if (!scratchContext) {
      scratchContext = document.createElement('canvas').getContext('2d');
    }
    var image = scratchContext.createImageData(size, size);
    var data = image.data;
    var count = size * size;
    var lf = Math.max(0, Math.min(100, lightness)) / 100;
    var chromaBase = Math.min(lf, 1 - lf);

    for (var pixel = 0; pixel < count; pixel += 1) {
      var coverage = geometry.alpha[pixel];
      if (!coverage) continue;

      var chroma = geometry.saturation[pixel] * chromaBase;
      var base = geometry.hue[pixel] / 30;

      var k = base % 12;
      var red = lf - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      k = (base + 8) % 12;
      var green = lf - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      k = (base + 4) % 12;
      var blue = lf - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1));

      var offset = pixel * 4;
      data[offset] = Math.round(Math.max(0, Math.min(1, red)) * 255);
      data[offset + 1] = Math.round(Math.max(0, Math.min(1, green)) * 255);
      data[offset + 2] = Math.round(Math.max(0, Math.min(1, blue)) * 255);
      data[offset + 3] = coverage;
    }

    imageCache.set(key, image);
    if (imageCache.size > 18) {
      imageCache.delete(imageCache.keys().next().value);
    }
    return image;
  }

  function drawMainWheel(force) {
    wheelFrame = 0;
    var cssSize = els.wheelOrb.clientWidth;
    if (!cssSize) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var size = Math.max(256, Math.min(512, Math.round(cssSize * dpr)));
    if (!force && lastWheelL === state.l && lastWheelSize === size) return;

    if (els.colorWheel.width !== size || els.colorWheel.height !== size) {
      els.colorWheel.width = size;
      els.colorWheel.height = size;
    }

    var context = els.colorWheel.getContext('2d');
    context.putImageData(getWheelImage(size, state.l), 0, 0);
    lastWheelL = state.l;
    lastWheelSize = size;
  }

  function scheduleWheelDraw() {
    if (wheelFrame) return;
    wheelFrame = window.requestAnimationFrame(function () {
      drawMainWheel(false);
    });
  }

  /* ---------- 卡牌里的小色环关系图 --------------------------------------- */

  function getMiniWheelBackground() {
    if (!miniWheelBackground) {
      var canvas = document.createElement('canvas');
      canvas.width = 240;
      canvas.height = 240;
      canvas.getContext('2d').putImageData(getWheelImage(240, 55), 0, 0);
      miniWheelBackground = canvas;
    }
    return miniWheelBackground;
  }

  function pointAt(hue, radius) {
    var radians = (Number(hue) * Math.PI) / 180;
    return {
      x: 50 + Math.cos(radians) * radius,
      y: 50 - Math.sin(radians) * radius
    };
  }

  function arcPoints(radius, fromHue, toHue, step) {
    var points = [];
    for (var hue = fromHue; hue <= toHue + 0.001; hue += step) {
      points.push(pointAt(hue, radius));
    }
    return points;
  }

  function strokeGuide(context, points, options) {
    if (!points || points.length < 2) return;
    var settings = options || {};
    var passes = [
      {
        color: 'rgba(255, 253, 248, 0.76)',
        width: 3.1,
        dash: settings.dashed ? [2.8, 2.6] : null
      },
      {
        color: 'rgba(72, 49, 26, 0.65)',
        width: 1.15,
        dash: settings.dashed ? [2.8, 2.6] : null
      }
    ];

    passes.forEach(function (pass) {
      context.save();
      context.beginPath();
      context.moveTo(points[0].x, points[0].y);
      for (var i = 1; i < points.length; i += 1) {
        context.lineTo(points[i].x, points[i].y);
      }
      if (settings.closed) context.closePath();
      context.strokeStyle = pass.color;
      context.lineWidth = pass.width;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      if (pass.dash) context.setLineDash(pass.dash);
      context.stroke();
      context.restore();
    });
  }

  function drawWheelDot(context, dot) {
    var radius = dot.base ? 6 : 5.1;
    var halo = dot.base ? 1.8 : 1.45;

    context.save();
    context.beginPath();
    context.arc(dot.x, dot.y, radius + halo, 0, Math.PI * 2);
    context.fillStyle = 'rgba(45, 28, 12, 0.3)';
    context.fill();

    context.beginPath();
    context.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
    context.fillStyle = dot.color;
    context.fill();
    context.strokeStyle = '#ffffff';
    context.lineWidth = dot.base ? 1.8 : 1.45;
    context.stroke();
    context.restore();
  }

  function drawHarmonyWheel(canvas, harmony) {
    var context = canvas.getContext('2d');
    var canvasSize = canvas.width;
    var unit = canvasSize / 100;
    var colors = harmony.colors;
    var baseHue = colors[0].h;
    var ringRadius = 37.5;
    var dots = [];
    var offsets = Array.isArray(harmony.hueOffsets)
      ? harmony.hueOffsets.map(Number)
      : [];

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvasSize, canvasSize);
    context.save();
    context.scale(unit, unit);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(getMiniWheelBackground(), 0, 0, 100, 100);

    context.strokeStyle = 'rgba(72, 49, 26, 0.23)';
    context.lineWidth = 0.55;
    context.beginPath();
    context.arc(50, 50, 49.35, 0, Math.PI * 2);
    context.stroke();

    context.save();
    context.beginPath();
    context.arc(50, 50, 50, 0, Math.PI * 2);
    context.clip();

    if (harmony.type === 'monochromatic') {
      strokeGuide(context, [pointAt(baseHue, 22), pointAt(baseHue, 47)]);
      var sorted = colors
        .map(function (color, colorIndex) {
          return { color: color, colorIndex: colorIndex, lightness: color.l };
        })
        .sort(function (a, b) {
          return a.lightness - b.lightness;
        });
      var radii = [27.5, 35.5, 43.5];
      sorted.forEach(function (item, rank) {
        var point = pointAt(baseHue, radii[rank]);
        dots.push({
          x: point.x,
          y: point.y,
          color: item.color.hex,
          base: item.colorIndex === 0
        });
      });
    } else if (harmony.type === 'complementary') {
      strokeGuide(context, [pointAt(colors[0].h, ringRadius), pointAt(colors[1].h, ringRadius)]);
      strokeGuide(context, [pointAt(colors[1].h, 23), pointAt(colors[1].h, 47)]);
      var tonePoint = pointAt(colors[2].h, 27.5);
      dots.push({ x: tonePoint.x, y: tonePoint.y, color: colors[2].hex });
      var complementPoint = pointAt(colors[1].h, ringRadius);
      dots.push({ x: complementPoint.x, y: complementPoint.y, color: colors[1].hex });
      var compBasePoint = pointAt(colors[0].h, ringRadius);
      dots.push({ x: compBasePoint.x, y: compBasePoint.y, color: colors[0].hex, base: true });
    } else if (harmony.id === 'analogous' && offsets.length === 2) {
      var low = Math.min(offsets[0], offsets[1]);
      var high = Math.max(offsets[0], offsets[1]);
      strokeGuide(context, arcPoints(ringRadius, baseHue + low, baseHue + high, 3));
      colors.slice(1).forEach(function (color) {
        var point = pointAt(color.h, ringRadius);
        dots.push({ x: point.x, y: point.y, color: color.hex });
      });
      var analogBase = pointAt(baseHue, ringRadius);
      dots.push({ x: analogBase.x, y: analogBase.y, color: colors[0].hex, base: true });
    } else if (harmony.id === 'split-complementary') {
      var splitBase = pointAt(baseHue, ringRadius);
      colors.slice(1).forEach(function (color) {
        var point = pointAt(color.h, ringRadius);
        strokeGuide(context, [splitBase, point]);
        dots.push({ x: point.x, y: point.y, color: color.hex });
      });
      strokeGuide(context, arcPoints(ringRadius, baseHue + 150, baseHue + 210, 3), { dashed: true });
      dots.push({ x: splitBase.x, y: splitBase.y, color: colors[0].hex, base: true });
    } else if (harmony.type === 'hue-offsets') {
      var guide = colors.slice(0, 3).map(function (color) {
        return pointAt(color.h, ringRadius);
      });
      if (guide.length === 3) strokeGuide(context, guide, { closed: true });
      colors.slice(1).forEach(function (color) {
        var point = pointAt(color.h, ringRadius);
        dots.push({ x: point.x, y: point.y, color: color.hex });
      });
      if (guide[0]) {
        dots.push({ x: guide[0].x, y: guide[0].y, color: colors[0].hex, base: true });
      }
    }

    context.restore();
    dots.forEach(function (dot) {
      drawWheelDot(context, dot);
    });
    context.restore();
  }

  /* ---------- 五组配色卡牌 ----------------------------------------------- */

  function buildPaletteCards() {
    els.paletteTrack.innerHTML = RULES.map(function (rule, cardIndex) {
      return (
        '<div class="wc-slide" data-index="' +
        cardIndex +
        '" role="group" aria-roledescription="slide" aria-label="' +
        pad2(cardIndex + 1) +
        ' / ' +
        pad2(RULES.length) +
        '">' +
        '<article class="wc-harmony" data-harmony="' +
        escapeHtml(rule.id) +
        '">' +
        '<header class="wc-harmony-head">' +
        '<div class="wc-harmony-heading">' +
        '<span class="wc-harmony-index">' +
        escapeHtml(rule.index || pad2(cardIndex + 1)) +
        ' / ' +
        pad2(RULES.length) +
        '</span>' +
        '<h3>' +
        escapeHtml(rule.title) +
        '</h3>' +
        '<span class="wc-harmony-en">' +
        escapeHtml(rule.en) +
        '</span>' +
        '</div>' +
        '<canvas class="wc-harmony-wheel" width="176" height="176" role="img"></canvas>' +
        '</header>' +
        '<p class="wc-harmony-desc">' +
        escapeHtml(rule.description) +
        '</p>' +
        '<div class="wc-swatches">' +
        [0, 1, 2]
          .map(function (colorIndex) {
            return (
              '<button class="wc-swatch" type="button" data-harmony="' +
              escapeHtml(rule.id) +
              '" data-index="' +
              colorIndex +
              '">' +
              '<span class="wc-swatch-color">' +
              '<span class="wc-swatch-role"></span>' +
              '<span class="wc-swatch-apply" aria-hidden="true"></span>' +
              '</span>' +
              '<span class="wc-swatch-name" lang="en"></span>' +
              '<span class="wc-swatch-hex"></span>' +
              '<code class="wc-swatch-hsl"></code>' +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        '</article>' +
        '</div>'
      );
    }).join('');

    cards = Array.prototype.slice
      .call(els.paletteTrack.querySelectorAll('.wc-slide'))
      .map(function (slide) {
        var article = slide.querySelector('.wc-harmony');
        return {
          slide: slide,
          article: article,
          wheel: article.querySelector('.wc-harmony-wheel'),
          swatches: Array.prototype.slice.call(article.querySelectorAll('.wc-swatch')),
          roles: Array.prototype.slice.call(article.querySelectorAll('.wc-swatch-role')),
          names: Array.prototype.slice.call(article.querySelectorAll('.wc-swatch-name')),
          hexes: Array.prototype.slice.call(article.querySelectorAll('.wc-swatch-hex')),
          hsls: Array.prototype.slice.call(article.querySelectorAll('.wc-swatch-hsl')),
          applies: Array.prototype.slice.call(article.querySelectorAll('.wc-swatch-apply'))
        };
      });
  }

  function updatePalettes() {
    var harmonies = C.buildHarmonies(state, RULES);

    harmonies.forEach(function (harmony, cardIndex) {
      var card = cards[cardIndex];
      if (!card) return;

      card.article.style.setProperty('--wc-card-rgb', harmony.colors[0].rgb.join(', '));
      card.wheel.setAttribute(
        'aria-label',
        harmony.title +
          '：' +
          harmony.colors
            .map(function (color) {
              return color.role + '，色相 ' + color.h + ' 度，' + color.hex;
            })
            .join('；')
      );
      drawHarmonyWheel(card.wheel, harmony);

      harmony.colors.forEach(function (color, index) {
        var button = card.swatches[index];
        if (!button) return;
        var named = nearestColor(color.rgb);
        button.dataset.h = String(color.h);
        button.dataset.s = String(color.s);
        button.dataset.l = String(color.l);
        button.dataset.role = color.role || '';
        button.style.setProperty('--swatch', color.hex);
        button.style.setProperty('--on-swatch', color.ink);
        button.setAttribute(
          'aria-label',
          format(UI.swatchAria, {
            role: color.role || '',
            name: named.name,
            hex: color.hex,
            hsl: color.hsl
          })
        );
        button.title = format(UI.swatchTitle, {
          role: color.role || '',
          name: named.name,
          hex: color.hex
        });
        button.classList.toggle('is-anchor', index === 0);
        card.roles[index].textContent = color.role || '';
        card.names[index].textContent = named.name;
        card.hexes[index].textContent = color.hex;
        card.hsls[index].textContent = color.hsl;
        card.applies[index].textContent = UI.swatchApply || '';
      });
    });
  }

  /* ---------- 参数与当前颜色同步 ----------------------------------------- */

  function resetCopyFeedback() {
    if (copyTimer) {
      window.clearTimeout(copyTimer);
      copyTimer = 0;
    }
    if (!els.copyHslButton) return;
    els.copyHslButton.classList.remove('is-copied');
    els.copyButtonLabel.textContent = UI.copyHsl || '';
    els.copyHslButton.setAttribute(
      'aria-label',
      format(UI.copyHslAria, { value: C.formatHsl(state.h, state.s, state.l) })
    );
  }

  function syncUI() {
    var color = C.makeColor(state.h, state.s, state.l);
    var named = nearestColor(color.rgb);
    var hue = C.wrapHue(state.h);

    els.panel.style.setProperty('--wc-current', color.hex);
    els.panel.style.setProperty('--wc-rgb', color.rgb.join(', '));
    els.panel.style.setProperty('--wc-on-current', color.ink);
    els.panel.style.setProperty(
      '--wc-tint',
      C.rgbToHex(C.mixRgb(color.rgb, [255, 250, 240], 0.88))
    );

    var radians = (hue * Math.PI) / 180;
    var radiusPercent = state.s / 2;
    els.wheelMarker.style.left = (50 + Math.cos(radians) * radiusPercent).toFixed(3) + '%';
    els.wheelMarker.style.top = (50 - Math.sin(radians) * radiusPercent).toFixed(3) + '%';

    els.wheelOrb.setAttribute('aria-valuenow', String(state.s));
    els.wheelOrb.setAttribute(
      'aria-valuetext',
      format(UI.wheelCanvasAria, {
        label: UI.wheelAria,
        h: state.h,
        s: state.s,
        l: state.l
      })
    );

    sliderKeys.forEach(function (key) {
      var ref = sliderRefs[key];
      if (!ref) return;
      ref.range.value = String(state[key]);
      var editingSameNumber =
        document.activeElement === ref.number && Number(ref.number.value) === state[key];
      if (!editingSameNumber) ref.number.value = String(state[key]);
    });

    var sRange = sliderRefs.s.range;
    var lRange = sliderRefs.l.range;
    var hRange = sliderRefs.h.range;
    if (sRange) {
      sRange.style.setProperty(
        '--track',
        'linear-gradient(90deg,hsl(' + hue + ',0%,' + state.l + '%),hsl(' + hue + ',100%,' + state.l + '%))'
      );
    }
    if (lRange) {
      lRange.style.setProperty(
        '--track',
        'linear-gradient(90deg,hsl(' + hue + ',' + state.s + '%,0%),hsl(' + hue + ',' + state.s + '%,50%),hsl(' + hue + ',' + state.s + '%,100%))'
      );
    }
    if (hRange) {
      hRange.style.setProperty('--thumb-color', 'hsl(' + hue + ',86%,56%)');
    }

    els.previewHex.textContent = color.hex;
    els.colorName.textContent = named.name;
    els.colorDistance.textContent =
      named.distance === null
        ? ''
        : format(UI.nameDistance, { distance: named.distance.toFixed(1) });
    els.hslValue.textContent = color.hsl;
    els.hexValue.textContent = color.hex;
    els.rgbValue.textContent = color.rgbText;

    resetCopyFeedback();
    updatePalettes();
    scheduleWheelDraw();
  }

  function setColor(patch) {
    var next = C.normalizeHsl(Object.assign({}, state, patch));
    var changed = next.h !== state.h || next.s !== state.s || next.l !== state.l;
    state.h = next.h;
    state.s = next.s;
    state.l = next.l;
    if (changed) {
      syncUI();
      saveStateSoon();
    }
  }

  /* ---------- 色环指针 / 键盘 --------------------------------------------- */

  function applyPointerColor(event) {
    var bounds = els.wheelOrb.getBoundingClientRect();
    var dx = event.clientX - (bounds.left + bounds.width / 2);
    var dy = event.clientY - (bounds.top + bounds.height / 2);
    var distance = Math.min(1, Math.hypot(dx, dy) / (bounds.width / 2));
    var degrees = (Math.atan2(-dy, dx) * 180) / Math.PI;
    if (degrees < 0) degrees += 360;

    var saturation = Math.round(distance * 100);
    var patch = { s: saturation };
    if (saturation > 0) patch.h = Math.round(degrees) % 360;
    setColor(patch);
  }

  function bindWheelPointer() {
    els.wheelOrb.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      activePointerId = event.pointerId;
      try {
        els.wheelOrb.setPointerCapture(event.pointerId);
      } catch (error) {
        /* 旧版 WebView 可能不支持 pointer capture。 */
      }
      els.wheelOrb.classList.add('is-dragging');
      els.wheelOrb.focus({ preventScroll: true });
      applyPointerColor(event);
      event.preventDefault();
    });

    els.wheelOrb.addEventListener('pointermove', function (event) {
      if (activePointerId !== event.pointerId) return;
      applyPointerColor(event);
      event.preventDefault();
    });

    var releasePointer = function (event) {
      if (activePointerId !== event.pointerId) return;
      activePointerId = null;
      els.wheelOrb.classList.remove('is-dragging');
      try {
        if (els.wheelOrb.hasPointerCapture(event.pointerId)) {
          els.wheelOrb.releasePointerCapture(event.pointerId);
        }
      } catch (error) {
        /* 无需释放 */
      }
    };

    els.wheelOrb.addEventListener('pointerup', releasePointer);
    els.wheelOrb.addEventListener('pointercancel', releasePointer);
    els.wheelOrb.addEventListener('lostpointercapture', releasePointer);
  }

  function bindWheelKeyboard() {
    els.wheelOrb.addEventListener('keydown', function (event) {
      var step = event.shiftKey ? 10 : 1;
      var nextH = C.wrapHue(state.h);
      var nextS = state.s;
      var handled = true;

      switch (event.key) {
        case 'ArrowLeft':
          nextH = C.wrapHue(nextH - step);
          break;
        case 'ArrowRight':
          nextH = C.wrapHue(nextH + step);
          break;
        case 'ArrowUp':
          nextS = Math.min(100, nextS + step);
          break;
        case 'ArrowDown':
          nextS = Math.max(0, nextS - step);
          break;
        default:
          handled = false;
      }

      if (!handled) return;
      event.preventDefault();
      setColor({ h: nextH, s: nextS });
    });
  }

  function bindNumberAndRange() {
    sliderKeys.forEach(function (key) {
      var ref = sliderRefs[key];
      if (!ref) return;

      ref.range.addEventListener('input', function () {
        var patch = {};
        patch[key] = Number(ref.range.value);
        setColor(patch);
      });

      ref.number.addEventListener('input', function () {
        var raw = ref.number.value.trim();
        if (raw === '') return;
        var value = Number(raw);
        if (Number.isFinite(value)) {
          var patch = {};
          patch[key] = value;
          setColor(patch);
        }
      });

      var tidyNumber = function () {
        ref.number.value = String(state[key]);
      };
      ref.number.addEventListener('blur', tidyNumber);
      ref.number.addEventListener('change', tidyNumber);
      ref.number.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
          event.preventDefault();
          ref.number.blur();
        }
      });
    });
  }

  /* ---------- 推荐配色：拖动切换与回填 ----------------------------------- */

  function slideStep() {
    var first = els.paletteTrack.querySelector('.wc-slide');
    if (!first) return 0;
    var trackStyle = window.getComputedStyle(els.paletteTrack);
    var gap = parseFloat(trackStyle.columnGap || trackStyle.gap || '10') || 10;
    return first.getBoundingClientRect().width + gap;
  }

  function scrollToCard(index) {
    var step = slideStep();
    if (!step) return;
    els.paletteDeck.scrollTo({
      left: index * step,
      behavior: REDUCED_MOTION.matches ? 'auto' : 'smooth'
    });
  }

  function setActiveCard(index, shouldScroll) {
    if (!cards.length) return;
    var next = Math.max(0, Math.min(cards.length - 1, index));
    activeCard = next;

    cards.forEach(function (card, cardIndex) {
      card.slide.classList.toggle('is-active', cardIndex === next);
    });

    Array.prototype.forEach.call(els.panel.querySelectorAll('.wc-dot'), function (dot) {
      if (Number(dot.dataset.index) === next) {
        dot.setAttribute('aria-current', 'true');
      } else {
        dot.removeAttribute('aria-current');
      }
    });

    var current = next + 1;
    var total = cards.length;
    els.deckCounter.textContent = format(UI.deckCounter, {
      current: pad2(current),
      total: pad2(total)
    });
    els.deckStatus.textContent = format(UI.deckStatus, {
      current: current,
      total: total,
      title: RULES[next] ? RULES[next].title : ''
    });
    els.deckPrev.disabled = next === 0;
    els.deckNext.disabled = next === total - 1;

    if (shouldScroll) {
      /* 平滑滚动途中忽略中间位置，避免圆点/计数器一路闪烁和读屏重复播报。 */
      scrollTarget = next;
      window.clearTimeout(scrollEndTimer);
      scrollEndTimer = window.setTimeout(function () {
        scrollTarget = null;
        handleDeckScroll();
      }, REDUCED_MOTION.matches ? 80 : 900);
      scrollToCard(next);
    }
  }

  function goToCard(index) {
    setActiveCard(index, true);
  }

  function layoutDeck(preserveCard) {
    var width = els.paletteDeck.clientWidth;
    if (!width) return;
    els.paletteDeck.style.setProperty('--wc-slide-width', Math.max(0, width - 26) + 'px');
    if (preserveCard) {
      window.requestAnimationFrame(function () {
        var step = slideStep();
        if (step) {
          scrollTarget = activeCard;
          els.paletteDeck.scrollLeft = activeCard * step;
          scrollTarget = null;
        }
      });
    }
  }

  function handleDeckScroll() {
    if (deckFrame) return;
    deckFrame = window.requestAnimationFrame(function () {
      deckFrame = 0;
      var step = slideStep();
      if (!step) return;
      if (scrollTarget !== null) {
        var targetLeft = scrollTarget * step;
        if (Math.abs(els.paletteDeck.scrollLeft - targetLeft) < 1.5) {
          scrollTarget = null;
          window.clearTimeout(scrollEndTimer);
        } else {
          return;
        }
      }
      var index = Math.round(els.paletteDeck.scrollLeft / step);
      var next = Math.max(0, Math.min(cards.length - 1, index));
      if (next !== activeCard) setActiveCard(next, false);
    });
  }

  function bindDeck() {
    els.paletteDeck.addEventListener('scroll', handleDeckScroll, { passive: true });
    /* 用户中途接管触摸/拖动时，立即恢复正常的手势跟手更新。 */
    els.paletteDeck.addEventListener('pointerdown', function () {
      scrollTarget = null;
      window.clearTimeout(scrollEndTimer);
    }, { passive: true });
    els.deckPrev.addEventListener('click', function () {
      goToCard(activeCard - 1);
    });
    els.deckNext.addEventListener('click', function () {
      goToCard(activeCard + 1);
    });
    Array.prototype.forEach.call(els.panel.querySelectorAll('.wc-dot'), function (dot) {
      dot.addEventListener('click', function () {
        goToCard(Number(dot.dataset.index));
      });
    });

    els.paletteDeck.addEventListener('keydown', function (event) {
      var target;
      switch (event.key) {
        case 'ArrowLeft':
          target = activeCard - 1;
          break;
        case 'ArrowRight':
          target = activeCard + 1;
          break;
        case 'Home':
          target = 0;
          break;
        case 'End':
          target = cards.length - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      goToCard(target);
    });

    els.paletteTrack.addEventListener('click', function (event) {
      var button = event.target.closest('.wc-swatch');
      if (!button) return;
      var chosenRole = button.dataset.role || '';
      setColor({
        h: Number(button.dataset.h),
        s: Number(button.dataset.s),
        l: Number(button.dataset.l)
      });
      /* 配色已按新主色重算，toast 必须使用点击前保存的角色名。 */
      showToast(format(UI.paletteToasted, { role: chosenRole }));
      els.studio.scrollIntoView({
        behavior: REDUCED_MOTION.matches ? 'auto' : 'smooth',
        block: 'start'
      });
      if (event.detail === 0) els.wheelOrb.focus({ preventScroll: true });
    });
  }

  /* ---------- 剪贴板 ------------------------------------------------------ */

  function copyText(text) {
    if (window.AndroidClipboard && typeof window.AndroidClipboard.copy === 'function') {
      try {
        window.AndroidClipboard.copy(text);
        return Promise.resolve(true);
      } catch (error) {
        /* 原生桥不可用时走 Web 回退 */
      }
    }

    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard
        .writeText(text)
        .then(function () {
          return true;
        })
        .catch(function () {
          return fallbackCopy(text);
        });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    var previousFocus = document.activeElement;
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.left = '-1000px';
    area.style.opacity = '0';
    area.style.pointerEvents = 'none';
    document.body.appendChild(area);
    area.focus();
    area.select();
    var copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }
    area.remove();
    if (previousFocus && typeof previousFocus.focus === 'function') {
      previousFocus.focus({ preventScroll: true });
    }
    return copied;
  }

  function handleCopyHsl() {
    var text = C.formatHsl(state.h, state.s, state.l);
    copyText(text).then(function (copied) {
      if (!copied) {
        showToast(UI.toastCopyFailed);
        return;
      }
      if (copyTimer) window.clearTimeout(copyTimer);
      els.copyHslButton.classList.add('is-copied');
      els.copyButtonLabel.textContent = UI.copied || '';
      els.copyHslButton.setAttribute('aria-label', format(UI.copiedAria, { value: text }));
      showToast(UI.toastCopiedHsl);
      copyTimer = window.setTimeout(resetCopyFeedback, 1700);
    });
  }

  /* ---------- 启动 -------------------------------------------------------- */

  function bindResize() {
    if (typeof ResizeObserver === 'function') {
      var observer = new ResizeObserver(function (entries) {
        var deckChanged = false;
        entries.forEach(function (entry) {
          if (entry.target === els.paletteDeck) deckChanged = true;
        });
        if (deckChanged) {
          window.requestAnimationFrame(function () {
            layoutDeck(true);
          });
        }
        scheduleWheelDraw();
      });
      observer.observe(els.wheelOrb);
      observer.observe(els.paletteDeck);
    } else {
      window.addEventListener('resize', function () {
        layoutDeck(true);
        scheduleWheelDraw();
      });
    }
  }

  function init() {
    var mount = byId('wheelPanel');
    if (!mount) return;

    mount.innerHTML = panelMarkup();
    cacheElements();
    buildWheelTicks();
    buildPaletteCards();
    bindNumberAndRange();
    bindWheelPointer();
    bindWheelKeyboard();
    bindDeck();
    bindResize();
    els.copyHslButton.addEventListener('click', handleCopyHsl);

    setActiveCard(0, false);
    syncUI();
    layoutDeck(false);
    drawMainWheel(true);

    document.addEventListener('wb:tabchange', function (event) {
      if (!event.detail || event.detail.tabId !== 'wheel') return;
      window.requestAnimationFrame(function () {
        layoutDeck(true);
        drawMainWheel(true);
        handleDeckScroll();
      });
    });

    if (!els.panelWrapper.hidden) {
      window.requestAnimationFrame(function () {
        layoutDeck(true);
        drawMainWheel(true);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
