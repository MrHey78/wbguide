const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const prototype = path.resolve(__dirname, '..');
const repo = path.resolve(prototype, '..');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(prototype, 'js', 'data.js'), 'utf8'), sandbox);
const CONFIG = sandbox.window.APP_CONFIG;
const read = (relative, base = prototype) => fs.readFileSync(path.join(base, relative), 'utf8');

test('the fourth tab is 色轮, immediately to the right of 图鉴', () => {
  assert.deepEqual(
    Array.from(CONFIG.tabs, (tab) => [tab.id, tab.label]),
    [['color', '色温'], ['scene', '场景'], ['atlas', '图鉴'], ['wheel', '色轮']]
  );
  assert.ok(CONFIG.tabs.some((tab) => tab.id === CONFIG.defaultTab));
  assert.match(read('index.html'), /id="panel-wheel"/);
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
  assert.ok(refs.includes('js/wheel.js'));
  assert.ok(refs.includes('css/wheel.css'));
  assert.ok(!read('css/wheel.css').match(/url\(\s*['"]?https?:/i));

  const build = read('android/build.sh', repo);
  ['data.js', 'app.js', 'color-core.js', 'version-core.js', 'wheel.js'].forEach((name) => {
    assert.ok(build.includes(name), `build script should package ${name}`);
  });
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
    'js/wheel.js'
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
