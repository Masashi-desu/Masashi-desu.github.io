(function () {
  function assetPath(item, path, base = '') {
    const value = typeof path === 'string' ? path.trim() : '';
    if (!value || /^(?:https?:)?\/\//u.test(value) || value.startsWith('/')) return value;
    return base + (item.dir || '') + value;
  }

  function forContainer(container, videoClass, base = '') {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const themedItems = new WeakMap();

    function syncImage(image) {
      const item = themedItems.get(image);
      if (!item) return;
      const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
      const media = item.catalog_media[theme];
      // 以前の製品データがキャッシュにある場合も、テーマに合う静止画を使う。
      const path = reduceMotion.matches ? media.poster : (media.animation || media.poster);
      const source = assetPath(item, path, base);
      if (image.getAttribute('src') !== source) image.src = source;
    }

    function syncImages() {
      container.querySelectorAll('img').forEach(syncImage);
    }

    function create(item, imageClass = videoClass) {
      if (item.catalog_media) {
        const image = document.createElement('img');
        image.className = imageClass;
        image.alt = '';
        image.draggable = false;
        image.loading = 'lazy';
        image.decoding = 'async';
        themedItems.set(image, item);
        syncImage(image);
        return image;
      }

      const source = assetPath(item, item.video, base);
      if (!source) return null;
      const video = document.createElement('video');
      video.className = videoClass;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.autoplay = !reduceMotion.matches;
      video.preload = 'metadata';
      video.tabIndex = -1;
      video.setAttribute('aria-hidden', 'true');
      video.setAttribute('disablepictureinpicture', '');
      video.setAttribute('disableremoteplayback', '');
      const poster = assetPath(item, item.header, base);
      if (poster) video.poster = poster;
      video.src = source;
      return video;
    }

    function syncPlayback() {
      container.querySelectorAll('video.' + videoClass).forEach((video) => {
        video.autoplay = !reduceMotion.matches;
        if (reduceMotion.matches) {
          video.pause();
        } else {
          video.play()?.catch(() => {});
        }
      });
    }

    function onMotionChange() {
      syncImages();
      syncPlayback();
    }

    new MutationObserver(syncImages).observe(document.documentElement, {
      attributes: true, attributeFilter: ['data-theme']
    });
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', onMotionChange);
    else reduceMotion.addListener(onMotionChange);
    return { create, syncPlayback };
  }

  window.MDWProductVideos = { assetPath, forContainer };
})();
