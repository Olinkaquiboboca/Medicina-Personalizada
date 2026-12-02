/* M4 · núcleo 05: mantém a legenda visível sincronizada com o campo
   editável da imagem (data-caption), sem alterar o runtime compartilhado. */
(() => {
  'use strict';
  function sincronizar() {
    document.querySelectorAll('.n05-figure').forEach((figura) => {
      const botao = figura.querySelector('[data-image-open]');
      const legenda = figura.querySelector('.n05-fig-caption');
      if (botao && legenda && botao.dataset.caption && legenda.textContent !== botao.dataset.caption) {
        legenda.textContent = botao.dataset.caption;
      }
    });
  }
  const observador = new MutationObserver(sincronizar);
  document.querySelectorAll('.n05-figure [data-image-open]').forEach((botao) => {
    observador.observe(botao, { attributes: true, attributeFilter: ['data-caption'] });
  });
  window.addEventListener('load', sincronizar);
  sincronizar();
})();
