const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const repo = path.resolve(__dirname, '..', '..');

/* 自带的极简 RGBA PNG 解码只用于图标验收：逐行还原 PNG 滤波，读取真实 alpha。
   图标都是 8-bit RGBA、非隔行，不需要引入图像处理依赖。 */
function readRgba(file) {
  const png = fs.readFileSync(file);
  assert.equal(png.toString('ascii', 1, 4), 'PNG', file);
  let offset = 8;
  let width = 0;
  let height = 0;
  const idats = [];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.toString('ascii', offset + 4, offset + 8);
    const data = png.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      assert.equal(data[8], 8, '8-bit depth: ' + file);
      assert.equal(data[9], 6, 'RGBA color type: ' + file);
      assert.equal(data[12], 0, 'non-interlaced: ' + file);
    } else if (type === 'IDAT') {
      idats.push(data);
    }
    offset += length + 12;
  }
  assert.ok(width && height, 'IHDR present: ' + file);
  const raw = zlib.inflateSync(Buffer.concat(idats));
  const stride = width * 4;
  const pixels = Buffer.alloc(stride * height);
  let cursor = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[cursor];
    cursor += 1;
    for (let x = 0; x < stride; x += 1) {
      const source = raw[cursor + x];
      const left = x >= 4 ? pixels[y * stride + x - 4] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const upLeft = y > 0 && x >= 4 ? pixels[(y - 1) * stride + x - 4] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = Math.floor((left + up) / 2);
      else if (filter === 4) {
        const estimate = left + up - upLeft;
        const pa = Math.abs(estimate - left);
        const pb = Math.abs(estimate - up);
        const pc = Math.abs(estimate - upLeft);
        predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      } else {
        assert.equal(filter, 0, 'supported PNG filter: ' + file);
      }
      pixels[y * stride + x] = (source + predictor) & 0xff;
    }
    cursor += stride;
  }
  return {
    width,
    height,
    alphaAt: (x, y) => pixels[y * stride + x * 4 + 3]
  };
}

test('launcher and favicon assets are opaque ring artwork with fully transparent corners', () => {
  const assets = [
    ['android/icon/ic_launcher-512.png', 512],
    ['android/res/mipmap-mdpi/ic_launcher.png', 48],
    ['android/res/mipmap-hdpi/ic_launcher.png', 72],
    ['android/res/mipmap-xhdpi/ic_launcher.png', 96],
    ['android/res/mipmap-xxhdpi/ic_launcher.png', 144],
    ['android/res/mipmap-xxxhdpi/ic_launcher.png', 192],
    ['prototype/assets/app-icon-192.png', 192]
  ];
  assets.forEach(([relative, size]) => {
    const image = readRgba(path.join(repo, relative));
    assert.equal(image.width, size, relative);
    assert.equal(image.height, size, relative);
    const corners = [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]];
    corners.forEach(([x, y]) => assert.equal(image.alphaAt(x, y), 0, relative + ' corner ' + x + ',' + y));
    /* 四边最外一圈也应完全透明，避免深色背景出现白边。 */
    for (let i = 0; i < size; i += 1) {
      assert.equal(image.alphaAt(i, 0), 0, relative + ' top edge');
      assert.equal(image.alphaAt(i, size - 1), 0, relative + ' bottom edge');
      assert.equal(image.alphaAt(0, i), 0, relative + ' left edge');
      assert.equal(image.alphaAt(size - 1, i), 0, relative + ' right edge');
    }
    /* 图形内部仍须不透明（取左上方圆角以内的暖纸底）。 */
    assert.equal(image.alphaAt(Math.floor(size / 4), Math.floor(size / 2)), 255, relative + ' tile fill');
  });

  const html = fs.readFileSync(path.join(repo, 'prototype/index.html'), 'utf8');
  assert.ok(html.includes('class="brand-mark" src="assets/app-icon-192.png"'));
  assert.ok(html.includes('rel="icon" type="image/png" href="assets/app-icon-192.png"'));
  assert.ok(html.includes('src="js/version-core.js"'));
});
