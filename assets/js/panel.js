// Panel de revisión (temporal): tipografía de títulos y color del footer.
// Lo elegido se guarda en el navegador y se mantiene al pasar de página.
{
  const tf=document.getElementById('font'),tfo=document.getElementById('foot');
  if(tf&&tfo){
    const FONTS={cormorant:["'Cormorant Garamond'",300],bellefair:["'Bellefair'",400],tenor:["'Tenor Sans'",400]};
    let PNL={};try{PNL=JSON.parse(localStorage.getItem('gl-panel'))||{}}catch(e){}
    const keep=()=>{try{localStorage.setItem('gl-panel',JSON.stringify(PNL))}catch(e){}};
    const R=document.documentElement.style,gi=document.getElementById('giant');
    const fit=()=>{if(!gi)return;gi.style.transform='none';gi.style.transform=`scale(${gi.parentElement.clientWidth/gi.offsetWidth})`};
    const setFont=k=>{R.setProperty('--display',FONTS[k][0]+', serif');R.setProperty('--dw',FONTS[k][1]);setTimeout(fit,300)};
    if(FONTS[PNL.font]){tf.value=PNL.font;setFont(PNL.font)}
    if([...tfo.options].some(o=>o.value===PNL.foot)){tfo.value=PNL.foot;R.setProperty('--foot',PNL.foot)}
    tf.addEventListener('change',e=>{PNL.font=e.target.value;keep();setFont(PNL.font)});
    tfo.addEventListener('change',e=>{PNL.foot=e.target.value;keep();R.setProperty('--foot',PNL.foot)});
  }
}
