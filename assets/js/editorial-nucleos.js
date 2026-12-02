(() => {
  'use strict';

  const captions = new Map();
  const observer = new MutationObserver((changes) => {
    for (const { target } of changes) syncCaption(target);
  });

  function syncCaption(button) {
    const caption = captions.get(button);
    if (button.dataset.caption && caption.textContent !== button.dataset.caption) {
      caption.textContent = button.dataset.caption;
    }
  }

  for (const figure of document.querySelectorAll('.ed-figure, .n05-figure')) {
    const button = figure.querySelector('[data-image-open]');
    const caption = figure.querySelector('.ed-fig-caption, .ed-fig-label, .n05-fig-caption');
    if (!button || !caption) continue;
    captions.set(button, caption);
    observer.observe(button, { attributeFilter: ['data-caption'] });
    syncCaption(button);
  }
})();
