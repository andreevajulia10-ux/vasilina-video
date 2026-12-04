(() => {
  'use strict';

  const overlay = document.querySelector('[data-vas-preloader]');
  if (!overlay || getComputedStyle(overlay).display === 'none') return;

  const minimumDisplayMs = 450;
  const maximumWaitMs = 8000;
  const startedAt = window.vasPreloaderStartedAt ?? performance.now();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const imageLoads = new Map();
  const pending = new AbortController();
  const main = document.querySelector('main');

  if (main) main.inert = true;

  const settleAfter = (target, successEvent) => new Promise(resolve => {
    if (pending.signal.aborted) {
      resolve();
      return;
    }
    const finish = () => {
      target.removeEventListener(successEvent, finish);
      target.removeEventListener('error', finish);
      target.removeEventListener('abort', finish);
      pending.signal.removeEventListener('abort', finish);
      resolve();
    };
    target.addEventListener(successEvent, finish);
    target.addEventListener('error', finish);
    target.addEventListener('abort', finish);
    pending.signal.addEventListener('abort', finish, { once: true });
  });

  const decodeImage = async (image, firstScreen) => {
    if (image.loading === 'lazy') {
      if (!firstScreen && image.fetchPriority === 'auto') image.fetchPriority = 'low';
      image.loading = 'eager';
    }
    if (!image.complete) await settleAfter(image, 'load');
    if (pending.signal.aborted || !image.naturalWidth) return;
    if (typeof image.decode === 'function') {
      try {
        await image.decode();
      } catch {
        // A failed decode is non-blocking: the page must still be revealed.
      }
    }
  };

  const loadImage = (source, firstScreen) => {
    const absoluteSource = new URL(source, document.baseURI).href;
    if (!imageLoads.has(absoluteSource)) {
      const image = new Image();
      image.decoding = 'async';
      if (!firstScreen) image.fetchPriority = 'low';
      image.src = absoluteSource;
      imageLoads.set(absoluteSource, decodeImage(image, firstScreen));
    }
    return imageLoads.get(absoluteSource);
  };

  const waitForFirstFrame = video => {
    if (video.error || video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return Promise.resolve();
    return settleAfter(video, 'loadeddata');
  };

  const waitForVideo = (video, firstScreen) => {
    const poster = video.getAttribute('poster');
    const waits = [];
    if (poster) waits.push(loadImage(poster, firstScreen));
    if (firstScreen && video.matches('[data-autoplay], .service-preview, .blog-phone-video')) {
      // These previews already start when their playback handlers see them.
      waits.push(waitForFirstFrame(video));
    }
    return Promise.allSettled(waits);
  };

  const firstScreenMedia = candidates => {
    if (!candidates.length) return Promise.resolve([]);
    if (!('IntersectionObserver' in window)) {
      return Promise.resolve(candidates.filter(element => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < innerHeight && rect.left < innerWidth;
      }));
    }
    return new Promise(resolve => {
      const visible = [];
      let remaining = candidates.length;
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          observer.unobserve(entry.target);
          if (entry.intersectionRect.width > 0 && entry.intersectionRect.height > 0) visible.push(entry.target);
          remaining--;
        }
        if (remaining === 0) finish();
      });
      function finish() {
        observer.disconnect();
        pending.signal.removeEventListener('abort', finish);
        resolve(visible);
      }
      pending.signal.addEventListener('abort', finish, { once: true });
      candidates.forEach(element => observer.observe(element));
    });
  };

  const waitForMedia = (element, firstScreen) => {
    if (element instanceof HTMLImageElement) return decodeImage(element, firstScreen);
    if (element instanceof HTMLVideoElement) return waitForVideo(element, firstScreen);
    const urls = Array.from(getComputedStyle(element).backgroundImage.matchAll(/url\("(.*?)"\)/g), match => match[1]);
    return Promise.allSettled(urls.map(url => loadImage(url, firstScreen)));
  };

  const delay = duration => new Promise(resolve => setTimeout(resolve, duration));

  const removeOverlay = () => {
    clearTimeout(deadline);
    clearTimeout(window.vasPreloaderFallback);
    pending.abort();
    if (main) main.inert = false;
    if (!overlay.isConnected) return;
    overlay.classList.add('vas-preloader--leaving');

    const finish = () => overlay.remove();
    if (reducedMotion.matches) {
      finish();
      return;
    }

    overlay.addEventListener('transitionend', event => {
      if (event.target === overlay && event.propertyName === 'opacity') finish();
    }, { once: true });
    setTimeout(finish, 700);
  };

  const deadline = setTimeout(removeOverlay, Math.max(0, maximumWaitMs - (performance.now() - startedAt)));

  const revealWhenReady = async () => {
    const layout = Array.from(main?.children ?? []).find(element => getComputedStyle(element).display !== 'none');
    const media = Array.from(layout?.querySelectorAll('img, video, [data-vas-preloader-background]') ?? [])
      .filter(element => element.getClientRects().length && getComputedStyle(element).visibility === 'visible');
    const visible = new Set(await firstScreenMedia(media));
    if (pending.signal.aborted) return;
    const first = media.filter(element => visible.has(element));
    const rest = media.filter(element => !visible.has(element));
    await Promise.allSettled([
      ...first.map(element => waitForMedia(element, true)),
      ...rest.map(element => waitForMedia(element, false))
    ]);
    await delay(Math.max(0, minimumDisplayMs - (performance.now() - startedAt)));
    if (!pending.signal.aborted) removeOverlay();
  };

  revealWhenReady().catch(removeOverlay);
})();
