const test = require('node:test');
const assert = require('node:assert/strict');
const time = require('../js/time-core.js');

test('offline lat/lng lookup returns expected IANA zones', () => {
  assert.equal(time.lookupTimeZone(31.204, 121.601), 'Asia/Shanghai');
  assert.equal(time.lookupTimeZone(40.7128, -74.006), 'America/New_York');
  assert.equal(time.lookupTimeZone(51.5074, -0.1278), 'Europe/London');
  assert.equal(time.lookupTimeZone(1.8721, -157.4278), 'Pacific/Kiritimati');
  assert.equal(time.lookupTimeZone(78.2232, 15.6267), 'Arctic/Longyearbyen');
  assert.equal(time.lookupTimeZone(91, 0), null);
  assert.equal(time.lookupTimeZone(0, 181), null);
});

test('time formatting follows the selected zone and its DST rules, not device timezone', () => {
  const winter = Date.UTC(2026, 0, 15, 12, 0, 0);
  const summer = Date.UTC(2026, 6, 1, 12, 0, 0);
  assert.equal(time.formatTime(winter, 'Asia/Shanghai'), '20:00');
  assert.equal(time.formatTime(winter, 'America/New_York'), '07:00');
  assert.equal(time.formatTime(summer, 'America/New_York'), '08:00');
  assert.equal(time.dateKeyFor(Date.UTC(2026, 11, 29, 20, 0, 0), 'Asia/Shanghai'), '2026-12-30');
  assert.equal(time.dateKeyFor(Date.UTC(2026, 11, 29, 20, 0, 0), 'America/New_York'), '2026-12-29');
  assert.equal(time.isValidTimeZone('America/New_York'), true);
  assert.equal(time.isValidTimeZone('Not/AZone'), false);
});

test('local noon conversion handles positive/negative offsets, date line and DST', () => {
  const shanghai = time.localNoonMs(2026, 12, 29, 'Asia/Shanghai');
  assert.equal(new Date(shanghai).toISOString(), '2026-12-29T04:00:00.000Z');
  const kiritimati = time.localNoonMs(2026, 12, 29, 'Pacific/Kiritimati');
  assert.equal(new Date(kiritimati).toISOString(), '2026-12-28T22:00:00.000Z');
  assert.equal(time.dateKeyFor(kiritimati, 'Pacific/Kiritimati'), '2026-12-29');
  assert.equal(time.formatTime(kiritimati, 'Pacific/Kiritimati'), '12:00');
  const nyWinter = time.localNoonMs(2026, 1, 15, 'America/New_York');
  const nyAfterDst = time.localNoonMs(2026, 3, 8, 'America/New_York');
  assert.equal(time.formatTime(nyWinter, 'America/New_York'), '12:00');
  assert.equal(time.formatTime(nyAfterDst, 'America/New_York'), '12:00');
  assert.equal(new Date(nyAfterDst).toISOString(), '2026-03-08T16:00:00.000Z');
});

test('date-key arithmetic and weekdays are independent of device timezone', () => {
  assert.equal(time.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(time.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(time.addDays('2026-01-01', -1), '2025-12-31');
  assert.equal(time.daysBetween('2026-12-29', '2026-12-31'), 2);
  assert.equal(time.daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.equal(time.weekdayIndex('2026-12-30'), 3);
  assert.equal(time.parseDateKey('2026-02-30'), null);
  assert.ok(time.supportedTimeZones().includes('Asia/Shanghai'));
});
