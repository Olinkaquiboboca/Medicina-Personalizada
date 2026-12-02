/* M6 learning models. All values synthetic, no storage, network or personal inputs. */
(() => {
  'use strict';
  const lab = document.querySelector('[data-lab]');
  if (!lab) return;
  const kind = lab.dataset.lab;
  const fieldset = lab.querySelector('fieldset');
  const inputs = [...fieldset.querySelectorAll('input[type=radio]')];
  const panels = [...lab.querySelectorAll('[data-option-panel]')];
  const pct = n => n.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
  const num = n => n.toLocaleString('pt-BR');
  function matrix(value) {
    let tp,fp,fn,tn,metric,summary,ratio;
    if (kind === 'bayes') {
      const prevalence=Number(value);
      if (![1,10,30].includes(prevalence)) return;
      const ill=10000*prevalence/100, well=10000-ill;
      tp=ill*0.9;fn=ill-tp;fp=well*0.05;tn=well-fp;
      ratio=tp/(tp+fp);metric=pct(ratio*100);
      summary=`Dos ${num(tp+fp)} resultados positivos, ${num(tp)} são verdadeiros positivos e ${num(fp)} são falsos positivos.`;
    } else {
      const cases={a:[90,10,10,90],b:[60,10,40,90],all:[150,20,50,180]};
      if(!Object.hasOwn(cases,value)) return;
      [tp,fp,fn,tn]=cases[value];ratio=tp/(tp+fn);metric=pct(ratio*100);
      summary=`${num(tp)} de ${num(tp+fn)} casos positivos detectados; ${num(fn)} falsos negativos. Especificidade: ${pct(tn/(tn+fp)*100)}.`;
    }
    for(const [key,n] of Object.entries({tp,fp,fn,tn})) lab.querySelector(`[data-cell="${key}"]`).textContent=num(n);
    lab.querySelector('[data-metric]').textContent=metric;
    lab.querySelector('[data-bar="one"]').style.width=`${ratio*100}%`;
    lab.querySelector('[data-bar="two"]').style.width=`${(1-ratio)*100}%`;
    lab.querySelector('[data-summary]').textContent=summary;
  }
  function select(value) {
    if(kind==='bayes'||kind==='bias') matrix(value);
    else for(const panel of panels) panel.hidden=panel.dataset.optionPanel!==value;
  }
  if(!inputs.length) return;
  fieldset.addEventListener('change',e=>{if(inputs.includes(e.target))select(e.target.value);});
  fieldset.hidden=false;lab.classList.add('is-enhanced');
  select(inputs.find(i=>i.checked)?.value||inputs[0].value);
})();
