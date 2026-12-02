/*
 * Catálogo de mídia sem backend.
 * Online: Cloudinary quando configurado.
 * Local/LAN: cópias locais indicadas no manifesto, relativas à raiz do site.
 * Não coloque API Key privada, API Secret ou tokens neste site.
 */
(async function () {
  const $ = (selector, root = document) => root.querySelector(selector);
  // The script URL is always /<site-base>/assets/js/media-catalog.js, even when
  // this script is loaded by a nested page. Derive the GitHub Pages project base.
  const scriptUrl = document.currentScript && document.currentScript.src;
  const SITE_ROOT = scriptUrl ? new URL('../../', scriptUrl) : new URL('./', location.href);
  const localUrl = (path) => new URL(String(path || '').replace(/^\//, ''), SITE_ROOT).href;
  const text = (value, fallback = '') => (value == null || value === '' ? fallback : String(value));

  const diagnostic = { version: 'M6 RC4', root: SITE_ROOT.href, files: {}, photos: [], counts: {} };
  if (typeof window !== 'undefined') window.mediaDiagnostics = diagnostic;
  // Diagnóstico exclusivamente técnico: console/estado JS, nunca na interface.
  function fileState(path, state) { diagnostic.files[path] = state; }
  async function readJSON(path, fallback) {
    try {
      fileState(path, 'carregando…');
      const response = await fetch(localUrl(path), { cache: 'no-store', ...(typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? {signal: AbortSignal.timeout(8000)} : {}) });
      if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
      const value = await response.json();
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${path}: objeto JSON esperado`);
      if (path.endsWith('/team.json') && !Array.isArray(value.members)) throw new Error('members precisa ser uma lista');
      if (path.endsWith('/media.json') && (!Array.isArray(value.gallery) || !Array.isArray(value.videos))) throw new Error('gallery e videos precisam ser listas');
      fileState(path, 'OK — HTTP ' + (response.status || 200));
      return value;
    } catch (error) {
      fileState(path, 'ERRO — ' + error.message);
      console.warn('[media-catalog]', error);
      return fallback;
    }
  }

  const [config, data, teamData, eventData] = await Promise.all([
    readJSON('data/site-config.json', { media: { mode: 'auto', cloudinary: { cloudName: '' } } }),
    readJSON('data/media.json', { gallery: [], videos: [] }),
    readJSON('data/team.json', { members: [] }),
    readJSON('data/event.json', {}),
  ]);

  const hostname = location.hostname;
  const localHost =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.endsWith('.local') ||
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hostname);
  const requestedMode = new URLSearchParams(location.search).get('media');
  const configuredMode = config?.media?.mode || 'auto';
  const mode =
    requestedMode ||
    (configuredMode === 'auto' ? (localHost ? 'offline' : 'online') : configuredMode);
  const offlinePreferred = mode === 'offline' || mode === 'local';
  const cloud = config?.media?.cloudinary || {};

  function safePublicId(id) {
    return String(id || '')
      .split('/')
      .map(encodeURIComponent)
      .join('/');
  }

  function safeHttpsUrl(value) {
    if (!value) return '';
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : '';
    } catch (_) {
      return '';
    }
  }

  function safeLocalOrHttps(value) {
    if (!value) return '';
    const external = safeHttpsUrl(value);
    if (external) return external;
    const raw = String(value).trim();
    if (!raw || raw.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith('\\'))
      return '';
    // Manifests accept only assets within this static project; no traversal.
    // Accept literal Unicode filenames. Encode each segment, never the separators.
    if (!raw.startsWith('assets/') || /[\\%\x00-\x1f\x7f]/.test(raw)) return '';
    const parts = raw.split('/');
    if (parts.some(part => !part || part === '.' || part === '..')) return '';
    try { return localUrl(parts.map(encodeURIComponent).join('/')); }
    catch (_) { return ''; }
  }

  function cloudinaryUrl(record, kind, width = 1400) {
    const c = record?.cloudinary || {};
    const explicit = safeHttpsUrl(c.secureUrl);
    if (explicit) return explicit;
    if (!cloud.cloudName || !c.publicId) return '';

    const resource = c.resourceType || (kind === 'video' ? 'video' : 'image');
    const delivery = c.deliveryType || 'upload';
    const publicId = safePublicId(c.publicId);
    const version = c.version ? `v${String(c.version).replace(/^v/, '')}/` : '';

    if (kind === 'video') {
      const transform = c.transformation || cloud.videoTransformation || 'q_auto';
      const format = c.format || 'mp4';
      return `https://res.cloudinary.com/${encodeURIComponent(cloud.cloudName)}/${resource}/${delivery}/${transform}/${version}${publicId}.${format}`;
    }

    // f_auto e q_auto são componentes separados na URL de entrega Cloudinary.
    const transform = c.transformation || `${cloud.imageTransformation || 'c_limit'},w_${width}`;
    const autoFormatQuality = cloud.autoFormatQuality === false ? '' : '/f_auto/q_auto';
    return `https://res.cloudinary.com/${encodeURIComponent(cloud.cloudName)}/${resource}/${delivery}/${transform}${autoFormatQuality}/${version}${publicId}`;
  }

  function offlineUrl(record) {
    return typeof record === 'string' ? record : record?.src || record?.offline?.path || record?.offlinePath || '';
  }

  function resolveUrl(record, kind, width = 1400) {
    const local = safeLocalOrHttps(offlineUrl(record));
    const remote = cloudinaryUrl(record, kind, width);
    if (offlinePreferred) return local || remote;
    return remote || local;
  }

  function remoteIs(url) {
    return Boolean(url && url.startsWith('https://res.cloudinary.com/'));
  }

  function addCredit(parent, credit) {
    if (!credit) return;
    const p = document.createElement('p');
    p.className = 'media-credit';
    const label =
      typeof credit === 'string'
        ? credit
        : [credit.name, credit.license].filter(Boolean).join(' · ');
    p.textContent = label;
    if (typeof credit === 'object' && credit.url) {
      const a = document.createElement('a');
      a.href = safeHttpsUrl(credit.url) || '#';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = 'Fonte';
      a.style.marginLeft = '.4em';
      p.append(a);
    }
    parent.append(p);
  }

  function createGalleryCard(item) {
    const src = resolveUrl(item, 'image', 900);
    const full = resolveUrl(item, 'image', 2200);
    if (!src) return null;

    const article = document.createElement('article');
    article.className = 'media-card';
    article.dataset.category = typeof item.category === 'string' ? item.category.trim() : '';
    const figure = document.createElement('figure');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'media-visual image-button';
    button.dataset.imageOpen = full || src;
    button.dataset.alt = text(item.alt, item.title);
    button.dataset.caption = text(item.caption, item.description);

    const img = document.createElement('img');
    img.src = src;
    img.alt = text(item.alt, item.title);
    img.loading = 'lazy';
    img.decoding = 'async';
    const local = safeLocalOrHttps(offlineUrl(item));
    if (local && remoteIs(src)) {
      img.addEventListener(
        'error',
        () => {
          const localAbsolute = local;
          img.src = localAbsolute;
          button.dataset.imageOpen = localAbsolute;
        },
        { once: true },
      );
    }

    window.ImageFraming.apply(img, item, { frame: button });
    button.append(img);
    figure.append(button);
    const body = document.createElement('div');
    body.className = 'media-body';
    const h = document.createElement('h3');
    h.textContent = text(item.title, 'Imagem da mostra');
    body.append(h);
    const detail = [item.category, item.date].filter(v => typeof v === 'string' && v.trim()).join(' · ');
    if (detail) {const p=document.createElement('p');p.className='media-credit';p.textContent=detail;body.append(p);}
    if (item.description) {
      const p = document.createElement('p');
      p.textContent = item.description;
      body.append(p);
    }
    addCredit(body, item.credit);
    article.append(figure, body);
    return article;
  }

  function createPoster(item) {
    if (item.poster) return resolveUrl(item.poster, 'image', 1200);
    const catalogPoster =
      item.posterCloudinary || item.posterOfflinePath
        ? {
            cloudinary: item.posterCloudinary || undefined,
            offline: { path: item.posterOfflinePath || '' },
          }
        : null;
    if (catalogPoster) return resolveUrl(catalogPoster, 'image', 1200);
    return safeLocalOrHttps(item.posterUrl);
  }

  function createVideoCard(item) {
    const src = resolveUrl(item, 'video', 1400);
    if (!src) return null;

    const article = document.createElement('article');
    article.className = 'media-card';
    const frame = document.createElement('div');
    frame.className = 'video-frame';
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('aria-label', text(item.title, 'Vídeo da mostra'));

    const poster = createPoster(item);
    if (poster) video.poster = poster;

    const source = document.createElement('source');
    source.src = src;
    source.type = item.mimeType || 'video/mp4';
    video.append(source);

    const local = safeLocalOrHttps(offlineUrl(item));
    if (local && remoteIs(src)) {
      source.addEventListener(
        'error',
        () => {
          source.src = local;
          video.load();
        },
        { once: true },
      );
    }

    const captions = item.captions;
    if (captions?.url) {
      const track = document.createElement('track');
      track.kind = 'captions';
      track.src = safeLocalOrHttps(captions.url);
      track.srclang = captions.srclang || 'pt-BR';
      track.label = captions.label || 'Português';
      if (captions.default === true) track.default = true;
      video.append(track);
    }

    frame.append(video);
    const body = document.createElement('div');
    body.className = 'media-body';
    const h = document.createElement('h3');
    h.textContent = text(item.title, 'Vídeo da equipe');
    body.append(h);
    if (item.description) {
      const p = document.createElement('p');
      p.textContent = item.description;
      body.append(p);
    }
    if (item.transcriptUrl) {
      const a = document.createElement('a');
      a.href = safeLocalOrHttps(item.transcriptUrl) || '#';
      a.textContent = 'Ler transcrição';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      body.append(a);
    }
    addCredit(body, item.credit);
    article.append(frame, body);
    return article;
  }

  function renderList(items, containerSelector, emptySelector, builder) {
    const container = $(containerSelector);
    const empty = $(emptySelector);
    if (!container) return;
    const published = (Array.isArray(items) ? items : [])
      .filter((x) => x && x.published === true)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    let count = 0;
    for (const item of published) {
      const card = builder(item);
      if (card) {
        container.append(card);
        count++;
      }
    }
    if (empty) empty.hidden = count > 0;
  }

  const teamGrid = $('[data-team-grid]');
  const teamEmpty = $('[data-team-empty]');
  if (teamGrid) {
    teamGrid.replaceChildren();
    const members = (Array.isArray(teamData.members) ? teamData.members : [])
      .filter((x) => x?.published === true && typeof x.name === 'string' && x.name.trim())
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    const grouped = members.some((member) => typeof member.group === 'string' && member.group.trim());
    const groups = new Map();
    const entries = [];
    const groupLabel = member => typeof member.group === 'string' ? member.group.trim() : '';
    const normalize = value => String(value || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR');
    for (const member of members) {
      let list = teamGrid;
      if (grouped) {
        const label = groupLabel(member);
        if (!groups.has(label)) {
          const group = document.createElement('section');
          group.className = 'm51-team-group';
          const heading = document.createElement('h3');
          heading.textContent = label || 'Demais participantes';
          list = document.createElement('div');
          list.className = 'm51-team-roster';
          group.append(heading, list);
          teamGrid.append(group);
          groups.set(label, list);
        }
        list = groups.get(label);
      }
      const article = document.createElement('article');
      article.className = 'media-card team-member';
      const photo = member.photo;
      const src = photo?.published === false ? '' : resolveUrl(photo || {}, 'image', 600);
      const path = offlineUrl(photo) || (photo?.cloudinary?.publicId || photo?.cloudinary?.secureUrl || '');
      const info = {name: member.name, path, state: photo?.published === false ? 'oculta por configuração' : src ? 'aguardando imagem' : path ? 'ERRO — caminho inválido' : 'sem fotografia configurada'};
      diagnostic.photos.push(info);
      function photoStatus(state) {info.state = state;}
      const visual = document.createElement('div');
      visual.className = 'media-visual team-avatar';
      visual.dataset.initials = member.name.trim().split(/\s+/).filter(Boolean).filter((_, i, a) => i === 0 || i === a.length - 1).map(n => Array.from(n)[0]).join('').toLocaleUpperCase('pt-BR');
      const photoRatio = window.ImageFraming.ratio(photo?.aspectRatio ?? photo?.ratio) || '1 / 1';
      // Keep empty/broken-photo placeholders square when natural dimensions are unavailable.
      if (photoRatio !== 'auto') visual.style.setProperty('--team-photo-ratio', photoRatio);
      function showPhotoError() {
        const message = document.createElement('p'); message.className = 'team-photo-error';
        message.textContent = 'Fotografia indisponível.';
        visual.replaceChildren(message);
        if (photoRatio === 'auto') visual.style.aspectRatio = '1 / 1';
      }
      if (!src && photo?.published !== false && path) { console.warn('[media-catalog] Caminho de foto inválido:', member.name, path); showPhotoError(); }
      if (src) {
        const img = document.createElement('img');
        img.alt = text(photo?.alt, `Fotografia de ${member.name}`);
        window.ImageFraming.apply(img, photo, { frame: visual, defaultRatio: '1 / 1', defaultFit: 'cover' });
        img.loading = entries.length < 4 ? 'eager' : 'lazy';
        img.decoding = 'async';
        img.addEventListener('load', () => photoStatus('OK — ' + img.naturalWidth + ' × ' + img.naturalHeight + ' px'));
        const local = safeLocalOrHttps(offlineUrl(photo));
        img.addEventListener('error', () => {
          if (local && remoteIs(img.src) && img.src !== local) img.src = local;
          else { console.warn('[media-catalog] Foto não carregada:', member.name, img.src); photoStatus('ERRO — arquivo não carregou: ' + img.src); showPhotoError(); }
        });
        img.src = src;
        visual.append(img);
      }
      article.append(visual);
      const body = document.createElement('div');
      body.className = 'media-body';
      const h = document.createElement(grouped ? 'h4' : 'h3');
      h.textContent = text(member.name, 'Integrante da equipe');
      body.append(h);
      if (member.role) {
        const p = document.createElement('p');
        p.className = 'team-role';
        p.textContent = member.role;
        body.append(p);
      }
      const bio = typeof member.bio === 'string' ? member.bio.trim() : '';
      const notes = Array.isArray(member.contributions) ? member.contributions : [member.contributions];
      const contributions = notes.filter((note) => typeof note === 'string' && note.trim());
      if (bio || contributions.length) {
        const details = document.createElement('details'); details.className = 'team-details';
        const summary = document.createElement('summary'); summary.textContent = 'Sobre o participante'; details.append(summary);
        if (bio) { const p = document.createElement('p'); p.className='team-bio'; p.textContent=bio; details.append(p); }
        if (contributions.length) {
          const work = document.createElement('ul'); work.className = 'm51-team-work';
          for (const note of contributions) { const item=document.createElement('li'); item.textContent=note.trim(); work.append(item); }
          details.append(work);
        }
        body.append(details);
      }
      article.append(body);
      list.append(article);
      entries.push({ article, label:groupLabel(member), haystack:normalize([member.name, member.role, member.group].join(' ')) });
    }
    const search = $('[data-team-search]'), groupFilter = $('[data-team-group-filter]');
    const groupField = $('[data-team-group-field]'), tools = $('[data-team-tools]');
    const count = $('[data-team-count]'), noResults = $('[data-team-filter-empty]');
    const labels = [...groups.keys()];
    if (groupFilter && labels.length > 1) {
      labels.forEach((label,index) => {const option=document.createElement('option');option.value=String(index);option.textContent=label || 'Demais participantes';groupFilter.append(option);});
      if (groupField) groupField.hidden=false;
    }
    function filterTeam() {
      const query=normalize(search?.value).trim().split(/\s+/).filter(Boolean);
      const chosen=groupFilter?.value || '';
      let visible=0;
      for (const entry of entries) {
        entry.article.hidden=!(query.every(token=>entry.haystack.includes(token)) && (chosen==='' || entry.label===labels[Number(chosen)]));
        if (!entry.article.hidden) visible++;
      }
      for (const list of groups.values()) if (list.parentNode) list.parentNode.hidden=[...list.children].every(card=>card.hidden);
      if (count) count.textContent=visible===entries.length ? `${visible} participante${visible===1?'':'s'}` : `${visible} de ${entries.length} participantes`;
      if (noResults) noResults.hidden=visible!==0 || entries.length===0;
    }
    if (tools) tools.hidden=entries.length<2;
    search?.addEventListener('input',filterTeam);groupFilter?.addEventListener('change',filterTeam);filterTeam();
    if (teamEmpty) teamEmpty.hidden = teamGrid.children.length > 0;
    diagnostic.counts['Integrantes publicados'] = members.length;
    const loadStatus = $('[data-team-load-status]');
    if (loadStatus) {
      const failed = diagnostic.files['data/team.json']?.startsWith('ERRO');
      loadStatus.hidden = !failed;
      if (failed) {loadStatus.textContent = 'Não foi possível carregar a equipe.'; if (teamEmpty) teamEmpty.hidden = true;}
    }
  }

  renderList(data.gallery, '[data-gallery-grid]', '[data-gallery-empty]', createGalleryCard);
  const galleryGrid = $('[data-gallery-grid]');
  const filters = $('[data-gallery-filters]');
  if (galleryGrid && filters) {
    const cards = [...galleryGrid.children];
    const categories = [...new Set(cards.map(x => x.dataset.category).filter(Boolean))];
    if (categories.length) {
      const status = $('[data-gallery-status]');
      const buttons = [null, ...categories].map(category => {
        const button = document.createElement('button');button.type='button';button.className='atlas-gallery-filter';
        button.textContent=category || 'Todos';button.setAttribute('aria-pressed',String(category===null));
        button.addEventListener('click',()=>{
          for(const b of buttons)b.setAttribute('aria-pressed',String(b===button));
          for(const card of cards)card.hidden=category!==null && card.dataset.category!==category;
          if(status)status.textContent=`${cards.filter(c=>!c.hidden).length} registro(s) visíveis.`;
        });
        filters.append(button);return button;
      });
      filters.hidden=false;
    }
  }
  const galleryCover = data.gallerySettings?.cover;
  const feature = $('[data-gallery-feature]');
  if (feature && galleryCover && galleryCover.published === true) {
    const card=createGalleryCard(galleryCover);if(card){feature.append(card);feature.hidden=false;const empty=$('[data-gallery-empty]');if(empty && !galleryGrid?.children.length)empty.hidden=true;}
  }
  const preview = $('[data-gallery-preview]');
  if (preview) {
    const candidates=[galleryCover, ...(Array.isArray(data.gallery)?data.gallery.slice().sort((a,b)=>(a?.order||0)-(b?.order||0)):[])];
    const item=candidates.find(x=>x?.published===true && resolveUrl(x,'image',300));
    if(item){const img=document.createElement('img');img.alt='';img.loading='eager';img.addEventListener('load',()=>preview.replaceChildren(img),{once:true});window.ImageFraming.apply(img,item,{frame:preview,defaultRatio:'4 / 3',defaultFit:'cover'});img.src=resolveUrl(item,'image',300);}
  }
  renderList(data.videos, '[data-video-grid]', '[data-video-empty]', createVideoCard);

  const site = config?.site || {};
  const nonempty = value => typeof value === 'string' && value.trim();
  if (nonempty(site.title)) {
    if (site.title !== 'Medicina personalizada') {
      document.querySelectorAll('.brand').forEach(brand=>{
        brand.setAttribute('aria-label',site.title+' — início');
        const label=brand.querySelector('.brand-name');if(!label)return;
        const [first,...rest]=site.title.trim().split(/\s+/);const sub=document.createElement('span');sub.className='brand-sub';sub.textContent=rest.join(' ');label.replaceChildren(document.createTextNode(first),sub);
      });
      document.querySelectorAll('.footer-brand').forEach(brand=>{const subtitle=brand.querySelector('span');brand.replaceChildren(document.createTextNode(site.title),...(subtitle?[subtitle]:[]));});
    }
  }
  if (nonempty(site.subtitle)) document.querySelectorAll('.header-note,.footer-brand span').forEach(el=>{el.textContent=site.subtitle;});
  if (nonempty(site.theme)) document.querySelectorAll('[data-site-theme]').forEach(el=>{el.textContent=site.theme;});
  // Canonical e metadados sociais são estáticos: execute python3 tools/seo.py após alterar publicUrl.
  if (eventData && Object.keys(eventData).length) {
    const eventValue = key => nonempty(eventData[key]) ? eventData[key] : 'A confirmar';
    document.documentElement.dataset.eventTimezoneOffset=/^[+-](?:0\d|1[0-4]):[0-5]\d$/.test(eventData.timezoneOffset||'')?eventData.timezoneOffset:'-03:00';
    document.querySelectorAll('[data-event-name]').forEach(name=>{if(nonempty(eventData.name)){name.textContent=eventData.name;name.dataset.eventBound='';}});
    document.querySelectorAll('[data-event-field]').forEach(node=>{node.textContent=eventValue(node.dataset.eventField);});
    document.querySelectorAll('[data-event-summary]').forEach(node=>{node.textContent=[eventValue('name'),eventValue('class'),eventValue('date')].join(' · ');});
    document.querySelectorAll('[data-event-school-class]').forEach(node=>{node.textContent=[eventValue('school'),eventValue('class')].join(' · ');});
    document.querySelectorAll('[data-event-vitrine-summary]').forEach(node=>{node.textContent=(site.title||'Medicina personalizada')+' · '+eventValue('school');});
    const countdown=$('[data-countdown]');
    if(countdown){
      const date=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(eventData.date||'');
      const time=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(eventData.time||'');
      const offset=/^[+-](?:0\d|1[0-4]):[0-5]\d$/.test(eventData.timezoneOffset||'')?eventData.timezoneOffset:'-03:00';
      let target='';
      if(date && time){const [,d,m,y]=date;const [,h,min]=time;const check=new Date(Date.UTC(+y,+m-1,+d,+h,+min));if(check.getUTCFullYear()===+y && check.getUTCMonth()===+m-1 && check.getUTCDate()===+d)target=`${y}-${m}-${d}T${h}:${min}:00${offset}`;}
      countdown.dataset.date=target;countdown.dispatchEvent(new Event('event-date-updated'));
    }
    const mapWrap = $('[data-map-wrap]');const mapLink = $('[data-map-link]');
    if (eventData.mapUrl && mapWrap && mapLink) {const safeMap=safeHttpsUrl(eventData.mapUrl);if(safeMap){mapLink.href=safeMap;mapWrap.hidden=false;}}
  }
  document.documentElement.dataset.mediaMode = mode;
})();
