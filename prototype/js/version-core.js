/* =========================================================
   色温白平衡助手 · 版本号规则（浏览器 / Node 共用）
   ---------------------------------------------------------
   支持 X.Y 与 X.Y.Z 两 / 三位版本号。
   常规更新默认加第二位（minor）；很小的更新用 patch 加第三位。
   第一位不自动修改。
   ========================================================= */

(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.WBGuideVersion = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* 更新检查仍沿用宽松解析：GitHub tag 可以带前缀 v 或预发布后缀。
     比较时按数字逐段进行，缺少的段按 0 处理（1.5 == 1.5.0）。 */
  function parse(value) {
    var match = /^v?(\d+(?:\.\d+)*)/i.exec(String(value === undefined || value === null ? '' : value).trim());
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

  function compare(left, right) {
    var length = Math.max(left.parts.length, right.parts.length);
    for (var index = 0; index < length; index += 1) {
      var a = left.parts[index] || 0;
      var b = right.parts[index] || 0;
      if (a > b) return 1;
      if (a < b) return -1;
    }
    return 0;
  }

  /* 构建脚本调用：minor 为默认常规更新，patch 为说明后的第三位小更新。
     X.Y -> 常规 X.(Y+1)，小更新 X.Y.1；X.Y.Z -> 常规 X.(Y+1)，小更新 X.Y.(Z+1)。 */
  function next(current, mode) {
    var kind = String(mode || 'minor').replace(/^--/, '');
    if (kind !== 'minor' && kind !== 'patch') {
      throw new Error('未知版本升级模式：' + kind + '（仅支持 minor / patch）');
    }
    var match = /^(\d+)\.(\d+)(?:\.(\d+))?$/.exec(String(current || '').trim());
    if (!match) {
      throw new Error('无法解析版本号：' + current + '（应为 X.Y 或 X.Y.Z）');
    }
    var major = Number(match[1]);
    var minor = Number(match[2]);
    var patch = match[3] === undefined ? 0 : Number(match[3]);
    if (![major, minor, patch].every(Number.isSafeInteger)) {
      throw new Error('版本号数值超出支持范围：' + current);
    }
    if (kind === 'patch') return major + '.' + minor + '.' + (patch + 1);
    return major + '.' + (minor + 1);
  }

  return { parse: parse, compare: compare, next: next };
});
