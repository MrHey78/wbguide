const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const C = require('../js/color-core.js');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'data.js'), 'utf8'), sandbox);
const CONFIG = sandbox.window.APP_CONFIG;
const RULES = JSON.parse(JSON.stringify(CONFIG.wheel.harmonyRules));
const NAMED_COLORS = JSON.parse(JSON.stringify(CONFIG.wheel.namedColors));

test('HSL ⇄ sRGB follows CSS Color 4 primaries, neutrals and the reference palette', () => {
  assert.deepEqual(C.hslToRgb(0, 100, 50), [255, 0, 0]);
  assert.deepEqual(C.hslToRgb(120, 100, 50), [0, 255, 0]);
  assert.deepEqual(C.hslToRgb(240, 100, 50), [0, 0, 255]);
  assert.deepEqual(C.hslToRgb(0, 0, 0), [0, 0, 0]);
  assert.deepEqual(C.hslToRgb(0, 0, 100), [255, 255, 255]);
  assert.deepEqual(C.hslToRgb(0, 0, 50), [128, 128, 128]);
  assert.deepEqual(C.hslToRgb(360, 100, 50), C.hslToRgb(0, 100, 50));

  const color = C.makeColor(83, 78, 55);
  assert.equal(color.hex, '#A1E633');
  assert.deepEqual(color.rgb, [161, 230, 51]);
  assert.equal(color.hsl, 'hsl(83,78%,55%)');
  assert.equal(color.rgbText, 'rgb(161,230,51)');

  const back = C.rgbToHsl(161, 230, 51);
  assert.ok(Math.abs(back.h - 83) < 0.2);
  assert.ok(Math.abs(back.s - 78) < 0.3);
  assert.ok(Math.abs(back.l - 55) < 0.2);
  assert.deepEqual(C.hslToRgb(Math.round(back.h), Math.round(back.s), Math.round(back.l)), color.rgb);
  assert.deepEqual(C.hexToRgb('#A1E633'), color.rgb);
  assert.equal(C.rgbToHex(color.rgb), color.hex);
});

test('normalization rounds, clamps and wraps hue as documented', () => {
  assert.deepEqual(C.normalizeHsl({ h: 360, s: 101, l: -3 }), { h: 360, s: 100, l: 0 });
  assert.deepEqual(C.normalizeHsl({ h: -1, s: -0.4, l: 50.6 }), { h: 0, s: 0, l: 51 });
  assert.equal(C.wrapHue(360), 0);
  assert.equal(C.wrapHue(-30), 330);
  assert.equal(C.wrapHue(390), 30);
});

test('configured wheel default is a calm blue complementary to the warm beige interface', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(CONFIG.wheel.defaultColor)), { h: 207, s: 42, l: 43 });
  const color = C.makeColor(207, 42, 43);
  assert.equal(color.hex, '#40729C');
  assert.deepEqual(color.rgb, [64, 114, 156]);
  assert.equal(color.hsl, 'hsl(207,42%,43%)');
  assert.equal(color.ink, '#FFFFFF');
  const warmBeige = C.rgbToHsl(246, 239, 227);
  const hueDistance = Math.abs(color.h - warmBeige.h);
  assert.ok(Math.abs(Math.min(hueDistance, 360 - hueDistance) - 180) <= 11);
  assert.ok(C.contrastRatio(color.rgb, [255, 255, 255]) >= 4.5);
  const named = C.nearestNamedColor(color.rgb, NAMED_COLORS);
  assert.equal(named.name, 'steelblue');
  assert.equal(named.distance, 6.3);
});

test('CIEDE2000 matches published Sharma reference pairs', () => {
  const pairs = [
    [{ L: 50, a: 2.6772, b: -79.7751 }, { L: 50, a: 0, b: -82.7485 }, 2.0425],
    [{ L: 50, a: 3.1571, b: -77.2803 }, { L: 50, a: 0, b: -82.7485 }, 2.8615],
    [{ L: 50, a: 2.8361, b: -74.02 }, { L: 50, a: 0, b: -82.7485 }, 3.4412],
    [{ L: 50, a: -1.3802, b: -84.2814 }, { L: 50, a: 0, b: -82.7485 }, 1.0]
  ];
  for (const [a, b, expected] of pairs) {
    const actual = C.deltaE2000(a, b);
    assert.ok(Math.abs(actual - expected) < 0.0002, `${actual} vs ${expected}`);
  }
  assert.ok(Math.abs(C.deltaE2000({ L: 50, a: 2.5, b: 0 }, { L: 50, a: 0, b: -2.5 }) - 4.3065) < 0.001);
});

test('CSS named colours are complete, de-duplicated and usable for nearest-name lookup', () => {
  const colors = NAMED_COLORS;
  assert.equal(colors.length, 139);
  assert.equal(new Set(colors.map((item) => item.name)).size, 139);
  assert.equal(new Set(colors.map((item) => item.hex)).size, 139);
  colors.forEach((item) => {
    assert.match(item.name, /^[a-z]+$/);
    assert.match(item.hex, /^#[0-9A-F]{6}$/);
  });

  assert.equal(C.nearestNamedColor([161, 230, 51], colors).name, 'greenyellow');
  assert.equal(C.nearestNamedColor([255, 0, 0], colors).name, 'red');
  assert.equal(C.nearestNamedColor([255, 255, 255], colors).name, 'white');
  assert.equal(C.nearestNamedColor([0, 0, 0], colors).name, 'black');
  assert.equal(C.nearestNamedColor([128, 128, 128], colors).name, 'gray');
  assert.ok(C.nearestNamedColor([161, 230, 51], colors).distance < 6);
});

test('monochromatic steps always include the anchor and produce three distinct tones', () => {
  const rule = RULES.find((item) => item.id === 'monochromatic');
  for (let l = 0; l <= 100; l += 1) {
    const colors = C.buildHarmonies({ h: 83, s: 78, l }, [rule])[0].colors;
    assert.equal(colors.length, 3);
    assert.equal(colors[0].l, l);
    assert.equal(new Set(colors.map((color) => color.l)).size, 3, `L=${l}`);
    colors.forEach((color) => {
      assert.equal(color.h, 83);
      assert.equal(color.s, 78);
      assert.ok(color.l >= 0 && color.l <= 100);
      assert.ok(color.role.length > 0);
    });
  }
});

test('five harmony rules use the configured classic hue angles and an sRGB white tint', () => {
  const rules = RULES;
  assert.deepEqual(
    rules.map((rule) => rule.title),
    ['单一色组合', '类比色组合', '互补色组合', '分裂互补组合', '三角形色彩组合']
  );
  const harmonies = C.buildHarmonies({ h: 83, s: 78, l: 55 }, rules);
  assert.deepEqual(
    harmonies.map((harmony) => harmony.id),
    ['monochromatic', 'analogous', 'complementary', 'split-complementary', 'triadic']
  );
  harmonies.forEach((harmony) => {
    assert.equal(harmony.colors.length, 3);
    assert.equal(harmony.colors[0].hex, '#A1E633');
    harmony.colors.forEach((color) => {
      assert.match(color.hex, /^#[0-9A-F]{6}$/);
      assert.match(color.hsl, /^hsl\(\d+,\d+%,\d+%\)$/);
      assert.equal(color.hex, C.makeColor(color.h, color.s, color.l).hex);
      assert.ok(color.role.length > 0);
    });
  });

  const byId = Object.fromEntries(harmonies.map((harmony) => [harmony.id, harmony]));
  assert.deepEqual(byId.monochromatic.colors.map((color) => color.l), [55, 75, 35]);
  assert.deepEqual(byId.analogous.colors.map((color) => color.h), [83, 53, 113]);
  assert.deepEqual(byId.complementary.colors.map((color) => color.h), [83, 263, 263]);
  assert.deepEqual(byId['split-complementary'].colors.map((color) => color.h), [83, 233, 293]);
  assert.deepEqual(byId.triadic.colors.map((color) => color.h), [83, 203, 323]);

  const comp = byId.complementary.colors[1];
  const mix = C.mixRgb(comp.rgb, [255, 255, 255], rules[2].tintWhite);
  const tint = byId.complementary.colors[2];
  /* 整数 H/S/L 回算会有 ±2 的 8-bit 量化误差，展示值与回算结果保持一致。 */
  tint.rgb.forEach((channel, index) => assert.ok(Math.abs(channel - mix[index]) <= 2));
  assert.equal(tint.hex, C.makeColor(tint.h, tint.s, tint.l).hex);
  assert.equal(tint.hex, '#A172EE');
  assert.equal(tint.hsl, 'hsl(263,79%,69%)');
  assert.notEqual(tint.hex, comp.hex);
});

test('hue arithmetic wraps cleanly for every starting hue', () => {
  for (let hue = 0; hue < 360; hue += 7) {
    const harmonies = C.buildHarmonies({ h: hue, s: 70, l: 50 }, RULES);
    for (const harmony of harmonies) {
      for (const color of harmony.colors) {
        assert.ok(color.h >= 0 && color.h < 360, `hue ${color.h}`);
        assert.equal(color.rgbText, C.makeColor(color.h, color.s, color.l).rgbText);
      }
    }
  }
});

test('WCAG contrast helpers choose the stronger ink and meet AA', () => {
  assert.equal(C.relativeLuminance([255, 255, 255]), 1);
  assert.equal(C.relativeLuminance([0, 0, 0]), 0);
  assert.ok(Math.abs(C.contrastRatio([0, 0, 0], [255, 255, 255]) - 21) < 1e-9);
  for (let gray = 0; gray <= 255; gray += 1) {
    const rgb = [gray, gray, gray];
    const ink = C.contrastInk(rgb);
    const chosen = ink === '#FFFFFF' ? [255, 255, 255] : [0, 0, 0];
    const other = ink === '#FFFFFF' ? [0, 0, 0] : [255, 255, 255];
    assert.ok(C.contrastRatio(rgb, chosen) >= C.contrastRatio(rgb, other));
    assert.ok(C.contrastRatio(rgb, chosen) >= 4.58, `gray ${gray}`);
  }
});

test('RGB mixing stays in gamut and the configured tint uses sRGB', () => {
  assert.deepEqual(C.mixRgb([0, 100, 200], [255, 255, 255], 0.5), [128, 178, 228]);
  assert.deepEqual(C.mixRgb([10, 20, 30], [200, 200, 200], 0), [10, 20, 30]);
  assert.deepEqual(C.mixRgb([10, 20, 30], [200, 200, 200], 1), [200, 200, 200]);
  assert.deepEqual(C.mixToHsl([119, 51, 230], [255, 255, 255], 0.3), { h: 263, s: 79, l: 69 });
});
