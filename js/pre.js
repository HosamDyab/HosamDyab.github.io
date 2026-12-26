// Runs before the first paint, so the theme and the opening do not flash.
(() => {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let theme = null;
  let seen = true;
  try {
    theme = localStorage.getItem('look');
    seen = sessionStorage.getItem('intro') === '1';
    sessionStorage.setItem('intro', '1');
  } catch { /* storage blocked: skip the opening */ }
  root.dataset.theme = ['blue', 'dark', 'light', 'matrix'].includes(theme) ? theme : 'blue';
  root.classList.add('js');
  if (calm) return;
  root.classList.add('motion');
  if (!seen && !location.hash) root.classList.add('opening');
})();
