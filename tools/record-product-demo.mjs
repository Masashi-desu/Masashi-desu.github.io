import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rename } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { setTimeout as hold } from 'node:timers/promises';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '..');
const productsDir = join(root, 'site/products');
const viewport = { width: 1440, height: 900 };
const fps = 15;

function ffmpeg(args) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', ...args]);
}

function encodeShots(shots, posterShot, animation, poster) {
  const inputs = [];
  const filters = shots.map(({ path, frames }, i) => {
    inputs.push('-i', path);
    const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
      '-of', 'csv=p=0', path], { encoding: 'utf8' }).trim());
    if (!(duration > 0)) throw new Error('収録時間を取得できません: ' + path);
    const speed = frames / fps / duration;
    // 末尾の1フレーム未満の丸め差を吸収し、テーマ間で同じフレームにカットを置く。
    return `[${i}:v]setpts=(PTS-STARTPTS)*${speed},fps=${fps},tpad=stop_mode=clone:stop_duration=1,trim=end_frame=${frames}[v${i}]`;
  });
  const clips = shots.map((_, i) => `[v${i}]`).join('');
  filters.push(clips + `concat=n=${shots.length}:v=1:a=0,scale=1280:800:flags=lanczos[out]`);
  ffmpeg([...inputs, '-filter_complex', filters.join(';'), '-map', '[out]', '-an',
    '-c:v', 'libwebp_anim', '-quality', '78', '-loop', '0', animation]);
  const still = shots.find(({ name }) => name === posterShot);
  ffmpeg(['-sseof', '-0.16', '-i', still.path, '-frames:v', '1',
    '-c:v', 'libwebp', '-quality', '85', poster]);
}

// 各カットを指定秒数に揃え、ライト版とダーク版を同じタイミングで編集する。
export async function recordProductDemo(productName, posterShot, recordDemo) {
  const catalog = JSON.parse(await readFile(join(productsDir, 'index.json'), 'utf8'));
  const product = catalog.find(({ title }) => title === productName);
  const url = process.argv[2] || product.url;
  const tempDir = join(root, '.temp', productName.toLowerCase().replaceAll(' ', '-') + '-recording');
  await mkdir(tempDir, { recursive: true });
  const take = await mkdtemp(join(tempDir, 'take-'));
  for (const tool of ['ffmpeg', 'ffprobe']) execFileSync(tool, ['-version'], { stdio: 'ignore' });
  const browser = await chromium.launch();
  const outputs = [];
  try {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport, locale: 'ja-JP', colorScheme: theme });
      const shots = [];
      try {
        console.log(`Recording ${theme} from ${url}`);
        const page = await context.newPage();
        async function shot(name, seconds, action) {
          const path = join(take, theme + '-' + name + '.webm');
          console.log(`  ${theme} / ${name}`);
          await page.screencast.start({ path, size: viewport, quality: 90 });
          await action();
          await hold(500);
          await page.screencast.stop();
          shots.push({ name, path, frames: Math.round(seconds * fps) });
        }
        await recordDemo(page, { url, theme, shot });
      } finally {
        await context.close();
      }
      const animation = join(take, theme + '-loop.webp');
      const poster = join(take, theme + '.webp');
      encodeShots(shots, posterShot, animation, poster);
      const media = product.catalog_media[theme];
      outputs.push([animation, media.animation], [poster, media.poster]);
    }
  } finally {
    await browser.close();
  }

  // 両テーマの収録とエンコードが成功した時点で、完成素材を差し替える。
  for (const [source, destination] of outputs) {
    await rename(source, join(productsDir, destination));
    console.log(destination);
  }
}
