/*
 * Light and dark, for every page of the site. The heads put this inside the page, so a saved pick shows from the
 * first frame. The dark colours and pictures are in the parts marked data-dark: this only decides when they apply.
 */
(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  let pick = null; // 'dark', 'light', or null to follow the system
  window.isDark = () => (pick ? pick === 'dark' : system.matches);

  function show() {
    const media = { dark: 'screen', light: 'not all' }[pick] || 'screen and (prefers-color-scheme: dark)';
    document.querySelectorAll('[data-dark]').forEach(part => part.setAttribute('media', media));
    document.querySelector('.theme')?.setAttribute('aria-pressed', isDark());
    dispatchEvent(new Event('themechange')); // some drawings have to follow
  }
  /* What the visitor picked before. */
  function recall() {
    try { pick = localStorage.getItem('theme'); } catch { /* storage is blocked, so follow the system */ }
    if (pick !== 'dark' && pick !== 'light') pick = null;
    show();
  }
  recall();
  document.addEventListener('readystatechange', show, { once: true }); // the page is read: now the switch and the pictures exist

  /* The switch. Picking what the system already uses clears the pick, so the page follows the system again. */
  document.addEventListener('click', event => {
    if (!event.target.closest('.theme')) return;
    const dark = !isDark();
    pick = dark === system.matches ? null : dark ? 'dark' : 'light';
    show();
    try {
      if (pick) localStorage.setItem('theme', pick); else localStorage.removeItem('theme');
    } catch { /* storage is blocked: the pick lasts until the page is closed */ }
  });
  system.addEventListener('change', show);
  addEventListener('storage', recall); // picked in another tab
  addEventListener('pageshow', event => { if (event.persisted) recall(); }); // or on another page, before going back to this one
})();
