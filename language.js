// Choose a language before the page paints. Explicit choice wins over browser language.
(function () {
  const current = document.documentElement.lang.toLowerCase().startsWith('en') ? 'en' : 'zh';
  let saved = '';
  try { saved = localStorage.getItem('renamerx-language') || ''; } catch (_) {}
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested === 'zh' || requested === 'en') {
    saved = requested;
    try { localStorage.setItem('renamerx-language', requested); } catch (_) {}
    history.replaceState(null, '', location.pathname);
  }
  const browserLanguages = navigator.languages && navigator.languages.length
    ? navigator.languages
    : [navigator.language || ''];
  const system = browserLanguages.some(language => /^zh(?:-|$)/i.test(language)) ? 'zh' : 'en';
  const preferred = saved === 'zh' || saved === 'en' ? saved : system;
  // Only the live home pages opt into the introduction. Shared tour links
  // also count as a visit so that the CTA never opens the tour a second time.
  const page = document.currentScript?.dataset?.page;
  const key = 'renamerx-tour-seen';
  try {
    if (page === 'promo') localStorage.setItem(key, '1');
    if (page === 'home' && !localStorage.getItem(key) && !location.hash &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      localStorage.setItem(key, '1');
      const root = new URL('./', document.currentScript.src);
      location.replace(new URL(preferred === 'en' ? 'promo/en/' : 'promo/', root));
      return;
    }
  } catch (_) { /* Storage blocked: keep the tool accessible. */ }
  if (preferred === current) return;
  const target = preferred === 'en' ? 'en/' : '../';
  location.replace(target);
})();
