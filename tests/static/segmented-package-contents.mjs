/**
 * 目的: スクロールライブラリを配布アーカイブ単体で利用できることを検証する。
 * 期待値: CSSと型定義が同梱され、ESMが副作用なく読み込め、TypeScript利用例が型検査を通る。
 * 検証方法: 一時ディレクトリにnpm packを展開し、Node.jsのimportとtscで検査する。
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { packSegmentedScroll, root } from '../fixtures/segmented-scroll/pack.mjs';

const { temp, manifest } = await packSegmentedScroll('contents');
assert.ok(manifest.files.some(file => file.path === 'index.d.ts'));
assert.ok(manifest.files.some(file => file.path === 'styles.css'));
assert.ok(manifest.files.every(file => !file.path.includes('node_modules') && !file.path.startsWith('site/')));
const packed = join(temp, 'package');
const api = await import(pathToFileURL(join(packed, 'index.js')));
assert.equal(api.version, manifest.version);
assert.equal(globalThis.MDWSegmentedScroll, undefined, 'ESM import has no browser-global side effects');
assert.equal(typeof api.createScrollController, 'function');
await mkdir(join(temp, 'node_modules/@masahi-desu'), { recursive: true });
await symlink(packed, join(temp, 'node_modules/@masahi-desu/segmented-scroll'));
await cp(join(root, 'tests/fixtures/segmented-scroll/consumer.mts'), join(temp, 'consumer.mts'));
execFileSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '--noEmit', '--strict', '--target', 'ES2022', '--module', 'NodeNext', '--moduleResolution', 'NodeNext', join(temp, 'consumer.mts')], { stdio: 'inherit' });
console.log('Packed manifest, ESM and TypeScript consumer passed.');
