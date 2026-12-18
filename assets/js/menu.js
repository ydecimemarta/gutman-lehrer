// Menú mobile · Gutman + Lehrer (v2, 18/12/2026)
// Una hoja de vidrio que baja desde arriba sobre la página desenfocada (así se entiende que es un pop-up
// y que la página sigue detrás). Se cierra con la cruz, tocando fuera o con Escape.
// Los links salen del header (Inicio + nav + Contacto), así los caminos relativos de cada página se respetan solos.
// También maneja:
//  · el selector de idioma ES / EN: conserva la sección (#ancla) y, si se cambia desde el menú, el menú sigue abierto en la otra versión;
//  · los links de mail: en computadora se ven como «dirección + ícono de copiar», la copian y muestran «Email copiado»;
//    los botones de vidrio del contacto conservan «Escribir un mail» y al copiar muestran la dirección en el aviso;
//    en celular muestran la dirección con un sobre y abren la app de mail.
(()=>{
  const EN=document.documentElement.lang==='en';
  const L=EN?{menu:'Menu',open:'Open menu',close:'Close menu',home:'Home',wa:'WhatsApp',copied:'Email copied',copyTo:'Copy email address',write:'Write an email',lang:'Language'}
           :{menu:'Menú',open:'Abrir menú',close:'Cerrar menú',home:'Inicio',wa:'WhatsApp',copied:'Email copiado',copyTo:'Copiar la dirección de mail',write:'Escribir un mail',lang:'Idioma'};
  const root=document.documentElement;
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const KEEP='gl-menu-open';

  // ---------- Aviso chico («Dirección copiada») ----------
  let toastEl,toastT;
  const toast=msg=>{
    if(!toastEl){toastEl=document.createElement('div');toastEl.className='gl-toast';toastEl.setAttribute('role','status');toastEl.setAttribute('aria-live','polite');document.body.append(toastEl)}
    toastEl.innerHTML=`<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${esc(msg)}</span>`;
    toastEl.classList.remove('on');void toastEl.offsetWidth;toastEl.classList.add('on');
    clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),2200);
  };
  const copy=async txt=>{
    try{await navigator.clipboard.writeText(txt);return true}
    catch(e){ // navegadores sin permiso de portapapeles
      const t=document.createElement('textarea');t.value=txt;t.setAttribute('readonly','');t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();
      let ok=false;try{ok=document.execCommand('copy')}catch(_){ }t.remove();return ok}
  };
  const fine=matchMedia('(hover:hover) and (pointer:fine)');
  const ENV='<svg class="mi" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  const CPY='<svg class="mi" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M15.5 8.5V6.5A2.5 2.5 0 0 0 13 4H6.5A2.5 2.5 0 0 0 4 6.5V13a2.5 2.5 0 0 0 2.5 2.5h2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  // En computadora, cada link de mail pasa a ser «dirección + ícono de copiar» (en botones como «Escribir un mail» también)
  const mailCopyUI=()=>{if(!fine.matches)return;
    document.querySelectorAll('a[href^="mailto:"]:not(.mcopy):not(.glass)').forEach(a=>{
      const addr=decodeURIComponent(a.getAttribute('href').slice(7).split('?')[0]);
      a.classList.add('mcopy');a.innerHTML=`<span>${esc(addr)}</span>${CPY}`;a.setAttribute('aria-label',`${L.copyTo}: ${addr}`);a.title=L.copyTo})};

  document.addEventListener('click',async e=>{
    // Mail: en computadora se copia la dirección (en celular, el link abre la app de mail como siempre)
    const m=e.target.closest('a[href^="mailto:"]');
    if(m&&fine.matches&&!e.metaKey&&!e.ctrlKey){
      e.preventDefault();
      const addr=decodeURIComponent(m.getAttribute('href').slice(7).split('?')[0]);
      if(await copy(addr))toast(m.classList.contains('glass')?`${L.copied}: ${addr}`:L.copied);else location.href=m.href;
      return;
    }
    // Selector de idioma: la píldora se desliza y recién ahí cambia de página, en la misma sección
    const a=e.target.closest('.lang a[data-lang]');
    if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();
    if(a.hasAttribute('aria-current'))return;
    const url=a.href.split('#')[0]+location.hash;
    try{if(a.closest('.mnav'))sessionStorage.setItem(KEEP,'1')}catch(_){ }
    document.querySelectorAll('.lang').forEach(l=>l.classList.add('to-'+a.dataset.lang));
    const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
    setTimeout(()=>{location.href=url},still?0:320);
  });
  mailCopyUI();
  // Al volver con «atrás», el switch vuelve a marcar el idioma de la página
  addEventListener('pageshow',()=>document.querySelectorAll('.lang').forEach(l=>l.classList.remove('to-en','to-es')));

  // ---------- Menú ----------
  const hd=document.querySelector('.hd'),btn=hd&&hd.querySelector('.burger');
  if(!btn)return;
  const logo=hd.querySelector('.logo');
  const links=[];
  if(logo)links.push({href:logo.getAttribute('href'),text:L.home,cur:logo.hasAttribute('aria-current')});
  hd.querySelectorAll('nav a').forEach(a=>links.push({href:a.getAttribute('href'),text:a.textContent.trim(),cur:a.hasAttribute('aria-current')}));
  const ct=hd.querySelector('.right a.u');if(ct)links.push({href:ct.getAttribute('href'),text:ct.textContent.trim()});
  const waA=document.querySelector('a[href^="https://wa.me/"]');
  const mailA=document.querySelector('a[href^="mailto:"]');
  const mail=mailA?decodeURIComponent(mailA.getAttribute('href').slice(7).split('?')[0]):'';
  const lg=hd.querySelector('.lang');

  const panel=document.createElement('div');
  panel.className='mnav';panel.id='mnav';
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label',L.menu);
  panel.innerHTML=`<div class="msheet">
    <div class="mtop"><span class="mlogo">GUTMAN + LEHRER</span><button class="mx" type="button" aria-label="${L.close}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button></div>
    <ul>${links.map(l=>`<li><a href="${esc(l.href)}"${l.cur?' aria-current="page"':''}>${esc(l.text)}</a></li>`).join('')}</ul>
    <div class="mfoot">
      <div class="mquick">
        ${waA?`<a class="mchip" href="${esc(waA.getAttribute('href'))}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z"/></svg>${L.wa}</a>`:''}
        ${mail?`<a class="mchip mmail" href="mailto:${esc(mail)}" aria-label="${L.write}: ${esc(mail)}">${ENV}<span>${esc(mail)}</span></a>`:''}
      </div>
      ${lg?`<span class="lang mlang" role="group" aria-label="${esc(lg.getAttribute('aria-label')||L.lang)}">${lg.innerHTML}</span>`:''}
    </div>
  </div>`;
  document.body.append(panel);
  mailCopyUI();
  const sheet=panel.querySelector('.msheet'),xb=panel.querySelector('.mx');

  btn.setAttribute('aria-controls','mnav');btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-label',L.open);
  let open=false,lastFocus=null;
  const set=(v,instant)=>{
    if(instant){panel.classList.add('instant');requestAnimationFrame(()=>requestAnimationFrame(()=>panel.classList.remove('instant')))}
    open=v;panel.classList.toggle('on',v);root.classList.toggle('menu-open',v);btn.setAttribute('aria-expanded',v);
    if(v){lastFocus=document.activeElement;xb.focus({preventScroll:true})}
    else if(lastFocus&&lastFocus!==document.body&&document.contains(lastFocus))lastFocus.focus({preventScroll:true});
  };
  btn.addEventListener('click',()=>set(true));
  xb.addEventListener('click',()=>set(false));
  // Tocar fuera de la hoja (la página desenfocada) vuelve a la página
  panel.addEventListener('click',e=>{if(!sheet.contains(e.target))set(false)});
  // Un link de sección cierra el menú (por ejemplo «Contacto», que es un ancla en la misma página).
  // El cambio de idioma y los atajos de contacto no lo cierran.
  sheet.addEventListener('click',e=>{if(e.target.closest('ul a'))set(false)});
  addEventListener('keydown',e=>{
    if(!open)return;
    if(e.key==='Escape'){set(false);btn.focus()}
    if(e.key==='Tab'){ // el foco no se escapa del menú
      const f=[...sheet.querySelectorAll('a,button')],i=f.indexOf(document.activeElement);
      if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}
      else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}
    }
  });
  // Si la pantalla se agranda hasta desktop, el menú se cierra
  matchMedia('(min-width:861px)').addEventListener('change',m=>{if(m.matches&&open)set(false)});
  // Si se cambió de idioma desde el menú, la otra versión abre con el menú ya abierto
  let keep=false;try{keep=sessionStorage.getItem(KEEP)==='1';sessionStorage.removeItem(KEEP)}catch(_){ }
  if(keep&&!matchMedia('(min-width:861px)').matches)set(true,true);
  // Al volver con «atrás» desde otra página (copia guardada en memoria), el menú no queda abierto
  addEventListener('pageshow',e=>{if(e.persisted&&open)set(false)});
})();
