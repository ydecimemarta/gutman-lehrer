// Ficha de proyecto · Gutman + Lehrer
// Lee los datos de la página en <script type="application/json" id="ficha-data"> y la carpeta de fotos en <body data-img>.
{
  const D=JSON.parse(document.getElementById('ficha-data').textContent);
  const IMG=document.body.dataset.img;

  // Portada: palabras escalonadas
  const ttl=document.getElementById('ttl');
  ttl.innerHTML=ttl.textContent.split(' ').map((w,i)=>`<span style="animation-delay:${.35+i*.18}s">${w}</span>`).join(' ');

  // Header, velo de la portada, parallax y botón flotante de WhatsApp
  const hd=document.getElementById('hd'),veil=document.getElementById('veil'),wa=document.getElementById('wa');
  const plenas=[...document.querySelectorAll('.plena img')];
  const contact=document.getElementById('contacto');
  let last=0,ticking=false;
  const frame=()=>{
    const y=scrollY,h=innerHeight;
    veil.style.setProperty('--dim',Math.min(1,y/h).toFixed(3));
    hd.classList.toggle('solid',y>h*.85);
    hd.classList.toggle('hide',y>h*.5&&y>last);
    const cr=contact.getBoundingClientRect();
    wa.classList.toggle('on',y>h*.9&&!(cr.top<h&&cr.bottom>0));
    last=y;
    plenas.forEach(img=>{
      const r=img.parentElement.getBoundingClientRect();
      if(r.bottom<0||r.top>h)return;
      const p=(r.top+r.height/2-h/2)/(h+r.height); // -0.5 … 0.5
      img.style.transform=`translate3d(0,${(p*-14).toFixed(2)}%,0)`;
    });
    ticking=false;
  };
  addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(frame)}},{passive:true});
  addEventListener('resize',frame);frame();

  // Entrada de bloques al hacer scroll
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
  document.querySelectorAll('.rv').forEach(el=>io.observe(el));

  // Luz y materia: tira horizontal
  if(document.getElementById('row')){
  const objs=D.objs||[];
  const row=document.getElementById('row');
  row.innerHTML=objs.map(([f,c])=>`<figure><img src="${IMG}${f}.webp" width="1280" height="1920" alt="${c}" draggable="false"><figcaption>${c}</figcaption></figure>`).join('');
  const step=()=>row.children[0].offsetWidth+parseFloat(getComputedStyle(row).columnGap||30);
  row.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();row.scrollBy({left:step(),behavior:'smooth'})}if(e.key==='ArrowLeft'){e.preventDefault();row.scrollBy({left:-step(),behavior:'smooth'})}});
  
  let dx=null,dl=0;
  row.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;dx=e.clientX;dl=row.scrollLeft;row.classList.add('drag')});
  addEventListener('pointermove',e=>{if(dx!==null)row.scrollLeft=dl-(e.clientX-dx)});
  addEventListener('pointerup',()=>{if(dx===null)return;dx=null;row.classList.remove('drag');const s=step();row.scrollTo({left:Math.round(row.scrollLeft/s)*s,behavior:'smooth'})});
  }

  // Antes / después con varios pares (solo si la ficha lo tiene)
  if(D.pairs&&document.getElementById('cmp')){
  const pairs=D.pairs;
  const tabs=document.getElementById('tabs'),cmp=document.getElementById('cmp'),imgA=document.getElementById('imgA'),imgB=document.getElementById('imgB'),rng=document.getElementById('rng'),hdl=document.getElementById('hdl');
  tabs.innerHTML=pairs.map((p,i)=>{const t=p.name.split(' · ').pop();return `<button class="th" role="tab" data-i="${i}" aria-label="${p.name}"><span class="tim"><img src="${IMG}${p.a}.webp" alt="" loading="lazy"><img src="${IMG}${p.b}.webp" alt="" loading="lazy"></span><span class="tl">${t[0].toUpperCase()+t.slice(1)}</span></button>`}).join('');
  let pr=pairs[0];
  const size=()=>{const wr=cmp.parentElement,cs=getComputedStyle(wr),side=cs.flexDirection==='row'&&tabs.offsetWidth?tabs.offsetWidth+parseFloat(cs.columnGap):0,maxW=wr.clientWidth-side,maxH=innerHeight*.82;let w=Math.min(maxW,maxH*pr.r);cmp.style.width=w+'px';cmp.style.height=(w/pr.r)+'px'};
  const setPair=i=>{
    pr=pairs[i];
    imgA.src=`${IMG}${pr.a}.webp`;imgA.alt=`${pr.name}, antes de la reforma`;
    imgB.src=`${IMG}${pr.b}.webp`;imgB.alt=`${pr.name}, después de la reforma`;
    [...tabs.children].forEach((t,j)=>t.setAttribute('aria-selected',j===i));
    rng.value=50;slide();size();
  };
  const slide=()=>{imgB.style.clipPath=`inset(0 0 0 ${rng.value}%)`;hdl.style.left=rng.value+'%'};
  rng.addEventListener('input',slide);
  tabs.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setPair(+b.dataset.i)});
  addEventListener('resize',size);setPair(0);
  }

  // Formulario de muestra con validación
  const form=document.getElementById('form');
  form.addEventListener('submit',e=>{
    e.preventDefault();let ok=true;
    form.querySelectorAll('[data-req]').forEach(l=>{const inp=l.querySelector('input');const bad=!inp.checkValidity()||(inp.type!=='checkbox'&&!inp.value.trim());l.classList.toggle('bad',bad);if(bad)ok=false});
    document.getElementById('ok').style.display=ok?'block':'none';
  });

  // Nombre gigante del footer: ocupa todo el ancho
  const gi=document.getElementById('giant');
  const fit=()=>{gi.style.transform='none';gi.style.transform=`scale(${gi.parentElement.clientWidth/gi.offsetWidth})`};
  new ResizeObserver(fit).observe(gi.parentElement);document.fonts&&document.fonts.ready.then(fit);

  // Pruebas: tipografía de títulos y color del footer
  // Lo elegido se guarda y se mantiene al pasar de página
  const tf=document.getElementById('font'),tfo=document.getElementById('foot');if(tf){
  const FONTS={cormorant:["'Cormorant Garamond'",300],bellefair:["'Bellefair'",400],tenor:["'Tenor Sans'",400]};
  let PNL={};try{PNL=JSON.parse(localStorage.getItem('gl-panel'))||{}}catch(e){}
  const keep=()=>{try{localStorage.setItem('gl-panel',JSON.stringify(PNL))}catch(e){}};
  const R=document.documentElement.style;
  const setFont=k=>{R.setProperty('--display',FONTS[k][0]+', serif');R.setProperty('--dw',FONTS[k][1]);setTimeout(fit,300)};
  if(FONTS[PNL.font]){tf.value=PNL.font;setFont(PNL.font)}
  if([...tfo.options].some(o=>o.value===PNL.foot)){tfo.value=PNL.foot;R.setProperty('--foot',PNL.foot)}
  tf.addEventListener('change',e=>{PNL.font=e.target.value;keep();setFont(PNL.font)});
  tfo.addEventListener('change',e=>{PNL.foot=e.target.value;keep();R.setProperty('--foot',PNL.foot)});
  }
}
