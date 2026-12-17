const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const V = require('../js/version-core.js');
const prototype = path.resolve(__dirname, '..');
const repo = path.resolve(prototype, '..');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(prototype, 'js', 'data.js'), 'utf8'), sandbox);
const CONFIG = sandbox.window.APP_CONFIG;

test('three-part versions parse, display and compare numerically', () => {
  assert.equal(CONFIG.version, '1.5.1');
  assert.equal(V.parse('v1.5.1').text, '1.5.1');
  assert.deepEqual(Array.from(V.parse('v1.5.1').parts), [1, 5, 1]);
  assert.equal(V.parse('1.5.1-beta.2').text, '1.5.1');
  assert.equal(V.parse('not-a-version'), null);

  const ascending = ['1.4', '1.5', '1.5.0', '1.5.1', '1.5.2', '1.5.10', '1.6', '2.0'];
  for (let i = 0; i < ascending.length - 1; i += 1) {
    assert.ok(V.compare(V.parse(ascending[i]), V.parse(ascending[i + 1])) <= 0, ascending[i] + ' → ' + ascending[i + 1]);
  }
  assert.equal(V.compare(V.parse('1.5'), V.parse('1.5.0')), 0);
  assert.equal(V.compare(V.parse('1.5.1'), V.parse('1.5')), 1);
});

test('regular updates bump the second number; documented tiny updates bump the third', () => {
  assert.equal(V.next('1.5'), '1.6');
  assert.equal(V.next('1.5.1'), '1.6');
  assert.equal(V.next('1.5', 'minor'), '1.6');
  assert.equal(V.next('1.5', 'patch'), '1.5.1');
  assert.equal(V.next('1.5.1', '--patch'), '1.5.2');
  assert.equal(V.next('1.5.9', 'patch'), '1.5.10');
  assert.throws(() => V.next('1.5', 'major'), /未知版本升级模式/);
  assert.throws(() => V.next('1.5.1.2', 'minor'), /无法解析版本号/);
});

test('build script supports the same version rules without building', () => {
  const script = path.join(repo, 'android', 'next-version.cjs');
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  const regular = run('1.5.1');
  assert.equal(regular.status, 0);
  assert.equal(regular.stdout.trim(), '1.6');
  const tiny = run('1.5', 'patch');
  assert.equal(tiny.status, 0);
  assert.equal(tiny.stdout.trim(), '1.5.1');
  assert.notEqual(run('1.5', 'nonsense').status, 0);

  const build = fs.readFileSync(path.join(repo, 'android', 'build.sh'), 'utf8');
  assert.match(build, /--patch/);
  assert.match(build, /^MODE="minor"$/m);
  assert.ok(build.includes('^[0-9]+\\.[0-9]+(\\.[0-9]+)?$'), 'manifest parser accepts two or three parts');
  assert.ok(build.includes('next-version.cjs'));
  assert.ok(build.includes('version-core.js'));
  assert.ok(build.includes('$PROTOTYPE/assets'));
  assert.ok(!build.includes('MINOR="${CURRENT_NAME#*.}"'), 'no two-part-only arithmetic remains');
});
