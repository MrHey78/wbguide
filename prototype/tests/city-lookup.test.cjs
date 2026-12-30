const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const city = require('../js/city-lookup.js');

const prototype = path.resolve(__dirname, '..');

test('offline city lookup resolves major cities for automatic location', () => {
  const cases = [
    [31.204, 121.601, '上海市'],
    [31.2304, 121.4737, '上海市'],
    [39.9042, 116.4074, '北京市'],
    [22.5431, 114.0579, '深圳市'],
    [35.6762, 139.6503, '东京'],
    [40.7128, -74.006, '纽约'],
    [51.5074, -0.1278, '伦敦'],
    [48.8566, 2.3522, '巴黎'],
    [78.2232, 15.6267, '朗伊尔城']
  ];
  cases.forEach(([lat, lng, name]) => {
    const result = city.nearest(lat, lng);
    assert.ok(result, `${lat},${lng} should resolve`);
    assert.equal(result.name, name, `${lat},${lng}`);
    assert.ok(result.distanceKm >= 0 && result.distanceKm <= 200, 'result should be a nearby city');
    assert.ok(Number.isFinite(result.lat) && Number.isFinite(result.lng));
    assert.ok(result.population > 0);
  });
});

test('offline city lookup returns null instead of inventing a city far out at sea', () => {
  assert.equal(city.nearest(0, -140), null);
  assert.equal(city.nearest(0, -30), null);
});

test('offline city lookup rejects invalid coordinates', () => {
  assert.equal(city.nearest(NaN, 121), null);
  assert.equal(city.nearest(91, 0), null);
  assert.equal(city.nearest(0, 181), null);
  assert.equal(city.nearest(), null);
});

test('offline city dataset is compact, self-contained and attributed', () => {
  assert.ok(city.count >= 30000, 'should ship a worldwide city gazetteer');
  assert.equal(typeof city.source, 'string');
  assert.match(city.source, /GeoNames/);
  const text = fs.readFileSync(path.join(prototype, 'js', 'city-lookup.js'), 'utf8');
  assert.ok(Buffer.byteLength(text) < 1600000, 'dataset should stay compact');
  assert.ok(!/https?:\/\//.test(text.replace(/\/\*[\s\S]*?\*\//g, '')), 'lookup must not perform network requests');
  const licence = fs.readFileSync(path.join(prototype, 'js', 'city-lookup-LICENSE.txt'), 'utf8');
  assert.match(licence, /Creative Commons Attribution 4\.0/);
  assert.match(licence, /GeoNames/);
  assert.match(licence, /Modifications/);
});
