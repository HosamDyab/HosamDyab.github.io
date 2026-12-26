// Reads the CV on the page. It is drawn as a picture, so there is no file to save.
(() => {
  const box = document.getElementById('cv');
  const canvas = box.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const tabs = [...box.querySelectorAll('[data-lang]')];
  const label = { en: 'CV of Hosam Dyab in English', de: 'Lebenslauf von Hosam Dyab auf Deutsch' };

  const draw = async (lang) => {
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.lang === lang)));
    canvas.setAttribute('aria-label', label[lang]);
    const image = new Image();
    image.src = `${document.documentElement.dataset.base || ''}assets/images/cv/${lang}.webp`;
    await image.decode();
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    ctx.drawImage(image, 0, 0);
    box.querySelector('.cv-b').scrollTop = 0;
  };
  window.showCv = (lang) => { draw(lang); if (!box.open) box.showModal(); };

  document.addEventListener('click', (e) => {
    const open = e.target.closest('[data-cv]');
    if (open) window.showCv(open.dataset.cv);
  });
  tabs.forEach((t) => t.addEventListener('click', () => draw(t.dataset.lang)));
  document.getElementById('cv-x').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  ['contextmenu', 'dragstart'].forEach((t) => canvas.addEventListener(t, (e) => e.preventDefault()));
})();
