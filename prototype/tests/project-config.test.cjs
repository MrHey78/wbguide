const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const solar = require('../js/solar-core.js');

const prototype = path.resolve(__dirname, '..');
const repo = path.resolve(prototype, '..');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(prototype, 'js', 'data.js'), 'utf8'), sandbox);
const CONFIG = sandbox.window.APP_CONFIG;
const read = (relative, base = prototype) => fs.readFileSync(path.join(base, relative), 'utf8');

test('the tabs are 色温 / 场景 / 图鉴 / 色轮 / 光影 in order', () => {
  assert.deepEqual(
    Array.from(CONFIG.tabs, (tab) => [tab.id, tab.label]),
    [['color', '色温'], ['scene', '场景'], ['atlas', '图鉴'], ['wheel', '色轮'], ['light', '光影']]
  );
  assert.ok(CONFIG.tabs.some((tab) => tab.id === CONFIG.defaultTab));
  assert.match(read('index.html'), /id="panel-wheel"/);
  assert.match(read('index.html'), /id="panel-light"/);
});

test('all wheel copy and rule parameters live in data.js', () => {
  const ui = CONFIG.ui.wheel;
  [
    'studioTitle', 'wheelTip', 'currentTitle', 'nameKicker', 'copyHsl',
    'harmoniesTitle', 'paletteNote', 'standardsSummary', 'standardsBody',
    'deckAria', 'previous', 'next', 'toastCopiedHsl', 'toastCopyFailed'
  ].forEach((key) => assert.ok(typeof ui[key] === 'string' && ui[key].length > 0, key));

  const html = read('index.html');
  assert.ok(!html.includes('调色台'), 'panel markup is rendered from data.js');
  assert.ok(!html.includes('推荐配色'));
  assert.ok(!html.includes('色环研究所'));
  assert.ok(!html.includes('HUE STUDIO'));

  const runtime = read('js/wheel.js') + read('js/color-core.js') + read('js/app.js');
  assert.ok(!runtime.includes('色环研究所'));
  assert.ok(!runtime.includes('HUE STUDIO'));
  assert.ok(!runtime.includes('青柠绿'));

  assert.equal(CONFIG.wheel.harmonyRules.length, 5);
  assert.equal(CONFIG.wheel.namedColors.length, 139);
  assert.deepEqual(JSON.parse(JSON.stringify(CONFIG.wheel.defaultColor)), { h: 207, s: 42, l: 43 });
  CONFIG.wheel.harmonyRules.forEach((rule) => {
    assert.ok(rule.id && rule.title && rule.en && rule.description);
    assert.ok(Array.isArray(rule.roles) || typeof rule.roles === 'object');
  });
});

test('the merged app stays offline and references only local runtime assets', () => {
  const html = read('index.html');
  const refs = Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g), (match) => match[1]);
  refs.filter((ref) => !ref.startsWith('data:') && !ref.startsWith('#')).forEach((ref) => {
    assert.ok(!/^https?:/i.test(ref), `remote reference ${ref}`);
    assert.ok(fs.existsSync(path.join(prototype, ref)), `missing ${ref}`);
  });
  assert.ok(refs.includes('js/color-core.js'));
  assert.ok(refs.includes('js/version-core.js'));
  assert.ok(refs.includes('js/solar-core.js'));
  assert.ok(refs.includes('js/tz-lookup.js'));
  assert.ok(refs.includes('js/time-core.js'));
  assert.ok(refs.includes('js/city-lookup.js'));
  assert.ok(refs.includes('js/wheel.js'));
  assert.ok(refs.includes('js/map-config.js'));
  assert.ok(refs.includes('js/light-map.js'));
  assert.ok(refs.includes('js/light.js'));
  assert.ok(refs.includes('css/wheel.css'));
  assert.ok(refs.includes('css/light.css'));
  assert.ok(!read('css/wheel.css').match(/url\(\s*['"]?https?:/i));
  assert.ok(!read('css/light.css').match(/url\(\s*['"]?https?:/i));
  assert.ok(!html.includes('_TMapSecurityConfig'));

  const build = read('android/build.sh', repo);
  ['data.js', 'app.js', 'color-core.js', 'version-core.js', 'tz-lookup.js', 'time-core.js', 'solar-core.js', 'city-lookup.js', 'wheel.js', 'map-config.js', 'light-map.js', 'light.js'].forEach((name) => {
    assert.ok(build.includes(name), `build script should package ${name}`);
  });
  assert.ok(build.includes('secrets.env'), 'build script should support build-time key injection');
  assert.ok(build.includes('WBGUIDE_INJECT_MAP_KEYS'), 'key injection must be explicit opt-in');
  assert.ok(build.includes('if [ "${WBGUIDE_INJECT_MAP_KEYS:-0}" = "1" ]'), 'key injection must be off by default');
  const ignore = read('.gitignore', repo);
  ['android/secrets.env', '**/secrets.env', '**/secrets.env.*', '!**/*.env.example', '.workbuddy/', '*.key', '*.pem'].forEach((pattern) => {
    assert.ok(ignore.includes(pattern), pattern);
  });
});

test('multi-provider map configuration ships placeholders only, never a real key', () => {
  const cfg = read('js/map-config.js');
  assert.ok(cfg.includes('请到高德地图开放平台自行申请 Web 端 Key 并替换此占位符'));
  assert.ok(cfg.includes('请到腾讯位置服务控制台自行申请 Key 并替换此占位符'));
  assert.ok(cfg.includes('请到百度地图开放平台自行申请浏览器端 AK 并替换此占位符'));
  assert.ok(cfg.includes('请到天地图控制台自行申请浏览器端 tk 并替换此占位符'));
  assert.ok(!/AIza|[?&](?:key|ak|tk)=[A-Za-z0-9_-]{10,}/.test(cfg), 'source config must not embed a map key');
  assert.deepEqual(
    Array.from(CONFIG.light.map.providers, (p) => p.id),
    ['amap', 'tmap', 'baidu', 'tianditu']
  );
  const adapter = read('js/light-map.js');
  [
    'https://webapi.amap.com/loader.js',
    'https://map.qq.com/api/gljs?v=1.exp&key=',
    'https://api.map.baidu.com/api?v=4.0&ak=',
    'https://api.tianditu.gov.cn/api?v=4.0&tk='
  ].forEach((url) => assert.ok(adapter.includes(url), url));
  const secrets = read('android/secrets.env.example', repo);
  ['AMAP_WEB_KEY', 'TMAP_WEB_KEY', 'BAIDU_WEB_AK', 'TIANDITU_WEB_TK', 'MAP_PROVIDER'].forEach((k) => {
    assert.ok(secrets.includes(k), k);
  });
  assert.ok(read('android/build.sh', repo).includes('TIANDITU_WEB_TK'));
});

test('wbguide does not load or reference poline / node_modules in runtime sources', () => {
  const files = [
    'index.html',
    'css/styles.css',
    'css/wheel.css',
    'js/data.js',
    'js/app.js',
    'js/color-core.js',
    'js/version-core.js',
    'js/tz-lookup.js',
    'js/time-core.js',
    'js/solar-core.js',
    'js/city-lookup.js',
    'js/wheel.js',
    'js/map-config.js',
    'js/light-map.js',
    'js/light.js',
    'css/light.css'
  ];
  files.forEach((file) => {
    const content = read(file).toLowerCase();
    assert.ok(!content.includes('poline'), `${file} mentions poline`);
    assert.ok(!content.includes('node_modules'), `${file} mentions node_modules`);
  });
  assert.ok(!fs.existsSync(path.join(repo, 'node_modules', 'poline')));
  assert.ok(!fs.existsSync(path.join(repo, 'node_modules')));
  assert.ok(!fs.existsSync(path.join(repo, 'package.json')));
});

test('no standalone 色环研究所 page remains in the merged project', () => {
  assert.ok(!fs.existsSync(path.join(repo, 'hsl-wheel')));
  const runtime = read('index.html') + read('js/data.js') + read('css/wheel.css');
  assert.ok(!runtime.includes('色环研究所'));
  assert.ok(!runtime.includes('HUE STUDIO'));
});

test('all light-hour copy and thresholds live in data.js and solar-core stays copy-free', () => {
  const ui = CONFIG.ui.light;
  [
    'statusKicker', 'statusLocalBadge', 'statusInCarry', 'locateTitle', 'mapTip', 'dateLabel',
    'mapProviderLabel', 'mapKeyPlaceholder', 'mapProviderHintFallback',
    'ruleAltitudeShort', 'ruleClockHourShort', 'ruleClockMinuteShort',
    'customSummary', 'customHint', 'blueStartLabel', 'blueEndLabel', 'goldEndLabel',
    'clockOffsetLabel', 'periodsTitle', 'periodNameAria',
    'copyRowTemplate', 'copyAria', 'sunTitle', 'noteSummary', 'statusNone',
    'noteAltitude', 'noteStandards', 'noteClock', 'noteCommon', 'noteSourcesTitle',
    'timeZoneLabel', 'timeZoneAuto', 'timeZoneHintAuto', 'timeZoneHintManual', 'mapLoading',
    'locationCity'
  ].forEach((key) => assert.ok(typeof ui[key] === 'string' && ui[key].length > 0, key));
  assert.equal(ui.adviceLink, undefined, 'bottom-right advice link was removed');
  assert.deepEqual(Object.keys(ui.periodNames), solar.PERIOD_IDS);
  assert.deepEqual({ ...CONFIG.light.rules.altitude.angles }, { blueStart: -6, blueEnd: -4, goldEnd: 6 });
  assert.equal(CONFIG.light.rules.altitude.thresholds.morningBlueStart, -6);
  assert.equal(CONFIG.light.rules.altitude.thresholds.morningBlueEnd, -4);
  assert.equal(CONFIG.light.rules.altitude.thresholds.eveningBlueEnd, -6);
  assert.equal(CONFIG.light.rules.clock.offsetMinutes, 60);
  assert.equal(CONFIG.light.places, undefined, 'preset places were removed');
  assert.match(ui.statusKicker, /高度角口径/, 'status must disclose it follows altitude periods');
  assert.match(ui.noteAltitude, /PhotoPills/, 'photography default must be attributed');
  assert.match(ui.noteAltitude, /不是国家标准/);
  assert.match(ui.noteStandards, /民用晨昏蒙影/);
  assert.match(ui.noteStandards, /-12°/);
  assert.match(ui.noteStandards, /-18°/);
  assert.match(ui.noteStandards, /GB\/T 35231-2017/);
  assert.match(ui.noteCommon, /72/);
  assert.match(ui.noteCommon, /拍摄地时区/);
  assert.match(ui.noteCommon, /GeoNames/);
  assert.match(ui.noteCommon, /\+1/);
  assert.match(ui.periodsMeta, /次日/);
  assert.match(ui.statusLocalBadge, /拍摄地当地时间/);
  assert.match(ui.noteCommon, /中天/);
  assert.ok(!ui.customHint.includes('巧摄口径'), 'do not claim PlanIt uses the same default thresholds');
  assert.ok(ui.noteStandards.includes('-6°'), 'civil twilight reference must be present');
  assert.ok(Array.isArray(CONFIG.light.references), 'visible source references must be configured');
  assert.equal(CONFIG.light.references.length, 8);
  CONFIG.light.references.forEach((label) => {
    assert.equal(typeof label, 'string');
    assert.ok(label.length > 0 && !/^https?:/i.test(label), 'sources must render as plain text');
  });
  const sources = CONFIG.light.references.join('\n');
  ['NOAA', '中国气象局', '全国科学技术名词审定委员会', 'PhotoPills', 'GB/T 35231-2017', 'GeoNames'].forEach((label) => {
    assert.ok(sources.includes(label), label);
  });
  assert.equal(ui.noteSourcesTitle, '可复核来源');

  const light = read('js/light.js');
  assert.ok(light.includes('<details class="lt-custom"'));
  assert.ok(light.includes('<details class="lt-note"'));
  assert.ok(light.includes('<div class="lt-period-grid">'));
  assert.ok(light.includes('class="lt-rule-tag'));
  assert.ok(light.includes("event.target.closest('.lt-rule-tag[data-copy]')"));
  assert.ok(!light.includes('copyTemplate'), 'copies concrete row time, not a generic 时段 summary');
  assert.ok(!light.includes('class="lt-period-grid" data-copy'), 'period grid itself must not be a copy target');
  assert.ok(light.includes('.lt-period-name[data-scene]'));
  assert.ok(light.includes('id="ltNoteStandards"'));
  assert.ok(light.includes('id="ltNoteSources"'));
  assert.ok(light.includes('id="ltTimeZone"'));
  assert.ok(light.includes('computeDayInZone'));
  assert.ok(fs.existsSync(path.join(prototype, 'js', 'tz-lookup-LICENSE.txt')));
  assert.ok(fs.existsSync(path.join(prototype, 'js', 'city-lookup-LICENSE.txt')));
  assert.ok(!light.includes('target="_blank"'), 'source list must not render hyperlinks');
  assert.ok(!light.includes('lt-advice-link'));
  assert.ok(!read('css/light.css').includes('.lt-advice-link'));
  assert.ok(!light.includes('清晨蓝调'));
  assert.ok(!light.includes('当日无此时段'));
  assert.ok(!light.includes('口径与精度说明'));

  const core = read('js/solar-core.js')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/[\u4e00-\u9fff]/.test(core), 'solar-core.js code contains no Chinese UI copy');
});
