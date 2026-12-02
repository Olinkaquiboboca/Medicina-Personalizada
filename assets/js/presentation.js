(function () {
  const scenes = [...document.querySelectorAll('.scene[data-scene]')];
  if (!scenes.length) return;
  const body = document.body,
    modeBtn = document.querySelector('[data-present-toggle]'),
    prev = document.querySelector('[data-present-prev]'),
    next = document.querySelector('[data-present-next]'),
    counter = document.querySelector('[data-present-count]'),
    scenePicker = document.querySelector('[data-present-scene]'),
    readingToggle = document.querySelector('[data-reading-toggle]');
  let idx = 0,
    enabled = false,
    guided = Boolean(readingToggle);
  body.classList.toggle('guided-reading', guided);
  body.classList.toggle('reading-ready', true);
  const sceneLinks = [...document.querySelectorAll('.scene-nav a')];
  function updateControlsOffset() {
    const height = document.querySelector('.present-controls')?.getBoundingClientRect().height;
    if (height) body.style.setProperty('--present-controls-height', `${Math.ceil(height) + 16}px`);
  }
  function show(i, scroll = false) {
    if (!Number.isInteger(i)) return;
    idx = Math.max(0, Math.min(scenes.length - 1, i));
    scenes.forEach((s, n) => {
      s.classList.toggle('current-scene', n === idx);
      s.setAttribute('aria-hidden', String((enabled || guided) && n !== idx));
    });
    if (counter) counter.textContent = `Cena ${idx + 1} de ${scenes.length}`;
    if (scenePicker) scenePicker.value = String(idx);
    if (prev) prev.disabled = idx === 0;
    if (next) next.disabled = idx === scenes.length - 1;
    sceneLinks.forEach((a) => {
      const active = a.getAttribute('href') === '#' + scenes[idx].id;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'step');
      else a.removeAttribute('aria-current');
    });
    if (enabled || scroll) {
      updateControlsOffset();
      sceneLinks
        .find((a) => a.getAttribute('href') === '#' + scenes[idx].id)
        ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'auto' });
      scenes[idx].scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
      if (guided && !enabled) {
        const title = scenes[idx].querySelector?.('h2');
        title?.setAttribute('tabindex', '-1');
        title?.focus({ preventScroll: true });
      }
    }
  }
  // Every deliberate scene navigation uses a deep link. Back/forward restores it.
  function navigate(i) {
    if (!Number.isInteger(i)) return;
    const target = Math.max(0, Math.min(scenes.length - 1, i));
    const hash = '#' + scenes[target].id;
    if (location.hash !== hash) history.pushState(null, '', hash);
    show(target, true);
  }
  function toggle() {
    enabled = !enabled;
    body.classList.toggle('present-mode', enabled);
    if (modeBtn) {
      modeBtn.setAttribute('aria-pressed', String(enabled));
      modeBtn.textContent = enabled ? 'Sair da apresentação' : 'Apresentar';
    }
    show(idx);
  }
  modeBtn?.addEventListener('click', toggle);
  prev?.addEventListener('click', () => navigate(idx - 1));
  next?.addEventListener('click', () => navigate(idx + 1));
  scenePicker?.addEventListener('change', () => navigate(Number(scenePicker.value)));
  readingToggle?.addEventListener('click', () => {
    guided = !guided;
    body.classList.toggle('guided-reading', guided);
    readingToggle.setAttribute('aria-pressed', String(!guided));
    readingToggle.textContent = guided ? 'Ver tudo' : 'Ver por cenas';
    show(idx, true);
  });
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || !enabled || document.querySelector('.lightbox.open')) return;
    if (
      e.key !== 'Escape' &&
      e.target.closest?.('button, a, input, textarea, select, [contenteditable]')
    )
      return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) {
      e.preventDefault();
      navigate(idx + 1);
    }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) {
      e.preventDefault();
      navigate(idx - 1);
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      toggle();
    }
  });
  document.querySelectorAll('[data-scene-link], .scene-nav a').forEach((a) =>
    a.addEventListener('click', (e) => {
      const target = scenes.findIndex((s) => s.id === a.getAttribute('href').slice(1));
      if (target >= 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        navigate(target);
      }
    }),
  );
  function fromHash() {
    const target = scenes.findIndex((s) => '#' + s.id === location.hash);
    if (target >= 0) show(target, true);
    else if (!location.hash) show(0);
  }
  window.addEventListener('hashchange', fromHash);
  window.addEventListener('popstate', fromHash);
  // Free reading follows the visible scene, without creating history on scroll.
  document.addEventListener('scene:visible', e => {
    if (!enabled && !guided) {
      const target = scenes.findIndex(s => s.id === e.detail);
      if (target >= 0) show(target);
    }
  });
  const controls = document.querySelector('.present-controls');
  if (controls && typeof ResizeObserver === 'function') {
    new ResizeObserver(updateControlsOffset).observe(controls);
  }
  show(0);
  fromHash();
})();
