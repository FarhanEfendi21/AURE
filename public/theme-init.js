(function () {
  try {
    var stored = localStorage.getItem('aure-theme');
    var prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = stored === 'dark' || (!stored && prefersDark);
    var root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0B0B0D' : '#FAF9F7');

    var pathname = window.location.pathname || '/';
    var skipSplash =
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
      sessionStorage.getItem('aure-splash-seen') === '1' ||
      pathname === '/admin' ||
      pathname.indexOf('/admin/') === 0 ||
      /^\/products\/[^/]+/.test(pathname) ||
      /([?&])(code|error)=/.test(window.location.search) ||
      /access_token=|error=/.test(window.location.hash);
    if (skipSplash) root.dataset.splashSkip = 'true';
  } catch (_) {
    // Ignore storage access errors
  }
})();
