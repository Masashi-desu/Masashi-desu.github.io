import { setTimeout as hold } from 'node:timers/promises';
import { recordProductDemo } from './record-product-demo.mjs';

const keyboardRepo = 'https://github.com/Masashi-desu/Surround1x0-AKDK';
const layoutPath = 'config/info.json';
const readyStage = '[data-preview-stage][data-preview-status="ready"][data-preview-rendered="true"]';
const renderedCanvas = 'canvas[data-preview-frame="1"]';
// 青系3色の明度を分け、ほぼ補色のアンバーは小さな触覚マークだけに使う。
const palette = { shell: '#405873', hat: '#c8d7e8', ink: '#1f3046', homing: '#9a622c' };

async function editModel(page, edit) {
  const previous = await page.locator(readyStage).getAttribute('data-preview-request-id');
  await edit();
  await page.locator(`${readyStage}:not([data-preview-request-id="${previous}"]) ${renderedCanvas}`).waitFor();
}

async function setValue(page, field, value) {
  if ((await field.inputValue()).toLowerCase() === value.toLowerCase()) return;
  await editModel(page, async () => {
    await field.fill(value);
    await field.blur();
  });
  const actual = await field.inputValue();
  const matches = await field.getAttribute('type') === 'number'
    ? Number(actual) === Number(value) : actual.toLowerCase() === value.toLowerCase();
  if (!matches) throw new Error(`入力値が反映されませんでした: ${field} (${value} → ${actual})`);
}

// 紹介ページで見出しと重ならないよう、モデルを編集画面の上寄りに置く。
const modelOffset = { x: -65, y: -150 };

async function dragPreview(page, dx, dy, button = 'left') {
  const canvas = await page.locator(`${readyStage} canvas`).boundingBox();
  const x = canvas.x + canvas.width / 2 + (button === 'left' ? modelOffset.x : 0);
  const y = canvas.y + canvas.height / 2 + (button === 'left' ? modelOffset.y : 0);
  await page.mouse.move(x, y);
  await page.mouse.down({ button });
  await page.mouse.move(x + dx, y + dy, { steps: 12 });
  await page.mouse.up({ button });
  await hold(220);
}

async function recordDemo(page, { url, theme, shot }) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.locator(`html[data-theme="${theme}"] ${readyStage} ${renderedCanvas}`).waitFor();
  const shape = page.getByRole('combobox', { name: /^形のベース/ });
  const chooseShape = (label) => editModel(page, () => shape.selectOption({ label }));
  const number = (name) => page.getByRole('spinbutton', { name, exact: true });
  const color = (name) => page.getByRole('textbox', { name: new RegExp('^' + name) });
  const panel = (name, open) => page.getByRole('button', {
    name: name + (open ? 'を展開' : 'を折りたたむ'), exact: true
  }).click();
  // 最初は公開版の新規プロジェクトそのもの。標準の横長バーから編集を始める。
  await page.evaluate(() => document.fonts.ready);
  await shot('original', 1, async () => {
    await hold(350);
    await panel('指の目印', true);
  });
  const homingLength = number('目印の長さ');
  const barWidth = Number(await number('目印の太さ').inputValue());
  const barLength = Number(await homingLength.inputValue());
  if (barLength <= barWidth) throw new Error('初期ホーミングが横長バーか確認してください');
  console.log(`  初期ホーミング ${barLength} × ${barWidth} mm`);
  await homingLength.focus();
  await hold(800); // 編集欄に対応する視点が落ち着いてから形を比較する。
  await shot('stock-homing', 2, async () => {
    await hold(550);
    // 幅以下まで長さを縮めると、両端の丸みが重なって円形になる。
    await setValue(page, homingLength, String(Math.floor(barWidth * 10) / 10));
    await hold(350);
  });
  await shot('restore-bar', 1, () => setValue(page, homingLength, String(barLength)));
  await panel('指の目印', false);
  await panel('キーキャップの形', true);
  // ベースを選ぶ前には、色・寸法・印字を仕込まない。すべての編集をカット内で行う。
  await shot('typewriter-default', 1.8, async () => {
    await chooseShape('タイプライター');
    await dragPreview(page, modelOffset.x, modelOffset.y, 'right');
    await hold(650);
  });
  await shot('typewriter-radius', 1.4, () => setValue(page, number('R'), '4'));
  await panel('キートップ', true);
  await shot('typewriter-rim', 1.4, () => setValue(page, color('キーリムの色'), palette.shell));
  await panel('キートップ', false);
  await shot('shell', 1.4, async () => {
    await chooseShape('カスタムシェル');
    await dragPreview(page, 28, -12);
  });
  await shot('low-profile', 1.4, async () => {
    await setValue(page, number('上面中央の高さ'), '4.5');
    await dragPreview(page, -10, -14);
  });
  const taper = number('上面のすぼまり');
  await taper.focus();
  await hold(800);
  await shot('shoulders', 1.8, async () => {
    await hold(450);
    await setValue(page, taper, '0.93');
    await hold(350);
  });
  await shot('wide', 1.4, async () => {
    await setValue(page, number('キーサイズ'), '1.5');
    await dragPreview(page, 18, 18);
  });
  await panel('トップハット', true);
  const hat = page.getByRole('region', { name: 'トップハット', exact: true });
  await shot('top-hat', 1.4, async () => {
    await editModel(page, () => hat.getByRole('checkbox', { name: /^トップハットを付ける/ }).check());
    const separate = hat.getByRole('checkbox', { name: /^本体と色を分ける/ });
    if (!await separate.isChecked()) await editModel(page, () => separate.check());
    await setValue(page, color('トップハットの色'), palette.hat);
  });
  await shot('color', 1.2, () => setValue(page, color('本体の色'), palette.shell));
  await shot('hat-profile', 1.8, async () => {
    await setValue(page, hat.getByRole('spinbutton', { name: '高さ', exact: true }), '0.9');
    await setValue(page, hat.locator('input[type=number][data-field=topHatTopWidth]'), '21.6');
    await setValue(page, hat.locator('input[type=number][data-field=topHatTopDepth]'), '12.6');
    await setValue(page, number('上面のR'), '2.4');
    await dragPreview(page, -18, -22);
  });
  await panel('印字', true);
  await shot('legend', 2, async () => {
    await setValue(page, page.getByRole('textbox', { name: /^入れる文字/ }), 'Shift');
    await setValue(page, number('印字の大きさ'), '3.7');
    await setValue(page, color('印字の色'), palette.ink);
    await dragPreview(page, 26, 22);
  });
  await panel('指の目印', true);
  await shot('homing-finish', 1.4, async () => {
    await setValue(page, color('目印の色'), palette.homing);
    await setValue(page, number('目印の高さ'), '0.35');
    await setValue(page, number('目印の太さ'), '0.75');
  });
  await shot('homing', 1.4, async () => {
    await setValue(page, homingLength, '6.4');
    await dragPreview(page, -24, -12);
  });

  await shot('github', 1.4, async () => {
    await page.getByRole('button', { name: '配置', exact: true }).click();
    await page.getByRole('textbox', { name: /^GitHub URL/ }).fill(keyboardRepo);
    await hold(400);
    await page.getByRole('button', { name: 'GitHubから読み込む' }).click();
  });
  const candidate = page.getByRole('button', { name: layoutPath, exact: true });
  const error = page.locator('[data-keyboard-import-status].is-error');
  await candidate.or(error).waitFor({ timeout: 90000 });
  if (await error.isVisible()) throw new Error(await error.innerText());
  await shot('layout-file', 0.8, async () => {
    await candidate.hover();
    await hold(350);
    await candidate.click();
  });
  await page.locator(`${readyStage}[data-preview-mode="keyboard"] ${renderedCanvas}`).waitFor();
  await page.getByRole('link', { name: layoutPath }).waitFor();
  await dragPreview(page, modelOffset.x, modelOffset.y, 'right');
  await shot('layout', 2, () => dragPreview(page, 56, 60));

  const slot = page.locator('[data-keyboard-slot-select]');
  const wideSlot = slot.locator('option').filter({ hasText: '(1.5 × 1u)' }).first();
  await shot('placement', 2, async () => {
    await slot.selectOption(await wideSlot.getAttribute('value'));
    await editModel(page, () => page.locator('[data-keyboard-assign-current]').click());
    await page.locator('[data-keyboard-slot].is-assigned').scrollIntoViewIfNeeded();
    await dragPreview(page, -25, -18);
  });
}

await recordProductDemo('KeycapMaker', 'homing', recordDemo);
