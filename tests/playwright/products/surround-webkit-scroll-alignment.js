/**
 * 目的: モバイルWebKitでSurroundの02から04へ移動したときの停止位置を検証する。
 * 期待値: 移動完了後、04の上端が画面上端から1 CSS px以内に収まる。
 * 検証方法: Viteで配信し、3D描画を除外した横向きのタッチ端末で04のナビボタンを押す。
 */
const assert = require('node:assert/strict');
const { webkit } = require('playwright');
const { SurroundPage } = require('../pages/surround-page');
const { getAvailablePort, startVite, stopProcess, waitForServer } = require('../support/vite-server');

async function main() {
  const port = await getAvailablePort();
  const url = `http://127.0.0.1:${port}/products/Surround1x0-AKDK/index.html?from=home#surround-02`;
  const server = startVite('dev', port);
  let browser;
  try {
    await waitForServer(url);
    browser = await webkit.launch();
    const page = await browser.newPage({ viewport: { width: 874, height: 402 }, isMobile: true, hasTouch: true });
    const surround = new SurroundPage(page);
    await page.route('**/surround-3d.js', route => route.fulfill({ contentType: 'application/javascript', body: '' }));
    await page.goto(url);
    await surround.waitForNavigation();
    await surround.numberedButton('04').click();
    await surround.waitForNavigation();
    const top = await surround.sectionTop(4);
    assert.ok(Math.abs(top) <= 1, `WebKit stopped with section 04 at ${top}px`);
    console.log('Surround section 04 aligned in mobile WebKit.');
  } finally {
    await browser?.close();
    await stopProcess(server);
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
