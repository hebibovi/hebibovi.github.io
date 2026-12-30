// FlightSim: menyu seçim sahələri. Telefonun öz seçicisi (iOS təkəri, Android siyahısı) əvəzinə oyunun öz dizaynı:
// 8-ə qədər variant → sahənin içində düymələr (chips); çox variant → oyunun üslubunda açılan panel.
// Məntiq dəyişmir: gizli <select>-in dəyəri dəyişir və 'change' hadisəsi göndərilir.
(()=>{
  const css=`.fld select,.apf select{pointer-events:none}
.pkChips{display:flex;gap:6px;min-height:calc(48*var(--u,1px))}.pkChips .pc{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:5px 4px;border-radius:calc(8*var(--u,1px));border:1px solid rgba(255,255,255,.14);background:rgba(10,20,40,.55);font-size:max(12px,calc(14*var(--u,1px)));font-weight:600;color:#d3dceb;cursor:pointer;line-height:1.15;transition:background .15s,border-color .15s}
.pkChips .pc:hover{border-color:rgba(90,168,255,.6)}.pkChips .pc.on{background:#1f7bff;border-color:#1f7bff;color:#fff}
.pkChips.many{display:grid;grid-template-columns:repeat(4,1fr)}.pkChips.many .pc{min-height:calc(40*var(--u,1px));font-size:max(11px,calc(13*var(--u,1px)))}@media(max-width:560px){.pkChips.many,.pkChips.four{display:grid;grid-template-columns:repeat(2,1fr)}}.pkChips .pc small{display:block;font-size:.78em;font-weight:500;opacity:.75;margin-top:1px}
#pkPop{position:fixed;z-index:60;display:none;flex-direction:column;max-height:min(60vh,420px);overflow:auto;padding:6px;border-radius:14px;background:rgba(12,22,40,.97);border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 50px rgba(0,0,0,.55);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);font-family:Inter,system-ui,sans-serif}
#pkPop.on{display:flex}#pkPop .po{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:9px;color:#e6edf7;font-size:14px;font-weight:500;cursor:pointer;white-space:nowrap}
#pkPop .po:hover{background:rgba(255,255,255,.07)}#pkPop .po.on{background:rgba(31,123,255,.22);color:#fff;font-weight:700}#pkPop .po.on::after{content:'✓';margin-left:auto;color:#5aa8ff}
#pkPop .po.dis{opacity:.4;pointer-events:none}#pkVeil{position:fixed;inset:0;z-index:59;display:none}#pkVeil.on{display:block}
.fld.pkOpen,.apf.pkOpen{border-color:#1f7bff;box-shadow:0 0 0 3px rgba(31,123,255,.25)}`;
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  const pop=document.createElement('div');pop.id='pkPop';const veil=document.createElement('div');veil.id='pkVeil';document.body.append(veil,pop);
  let cur=null;
  const close=()=>{pop.classList.remove('on');veil.classList.remove('on');if(cur)cur.f.classList.remove('pkOpen');cur=null};
  veil.addEventListener('pointerdown',e=>{e.preventDefault();close()});
  window.addEventListener('resize',close);document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  const pick=(sel,v)=>{if(sel.value!==v){sel.value=v;sel.dispatchEvent(new Event('change',{bubbles:true}));sel.dispatchEvent(new Event('input',{bubbles:true}))}syncAll()};
  function open(f,sel){close();cur={f,sel};f.classList.add('pkOpen');pop.innerHTML='';
    [...sel.options].forEach(o=>{const d=document.createElement('div');d.className='po'+(o.value===sel.value?' on':'')+(o.disabled?' dis':'');d.textContent=o.textContent;
      d.onclick=()=>{pick(sel,o.value);close()};pop.appendChild(d)});
    const r=f.getBoundingClientRect(),W=innerWidth,H=innerHeight;pop.style.minWidth=Math.max(r.width,180)+'px';pop.style.maxWidth=Math.min(W-16,520)+'px';
    pop.classList.add('on');veil.classList.add('on');
    const ph=pop.offsetHeight,pw=pop.offsetWidth,below=H-r.bottom-8,above=r.top-8;
    let top=below>=ph||below>=above?r.bottom+6:r.top-6-Math.min(ph,above);top=Math.max(8,Math.min(top,H-8-Math.min(ph,H-16)));
    pop.style.top=top+'px';pop.style.left=Math.max(8,Math.min(r.left,W-8-pw))+'px';
    const on=pop.querySelector('.on');if(on)on.scrollIntoView({block:'nearest'})}
  // az variantlı sahələr → düymələr
  function chips(f,sel){let c=f.nextElementSibling;if(!c||!c.classList.contains('pkChips')){c=document.createElement('div');c.className='pkChips';f.after(c);f.style.display='none'}
    const sig=[...sel.options].map(o=>o.value+':'+o.textContent).join('|')+'#'+sel.value;if(c._sig===sig)return;c._sig=sig;c.innerHTML='';c.classList.toggle('many',sel.options.length>4);c.classList.toggle('four',sel.options.length===4);
    [...sel.options].forEach(o=>{const b=document.createElement('div');b.className='pc'+(o.value===sel.value?' on':'');
      const t=o.textContent,m=t.match(/^(\d\d:\d\d) · (.+)$/);if(m){b.textContent=m[2];const s=document.createElement('small');s.textContent=m[1];b.appendChild(s)}else b.textContent=t;
      b.onclick=()=>pick(sel,o.value);c.appendChild(b)})}
  const CHIP_IDS=new Set(['selTod','selWx','selTr','selCam','selGfx']);
  function syncAll(){document.querySelectorAll('.fld select,.apf select').forEach(sel=>{const f=sel.parentElement;
    if(CHIP_IDS.has(sel.id)&&sel.options.length&&sel.options.length<=8)chips(f,sel);
    if(!f._pk){f._pk=1;f.addEventListener('click',e=>{if(e.target.closest('.x'))return;e.preventDefault();open(f,sel)})}})}
  // menyu ekranları yenilənəndə (renderS1/S2…) düymələri təzələ
  const obs=new MutationObserver(()=>{clearTimeout(obs.t);obs.t=setTimeout(syncAll,30)});
  const start=()=>{syncAll();const m=document.getElementById('menu');if(m)obs.observe(m,{subtree:true,childList:true,attributes:true,attributeFilter:['class']})};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
  window.pkSync=syncAll;
})();
