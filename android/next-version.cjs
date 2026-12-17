#!/usr/bin/env node
/* 仅计算下一个版本号，不修改文件也不触发构建。 */
const { next } = require('../prototype/js/version-core.js');

try {
  process.stdout.write(next(process.argv[2], process.argv[3] || 'minor') + '\n');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
