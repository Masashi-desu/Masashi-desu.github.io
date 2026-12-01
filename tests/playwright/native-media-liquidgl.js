/**
 * テスト概要:
 *  - 目的: CIから分離したmacOS固有のH.264デコードとLiquidGL動画テクスチャ更新を、ローカルのリリース前ゲートで検証する。
 *  - 期待値: ChromiumとmacOS WebKitで一覧の全6本のMP4をデコード・再生し、LiquidGLが各video要素をtextureへ登録して実時間frameを更新する。Bartical詳細ではダーク／ライト両MP4がデコードされ、MP4内へ焼き込んだ1.4秒のクロスフェード境界を単一videoのネイティブループで途切れず再生する。
 *  - 検証方法: macOS上のPlaywright Chromium／WebKitからローカル静的サーバーを開く。videoのcodec対応、readyState、currentTime、LiquidGLのtexture・video frame stateを条件待ちで取得する。IconYard、KeycapMaker、OpenCBT FEではOSとサイトのテーマ変更後の再生、動きを減らす設定でのposter表示と解除後の再生を確認する。
 */
const { startServer } = require('./support/static-server');
const { CatalogPage } = require('./pages/catalog-page');
const { chromium, webkit } = require('playwright');

const BROWSERS = [
  { name: 'chromium', type: chromium },
  { name: 'webkit', type: webkit }
];
const H264_MIME = 'video/mp4; codecs="avc1"';

function assert(condition, message, details) {
  if (!condition) {
    throw new Error(`${message}${details ? `: ${JSON.stringify(details)}` : ''}`);
  }
}

async function createContext(browser) {
  const context = await browser.newContext({
    viewport: { width: 1372, height: 994 },
    colorScheme: 'dark',
    reducedMotion: 'no-preference'
  });
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') {
      await route.continue();
      return;
    }
    if (route.request().resourceType() === 'stylesheet') {
      await route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      return;
    }
    await route.fulfill({ status: 204, body: '' });
  });
  return context;
}

async function verifyCatalogPlayback(page, expectedSources, browserName) {
  await page.waitForFunction(({ h264Mime, count }) => {
    const videos = Array.from(document.querySelectorAll('.catalog-product-section__video'));
    const renderer = window.__liquidGLRenderer__;
    return videos.length === count
      && videos.every((video) => (
        video.canPlayType(h264Mime) !== ''
        && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
        && Number.isFinite(video.duration)
        && video.duration > 0
      ))
      && renderer?.texture
      && renderer.gl
      && !renderer.gl.isContextLost()
      && renderer._videoNodes?.length === count
      && videos.every((video) => (
        renderer._videoNodes.includes(video)
        && Number.isFinite(renderer._videoFrameState?.get(video)?.time)
      ));
  }, { h264Mime: H264_MIME, count: expectedSources.length }, { timeout: 20000 });

  await page.locator('.catalog-product-section__video').evaluateAll((videos) => (
    Promise.all(videos.map((video) => video.play()))
  ));
  const before = await page.evaluate(() => {
    const renderer = window.__liquidGLRenderer__;
    return renderer._videoNodes.map((video) => ({
      src: video.getAttribute('src'),
      currentTime: video.currentTime,
      frameTime: renderer._videoFrameState.get(video).time,
      duration: video.duration
    })).sort((a, b) => a.src.localeCompare(b.src));
  });

  await page.waitForFunction((previous) => {
    const renderer = window.__liquidGLRenderer__;
    if (!renderer?.texture || !renderer._videoNodes?.length) {
      return false;
    }
    const current = renderer._videoNodes.map((video) => ({
      src: video.getAttribute('src'),
      currentTime: video.currentTime,
      frameTime: renderer._videoFrameState?.get(video)?.time,
      duration: video.duration
    })).sort((a, b) => a.src.localeCompare(b.src));
    return current.length === previous.length && current.every((entry, index) => {
      const initial = previous[index];
      const mediaDelta = (entry.currentTime - initial.currentTime + entry.duration) % entry.duration;
      const frameDelta = (entry.frameTime - initial.frameTime + entry.duration) % entry.duration;
      const frameLag = (entry.currentTime - entry.frameTime + entry.duration) % entry.duration;
      return entry.src === initial.src
        && mediaDelta > 0.1
        && frameDelta > 0.1
        && frameLag < 2.5;
    });
  }, before, { timeout: 15000 });

  const state = await page.evaluate(() => {
    const renderer = window.__liquidGLRenderer__;
    return {
      hasTexture: Boolean(renderer?.texture),
      contextLost: renderer?.gl?.isContextLost() ?? null,
      videoSources: renderer?._videoNodes?.map((video) => video.getAttribute('src')).sort() || []
    };
  });
  assert(state.hasTexture && state.contextLost === false, `[${browserName}] Catalog LiquidGL texture was unavailable`, state);

  assert(JSON.stringify(state.videoSources) === JSON.stringify(expectedSources), `[${browserName}] Unexpected catalog video sources`, state);
}

async function verifyCatalog(page, baseUrl, browserName) {
  await page.goto(`${baseUrl}/products/`, { waitUntil: 'domcontentloaded' });
  const catalog = new CatalogPage(page);
  await verifyCatalogPlayback(page, [
    'Bartical/BarticalCardDemo.mp4', 'IconYard/catalog-dark.mp4', 'KeycapMaker/catalog-dark.mp4', 'OpenCBT-FE/catalog-dark.mp4'
  ], browserName);
  await catalog.nextPage();
  await verifyCatalogPlayback(page, ['TypeFetch/TypeFetchCatalog.mp4', 'WinKinesis/winkinesis.mp4'], browserName);
  await catalog.previousPage();
  for (const product of ['IconYard', 'KeycapMaker', 'OpenCBT-FE']) {
    await page.emulateMedia({ colorScheme: 'dark' });
    await catalog.footer.selectTheme('system');
    await catalog.showProduct(`catalog-product-${product.toLowerCase()}`);
    const video = await catalog.productVideo(product).elementHandle();
    const waitForTheme = (theme, reduced = false) => page.waitForFunction(({ video, base, reduced }) => {
      if (video.getAttribute('poster') !== base + '.webp') return false;
      if (reduced) return video.paused && !video.autoplay && !video.hasAttribute('src')
        && getComputedStyle(video).backgroundImage.includes(video.poster);
      return video.currentSrc.endsWith(base + '.mp4') && video.readyState >= 2 && video.currentTime > 0.1;
    }, { video, base: `${product}/catalog-${theme}`, reduced });

    await waitForTheme('dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await waitForTheme('light');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await waitForTheme('light', true);
    await catalog.footer.selectTheme('dark');
    await waitForTheme('dark', true);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await waitForTheme('dark');
  }
}

async function verifyBarticalThemeVideo(page, baseUrl, browserName, theme, expectedSource) {
  await page.addInitScript((selectedTheme) => {
    localStorage.setItem('mdw-theme', selectedTheme);
  }, theme);
  await page.goto(`${baseUrl}/products/Bartical/index.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(({ h264Mime, source }) => {
    const video = document.querySelector('[data-hero-video]');
    return video?.getAttribute('src') === source
      && video.canPlayType(h264Mime) !== ''
      && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
      && Number.isFinite(video.duration)
      && video.duration > 0;
  }, { h264Mime: H264_MIME, source: expectedSource }, { timeout: 20000 });
  const initialTime = await page.locator('[data-hero-video]').evaluate(async (video) => {
    await video.play();
    return video.currentTime;
  });
  await page.waitForFunction((before) => {
    const video = document.querySelector('[data-hero-video]');
    return video && video.currentTime - before > 0.1;
  }, initialTime, { timeout: 10000 });
  const state = await page.locator('[data-hero-video]').evaluate((video) => ({
    src: video.getAttribute('src'),
    readyState: video.readyState,
    currentTime: video.currentTime,
    duration: video.duration,
    loop: video.loop,
    loopFadeMs: video.dataset.loopFadeMs,
    errorCode: video.error?.code ?? null
  }));
  assert(
    state.src === expectedSource
      && state.errorCode === null
      && state.loop
      && state.loopFadeMs === '1400'
      && state.duration >= 2.55
      && state.duration <= 2.65,
    `[${browserName}] Bartical ${theme} video failed`,
    state
  );

  const seamlessLoop = await page.locator('[data-hero-video]').evaluate(async (video) => {
    const seek = (targetTime) => new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error(`Timed out seeking to ${targetTime}`)), 3000);
      const finish = () => {
        window.clearTimeout(timer);
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      };
      if (Math.abs(video.currentTime - targetTime) < 0.001 && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        finish();
        return;
      }
      video.addEventListener('seeked', finish, { once: true });
      video.currentTime = targetTime;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 54;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const sample = () => {
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      return context.getImageData(0, 0, canvas.width, canvas.height).data;
    };

    video.pause();
    await seek(0);
    const firstFrame = sample();
    await seek(Math.max(0, video.duration - (1 / 30)));
    const lastFrame = sample();
    let absoluteDifference = 0;
    let comparedChannels = 0;
    for (let index = 0; index < firstFrame.length; index += 4) {
      absoluteDifference += Math.abs(firstFrame[index] - lastFrame[index]);
      absoluteDifference += Math.abs(firstFrame[index + 1] - lastFrame[index + 1]);
      absoluteDifference += Math.abs(firstFrame[index + 2] - lastFrame[index + 2]);
      comparedChannels += 3;
    }

    await seek(Math.max(0, video.duration - 0.12));
    const loopStartTime = video.currentTime;
    const wrap = await new Promise((resolve, reject) => {
      let maximumTime = video.currentTime;
      let animationFrame = 0;
      const cleanup = () => {
        window.clearTimeout(timer);
        cancelAnimationFrame(animationFrame);
      };
      const timer = window.setTimeout(() => {
        cleanup();
        reject(new Error('Timed out waiting for the native loop boundary'));
      }, 4000);
      const observe = () => {
        maximumTime = Math.max(maximumTime, video.currentTime);
        if (maximumTime > video.duration - 0.15 && video.currentTime < 0.5) {
          cleanup();
          resolve({ maximumTime, currentTime: video.currentTime });
          return;
        }
        animationFrame = requestAnimationFrame(observe);
      };
      video.play().then(() => {
        animationFrame = requestAnimationFrame(observe);
      }).catch((error) => {
        cleanup();
        reject(error);
      });
    });

    return {
      meanAbsoluteDifference: absoluteDifference / comparedChannels,
      loopStartTime,
      wrap
    };
  });
  assert(
    seamlessLoop.meanAbsoluteDifference < 12
      && seamlessLoop.wrap.maximumTime > state.duration - 0.15
      && seamlessLoop.wrap.currentTime < 0.5,
    `[${browserName}] Bartical ${theme} native loop was not visually seamless`,
    seamlessLoop
  );
}

async function main() {
  assert(process.platform === 'darwin', 'Native media test requires macOS', process.platform);
  const server = await startServer();
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    for (const browserSpec of BROWSERS) {
      const browser = await browserSpec.type.launch({ headless: true });
      try {
        const catalogContext = await createContext(browser);
        try {
          await verifyCatalog(await catalogContext.newPage(), baseUrl, browserSpec.name);
        } finally {
          await catalogContext.close();
        }

        for (const themeSpec of [
          { theme: 'dark', source: './hero-bg-dark.mp4' },
          { theme: 'light', source: './hero-bg-light.mp4' }
        ]) {
          const context = await createContext(browser);
          try {
            await verifyBarticalThemeVideo(
              await context.newPage(),
              baseUrl,
              browserSpec.name,
              themeSpec.theme,
              themeSpec.source
            );
          } finally {
            await context.close();
          }
        }
        console.log(`Native H.264 and LiquidGL media passed in macOS ${browserSpec.name}.`);
      } finally {
        await browser.close();
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
