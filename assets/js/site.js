(function () {
  const script = document.currentScript;
  if (script && !document.querySelector('link[rel~="icon"]')) {
    const icon = document.createElement('link');
    icon.rel = 'icon';
    icon.href = new URL('../../favicon.ico', script.src).href;
    document.head.append(icon);
  }

  // Navegação principal e indicador de leitura.
  function initNavigation() {
    const header = document.querySelector('.site-header');
    function updateHeaderOffset() {
      if (header)
        document.body.style.setProperty(
          '--header-height',
          `${Math.ceil(header.getBoundingClientRect().height)}px`,
        );
    }
    updateHeaderOffset();
    if (header && typeof ResizeObserver === 'function')
      new ResizeObserver(updateHeaderOffset).observe(header);
    const page = document.body.dataset.page;
    const section = ['inicio', 'exposicao'].includes(page) ? 'exposicao' : page === 'referencias' ? 'referencias' : 'vitrine';
    const nav = document.querySelector('#main-nav');
    const toggle = document.querySelector('.menu-toggle');
    nav?.querySelectorAll('a').forEach(link => {
      if (link.dataset.page === section) {
        link.setAttribute('aria-current', page === section && !document.querySelector('.science-shell') ? 'page' : 'location');
      }
    });
    if (header && nav && toggle) {
      const compact = matchMedia('(max-width: 690px)');
      function setMenu(open, restoreFocus = false) {
        const shown = !compact.matches || open;
        nav.hidden = !shown;
        toggle.setAttribute('aria-expanded', String(compact.matches && open));
        header.classList.toggle('menu-open', compact.matches && open);
        if (restoreFocus) toggle.focus();
        updateHeaderOffset();
      }
      function syncMenu() {
        const focusInNav = nav.contains(document.activeElement);
        const focusOnToggle = document.activeElement === toggle;
        toggle.hidden = !compact.matches;
        setMenu(false, compact.matches && focusInNav);
        if (!compact.matches && focusOnToggle) nav.querySelector('a')?.focus();
      }
      header.classList.add('nav-enhanced');
      toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && compact.matches && !nav.hidden) {
          event.preventDefault(); setMenu(false, true);
        }
      });
      document.addEventListener('click', event => {
        if (compact.matches && !nav.hidden && !header.contains(event.target)) setMenu(false, nav.contains(document.activeElement));
      });
      nav.addEventListener('focusout', event => {
        if (compact.matches && !nav.hidden && event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
      });
      compact.addEventListener('change', syncMenu);
      window.addEventListener('pageshow', syncMenu);
      syncMenu();
    }
  }

  function initReadingProgress() {
    const progress = document.querySelector('[data-reading-progress]');
    if (progress) {
      let ticking = false;
      window.addEventListener(
        'scroll',
        () => {
          if (!ticking) {
            requestAnimationFrame(() => {
              const d = document.documentElement;
              const ratio =
                d.scrollHeight > innerHeight ? scrollY / (d.scrollHeight - innerHeight) : 0;
              progress.style.width = ratio * 100 + '%';
              ticking = false;
            });
            ticking = true;
          }
        },
        { passive: true },
      );
    }
  }

  function initImageViewer() {
    // Visualizador de figuras: zoom por botões/roda, arraste, pinça, 100%, enquadrar e tela cheia.
    const box = document.querySelector('.lightbox');
    if (box) {
      const image = box.querySelector('img');
      const wrap = box.querySelector('.lightbox-image-wrap');
      const cap = box.querySelector('.lightbox-caption');
      const close = box.querySelector('[data-close-lightbox]');
      const zoomIn = box.querySelector('[data-zoom-in]');
      const zoomOut = box.querySelector('[data-zoom-out]');
      const zoomReset = box.querySelector('[data-zoom-reset]');
      const zoomOne = box.querySelector('[data-zoom-one]');
      const fullscreen = box.querySelector('[data-fullscreen]');
      let scale = 1,
        x = 0,
        y = 0,
        lastFocus = null,
        backgroundState = [],
        previousOverflow = '',
        pointers = new Map(),
        dragStart = null,
        pinchStart = null;
      const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
      function paint() {
        const maxX = Math.max(0, (image.offsetWidth * scale - wrap.clientWidth) / 2);
        const maxY = Math.max(0, (image.offsetHeight * scale - wrap.clientHeight) / 2);
        x = clamp(x, -maxX, maxX); y = clamp(y, -maxY, maxY);
        image.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
        image.style.cursor = scale > 1 ? 'grab' : 'zoom-in';
      }
      function setScale(next) {
        scale = clamp(next, 1, 5);
        if (scale === 1) {
          x = 0;
          y = 0;
        }
        paint();
      }
      function reset() {
        pointers.clear();
        dragStart = null;
        pinchStart = null;
        scale = 1;
        x = 0;
        y = 0;
        paint();
        wrap.scrollTop = 0;
        wrap.scrollLeft = 0;
      }
      function open(btn) {
        if (box.classList.contains('open')) return;
        lastFocus = btn;
        previousOverflow = document.body.style.overflow;
        backgroundState = [...(document.body.children || [])]
          .filter((element) => element !== box && !element.contains?.(box))
          .map((element) => [element, element.inert]);
        backgroundState.forEach(([element]) => {
          element.inert = true;
        });
        image.src = btn.dataset.imageOpen;
        image.alt = btn.dataset.alt || 'Figura científica ampliada';
        cap.textContent = btn.dataset.caption || '';
        box.classList.add('open');
        box.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        reset();
        close?.focus();
      }
      async function shut() {
        box.classList.remove('open');
        document.body.style.overflow = previousOverflow || '';
        backgroundState.forEach(([element, inert]) => {
          element.inert = inert;
        });
        backgroundState = [];
        if (document.fullscreenElement === box) {
          try {
            await document.exitFullscreen();
          } catch (_) {}
        }
        reset();
        if (lastFocus) lastFocus.focus();
        box.setAttribute('aria-hidden', 'true');
      }
      document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-image-open]');
        if (btn) open(btn);
      });
      close?.addEventListener('click', shut);
      box.addEventListener('click', (e) => {
        if (e.target === box) shut();
      });
      zoomIn?.addEventListener('click', () => setScale(scale * 1.25));
      zoomOut?.addEventListener('click', () => setScale(scale / 1.25));
      zoomReset?.addEventListener('click', reset);
      zoomOne?.addEventListener('click', () => setScale(1));
      fullscreen?.addEventListener('click', async () => {
        try {
          if (document.fullscreenElement === box) {
            await document.exitFullscreen();
          } else if (box.requestFullscreen) {
            await box.requestFullscreen();
          }
        } catch (_) {
          fullscreen.textContent = 'Tela cheia indisponível';
        }
      });
      wrap.addEventListener(
        'wheel',
        (e) => {
          if (!box.classList.contains('open')) return;
          e.preventDefault();
          setScale(scale * (e.deltaY < 0 ? 1.12 : 0.89));
        },
        { passive: false },
      );
      image.addEventListener('dblclick', () => setScale(scale > 1 ? 1 : 2));
      image.addEventListener('pointerdown', (e) => {
        if (!box.classList.contains('open')) return;
        image.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 1) dragStart = { x: e.clientX, y: e.clientY, ox: x, oy: y };
        if (pointers.size === 2) {
          const pts = [...pointers.values()];
          pinchStart = { distance: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), scale };
          dragStart = null;
        }
      });
      image.addEventListener('pointermove', (e) => {
        if (!pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2 && pinchStart) {
          const pts = [...pointers.values()];
          const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          setScale(pinchStart.scale * (d / Math.max(1, pinchStart.distance)));
        } else if (dragStart && scale > 1) {
          x = dragStart.ox + (e.clientX - dragStart.x);
          y = dragStart.oy + (e.clientY - dragStart.y);
          paint();
        }
      });
      function pointerEnd(e) {
        pointers.delete(e.pointerId);
        if (pointers.size < 2) pinchStart = null;
        if (pointers.size === 1) {
          const point = [...pointers.values()][0];
          dragStart = {x: point.x, y: point.y, ox: x, oy: y};
        } else if (pointers.size === 0) dragStart = null;
      }
      image.addEventListener('load', paint);
      window.addEventListener('resize', () => { if (box.classList.contains('open')) paint(); });
      image.addEventListener('lostpointercapture', pointerEnd);
      image.addEventListener('pointerup', pointerEnd);
      image.addEventListener('pointercancel', pointerEnd);
      document.addEventListener('keydown', (e) => {
        if (!box.classList.contains('open')) return;
        if (e.key === 'Tab') {
          const controls = [
            ...box.querySelectorAll('button:not([disabled]), a[href], [tabindex="0"]'),
          ];
          const first = controls[0],
            last = controls[controls.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          shut();
        }
        if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          setScale(scale * 1.2);
        }
        if (e.key === '-') {
          e.preventDefault();
          setScale(scale / 1.2);
        }
        if (scale > 1 && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
          e.preventDefault();
          const step = e.shiftKey ? 100 : 32;
          if (e.key === 'ArrowLeft') x += step;
          if (e.key === 'ArrowRight') x -= step;
          if (e.key === 'ArrowUp') y += step;
          if (e.key === 'ArrowDown') y -= step;
          paint();
        }
        if (e.key === '0') {
          e.preventDefault();
          reset();
        }
      });
    }
  }

  function initSceneNavigation() {
    // Destaca a cena mais próxima da área visível durante a leitura livre.
    const sceneLinks = [...document.querySelectorAll('.scene-nav a')];
    const scenes = [...document.querySelectorAll('.scene[data-scene]')];
    if ('IntersectionObserver' in window && sceneLinks.length && scenes.length) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (
            document.body.classList.contains('present-mode') ||
            document.body.classList.contains('guided-reading')
          )
            return;
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (!visible) return;
          document.dispatchEvent(new CustomEvent('scene:visible', {detail: visible.target.id}));
        },
        { rootMargin: '-22% 0px -58% 0px', threshold: [0, 0.1, 0.25, 0.5] },
      );
      scenes.forEach((s) => observer.observe(s));
    }
  }

  initNavigation();
  initReadingProgress();
  initImageViewer();
  initSceneNavigation();
})();
