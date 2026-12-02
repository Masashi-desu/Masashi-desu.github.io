/**
 * 目的: Barticalの配信用アイコン、appcast、製品一覧の参照を検証する。
 * 期待値: SVGが存在し、PNGは用途ごとの寸法を持ち、appcastは1.0.0(1)の情報更新を示す。
 * 検証方法: サイトのファイルをNode.jsから直接読み取る。
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const products = new URL('../../site/products/', import.meta.url);
const asset = name => new URL(`Bartical/${name}`, products);

test('Bartical ships the launcher SVG and correctly sized PNG icons', () => {
  assert.ok(existsSync(asset('BarticalIconBody.svg')));
  for (const [file, size] of [
    ['BarticalAppIcon.png', 256], ['BarticalCatalogIcon.png', 222], ['BarticalFavicon.png', 32]
  ]) {
    const data = readFileSync(asset(file));
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file);
    assert.equal(data.readUInt32BE(16), size, file);
    assert.equal(data.readUInt32BE(20), size, file);
  }
});

test('Bartical appcast describes the unreleased informational update', () => {
  const xml = readFileSync(asset('appcast.xml'), 'utf8');
  assert.ok(xml.includes('<sparkle:shortVersionString>1.0.0</sparkle:shortVersionString>'));
  assert.ok(xml.includes('<sparkle:version>1</sparkle:version>'));
  assert.ok(xml.includes('<sparkle:informationalUpdate/>'));
  assert.ok(!xml.includes('<enclosure'));
});

test('Bartical product cards reference the application and catalog icons', () => {
  const index = JSON.parse(readFileSync(new URL('index.json', products), 'utf8'));
  const product = index.find(item => item.dir === 'Bartical/');
  assert.equal(product?.image, 'BarticalAppIcon.png');
  assert.equal(product.catalog_image, 'BarticalCatalogIcon.png');
});
