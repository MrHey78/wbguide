/* =========================================================
   色温白平衡助手 · 交互层
   ---------------------------------------------------------
   所有场景 / 步骤 / 预设 / 光源文案来自 js/data.js 的
   window.APP_CONFIG；这里不写死任何场景内容。
   ========================================================= */

(function () {
  'use strict';

  var CONFIG = window.APP_CONFIG;
  if (!CONFIG) {
    return;
  }

  var SCENES = CONFIG.scenes || [];
  var PRESETS = CONFIG.presets || [];
  var SOURCES = CONFIG.sources || [];
  var TABS = CONFIG.tabs || [];
  var UI = CONFIG.ui || {};
  var MIN = CONFIG.kelvinMin;
  var MAX = CONFIG.kelvinMax;
  var VERSION = String(CONFIG.version || '').trim();
  var UPDATE = CONFIG.update || {};
  var KELVIN_NAMES = CONFIG.kelvinNames || [];
  var MESSAGES = UI.messages || {};
  var STORE_KEY = 'wb-guide-state-v1';

  var $ = function (id) {
    return document.getElementById(id);
  };

  var els = {
    appTitle: $('appTitle'),
    appSubtitle: $('appSubtitle'),
    brandTag: $('brandTag'),
    tabbar: $('tabbar'),
    hero: $('hero'),
    heroTemp: $('heroTemp'),
    heroName: $('heroName'),
    heroSub: $('heroSub'),
    slider: $('tempSlider'),
    sliderValue: $('sliderValue'),
    input: $('tempInput'),
    field: document.querySelector('.temp-field'),
    apply: $('applyBtn'),
    rgbCard: $('rgbCard'),
    hexCard: $('hexCard'),
    rgbVal: $('rgbVal'),
    hexVal: $('hexVal'),
    feelVal: $('feelVal'),
    nearVal: $('nearVal'),
    advice: $('advicePanel'),
    adviceKicker: $('adviceKicker'),
    sceneJump: $('sceneJump'),
    adviceIcon: $('adviceIcon'),
    adviceName: $('adviceName'),
    adviceTakeaway: $('adviceTakeaway'),
    wbLabel: $('wbLabel'),
    adviceWb: $('adviceWb'),
    adviceDirection: $('adviceDirection'),
    envLabel: $('envLabel'),
    adviceEnv: $('adviceEnv'),
    visualLabel: $('visualLabel'),
    adviceVisual: $('adviceVisual'),
    adviceEffect: $('adviceEffect'),
    adviceStepsTitle: $('adviceStepsTitle'),
    adviceFormula: $('adviceFormula'),
    adviceStepsList: $('adviceStepsList'),
    adviceTip: $('adviceTip'),
    sceneSection: $('sceneSection'),
    sceneTitle: $('sceneTitle'),
    sceneMeta: $('sceneMeta'),
    sceneScroller: $('sceneScroller'),
    presetTitle: $('presetTitle'),
    presetMeta: $('presetMeta'),
    presetWrap: $('presetWrap'),
    atlasTitle: $('atlasTitle'),
    atlasHint: $('atlasHint'),
    atlasGrid: $('atlasGrid'),
    atlasCount: $('atlasCount'),
    footerNote: $('footerNote'),
    footerBrand: $('footerBrand'),
    footerVersion: $('footerVersion'),
    footerAuthor: $('footerAuthor'),
    updateModal: $('updateModal'),
    updateClose: $('updateClose'),
    updateTitle: $('updateTitle'),
    updateMessage: $('updateMessage'),
    updateMeta: $('updateMeta'),
    updateCurrentLabel: $('updateCurrentLabel'),
    updateCurrentValue: $('updateCurrentValue'),
    updateLatestLabel: $('updateLatestLabel'),
    updateLatestValue: $('updateLatestValue'),
    updateNotesWrap: $('updateNotesWrap'),
    updateNotesLabel: $('updateNotesLabel'),
    updateNotes: $('updateNotes'),
    updateActions: $('updateActions'),
    toast: $('toast')
  };

  var state = {
    temp: 2800,
    sceneId: (SCENES[0] && SCENES[0].id) || ''
  };

  var toastTimer = null;
  var saveTimer = null;
  var updateState = {
    checking: false,
    token: 0,
    pending: null,
    modalOpen: false,
    lastFocus: null
  };

  /* 原生桥与 JSBridge 回调：原生线程取回 GitHub API 响应后调用此函数 */
  window.__wbOnUpdateResult = function (payload) {
    if (typeof updateState.pending === 'function') {
      updateState.pending(payload);
    }
  };

  /* Android 返回键：弹窗打开时先关弹窗，否则交回原生处理 */
  window.__wbHandleBack = function () {
    if (updateState.modalOpen) {
      closeUpdateDialog();
      return true;
    }
    return false;
  };

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function setText(element, value) {
    if (element && value !== undefined && value !== null) {
      element.textContent = value;
    }
  }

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

  function uiValue(path) {
    return String(path || '')
      .split('.')
      .reduce(function (value, key) {
        return value && value[key] !== undefined ? value[key] : undefined;
      }, UI);
  }

  function message(key, values, fallback) {
    var template = MESSAGES[key];
    if (template === undefined || template === null) template = fallback || '';
    return formatTemplate(template, values || {});
  }

  /* 色温 → RGB：CIE 15:2004 Colorimetry（黑体辐射 / Planckian locus）
     - 依据 CIE 15:2004：色温定义为 Planck 辐射体的温度；黑体色度用
       CIE 1931 2° 标准色度观察者（360–830 nm，5 nm 间隔）对 Planck 定律
       积分，第二辐射常数 c2 = 1.4388e-2 m·K
     - 1000–12000 K 每 50 K 的 CIE xy 查找表（x/y × 1e6），中间值线性插值
       （50 K 网格插值误差 < 4e-5 xy，RGB 舍入最多差 1）
     - xy → XYZ（Y = 1）→ sRGB 线性 RGB（IEC 61966-2-1，D65 白点）
       → 按最大通道归一化（保色相压缩到 sRGB 色域）→ sRGB 传递函数 → 8 bit */
  var PLANCK_XY = (
    '652753:344460,645722:350604,638759:356496,631866:362116,625047:367452,618303:372493,611634:377230,605041:381662,598524:385787,592084:389605,585721:393120,579437:396337,573233:399263,567110:401905,561071:404273,555116:406376,549248:408224,543469:409829,537781:411202,532184:412354,526681:413297,521273:414042,515961:414602,510746:414987,505629:415208,500610:415276,495690:415202,490869:414995,486147:414666,481523:414223,476998:413676,472570:413032,468239:412300,464003:411487,459862:410600,455815:409646,451860:408631,447996:407561,444221:406442,440535:405278,436934:404075,433418:402837,429986:401568,426634:400272,423363:398953,420169:397614,417051:396258,414008:394887,411037:393505,408137:392115,' +
    '405306:390717,402543:389315,399846:387910,397213:386504,394642:385098,392132:383695,389682:382294,387289:380898,384952:379508,382670:378124,380442:376748,378265:375381,376139:374022,374062:372673,372033:371334,370050:370007,368112:368690,366218:367386,364368:366093,362558:364813,360790:363546,359060:362292,357369:361050,355716:359823,354098:358608,352516:357407,350968:356220,349454:355047,347972:353887,346522:352741,345103:351609,343714:350491,342354:349386,341022:348296,339718:347218,338441:346155,337190:345104,335965:344067,334764:343044,333588:342034,332436:341036,331306:340052,330199:339080,329114:338122,328050:337175,327007:336242,325984:335320,324981:334411,323997:333513,323031:332628,' +
    '322084:331754,321155:330892,320243:330041,319349:329202,318470:328374,317608:327556,316762:326750,315931:325954,315115:325169,314314:324394,313527:323629,312754:322874,311994:322130,311248:321395,310515:320669,309795:319954,309087:319247,308392:318550,307708:317862,307035:317183,306374:316513,305725:315851,305085:315198,304457:314554,303839:313917,303231:313289,302633:312669,302044:312057,301465:311452,300896:310856,300335:310266,299783:309685,299240:309110,298706:308543,298180:307983,297662:307430,297151:306884,296649:306344,296154:305811,295667:305285,295187:304765,294715:304252,294249:303744,293791:303243,293339:302749,292893:302260,292455:301776,292022:301299,291596:300828,291176:300362,' +
    '290762:299901,290353:299446,289951:298997,289554:298552,289163:298113,288777:297679,288397:297250,288021:296826,287651:296407,287286:295993,286926:295583,286571:295178,286220:294778,285874:294382,285533:293991,285196:293604,284864:293221,284536:292843,284212:292469,283892:292099,283577:291733,283266:291372,282958:291014,282655:290660,282355:290310,282059:289963,281767:289621,281478:289282,281193:288947,280912:288615,280634:288287,280359:287962,280088:287641,279820:287323,279555:287009,279293:286698,279034:286390,278779:286085,278526:285783,278277:285485,278030:285190,277787:284897,277546:284608,277308:284321,277072:284038,276840:283757,276609:283479,276382:283204,276157:282931,275935:282662,' +
    '275715:282394,275497:282130,275282:281868,275070:281609,274859:281352,274651:281098,274445:280846,274242:280597,274041:280350,273841:280105,273644:279863,273449:279623,273256:279385,273065:279150,272877:278917,272690:278686,272505:278457,272322:278230,272140:278005,271961:277783,271784:277562'
  ).split(',').map(function (pair) {
    var parts = pair.split(':');
    return [Number(parts[0]) / 1e6, Number(parts[1]) / 1e6];
  });

  function planckianXy(kelvin) {
    var pos = (clamp(kelvin, MIN, MAX) - MIN) / 50;
    var index = Math.floor(pos);
    if (index >= PLANCK_XY.length - 1) {
      return PLANCK_XY[PLANCK_XY.length - 1];
    }
    var t = pos - index;
    var a = PLANCK_XY[index];
    var b = PLANCK_XY[index + 1];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  function linearToSrgb(value) {
    var v = clamp(value, 0, 1);
    return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  }

  function kelvinToRgb(kelvin) {
    var xy = planckianXy(kelvin);
    var X = xy[0] / xy[1];
    var Z = (1 - xy[0] - xy[1]) / xy[1];
    var r = 3.2404542 * X - 1.5371385 - 0.4985314 * Z;
    var g = -0.9692660 * X + 1.8760108 + 0.0415560 * Z;
    var b = 0.0556434 * X - 0.2040259 + 1.0572252 * Z;
    var max = Math.max(r, g, b) || 1;
    return [r, g, b].map(function (value) {
      return clamp(
        Math.round(linearToSrgb(Math.max(0, value) / max) * 255),
        0,
        255
      );
    });
  }

  function rgbText(rgb) {
    return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
  }

  function hexOf(rgb) {
    return (
      '#' +
      rgb
        .map(function (value) {
          return value.toString(16).padStart(2, '0');
        })
        .join('')
        .toUpperCase()
    );
  }

  function colorName(kelvin) {
    for (var i = 0; i < KELVIN_NAMES.length; i += 1) {
      if (kelvin < KELVIN_NAMES[i].below) return KELVIN_NAMES[i].name;
    }
    return KELVIN_NAMES.length
      ? KELVIN_NAMES[KELVIN_NAMES.length - 1].name
      : '—';
  }

  function nearestSource(kelvin) {
    var best = SOURCES[0];
    var bestDiff = Infinity;

    SOURCES.forEach(function (source) {
      var diff = Math.abs(source.temp - kelvin);
      if (diff < bestDiff) {
        best = source;
        bestDiff = diff;
      }
    });

    return best || { name: '—' };
  }

  function buildTrack() {
    var stops = [];

    for (var kelvin = MIN; kelvin <= MAX; kelvin += 500) {
      var rgb = kelvinToRgb(kelvin);
      var percent = ((kelvin - MIN) / (MAX - MIN)) * 100;
      stops.push(rgbText(rgb) + ' ' + percent.toFixed(2) + '%');
    }

    els.slider.style.setProperty(
      '--track-gradient',
      'linear-gradient(90deg, ' + stops.join(', ') + ')'
    );
  }

  function applyUiCopy() {
    Array.prototype.forEach.call(
      document.querySelectorAll('[data-ui]'),
      function (node) {
        var value = uiValue(node.getAttribute('data-ui'));
        if (value !== undefined && value !== null) {
          node.textContent = value;
        }
      }
    );
    if (UI.appTitle) document.title = UI.appTitle;
    var metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription && UI.metaDescription) {
      metaDescription.setAttribute('content', UI.metaDescription);
    }
    if (els.updateClose && UPDATE.close) {
      els.updateClose.setAttribute('aria-label', UPDATE.close);
    }
    renderVersion();
    if (UI.tabbarLabel) {
      els.tabbar.setAttribute('aria-label', UI.tabbarLabel);
    }
  }

  /* 页脚版本号：来源是 APP_CONFIG.version，构建时与 AndroidManifest 同步 */
  function renderVersion() {
    if (!els.footerVersion) return;

    if (!VERSION) {
      els.footerVersion.textContent = '';
      els.footerVersion.hidden = true;
      return;
    }

    els.footerVersion.textContent = 'v' + VERSION;
    els.footerVersion.hidden = false;
    var canCheck =
      !!UPDATE.apiUrl &&
      ((window.AndroidUpdate &&
        typeof window.AndroidUpdate.checkUpdate === 'function') ||
        typeof fetch === 'function');
    els.footerVersion.disabled = !canCheck;
    if (canCheck && UPDATE.triggerHint) {
      els.footerVersion.title = UPDATE.triggerHint;
      els.footerVersion.setAttribute(
        'aria-label',
        '版本 ' + VERSION + '，' + UPDATE.triggerHint
      );
    } else {
      els.footerVersion.removeAttribute('title');
      els.footerVersion.setAttribute('aria-label', '版本 ' + VERSION);
    }
  }

  /* ---------------- 版本更新检查（点击页脚版本胶囊触发） ---------------- */

  function formatTemplate(template, values) {
    return String(template || '').replace(/\{(\w+)\}/g, function (match, key) {
      return values && values[key] !== undefined ? String(values[key]) : match;
    });
  }

  function parseVersion(value) {
    var match = /^v?(\d+(?:\.\d+)*)/i.exec(String(value || '').trim());
    if (!match) return null;
    var parts = match[1].split('.').map(function (part) {
      return Number(part);
    });
    if (
      !parts.length ||
      parts.some(function (part) {
        return !Number.isFinite(part);
      })
    ) {
      return null;
    }
    return { parts: parts, text: match[1] };
  }

  function compareVersions(left, right) {
    var length = Math.max(left.parts.length, right.parts.length);
    for (var index = 0; index < length; index += 1) {
      var a = left.parts[index] || 0;
      var b = right.parts[index] || 0;
      if (a > b) return 1;
      if (a < b) return -1;
    }
    return 0;
  }

  function setVersionChecking(checking) {
    if (!els.footerVersion) return;
    els.footerVersion.classList.toggle('is-checking', !!checking);
    els.footerVersion.disabled = !!checking;
    els.footerVersion.setAttribute('aria-busy', checking ? 'true' : 'false');
  }

  function normalizeBridgeResult(payload) {
    var data = payload;
    if (typeof payload === 'string') {
      try {
        data = JSON.parse(payload);
      } catch (error) {
        return { ok: false, error: 'invalid' };
      }
    }
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'invalid' };
    }
    return data;
  }

  function findApkAsset(assets) {
    if (!Array.isArray(assets)) return null;
    var apks = assets.filter(function (asset) {
      return (
        asset &&
        typeof asset.browser_download_url === 'string' &&
        /\.apk$/i.test(asset.name || asset.browser_download_url)
      );
    });
    if (!apks.length) return null;
    return (
      apks.filter(function (asset) {
        return /wb-guide-/i.test(asset.name || '');
      })[0] || apks[0]
    );
  }

  function releaseNotes(body) {
    var text = String(body || '')
      .replace(/\r\n/g, '\n')
      .trim();
    var max = Number(UPDATE.notesMaxLength) > 0 ? Number(UPDATE.notesMaxLength) : 600;
    if (text.length > max) {
      text = text.slice(0, max).replace(/\s+$/, '') + '…';
    }
    return text;
  }

  function openExternalUrl(url) {
    if (!url) return;
    if (window.AndroidUpdate && typeof window.AndroidUpdate.openUrl === 'function') {
      try {
        window.AndroidUpdate.openUrl(url);
        return;
      } catch (error) {
        /* 原生打开失败时回退到网页方式 */
      }
    }
    var link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    if (link.parentNode) {
      link.parentNode.removeChild(link);
    }
  }

  function closeUpdateDialog() {
    if (!els.updateModal || els.updateModal.hidden) return;
    els.updateModal.hidden = true;
    updateState.modalOpen = false;
    document.body.classList.remove('has-update-modal');
    var previous = updateState.lastFocus;
    updateState.lastFocus = null;
    if (previous && typeof previous.focus === 'function') {
      try {
        previous.focus();
      } catch (error) {
        /* 忽略焦点恢复失败 */
      }
    }
  }

  function showUpdateDialog(options) {
    if (!els.updateModal) return;
    updateState.lastFocus = document.activeElement;

    setText(els.updateTitle, options.title || '');
    setText(els.updateMessage, options.message || '');

    if (options.meta) {
      setText(els.updateCurrentLabel, UPDATE.currentLabel);
      setText(els.updateCurrentValue, options.meta.current);
      setText(els.updateLatestLabel, UPDATE.latestLabel);
      setText(els.updateLatestValue, options.meta.latest);
      els.updateMeta.hidden = false;
    } else {
      els.updateMeta.hidden = true;
    }

    if (options.notes) {
      setText(els.updateNotesLabel, UPDATE.notesLabel);
      setText(els.updateNotes, options.notes);
      els.updateNotesWrap.hidden = false;
    } else {
      els.updateNotesWrap.hidden = true;
    }

    els.updateActions.innerHTML = '';
    var actions = [];
    if (options.secondary) actions.push({ spec: options.secondary, primary: false });
    if (options.primary) actions.push({ spec: options.primary, primary: true });

    actions.forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'update-btn' + (item.primary ? ' is-primary' : '');
      button.textContent = item.spec.label || '';
      button.addEventListener('click', function () {
        if (item.spec.action) {
          item.spec.action();
        } else if (item.spec.url) {
          openExternalUrl(item.spec.url);
          closeUpdateDialog();
        }
      });
      els.updateActions.appendChild(button);
    });

    els.updateModal.hidden = false;
    updateState.modalOpen = true;
    document.body.classList.add('has-update-modal');

    var focusTarget =
      els.updateActions.querySelector('.is-primary') ||
      els.updateActions.querySelector('button') ||
      els.updateClose;
    if (focusTarget && typeof focusTarget.focus === 'function') {
      setTimeout(function () {
        focusTarget.focus();
      }, 0);
    }
  }

  function showUpdateFailure(title, message) {
    showUpdateDialog({
      title: title || UPDATE.failedTitle,
      message: message || UPDATE.failedMessage,
      primary: {
        label: UPDATE.openReleaseAction || '打开发布页',
        url: UPDATE.releasesUrl
      },
      secondary: {
        label: UPDATE.close || '关闭',
        action: closeUpdateDialog
      }
    });
  }

  function handleUpdateResult(result) {
    if (!result || result.ok !== true) {
      var timedOut = result && result.error === 'timeout';
      showUpdateFailure(
        UPDATE.failedTitle,
        timedOut ? UPDATE.timeoutMessage : UPDATE.failedMessage
      );
      return;
    }

    var status = Number(result.status);
    if (status === 404) {
      showUpdateDialog({
        title: UPDATE.noReleaseTitle,
        message: formatTemplate(UPDATE.noReleaseMessage, { version: VERSION }),
        primary: {
          label: UPDATE.openReleaseAction || '打开发布页',
          url: UPDATE.releasesUrl
        },
        secondary: {
          label: UPDATE.close || '关闭',
          action: closeUpdateDialog
        }
      });
      return;
    }

    if (status === 403 || status === 429) {
      showUpdateFailure(UPDATE.rateLimitTitle, UPDATE.rateLimitMessage);
      return;
    }

    if (!(status >= 200 && status < 300)) {
      showUpdateFailure(UPDATE.failedTitle, UPDATE.failedMessage);
      return;
    }

    var payload = null;
    try {
      payload = JSON.parse(result.body || '');
    } catch (error) {
      payload = null;
    }
    if (!payload || typeof payload !== 'object') {
      showUpdateFailure(UPDATE.failedTitle, UPDATE.failedMessage);
      return;
    }

    var latest = parseVersion(payload.tag_name || payload.name || '');
    var current = parseVersion(VERSION);
    if (!latest || !current) {
      showUpdateFailure(UPDATE.failedTitle, UPDATE.failedMessage);
      return;
    }

    if (compareVersions(latest, current) > 0) {
      var asset = findApkAsset(payload.assets);
      var downloadUrl =
        (asset && asset.browser_download_url) ||
        payload.html_url ||
        UPDATE.releasesUrl;
      showUpdateDialog({
        title: UPDATE.newTitle,
        message: formatTemplate(UPDATE.newMessage, {
          latest: latest.text,
          current: current.text
        }),
        meta: {
          current: 'v' + current.text,
          latest: 'v' + latest.text
        },
        notes: releaseNotes(payload.body),
        primary: { label: UPDATE.downloadAction, url: downloadUrl },
        secondary: { label: UPDATE.laterAction, action: closeUpdateDialog }
      });
      return;
    }

    showToast(
      formatTemplate(UPDATE.upToDate, { version: VERSION }),
      2200
    );
  }

  function startUpdateCheck() {
    if (updateState.checking || !UPDATE.apiUrl) return;
    var timeout = Number(UPDATE.timeoutMs) > 0 ? Number(UPDATE.timeoutMs) : 8000;
    var token = updateState.token + 1;
    var settled = false;
    var guardTimer = null;
    updateState.token = token;
    updateState.checking = true;
    setVersionChecking(true);
    if (UPDATE.checking) {
      showToast(UPDATE.checking, 1200);
    }

    function finish(result) {
      if (settled || token !== updateState.token) return;
      settled = true;
      clearTimeout(guardTimer);
      updateState.pending = null;
      updateState.checking = false;
      setVersionChecking(false);
      handleUpdateResult(result || { ok: false, error: 'invalid' });
    }

    guardTimer = setTimeout(function () {
      finish({ ok: false, error: 'timeout' });
    }, timeout + 2500);

    if (
      window.AndroidUpdate &&
      typeof window.AndroidUpdate.checkUpdate === 'function'
    ) {
      updateState.pending = function (payload) {
        finish(normalizeBridgeResult(payload));
      };
      try {
        window.AndroidUpdate.checkUpdate(UPDATE.apiUrl, timeout);
      } catch (error) {
        updateState.pending = null;
        finish({ ok: false, error: 'bridge' });
      }
      return;
    }

    if (typeof fetch !== 'function') {
      finish({ ok: false, error: 'unsupported' });
      return;
    }

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var fetchTimer = setTimeout(function () {
      if (controller) controller.abort();
    }, timeout);

    fetch(UPDATE.apiUrl, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: controller ? controller.signal : undefined
    })
      .then(function (response) {
        return response.text().then(function (text) {
          return { status: response.status, body: text };
        });
      })
      .then(function (result) {
        clearTimeout(fetchTimer);
        finish({ ok: true, status: result.status, body: result.body });
      })
      .catch(function (error) {
        clearTimeout(fetchTimer);
        finish({
          ok: false,
          error: error && error.name === 'AbortError' ? 'timeout' : 'network'
        });
      });
  }

  function renderTabs() {
    els.tabbar.innerHTML = TABS.map(function (tab) {
      return (
        '<button class="tab" type="button" role="tab" id="tab-' +
        escapeHtml(tab.id) +
        '" aria-controls="panel-' +
        escapeHtml(tab.id) +
        '" aria-selected="false" tabindex="-1" data-tab="' +
        escapeHtml(tab.id) +
        '">' +
        '<span class="tab-label">' +
        escapeHtml(tab.label) +
        '</span>' +
        '<span class="tab-meta">' +
        escapeHtml(tab.meta || '') +
        '</span>' +
        '</button>'
      );
    }).join('');
  }

  function activateTab(tabId, options) {
    var settings = options || {};
    var tab = TABS.filter(function (item) {
      return item.id === tabId;
    })[0];

    if (!tab) return;

    var panel = $('panel-' + tab.id);
    if (!panel) return;

    Array.prototype.forEach.call(
      els.tabbar.querySelectorAll('.tab'),
      function (button) {
        var active = button.dataset.tab === tab.id;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-selected', String(active));
        button.tabIndex = active ? 0 : -1;

        if (active && settings.focus) {
          button.focus();
        }
      }
    );

    Array.prototype.forEach.call(
      document.querySelectorAll('.tab-panel'),
      function (item) {
        if (item === panel) {
          item.hidden = false;
          item.setAttribute('aria-labelledby', 'tab-' + tab.id);
        } else {
          item.hidden = true;
        }
      }
    );

    try {
      document.dispatchEvent(
        new CustomEvent('wb:tabchange', { detail: { tabId: tab.id } })
      );
    } catch (error) {
      /* 老版本 WebView 不支持 CustomEvent 时，色轮通过 ResizeObserver 重绘。 */
    }

    if (!settings.keepScroll) {
      window.scrollTo(0, 0);
    }

    if (tab.id === 'scene') {
      window.requestAnimationFrame(function () {
        revealActiveScene(Boolean(settings.smoothReveal));
      });
    }
  }

  function renderScenes() {
    els.sceneScroller.innerHTML = SCENES.map(function (scene) {
      return (
        '<button class="scene-card" type="button" data-scene="' +
        escapeHtml(scene.id) +
        '" aria-pressed="false">' +
        '<span class="scene-icon" aria-hidden="true">' +
        escapeHtml(scene.icon) +
        '</span>' +
        '<span class="scene-name">' +
        escapeHtml(scene.name) +
        '</span>' +
        '<span class="scene-temp">' +
        scene.env[0] +
        '–' +
        scene.env[1] +
        'K</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderPresets() {
    els.presetWrap.innerHTML = PRESETS.map(function (preset) {
      return (
        '<button class="preset-chip" type="button" data-temp="' +
        Number(preset.temp) +
        '" data-name="' +
        escapeHtml(preset.name) +
        '">' +
        '<span class="p-icon" aria-hidden="true">' +
        escapeHtml(preset.icon) +
        '</span>' +
        '<span>' +
        escapeHtml(preset.name) +
        '</span>' +
        '<span class="p-temp">' +
        preset.temp +
        'K</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderAtlas() {
    els.atlasCount.textContent =
      SOURCES.length + (UI.atlasCountSuffix || ' 种');

    els.atlasGrid.innerHTML = SOURCES.map(function (source) {
      var rgb = kelvinToRgb(source.temp);

      return (
        '<button class="atlas-item" type="button" data-temp="' +
        Number(source.temp) +
        '" data-name="' +
        escapeHtml(source.name) +
        '" title="' +
        escapeHtml(source.desc) +
        '">' +
        '<span class="atlas-swatch" style="background:' +
        rgbText(rgb) +
        '" aria-hidden="true"></span>' +
        '<span class="atlas-text">' +
        '<span class="atlas-name">' +
        escapeHtml(source.name) +
        '</span>' +
        '<span class="atlas-sub">' +
        source.temp +
        'K' +
        '</span>' +
        '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderSteps(scene) {
    els.adviceStepsList.innerHTML = (scene.steps || [])
      .map(function (step, index) {
        var number = String(index + 1).padStart(2, '0');
        return (
          '<article class="plan">' +
          '<h3><span>' +
          number +
          '</span>' +
          escapeHtml(step.title) +
          '</h3>' +
          '<p>' +
          escapeHtml(step.text) +
          '</p>' +
          '</article>'
        );
      })
      .join('');
  }

  function applyScene(scene, applyTemp) {
    state.sceneId = scene.id;

    Array.prototype.forEach.call(
      document.querySelectorAll('.scene-card'),
      function (card) {
        var active = card.dataset.scene === scene.id;
        card.classList.toggle('is-active', active);
        card.setAttribute('aria-pressed', String(active));
      }
    );

    setText(els.adviceIcon, scene.icon);
    setText(els.adviceName, scene.fullName);
    setText(els.adviceTakeaway, scene.takeaway);
    setText(els.adviceWb, scene.wb[0] + '–' + scene.wb[1] + 'K');

    var diff = scene.wbRep - scene.envRep;
    if (Math.abs(diff) < 300) {
      els.adviceDirection.textContent = message(
        'directionClose',
        null,
        '接近环境色温\n还原现场色彩'
      );
    } else {
      var amount = Math.round(Math.abs(diff) / 100) * 100;
      els.adviceDirection.textContent =
        diff > 0
          ? message(
              'directionHigh',
              { amount: amount },
              '比环境高约 ' + amount + 'K\n画面更暖'
            )
          : message(
              'directionLow',
              { amount: amount },
              '比环境低约 ' + amount + 'K\n画面更冷'
            );
    }

    setText(els.adviceEnv, scene.env[0] + '–' + scene.env[1] + 'K');
    setText(els.adviceVisual, scene.visual);
    setText(els.adviceEffect, scene.effect);
    setText(els.adviceTip, scene.tip);
    renderSteps(scene);

    if (applyTemp) {
      setTemp(scene.envRep, { origin: 'scene' });
    }

    saveStateSoon();
  }

  function revealActiveScene(smooth) {
    var active = document.querySelector('.scene-card.is-active');
    if (!active) return;

    var scroller = els.sceneScroller;
    var cardRect = active.getBoundingClientRect();
    var scrollerRect = scroller.getBoundingClientRect();
    var delta =
      cardRect.left +
      cardRect.width / 2 -
      (scrollerRect.left + scrollerRect.width / 2);

    if (Math.abs(delta) < 8) return;

    var target = scroller.scrollLeft + delta;
    if (smooth) {
      scroller.scrollTo({ left: target, behavior: 'smooth' });
    } else {
      scroller.scrollLeft = target;
    }
  }

  function scrollToScenes() {
    window.requestAnimationFrame(function () {
      els.sceneSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function setTemp(value, options) {
    var settings = options || {};
    var number = Number(value);
    var kelvin = Math.round(
      clamp(Number.isFinite(number) ? number : MIN, MIN, MAX)
    );

    state.temp = kelvin;

    var rgb = kelvinToRgb(kelvin);
    var hex = hexOf(rgb);
    var name = colorName(kelvin);
    var source = nearestSource(kelvin);
    var rgbString = rgbText(rgb);

    els.hero.style.backgroundColor = rgbString;
    els.heroTemp.textContent = String(kelvin);
    els.heroName.textContent = name;
    els.slider.value = String(kelvin);
    els.sliderValue.textContent = kelvin + 'K';
    els.slider.setAttribute('aria-valuetext', kelvin + 'K，' + name);
    els.input.value = String(kelvin);
    els.rgbVal.textContent = rgbString;
    els.hexVal.textContent = hex;
    els.feelVal.textContent = name;
    els.nearVal.textContent = source.name;
    els.rgbCard.dataset.copy = rgbString;
    els.hexCard.dataset.copy = hex;

    var scene = SCENES.filter(function (item) {
      return item.id === state.sceneId;
    })[0];

    if (settings.origin === 'scene') {
      els.heroSub.textContent = scene
        ? message(
            'sceneEnvSub',
            { scene: scene.name },
            '场景环境色温 · ' + scene.name
          )
        : message('sceneEnvSubPlain', null, '场景环境色温');
    } else {
      els.heroSub.textContent = scene
        ? message(
            'exploringSub',
            { scene: scene.name },
            '自由探索中 · 建议仍为「' + scene.name + '」'
          )
        : message('exploringSubPlain', null, '自由探索色温');
    }

    Array.prototype.forEach.call(els.presetWrap.children, function (chip) {
      chip.classList.toggle(
        'is-active',
        Number(chip.dataset.temp) === kelvin
      );
    });

    if (settings.toast) {
      showToast(settings.toast);
    }

    saveStateSoon();
  }

  function showToast(message, duration) {
    els.toast.textContent = message;
    els.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.remove('is-show');
    }, duration > 0 ? duration : 1600);
  }

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (error) {
      /* 本地文件环境下 localStorage 可能不可用，忽略即可 */
    }
  }

  function saveStateSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 200);
  }

  function loadSavedState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      return data && typeof data === 'object' ? data : null;
    } catch (error) {
      return null;
    }
  }

  function applyInput() {
    var raw = els.input.value.trim();
    var value = Number(raw);

    if (!raw || !Number.isFinite(value) || value < MIN || value > MAX) {
      els.field.classList.add('is-invalid');
      els.input.focus();
      showToast(
        message(
          'invalidTemp',
          { min: MIN, max: MAX },
          '请输入 ' + MIN + ' – ' + MAX + ' 之间的色温'
        )
      );
      return;
    }

    els.field.classList.remove('is-invalid');
    var kelvin = Math.round(value);
    setTemp(kelvin, {
      toast: message(
        'appliedTemp',
        { kelvin: kelvin, name: colorName(kelvin) },
        '已应用 ' + kelvin + 'K · ' + colorName(kelvin)
      )
    });
  }

  function fallbackCopy(text, done) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();

    try {
      document.execCommand('copy');
    } catch (error) {
      /* 忽略：复制失败时仍然给用户反馈 */
    }

    area.remove();
    done();
  }

  function copyValue(card) {
    var text = card.dataset.copy;
    if (!text) return;

    if (window.AndroidClipboard && typeof window.AndroidClipboard.copy === 'function') {
      try {
        window.AndroidClipboard.copy(text);
        return;
      } catch (error) {
        /* 原生剪贴板不可用时走 Web 回退 */
      }
    }

    var done = function () {
      showToast(message('copiedValue', { value: text }, '已复制 ' + text));
    };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function bindEvents() {
    els.slider.addEventListener('input', function () {
      setTemp(els.slider.value);
    });

    els.apply.addEventListener('click', applyInput);

    els.input.addEventListener('input', function () {
      els.field.classList.remove('is-invalid');
    });

    els.input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        applyInput();
      }
    });

    els.tabbar.addEventListener('click', function (event) {
      var tab = event.target.closest('.tab');
      if (!tab) return;
      activateTab(tab.dataset.tab);
    });

    els.tabbar.addEventListener('keydown', function (event) {
      var key = event.key;
      if (
        key !== 'ArrowLeft' &&
        key !== 'ArrowRight' &&
        key !== 'Home' &&
        key !== 'End'
      ) {
        return;
      }

      var buttons = Array.prototype.slice.call(
        els.tabbar.querySelectorAll('.tab')
      );
      if (!buttons.length) return;

      var current = buttons.indexOf(document.activeElement);
      if (current === -1) current = 0;

      var next = current;
      if (key === 'ArrowRight') next = (current + 1) % buttons.length;
      if (key === 'ArrowLeft') {
        next = (current - 1 + buttons.length) % buttons.length;
      }
      if (key === 'Home') next = 0;
      if (key === 'End') next = buttons.length - 1;

      event.preventDefault();
      activateTab(buttons[next].dataset.tab, { focus: true });
    });

    els.sceneScroller.addEventListener('click', function (event) {
      var card = event.target.closest('.scene-card');
      if (!card) return;

      var scene = SCENES.filter(function (item) {
        return item.id === card.dataset.scene;
      })[0];

      if (scene) {
        applyScene(scene, true);
        revealActiveScene(true);
      }
    });

    els.sceneJump.addEventListener('click', scrollToScenes);

    els.presetWrap.addEventListener('click', function (event) {
      var chip = event.target.closest('.preset-chip');
      if (!chip) return;

      var kelvin = Number(chip.dataset.temp);
      setTemp(kelvin, {
        toast: message(
          'switchedTemp',
          { kelvin: kelvin, name: chip.dataset.name },
          '已切换至 ' + kelvin + 'K · ' + chip.dataset.name
        )
      });
    });

    els.atlasGrid.addEventListener('click', function (event) {
      var item = event.target.closest('.atlas-item');
      if (!item) return;

      var kelvin = Number(item.dataset.temp);
      setTemp(kelvin, {
        toast: message(
          'switchedTemp',
          { kelvin: kelvin, name: item.dataset.name },
          '已切换至 ' + kelvin + 'K · ' + item.dataset.name
        )
      });
      activateTab('color', { focus: true });
    });

    els.rgbCard.addEventListener('click', function () {
      copyValue(els.rgbCard);
    });

    els.hexCard.addEventListener('click', function () {
      copyValue(els.hexCard);
    });

    if (els.updateModal) {
      els.updateModal.addEventListener('click', function (event) {
        var target = event.target;
        if (target && target.closest && target.closest('[data-update-dismiss]')) {
          closeUpdateDialog();
        }
      });

      document.addEventListener('keydown', function (event) {
        if (!updateState.modalOpen) return;

        if (event.key === 'Escape') {
          event.preventDefault();
          closeUpdateDialog();
          return;
        }

        if (event.key === 'Tab') {
          var focusables = els.updateModal.querySelectorAll(
            'button:not([disabled])'
          );
          if (!focusables.length) return;
          var first = focusables[0];
          var last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      });
    }

    if (els.footerVersion) {
      els.footerVersion.addEventListener('click', startUpdateCheck);
    }

    window.addEventListener('pagehide', saveState);
  }

  function init() {
    buildTrack();
    applyUiCopy();
    renderTabs();
    renderScenes();
    renderPresets();
    renderAtlas();
    bindEvents();
    window.WBGuide = {
      showToast: showToast,
      formatTemplate: formatTemplate
    };

    var saved = loadSavedState();
    var savedScene = saved
      ? SCENES.filter(function (scene) {
          return scene.id === saved.sceneId;
        })[0]
      : null;
    var defaultScene =
      SCENES.filter(function (scene) {
        return scene.id === CONFIG.defaultSceneId;
      })[0] || SCENES[0];
    var scene = savedScene || defaultScene;

    if (!scene) return;

    applyScene(scene, false);

    var savedTemp = saved ? Number(saved.temp) : NaN;
    var hasValidTemp =
      Number.isFinite(savedTemp) && savedTemp >= MIN && savedTemp <= MAX;
    var kelvin = hasValidTemp ? savedTemp : scene.envRep;

    setTemp(kelvin, {
      origin: kelvin === scene.envRep ? 'scene' : 'manual'
    });

    var initialTab = CONFIG.defaultTab || (TABS[0] && TABS[0].id);
    if (initialTab) {
      activateTab(initialTab, { keepScroll: true });
    }
  }

  init();
})();
