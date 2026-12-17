// Menú mobile · Gutman + Lehrer
// Arma un panel a pantalla completa a partir de los links del header (nav + Contacto) y de la columna «Contacto» del footer,
// así los caminos relativos de cada página se respetan solos. Lo abre el botón «MENÚ» (.burger), visible hasta 860 px.
// También maneja el selector de idioma ES / EN: al cambiar de idioma se conserva la sección (#ancla) en la que se estaba.
(()=>{
  const EN=document.documentElement.lang==='en';
  const L=EN?{menu:'Menu',open:'Open menu',close:'Close menu',btnOpen:'MENU',btnClose:'CLOSE',contact:'Contact'}
           :{menu:'Menú',open:'Abrir menú',close:'Cerrar menú',btnOpen:'MENÚ',btnClose:'CERRAR',contact:'Contacto'};
  // Selector de idioma: la píldora se desliza hacia el otro idioma y recién ahí cambia de página.
  // La otra versión abre en la misma sección (las anclas tienen el mismo id en los dos idiomas).
  document.addEventListener('click',e=>{
    const a=e.target.closest('.lang a[data-lang]');
    if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();
    if(a.hasAttribute('aria-current'))return;
    const url=a.href.split('#')[0]+location.hash;
    document.querySelectorAll('.lang').forEach(l=>l.classList.add('to-'+a.dataset.lang));
    const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
    setTimeout(()=>{location.href=url},still?0:280);
  });
  // Al volver con «atrás», el switch vuelve a marcar el idioma de la página
  addEventListener('pageshow',()=>document.querySelectorAll('.lang').forEach(l=>l.classList.remove('to-en','to-es')));
  const hd=document.querySelector('.hd'),btn=hd&&hd.querySelector('.burger');
  if(!btn)return;
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const links=[...hd.querySelectorAll('nav a')];
  const ct=hd.querySelector('.right a.u');if(ct)links.push(ct);
  const foot=[...document.querySelectorAll('.ft .col')].find(c=>/^contact/i.test(c.querySelector('.lbl')?.textContent||''));
  const extra=foot?[...foot.querySelectorAll('a')]:[];
  const lg=hd.querySelector('.lang');

  const panel=document.createElement('div');
  panel.className='mnav';panel.id='mnav';
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label',L.menu);
  panel.innerHTML=`<ul>${links.map((a,i)=>`<li><a href="${esc(a.getAttribute('href'))}"${a.hasAttribute('aria-current')?' aria-current="page"':''}>${esc(a.textContent.trim())}<small>0${i+1}</small></a></li>`).join('')}</ul>`+
    `<div class="mfoot"><span class="lbl">${L.contact}</span>${extra.map(a=>`<a href="${esc(a.getAttribute('href'))}"${a.target?` target="${esc(a.target)}" rel="noopener"`:''}>${esc(a.textContent.trim())}</a>`).join('')}${lg?`<span class="mlang lang" role="group" aria-label="${esc(lg.getAttribute('aria-label')||'')}">${lg.innerHTML}</span>`:''}</div>`;
  hd.after(panel);

  btn.setAttribute('aria-controls','mnav');btn.setAttribute('aria-expanded','false');
  const root=document.documentElement;let open=false;
  const set=v=>{
    open=v;panel.classList.toggle('on',v);root.classList.toggle('menu-open',v);
    btn.setAttribute('aria-expanded',v);btn.setAttribute('aria-label',v?L.close:L.open);btn.textContent=v?L.btnClose:L.btnOpen;
    if(v)panel.querySelector('a')?.focus({preventScroll:true});
  };
  btn.addEventListener('click',()=>set(!open));
  // Un link del panel (por ejemplo «Contacto», que es un ancla en la misma página) cierra el menú
  panel.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
  addEventListener('keydown',e=>{
    if(!open)return;
    if(e.key==='Escape'){set(false);btn.focus()}
    if(e.key==='Tab'){ // el foco no se escapa del menú
      const f=[btn,...panel.querySelectorAll('a')],i=f.indexOf(document.activeElement);
      if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}
      else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}
    }
  });
  // Si la pantalla se agranda hasta desktop, el menú se cierra
  matchMedia('(min-width:861px)').addEventListener('change',m=>{if(m.matches&&open)set(false)});
  // Al volver con «atrás» desde otra página, el menú no queda abierto
  addEventListener('pageshow',()=>{if(open)set(false)});
})();
