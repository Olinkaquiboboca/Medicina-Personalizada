/* M4: a separate presentation surface, sourced from the edited reader. */
(() => {
  'use strict';
  const reader = document.querySelector('.m2-reader');
  if (!reader) return;
  const params = new URLSearchParams(location.search);
  const mode = params.get('modo');
  const roles = ['projecao', 'controle'];
  const session = /^[a-zA-Z0-9-]{1,80}$/.test(params.get('sessao') || '') ? params.get('sessao') : '';
  const base = (mode, id, slide) => {
    const url = new URL(location.href);
    url.search = ''; url.hash = '';
    if (mode) { url.searchParams.set('modo', mode); if (id) url.searchParams.set('sessao', id); url.searchParams.set('slide', String(slide + 1)); }
    return url.href;
  };
  // Never take control of the editor iframe.
  if (params.get('studio') === '1') return;
  const definition = [
    {title:'Por que somos diferentes?', scene:1, question:3, notes:[2,4,5,6]},
    {title:'Organismo', scene:2, text:9, image:0, notes:[8,13,14]},
    {title:'Tecidos', scene:2, text:10, image:4, notes:[16,17]},
    {title:'Célula', scene:2, text:11, image:5, notes:[20,21,23]},
    {title:'DNA e histonas', scene:3, text:27, brief:true, image:6, notes:[25,26,27,28]},
    {title:'Cromossomos', scene:3, text:30, brief:true, image:7, notes:[30,31,33]},
    {title:'Cariótipo humano', scene:4, text:37, brief:true, image:8, notes:[36,37,38], wide:true},
    {title:'Gene e genoma', scene:4, compare:[39,41], notes:[35,36,42]},
    {title:'Variabilidade humana', scene:4, text:43, brief:true, notes:[43,44,6]}
  ];
  const text = n => document.querySelector(`[data-edit-key="nucleo-01.html:${String(n).padStart(3,'0')}"]`)?.textContent.trim().replace(/\s+/g,' ') || '';
  const firstSentence = value => value.match(/^.*?[.!?](?=\s|$)/)?.[0] || value;
  const source = n => document.querySelector(`[data-media-key="nucleo-01.html:image:${String(n).padStart(3,'0')}"]`);
  const getImage = n => { const original = source(n); if (!original) return null; const image = document.createElement('img'); image.src = original.src; image.alt = original.alt; image.decoding = 'async'; return image; };
  const figureCaption = n => { const img = source(n); return img?.closest('[data-image-open]')?.dataset.caption || img?.alt || ''; };
  const make = (tag, cls, value) => { const e=document.createElement(tag); if(cls)e.className=cls; if(value!==undefined)e.textContent=value; return e; };
  const button = (label, handler, cls) => { const b=make('button',cls,label); b.type='button'; b.addEventListener('click',handler); return b; };
  const clamp = n => Number.isInteger(n) ? Math.max(0,Math.min(definition.length-1,n)) : 0;
  const startingScene = () => { const n=Number(document.querySelector('.current-scene')?.dataset.scene || 1); return Math.max(0,definition.findIndex(d=>d.scene===n)); };
  if (!roles.includes(mode)) {
    const link = document.querySelector('[data-projection-launch]');
    if (link) { const sync=()=>{link.href=base('controle','',startingScene());}; sync(); link.addEventListener('click',sync); window.addEventListener('hashchange',sync); window.addEventListener('popstate',sync); const nav=document.querySelector('.scene-nav'); if(nav)new MutationObserver(sync).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']}); }
    return;
  }
  const id = session || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const isControl = mode === 'controle';
  let clean=false, letterKeys=true;
  let index = clamp(Number(params.get('slide') || 1)-1), blackout=false, detail=false, channel=null, peerAt=0, timerStart=0, paused=0;
  // Retain normal reader if initialization fails. Render only after content has settled.
  function boot() {
    if(document.querySelector('.m4-app')) return;
    const app=make('main',`m4-app ${isControl?'m4-control':'m4-display'}`); app.id='m4-app'; app.setAttribute('aria-label',isControl?'Controle de projeção':'Projeção científica');
    const toolbar=make('header','m4-toolbar');
    const brand=make('a','m4-return','← Leitura'); brand.href=base('', '', index)+`#cena-0${definition[index].scene}`;
    const name=make('span','m4-brand','Medicina personalizada');
    const position=make('span','m4-position'); position.setAttribute('aria-live','polite');
    toolbar.append(brand,name,position);
    const stage=make('section','m4-stage'); stage.setAttribute('aria-label','Slide atual');stage.tabIndex=-1;
    const foot=make('footer','m4-footer');
    const prev=button('← Anterior',()=>change(index-1)); const next=button('Próximo →',()=>change(index+1),'m4-primary');
    const full=button('Tela cheia',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await app.requestFullscreen();}catch{status.textContent='Tela cheia indisponível. Use o controle do navegador.';}});
    const shade=button('Escurecer tela',()=>{blackout=!blackout; update(); sendState();});
    const zoom=button('Destacar figura',()=>{detail=!detail;update();sendState();});
    const status=make('span','m4-status'); status.setAttribute('role','status');
    const progress=make('div','m4-progress'); progress.setAttribute('aria-hidden','true');
    const dots=definition.map(()=>make('span')); progress.append(...dots);
    const panel=make('section','m4-panel'); const notes=make('div','m4-notes'); notes.tabIndex=0; notes.setAttribute('role','region'); notes.setAttribute('aria-label','Notas de apresentação'); const list=make('nav','m4-slide-list'); list.setAttribute('aria-label','Slides');
    const slides=definition.map((d,i)=>{const b=button(`${String(i+1).padStart(2,'0')}  ${d.title}`,()=>change(i));list.append(b);return b;});
    const clock=make('span','m4-clock','00:00');
    const open=button('Abrir tela de projeção',()=>{
      const win=window.open(base('projecao',id,index),'medicina-projecao-'+id,'popup,width=1280,height=720');
      if(!win)status.textContent='A janela foi bloqueada. Use o link “Abrir em outra aba”.';
    },'m4-primary');
    const other=make('a','m4-other','Abrir em outra aba'); other.target='_blank';other.rel='noopener';
    const timeBtn=button('Iniciar cronômetro',()=>{if(timerStart){paused+=Date.now()-timerStart;timerStart=0;}else timerStart=Date.now(); timeBtn.textContent=timerStart?'Pausar cronômetro':'Continuar cronômetro';tickClock();});
    const resetTime=button('Zerar',()=>{timerStart=0;paused=0;timeBtn.textContent='Iniciar cronômetro';tickClock();});
    const help=make('p','m4-help','Setas / Espaço: navegar · B: escurecer · Z: figura · F: tela cheia · H: controles · Esc: voltar ao slide');
    const shortcuts=button('Atalhos de letras: ativos',()=>{letterKeys=!letterKeys;shortcuts.setAttribute('aria-pressed',String(letterKeys));shortcuts.textContent=letterKeys?'Atalhos de letras: ativos':'Atalhos de letras: inativos';});shortcuts.setAttribute('aria-pressed','true');
    const cleanBtn=button('Ocultar controles',()=>setClean(!clean));
    const reveal=button('Mostrar controles',()=>setClean(false),'m4-reveal');reveal.hidden=true;
    function setClean(value){if(isControl)return;clean=value;app.classList.toggle('is-clean',clean);toolbar.inert=clean;foot.inert=clean;reveal.hidden=!clean;if(clean){stage.tabIndex=-1;stage.focus({preventScroll:true});}else cleanBtn.focus({preventScroll:true});}
    const group=make('div','m4-actions'); group.append(prev,next,zoom,shade,full,shortcuts);if(!isControl)group.append(cleanBtn);
    foot.append(progress,group,status);
    app.append(toolbar);
    if(isControl){const head=make('div','m4-console-head'); const title=make('h1','','Controle de projeção'); const time=make('div','m4-timer');time.append(clock,timeBtn,resetTime); head.append(title,open,other,time);app.append(head);const grid=make('div','m4-console-grid'); const left=make('div','m4-preview'); left.append(stage,foot);panel.append(make('h2','','Notas de apresentação'),notes,make('h2','','Slides'),list);grid.append(left,panel);app.append(grid,help);}else{app.append(stage,foot);help.classList.add('m4-visually-hidden');app.append(help);}
    const curtain=make('div','m4-curtain');curtain.hidden=true; curtain.setAttribute('aria-label','Projeção temporariamente escurecida'); const restore=button('Retomar projeção',()=>{blackout=false;update();sendState();});curtain.append(restore);app.append(curtain,reveal);
    function tickClock(){const seconds=Math.floor((paused+(timerStart?Date.now()-timerStart:0))/1000);clock.textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}
    function change(n){const target=clamp(n);if(target===index)return;index=target;detail=false;blackout=false;update();sendState();}
    function update(){
      const d=definition[index]; stage.className=`m4-stage ${d.image!==undefined?'has-image':'text-slide'} ${d.wide?'wide-image':''} ${d.question!==undefined?'question-slide':''} ${detail&&d.image!==undefined?'is-detail':''}`;
      const copy=make('div','m4-copy'); const title=make(isControl?'h2':'h1','m4-title',d.question!==undefined?text(d.question):d.title); const desc=make('p','m4-description',d.text!==undefined?(d.brief?firstSentence(text(d.text)):text(d.text)):''); copy.append(title);if(d.text!==undefined)copy.append(desc);
      if(d.compare){const comparison=make('div','m4-comparison');d.compare.forEach((n,i)=>{const block=make('section');block.append(make('h2','',i?'Genoma':'Gene'),make('p','',text(n)));comparison.append(block);});copy.append(comparison);}
      const children=[copy]; if(d.image!==undefined){const figure=make('figure','m4-figure'); const im=getImage(d.image);if(im)figure.append(im);figure.append(make('figcaption','',figureCaption(d.image)));children.push(figure);}
      stage.replaceChildren(...children);stage.scrollTop=0;
      position.textContent=`${String(index+1).padStart(2,'0')} / ${String(definition.length).padStart(2,'0')}`;
      brand.href=base('', '', index)+`#cena-0${d.scene}`; other.href=base('projecao',id,index);
      prev.disabled=index===0;next.disabled=index===definition.length-1;zoom.disabled=d.image===undefined;zoom.textContent=detail?'Voltar à composição':'Destacar figura';zoom.setAttribute('aria-pressed',String(detail));
      shade.textContent=blackout?'Retomar tela':'Escurecer tela';shade.setAttribute('aria-pressed',String(blackout)); const returnFromCurtain=!blackout&&!isControl&&document.activeElement===restore;curtain.hidden=!blackout||isControl;reveal.hidden=!clean||blackout; if(blackout&&!isControl){toolbar.inert=true;stage.inert=true;foot.inert=true;if(document.activeElement!==restore)restore.focus();}else{toolbar.inert=clean;stage.inert=false;foot.inert=clean;if(returnFromCurtain)stage.focus({preventScroll:true});}
      if(isControl)stage.classList.toggle('is-blackout-preview',blackout);
      dots.forEach((dot,i)=>dot.classList.toggle('done',i<=index));slides.forEach((b,i)=>{if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
      notes.replaceChildren(...d.notes.map(n=>make('p','',text(n)))); if(d.image!==undefined)notes.append(make('p','m4-credit',figureCaption(d.image)));
      // Preserve slide address without modifying the reading history.
      try{history.replaceState(null,'',base(mode,id,index));}catch{/* isolated render / restricted URL */}
    }
    function send(message){try{channel?.postMessage(message);}catch{/* independent controls still work */}}
    function sendState(){send({type:'state',index,blackout,detail});}
    function linkState(){const online=Date.now()-peerAt<5500;const label=channel?(online?(isControl?'Projeção conectada':'Controle conectado'):(isControl?'Projeção não conectada':'Controle local')):'Sincronização indisponível; use os controles locais.';if(status.textContent!==label)status.textContent=label;}
    try { if(typeof BroadcastChannel==='function') {channel=new BroadcastChannel('medicina-m4-'+id);channel.onmessage=({data:m})=>{if(!m||typeof m!=='object')return;if(m.type==='hello'||m.type==='ping'){if(m.role===mode)return;peerAt=Date.now();linkState();if(isControl&&m.type==='hello')sendState();if(m.type==='hello')send({type:'ping',role:mode});}else if(m.type==='state'&&Number.isInteger(m.index)&&m.index>=0&&m.index<definition.length&&typeof m.blackout==='boolean'&&typeof m.detail==='boolean'){peerAt=Date.now();index=m.index;blackout=m.blackout;detail=m.detail&&definition[index].image!==undefined;update();linkState();}};send({type:'hello',role:mode});}}catch{channel=null;}
    const interval=setInterval(()=>{send({type:'ping',role:mode});linkState();},1500);
    const clockInterval=isControl?setInterval(tickClock,250):null;
    window.addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(interval);if(clockInterval!==null)clearInterval(clockInterval);channel?.close();}});
    document.addEventListener('fullscreenchange',()=>{full.textContent=document.fullscreenElement?'Sair da tela cheia':'Tela cheia';});
    document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||e.target.matches('input,textarea,select,[contenteditable]'))return;const k=e.key.toLowerCase();if(!letterKeys&&['b','z','f','h'].includes(k))return;if(k==='escape'){if(blackout){blackout=false;update();sendState();}else if(detail){detail=false;update();sendState();}else if(clean){setClean(false);}else return;}else if(['arrowright','pagedown'].includes(k)||(k===' '&&!e.target.closest('button,a'))){change(index+1);}else if(['arrowleft','pageup'].includes(k)){change(index-1);}else if(k==='home'){change(0);}else if(k==='end'){change(definition.length-1);}else if(k==='b'){shade.click();}else if(k==='z'&&!zoom.disabled){zoom.click();}else if(k==='f'){full.click();}else if(k==='h'&&!isControl){setClean(!clean);}else return;e.preventDefault();});
    const old=[...document.body.children].filter(e=>!['SCRIPT','STYLE'].includes(e.tagName));document.body.append(app);old.forEach(e=>{e.hidden=true;e.inert=true;});document.body.classList.add('m4-active');update();linkState();
  }
  if(document.documentElement.dataset.contentReady)boot();else {const observer=new MutationObserver(()=>{if(document.documentElement.dataset.contentReady){observer.disconnect();boot();}});observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-content-ready']});}
})();
