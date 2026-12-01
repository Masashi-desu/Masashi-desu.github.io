import { setTimeout as hold } from 'node:timers/promises';
import { recordProductDemo } from './record-product-demo.mjs';

async function recordDemo(page, { url, theme, shot }) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const brand = page.locator('button[data-icon-id="iconyard"]');
  await brand.click();
  await page.locator(`#theme-switch[aria-checked="${theme === 'dark'}"]`).waitFor();
  await page.locator('#grid .icon-path').first().waitFor();
  await page.evaluate(() => document.fonts.ready);

  await shot('new-icon', 2.4, async () => {
    await hold(600);
    await page.getByRole('button', { name: 'アイコンを追加', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('textbox').pressSequentially('Paper Plane', { delay: 65 });
    await dialog.getByRole('button', { name: '作成' }).click();
  });

  // 32マスで設計した紙飛行機の頂点を、実際の描画グリッド上の位置へ変換する。
  const grid = page.getByRole('application', { name: '描画グリッド' });
  const board = await grid.boundingBox();
  async function plot(x, y) {
    const px = board.x + board.width * x / 32;
    const py = board.y + board.height * y / 32;
    await page.mouse.move(px, py, { steps: 16 });
    await hold(180);
    await page.mouse.click(px, py);
    await hold(280);
  }

  await shot('outline', 3.8, async () => {
    for (const [x, y] of [[4, 14], [28, 5], [21, 27], [15, 19], [4, 14]]) {
      await plot(x, y);
    }
    await grid.locator('.icon-path').waitFor();
  });

  await shot('fold', 2.2, async () => {
    await plot(15, 19);
    await plot(28, 5);
    await grid.press('Enter');
    await grid.locator('.icon-path').nth(1).waitFor();
  });

  await shot('fill', 2.6, async () => {
    await page.getByRole('button', { name: 'バケツ', exact: true }).click();
    await plot(21, 18);
    await grid.locator('.icon-fill').waitFor();
    await page.getByRole('button', { name: 'SVGを書き出す' }).hover();
    await hold(700);
  });

  await shot('export', 1.8, async () => {
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'SVGを書き出す' }).click();
    const svg = await download;
    if (!svg.suggestedFilename().endsWith('.svg') || await svg.failure()) {
      throw new Error('SVGを書き出せませんでした');
    }
  });
  await shot('library', 1.6, async () => {
    await brand.click();
    await page.locator('#grid .icon-path').first().waitFor();
    await hold(550);
  });
}

await recordProductDemo('IconYard', 'fill', recordDemo);
