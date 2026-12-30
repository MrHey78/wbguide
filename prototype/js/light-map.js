/* =========================================================
   光影时刻 · 主流合规地图选点适配层
   ---------------------------------------------------------
   支持：高德地图（JS API 2.0 / GCJ-02 + 安全密钥）、
         腾讯地图（JavaScript API GL / GCJ-02）、
         百度地图（JS API 4.0 / BD-09）、
         天地图（JS API 4.0 / CGCS2000 ≈ WGS-84）。
   - 源码零 Key：Key 来自构建注入的 window.WBLightMapConfig 或用户设置；
     未提供有效 Key 时调用 onUnavailable，页面保留手输经纬度。
   - 三家国内地图 SDK 只允许在线加载，禁止本地转存。
   - 图钉固定在容器中心，拖动或点击地图取中心坐标，
     经坐标系转换回 WGS-84 后交给 solar-core.js 计算时段。
   ========================================================= */

(function (root) {
  'use strict';

  var solar = root.WBSolar;
  var map = null;
  var loading = false;
  var options = null;
  var provider = null;
  var suppress = false;
  var lastLat = null;
  var lastLng = null;
  var loadedScripts = {};

  function isPlaceholder(value) {
    var text = String(value === undefined || value === null ? '' : value).trim();
    return (
      !text ||
      text.indexOf('请到') >= 0 ||
      text.indexOf('YOUR_') >= 0 ||
      text.indexOf('替换此占位符') >= 0
    );
  }

  function config() {
    return (root.APP_CONFIG && root.APP_CONFIG.light && root.APP_CONFIG.light.map) || {};
  }

  function readCenter() {
    if (!map) return null;
    if (provider === 'amap') {
      var ac = map.getCenter();
      return ac ? { lat: ac.getLat(), lng: ac.getLng() } : null;
    }
    if (provider === 'tmap') {
      var tc = map.getCenter();
      return tc ? { lat: tc.getLat(), lng: tc.getLng() } : null;
    }
    if (provider === 'baidu') {
      var bc = map.getCenter();
      return bc ? { lat: bc.lat, lng: bc.lng } : null;
    }
    if (provider === 'tianditu') {
      var tdc = map.getCenter();
      return tdc ? { lat: tdc.getLat(), lng: tdc.getLng() } : null;
    }
    return null;
  }

  function emitCenter() {
    if (!map || !options || suppress || !solar) return;
    var center = readCenter();
    if (!center || !Number.isFinite(center.lat) || !Number.isFinite(center.lng)) return;
    var wgs = solar.mapToWgs84(provider, center.lat, center.lng);
    var lat = Math.round(wgs.lat * 10000) / 10000;
    var lng = Math.round(wgs.lng * 10000) / 10000;
    if (lastLat === lat && lastLng === lng) return;
    lastLat = lat;
    lastLng = lng;
    if (typeof options.onPick === 'function') {
      options.onPick(lat, lng);
    }
  }

  function centerOn(lat, lng) {
    if (provider === 'amap') {
      map.setCenter([lng, lat]);
    } else if (provider === 'tmap') {
      map.setCenter(new root.TMap.LatLng(lat, lng));
    } else if (provider === 'baidu') {
      map.setCenter(new root.BMap.Point(lng, lat), { noAnimation: true });
    } else if (provider === 'tianditu') {
      map.panTo(new root.T.LngLat(lng, lat));
    }
  }

  function createMap(SDK) {
    var cfg = config();
    var zoom = Number(cfg.zoom) || 12;
    var pt = solar.wgs84ToMap(provider, Number(options.lat), Number(options.lng));
    lastLat = Math.round(Number(options.lat) * 10000) / 10000;
    lastLng = Math.round(Number(options.lng) * 10000) / 10000;

    if (provider === 'amap') {
      map = new SDK.Map(options.container, {
        center: [pt.lng, pt.lat],
        zoom: zoom,
        minZoom: Number(cfg.minZoom) || 4,
        maxZoom: Number(cfg.maxZoom) || 17,
        viewMode: '2D',
        dragEnable: true,
        zoomEnable: true
      });
      map.on('moveend', emitCenter);
      map.on('click', function (event) {
        if (event && event.lnglat) map.setCenter([event.lnglat.lng, event.lnglat.lat]);
      });
    } else if (provider === 'tmap') {
      map = new SDK.Map(options.container, {
        center: new SDK.LatLng(pt.lat, pt.lng),
        zoom: zoom,
        viewMode: '2D',
        pitchable: false,
        rotatable: false
      });
      map.on('center_changed', emitCenter);
      map.on('idle', emitCenter);
      map.on('click', function (event) {
        var target = event && (event.latLng || event.lnglat);
        if (target && target.getLat) map.setCenter(target);
      });
    } else if (provider === 'baidu') {
      map = new SDK.Map(options.container);
      map.centerAndZoom(new SDK.Point(pt.lng, pt.lat), zoom);
      map.addEventListener('moveend', emitCenter);
      map.addEventListener('click', function (event) {
        if (event && event.point) map.setCenter(event.point);
      });
    } else if (provider === 'tianditu') {
      map = new SDK.Map(options.container);
      map.centerAndZoom(new SDK.LngLat(pt.lng, pt.lat), zoom);
      map.addEventListener('moveend', emitCenter);
      map.addEventListener('click', function (event) {
        if (event && event.lnglat) map.panTo(event.lnglat);
      });
    }

    if (typeof options.onReady === 'function') options.onReady();
  }

  function loadScript(src, cacheKey) {
    if (loadedScripts[cacheKey]) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.setAttribute('data-wb-map-sdk', cacheKey);
      script.onload = function () {
        loadedScripts[cacheKey] = true;
        resolve();
      };
      script.onerror = function () {
        script.remove();
        reject(new Error('map-sdk-network-error'));
      };
      document.head.appendChild(script);
    });
  }

  function waitFor(check, timeoutMs) {
    var limit = timeoutMs || 8000;
    var start = Date.now();
    return new Promise(function (resolve, reject) {
      (function poll() {
        try {
          if (check()) {
            resolve();
            return;
          }
        } catch (error) {
          /* SDK 尚未就绪 */
        }
        if (Date.now() - start > limit) {
          reject(new Error('map-sdk-not-ready'));
          return;
        }
        setTimeout(poll, 60);
      })();
    });
  }

  function loadSDK(p, key, code) {
    if (p === 'amap') {
      if (!isPlaceholder(code)) root._AMapSecurityConfig = { securityJsCode: code };
      return loadScript('https://webapi.amap.com/loader.js', 'amap-loader').then(function () {
        return waitFor(function () {
          return root.AMapLoader && typeof root.AMapLoader.load === 'function';
        });
      }).then(function () {
        return root.AMapLoader.load({ key: key, version: '2.0' });
      });
    }
    if (p === 'tmap') {
      var tmapKey = 'tmap:' + key;
      return loadScript(
        'https://map.qq.com/api/gljs?v=1.exp&key=' + encodeURIComponent(key),
        tmapKey
      ).then(function () {
        return waitFor(function () {
          return root.TMap && root.TMap.Map && root.TMap.LatLng;
        });
      }).then(function () {
        return root.TMap;
      });
    }
    if (p === 'baidu') {
      var baiduKey = 'baidu:' + key;
      return loadScript(
        'https://api.map.baidu.com/api?v=4.0&ak=' + encodeURIComponent(key),
        baiduKey
      ).then(function () {
        return waitFor(function () {
          return root.BMap && root.BMap.Map && root.BMap.Point;
        });
      }).then(function () {
        return root.BMap;
      });
    }
    if (p === 'tianditu') {
      var tdtKey = 'tianditu:' + key;
      return loadScript(
        'https://api.tianditu.gov.cn/api?v=4.0&tk=' + encodeURIComponent(key),
        tdtKey
      ).then(function () {
        return waitFor(function () {
          return root.T && root.T.Map && root.T.LngLat;
        });
      }).then(function () {
        return root.T;
      });
    }
    return Promise.reject(new Error('unsupported-provider'));
  }

  function init(opts) {
    options = opts || {};
    if (map) return true;
    if (loading) return false;

    var injected = root.WBLightMapConfig || {};
    var p = String(options.provider || injected.provider || config().defaultProvider || 'amap');
    var key = String(options.key || '').trim();
    var code = String(options.securityJsCode || '').trim();
    if (isPlaceholder(key)) {
      if (typeof options.onUnavailable === 'function') options.onUnavailable();
      return false;
    }

    var node = typeof options.container === 'string'
      ? document.getElementById(options.container)
      : options.container;
    if (!node) return false;
    var rect = node.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) {
      /* 容器尚未显示（所在页签隐藏），等切到该页签后再初始化 */
      return false;
    }

    loading = true;
    provider = p;
    loadSDK(p, key, code)
      .then(function (SDK) {
        loading = false;
        createMap(SDK);
      })
      .catch(function (error) {
        loading = false;
        map = null;
        if (typeof options.onError === 'function') {
          options.onError(error && error.message ? error.message : 'map-load-failed');
        }
        if (typeof options.onUnavailable === 'function') options.onUnavailable();
      });
    return false;
  }

  function setCoordinate(wgsLat, wgsLng) {
    if (!map || !solar || !provider) return false;
    var pt = solar.wgs84ToMap(provider, Number(wgsLat), Number(wgsLng));
    lastLat = Math.round(Number(wgsLat) * 10000) / 10000;
    lastLng = Math.round(Number(wgsLng) * 10000) / 10000;
    suppress = true;
    try {
      centerOn(pt.lat, pt.lng);
    } catch (error) {
      /* 忽略地图失效，保留手动坐标输入 */
    }
    setTimeout(function () {
      suppress = false;
    }, 400);
    return true;
  }

  function destroy() {
    if (map) {
      try {
        if (typeof map.destroy === 'function') map.destroy();
      } catch (error) {
        /* ignore */
      }
    }
    map = null;
    provider = null;
    loading = false;
    options = null;
    suppress = false;
    var node = document.getElementById('ltMap');
    if (node) node.innerHTML = '';
  }

  root.WBLightMap = {
    init: init,
    setCoordinate: setCoordinate,
    destroy: destroy,
    isReady: function () { return !!map; },
    getProvider: function () { return provider; },
    isPlaceholder: isPlaceholder
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
