/* =========================================================
   色温白平衡助手 · 太阳位置与光影时段内核（浏览器 / Node 共用）
   ---------------------------------------------------------
   依据 NOAA Solar Calculator / Jean Meeus 太阳位置理论：
    - 核心 computeDay 只接收 UTC 瞬时（epochMs）与 WGS-84 经纬度，不接收时区参数；
     时区日历映射由可选入口 computeDayInZone 完成（依赖 time-core）。
   - 太阳高度角定义为「太阳几何中心高度角」；日出 / 日落按
     NOAA 标准上缘切地平线阈值 -0.833°（折射 + 视半径）。
   - -6°、-4°、+6° 是摄影惯例阈值（参考 PhotoPills 的蓝调 / 黄金定义），
     不是国家标准；其余角度同样按几何中心高度角解释。
   - 10 分钟采样 + 24 次二分求穿越时刻，结果四舍五入到分钟。
   - 太阳正午取太阳中心过当地子午线（时角为 0）的时刻，不取
     “太阳高度角最高”的时刻；纬度较高时两者可能相差数分钟乃至更久。
   - 本文件只做数值计算，不含任何可见中文文案（文案在 data.js）。
   ========================================================= */

(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.WBSolar = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  var DEG = Math.PI / 180;
  var RAD = 180 / Math.PI;
  var MS_PER_MINUTE = 60000;
  var SAMPLE_MS = 10 * MS_PER_MINUTE;
  var BISECT_STEPS = 24;
  var J1970 = 2440587.5;
  var J2000 = 2451545.0;

  var DEFAULT_RULES = {
    altitude: {
      sunriseAltitude: -0.833,
      angles: { blueStart: -6, blueEnd: -4, goldEnd: 6 },
      thresholds: {
        morningBlueStart: -6,
        morningBlueEnd: -4,
        morningGoldStart: -4,
        morningGoldEnd: 6,
        eveningGoldStart: 6,
        eveningGoldEnd: -4,
        eveningBlueStart: -4,
        eveningBlueEnd: -6
      }
    },
    clock: {
      sunriseAltitude: -0.833,
      offsetMinutes: 60
    }
  };

  var PERIOD_IDS = [
    'morning-blue',
    'morning-gold',
    'evening-gold',
    'evening-blue'
  ];

  var ANGLE_LIMITS = { min: -18, max: 18 };
  var CLOCK_LIMITS = { min: 15, max: 180 };

  function validNumber(value) {
    var num = Number(value);
    return Number.isFinite(num) ? num : null;
  }

  function normalizeAngles(angles, thresholds) {
    var blueStart = validNumber(angles && angles.blueStart);
    var blueEnd = validNumber(angles && angles.blueEnd);
    var goldEnd = validNumber(angles && angles.goldEnd);
    if (blueStart === null && thresholds) {
      blueStart = validNumber(thresholds.morningBlueStart);
    }
    if (blueEnd === null && thresholds) {
      blueEnd = validNumber(thresholds.morningBlueEnd);
    }
    if (goldEnd === null && thresholds) {
      goldEnd = validNumber(thresholds.morningGoldEnd);
    }
    var d = DEFAULT_RULES.altitude.angles;
    if (blueStart === null) blueStart = d.blueStart;
    if (blueEnd === null) blueEnd = d.blueEnd;
    if (goldEnd === null) goldEnd = d.goldEnd;
    var inRange = function (v) {
      return v >= ANGLE_LIMITS.min && v <= ANGLE_LIMITS.max;
    };
    if (
      !inRange(blueStart) || !inRange(blueEnd) || !inRange(goldEnd) ||
      !(blueStart < blueEnd && blueEnd < goldEnd)
    ) {
      blueStart = d.blueStart;
      blueEnd = d.blueEnd;
      goldEnd = d.goldEnd;
    }
    return {
      blueStart: blueStart,
      blueEnd: blueEnd,
      goldEnd: goldEnd,
      thresholds: {
        morningBlueStart: blueStart,
        morningBlueEnd: blueEnd,
        morningGoldStart: blueEnd,
        morningGoldEnd: goldEnd,
        eveningGoldStart: goldEnd,
        eveningGoldEnd: blueEnd,
        eveningBlueStart: blueEnd,
        eveningBlueEnd: blueStart
      }
    };
  }

  function normalizeRules(rules) {
    var input = rules || {};
    var alt = input.altitude || {};
    var clk = input.clock || {};
    var horizonAlt = validNumber(alt.sunriseAltitude);
    var horizonClk = validNumber(clk.sunriseAltitude);
    var offset = validNumber(clk.offsetMinutes);
    var angles = normalizeAngles(alt.angles, alt.thresholds);
    return {
      altitude: {
        sunriseAltitude: horizonAlt === null ? DEFAULT_RULES.altitude.sunriseAltitude : horizonAlt,
        angles: { blueStart: angles.blueStart, blueEnd: angles.blueEnd, goldEnd: angles.goldEnd },
        thresholds: angles.thresholds
      },
      clock: {
        sunriseAltitude: horizonClk === null ? DEFAULT_RULES.clock.sunriseAltitude : horizonClk,
        offsetMinutes:
          offset === null || offset < CLOCK_LIMITS.min || offset > CLOCK_LIMITS.max
            ? DEFAULT_RULES.clock.offsetMinutes
            : offset
      }
    };
  }

  function normalize360(deg) {
    var value = deg % 360;
    return value < 0 ? value + 360 : value;
  }

  function toJulianDay(epochMs) {
    return epochMs / 86400000 + J1970;
  }

  /* 太阳位置：返回几何中心高度角（度）、赤纬（度）、均时差（分钟）、时角（度） */
  function solarPosition(epochMs, lat, lng) {
    var jd = toJulianDay(epochMs);
    var T = (jd - J2000) / 36525.0;

    var L0 = normalize360(280.46646 + T * (36000.76983 + T * 0.0003032));
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var Mrad = M * DEG;

    var C =
      Math.sin(Mrad) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
      Math.sin(2 * Mrad) * (0.019993 - 0.000101 * T) +
      Math.sin(3 * Mrad) * 0.000289;
    var trueLong = L0 + C;
    var omega = 125.04 - 1934.136 * T;
    var lambda = trueLong - 0.00569 - 0.00478 * Math.sin(omega * DEG);

    var eps0 =
      23 +
      (26 +
        (21.448 - T * (46.8150 + T * (0.00059 - T * 0.001813))) / 60) /
        60;
    var eps = eps0 + 0.00256 * Math.cos(omega * DEG);
    var decl = Math.asin(Math.sin(eps * DEG) * Math.sin(lambda * DEG)) * RAD;

    var y = Math.tan((eps * DEG) / 2);
    y = y * y;
    var eqTime =
      4 *
      RAD *
      (y * Math.sin(2 * L0 * DEG) -
        2 * e * Math.sin(Mrad) +
        4 * e * e * Math.sin(2 * Mrad) * Math.cos(2 * Mrad) -
        0.5 * y * y * Math.sin(4 * L0 * DEG) -
        1.25 * e * e * Math.sin(2 * Mrad));

    /* UTC 瞬时直接代入 NOAA 真太阳时公式（等效于时区偏移 = 0）；
       本地时区只影响下面 dayBounds 的搜索窗口与结果的本地格式化。 */
    var utcMinutes =
      (((epochMs % 86400000) + 86400000) % 86400000) / MS_PER_MINUTE;
    var ha = normalize360((utcMinutes + eqTime + 4 * lng) / 4 - 180);
    if (ha > 180) ha -= 360;

    var latR = lat * DEG;
    var declR = decl * DEG;
    var cosZenith =
      Math.sin(latR) * Math.sin(declR) +
      Math.cos(latR) * Math.cos(declR) * Math.cos(ha * DEG);
    var altitude = Math.asin(Math.max(-1, Math.min(1, cosZenith))) * RAD;

    return {
      altitude: altitude,
      declination: decl,
      equationOfTime: eqTime,
      hourAngle: ha
    };
  }

  function solarAltitude(epochMs, lat, lng) {
    return solarPosition(epochMs, lat, lng).altitude;
  }

  /* 目标地点该日历日的「太阳日」窗口：以该经度的近似太阳正午为中心 ±12 小时。
     这样无论设备本地时区与所选经度相差多少，窗口内都恰好包含一次日出、
     一次正午与一次日落；显示时间仍一律使用设备本地时区。 */
  function dayBounds(year, month, day, lat, lng) {
    var base = Date.UTC(year, month - 1, day, 12, 0, 0, 0);
    var noonGuess = base;
    for (var i = 0; i < 3; i += 1) {
      var eqTime = solarPosition(noonGuess, lat, lng).equationOfTime;
      noonGuess = base - (eqTime + 4 * lng) * MS_PER_MINUTE;
    }
    var halfDay = 12 * 60 * MS_PER_MINUTE;
    return {
      startMs: noonGuess - halfDay,
      endMs: noonGuess + halfDay,
      noonGuessMs: noonGuess
    };
  }

  /* 求区间内高度角穿越 targetDeg 的所有时刻，二分至秒级。
     同时记录穿越方向（rising=true 为高度角上升，即清晨；false 为下降，即傍晚），
     使配对不受设备本地时区与经度的相对位置影响。 */
  function findCrossings(startMs, endMs, lat, lng, targetDeg) {
    var crossings = [];
    var prevMs = startMs;
    var prevDiff = solarAltitude(prevMs, lat, lng) - targetDeg;
    var ms = startMs + SAMPLE_MS;

    while (ms <= endMs + SAMPLE_MS) {
      var curMs = Math.min(ms, endMs);
      var curDiff = solarAltitude(curMs, lat, lng) - targetDeg;
      var rising = prevDiff < 0 && curDiff >= 0;
      var falling = prevDiff > 0 && curDiff <= 0;

      if (rising || falling) {
        var lo = prevMs;
        var hi = curMs;
        var loDiff = prevDiff;
        for (var i = 0; i < BISECT_STEPS; i += 1) {
          var mid = (lo + hi) / 2;
          var midDiff = solarAltitude(mid, lat, lng) - targetDeg;
          var sameSide = loDiff <= 0 ? midDiff <= 0 : midDiff >= 0;
          if (sameSide) {
            lo = mid;
            loDiff = midDiff;
          } else {
            hi = mid;
          }
        }
        crossings.push({ ms: (lo + hi) / 2, rising: rising });
      }

      prevMs = curMs;
      prevDiff = curDiff;
      if (curMs >= endMs) break;
      ms += SAMPLE_MS;
    }

    /* 相邻 5 分钟内的同向重复根只保留一个（阈值恰好落在采样点上） */
    return crossings.filter(function (value, index, list) {
      return (
        index === 0 ||
        value.rising !== list[index - 1].rising ||
        value.ms - list[index - 1].ms > 5 * MS_PER_MINUTE
      );
    });
  }

  /* 当日高度角极大值时刻（三分搜索，单峰）。只用于判断极昼 / 极夜
     与保留诊断值，不作为太阳正午。 */
  function solarAltitudePeak(startMs, endMs, lat, lng) {
    var lo = startMs;
    var hi = endMs;
    for (var i = 0; i < 60; i += 1) {
      var m1 = lo + (hi - lo) / 3;
      var m2 = hi - (hi - lo) / 3;
      if (solarAltitude(m1, lat, lng) < solarAltitude(m2, lat, lng)) {
        lo = m1;
      } else {
        hi = m2;
      }
    }
    return (lo + hi) / 2;
  }

  /* 太阳正午：太阳中心过当地子午线（时角由负转正，即中天）的时刻。
     NOAA 对 solar noon 的定义是太阳通过观测者子午线的时刻；
     它与“高度角最大的时刻”并不总相等（尤其在极区附近）。
     一个 24 小时窗口中通常有一次中天；若因窗口边界略微越过而出现两次，
     取向窗口中心最近的一次。 */
  function solarNoon(startMs, endMs, lat, lng) {
    var midpoint = (startMs + endMs) / 2;
    var best = null;
    var prevMs = startMs;
    var prevHa = solarPosition(prevMs, lat, lng).hourAngle;
    var ms = startMs + SAMPLE_MS;

    while (true) {
      var curMs = Math.min(ms, endMs);
      var curHa = solarPosition(curMs, lat, lng).hourAngle;
      if (prevHa < 0 && curHa >= 0) {
        var lo = prevMs;
        var hi = curMs;
        for (var i = 0; i < BISECT_STEPS; i += 1) {
          var mid = (lo + hi) / 2;
          if (solarPosition(mid, lat, lng).hourAngle < 0) lo = mid;
          else hi = mid;
        }
        var transit = (lo + hi) / 2;
        if (best === null || Math.abs(transit - midpoint) < Math.abs(best - midpoint)) {
          best = transit;
        }
      }
      prevMs = curMs;
      prevHa = curHa;
      if (curMs >= endMs) break;
      ms += SAMPLE_MS;
    }
    return best;
  }

  function roundToMinute(epochMs) {
    if (epochMs === null || epochMs === undefined || !Number.isFinite(epochMs)) {
      return null;
    }
    return Math.round(epochMs / MS_PER_MINUTE) * MS_PER_MINUTE;
  }

  function nearestBefore(list, pivot) {
    var best = null;
    for (var i = 0; i < list.length; i += 1) {
      if (list[i] <= pivot && (best === null || list[i] > best)) {
        best = list[i];
      }
    }
    return best;
  }

  function nearestAfter(list, pivot) {
    var best = null;
    for (var i = 0; i < list.length; i += 1) {
      if (list[i] >= pivot && (best === null || list[i] < best)) {
        best = list[i];
      }
    }
    return best;
  }

  /* 按上升/下降与正午前后筛选穿越点 */
  function pickCrossing(crossings, rising, beforeNoon, pivot) {
    var times = crossings
      .filter(function (item) {
        return item.rising === rising;
      })
      .map(function (item) {
        return item.ms;
      });
    return beforeNoon
      ? nearestBefore(times, pivot)
      : nearestAfter(times, pivot);
  }

  function makePeriod(id, startMs, endMs, meta) {
    var roundedStart = roundToMinute(startMs);
    var roundedEnd = roundToMinute(endMs);
    var valid =
      roundedStart !== null && roundedEnd !== null && roundedEnd > roundedStart;
    var result = {
      id: id,
      startMs: valid ? roundedStart : null,
      endMs: valid ? roundedEnd : null,
      durationMinutes: valid
        ? Math.round((roundedEnd - roundedStart) / MS_PER_MINUTE)
        : 0,
      available: valid,
      reason: valid ? null : 'no-crossing',
      meta: meta || null
    };
    return result;
  }

  /* 主入口：计算某本地日历日的日出 / 正午 / 日落与四个时段。
     options: { year, month, day, lat, lng, mode:'altitude'|'clock', rules }
     返回所有时刻为已按分钟取整的 UTC 毫秒瞬时，供调用方用本地 Date 格式化。 */
  function computeDay(options) {
    var opts = options || {};
    var year = Number(opts.year);
    var month = Number(opts.month);
    var day = Number(opts.day);
    var lat = Number(opts.lat);
    var lng = Number(opts.lng);
    var mode = opts.mode === 'clock' ? 'clock' : 'altitude';
    var normalized = normalizeRules(opts.rules);
    var rule = normalized[mode];
    var bounds = dayBounds(year, month, day, lat, lng);
    var noon = solarNoon(bounds.startMs, bounds.endMs, lat, lng);
    if (noon === null) noon = bounds.noonGuessMs;
    var altitudePeakMs = solarAltitudePeak(bounds.startMs, bounds.endMs, lat, lng);
    var maxAltitude = solarAltitude(altitudePeakMs, lat, lng);
    var noonAltitude = solarAltitude(noon, lat, lng);
    var horizon = Number(rule.sunriseAltitude);
    if (!Number.isFinite(horizon)) horizon = -0.833;

    var horizonCrossings = findCrossings(
      bounds.startMs,
      bounds.endMs,
      lat,
      lng,
      horizon
    );
    var dawn = pickCrossing(horizonCrossings, true, true, noon);
    var dusk = pickCrossing(horizonCrossings, false, false, noon);

    /* 极昼 / 极夜必须成对判断：只有日出、没有日落（或反之）通常意味着
       阈值恰好切过每日极值；分钟精度下不应显示一个孤立时刻。 */
    var oneSidedCrossing = (dawn === null) !== (dusk === null);
    if (oneSidedCrossing) {
      dawn = null;
      dusk = null;
    }
    var polarStatus = null;
    if (dawn === null && dusk === null && !oneSidedCrossing) {
      polarStatus = maxAltitude > horizon ? 'polar-day' : 'polar-night';
    }
    var sunrise = roundToMinute(dawn);
    var sunset = roundToMinute(dusk);

    var periods = [];
    if (mode === 'clock') {
      var offset = Number(rule.offsetMinutes);
      if (!Number.isFinite(offset)) offset = 60;
      var anchors = [dawn, dusk];
      var ranges = [
        [anchors[0] - offset * MS_PER_MINUTE, anchors[0]],
        [anchors[0], anchors[0] + offset * MS_PER_MINUTE],
        [anchors[1] - offset * MS_PER_MINUTE, anchors[1]],
        [anchors[1], anchors[1] + offset * MS_PER_MINUTE]
      ];
      PERIOD_IDS.forEach(function (id, index) {
        var range = ranges[index];
        var ok = dawn !== null && dusk !== null;
        periods.push(
          makePeriod(
            id,
            ok ? range[0] : null,
            ok ? range[1] : null,
            { offsetMinutes: offset, anchor: index < 2 ? 'sunrise' : 'sunset' }
          )
        );
        if (!ok) periods[index].reason = polarStatus || 'no-crossing';
      });
    } else {
      var t = rule.thresholds || DEFAULT_RULES.altitude.thresholds;
      var before = function (alt) {
        return pickCrossing(
          findCrossings(bounds.startMs, bounds.endMs, lat, lng, Number(alt)),
          true,
          true,
          noon
        );
      };
      var after = function (alt) {
        return pickCrossing(
          findCrossings(bounds.startMs, bounds.endMs, lat, lng, Number(alt)),
          false,
          false,
          noon
        );
      };

      var pairs = [
        [before(t.morningBlueStart), before(t.morningBlueEnd), [t.morningBlueStart, t.morningBlueEnd]],
        [before(t.morningGoldStart), before(t.morningGoldEnd), [t.morningGoldStart, t.morningGoldEnd]],
        [after(t.eveningGoldStart), after(t.eveningGoldEnd), [t.eveningGoldStart, t.eveningGoldEnd]],
        [after(t.eveningBlueStart), after(t.eveningBlueEnd), [t.eveningBlueStart, t.eveningBlueEnd]]
      ];
      PERIOD_IDS.forEach(function (id, index) {
        var pair = pairs[index];
        periods.push(
          makePeriod(id, pair[0], pair[1], {
            fromAltitude: pair[2][0],
            toAltitude: pair[2][1]
          })
        );
        if (!periods[index].available) {
          periods[index].reason = polarStatus || 'no-crossing';
        }
      });
    }

    return {
      mode: mode,
      dateKey:
        String(year) +
        '-' +
        String(month).padStart(2, '0') +
        '-' +
        String(day).padStart(2, '0'),
      startMs: bounds.startMs,
      endMs: bounds.endMs,
      sunriseMs: sunrise,
      sunsetMs: sunset,
      solarNoonMs: roundToMinute(noon),
      solarNoonAltitude: noonAltitude,
      solarMaxAltitude: maxAltitude,
      polarStatus: polarStatus,
      periods: periods
    };
  }

  function formatLocalTime(epochMs) {
    if (epochMs === null || epochMs === undefined || !Number.isFinite(epochMs)) {
      return '--:--';
    }
    var date = new Date(epochMs);
    return (
      String(date.getHours()).padStart(2, '0') +
      ':' +
      String(date.getMinutes()).padStart(2, '0')
    );
  }

  function getTimeCore() {
    if (root && root.WBTime) return root.WBTime;
    if (typeof require === 'function') {
      try {
        return require('./time-core.js');
      } catch (error) {
        return null;
      }
    }
    return null;
  }

  /* 按“拍摄地当地日历日 + IANA 时区”计算：
     先找该日当地正午，再选择太阳中天落在该当地日期的太阳日作为计算锚点。
     返回结果的 dateKey 是用户选择的拍摄地日期（而非经纬度换算出的锚点日期）。
     不改变 computeDay 的纯 UTC 接口，旧调用与测试保持兼容。 */
  function computeDayInZone(options) {
    var opts = options || {};
    var core = getTimeCore();
    if (!core || !core.isValidTimeZone(opts.timeZone)) return computeDay(opts);

    var year = Number(opts.year);
    var month = Number(opts.month);
    var day = Number(opts.day);
    var localKey =
      String(year).padStart(4, '0') +
      '-' +
      String(month).padStart(2, '0') +
      '-' +
      String(day).padStart(2, '0');
    if (!core.parseDateKey(localKey)) return computeDay(opts);

    var localNoon = core.localNoonMs(year, month, day, opts.timeZone);
    var chosen = null;
    for (var shift = -1; shift <= 1; shift += 1) {
      var anchorKey = core.addDays(localKey, shift);
      var anchor = core.parseDateKey(anchorKey);
      if (!anchor) continue;
      var candidate = computeDay(
        Object.assign({}, opts, { year: anchor.year, month: anchor.month, day: anchor.day })
      );
      var distance = Math.abs(candidate.solarNoonMs - localNoon);
      if (
        chosen === null ||
        distance < chosen.distance ||
        core.dateKeyFor(candidate.solarNoonMs, opts.timeZone) === localKey
      ) {
        chosen = { result: candidate, anchorKey: anchorKey, distance: distance };
      }
      if (core.dateKeyFor(candidate.solarNoonMs, opts.timeZone) === localKey) break;
    }
    if (!chosen) return computeDay(opts);
    chosen.result.dateKey = localKey;
    chosen.result.localTimeZone = opts.timeZone;
    chosen.result.solarAnchorDateKey = chosen.anchorKey;
    return chosen.result;
  }

  /* GCJ-02 (Mars) <-> WGS-84 approximate conversion, iterative inverse (< 1 m).
     Mainland China official map tiles use GCJ-02; GPS and solar math use WGS-84. */
  function outOfChina(lat, lng) {
    return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
  }

  function transformLat(x, y) {
    var ret =
      -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y +
      0.2 * Math.sqrt(Math.abs(x));
    ret += ((20.0 * Math.sin(6.0 * x * DEG) + 20.0 * Math.sin(2.0 * x * DEG)) * 2.0) / 3.0;
    ret += ((20.0 * Math.sin(y * DEG) + 40.0 * Math.sin((y / 3.0) * DEG)) * 2.0) / 3.0;
    ret += ((160.0 * Math.sin((y / 12.0) * DEG) + 320 * Math.sin((y * Math.PI) / 30.0)) * 2.0) / 3.0;
    return ret;
  }

  function transformLng(x, y) {
    var ret =
      300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y +
      0.1 * Math.sqrt(Math.abs(x));
    ret += ((20.0 * Math.sin(6.0 * x * DEG) + 20.0 * Math.sin(2.0 * x * DEG)) * 2.0) / 3.0;
    ret += ((20.0 * Math.sin(x * DEG) + 40.0 * Math.sin((x / 3.0) * DEG)) * 2.0) / 3.0;
    ret += ((150.0 * Math.sin((x / 12.0) * DEG) + 300.0 * Math.sin((x / 30.0) * DEG)) * 2.0) / 3.0;
    return ret;
  }

  var A = 6378245.0;
  var EE = 0.00669342162296594323;

  function wgs84ToGcj02(lat, lng) {
    if (outOfChina(lat, lng)) return { lat: lat, lng: lng };
    var dLat = transformLat(lng - 105.0, lat - 35.0);
    var dLng = transformLng(lng - 105.0, lat - 35.0);
    var radLat = lat * DEG;
    var magic = Math.sin(radLat);
    magic = 1 - EE * magic * magic;
    var sqrtMagic = Math.sqrt(magic);
    dLat = (dLat * 180.0) / (((A * (1 - EE)) / (magic * sqrtMagic)) * Math.PI);
    dLng = (dLng * 180.0) / ((A / sqrtMagic) * Math.cos(radLat) * Math.PI);
    return { lat: lat + dLat, lng: lng + dLng };
  }

  function gcj02ToWgs84(lat, lng) {
    if (outOfChina(lat, lng)) return { lat: lat, lng: lng };
    var wgsLat = lat;
    var wgsLng = lng;
    for (var i = 0; i < 6; i += 1) {
      var projected = wgs84ToGcj02(wgsLat, wgsLng);
      wgsLat -= projected.lat - lat;
      wgsLng -= projected.lng - lng;
    }
    return { lat: wgsLat, lng: wgsLng };
  }

  /* BD-09 (Baidu) <-> GCJ-02, standard approximate formulas */
  var BD_PI = (3000.0 * DEG) / 180.0;

  function gcj02ToBd09(lat, lng) {
    var x = lng;
    var y = lat;
    var z = Math.sqrt(x * x + y * y) + 0.00002 * Math.sin(y * BD_PI);
    var theta = Math.atan2(y, x) + 0.000003 * Math.cos(x * BD_PI);
    return {
      lat: z * Math.sin(theta) + 0.006,
      lng: z * Math.cos(theta) + 0.0065
    };
  }

  function bd09ToGcj02(lat, lng) {
    var x = lng - 0.0065;
    var y = lat - 0.006;
    var z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * BD_PI);
    var theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * BD_PI);
    return { lat: z * Math.sin(theta), lng: z * Math.cos(theta) };
  }

  /* Provider map coordinate <-> WGS-84 (CGCS2000 ~= WGS-84 for Tianditu).
     amap/tmap: GCJ-02; baidu: BD-09; tianditu: WGS-84. */
  function mapToWgs84(provider, lat, lng) {
    var p = String(provider || 'amap');
    if (p === 'baidu') {
      var gcj = bd09ToGcj02(lat, lng);
      return gcj02ToWgs84(gcj.lat, gcj.lng);
    }
    if (p === 'tianditu' || p === 'wgs84') return { lat: lat, lng: lng };
    return gcj02ToWgs84(lat, lng);
  }

  function wgs84ToMap(provider, lat, lng) {
    var p = String(provider || 'amap');
    var gcj = wgs84ToGcj02(lat, lng);
    if (p === 'baidu') return gcj02ToBd09(gcj.lat, gcj.lng);
    if (p === 'tianditu' || p === 'wgs84') return { lat: lat, lng: lng };
    return gcj;
  }

  /* 实时状态：仅根据时刻返回结构化数据，中文文案由 light.js 按 data.js 组装 */
  function describeStatus(nowMs, dayResult, todayKey, nowDateKey) {
    var date = new Date(nowMs);
    var key =
      nowDateKey ||
      date.getFullYear() +
        '-' +
        String(date.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(date.getDate()).padStart(2, '0');

    if (!dayResult || key !== todayKey || dayResult.dateKey !== key) {
      return { kind: 'other-day' };
    }

    var anyAvailable = false;
    for (var i = 0; i < dayResult.periods.length; i += 1) {
      if (dayResult.periods[i].available) {
        anyAvailable = true;
        break;
      }
    }
    if (!anyAvailable) {
      return { kind: 'none' };
    }

    var active = null;
    var next = null;
    for (var i = 0; i < dayResult.periods.length; i += 1) {
      var period = dayResult.periods[i];
      if (!period.available || period.startMs === null) continue;
      if (nowMs >= period.startMs && nowMs < period.endMs) {
        active = period;
        break;
      }
    }
    for (var j = 0; j < dayResult.periods.length; j += 1) {
      var item = dayResult.periods[j];
      if (item.available && item.startMs !== null && item.startMs > nowMs) {
        next = item;
        break;
      }
    }

    if (active) {
      return {
        kind: 'in',
        periodId: active.id,
        remainingMs: active.endMs - nowMs
      };
    }
    if (next) {
      return {
        kind: 'next',
        periodId: next.id,
        untilMs: next.startMs - nowMs
      };
    }
    return { kind: 'done' };
  }

  return {
    solarPosition: solarPosition,
    solarAltitude: solarAltitude,
    dayBounds: dayBounds,
    findCrossings: findCrossings,
    solarNoon: solarNoon,
    computeDay: computeDay,
    computeDayInZone: computeDayInZone,
    formatLocalTime: formatLocalTime,
    wgs84ToGcj02: wgs84ToGcj02,
    gcj02ToWgs84: gcj02ToWgs84,
    gcj02ToBd09: gcj02ToBd09,
    bd09ToGcj02: bd09ToGcj02,
    mapToWgs84: mapToWgs84,
    wgs84ToMap: wgs84ToMap,
    describeStatus: describeStatus,
    normalizeRules: normalizeRules,
    DEFAULT_RULES: DEFAULT_RULES,
    ANGLE_LIMITS: ANGLE_LIMITS,
    CLOCK_LIMITS: CLOCK_LIMITS,
    PERIOD_IDS: PERIOD_IDS
  };
});
