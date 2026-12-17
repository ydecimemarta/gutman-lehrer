// Menú mobile · Gutman + Lehrer
// Arma un panel a pantalla completa a partir de los links del header (nav + Contacto) y de la columna «Contacto» del footer,
// así los caminos relativos de cada página se respetan solos. Lo abre el botón «MENÚ» (.burger), visible hasta 860 px.
(()=>{
  const hd=document.querySelector('.hd'),btn=hd&&hd.querySelector('.burger');
  if(!btn)return;
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const links=[...hd.querySelectorAll('nav a')];
  const ct=hd.querySelector('.right a.u');if(ct)links.push(ct);
  const foot=[...document.querySelectorAll('.ft .col')].find(c=>/contacto/i.test(c.querySelector('.lbl')?.textContent||''));
  const extra=foot?[...foot.querySelectorAll('a')]:[];

  const panel=document.createElement('div');
  panel.className='mnav';panel.id='mnav';
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Menú');
  panel.innerHTML=`<ul>${links.map((a,i)=>`<li><a href="${esc(a.getAttribute('href'))}"${a.hasAttribute('aria-current')?' aria-current="page"':''}>${esc(a.textContent.trim())}<small>0${i+1}</small></a></li>`).join('')}</ul>`+
    `<div class="mfoot"><span class="lbl">Contacto</span>${extra.map(a=>`<a href="${esc(a.getAttribute('href'))}"${a.target?` target="${esc(a.target)}" rel="noopener"`:''}>${esc(a.textContent.trim())}</a>`).join('')}<span class="mlang">ES / EN</span></div>`;
  hd.after(panel);

  btn.setAttribute('aria-controls','mnav');btn.setAttribute('aria-expanded','false');
  const root=document.documentElement;let open=false;
  const set=v=>{
    open=v;panel.classList.toggle('on',v);root.classList.toggle('menu-open',v);
    btn.setAttribute('aria-expanded',v);btn.setAttribute('aria-label',v?'Cerrar menú':'Abrir menú');btn.textContent=v?'CERRAR':'MENÚ';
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
