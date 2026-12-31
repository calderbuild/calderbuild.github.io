(function () {
  var scriptEl = document.currentScript || document.querySelector('script[data-ga-id]');
  var gaId = scriptEl ? scriptEl.getAttribute('data-ga-id') : '';
  if (!gaId) return;
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', gaId);
})();
