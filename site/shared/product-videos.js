(function () {
  function assetPath(item, path, base = '') {
    const value = typeof path === 'string' ? path.trim() : '';
    if (!value || /^(?:https?:)?\/\//u.test(value) || value.startsWith('/')) return value;
    return base + (item.dir || '') + value;
  }

  function forContainer(container, className, base = '') {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const themedItems = new WeakMap();
    const videos = () => container.querySelectorAll('video.' + className);

    function syncTheme(video) {
      const item = themedItems.get(video);
      if (!item) return;
      const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
      const media = item.catalog_media[theme];
      const poster = assetPath(item, media.poster, base);
      if (video.getAttribute('poster') !== poster) {
        video.poster = poster;
        video.style.setProperty('--product-video-poster', `url(${JSON.stringify(video.poster)})`);
      }
      if (reduceMotion.matches) {
        if (video.hasAttribute('src')) {
          video.removeAttribute('src');
          video.load(); // 現在のフレームを破棄して対応するposterを表示する。
        }
      } else {
        const source = assetPath(item, media.video, base);
        if (video.getAttribute('src') !== source) video.src = source;
      }
    }

    function create(item) {
      const source = assetPath(item, item.video, base);
      if (!item.catalog_media && !source) return null;
      const video = document.createElement('video');
      video.className = className;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.autoplay = !reduceMotion.matches;
      video.preload = 'metadata';
      video.tabIndex = -1;
      video.setAttribute('aria-hidden', 'true');
      video.setAttribute('disablepictureinpicture', '');
      video.setAttribute('disableremoteplayback', '');
      if (item.catalog_media) {
        themedItems.set(video, item);
        syncTheme(video);
      } else {
        const poster = assetPath(item, item.header, base);
        if (poster) video.poster = poster;
        video.src = source;
      }
      return video;
    }

    function syncPlayback() {
      videos().forEach((video) => {
        video.autoplay = !reduceMotion.matches;
        syncTheme(video);
        if (reduceMotion.matches) {
          video.pause();
        } else {
          video.play()?.catch(() => {});
        }
      });
    }

    new MutationObserver(() => videos().forEach(syncTheme)).observe(document.documentElement, {
      attributes: true, attributeFilter: ['data-theme']
    });
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', syncPlayback);
    else reduceMotion.addListener(syncPlayback);
    return { create, syncPlayback };
  }

  window.MDWProductVideos = { assetPath, forContainer };
})();
