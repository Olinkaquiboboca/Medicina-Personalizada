/* M3 enhancements. The HTML and links remain usable without JavaScript. */
(() => {
  'use strict';
  const search = document.querySelector('.m3-reference-search');
  if (search) {
    const input = search.querySelector('input');
    const status = search.querySelector('[data-ref-status]');
    const entries = [...document.querySelectorAll('[data-ref-entry]')];
    const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    function filter() {
      const terms = normalize(input.value).trim().split(/\s+/).filter(Boolean);
      let count = 0;
      for (const entry of entries) {
        entry.hidden = !terms.every(term => normalize(entry.textContent).includes(term));
        if (!entry.hidden) count++;
      }
      status.textContent = terms.length ? `${count} de ${entries.length} grupos encontrados.` : '';
    }
    input.addEventListener('input', filter);
    search.hidden = false;
  }
  const calendar = document.querySelector('[data-calendar]');
  if (!calendar) return;
  const field = key => document.querySelector(`[data-event-field="${key}"]`)?.textContent.trim() || '';
  const value = key => field(key) === 'A confirmar' ? '' : field(key);
  const escape = str => str.replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
  function start() {
    const date = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value('date'));
    const time = /^(\d{2}):(\d{2})$/.exec(value('time'));
    if (!date || !time) return null;
    const [,d,m,y] = date, [,h,min] = time;
    const actual = new Date(Date.UTC(+y,+m-1,+d,+h,+min));
    if (actual.getUTCFullYear() !== +y || actual.getUTCMonth() !== +m-1 || actual.getUTCDate() !== +d || actual.getUTCHours() !== +h || actual.getUTCMinutes() !== +min) return null;
    const offset=document.documentElement.dataset.eventTimezoneOffset||'-03:00';
    const instant=new Date(`${y}-${m}-${d}T${h}:${min}:00${offset}`);
    if(Number.isNaN(instant.getTime()))return null;
    return instant.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  }
  // iCalendar lines folded by UTF-8 octets, not JS character count.
  function fold(line) {
    const encoder = new TextEncoder(); let result = '', bytes = 0;
    for (const ch of line) { const size = encoder.encode(ch).length; if (bytes+size>75) {result+='\r\n '; bytes=1;} result+=ch; bytes+=size; }
    return result;
  }
  function refresh() {
    calendar.hidden = !start();
    const note = document.querySelector('[data-m3-address-note]');
    if (note) note.hidden = Boolean(value('address'));
  }
  calendar.addEventListener('click', () => {
    const dt = start(); if (!dt) return;
    const title = document.querySelector('[data-event-name]')?.textContent.trim() || 'Mostra científica';
    const stamp = new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
    const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Medicina personalizada//Mostra//PT','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:medicina-personalizada-'+dt+'@mostra.local','DTSTAMP:'+stamp,'DTSTART:'+dt,'SUMMARY:'+escape(title),'LOCATION:'+escape([value('school'),value('location'),value('address')].filter(Boolean).join(', ')),'END:VEVENT','END:VCALENDAR'];
    const blob = new Blob([lines.map(fold).join('\r\n')+'\r\n'], {type:'text/calendar;charset=utf-8'});
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='mostra-cientifica.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  const observer = new MutationObserver(() => {if (document.documentElement.dataset.mediaMode) {refresh(); observer.disconnect();}});
  if (document.documentElement.dataset.mediaMode) refresh(); else observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-media-mode']});
})();
