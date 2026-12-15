// Request each manual unit once, only when it has a measurable width and is
// close to the viewport. A slow response is not the same as an unfilled ad.
export function initAdSlots(root = document) {
  root.querySelectorAll('[data-ad-container]').forEach((container) => {
    if (container.dataset.adInitialized) return;
    const ad = container.querySelector('[data-ad-unit]');
    if (!ad) return;
    container.dataset.adInitialized = 'true';
    container.dataset.adState = 'waiting';

    let nearViewport = !('IntersectionObserver' in window);
    let intersection;
    let resize;
    const statusObserver = new MutationObserver(() => {
      const status = ad.getAttribute('data-ad-status');
      if (status === 'filled') container.dataset.adState = 'filled';
      if (status === 'unfilled') container.dataset.adState = 'empty';
    });
    statusObserver.observe(ad, { attributes: true, attributeFilter: ['data-ad-status'] });

    const request = () => {
      if (!nearViewport || ad.dataset.adRequested || ad.getBoundingClientRect().width <= 0) return;
      // Only expose eligible units to Google's queue (push selects an unrequested ins).
      ad.classList.add('adsbygoogle');
      ad.dataset.adRequested = 'true';
      container.dataset.adState = 'requested';
      intersection?.disconnect();
      resize?.disconnect();
      try {
        const doc = container.ownerDocument;
        const loader = doc.querySelector('template[data-adsense-loader]');
        if (loader) loader.replaceWith(doc.importNode(loader.content, true));
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // Do not retry or collapse a possibly in-flight Google request.
        container.dataset.adState = 'error';
      }
    };

    if ('ResizeObserver' in window) {
      resize = new ResizeObserver(request);
      resize.observe(ad);
    }
    if ('IntersectionObserver' in window) {
      intersection = new IntersectionObserver((entries) => {
        nearViewport = entries.some((entry) => entry.isIntersecting);
        request();
      }, { rootMargin: '180px 0px' });
      intersection.observe(container);
    }
    request();
  });
}
