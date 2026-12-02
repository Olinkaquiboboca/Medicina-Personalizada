/* ==========================================================================
   ATLAS — movimento progressivo, sem dependências.
   Tudo é opcional: sem JS ou com movimento reduzido, o conteúdo continua
   visível e navegável.
   ========================================================================== */
(() => {
  'use strict';

  const doc = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let reducedNow = reduced.matches;

  doc.classList.add('atlas-js');
  doc.classList.toggle('atlas-reduced', reducedNow);

  /* ---------- Header ao rolar ---------- */
  const header = document.querySelector('.site-header');
  if (header) {
    const syncHeader = () => header.classList.toggle('is-scrolled', scrollY > 12);
    syncHeader();
    addEventListener('scroll', syncHeader, { passive: true });
  }

  /* ---------- Barra de progresso (fallback) ---------- */
  const progressBar = document.querySelector('[data-atlas-progress]');
  const supportsScrollTimeline =
    CSS.supports && CSS.supports('animation-timeline: scroll()');
  function paintProgress() {
    if (!progressBar || supportsScrollTimeline) return;
    const max = doc.scrollHeight - innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    progressBar.style.setProperty('--atlas-progress', `${(ratio * 100).toFixed(2)}%`);
  }

  /* ---------- Skeleton das imagens ---------- */
  function watchSkeleton(box) {
    const img = box.querySelector('img');
    if (!img) return;
    const done = () => box.classList.add('is-loaded');
    if (img.complete && img.naturalWidth > 0) done();
    else {
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    }
  }
  document.querySelectorAll('.skeleton').forEach(watchSkeleton);

  /* ---------- Scroll reveal ---------- */
  const revealItems = [...document.querySelectorAll('[data-reveal]')];
  revealItems.forEach((el) => {
    if (!el.style.getPropertyValue('--i')) {
      const siblings = el.parentElement ? [...el.parentElement.children].filter((n) => n.hasAttribute('data-reveal')) : [];
      const index = siblings.indexOf(el);
      if (index > 0) el.style.setProperty('--i', String(Math.min(index, 8)));
    }
  });
  if (reducedNow || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-in'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    revealItems.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Sticky: passos do corpo ao genoma ---------- */
  const steps = [...document.querySelectorAll('.atlas-step')];
  const medias = [...document.querySelectorAll('[data-step-media]')];
  const stepLabel = document.querySelector('[data-step-label]');
  const stepProgress = document.querySelector('[data-sticky-progress]');
  const stepCredit = document.querySelector('[data-step-credit]');
  const stickySection = document.querySelector('.atlas-sticky');
  let activeStep = -1;

  function setStep(index) {
    if (index === activeStep) return;
    activeStep = index;
    steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
    medias.forEach((media, i) => media.classList.toggle('is-active', i === index));
    if (stepLabel) stepLabel.textContent = steps[index]?.dataset.label || '';
    if (stepCredit) stepCredit.textContent = steps[index]?.dataset.credit || 'OpenStax · figura didática';
    if (stepProgress) stepProgress.style.width = `${((index + 1) / Math.max(1, steps.length)) * 100}%`;
  }

  function syncSteps() {
    if (!steps.length || !stickySection) return;
    if (innerWidth <= 960) {
      activeStep = -1;
      steps.forEach((step) => step.classList.add('is-active'));
      medias.forEach((media) => media.classList.add('is-active'));
      if (stepProgress) stepProgress.style.width = '100%';
      return;
    }
    const anchor = innerHeight * 0.44;
    let best = 0;
    let distance = Infinity;
    steps.forEach((step, i) => {
      const rect = step.getBoundingClientRect();
      const center = rect.top + rect.height * 0.42;
      const d = Math.abs(center - anchor);
      if (d < distance) {
        distance = d;
        best = i;
      }
    });
    setStep(best);
  }

  /* ---------- Rail pinado das escalas ---------- */
  const scales = document.querySelector('.atlas-scales');
  const rail = document.querySelector('[data-rail]');
  const railViewport = document.querySelector('.atlas-rail-viewport');
  const railProgress = document.querySelector('[data-rail-progress]');
  let railDistance = 0;
  let pinActive = false;

  function measureRail() {
    if (!scales || !rail || !railViewport) return;
    pinActive = innerWidth > 960 && !reducedNow;
    doc.classList.toggle('atlas-no-pin', !pinActive);
    if (!pinActive) {
      scales.style.removeProperty('--rail-x');
      railDistance = 0;
      return;
    }
    railDistance = Math.max(0, rail.scrollWidth - railViewport.clientWidth);
  }

  function syncRail() {
    if (!pinActive || !scales || !rail) return;
    const rect = scales.getBoundingClientRect();
    const total = scales.offsetHeight - innerHeight;
    const progress = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
    rail.style.setProperty('--rail-x', `${(-progress * railDistance).toFixed(1)}px`);
    if (railProgress) railProgress.style.width = `${(progress * 100).toFixed(2)}%`;
  }

  /* ---------- Parallax decorativo ---------- */
  const parallaxItems = [...document.querySelectorAll('[data-parallax]')];
  function syncParallax() {
    if (reducedNow) return;
    const vh = innerHeight;
    parallaxItems.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > vh + 200) return;
      const speed = Number.parseFloat(el.dataset.parallax) || 0.08;
      const offset = (rect.top + rect.height / 2 - vh / 2) * speed;
      el.style.setProperty('--py', `${offset.toFixed(1)}px`);
    });
  }

  /* ---------- Contagem regressiva ---------- */
  const countdown = document.querySelector('[data-countdown]');
  if (countdown) {
    let timer;
    const fields = {
      days: countdown.querySelector('[data-cd-days]'),
      hours: countdown.querySelector('[data-cd-hours]'),
      mins: countdown.querySelector('[data-cd-mins]'),
      secs: countdown.querySelector('[data-cd-secs]'),
    };
    const pad = (n) => String(n).padStart(2, '0');
    function tick() {
      clearTimeout(timer);
      const target = new Date(countdown.dataset.date || '');
      const diff = target.getTime() - Date.now();
      if (Number.isNaN(target.getTime())) {Object.values(fields).forEach(el=>el&&(el.textContent='--'));return;}
      if (diff <= 0) {
        Object.values(fields).forEach((el) => el && (el.textContent = '00'));
        const note = countdown.querySelector('.atlas-countdown-note');
        if (note) note.textContent = 'A mostra já aconteceu. O conteúdo continua disponível.';
        return;
      }
      const s = Math.floor(diff / 1000);
      if (fields.days) fields.days.textContent = pad(Math.floor(s / 86400));
      if (fields.hours) fields.hours.textContent = pad(Math.floor((s % 86400) / 3600));
      if (fields.mins) fields.mins.textContent = pad(Math.floor((s % 3600) / 60));
      if (fields.secs) fields.secs.textContent = pad(s % 60);
      timer=setTimeout(tick, 1000);
    }
    countdown.addEventListener('event-date-updated',tick);
    tick();
  }

  /* ---------- Loop de scroll ---------- */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      paintProgress();
      syncSteps();
      syncRail();
      syncParallax();
      syncChapters();
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => {
    measureRail();
    onScroll();
  }, { passive: true });

  if ('ResizeObserver' in window && rail) {
    new ResizeObserver(() => {
      measureRail();
      onScroll();
    }).observe(rail);
  }

  reduced.addEventListener?.('change', (event) => {
    reducedNow = event.matches;
    doc.classList.toggle('atlas-reduced', reducedNow);
    if (reducedNow) {
      revealItems.forEach((el) => el.classList.add('is-in'));
      doc.classList.add('atlas-no-pin');
      parallaxItems.forEach((el) => el.style.removeProperty('--py'));
    } else {
      measureRail();
    }
    onScroll();
  });

  /* ---------- Toque sutil nos botões (ponteiro fino) ---------- */
  if (finePointer.matches && !reducedNow) {
    document.querySelectorAll('.atlas-page .button, .atlas-page .atlas-link').forEach((el) => {
      el.addEventListener('pointermove', (event) => {
        const rect = el.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        el.style.setProperty('--mx', (x * 4).toFixed(2));
        el.style.setProperty('--my', (y * 3).toFixed(2));
      });
      el.addEventListener('pointerleave', () => {
        el.style.removeProperty('--mx');
        el.style.removeProperty('--my');
      });
    });
  }

  /* ---------- Capítulos laterais ---------- */
  const chapterRail = document.querySelector('.atlas-chapters');
  const chapterLinks = [...document.querySelectorAll('[data-chapter-link]')];
  function syncChapters() {
    if (!chapterRail) return;
    chapterRail.classList.toggle('is-hidden', scrollY < innerHeight * 0.65);
  }
  if (chapterLinks.length && 'IntersectionObserver' in window) {
    const chapterMap = new Map();
    chapterLinks.forEach((link) => {
      const section = document.getElementById(link.dataset.chapterLink);
      if (section) chapterMap.set(section, link);
    });
    const chapterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        chapterLinks.forEach((a) => a.classList.remove('is-active'));
        const link = chapterMap.get(entry.target);
        if (link) link.classList.add('is-active');
      });
    }, { rootMargin: '-42% 0px -52% 0px' });
    chapterMap.forEach((_, section) => chapterObserver.observe(section));
  }

  /* ---------- Contadores ---------- */
  const counters = [...document.querySelectorAll('[data-count]')];
  if (counters.length && 'IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number.parseInt(el.dataset.count, 10);
        if (!Number.isFinite(target)) return;
        observer.unobserve(el);
        if (reducedNow) return;
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        const start = performance.now();
        const duration = 1100;
        const step = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = prefix + Math.round(target * eased) + suffix;
          if (t < 1) requestAnimationFrame(step);
        };
        el.textContent = prefix + '0' + suffix;
        requestAnimationFrame(step);
      });
    }, { threshold: .55 });
    counters.forEach((el) => counterObserver.observe(el));
  }

  /* ---------- Desenho da hélice ---------- */
  const draws = [...document.querySelectorAll('[data-draw]')];
  if (draws.length && 'IntersectionObserver' in window) {
    const drawObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-drawn');
        observer.unobserve(entry.target);
      });
    }, { threshold: .2 });
    draws.forEach((el) => drawObserver.observe(el));
  } else {
    draws.forEach((el) => el.classList.add('is-drawn'));
  }

  /* ---------- Preview das figuras no índice ---------- */
  if (finePointer.matches && !reducedNow) {
    const previewPaths = [
      'assets/images/celula-humana-openstax.jpg',
      'assets/images/pareamento-bases-openstax.webp',
      'assets/images/atlas/seq-gel.svg',
      'assets/images/cariotipo-openstax.webp',
      'assets/images/nucleotideo-openstax.webp',
      'assets/images/organizacao-cromossomo-openstax.webp',
      'assets/images/web/fluorescent-cells.webp',
      'assets/images/atlas/seq-gel.svg',
      'assets/images/web/t-cell.webp',
      'assets/images/atlas/dna-ribbon.svg',
    ];
    const preview = document.createElement('div');
    preview.className = 'atlas-preview';
    preview.setAttribute('aria-hidden', 'true');
    const previewImg = document.createElement('img');
    previewImg.alt = '';
    preview.appendChild(previewImg);
    document.body.appendChild(preview);
    document.querySelectorAll('.atlas-index-grid a').forEach((link, i) => {
      const src = previewPaths[i % previewPaths.length];
      link.addEventListener('pointerenter', () => {
        previewImg.src = src;
        preview.classList.add('is-visible');
      });
      link.addEventListener('pointermove', (event) => {
        preview.style.left = `${Math.min(event.clientX + 118, innerWidth - 126)}px`;
        preview.style.top = `${Math.max(80, Math.min(event.clientY, innerHeight - 90))}px`;
      });
      link.addEventListener('pointerleave', () => preview.classList.remove('is-visible'));
    });
  }

  /* ---------- Holofote do herói ---------- */
  const heroEl = document.querySelector('.atlas-hero');
  const spotlight = document.querySelector('[data-spotlight]');
  if (heroEl && spotlight && finePointer.matches && !reducedNow) {
    heroEl.addEventListener('pointermove', (event) => {
      const rect = heroEl.getBoundingClientRect();
      spotlight.style.setProperty('--sx', `${event.clientX - rect.left}px`);
      spotlight.style.setProperty('--sy', `${event.clientY - rect.top}px`);
    });
  }

  /* ---------- Inicialização ---------- */
  measureRail();
  syncSteps();
  paintProgress();
  syncParallax();
  syncChapters();
  window.__atlasReady = true;
  requestAnimationFrame(() => {
    doc.classList.add('atlas-ready');
    onScroll();
  });
})();
