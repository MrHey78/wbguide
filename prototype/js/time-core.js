/* =========================================================
   色温白平衡助手 · 拍摄地时区内核（浏览器 / Node 共用）
   ---------------------------------------------------------
   - 经纬度 → IANA 时区：使用本地打包的 tz-lookup 6.1.25（CC0-1.0）。
     它是近似边界查询，靠近时区边界的偏远地区可能不准，界面可手动覆盖。
   - 日期时间显示：Intl.DateTimeFormat 的 IANA 时区与当前规则（含夏令时）。
   - 不依赖设备本地时区做拍摄地时间转换；设备时区只作为无法指定时区的兜底。
   - 只做数值 / 日历计算，不含中文 UI 文案。
   ========================================================= */

(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.WBTime = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  var DAY_MS = 86400000;
  var partFormatters = {};

  function normalizedZone(timeZone) {
    var zone = String(timeZone || '').trim();
    return zone || null;
  }

  function formatParts(epochMs, timeZone) {
    var zone = normalizedZone(timeZone);
    if (!zone || !Number.isFinite(Number(epochMs))) return null;
    var formatter = partFormatters[zone];
    if (!formatter) {
      try {
        formatter = new Intl.DateTimeFormat('en-US', {
          timeZone: zone,
          calendar: 'gregory',
          numberingSystem: 'latn',
          hourCycle: 'h23',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
      } catch (error) {
        return null;
      }
      partFormatters[zone] = formatter;
    }
    var values = {};
    formatter.formatToParts(new Date(Number(epochMs))).forEach(function (part) {
      if (part.type !== 'literal') values[part.type] = part.value;
    });
    var hour = Number(values.hour);
    return {
      year: Number(values.year),
      month: Number(values.month),
      day: Number(values.day),
      hour: hour === 24 ? 0 : hour,
      minute: Number(values.minute),
      second: Number(values.second)
    };
  }

  function isValidTimeZone(timeZone) {
    var zone = normalizedZone(timeZone);
    if (!zone) return false;
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: zone });
      return true;
    } catch (error) {
      return false;
    }
  }

  function deviceTimeZone() {
    try {
      var zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return isValidTimeZone(zone) ? zone : 'Etc/UTC';
    } catch (error) {
      return 'Etc/UTC';
    }
  }

  function lookupTimeZone(lat, lng) {
    var latitude = Number(lat);
    var longitude = Number(lng);
    if (
      !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180
    ) {
      return null;
    }
    var lookup = root && typeof root.tzlookup === 'function' ? root.tzlookup : null;
    if (!lookup && typeof require === 'function') {
      try {
        lookup = require('./tz-lookup.js');
      } catch (error) {
        lookup = null;
      }
    }
    if (typeof lookup !== 'function') return null;
    try {
      var zone = lookup(latitude, longitude);
      return isValidTimeZone(zone) ? zone : null;
    } catch (error) {
      return null;
    }
  }

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function pad4(value) {
    return String(value).padStart(4, '0');
  }

  function dateKeyFor(epochMs, timeZone) {
    var parts = formatParts(epochMs, timeZone);
    if (!parts) return null;
    return pad4(parts.year) + '-' + pad2(parts.month) + '-' + pad2(parts.day);
  }

  function todayKey(timeZone, nowMs) {
    return dateKeyFor(nowMs === undefined ? Date.now() : nowMs, timeZone);
  }

  function formatTime(epochMs, timeZone) {
    var parts = formatParts(epochMs, timeZone);
    if (!parts) return '--:--';
    return pad2(parts.hour) + ':' + pad2(parts.minute);
  }

  function parseDateKey(dateKey) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || ''));
    if (!match) return null;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    var date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() + 1 !== month ||
      date.getUTCDate() !== day
    ) {
      return null;
    }
    return { year: year, month: month, day: day };
  }

  function formatDateKey(year, month, day) {
    return pad4(year) + '-' + pad2(month) + '-' + pad2(day);
  }

  function addDays(dateKey, offsetDays) {
    var parsed = parseDateKey(dateKey);
    if (!parsed) return null;
    var date = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + Number(offsetDays || 0)));
    return formatDateKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  }

  function daysBetween(fromKey, toKey) {
    var from = parseDateKey(fromKey);
    var to = parseDateKey(toKey);
    if (!from || !to) return null;
    return Math.round(
      (Date.UTC(to.year, to.month - 1, to.day) - Date.UTC(from.year, from.month - 1, from.day)) / DAY_MS
    );
  }

  function weekdayIndex(dateKey) {
    var parsed = parseDateKey(dateKey);
    if (!parsed) return null;
    return new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
  }

  /* 把“拍摄地当地某日的 12:00”转换为 UTC 瞬时。当地正午在现实中总是存在；
     迭代用该时刻的 Intl 偏移校正，能处理夏令时（包括跨 DST 日期）。 */
  function localNoonMs(year, month, day, timeZone) {
    var zone = isValidTimeZone(timeZone) ? timeZone : deviceTimeZone();
    var target = Date.UTC(year, month - 1, day, 12, 0, 0, 0);
    var guess = target;
    for (var i = 0; i < 6; i += 1) {
      var parts = formatParts(guess, zone);
      if (!parts) return target;
      var asIfUtc = Date.UTC(
        parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second, 0
      );
      var next = target - (asIfUtc - guess);
      if (Math.abs(next - guess) < 1000) return next;
      guess = next;
    }
    return guess;
  }

  function supportedTimeZones() {
    try {
      if (typeof Intl.supportedValuesOf === 'function') {
        var zones = Intl.supportedValuesOf('timeZone');
        if (Array.isArray(zones) && zones.length) return zones.slice();
      }
    } catch (error) {
      /* fall through */
    }
    return [deviceTimeZone(), 'UTC', 'Asia/Shanghai', 'Asia/Hong_Kong', 'Asia/Tokyo', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Australia/Sydney'];
  }

  return {
    formatParts: formatParts,
    isValidTimeZone: isValidTimeZone,
    deviceTimeZone: deviceTimeZone,
    lookupTimeZone: lookupTimeZone,
    dateKeyFor: dateKeyFor,
    todayKey: todayKey,
    formatTime: formatTime,
    parseDateKey: parseDateKey,
    addDays: addDays,
    daysBetween: daysBetween,
    weekdayIndex: weekdayIndex,
    localNoonMs: localNoonMs,
    supportedTimeZones: supportedTimeZones
  };
});
