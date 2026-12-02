/* M2 progressive enhancement. No dependencies, no tracking, no external data. */
(() => {
  'use strict';
  const explorer = document.querySelector('.m2-scale-explorer');
  if (explorer) {
    const tabs = [...explorer.querySelectorAll('[data-scale-tab]')];
    const panels = [...explorer.querySelectorAll('[data-scale-panel]')];
    const previous = explorer.querySelector('[data-scale-prev]');
    const next = explorer.querySelector('[data-scale-next]');
    const status = explorer.querySelector('[data-scale-status]');
    let active = 0;
    function select(index, focus = false) {
      if (!Number.isInteger(index) || index < 0 || index >= tabs.length) return;
      active = index;
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === active));
        tab.tabIndex = i === active ? 0 : -1;
        panels[i].hidden = i !== active;
      });
      previous.disabled = active === 0;
      next.disabled = active === tabs.length - 1;
      status.textContent = `Escala ${active + 1} de ${tabs.length}`;
      if (focus) tabs[active].focus();
    }
    if (tabs.length === panels.length && tabs.length && previous && next && status) {
      tabs.forEach((tab, i) => {
        panels[i].setAttribute('role', 'tabpanel');
        panels[i].setAttribute('aria-labelledby', tab.id);
        tab.addEventListener('click', () => select(i));
        tab.addEventListener('keydown', event => {
          const keys = {ArrowRight:(i + 1) % tabs.length, ArrowLeft:(i + tabs.length - 1) % tabs.length, Home:0, End:tabs.length - 1};
          if (!Object.hasOwn(keys, event.key)) return;
          event.preventDefault(); select(keys[event.key], true);
        });
      });
      previous.addEventListener('click', () => select(active - 1, active === 1));
      next.addEventListener('click', () => select(active + 1, active === tabs.length - 2));
      explorer.classList.add('is-enhanced');
      explorer.querySelector('.m2-scale-tabs').hidden = false;
      explorer.querySelector('.m2-scale-footer').hidden = false;
      select(0);
    }
  }
  const storageKey = 'medicina-personalizada:last-scene:v1';
  const valid = /^cena-0[1-4]$/;
  const labels = ['Diferenças', 'Organismo', 'Cromatina', 'Genoma'];
  function record(id) {
    if (!valid.test(id) || ['controle','projecao'].includes(new URLSearchParams(location.search).get('modo'))) return;
    try { localStorage.setItem(storageKey, id); } catch (_) { /* optional feature */ }
  }
  function resume() {
    let id; try { id = localStorage.getItem(storageKey); } catch (_) { return; }
    if (!valid.test(id || '')) { document.querySelectorAll('[data-resume]').forEach(link => {link.hidden = true; link.removeAttribute('href');}); return; }
    document.querySelectorAll('[data-resume]').forEach(link => {
      link.href = `${link.dataset.resumeBase}#${id}`;
      link.textContent = `Retomar: ${labels[Number(id.slice(-1)) - 1]} →`;
      link.hidden = false;
    });
  }
  if (document.querySelector('.m2-reader')) {
    // aria-current is owned by the existing scene controller. Observe only its state.
    const nav = document.querySelector('.scene-nav');
    const progress = [...document.querySelectorAll('.m2-reader-progress span')];
    function sync() {
      const current = nav?.querySelector('[aria-current="step"]');
      const id = current?.getAttribute('href')?.slice(1);
      if (!id || !valid.test(id)) return;
      progress.forEach((bar, i) => bar.classList.toggle('is-current', i === Number(id.slice(-1)) - 1));
      record(id);
    }
    if (nav) { new MutationObserver(sync).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']}); sync(); }
  } else { resume(); window.addEventListener('pageshow', resume); }
})();
