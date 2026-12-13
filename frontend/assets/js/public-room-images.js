(() => {
  function fallback(image) {
    if (!image.matches('img[data-room-fallback]') || image.dataset.roomFallbackUsed) return;
    image.dataset.roomFallbackUsed = 'true';
    image.src = image.dataset.roomFallback;
    image.alt = 'Representative room photo';
  }
  document.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement) fallback(event.target);
  }, true);
  document.querySelectorAll('img[data-room-fallback]').forEach(image => {
    if (image.complete && image.naturalWidth === 0) fallback(image);
  });
})();
