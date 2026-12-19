(function () {
  if (window.marvelAnalyticsReady) return;
  window.marvelAnalyticsReady = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  // Strip lookup terms, query strings and fragments from page and referral URLs.
  const cleanUrl = value => {
    if (!value) return '';
    try {
      const url = new URL(value);
      return url.origin + url.pathname;
    } catch { return ''; }
  };
  window.gtag('config', 'G-9H4TYXV5E9', {
    page_location: cleanUrl(location.href),
    page_referrer: cleanUrl(document.referrer)
  });
  // Keep preview traffic out of the production data stream.
  if (location.hostname === 'marvelrivals.net') {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=G-9H4TYXV5E9';
    document.head.appendChild(script);
  }
  window.marvelDecisionTrack = function (name, parameters) { window.gtag('event', name, parameters || {}); };
  document.addEventListener('click', function (event) {
    const link = event.target.closest('[data-analytics-event]');
    if (link) window.marvelDecisionTrack(link.dataset.analyticsEvent, {
      destination: link.dataset.provider || new URL(link.href, location.href).pathname,
      source_page: location.pathname
    });
  });
}());
