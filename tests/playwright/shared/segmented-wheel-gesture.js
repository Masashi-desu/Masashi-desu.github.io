/**
 * テスト概要:
 *  - 目的: 共通スクロールを使うホーム・製品一覧・Surround の wheel 入力が、しきい値とジェスチャーロックを守ることを確認する。
 *  - 期待値: 0.25px の初回からキャンセルし、85.5px では動かず86pxで1区間移動する。1.5秒以上入力が続いても再移動せず、180ms以上の無入力後は逆方向へ戻れる。停止点から3pxずれた位置でも wheel/touch で隣へ進む。
 *    フッターの表示がactiveでも、移動の許容差を超える手前からwheelで末尾へ到達できる。
 *    Surroundでは、技術スタックから上方向のwheelまたはスワイプ1回で左手用の説明全体が見える位置へ着地する。
 *    自由スクロール区間ではwheel/touchの既定動作を許可し、区間内の位置と終了後の境界遷移を実測する。
 *  - 検証方法: 隔離した Chromium/WebKit の実ページと制御可能な時計で合成 WheelEvent を dispatch し、キャンセル可否・scrollY・active nav を確認する。デスクトップでは実時間の実 wheel 入力も確認する。
 *    WebKit の iPad 設定はレイアウトと入力契約の検証であり、UIKit のイベント生成や実機トラックパッドそのものを再現するものではない。
 */
const { CatalogPage } = require('../pages/catalog-page');
const { SurroundPage } = require('../pages/surround-page');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const { chromium, webkit, devices } = require('playwright');

const ROOT = path.resolve(__dirname, '../../..');
const BROWSER = process.env.SEGMENTED_BROWSER || 'chromium';
const cases = [
  { url: '/', managed: 'home-scroll-managed', first: 'catch-section', next: 'products-section', nav: '.home-section-nav__button' },
  { url: '/products/', managed: 'catalog-scroll-managed', first: 'catalog-search-section', next: 'catalog-product-iconyard', nav: '.catalog-section-nav__icon-button, .catalog-section-nav__number' },
  { url: '/products/Surround1x0-AKDK/', managed: 'surround-scroll-managed', first: 'surround-01', next: 'surround-02', nav: '.surround-section-nav__button' }
];

async function state(page, spec) {
  return page.evaluate(({ first, next, nav }) => {
    const active = Array.from(document.querySelectorAll(nav)).find((element) => element.classList.contains('is-active'));
    return {
      y: scrollY,
      firstTop: document.getElementById(first).getBoundingClientRect().top,
      nextTop: document.getElementById(next).getBoundingClientRect().top,
      active: active?.dataset.sectionTarget || active?.dataset.surroundTarget,
      overflow: document.documentElement.scrollWidth - innerWidth
    };
  }, spec);
}

async function wheel(page, deltaY, init = {}, target = 'body') {
  return page.evaluate(({ deltaY, init, target }) => {
    const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true, ...init });
    document.querySelector(target).dispatchEvent(event);
    return event.defaultPrevented;
  }, { deltaY, init, target });
}

async function waitAt(page, id) {
  await page.waitForFunction((id) => Math.abs(document.getElementById(id).getBoundingClientRect().top) <= 4, id);
}

async function verifyPage(context, spec, baseURL, profile) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // Rendering has dedicated coverage in surround1x0-light-theme.js. Software
  // WebGL must not turn a 70ms input interval into a different gesture here.
  await page.route(/(?:\/surround-3d\.js|\/assets\/products\/Surround1x0-AKDK\/index-[^/]+\.js)(?:\?|$)/, route =>
    route.fulfill({ contentType: 'application/javascript', body: '' }));
  await page.addInitScript(() => {
    const trace = window.__segmentedTrace = [];
    const record = (event) => {
      trace.push({ time: performance.now(), y: scrollY, ...event });
      if (trace.length > 64) trace.shift();
    };
    let library;
    // Observe the public API without exposing test hooks in production code.
    Object.defineProperty(window, 'MDWSegmentedScroll', {
      configurable: true,
      get: () => library,
      set(value) {
        library = value;
        const create = value.createScrollController;
        value.createScrollController = (...args) => {
          const controller = create(...args);
          window.__segmentedController = controller;
          controller.subscribe(({ type, id, source, reason, state }) => record({ type, id, source, reason, state }));
          return controller;
        };
      }
    });
    window.addEventListener('wheel', (event) => record({
      type: 'wheel', deltaY: event.deltaY, state: window.__segmentedController?.getState()
    }));
  });
  try {
    await page.goto(new URL(spec.url, baseURL).href, { waitUntil: 'networkidle' });
    await page.waitForFunction((spec) => document.documentElement.classList.contains(spec.managed)
      && document.getElementById(spec.next), spec);
    await waitAt(page, spec.first);
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
    // Allow initial navigation/position restoration to finish before the first input.
    await page.clock.runFor(1200);
    assert.equal(await wheel(page, -0.25), true, 'outward input at first stop must be canceled');
    await page.clock.runFor(220);
    assert.equal(await wheel(page, 0.25), true, 'first subpixel input must remain cancelable');
    assert.equal(await wheel(page, 85.25), true);
    const below = await state(page, spec);
    assert.ok(Math.abs(below.firstTop) <= 4, JSON.stringify(below));
    assert.equal(below.active, spec.first);
    await wheel(page, 0.5);

    // A gesture whose tail outlasts both the navigation lock and settle alignment.
    const prevented = [];
    for (let i = 0; i < 24; i += 1) {
      await page.clock.runFor(70);
      prevented.push(await wheel(page, i < 16 ? 30 : (i % 2 ? 0.25 : -0.25)));
    }
    assert.ok(prevented.every(Boolean));
    const afterTail = await state(page, spec);
    assert.equal(afterTail.active, spec.next, JSON.stringify(afterTail));
    assert.ok(Math.abs(afterTail.nextTop) <= 4, JSON.stringify(afterTail));
    assert.ok(afterTail.overflow <= 1, JSON.stringify(afterTail));
    await page.clock.runFor(220);
    await wheel(page, -86);
    await page.clock.runFor(1400);
    await waitAt(page, spec.first);
    assert.equal((await state(page, spec)).active, spec.first);

    // Mimic a small viewport/scroll-position discrepancy before a fresh input.
    // Disable desktop native snap only while injecting the offset; mobile
    // already disables it through the managed CSS contract.
    const isRange = spec.managed === 'surround-scroll-managed';
    if (isRange) {
      const geometry = await page.evaluate(() => {
        const controller = window.__segmentedController;
        const stop = controller.getStop('surround-02');
        stop.element.style.setProperty('--surround-feature-scroll-distance', '360px');
        const scroller = stop.scrollWithin.element;
        const frame = scroller.querySelector('[data-surround-hand="left"]');
        const text = document.createRange();
        text.selectNodeContents(frame.querySelector('.surround-copy > :last-child'));
        return {
          start: controller.readStopTop(stop),
          end: scroller.scrollHeight - scroller.clientHeight,
          exit: Math.ceil(text.getBoundingClientRect().bottom - frame.getBoundingClientRect().top)
        };
      });
      assert.equal(geometry.end, 360 + geometry.exit);
      await page.evaluate(() => window.__segmentedController.goTo('surround-02', { behavior: 'auto' }));
      await page.clock.runFor(1600);
      const featureState = () => page.evaluate(() => {
        const text = document.createRange();
        text.selectNodeContents(document.querySelector('[data-surround-hand="left"] .surround-copy > :last-child'));
        return {
          y: scrollY,
          top: document.querySelector('.surround-feature-scroll').scrollTop,
          progress: Number(document.body.dataset.surroundFeatureProgress),
          leftAnchor: document.getElementById('surround-03').getBoundingClientRect().top,
          right: document.querySelector('[data-surround-hand="right"]').getBoundingClientRect().top,
          left: text.getBoundingClientRect().bottom,
          active: document.querySelector('[data-surround-target="surround-02"]').getAttribute('aria-current')
        };
      });
      const surround = new SurroundPage(page);
      const range = surround.featureScroll;
      const rangeWheel = (delta) => wheel(page, delta, {}, '.surround-feature-scroll');
      const syncScroll = () => range.dispatchEvent('scroll');
      const scrollByBrowser = (delta) => range.evaluate((element, top) =>
        element.scrollBy({ top, behavior: 'instant' }), delta);
      const finishScroll = async () => {
        await range.dispatchEvent('scrollend');
        await page.clock.runFor(300);
      };
      // Dispatching a DOM WheelEvent does not perform its default scroll.
      assert.equal(await rangeWheel(144), false);
      assert.equal((await featureState()).top, 0);
      await scrollByBrowser(144);
      await syncScroll();
      await finishScroll();
      await page.clock.runFor(1500);
      const middle = await featureState();
      assert.equal(middle.y, geometry.start);
      assert.equal(middle.top, 144);
      assert.equal(middle.progress, 0.4);
      assert.ok(middle.right < -144 && middle.left > 216 && middle.active === 'true');
      const swipe = async (steps) => page.evaluate((steps) => {
        const target = document.body.dataset.surroundStop === 'surround-02'
          ? document.querySelector('.surround-feature-stage') : document.querySelector('.surround-technology-scroll');
        const prevented = [];
        for (const [index, y] of steps.entries()) {
          const event = new Event(index === 0 ? 'touchstart' : 'touchmove', { cancelable: true, bubbles: true });
          event.touches = [{ clientX: 100, clientY: y }];
          target.dispatchEvent(event);
          if (index > 0) prevented.push(event.defaultPrevented);
        }
        const end = new Event('touchend', { bubbles: true });
        end.touches = [];
        target.dispatchEvent(end);
        return prevented;
      }, steps);
      assert.deepEqual(await swipe([600, 480, 340, 200]), [false, false, false]);
      assert.equal((await featureState()).top, middle.top);
      await scrollByBrowser(400);
      await syncScroll();
      await finishScroll();
      const trailing = await featureState();
      assert.equal(trailing.y, geometry.start);
      assert.equal(trailing.top, 544);
      assert.equal(trailing.progress, 1);
      assert.ok(trailing.left > 0 && trailing.active === 'true');
      assert.ok(geometry.end > trailing.top + 16, JSON.stringify({ geometry, trailing }));
      assert.equal(await rangeWheel(geometry.end - trailing.top - 16), false);
      await scrollByBrowser(geometry.end - trailing.top - 16);
      await syncScroll();
      assert.ok((await featureState()).left > 0, 'the final line should still be visible before the boundary');
      assert.equal((await featureState()).active, 'true');
      assert.equal(await rangeWheel(16), false);
      await scrollByBrowser(16);
      await syncScroll();
      const boundary = await featureState();
      assert.equal(boundary.y, geometry.start);
      assert.ok(boundary.left <= 0 && boundary.active === 'true', JSON.stringify(boundary));
      await finishScroll();
      assert.equal((await featureState()).active, 'false', 'settling at the end must start the next transition');
      assert.equal(await surround.technologyTab.getAttribute('aria-current'), 'true');
      const starts = await page.evaluate(() => window.__segmentedTrace.filter((event) =>
        event.type === 'navigationstart' && event.id === 'surround-technology' && event.source === 'range-exit'
      ));
      assert.equal(starts.length, 1, 'the shared controller should start one exit transition');
      await wheel(page, 100);
      await page.clock.runFor(1600);
      const assertLeftHandArrival = async () => {
        await page.clock.runFor(1600);
        await syncScroll();
        const leftHand = await featureState();
        assert.ok(Math.abs(leftHand.leftAnchor) <= 1, JSON.stringify(leftHand));
        assert.equal(leftHand.progress, 1);
        assert.ok(leftHand.left > 0 && leftHand.active === 'true');
      };
      await wheel(page, -100);
      await assertLeftHandArrival();
      await page.evaluate(() => window.__segmentedController.goTo('surround-technology', { behavior: 'auto' }));
      await page.clock.runFor(1600);
      await swipe([240, 340, 460]);
      await assertLeftHandArrival();
      assert.equal(await rangeWheel(-460), false);
      await scrollByBrowser(-460);
      await syncScroll();
      assert.equal(await rangeWheel(-100), false, 'a native gesture retains ownership at the boundary');
      await scrollByBrowser(-100);
      await syncScroll();
      await finishScroll();
      await page.clock.runFor(1600);
      const start = await featureState();
      assert.equal(start.y, geometry.start);
      assert.equal(start.top, 0);
      assert.equal(start.progress, 0);
      assert.equal(start.right, 0);
      assert.equal(start.active, 'true');

      // A history restore supersedes the still-running move to the technology stack.
      await page.evaluate(() => {
        history.replaceState(null, '', '#surround-03');
        document.querySelector('[data-surround-target="surround-technology"]').click();
        history.back();
      });
      await page.waitForURL('**/#surround-03');
      await assertLeftHandArrival();
    }
    for (const input of isRange ? [] : ['wheel', 'touch']) {
      for (const direction of [-1, 1]) {
        await page.evaluate(id => window.__segmentedController.goTo(id, { behavior: 'auto' }), spec.next);
        await page.clock.runFor(1400);
        const expected = await page.evaluate(({ id, input, direction }) => {
          const controller = window.__segmentedController;
          const stops = controller.getStops();
          const next = stops[stops.findIndex(stop => stop.id === id) + direction].id;
          const root = document.documentElement;
          const original = root.style.scrollSnapType;
          root.style.scrollSnapType = 'none';
          const top = controller.readStopTop(controller.getStop(id));
          scrollTo({ top: top - direction * 3, behavior: 'instant' });
          const offset = top - scrollY;
          const target = document.getElementById(id);
          if (input === 'wheel') {
            target.dispatchEvent(new WheelEvent('wheel', { deltaY: direction * 86, bubbles: true, cancelable: true }));
          } else {
            for (const [type, y] of [['touchstart', 400], ['touchmove', 400 - direction * 60], ['touchend', 0]]) {
              const event = new Event(type, { bubbles: true, cancelable: true });
              event.touches = type === 'touchend' ? [] : [{ clientX: 100, clientY: y }];
              target.dispatchEvent(event);
            }
          }
          root.style.scrollSnapType = original;
          return { id: next, offset, selected: controller.getState().activeId };
        }, { id: spec.next, input, direction });
        assert.equal(expected.offset, direction * 3, 'position discrepancy must actually be injected');
        assert.equal(expected.selected, expected.id, `${input} must advance from the visible stop, direction=${direction}`);
        await page.clock.runFor(1600);
        await page.waitForFunction(id => {
          const controller = window.__segmentedController;
          return Math.abs(scrollY - controller.readStopTop(controller.getStop(id))) <= 4;
        }, expected.id);
      }
    }
    // A footer may become visibly active long before its actual stop. A wheel
    // from the fixed navigation/body must still be able to reach that stop.
    const footerId = await page.evaluate(() => window.__segmentedController.getStops().at(-1).id);
    await page.evaluate(id => window.__segmentedController.goTo(id, { behavior: 'auto' }), footerId);
    await page.clock.runFor(1400);
    const footerInput = await page.evaluate(id => {
      const controller = window.__segmentedController;
      const root = document.documentElement;
      const original = root.style.scrollSnapType;
      root.style.scrollSnapType = 'none';
      const gap = Math.max(4, Math.round(visualViewport.height * 0.02)) + 5;
      const top = controller.readStopTop(controller.getStop(id));
      scrollTo({ top: top - gap, behavior: 'instant' });
      const offset = top - scrollY;
      document.body.dispatchEvent(new WheelEvent('wheel', { deltaY: 86, bubbles: true, cancelable: true }));
      root.style.scrollSnapType = original;
      return { gap, offset, target: controller.getState().targetId };
    }, footerId);
    assert.equal(footerInput.offset, footerInput.gap, 'footer position discrepancy must be injected');
    assert.equal(footerInput.target, footerId, 'footer visibility must not prevent reaching the actual stop');
    await page.clock.runFor(1400);
    await page.evaluate(id => window.__segmentedController.goTo(id, { behavior: 'auto' }), spec.first);
    await page.clock.runFor(1400);

    if (spec.url === '/products/') {
      const before = (await state(page, spec)).y;
      const catalog = new CatalogPage(page);
      const navScrollLeft = await catalog.numberTrack.evaluate((element) => {
        element.dispatchEvent(new WheelEvent('wheel', { deltaX: 120, deltaY: 100, bubbles: true, cancelable: true }));
        element.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, shiftKey: true, bubbles: true, cancelable: true }));
        return element.scrollLeft;
      });
      assert.equal(navScrollLeft, 0, 'the number row must not scroll');
      await page.clock.runFor(1400);
      const after = await state(page, spec);
      assert.equal(after.y, before, 'horizontal wheel gestures over the number row must not scroll the page');
      assert.equal(after.active, spec.first);
    }
    if (profile === 'desktop') {
      await page.clock.resume();
      await page.mouse.move(100, 300);
      await page.mouse.wheel(0, 120);
      await waitAt(page, spec.next);
      assert.equal((await state(page, spec)).active, spec.next);
      if (isRange) await verifyNativeRange(page);
    }
    if (process.env.SEGMENTED_EVIDENCE === '1') {
      const evidence = path.join(ROOT, '.temp/ipad-trackpad/evidence');
      await fs.mkdir(evidence, { recursive: true });
      await page.screenshot({ path: path.join(evidence, `${BROWSER}-${profile}-${spec.managed}.png`) });
    }
    assert.deepEqual(errors, [], 'page errors');
    console.log(`PASS ${BROWSER} ${profile} ${spec.url}: threshold, gesture lock, next gesture, nav alignment`);
  } catch (error) {
    console.error(`FAIL ${BROWSER} ${profile} ${spec.url}`, await page.evaluate(() => ({
      y: scrollY, state: window.__segmentedController?.getState(), trace: window.__segmentedTrace
    })).then((diagnostic) => JSON.stringify(diagnostic)).catch(() => 'page unavailable'));
    throw error;
  } finally {
    await page.clock.resume();
    await page.close();
  }
}

async function verifyNativeRange(page) {
  const range = new SurroundPage(page).featureScroll;
  await page.waitForFunction(() => {
    const { locked, moving } = window.__segmentedController.getState();
    return !locked && !moving;
  });
  await page.mouse.move(100, 300);

  // One real wheel tick has enough delta to cross either boundary.
  for (const delta of [-450, 450]) {
    await range.evaluate(async (element, atEnd) => {
      const end = element.scrollHeight - element.clientHeight;
      element.scrollTop = atEnd ? end - 16 : 16;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const documentTop = scrollY;
      const expected = atEnd ? end : 0;
      window.__rangeBoundary = null;
      element.addEventListener('scroll', function onScroll() {
        if (Math.abs(element.scrollTop - expected) > 0.5) return;
        element.removeEventListener('scroll', onScroll);
        window.__rangeBoundary = {
          rangeTop: element.scrollTop,
          rootOffset: scrollY - documentTop,
          nextTop: document.getElementById('surround-technology').getBoundingClientRect().top,
          viewportHeight: innerHeight,
          expected,
          stop: window.__segmentedController.getState().activeId
        };
      });
    }, delta > 0);
    await page.mouse.wheel(0, delta);
    const result = await page.waitForFunction(() => window.__rangeBoundary).then(handle => handle.jsonValue());
    assert.equal(result.rangeTop, result.expected, JSON.stringify(result));
    assert.equal(result.rootOffset, 0, JSON.stringify(result));
    assert.ok(result.nextTop >= result.viewportHeight - 1, JSON.stringify(result));
    assert.equal(result.stop, 'surround-02');
    if (delta < 0) await page.waitForTimeout(300);
  }
  await waitAt(page, 'surround-technology');
}

async function main() {
  let server;
  let browser;
  try {
    let baseURL = process.env.SEGMENTED_BASE_URL;
    if (!baseURL) {
      const { createServer } = await import('vite');
      server = await createServer({
        configFile: path.join(ROOT, 'vite.config.mjs'),
        cacheDir: path.join(ROOT, `.temp/segmented-wheel-${BROWSER}/vite`),
        logLevel: 'error',
        server: { host: '127.0.0.1', port: 0, open: false }
      });
      await server.listen();
      baseURL = `http://127.0.0.1:${server.httpServer.address().port}`;
    }
    browser = await ({ chromium, webkit }[BROWSER]).launch();
    const profiles = [{ name: 'desktop', viewport: { width: 1440, height: 1000 } }];
    if (BROWSER === 'webkit') profiles.push({ ...devices['iPad Pro 11'], name: 'ipad' });
    for (const { name, ...settings } of profiles) {
      // ページごとに仮想時計とスクロールの復元状態を初期化する。
      for (const spec of cases) {
        const context = await browser.newContext({ ...settings, colorScheme: 'dark', reducedMotion: 'no-preference' });
        try {
          await context.clock.install();
          await context.route('**/*', async (route) => {
            if (new URL(route.request().url()).origin === new URL(baseURL).origin) return route.continue();
            // Keep the external reset's sizing contract while isolating CDN/fonts.
            if (route.request().resourceType() === 'stylesheet') {
              return route.fulfill({ status: 200, contentType: 'text/css', body: '*,*::before,*::after{box-sizing:border-box}body{margin:0;}' });
            }
            return route.fulfill({ status: 204, body: '' });
          });
          await verifyPage(context, spec, baseURL, name);
        } finally {
          await context.close();
        }
      }
    }
  } finally {
    await browser?.close();
    await server?.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
