/* =========================================================
   色温白平衡助手 · 色彩计算内核（浏览器 / Node 共用）
   ---------------------------------------------------------
   · HSL ⇄ sRGB：W3C CSS Color Module Level 4
     H=0° 为红、120° 为绿、240° 为蓝；S/L 取 0–100。
   · sRGB 编码传递函数：IEC 61966-2-1（与 CSS Color 4 一致）。
   · 相对亮度 / 文字对比色：WCAG 2.2。
   · CIE L*a*b*（D65）与 CIEDE2000：CIE 15 / ISO/CIE 11664-6。
   本文件不做配色命名，也不写死页面文案；命名表与配色规则传入。
   ========================================================= */

(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ColorCore = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const D65 = Object.freeze({
    x: 0.3127,
    y: 0.329,
    Xn: 0.9504559270516716,
    Yn: 1,
    Zn: 1.0890577507598784
  });
  const LAB_EPSILON = 216 / 24389;
  const LAB_KAPPA = 24389 / 27;
  const namedColorCache = new WeakMap();

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function wrapHue(hue) {
    const value = Number(hue);
    if (!Number.isFinite(value)) return 0;
    return ((value % 360) + 360) % 360;
  }

  function normalizeHsl(input) {
    const source = input || {};
    const read = (key, fallback) => {
      const value = Number(source[key]);
      return Number.isFinite(value) ? value : fallback;
    };
    return {
      h: clamp(Math.round(read('h', 0)), 0, 360),
      s: clamp(Math.round(read('s', 0)), 0, 100),
      l: clamp(Math.round(read('l', 0)), 0, 100)
    };
  }

  /* W3C CSS Color 4, 7.1 Converting HSL Colors to sRGB. */
  function hslToRgb(hue, saturation, lightness) {
    const h = wrapHue(hue);
    const s = clamp(Number(saturation) || 0, 0, 100) / 100;
    const l = clamp(Number(lightness) || 0, 0, 100) / 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
      const k = (n + h / 30) % 12;
      return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
    return [f(0), f(8), f(4)].map((value) =>
      Math.round(clamp(value, 0, 1) * 255)
    );
  }

  /* W3C CSS Color 4, 7.2 Converting sRGB Colors to HSL. */
  function rgbToHsl(red, green, blue) {
    const r = clamp(Number(red) || 0, 0, 255) / 255;
    const g = clamp(Number(green) || 0, 0, 255) / 255;
    const b = clamp(Number(blue) || 0, 0, 255) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;

    if (d !== 0) {
      s = d / (1 - Math.abs(2 * l - 1));
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }

    return { h: wrapHue(h), s: s * 100, l: l * 100 };
  }

  function rgbToHex(rgb) {
    return (
      '#' +
      rgb
        .map((channel) =>
          clamp(Math.round(channel), 0, 255).toString(16).padStart(2, '0')
        )
        .join('')
        .toUpperCase()
    );
  }

  function hexToRgb(hex) {
    const value = String(hex || '').trim().replace(/^#/, '');
    const normalized =
      value.length === 3
        ? value
            .split('')
            .map((part) => part + part)
            .join('')
        : value;
    if (!/^[0-9a-f]{6}$/i.test(normalized)) return null;
    return [0, 2, 4].map((index) => parseInt(normalized.slice(index, index + 2), 16));
  }

  function formatHsl(h, s, l) {
    const color = normalizeHsl({ h, s, l });
    return `hsl(${color.h},${color.s}%,${color.l}%)`;
  }

  function formatRgb(rgb) {
    return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  }

  function srgbToLinear(channel) {
    const v = clamp(Number(channel) || 0, 0, 255) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function relativeLuminance(rgb) {
    const linear = rgb.map(srgbToLinear);
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  }

  function contrastRatio(rgbA, rgbB) {
    const a = relativeLuminance(rgbA);
    const b = relativeLuminance(rgbB);
    const lighter = Math.max(a, b);
    const darker = Math.min(a, b);
    return (lighter + 0.05) / (darker + 0.05);
  }

  /* WCAG 2.2：在黑 / 白中选择与底色对比度更高者。 */
  function contrastInk(rgb) {
    const onBlack = contrastRatio(rgb, [0, 0, 0]);
    const onWhite = contrastRatio(rgb, [255, 255, 255]);
    return onBlack >= onWhite ? '#000000' : '#FFFFFF';
  }

  function mixRgb(from, to, amount) {
    const t = clamp(Number(amount) || 0, 0, 1);
    return from.map((channel, index) =>
      Math.round(channel + (to[index] - channel) * t)
    );
  }

  function mixToHsl(fromRgb, toRgb, amount) {
    const mixed = mixRgb(fromRgb, toRgb, amount);
    const hsl = rgbToHsl(mixed[0], mixed[1], mixed[2]);
    return normalizeHsl(hsl);
  }

  function rgbToLab(rgb) {
    const linear = rgb.map(srgbToLinear);
    const X =
      0.4123907992659595 * linear[0] +
      0.357584339383878 * linear[1] +
      0.1804807884018343 * linear[2];
    const Y =
      0.21263900587151036 * linear[0] +
      0.715168678767756 * linear[1] +
      0.07219231536073371 * linear[2];
    const Z =
      0.01933081871559185 * linear[0] +
      0.11919477979462599 * linear[1] +
      0.9505321522496607 * linear[2];

    const f = (value) =>
      value > LAB_EPSILON ? Math.cbrt(value) : (LAB_KAPPA * value + 16) / 116;
    const fx = f(X / D65.Xn);
    const fy = f(Y / D65.Yn);
    const fz = f(Z / D65.Zn);
    return {
      L: 116 * fy - 16,
      a: 500 * (fx - fy),
      b: 200 * (fy - fz)
    };
  }

  /* CIEDE2000（Sharma, Wu, Dalal 2005）；返回 0–100 量级的色差值。 */
  function deltaE2000(lab1, lab2) {
    const rad = Math.PI / 180;
    const pow7 = (value) => Math.pow(value, 7);
    const C1 = Math.hypot(lab1.a, lab1.b);
    const C2 = Math.hypot(lab2.a, lab2.b);
    const Cbar = (C1 + C2) / 2;
    const G = 0.5 * (1 - Math.sqrt(pow7(Cbar) / (pow7(Cbar) + pow7(25))));
    const a1p = (1 + G) * lab1.a;
    const a2p = (1 + G) * lab2.a;
    const C1p = Math.hypot(a1p, lab1.b);
    const C2p = Math.hypot(a2p, lab2.b);
    const h1p =
      C1p === 0 ? 0 : ((Math.atan2(lab1.b, a1p) / rad) % 360 + 360) % 360;
    const h2p =
      C2p === 0 ? 0 : ((Math.atan2(lab2.b, a2p) / rad) % 360 + 360) % 360;
    const dLp = lab2.L - lab1.L;
    const dCp = C2p - C1p;
    let dhp = 0;
    if (C1p * C2p !== 0) {
      dhp = h2p - h1p;
      if (dhp > 180) dhp -= 360;
      else if (dhp < -180) dhp += 360;
    }
    const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad);
    const Lbp = (lab1.L + lab2.L) / 2;
    const Cbp = (C1p + C2p) / 2;
    let hbp = h1p + h2p;
    if (C1p * C2p !== 0) {
      if (Math.abs(h1p - h2p) <= 180) hbp = (h1p + h2p) / 2;
      else if (h1p + h2p < 360) hbp = (h1p + h2p + 360) / 2;
      else hbp = (h1p + h2p - 360) / 2;
    }
    const T =
      1 -
      0.17 * Math.cos((hbp - 30) * rad) +
      0.24 * Math.cos(2 * hbp * rad) +
      0.32 * Math.cos((3 * hbp + 6) * rad) -
      0.2 * Math.cos((4 * hbp - 63) * rad);
    const dTheta = 30 * Math.exp(-Math.pow((hbp - 275) / 25, 2));
    const Rc =
      2 *
      Math.sqrt(pow7(Cbp) / (pow7(Cbp) + pow7(25)));
    const Sl =
      1 + (0.015 * Math.pow(Lbp - 50, 2)) / Math.sqrt(20 + Math.pow(Lbp - 50, 2));
    const Sc = 1 + 0.045 * Cbp;
    const Sh = 1 + 0.015 * Cbp * T;
    const Rt = -Math.sin(2 * dTheta * rad) * Rc;
    return Math.sqrt(
      Math.pow(dLp / Sl, 2) +
        Math.pow(dCp / Sc, 2) +
        Math.pow(dHp / Sh, 2) +
        Rt * (dCp / Sc) * (dHp / Sh)
    );
  }

  function getPreparedNamedColors(namedColors) {
    const list = Array.isArray(namedColors) ? namedColors : [];
    let prepared = namedColorCache.get(list);
    if (prepared) return prepared;
    prepared = list
      .map((item) => {
        const rgb = hexToRgb(item && item.hex);
        return rgb
          ? { name: item.name, hex: rgbToHex(rgb), rgb, lab: rgbToLab(rgb) }
          : null;
      })
      .filter(Boolean);
    namedColorCache.set(list, prepared);
    return prepared;
  }

  function nearestNamedColor(rgb, namedColors) {
    const lab = rgbToLab(rgb);
    let best = null;
    getPreparedNamedColors(namedColors).forEach((candidate) => {
      const distance = deltaE2000(lab, candidate.lab);
      if (!best || distance < best.distance) {
        best = {
          name: candidate.name,
          hex: candidate.hex,
          distance
        };
      }
    });
    if (!best) return { name: '—', hex: '', distance: null };
    return {
      name: best.name,
      hex: best.hex,
      distance: Math.round(best.distance * 10) / 10
    };
  }

  function makeColor(h, s, l, role) {
    const color = normalizeHsl({ h, s, l });
    const rgb = hslToRgb(color.h, color.s, color.l);
    const result = {
      h: color.h,
      s: color.s,
      l: color.l,
      rgb,
      hex: rgbToHex(rgb),
      hsl: formatHsl(color.h, color.s, color.l),
      rgbText: formatRgb(rgb),
      ink: contrastInk(rgb)
    };
    if (role !== undefined) result.role = role;
    return result;
  }

  function swatch(hue, saturation, lightness, role) {
    return makeColor(hue, saturation, lightness, role);
  }

  function monochromatic(base, rule) {
    const delta = Number(rule.lightnessStep) || 20;
    const min = Number.isFinite(Number(rule.minLightness))
      ? Number(rule.minLightness)
      : 2;
    const max = Number.isFinite(Number(rule.maxLightness))
      ? Number(rule.maxLightness)
      : 98;
    const roles = rule.roles || {};
    const anchor = roles.anchor || '主色';
    const l = base.l;

    if (l + delta <= max && l - delta >= min) {
      return [
        swatch(base.h, base.s, l, anchor),
        swatch(base.h, base.s, l + delta, roles.lighter || '亮调'),
        swatch(base.h, base.s, l - delta, roles.darker || '暗调')
      ];
    }
    if (l + delta > max) {
      return [
        swatch(base.h, base.s, l, anchor),
        swatch(base.h, base.s, l - delta, roles.darker || '暗调'),
        swatch(
          base.h,
          base.s,
          Math.max(min, l - 2 * delta),
          roles.deeper || '深调'
        )
      ];
    }
    return [
      swatch(base.h, base.s, l, anchor),
      swatch(base.h, base.s, l + delta, roles.lighter || '亮调'),
      swatch(
        base.h,
        base.s,
        Math.min(max, l + 2 * delta),
        roles.paler || '浅调'
      )
    ];
  }

  /* 依 data.js 中的规则计算五组推荐配色；不在算法内写死文案或角度。 */
  function buildHarmonies(input, rules) {
    const base = normalizeHsl(input);
    const list = Array.isArray(rules) ? rules : [];
    return list.map((rule) => {
      let colors;
      if (rule.type === 'monochromatic') {
        colors = monochromatic(base, rule);
      } else if (rule.type === 'hue-offsets') {
        const offsets = Array.isArray(rule.hueOffsets) ? rule.hueOffsets : [];
        const labels = Array.isArray(rule.roles) ? rule.roles : [];
        colors = [swatch(base.h, base.s, base.l, labels[0] || '主色')].concat(
          offsets.slice(0, 2).map((offset, index) =>
            swatch(
              wrapHue(base.h + Number(offset)),
              base.s,
              base.l,
              labels[index + 1] || `${offset > 0 ? '+' : ''}${offset}°`
            )
          )
        );
      } else if (rule.type === 'complementary') {
        const angle = Number(rule.complementAngle) || 180;
        const white = Number(rule.tintWhite);
        const tintAmount = Number.isFinite(white) ? clamp(white, 0, 1) : 0.28;
        const labels = Array.isArray(rule.roles) ? rule.roles : [];
        const complement = swatch(
          wrapHue(base.h + angle),
          base.s,
          base.l,
          labels[1] || '互补色'
        );
        const t = mixToHsl(complement.rgb, [255, 255, 255], tintAmount);
        const tintHsl = swatch(t.h, t.s, t.l, labels[2] || '互补过渡色');
        colors = [
          swatch(base.h, base.s, base.l, labels[0] || '主色'),
          complement,
          tintHsl
        ];
      } else {
        colors = [swatch(base.h, base.s, base.l, '主色')];
      }
      return Object.assign({}, rule, { colors });
    });
  }

  return Object.freeze({
    clamp,
    wrapHue,
    normalizeHsl,
    hslToRgb,
    rgbToHsl,
    rgbToHex,
    hexToRgb,
    formatHsl,
    formatRgb,
    relativeLuminance,
    contrastRatio,
    contrastInk,
    mixRgb,
    mixToHsl,
    rgbToLab,
    deltaE2000,
    nearestNamedColor,
    makeColor,
    buildHarmonies
  });
});
