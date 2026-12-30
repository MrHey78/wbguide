/* =========================================================
   色温白平衡助手 · 光影时刻（黄金 / 蓝调）页交互层
   ---------------------------------------------------------
   全部可见文案与阈值参数来自 js/data.js 的 window.APP_CONFIG；
   太阳位置与时区计算见 js/solar-core.js / js/time-core.js，地图选点见 js/light-map.js。
   ========================================================= */

(function () {
  'use strict';

  var CONFIG = window.APP_CONFIG;
  var SOLAR = window.WBSolar;
  var TCORE = window.WBTime;
  var WB = window.WBGuide;
  var CITY = window.WBCity;
  if (!CONFIG || !SOLAR || !TCORE || !CONFIG.light || !CONFIG.ui || !CONFIG.ui.light) {
    return;
  }

  var LIGHT = CONFIG.light;
  var MAP = LIGHT.map || {};
  var UI = CONFIG.ui.light;
  var PROVIDERS = MAP.providers || [];
  var PERIOD_NAMES = UI.periodNames || {};
  var MESSAGES = UI.messages || {};
  var STORE_KEY = LIGHT.storageKey || 'wb-guide-light-v1';
  var KEY_STORE = MAP.keyStorageKey || 'wb-guide-light-map-key-v1';
  var ROOT = document.getElementById('lightPanel');
  if (!ROOT) return;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[character];
    });
  }

  var toast = WB && typeof WB.showToast === 'function'
    ? WB.showToast
    : function () {};
  var format = WB && typeof WB.formatTemplate === 'function'
    ? WB.formatTemplate
    : function (tpl, values) {
        return String(tpl || '').replace(/\{(\w+)\}/g, function (match, key) {
          return values && values[key] !== undefined ? String(values[key]) : match;
        });
      };

  function todayKey() {
    return TCORE.todayKey(state.timeZone);
  }

  function shiftDateKey(dateKey, offsetDays) {
    return TCORE.addDays(dateKey, offsetDays);
  }

  function parseDateKey(dateKey) {
    return TCORE.parseDateKey(dateKey);
  }

  function formatLocalDate(dateKey) {
    var parts = TCORE.parseDateKey(dateKey);
    if (!parts) return '';
    var weekday = TCORE.weekdayIndex(dateKey);
    return (
      parts.year +
      UI.dateYear +
      parts.month +
      UI.dateMonth +
      parts.day +
      UI.dateDay +
      String(UI.weekdays || '')[weekday]
    );
  }

  function dayOffsetFor(epochMs) {
    var key = TCORE.dateKeyFor(epochMs, state.timeZone);
    return TCORE.daysBetween(state.dateKey, key) || 0;
  }

  function timeMarkup(epochMs) {
    var offset = dayOffsetFor(epochMs);
    var sign = offset > 0 ? '+' : '−';
    return (
      escapeHtml(TCORE.formatTime(epochMs, state.timeZone)) +
      (offset
        ? '<sup class="lt-day-offset">' + sign + Math.abs(offset) + '</sup>'
        : '')
    );
  }

  function plainTime(epochMs) {
    var offset = dayOffsetFor(epochMs);
    return (
      TCORE.formatTime(epochMs, state.timeZone) +
      (offset ? ' ' + (offset > 0 ? '+' : '−') + Math.abs(offset) : '')
    );
  }

  function formatDuration(ms) {
    var totalMinutes = Math.max(0, Math.ceil(ms / 60000));
    var hours = Math.floor(totalMinutes / 60);
    var minutes = totalMinutes % 60;
    if (hours > 0 && minutes > 0) {
      return format(UI.durationHoursMinutes, { hours: hours, minutes: minutes });
    }
    if (hours > 0) return format(UI.durationHours, { hours: hours });
    if (minutes > 0) return format(UI.durationMinutes, { minutes: minutes });
    return UI.durationLessThanMinute;
  }

  function windowText(minutes) {
    if (Number(minutes) % 60 === 0) {
      return format(UI.durationHours, { hours: Number(minutes) / 60 });
    }
    return format(UI.durationMinutes, { minutes: minutes });
  }

  function clockShort(minutes) {
    if (Number(minutes) % 60 === 0) {
      return format(UI.ruleClockHourShort, { hours: Number(minutes) / 60 });
    }
    return format(UI.ruleClockMinuteShort, { minutes: minutes });
  }

  function validCoord(lat, lng) {
    return (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    );
  }

  function coordText(lat, lng) {
    return (
      Math.abs(lat).toFixed(4) +
      '°' +
      (lat >= 0 ? 'N' : 'S') +
      ', ' +
      Math.abs(lng).toFixed(4) +
      '°' +
      (lng >= 0 ? 'E' : 'W')
    );
  }

  function loadSaved() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var data = raw ? JSON.parse(raw) : null;
      return data && typeof data === 'object' ? data : null;
    } catch (error) {
      return null;
    }
  }

  var saved = loadSaved();
  var defaultPlace = LIGHT.defaultLocation || { name: '', lat: 31.204, lng: 121.601 };
  var initLat = saved && Number.isFinite(Number(saved.lat)) ? Number(saved.lat) : Number(defaultPlace.lat);
  var initLng = saved && Number.isFinite(Number(saved.lng)) ? Number(saved.lng) : Number(defaultPlace.lng);
  var validInit = validCoord(initLat, initLng);
  var defaultRules = SOLAR.normalizeRules(LIGHT.rules);
  var savedRules = saved && saved.rules ? SOLAR.normalizeRules(saved.rules) : defaultRules;
  var initLatZone = validInit ? initLat : Number(defaultPlace.lat);
  var initLngZone = validInit ? initLng : Number(defaultPlace.lng);
  var initAutoZone =
    TCORE.lookupTimeZone(initLatZone, initLngZone) || TCORE.deviceTimeZone();
  var initManualZone =
    saved && typeof saved.timeZoneManual === 'string' &&
    TCORE.isValidTimeZone(saved.timeZoneManual)
      ? saved.timeZoneManual
      : '';

  var state = {
    lat: initLatZone,
    lng: initLngZone,
    name: saved && typeof saved.name === 'string' && saved.name
      ? saved.name
      : (defaultPlace.name || UI.locationManual),
    dateKey: '',
    dateFollowsToday: true,
    autoTimeZone: initAutoZone,
    timeZoneManual: initManualZone,
    timeZone: initManualZone || initAutoZone,
    mapSetupOpen: false,
    autoLocated: false,
    mapReady: false,
    mapError: false,
    provider: MAP.defaultProvider || (PROVIDERS[0] && PROVIDERS[0].id) || 'amap',
    angles: savedRules.altitude.angles,
    offsetMinutes: savedRules.clock.offsetMinutes
  };
  state.dateKey = todayKey();

  function saveState() {
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({
          lat: state.lat,
          lng: state.lng,
          name: state.name,
          timeZoneManual: state.timeZoneManual,
          rules: {
            altitude: { angles: state.angles },
            clock: { offsetMinutes: state.offsetMinutes }
          }
        })
      );
    } catch (error) {
      /* 本地文件环境下 localStorage 可能不可用，忽略即可 */
    }
  }

  function activeRules() {
    return SOLAR.normalizeRules({
      altitude: {
        sunriseAltitude: defaultRules.altitude.sunriseAltitude,
        angles: state.angles
      },
      clock: {
        sunriseAltitude: defaultRules.clock.sunriseAltitude,
        offsetMinutes: state.offsetMinutes
      }
    });
  }

  function providerInfo(id) {
    for (var i = 0; i < PROVIDERS.length; i += 1) {
      if (PROVIDERS[i].id === id) return PROVIDERS[i];
    }
    return PROVIDERS[0] || { id: 'amap', name: '地图', hint: UI.mapProviderHintFallback };
  }

  /* ---------------- 静态骨架（文案全部取自 data.js） ---------------- */

  ROOT.innerHTML =
    '<section class="lt-status" id="ltStatus" aria-live="polite">' +
      '<div class="lt-status-top">' +
        '<span class="lt-kicker">' + escapeHtml(UI.statusKicker) + '</span>' +
        '<span class="lt-status-badge">' + escapeHtml(UI.statusLocalBadge) + '</span>' +
      '</div>' +
      '<div class="lt-status-main" id="ltStatusMain"></div>' +
      '<div class="lt-status-sub" id="ltStatusSub"></div>' +
      '<div class="lt-status-foot">' +
        '<span class="lt-status-clock" id="ltStatusPlace"></span>' +
        '<button type="button" class="lt-status-today" id="ltStatusToday" hidden>' +
          escapeHtml(UI.statusOtherDayAction) +
        '</button>' +
        '<span class="lt-status-clock" id="ltStatusClock"></span>' +
      '</div>' +
    '</section>' +

    '<section class="lt-card" aria-label="' + escapeHtml(UI.locateTitle) + '">' +
      '<div class="lt-card-head">' +
        '<span class="lt-kicker">' + escapeHtml(UI.locateKicker) + '</span>' +
      '</div>' +
      '<div class="lt-place-row">' +
        '<div class="lt-place-copy">' +
          '<div class="lt-place-name" id="ltPlaceName"></div>' +
          '<div class="lt-place-coord" id="ltPlaceCoord"></div>' +
        '</div>' +
        '<div class="lt-place-actions">' +
          '<button type="button" class="lt-btn" id="ltLocateBtn">' +
            escapeHtml(UI.btnLocate) +
          '</button>' +
          '<button type="button" class="lt-btn" id="ltMapSetupBtn" aria-expanded="false" aria-controls="ltMapSettings">' +
            escapeHtml(UI.btnMapSetup) +
          '</button>' +
        '</div>' +
      '</div>' +
      '<p class="lt-map-status" id="ltMapStatus"></p>' +
      '<div class="lt-map-wrap" id="ltMapWrap" hidden>' +
        '<div class="lt-map" id="ltMap"></div>' +
        '<div class="lt-map-pin" aria-hidden="true"></div>' +
        '<div class="lt-map-tip">' + escapeHtml(UI.mapTip) + '</div>' +
      '</div>' +
      '<div class="lt-map-settings" id="ltMapSettings" hidden>' +
        '<div class="lt-map-settings-title">' + escapeHtml(UI.mapSetupTitle) + '</div>' +
        '<p class="lt-map-settings-hint">' + escapeHtml(UI.mapSetupHint) + '</p>' +
        '<div class="lt-field lt-provider-field">' +
          '<label for="ltMapProvider">' + escapeHtml(UI.mapProviderLabel) + '</label>' +
          '<select id="ltMapProvider">' +
            PROVIDERS.map(function (item) {
              return '<option value="' + escapeHtml(item.id) + '">' + escapeHtml(item.name) + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<p class="lt-map-provider-hint" id="ltProviderHint"></p>' +
        '<div class="lt-coord-fields">' +
          '<div class="lt-field">' +
            '<label for="ltMapKey" id="ltMapKeyLabel"></label>' +
            '<input id="ltMapKey" type="text" autocomplete="off" spellcheck="false">' +
          '</div>' +
          '<div class="lt-field" id="ltMapCodeField">' +
            '<label for="ltMapCode" id="ltMapCodeLabel"></label>' +
            '<input id="ltMapCode" type="text" autocomplete="off" spellcheck="false">' +
          '</div>' +
        '</div>' +
        '<div class="lt-map-actions">' +
          '<button type="button" class="lt-disable-map" id="ltDisableMap">' + escapeHtml(UI.btnDisableMap) + '</button>' +
          '<button type="button" class="lt-enable-map" id="ltEnableMap">' + escapeHtml(UI.btnEnableMap) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="lt-coord-panel" id="ltCoordPanel">' +
        '<div class="lt-coord-fields">' +
          '<div class="lt-field">' +
            '<label for="ltLatInput">' + escapeHtml(UI.latLabel) + '</label>' +
            '<input id="ltLatInput" type="number" step="0.0001" min="-90" max="90" inputmode="decimal" placeholder="' + escapeHtml(UI.latPlaceholder) + '">' +
          '</div>' +
          '<div class="lt-field">' +
            '<label for="ltLngInput">' + escapeHtml(UI.lngLabel) + '</label>' +
            '<input id="ltLngInput" type="number" step="0.0001" min="-180" max="180" inputmode="decimal" placeholder="' + escapeHtml(UI.lngPlaceholder) + '">' +
          '</div>' +
        '</div>' +
        '<button type="button" class="lt-apply-coord" id="ltApplyCoord">' +
          escapeHtml(UI.btnApplyCoord) +
        '</button>' +
      '</div>' +
      '<div class="lt-zone-panel">' +
        '<div class="lt-field lt-zone-field">' +
          '<label for="ltTimeZone">' + escapeHtml(UI.timeZoneLabel) + '</label>' +
          '<select id="ltTimeZone"></select>' +
        '</div>' +
        '<p class="lt-zone-hint" id="ltZoneHint"></p>' +
      '</div>' +
    '</section>' +

    '<section class="lt-card" aria-label="' + escapeHtml(UI.periodsTitle) + '">' +
      '<div class="lt-card-head">' +
        '<h2 class="lt-card-title">' + escapeHtml(UI.periodsTitle) + '</h2>' +
        '<span class="lt-card-meta">' + escapeHtml(UI.periodsMeta) + '</span>' +
      '</div>' +
      '<div class="lt-date-row">' +
        '<div class="lt-date-nav">' +
          '<button type="button" class="lt-icon-btn" id="ltPrevDay" aria-label="' + escapeHtml(UI.btnPrevDay) + '">‹</button>' +
          '<button type="button" class="lt-icon-btn" id="ltNextDay" aria-label="' + escapeHtml(UI.btnNextDay) + '">›</button>' +
        '</div>' +
        '<input class="lt-date-input" id="ltDateInput" type="date" aria-label="' + escapeHtml(UI.dateLabel) + '">' +
        '<button type="button" class="lt-today-btn" id="ltTodayBtn">' + escapeHtml(UI.btnToday) + '</button>' +
      '</div>' +
      '<div class="lt-date-weekday" id="ltDateWeekday"></div>' +
      '<details class="lt-custom" id="ltCustomRules">' +
        '<summary class="lt-custom-summary" id="ltCustomSummary"></summary>' +
        '<div class="lt-custom-body">' +
          '<p class="lt-custom-hint">' + escapeHtml(UI.customHint) + '</p>' +
          '<div class="lt-angle-grid">' +
            '<div class="lt-field">' +
              '<label for="ltBlueStart">' + escapeHtml(UI.blueStartLabel) + '</label>' +
              '<input id="ltBlueStart" type="number" inputmode="decimal">' +
            '</div>' +
            '<div class="lt-field">' +
              '<label for="ltBlueEnd">' + escapeHtml(UI.blueEndLabel) + '</label>' +
              '<input id="ltBlueEnd" type="number" inputmode="decimal">' +
            '</div>' +
            '<div class="lt-field">' +
              '<label for="ltGoldEnd">' + escapeHtml(UI.goldEndLabel) + '</label>' +
              '<input id="ltGoldEnd" type="number" inputmode="decimal">' +
            '</div>' +
            '<div class="lt-field">' +
              '<label for="ltClockOffset">' + escapeHtml(UI.clockOffsetLabel) + '</label>' +
              '<input id="ltClockOffset" type="number" inputmode="numeric">' +
            '</div>' +
          '</div>' +
          '<div class="lt-custom-actions">' +
            '<button type="button" class="lt-rule-reset" id="ltResetRules">' + escapeHtml(UI.btnResetRules) + '</button>' +
            '<button type="button" class="lt-rule-apply" id="ltApplyRules">' + escapeHtml(UI.btnApplyRules) + '</button>' +
          '</div>' +
        '</div>' +
      '</details>' +
      '<div class="lt-periods" id="ltPeriods"></div>' +
    '</section>' +

    '<section class="lt-card" aria-label="' + escapeHtml(UI.sunTitle) + '">' +
      '<div class="lt-card-head">' +
        '<h2 class="lt-card-title">' + escapeHtml(UI.sunTitle) + '</h2>' +
      '</div>' +
      '<div class="lt-sun-grid" id="ltSunGrid"></div>' +
    '</section>' +

    '<details class="lt-note" id="ltNote">' +
      '<summary class="lt-note-summary">' + escapeHtml(UI.noteSummary) + '</summary>' +
        '<div class="lt-note-body">' +
          '<p id="ltNoteAltitude"></p>' +
          '<p id="ltNoteStandards"></p>' +
          '<p id="ltNoteClock"></p>' +
          '<p id="ltNoteCommon"></p>' +
          '<div class="lt-note-sources">' +
            '<div class="lt-note-sources-title" id="ltNoteSourcesTitle"></div>' +
            '<ul id="ltNoteSources"></ul>' +
          '</div>' +
        '</div>' +
      '</details>';

  var $ = function (id) {
    return document.getElementById(id);
  };

  var els = {
    status: $('ltStatus'),
    statusMain: $('ltStatusMain'),
    statusSub: $('ltStatusSub'),
    statusPlace: $('ltStatusPlace'),
    statusClock: $('ltStatusClock'),
    statusToday: $('ltStatusToday'),
    placeName: $('ltPlaceName'),
    placeCoord: $('ltPlaceCoord'),
    locateBtn: $('ltLocateBtn'),
    mapSetupBtn: $('ltMapSetupBtn'),
    mapStatus: $('ltMapStatus'),
    mapWrap: $('ltMapWrap'),
    map: $('ltMap'),
    mapSettings: $('ltMapSettings'),
    mapProvider: $('ltMapProvider'),
    providerHint: $('ltProviderHint'),
    mapKeyLabel: $('ltMapKeyLabel'),
    mapKey: $('ltMapKey'),
    mapCodeField: $('ltMapCodeField'),
    mapCodeLabel: $('ltMapCodeLabel'),
    mapCode: $('ltMapCode'),
    enableMap: $('ltEnableMap'),
    disableMap: $('ltDisableMap'),
    coordPanel: $('ltCoordPanel'),
    latInput: $('ltLatInput'),
    lngInput: $('ltLngInput'),
    applyCoord: $('ltApplyCoord'),
    timeZone: $('ltTimeZone'),
    zoneHint: $('ltZoneHint'),
    prevDay: $('ltPrevDay'),
    nextDay: $('ltNextDay'),
    dateInput: $('ltDateInput'),
    todayBtn: $('ltTodayBtn'),
    dateWeekday: $('ltDateWeekday'),
    customRules: $('ltCustomRules'),
    customSummary: $('ltCustomSummary'),
    blueStart: $('ltBlueStart'),
    blueEnd: $('ltBlueEnd'),
    goldEnd: $('ltGoldEnd'),
    clockOffset: $('ltClockOffset'),
    applyRules: $('ltApplyRules'),
    resetRules: $('ltResetRules'),
    periods: $('ltPeriods'),
    sunGrid: $('ltSunGrid'),
    noteAltitude: $('ltNoteAltitude'),
    noteStandards: $('ltNoteStandards'),
    noteClock: $('ltNoteClock'),
    noteCommon: $('ltNoteCommon'),
    noteSourcesTitle: $('ltNoteSourcesTitle'),
    noteSources: $('ltNoteSources')
  };

  var altDay = null;
  var previousAltDay = null;
  var statusTimer = null;

  function computeBoth(dateKey) {
    var parsed = parseDateKey(dateKey || state.dateKey);
    if (!parsed) return null;
    var rules = activeRules();
    var base = {
      year: parsed.year,
      month: parsed.month,
      day: parsed.day,
      lat: state.lat,
      lng: state.lng,
      timeZone: state.timeZone,
      rules: rules
    };
    return {
      altitude: SOLAR.computeDayInZone(Object.assign({}, base, { mode: 'altitude' })),
      clock: SOLAR.computeDayInZone(Object.assign({}, base, { mode: 'clock' }))
    };
  }

  function periodClass(id) {
    return id.indexOf('blue') >= 0 ? 'is-blue' : 'is-gold';
  }

  function clockDetail(id, meta) {
    var minutes = meta && meta.offsetMinutes ? meta.offsetMinutes : state.offsetMinutes;
    var key = {
      'morning-blue': 'clockBeforeSunrise',
      'morning-gold': 'clockAfterSunrise',
      'evening-gold': 'clockBeforeSunset',
      'evening-blue': 'clockAfterSunset'
    }[id];
    return format(UI[key], { minutes: minutes });
  }

  function ruleCells(kind, label, period) {
    var mainRow = kind === 'altitude' ? 'g-row-1' : 'g-row-4';
    var detailRow = kind === 'altitude' ? 'g-row-2' : 'g-row-5';
    var plainRange = period.available
      ? plainTime(period.startMs) + ' – ' + plainTime(period.endMs)
      : UI.periodUnavailable;
    var timeText = period.available
      ? timeMarkup(period.startMs) + ' – ' + timeMarkup(period.endMs)
      : escapeHtml(UI.periodUnavailable);
    var copyText = format(UI.copyRowTemplate, { label: label, time: plainRange });
    var duration = period.available
      ? format(UI.periodDuration, { minutes: period.durationMinutes })
      : '';
    var detail = period.available
      ? kind === 'altitude'
        ? format(UI.periodAngle, {
            from: period.meta.fromAltitude,
            to: period.meta.toAltitude
          })
        : clockDetail(period.id, period.meta)
      : '';
    return (
      '<button type="button" class="lt-rule-tag ' + (kind === 'altitude' ? 'is-altitude' : 'is-clock') +
        '" data-copy="' + escapeHtml(copyText) +
        '" aria-label="' + escapeHtml(format(UI.copyAria, { text: copyText })) + '">' +
        escapeHtml(label) +
      '</button>' +
      '<span class="lt-rule-time ' + mainRow + (period.available ? '' : ' is-unavailable') + '">' +
        timeText +
      '</span>' +
      '<span class="lt-rule-duration ' + mainRow + '">' + escapeHtml(duration) + '</span>' +
      '<span class="lt-rule-detail ' + detailRow + '">' + escapeHtml(detail) + '</span>'
    );
  }

  function renderPeriods(altResult, clockResult, activePeriodId) {
    var clockLabel = clockShort(state.offsetMinutes);
    els.periods.innerHTML = SOLAR.PERIOD_IDS.map(function (id, index) {
      var info = PERIOD_NAMES[id] || { name: id, en: '', sceneId: '' };
      var alt = altResult.periods[index];
      var tone = periodClass(id);
      var active = activePeriodId === id ? ' is-active' : '';
      var reason = !alt.available
        ? (UI.periodReason && UI.periodReason[alt.reason]) || ''
        : '';
      var nameButton = info.sceneId
        ? '<button type="button" class="lt-period-name" data-scene="' +
          escapeHtml(info.sceneId) +
          '" aria-label="' +
          escapeHtml(format(UI.periodNameAria, { name: info.name })) +
          '">' + escapeHtml(info.name) + '</button>'
        : '<span class="lt-period-name">' + escapeHtml(info.name) + '</span>';

      return (
        '<article class="lt-period ' + tone + active + '" data-period="' +
        escapeHtml(id) + '">' +
          '<div class="lt-period-head">' +
            nameButton +
            '<span class="lt-period-en">' + escapeHtml(info.en) + '</span>' +
          '</div>' +
          '<div class="lt-period-grid">' +
            ruleCells('altitude', UI.ruleAltitudeShort, alt) +
            '<div class="lt-grid-divider"></div>' +
            ruleCells('clock', clockLabel, clockResult.periods[index]) +
          '</div>' +
          (reason
            ? '<div class="lt-period-foot"><span class="lt-period-reason">' +
              escapeHtml(reason) + '</span></div>'
            : '') +
        '</article>'
      );
    }).join('');
  }

  function sunValue(ms, result) {
    if (ms !== null && ms !== undefined) {
      return '<span class="lt-sun-value">' + timeMarkup(ms) + '</span>';
    }
    var label = result.polarStatus === 'polar-day'
      ? UI.sunPolarDay
      : result.polarStatus === 'polar-night'
        ? UI.sunPolarNight
        : UI.periodUnavailable;
    return '<span class="lt-sun-value is-long">' + escapeHtml(label) + '</span>';
  }

  function renderSun(result) {
    var items = [
      { key: 'sunrise', ms: result.sunriseMs },
      { key: 'noon', ms: result.solarNoonMs },
      { key: 'sunset', ms: result.sunsetMs }
    ];
    els.sunGrid.innerHTML = items
      .map(function (item) {
        return (
          '<div class="lt-sun-item">' +
            '<span class="lt-sun-label">' + escapeHtml(UI.sunLabels[item.key]) + '</span>' +
            sunValue(item.ms, result) +
          '</div>'
        );
      })
      .join('');
  }

  function renderStatus(result) {
    var nowMs = Date.now();
    var localToday = TCORE.dateKeyFor(nowMs, state.timeZone);
    var carry = null;
    if (result.dateKey === localToday && previousAltDay) {
      previousAltDay.periods.forEach(function (period) {
        if (
          !carry && period.available &&
          nowMs >= period.startMs && nowMs < period.endMs
        ) {
          carry = period;
        }
      });
    }
    var status = carry
      ? { kind: 'in-carry', periodId: carry.id, remainingMs: carry.endMs - nowMs }
      : SOLAR.describeStatus(nowMs, result, todayKey(), localToday);
    var clock = TCORE.formatTime(nowMs, state.timeZone);
    els.statusClock.textContent = clock;
    els.statusPlace.textContent =
      state.name + ' · ' + coordText(state.lat, state.lng);

    var activeId = null;
    var theme = 'is-other';
    var main = '';
    var sub = '';
    var showTodayBtn = false;

    if (status.kind === 'in' || status.kind === 'in-carry') {
      var current = (PERIOD_NAMES[status.periodId] || {}).name || status.periodId;
      activeId = status.kind === 'in' ? status.periodId : null;
      theme = periodClass(status.periodId);
      main = format(
        status.kind === 'in-carry' ? UI.statusInCarry : UI.statusIn,
        { period: current }
      );
      sub = format(UI.statusInRemain, {
        duration: formatDuration(status.remainingMs)
      });
    } else if (status.kind === 'next') {
      var upcoming = (PERIOD_NAMES[status.periodId] || {}).name || status.periodId;
      main = format(UI.statusNext, {
        period: upcoming,
        duration: formatDuration(status.untilMs)
      });
      sub = state.name + ' · ' + state.timeZone;
    } else if (status.kind === 'done') {
      main = UI.statusDone;
      sub = state.name + ' · ' + state.timeZone;
    } else if (status.kind === 'none') {
      main = UI.statusNone;
      sub = state.name + ' · ' + state.timeZone;
    } else {
      main = format(UI.statusOtherDay, {
        date: formatLocalDate(state.dateKey)
      });
      sub = state.name + ' · ' + state.timeZone;
      showTodayBtn = true;
    }

    els.status.className = 'lt-status ' + theme;
    els.statusMain.textContent = main;
    els.statusSub.textContent = sub;
    els.statusToday.hidden = !showTodayBtn;
    return activeId;
  }

  function isPlaceholder(value) {
    return !window.WBLightMap || window.WBLightMap.isPlaceholder(value);
  }

  function loadMapKey() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY_STORE) || 'null');
      if (!data || typeof data !== 'object') return null;
      if (!data.keys) {
        /* 兼容旧版高德单 Key 存储格式 */
        return {
          enabled: data.enabled,
          provider: 'amap',
          keys: {
            amap: { key: data.key || '', securityJsCode: data.securityJsCode || '' }
          }
        };
      }
      return data;
    } catch (error) {
      return null;
    }
  }

  function saveMapKey(data) {
    try {
      localStorage.setItem(KEY_STORE, JSON.stringify(data));
    } catch (error) {
      /* 忽略本地存储不可用 */
    }
  }

  function injectedKeyFor(provider) {
    var injected = window.WBLightMapConfig || {};
    var entry = injected[provider];
    if (
      entry &&
      typeof entry === 'object' &&
      !isPlaceholder(entry.key)
    ) {
      return {
        provider: provider,
        key: String(entry.key).trim(),
        securityJsCode: String(entry.securityJsCode || '').trim(),
        injected: true
      };
    }
    if (provider === 'amap' && !isPlaceholder(injected.key)) {
      return {
        provider: 'amap',
        key: String(injected.key).trim(),
        securityJsCode: String(injected.securityJsCode || '').trim(),
        injected: true
      };
    }
    return null;
  }

  function effectiveMapKey() {
    var user = loadMapKey();
    if (user && user.enabled === false) return null;
    if (user && user.enabled) {
      var p = user.provider || MAP.defaultProvider || 'amap';
      var entry = user.keys && user.keys[p];
      if (entry && !isPlaceholder(entry.key)) {
        return {
          provider: p,
          key: String(entry.key).trim(),
          securityJsCode: String(entry.securityJsCode || '').trim()
        };
      }
    }
    var injected = window.WBLightMapConfig || {};
    var candidates = [injected.provider];
    PROVIDERS.forEach(function (item) { candidates.push(item.id); });
    for (var i = 0; i < candidates.length; i += 1) {
      if (!candidates[i]) continue;
      var found = injectedKeyFor(candidates[i]);
      if (found) return found;
    }
    return null;
  }

  function renderRulesCopy() {
    var a = state.angles;
    els.customSummary.textContent = format(UI.customSummary, {
      blueStart: a.blueStart,
      blueEnd: a.blueEnd,
      goldEnd: a.goldEnd,
      window: windowText(state.offsetMinutes)
    });
    els.noteAltitude.textContent = format(UI.noteAltitude, {
      blueStart: a.blueStart,
      blueEnd: a.blueEnd,
      goldEnd: a.goldEnd
    });
    els.noteStandards.textContent = UI.noteStandards;
    els.noteClock.textContent = format(UI.noteClock, {
      window: windowText(state.offsetMinutes)
    });
    els.noteCommon.textContent = UI.noteCommon;
    var references = LIGHT.references || [];
    els.noteSourcesTitle.textContent = UI.noteSourcesTitle;
    els.noteSourcesTitle.hidden = !references.length;
    els.noteSources.hidden = !references.length;
    els.noteSources.innerHTML = references.map(function (label) {
      return '<li>' + escapeHtml(label) + '</li>';
    }).join('');
  }

  var zoneOptionsReady = false;

  function ensureZoneOptions() {
    if (zoneOptionsReady) return;
    var zones = TCORE.supportedTimeZones().filter(function (zone) {
      return TCORE.isValidTimeZone(zone);
    });
    if (state.timeZoneManual && zones.indexOf(state.timeZoneManual) < 0) {
      zones.unshift(state.timeZoneManual);
    }
    var seen = {};
    zones = zones.filter(function (zone) {
      if (seen[zone]) return false;
      seen[zone] = true;
      return true;
    });
    els.timeZone.innerHTML =
      '<option value=""></option>' +
      zones.map(function (zone) {
        return '<option value="' + escapeHtml(zone) + '">' + escapeHtml(zone) + '</option>';
      }).join('');
    zoneOptionsReady = true;
  }

  function renderTimeZoneControl() {
    ensureZoneOptions();
    els.timeZone.options[0].textContent = format(UI.timeZoneAuto, {
      zone: state.autoTimeZone
    });
    els.timeZone.value = state.timeZoneManual || '';
    if (els.timeZone.value !== (state.timeZoneManual || '')) {
      state.timeZoneManual = '';
      state.timeZone = state.autoTimeZone;
      els.timeZone.value = '';
    }
    els.zoneHint.textContent = state.timeZoneManual
      ? UI.timeZoneHintManual
      : UI.timeZoneHintAuto;
  }

  function renderMapSettings() {
    var info = providerInfo(state.provider);
    els.mapProvider.value = info.id;
    els.providerHint.textContent = info.hint || UI.mapProviderHintFallback;
    els.mapKeyLabel.textContent = info.keyLabel || UI.mapKeyPlaceholder;
    els.mapKey.placeholder = info.keyPlaceholder || UI.mapKeyPlaceholder;
    var isAmap = info.id === 'amap';
    els.mapCodeField.hidden = !isAmap;
    if (isAmap) {
      els.mapCodeLabel.textContent = info.codeLabel || '';
      els.mapCode.placeholder = info.codePlaceholder || '';
    }
    if (state.mapSetupOpen) {
      var user = loadMapKey();
      var entry = user && user.keys && user.keys[info.id];
      var injected = injectedKeyFor(info.id);
      els.mapKey.value = entry && !isPlaceholder(entry.key)
        ? entry.key
        : (injected ? injected.key : '');
      els.mapCode.value = entry && entry.securityJsCode
        ? entry.securityJsCode
        : (injected ? injected.securityJsCode : '');
    }
  }

  function renderControls() {
    var mapCfg = effectiveMapKey();
    var manualVisible = !state.mapReady;
    var mapVisible = !!mapCfg && !state.mapError;
    els.placeName.textContent = state.name;
    els.placeCoord.textContent = coordText(state.lat, state.lng);
    els.dateInput.value = state.dateKey;
    els.dateWeekday.textContent = formatLocalDate(state.dateKey);
    els.coordPanel.hidden = !manualVisible;
    /* 地图容器必须在地图 SDK 初始化前可见，否则其宽高为 0，init 会直接返回；
       加载失败后由 mapError 隐藏地图并保留手输坐标。 */
    els.mapWrap.hidden = !mapVisible;
    els.mapSettings.hidden = !state.mapSetupOpen;
    els.mapSetupBtn.setAttribute('aria-expanded', String(state.mapSetupOpen));
    els.mapStatus.classList.toggle('is-error', !!state.mapError);
    if (state.mapError) {
      els.mapStatus.textContent = UI.mapError;
    } else if (state.mapReady) {
      els.mapStatus.textContent = format(UI.mapEnabled, {
        provider: providerInfo(window.WBLightMap.getProvider() || state.provider).name
      });
    } else if (mapCfg) {
      els.mapStatus.textContent = UI.mapLoading;
    } else {
      els.mapStatus.textContent = UI.mapDisabled;
    }
    if (manualVisible) {
      els.latInput.value = state.lat.toFixed(4);
      els.lngInput.value = state.lng.toFixed(4);
    }
    renderTimeZoneControl();
    renderMapSettings();
    renderRulesCopy();
  }

  function renderAll() {
    renderControls();
    var results = computeBoth();
    if (!results) return;
    altDay = results.altitude;
    previousAltDay = null;
    if (state.dateKey === todayKey()) {
      var earlier = computeBoth(shiftDateKey(state.dateKey, -1));
      previousAltDay = earlier ? earlier.altitude : null;
    }
    var activeId = renderStatus(altDay);
    renderPeriods(altDay, results.clock, activeId);
    renderSun(altDay);
  }

  function startStatusTimer() {
    if (statusTimer) clearInterval(statusTimer);
    var interval = Number(LIGHT.refreshMs) > 0 ? Number(LIGHT.refreshMs) : 30000;
    statusTimer = setInterval(function () {
      if (!altDay) return;
      if (state.dateFollowsToday && state.dateKey !== todayKey()) {
        state.dateKey = todayKey();
        renderAll();
        return;
      }
      var activeId = renderStatus(altDay);
      Array.prototype.forEach.call(els.periods.children, function (card) {
        card.classList.toggle('is-active', card.dataset.period === activeId);
      });
    }, interval);
  }

  function syncMap() {
    if (window.WBLightMap && window.WBLightMap.isReady()) {
      window.WBLightMap.setCoordinate(state.lat, state.lng);
    }
  }

  function setLocation(lat, lng, name, toastText) {
    state.lat = lat;
    state.lng = lng;
    state.name = name;
    state.autoTimeZone = TCORE.lookupTimeZone(lat, lng) || TCORE.deviceTimeZone();
    state.timeZone = state.timeZoneManual || state.autoTimeZone;
    if (state.dateFollowsToday) state.dateKey = todayKey();
    saveState();
    renderAll();
    syncMap();
    if (toastText) toast(toastText);
  }

  function locate() {
    if (!navigator.geolocation || typeof navigator.geolocation.getCurrentPosition !== 'function') {
      toast(MESSAGES.locateFail);
      return;
    }
    els.locateBtn.disabled = true;
    els.locateBtn.textContent = UI.btnLocating;
    navigator.geolocation.getCurrentPosition(
      function (position) {
        els.locateBtn.disabled = false;
        els.locateBtn.textContent = UI.btnLocate;
        var lat = Math.round(position.coords.latitude * 10000) / 10000;
        var lng = Math.round(position.coords.longitude * 10000) / 10000;
        if (!validCoord(lat, lng)) {
          toast(MESSAGES.locateFail);
          return;
        }
        var city = CITY && typeof CITY.nearest === 'function' ? CITY.nearest(lat, lng) : null;
        var name = city && city.name
          ? format(UI.locationCity, { city: city.name })
          : UI.locationCurrent;
        setLocation(lat, lng, name, format(MESSAGES.locateSuccess, { name: name }));
      },
      function (error) {
        els.locateBtn.disabled = false;
        els.locateBtn.textContent = UI.btnLocate;
        toast(error && error.code === 1 ? MESSAGES.locateDenied : MESSAGES.locateFail);
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
    );
  }

  function applyManualCoord() {
    var lat = Number(els.latInput.value.trim());
    var lng = Number(els.lngInput.value.trim());
    var ok =
      els.latInput.value.trim() !== '' &&
      els.lngInput.value.trim() !== '' &&
      validCoord(lat, lng);
    els.latInput.classList.toggle('is-invalid', !ok);
    els.lngInput.classList.toggle('is-invalid', !ok);
    if (!ok) {
      toast(MESSAGES.coordInvalid);
      return;
    }
    setLocation(
      Math.round(lat * 10000) / 10000,
      Math.round(lng * 10000) / 10000,
      UI.locationManual,
      format(MESSAGES.coordApplied, {
        lat: lat.toFixed(4),
        lng: lng.toFixed(4)
      })
    );
  }

  function applyCustomRules() {
    var aLim = SOLAR.ANGLE_LIMITS || { min: -18, max: 18 };
    var cLim = SOLAR.CLOCK_LIMITS || { min: 15, max: 180 };
    var b1 = Number(els.blueStart.value.trim());
    var b2 = Number(els.blueEnd.value.trim());
    var g = Number(els.goldEnd.value.trim());
    var off = Number(els.clockOffset.value.trim());
    var fields = [els.blueStart, els.blueEnd, els.goldEnd, els.clockOffset];
    var ok =
      els.blueStart.value.trim() !== '' &&
      els.blueEnd.value.trim() !== '' &&
      els.goldEnd.value.trim() !== '' &&
      els.clockOffset.value.trim() !== '' &&
      [b1, b2, g].every(function (v) {
        return Number.isFinite(v) && v >= aLim.min && v <= aLim.max;
      }) &&
      b1 < b2 && b2 < g &&
      Number.isFinite(off) && off >= cLim.min && off <= cLim.max;
    fields.forEach(function (input) { input.classList.toggle('is-invalid', !ok); });
    if (!ok) {
      toast(format(MESSAGES.rulesInvalid, {
        min: aLim.min,
        max: aLim.max,
        clockMin: cLim.min,
        clockMax: cLim.max
      }));
      return;
    }
    state.angles = { blueStart: b1, blueEnd: b2, goldEnd: g };
    state.offsetMinutes = off;
    saveState();
    els.customRules.open = false;
    renderAll();
    toast(MESSAGES.rulesApplied);
  }

  function resetCustomRules() {
    state.angles = defaultRules.altitude.angles;
    state.offsetMinutes = defaultRules.clock.offsetMinutes;
    saveState();
    els.customRules.open = false;
    renderAll();
    toast(format(MESSAGES.rulesReset, {
      blueStart: state.angles.blueStart,
      blueEnd: state.angles.blueEnd,
      goldEnd: state.angles.goldEnd
    }));
  }

  function setDateKey(dateKey) {
    var parsed = parseDateKey(dateKey);
    if (!parsed) return;
    state.dateKey = dateKey;
    state.dateFollowsToday = dateKey === todayKey();
    renderAll();
  }

  els.locateBtn.addEventListener('click', locate);
  els.mapSetupBtn.addEventListener('click', function () {
    state.mapSetupOpen = !state.mapSetupOpen;
    renderControls();
  });
  els.mapProvider.addEventListener('change', function () {
    state.provider = els.mapProvider.value;
    renderMapSettings();
  });
  els.enableMap.addEventListener('click', function () {
    var key = els.mapKey.value.trim();
    var code = els.mapCode.value.trim();
    if (isPlaceholder(key)) {
      toast(MESSAGES.mapKeyRequired);
      return;
    }
    var p = state.provider;
    var user = loadMapKey() || { enabled: false, keys: {} };
    if (!user.keys || typeof user.keys !== 'object') user.keys = {};
    user.keys[p] = { key: key, securityJsCode: code };
    user.enabled = true;
    user.provider = p;
    saveMapKey(user);
    state.mapSetupOpen = false;
    state.mapError = false;
    if (window.WBLightMap && typeof window.WBLightMap.destroy === 'function') {
      window.WBLightMap.destroy();
    }
    state.mapReady = false;
    renderControls();
    initMapIfVisible();
    toast(format(MESSAGES.mapEnabled, { provider: providerInfo(p).name }));
  });
  els.disableMap.addEventListener('click', function () {
    saveMapKey({ enabled: false, provider: state.provider });
    if (window.WBLightMap && typeof window.WBLightMap.destroy === 'function') {
      window.WBLightMap.destroy();
    }
    state.mapReady = false;
    state.mapError = false;
    state.mapSetupOpen = false;
    renderControls();
    toast(MESSAGES.mapDisabled);
  });
  els.applyCoord.addEventListener('click', applyManualCoord);
  [els.latInput, els.lngInput].forEach(function (input) {
    input.addEventListener('input', function () {
      input.classList.remove('is-invalid');
    });
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') applyManualCoord();
    });
  });
  [els.blueStart, els.blueEnd, els.goldEnd, els.clockOffset].forEach(function (input) {
    input.addEventListener('input', function () {
      input.classList.remove('is-invalid');
    });
  });
  els.applyRules.addEventListener('click', applyCustomRules);
  els.resetRules.addEventListener('click', resetCustomRules);
  els.timeZone.addEventListener('change', function () {
    var zone = els.timeZone.value;
    if (zone && !TCORE.isValidTimeZone(zone)) {
      renderTimeZoneControl();
      return;
    }
    state.timeZoneManual = zone || '';
    state.timeZone = state.timeZoneManual || state.autoTimeZone;
    if (state.dateFollowsToday) state.dateKey = todayKey();
    saveState();
    renderAll();
    toast(format(MESSAGES.timeZoneChanged, { zone: state.timeZone }));
  });
  els.prevDay.addEventListener('click', function () {
    setDateKey(shiftDateKey(state.dateKey, -1));
  });
  els.nextDay.addEventListener('click', function () {
    setDateKey(shiftDateKey(state.dateKey, 1));
  });
  els.dateInput.addEventListener('change', function () {
    setDateKey(els.dateInput.value);
  });
  els.todayBtn.addEventListener('click', function () {
    state.dateKey = todayKey();
    state.dateFollowsToday = true;
    renderAll();
    toast(MESSAGES.todayApplied);
  });
  els.statusToday.addEventListener('click', function () {
    state.dateKey = todayKey();
    state.dateFollowsToday = true;
    renderAll();
    toast(MESSAGES.todayApplied);
  });
  ROOT.addEventListener('click', function (event) {
    var nameBtn = event.target.closest('.lt-period-name[data-scene]');
    if (nameBtn && WB) {
      if (typeof WB.selectScene === 'function') {
        WB.selectScene(nameBtn.dataset.scene, false);
      }
      if (typeof WB.activateTab === 'function') {
        WB.activateTab('scene', { focus: true });
      }
      return;
    }
    var copyBtn = event.target.closest('.lt-rule-tag[data-copy]');
    if (copyBtn) {
      var text = copyBtn.dataset.copy;
      var showCopied = function () {
        toast(format(MESSAGES.copyToast, { text: text }));
      };
      if (WB && typeof WB.copyText === 'function') {
        WB.copyText(text, showCopied);
      } else {
        showCopied();
      }
    }
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && altDay) renderStatus(altDay);
  });
  /* 合规地图选点（高德 / 腾讯 / 百度 / 天地图）：源码零 Key + 构建注入 + 用户自填；
     未配置 Key 或加载失败时保留手输经纬度。 */
  function initMapIfVisible() {
    var cfg = effectiveMapKey();
    if (!cfg || !window.WBLightMap || typeof window.WBLightMap.init !== 'function') {
      state.mapReady = false;
      renderControls();
      return;
    }
    state.provider = cfg.provider;
    window.WBLightMap.init({
      container: els.map,
      provider: cfg.provider,
      lat: state.lat,
      lng: state.lng,
      key: cfg.key,
      securityJsCode: cfg.securityJsCode,
      onReady: function () {
        state.mapReady = true;
        state.mapError = false;
        renderControls();
      },
      onPick: function (lat, lng) {
        setLocation(lat, lng, UI.locationMap);
      },
      onError: function () {
        state.mapReady = false;
        state.mapError = true;
        renderControls();
      },
      onUnavailable: function () {
        state.mapReady = false;
        renderControls();
      }
    });
  }

  document.addEventListener('wb:tabchange', function (event) {
    if (event.detail && event.detail.tabId === 'light') {
      initMapIfVisible();
      if (!state.autoLocated) {
        state.autoLocated = true;
        setTimeout(locate, 250);
      }
    }
  });

  renderAll();
  startStatusTimer();
  /* 若通过 #light 直接打开，panel-light 已可见：尝试初始化地图，
     并像从页签进入一样自动请求一次定位（不再依赖 wb:tabchange 事件）。 */
  var lightPanel = document.getElementById('panel-light');
  if (lightPanel && !lightPanel.hidden) {
    initMapIfVisible();
    if (!state.autoLocated) {
      state.autoLocated = true;
      setTimeout(locate, 250);
    }
  }
})();
