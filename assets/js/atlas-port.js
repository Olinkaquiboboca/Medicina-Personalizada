/* Questões do conteúdo portado do Atlas. Sem envio, sem persistência. */
(() => {
  'use strict';
  document.querySelectorAll('.atlas-port-quiz').forEach((quiz) => {
    const feedback = quiz.querySelector('.atlas-port-feedback');
    const buttons = [...quiz.querySelectorAll('.atlas-port-choice')];
    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        buttons.forEach((other) => {
          other.setAttribute('aria-pressed', 'false');
          other.classList.remove('is-correct', 'is-wrong');
        });
        const correct = button.dataset.correct === 'true';
        button.setAttribute('aria-pressed', 'true');
        button.classList.add(correct ? 'is-correct' : 'is-wrong');
        if (!correct) {
          const right = buttons.find((other) => other.dataset.correct === 'true');
          if (right) right.classList.add('is-correct');
        }
        if (feedback) {
          feedback.textContent =
            (correct ? 'Leitura coerente com a evidência. ' : 'Não é a melhor resposta. ') +
            (button.dataset.explanation || '');
        }
      });
    });
  });

  /* Filtro do acervo de imagens */
  const filters = [...document.querySelectorAll('[data-atlas-filter]')];
  if (filters.length) {
    const items = [...document.querySelectorAll('.atlas-gallery-item')];
    const status = document.querySelector('.atlas-gallery-status');
    filters.forEach((button) => {
      button.addEventListener('click', () => {
        const value = button.dataset.atlasFilter;
        filters.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
        let shown = 0;
        items.forEach((item) => {
          const visible = value === 'all' || item.dataset.chapter === value;
          item.hidden = !visible;
          if (visible) shown += 1;
        });
        if (status) status.textContent = `${shown} figura(s) visíveis.`;
      });
    });
  }

})();
