const test = require('node:test');
const assert = require('node:assert/strict');
const solar = require('../js/solar-core.js');
const time = require('../js/time-core.js');

const SHANGHAI = { year: 2026, month: 12, day: 29, lat: 31.204, lng: 121.601 };
const MINUTE = 60000;

test('Shanghai winter solstice solar events match published almanac within 1 minute', () => {
  const day = solar.computeDay({ ...SHANGHAI, mode: 'altitude' });
  // 公开日出日落表（上海市 2026-12-29）：日出 06:51:47、日中 11:55:57、日落 17:00:07、
  // 天亮(-6°) 06:25:11、天黑(-6°) 17:26:43；本算法按分钟取整。
  assert.equal(solar.formatLocalTime(day.sunriseMs), '06:51');
  assert.equal(solar.formatLocalTime(day.solarNoonMs), '11:56');
  assert.equal(solar.formatLocalTime(day.sunsetMs), '17:00');
  assert.equal(solar.formatLocalTime(day.periods[0].startMs), '06:25');
  assert.equal(solar.formatLocalTime(day.periods[3].endMs), '17:27');
});

test('altitude mode produces four contiguous chronological periods', () => {
  const day = solar.computeDay({ ...SHANGHAI, mode: 'altitude' });
  assert.deepEqual(
    day.periods.map((p) => p.id),
    ['morning-blue', 'morning-gold', 'evening-gold', 'evening-blue']
  );
  day.periods.forEach((p) => {
    assert.equal(p.available, true);
    assert.ok(p.endMs > p.startMs);
    assert.ok(p.durationMinutes > 0);
    assert.deepEqual(
      [p.meta.fromAltitude, p.meta.toAltitude],
      [
        { 'morning-blue': -6, 'morning-gold': -4, 'evening-gold': 6, 'evening-blue': -4 }[p.id],
        { 'morning-blue': -4, 'morning-gold': 6, 'evening-gold': -4, 'evening-blue': -6 }[p.id]
      ]
    );
  });
  assert.equal(day.periods[1].startMs, day.periods[0].endMs);
  assert.equal(day.periods[3].startMs, day.periods[2].endMs);
});

test('clock mode anchors four windows on sunrise and sunset by one hour', () => {
  const day = solar.computeDay({ ...SHANGHAI, mode: 'clock' });
  const [dawn, morningGold, eveningGold, dusk] = day.periods;
  assert.equal(dawn.startMs, day.sunriseMs - 60 * MINUTE);
  assert.equal(dawn.endMs, day.sunriseMs);
  assert.equal(morningGold.startMs, day.sunriseMs);
  assert.equal(morningGold.endMs, day.sunriseMs + 60 * MINUTE);
  assert.equal(eveningGold.startMs, day.sunsetMs - 60 * MINUTE);
  assert.equal(eveningGold.endMs, day.sunsetMs);
  assert.equal(dusk.startMs, day.sunsetMs);
  assert.equal(dusk.endMs, day.sunsetMs + 60 * MINUTE);
});

test('status describes active period, upcoming countdown, completion and other-day', () => {
  const day = solar.computeDay({ ...SHANGHAI, mode: 'altitude' });
  const todayKey = day.dateKey;
  const inBlue = solar.describeStatus(day.periods[0].startMs + 3 * MINUTE, day, todayKey);
  assert.equal(inBlue.kind, 'in');
  assert.equal(inBlue.periodId, 'morning-blue');
  assert.equal(inBlue.remainingMs, day.periods[0].endMs - (day.periods[0].startMs + 3 * MINUTE));

  const before = solar.describeStatus(day.periods[0].startMs - 83 * MINUTE, day, todayKey);
  assert.equal(before.kind, 'next');
  assert.equal(before.periodId, 'morning-blue');
  assert.equal(before.untilMs, 83 * MINUTE);

  const done = solar.describeStatus(day.periods[3].endMs + MINUTE, day, todayKey);
  assert.equal(done.kind, 'done');

  const other = solar.describeStatus(day.periods[0].startMs, day, '2026-12-28');
  assert.equal(other.kind, 'other-day');

  const previousDay = solar.computeDay({ ...SHANGHAI, day: 28, mode: 'altitude' });
  assert.equal(
    solar.describeStatus(day.periods[0].startMs, previousDay, '2026-12-29').kind,
    'other-day'
  );
});

test('status reports none instead of ended when no altitude period exists all day', () => {
  const noBlueOrGold = solar.computeDay({
    year: 2026, month: 6, day: 21, lat: 64.1466, lng: -21.9426, mode: 'altitude'
  });
  const midday = new Date(2026, 5, 21, 12).getTime();
  assert.equal(noBlueOrGold.periods.every((p) => !p.available), true);
  assert.equal(
    solar.describeStatus(midday, noBlueOrGold, '2026-06-21').kind,
    'none'
  );

  const polarDay = solar.computeDay({
    year: 2026, month: 6, day: 21, lat: 69.6492, lng: 18.9553, mode: 'clock'
  });
  assert.equal(
    solar.describeStatus(midday, polarDay, '2026-06-21').kind,
    'none'
  );
});

test('solar noon is meridian transit, not the altitude maximum near the poles', () => {
  const day = solar.computeDay({
    year: 2026, month: 3, day: 20, lat: 89, lng: 15, mode: 'altitude'
  });
  const noon = new Date(day.solarNoonMs);
  assert.equal(noon.getUTCHours(), 11);
  assert.equal(noon.getUTCMinutes(), 8);
  assert.ok(Math.abs(solar.solarPosition(day.solarNoonMs, 89, 15).hourAngle) < 0.2);
  assert.ok(day.solarNoonAltitude < day.solarMaxAltitude);
});

test('polar day and polar night do not fabricate sunrise, sunset or periods', () => {
  const polarDay = solar.computeDay({
    year: 2026, month: 6, day: 21, lat: 78, lng: 15, mode: 'altitude'
  });
  assert.equal(polarDay.polarStatus, 'polar-day');
  assert.equal(polarDay.sunriseMs, null);
  assert.equal(polarDay.sunsetMs, null);
  assert.ok(polarDay.periods.every((p) => !p.available && p.reason === 'polar-day'));

  const polarNight = solar.computeDay({
    year: 2026, month: 6, day: 21, lat: -78, lng: 15, mode: 'clock'
  });
  assert.equal(polarNight.polarStatus, 'polar-night');
  assert.equal(polarNight.sunriseMs, null);
  assert.ok(polarNight.periods.every((p) => !p.available && p.reason === 'polar-night'));
});

test('a one-sided grazing crossing is not shown as a lone sunrise or sunset', () => {
  const grazing = solar.computeDay({
    year: 2026, month: 6, day: 21, lat: 65.73, lng: 15, mode: 'altitude'
  });
  assert.equal(grazing.sunriseMs, null);
  assert.equal(grazing.sunsetMs, null);
  assert.equal(grazing.polarStatus, null);
});

test('WGS-84 and GCJ-02 conversions round-trip within 1 meter in China', () => {
  const wgs = { lat: 31.204, lng: 121.601 };
  const gcj = solar.wgs84ToGcj02(wgs.lat, wgs.lng);
  assert.ok(Math.abs(gcj.lat - wgs.lat) > 0.0005);
  const back = solar.gcj02ToWgs84(gcj.lat, gcj.lng);
  assert.ok(Math.abs(back.lat - wgs.lat) < 1e-6);
  assert.ok(Math.abs(back.lng - wgs.lng) < 1e-6);
  const abroad = solar.wgs84ToGcj02(40.7128, -74.006);
  assert.equal(abroad.lat, 40.7128);
  assert.equal(abroad.lng, -74.006);
});

test('solar-day window is deterministic and returns instant values', () => {
  const a = solar.computeDay({ ...SHANGHAI, mode: 'altitude' });
  const b = solar.computeDay({ ...SHANGHAI, mode: 'altitude' });
  assert.equal(a.sunriseMs, b.sunriseMs);
  assert.equal(a.periods[2].startMs, b.periods[2].startMs);
  assert.equal(typeof solar.formatLocalTime(a.sunriseMs), 'string');
});

test('computeDayInZone maps the selected local date to the matching solar day, including date-line zones', () => {
  const kiritimati = solar.computeDayInZone({
    year: 2026, month: 12, day: 29,
    lat: 1.8721, lng: -157.4278, mode: 'altitude',
    timeZone: 'Pacific/Kiritimati'
  });
  assert.equal(kiritimati.dateKey, '2026-12-29');
  assert.equal(kiritimati.solarAnchorDateKey, '2026-12-28');
  assert.equal(time.dateKeyFor(kiritimati.solarNoonMs, 'Pacific/Kiritimati'), '2026-12-29');
  assert.equal(time.formatTime(kiritimati.solarNoonMs, 'Pacific/Kiritimati'), '12:32');
  assert.equal(time.formatTime(kiritimati.sunriseMs, 'Pacific/Kiritimati'), '06:31');
  assert.equal(time.formatTime(kiritimati.sunsetMs, 'Pacific/Kiritimati'), '18:32');

  const newYork = solar.computeDayInZone({
    year: 2026, month: 12, day: 29,
    lat: 40.7128, lng: -74.006, mode: 'altitude', timeZone: 'America/New_York'
  });
  assert.equal(newYork.dateKey, '2026-12-29');
  assert.equal(newYork.solarAnchorDateKey, '2026-12-29');
  assert.equal(time.formatTime(newYork.solarNoonMs, 'America/New_York'), '11:58');
  assert.equal(time.formatTime(newYork.sunriseMs, 'America/New_York'), '07:20');
  assert.equal(time.formatTime(newYork.sunsetMs, 'America/New_York'), '16:37');
});

test('computeDayInZone falls back to computeDay when no valid timezone is supplied', () => {
  const plain = solar.computeDay({ ...SHANGHAI, mode: 'altitude' });
  const fallback = solar.computeDayInZone({ ...SHANGHAI, mode: 'altitude', timeZone: 'Invalid/Zone' });
  assert.equal(fallback.sunriseMs, plain.sunriseMs);
  assert.equal(fallback.solarNoonMs, plain.solarNoonMs);
});

test('custom altitude angles and clock offset change computed periods', () => {
  const base = solar.computeDay({ ...SHANGHAI, mode: 'altitude' });
  const deep = solar.computeDay({
    ...SHANGHAI,
    mode: 'altitude',
    rules: { altitude: { angles: { blueStart: -10, blueEnd: -4, goldEnd: 10 } } }
  });
  assert.ok(deep.periods[0].startMs < base.periods[0].startMs);
  assert.equal(deep.periods[0].endMs, base.periods[0].endMs);
  assert.ok(deep.periods[1].endMs > base.periods[1].endMs);
  assert.equal(deep.periods[1].startMs, base.periods[1].startMs);
  assert.deepEqual(
    [deep.periods[0].meta.fromAltitude, deep.periods[0].meta.toAltitude],
    [-10, -4]
  );
  assert.deepEqual(
    [deep.periods[1].meta.fromAltitude, deep.periods[1].meta.toAltitude],
    [-4, 10]
  );

  const short = solar.computeDay({
    ...SHANGHAI,
    mode: 'clock',
    rules: { clock: { offsetMinutes: 30 } }
  });
  assert.equal(short.periods[0].startMs, short.sunriseMs - 30 * MINUTE);
  assert.equal(short.periods[3].endMs, short.sunsetMs + 30 * MINUTE);
});

test('normalizeRules falls back to defaults on invalid custom angles or offsets', () => {
  const invalid = solar.normalizeRules({
    altitude: { angles: { blueStart: -4, blueEnd: -6, goldEnd: 6 } },
    clock: { offsetMinutes: 999 }
  });
  assert.deepEqual(invalid.altitude.angles, { blueStart: -6, blueEnd: -4, goldEnd: 6 });
  assert.equal(invalid.clock.offsetMinutes, 60);
  const outOfRange = solar.normalizeRules({
    altitude: { angles: { blueStart: -30, blueEnd: -4, goldEnd: 6 } }
  });
  assert.deepEqual(outOfRange.altitude.angles, { blueStart: -6, blueEnd: -4, goldEnd: 6 });
});

test('BD-09 and provider coordinate adapters round-trip to WGS-84', () => {
  const wgs = { lat: 31.204, lng: 121.601 };
  const gcj = solar.gcj02ToBd09(solar.wgs84ToGcj02(wgs.lat, wgs.lng).lat, solar.wgs84ToGcj02(wgs.lat, wgs.lng).lng);
  const backBd = solar.bd09ToGcj02(gcj.lat, gcj.lng);
  const backWgs = solar.gcj02ToWgs84(backBd.lat, backBd.lng);
  assert.ok(Math.abs(backWgs.lat - wgs.lat) < 1e-6);
  assert.ok(Math.abs(backWgs.lng - wgs.lng) < 1e-6);

  ['amap', 'tmap', 'baidu', 'tianditu'].forEach((provider) => {
    const mapped = solar.wgs84ToMap(provider, wgs.lat, wgs.lng);
    const restored = solar.mapToWgs84(provider, mapped.lat, mapped.lng);
    assert.ok(Math.abs(restored.lat - wgs.lat) < 1e-6, provider);
    assert.ok(Math.abs(restored.lng - wgs.lng) < 1e-6, provider);
  });
});
