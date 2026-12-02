/* Site público: aplica conteúdo editável. Não contém o editor nem APIs administrativas. */
(() => {
  'use strict';
  const script = document.currentScript;
  const root = new URL('../../', script.src);
  const url = new URL('../../data/editor-content.json', script.src);
  const originBase = root.href;
  const colors = {paper:'--paper',ink:'--ink',green:'--green',green2:'--green-2',sage:'--sage',mint:'--mint',atlasPaper:'--atlas-paper',atlasPaperDeep:'--atlas-paper-deep',atlasPaperLight:'--atlas-paper-light',atlasInk:'--atlas-ink',atlasGreen:'--atlas-green',atlasGreenBright:'--atlas-green-bright',atlasSage:'--atlas-sage',atlasSageSoft:'--atlas-sage-soft',atlasVermillion:'--atlas-vermillion',atlasAmber:'--atlas-amber',atlasLine:'--atlas-line',atlasMuted:'--atlas-muted'};
  const safeColor = value => typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
  function asset(value) {
    if (typeof value !== 'string' || !value.startsWith('assets/') || /[\\%\x00-\x1f\x7f]/.test(value)) return null;
    const parts = value.split('/');
    if (parts.some(part => !part || part === '.' || part === '..')) return null;
    try { return new URL(parts.map(encodeURIComponent).join('/'), originBase).href; }
    catch (_) { return null; }
  }
  const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const normalized = value => value.replace(/\s+/g, ' ').trim();
  function putText(key, value) {
    if (typeof value !== 'string') return;
    document.querySelectorAll('[data-edit-key]').forEach(el => {
      if (el.dataset.editKey !== key) return;
      // Event JSON owns the dynamic value; legacy editor keys still edit its label.
      const field = el.querySelector('[data-event-field]');
      if (field) {
        const label = el.querySelector('strong');
        if (label) label.textContent = value.includes(':') ? value.slice(0, value.indexOf(':') + 1) : value;
        return;
      }
      if (el.matches('[data-event-bound],[data-event-name],[data-event-vitrine-summary],[data-site-theme]')) return;
      // Keep semantic markup when editable text matches the original.
      if (el.children.length && normalized(el.textContent) === normalized(value)) return;
      const decorations = [...el.children].filter(child => child.matches('[aria-hidden="true"]'));
      el.replaceChildren(...decorations, document.createTextNode(value));
    });
  }
  // Responsive previews belong to the original figure, not to a replacement.
  const previewAttributes = new WeakMap();
  function syncPreview(el, path) {
    if (!el.dataset.m4Original) return;
    const names = ['srcset','sizes','width','height'];
    if (!previewAttributes.has(el)) previewAttributes.set(el, names.map(n=>[n,el.getAttribute(n)]));
    for (const [name,value] of previewAttributes.get(el)) {
      if (path===el.dataset.m4Original && value!==null) el.setAttribute(name,value);
      else el.removeAttribute(name);
    }
  }
  function putImage(key, media) {
    if (!media || typeof media !== 'object') return;
    const seen = new Set();
    document.querySelectorAll('[data-media-key]').forEach(el => {
      if (el.dataset.mediaKey !== key) return;
      const img = el.matches('img') ? el : el.querySelector('img');
      if (!img || seen.has(img)) return;
      seen.add(img);
      const src = asset(media.src);
      const opener = img.closest('[data-image-open]');
      if (src) {
        syncPreview(img, media.src);
        img.src = src;
        if (opener) opener.dataset.imageOpen = src;
      }
      if (typeof media.alt === 'string') {
        img.alt = media.alt;
        if (opener) opener.dataset.alt = media.alt;
      }
      if (typeof media.caption === 'string' && opener) opener.dataset.caption = media.caption;
      // Opt-in: do not destroy scientific markup or independent caption text by default.
      const fig = img.closest('figure');
      if (typeof media.visibleCaption === 'string' && fig) {
        const caption = fig.querySelector('figcaption');
        if (caption) (caption.querySelector('.n05-fig-caption') || caption).textContent = media.visibleCaption;
        else { const node=document.createElement('figcaption');node.textContent=media.visibleCaption;fig.append(node); }
      }
      if (typeof media.visibleCredit === 'string' && fig) {
        const caption=fig.querySelector('figcaption');
        if(caption){let credit=caption.querySelector('small');if(!credit){credit=document.createElement('small');caption.append(credit);}credit.textContent=media.visibleCredit;}
      }
      window.ImageFraming.apply(img, media);
    });
  }
  function putColor(key, value) {
    if (Object.hasOwn(colors, key) && safeColor(value)) document.documentElement.style.setProperty(colors[key], value);
  }
  const safeHttps = raw => {
    try { const u = new URL(raw); return u.protocol === 'https:' && !u.username && !u.password ? u : null; } catch { return null; }
  };
  const allowedEmbeds = ['www.youtube-nocookie.com','player.vimeo.com','sketchfab.com','p3d.in'];
  function renderBlocks(blocks) {
    if (!Array.isArray(blocks)) return;
    document.querySelectorAll('[data-media-slot]').forEach(slot => slot.replaceChildren());
    for (const item of blocks) {
      if (!item || item.published === false || !['image','video','model','iframe'].includes(item.type)) continue;
      const slot = [...document.querySelectorAll('[data-media-slot]')].find(el => el.dataset.mediaSlot === item.slot);
      if (!slot) continue;
      const card = document.createElement('article');card.className='optional-media-card';
      if (item.type === 'image') {
        const img=document.createElement('img');const src=asset(item.src);
        if (!src) continue; img.src=src; img.alt=item.alt||item.title||'Figura'; img.loading='lazy';window.ImageFraming.apply(img,item);card.append(img);
      } else if (item.type==='video') {
        const src=asset(item.src);const remote=safeHttps(item.src);
        if (!src && !remote) continue;
        const v=document.createElement('video');v.src=src || remote.href;v.controls=true;v.preload='metadata';
        if (item.poster && asset(item.poster)) v.poster=asset(item.poster);
        card.append(v);
      } else if (item.type==='model') {
        const src=asset(item.src);
        if (!src || !/\.(glb|gltf)$/i.test(item.src)) continue;
        const viewer=document.createElement('model-viewer'); viewer.setAttribute('src',src);viewer.setAttribute('camera-controls',''); viewer.setAttribute('auto-rotate',''); viewer.setAttribute('alt',item.alt||'Modelo tridimensional');
        card.append(viewer);
        const a=document.createElement('a');a.href=src;a.textContent='Abrir ou baixar modelo 3D';a.download='';card.append(a);
      } else {
        const u=safeHttps(item.src);
        if (!u || !allowedEmbeds.includes(u.hostname)) continue;
        const frame=document.createElement('iframe');frame.loading='lazy';frame.src=u.href;frame.title=item.title||'Conteúdo incorporado';frame.setAttribute('allow','fullscreen; picture-in-picture');frame.setAttribute('allowfullscreen','');frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');card.append(frame);
      }
      if (item.title) {const h=document.createElement('h3');h.textContent=item.title;card.append(h);}
      if (item.description){const p=document.createElement('p');p.textContent=item.description;card.append(p);}
      if (item.credit){const p=document.createElement('p');p.className='source-line';p.textContent='Crédito: '+item.credit;card.append(p);}
      if (item.sourceUrl && safeHttps(item.sourceUrl)) {const p=document.createElement('p');p.className='source-line';const a=document.createElement('a');a.href=item.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Fonte original ↗';p.append(a);card.append(p);}
      slot.append(card);
    }
  }
  function renderCredits(images,blocks) {
    const output=document.querySelector('[data-added-credits]');if(!output)return;
    const all=[...Object.values(images),...blocks.filter(item => item && item.published !== false)];const used=new Set();output.replaceChildren();
    for (const item of all) {
      if(!item || !item.src || used.has(item.src) || (!item.credit && !item.sourceUrl))continue;
      used.add(item.src);
      const row=document.createElement('article');row.className='credits-studio-row';
      const h=document.createElement('h3');h.textContent=item.alt || item.title || item.src;row.append(h);
      const p=document.createElement('p');p.textContent=[item.credit||'Autoria a conferir',item.license||'Licença a conferir'].join(' · ');row.append(p);
      if(item.sourceUrl && safeHttps(item.sourceUrl)){
        const link=document.createElement('a');link.href=item.sourceUrl;link.textContent='Fonte original ↗';link.rel='noopener noreferrer';link.target='_blank';row.append(link);
      }
      output.append(row);
    }
  }
  function apply(data) {
    if (!isRecord(data)) throw new Error('Conteúdo editável: objeto JSON esperado');
    const texts = isRecord(data.texts) ? data.texts : {};
    const images = isRecord(data.images) ? data.images : {};
    const theme = isRecord(data.theme) ? data.theme : {};
    const blocks = Array.isArray(data.blocks) ? data.blocks : [];
    Object.entries(texts).forEach(([k,v])=>putText(k,v));
    Object.entries(images).forEach(([k,v])=>putImage(k,v));
    Object.entries(theme).forEach(([k,v])=>putColor(k,v));
    renderBlocks(blocks);
    renderCredits(images,blocks);
    if (document.querySelector('model-viewer') && !document.querySelector('[data-model-loader]')) {
      const js=document.createElement('script');js.dataset.modelLoader='';js.type='module';js.src='https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js'; document.head.append(js);
    }
  }
  // Only works on localhost editor preview. No editing actions are shipped in the public site.
  if (new URLSearchParams(location.search).get('studio')==='1' && window.parent!==window) {
    document.addEventListener('click',e=>{
      const el=e.target.closest('[data-edit-key],[data-media-key]');
      if (!el) return;
      e.preventDefault();e.stopPropagation();
      const key=el.dataset.editKey||el.dataset.mediaKey;
      window.parent.postMessage({type:'studio:select',key},location.origin);
    },true);
    window.addEventListener('message',e=>{
      if (e.source!==window.parent || e.origin!==location.origin || !e.data || e.data.type!=='studio:update') return;
      if (e.data.mode==='text')putText(e.data.key,e.data.value);
      if (e.data.mode==='image')putImage(e.data.key,e.data.value);
      if (e.data.mode==='theme')putColor(e.data.key,e.data.value);
      if (e.data.mode==='blocks')renderBlocks(e.data.value);
    });
  }
  function notify(status) {
    document.documentElement.dataset.contentReady=status;
    if (document.dispatchEvent) document.dispatchEvent(new Event('content-runtime-status'));

  }
  fetch(url,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(data=>{apply(data);notify('true');}).catch(e=>{notify('fallback: '+e.message);console.warn('Conteúdo editável indisponível; usando HTML original.',e);});
})();
