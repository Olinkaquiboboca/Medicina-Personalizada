/* Shared JSON image framing. No dependency, no image file modification. */
(() => {
  'use strict';
  const fits = new Set(['cover', 'contain', 'fill', 'scale-down', 'none']);
  const number = '(?:\\d+(?:\\.\\d+)?|\\.\\d+)';
  const ratioPattern = new RegExp(`^(${number})(?:\\s*[:/]\\s*(${number}))?$`);
  const positionPattern = new RegExp(`^(${number})%\\s+(${number})%$`);
  function ratio(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    if (String(value).trim().toLowerCase() === 'auto') return 'auto';
    const m = ratioPattern.exec(String(value).trim());
    if (!m) return null;
    const a = Number(m[1]), b = Number(m[2] || 1);
    return a > 0 && b > 0 && Number.isFinite(a / b) && a / b > 0 ? `${a} / ${b}` : null;
  }
  function position(value) {
    const m = typeof value === 'string' && positionPattern.exec(value.trim());
    if (!m || +m[1] > 100 || +m[2] > 100) return null;
    return [+m[1], +m[2]];
  }
  function zoom(value) {
    if (typeof value !== 'number' && !(typeof value === 'string' && new RegExp(`^${number}$`).test(value.trim()))) return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= 1 && n <= 5 ? n : null;
  }
  const managed = new WeakMap();
  function apply(img, record, { frame = null, defaultRatio = null, defaultFit = null, force = false } = {}) {
    const data = record && typeof record === 'object' ? record : {};
    const rawRatio = data.aspectRatio ?? data.ratio;
    const r = ratio(rawRatio) || defaultRatio;
    const fit = fits.has(data.fit) ? data.fit : defaultFit;
    const pos = position(data.position);
    const z = zoom(data.zoom);
    // Restore only properties owned by this helper, e.g. during a Studio update.
    const old = managed.get(img);
    if (old) for (const [el, name, val, priority] of old) {
      if (val) el.style.setProperty(name, val, priority); else el.style.removeProperty(name);
    }
    const changes = [];
    const set = (el, name, value) => {
      changes.push([el, name, el.style.getPropertyValue(name), el.style.getPropertyPriority(name)]);
      el.style.setProperty(name, value);
    };
    if (frame && (r || force)) {
      set(frame, 'overflow', 'hidden');
      set(frame, 'position', 'relative');
      set(frame, 'height', 'auto');
      set(frame, 'min-height', '0');
      set(frame, 'aspect-ratio', r === 'auto' ? (defaultRatio || '1 / 1') : r);
      set(img, 'position', 'absolute'); set(img, 'inset', '0');
      set(img, 'width', '100%'); set(img, 'height', '100%');
      set(img, 'max-height', 'none'); set(img, 'display', 'block');
      if (r === 'auto') {
        const natural = () => {
          if (managed.get(img) === changes && img.naturalWidth && img.naturalHeight)
            frame.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
        };
        img.addEventListener('load', natural, {once:true});
        if (img.complete) queueMicrotask(natural);
      }
    } else if (!frame && r) {
      set(img, 'aspect-ratio', r); set(img, 'height', 'auto');
      set(img, 'width', '100%'); set(img, 'max-height', 'none'); set(img, 'min-height', '0');
    }
    if (fit) set(img, 'object-fit', fit);
    if (pos) set(img, 'object-position', `${pos[0]}% ${pos[1]}%`);
    if (z !== null) {
      const p = pos || [50, 50];
      set(img, 'scale', String(z));
      set(img, 'transform-origin', `${p[0]}% ${p[1]}%`);
      // Clip before scaling, so the visible box stays unchanged even without a wrapper.
      const k = 1 - 1 / z;
      set(img, 'clip-path', `inset(${p[1]*k}% ${(100-p[0])*k}% ${(100-p[1])*k}% ${p[0]*k}%)`);
    }
    managed.set(img, changes);
  }
  window.ImageFraming = Object.freeze({ apply, ratio, position, zoom });
})();
