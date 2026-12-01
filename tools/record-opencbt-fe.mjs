import { setTimeout as hold } from 'node:timers/promises';
import { recordProductDemo } from './record-product-demo.mjs';

async function recordDemo(page, { url, theme, shot }) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const collection = page.getByRole('combobox', { name: '公開問題集' });
  const sample = '2022年12月公表 サンプル問題';
  const ready = collection.and(page.locator(':enabled'));
  const reload = button('再読込み');
  await ready.or(reload).first().waitFor({ timeout: 120000 });
  if (!await ready.isVisible()) {
    await reload.click();
    await ready.waitFor({ timeout: 120000 });
  }
  await page.getByRole('complementary').getByRole('button', {
    name: theme === 'light' ? 'ライトモード' : 'ダークモード'
  }).click();
  await page.locator(`html[data-theme="${theme}"]`).waitFor();
  await page.evaluate(() => document.fonts.ready);

  await shot('menu', 3, async () => {
    await hold(800);
    await collection.selectOption({ label: sample });
    await page.getByRole('button', { name: /^なし 正答表示/ }).click();
    await hold(400);
    await button('開始前の説明へ').click();
    await page.getByRole('heading', { name: '開始前の確認' }).waitFor();
  });

  // 問題冊子や数式のダウンロード待ちを映像の外に置く。
  await button('準備して開始').click();
  const second = button('問題 2、未解答');
  await second.waitFor({ timeout: 120000 });
  await shot('question', 3.2, async () => {
    await second.click();
    await page.getByRole('heading', { name: /^問題 2\s/ }).waitFor();
    await hold(850);
    await page.locator('label.answer-choice').filter({ hasText: '原文の「エ」' }).click();
    await button('問題 2、解答済み').waitFor();
  });
  await shot('answer', 2.6, async () => {
    await button('正答を見る').click();
    await page.getByRole('heading', { name: /^正答：エ/ }).waitFor();
    await hold(700);
  });

  await button('詳細解説を見る').click();
  const lesson = page.frameLocator('iframe[title="2進数変換・余りと商を1処理ずつ"]');
  const next = lesson.getByRole('button', { name: '次へ' });
  await next.waitFor();
  await shot('binary', 4.2, async () => {
    for (let i = 0; i < 4; i++) {
      await next.click();
      await hold(400);
    }
    // 流れ図と、処理に応じて更新された配列の両方をposterに収める。
    await lesson.getByRole('region', { name: /^流れ図と配列/ }).scrollIntoViewIfNeeded();
    await hold(750);
  });
  await shot('review', 2, async () => {
    await button('通常解説へ戻る').click();
    await page.getByRole('heading', { name: /^正答：エ/ }).waitFor();
  });
}

await recordProductDemo('OpenCBT FE', 'binary', recordDemo);
