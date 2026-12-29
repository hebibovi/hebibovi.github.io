// FlightSim: başlanğıc ekranı, Google ilə giriş, pul və təyyarə sahibliyi
// Google girişi üçün Client ID (gizli deyil): Google Cloud Console → APIs & Services → Credentials →
// OAuth client ID (Web application), Authorized JavaScript origins: https://ismayilhabibov.com
const GOOGLE_CLIENT_ID='';
const ECON={start:50000,price:{A320:0,B737:120000,A350:200000,B787:320000,A3ST:350000,B744:420000,A380:500000,A225:600000}};
const ACCT={user:null,d:null};
const fmt$=n=>'$'+Math.round(n).toLocaleString('en-US');
const acKey=u=>'fsAcct:'+(u&&u.id||'guest');
function acLoad(u){let d=null;try{d=JSON.parse(lsGet(acKey(u))||'null')}catch(e){}
  if(!d&&u&&!u.guest){try{d=JSON.parse(lsGet(acKey(null))||'null')}catch(e){}}   // qonaq irəliləyişi Google hesabına keçir
  if(!d||typeof d.cash!=='number')d={cash:ECON.start,owned:['A320'],flights:0,earned:0};
  if(!Array.isArray(d.owned))d.owned=[];if(!d.owned.includes('A320'))d.owned.unshift('A320');return d}
function acSave(){if(ACCT.d)lsSet(acKey(ACCT.user),JSON.stringify(ACCT.d))}
function acSetUser(u){ACCT.user=u;ACCT.d=acLoad(u);acSave();lsSet('fsUser',JSON.stringify(u));if(!acOwned(sel.ac))sel.ac='A320';acctUI()}
function acOwned(k){return !!(ACCT.d&&ACCT.d.owned.includes(k))}
// Sərbəst uçuş: daxil olmuş pilot bütün təyyarələri sürə bilər (alış digər rejimlər üçündür)
function acFreeAll(){return sel.type==='free'}   // Free Flight: bütün təyyarələr pulsuz — qonaq da, login olan da
function acUsable(k){return acOwned(k)||acFreeAll()}
function acBuy(k){const p=ECON.price[k]||0,A=AIRCRAFT[k];if(acOwned(k)||ACCT.d.cash<p)return false;
  {const q=`Buy the ${A.name} for ${fmt$(p)}?`;if(!confirm(typeof tr==="function"?tr(q):q))return false}
  ACCT.d.cash-=p;ACCT.d.owned.push(k);acSave();sel.ac=k;applyType();acctUI();return true}
// Uçuş qazancı: bilet gəliri × eniş keyfiyyəti + bonuslar
function acPay(o){if(!ACCT.d)return '';
  // yük təyyarəsi: tonla ödənilir (bileti yoxdur)
  const base=ac.cargo?ac.cargo*(o.stand?160:70):ac.pax*(o.stand?45:20),q=[0,0.55,0.8,1][o.stars],tk=Math.round(base*q);
  const L=[[ac.cargo?`Yük gəliri (${ac.cargo} t)`:o.stand?`Bilet gəliri (${ac.pax} sərnişin)`:'Bərə uçuşu (zolaqdan)',fmt$(base)],[`Eniş keyfiyyəti ${'⭐'.repeat(o.stars)}`,'×'+q]];
  let tot=tk;if(o.touch>-150){tot+=1500;L.push(['Yumşaq eniş bonusu','+'+fmt$(1500)])}
  if(o.hits){tot+=o.hits*250;L.push([`Halqalar (${o.hits})`,'+'+fmt$(o.hits*250)])}
  ACCT.d.cash+=tot;ACCT.d.earned+=tot;ACCT.d.flights++;acSave();acctUI();
  const nx=Object.keys(ECON.price).find(k=>!acOwned(k));
  const goal=nx?`<div style="opacity:.7;font-size:12px;margin-top:4px">${AIRCRAFT[nx].key}: ${ACCT.d.cash>=ECON.price[nx]?'Hangarda almağa hazırdır!':fmt$(ECON.price[nx]-ACCT.d.cash)+' qalıb'}</div>`:'';
  return `<div class="earn">${L.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')}<div class="tot"><span>Qazanc</span><span>+${fmt$(tot)}</span></div><div><span>Balans</span><b>${fmt$(ACCT.d.cash)}</b></div>${goal}</div>`}
function acAvatar(el,u){const p=u&&u.pic;el.style.backgroundImage=p?`url("${p}")`:'';el.textContent=p?'':((u&&u.name||'P').trim()[0]||'P').toUpperCase()}
function acctUI(){const u=ACCT.user,d=ACCT.d;if(!d)return;
  acAvatar($('pAv'),u);$('pName').textContent=u&&!u.guest?u.name:'Guest pilot';$('pSub').textContent=u&&!u.guest?`${d.flights} flights · Google account`:`${d.flights} flights · saved on this device`;
  $('pCash').textContent=fmt$(d.cash);$('tHang').textContent=`${d.owned.length} / ${Object.keys(AIRCRAFT).length} aircraft`;
  {const r=typeof curRoute==='function'?curRoute():{from:'GYD',to:'GNJ'};$('flySub').textContent=AIRCRAFT[sel.ac].name+' · '+r.from+' → '+r.to;
   const q=$('qsSub');if(q)q.textContent=AIRCRAFT[sel.ac].key+' · '+r.from+' → '+r.to+' · '+({free:'Free Flight',sched:'Scheduled',train:'Training',chal:'Challenge'}[sel.type]||'')}
  const nx=Object.keys(ECON.price).find(k=>!acOwned(k));
  $('pLine').textContent=nx?`Earn money on every flight. Next aircraft: ${AIRCRAFT[nx].key} for ${fmt$(ECON.price[nx])}.`:'Your fleet is complete. Fly them all!';
  if(nx){const p=ECON.price[nx];$('gLbl').textContent=`Next: ${AIRCRAFT[nx].name}`;$('gVal').textContent=`${fmt$(Math.min(d.cash,p))} / ${fmt$(p)}`;$('gBar').style.width=Math.min(100,d.cash/p*100)+'%'}
  else{$('gLbl').textContent='Total earned';$('gVal').textContent=fmt$(d.earned);$('gBar').style.width='100%'}
  if($('hCash'))$('hCash').textContent=fmt$(d.cash)}
function acctS1(){const own=acUsable(sel.ac),p=ECON.price[sel.ac]||0,guestFree=sel.type==='free'&&ACCT.user&&ACCT.user.guest;
  $('s1Lock').innerHTML=own?'':guestFree?`<svg class="ico" style="width:18px;height:18px"><use href="#i-lock"/></svg>Log in to fly every aircraft in Free Flight`:`<svg class="ico" style="width:18px;height:18px"><use href="#i-lock"/></svg>${fmt$(p)} · unlock in the Hangar`;
  $('s1Next').firstChild.textContent=own?'Next ':'Hangar ';
  let lb=$('acCar').querySelector('.lockb');if(!own&&!lb){lb=document.createElement('span');lb.className='lockb';lb.innerHTML='<svg class="ico"><use href="#i-lock"/></svg>Locked';$('acCar').appendChild(lb)}if(own&&lb)lb.remove()}
function s1Next(){if(acUsable(sel.ac))mGo('s2');else mGo('hangar')}
// ---- Profil paneli ----
function acctPanel(v){const u=ACCT.user,d=ACCT.d;$('acct').style.display=v?'flex':'none';if(!v)return;
  acAvatar($('acAv'),u);$('acNm').textContent=u&&!u.guest?u.name:'Guest pilot';
  $('acSub').textContent=u&&!u.guest?'Signed in with Google':'Progress is saved only on this device. Sign in with Google to keep it.';
  $('acCash').textContent=fmt$(d.cash);$('acFl').textContent=d.flights;$('acEarn').textContent=fmt$(d.earned);
  $('acG').style.display=u&&!u.guest?'none':'flex';$('acOut').textContent=u&&!u.guest?'Sign out':'Switch account'}
function acctGoogle(){acctPanel(false);splashShow(true)}
function acctSignOut(){try{window.google&&google.accounts.id.disableAutoSelect()}catch(e){}lsSet('fsUser','');acctPanel(false);splashShow(true)}
// ---- Başlanğıc ekranı ----
function splashShow(auth){const s=$('splash');document.body.classList.add('spl');s.style.display='flex';s.classList.remove('out');s.classList.toggle('step2',!!auth);$('authErr').style.display='none';if(auth)gsiInit()}
function splashDone(){const s=$('splash');s.classList.add('out');document.body.classList.remove('spl');setTimeout(()=>{if(s.classList.contains('out'))s.style.display='none'},520);acctUI()}
function splashStart(){let u=null;try{u=JSON.parse(lsGet('fsUser')||'null')}catch(e){}
  if(u&&u.id){acSetUser(u);splashDone()}else splashShow(true)}
let GSI=0;
function gsiInit(){if(!GOOGLE_CLIENT_ID){$('gBtn').style.display='flex';return}
  $('gBtn').style.display='none';
  const go=()=>{try{google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID,callback:gsiCred,ux_mode:'popup',auto_select:false,itp_support:true});
    const w=Math.min(360,$('authBox').clientWidth-56)|0;$('gsiBox').innerHTML='';
    google.accounts.id.renderButton($('gsiBox'),{theme:'filled_blue',size:'large',shape:'pill',text:'continue_with',width:w,logo_alignment:'left'})}catch(e){gsiErr()}};
  if(window.google&&google.accounts&&google.accounts.id)return go();
  if(GSI)return;GSI=1;const sc=document.createElement('script');sc.src='https://accounts.google.com/gsi/client';sc.async=true;sc.onload=go;sc.onerror=()=>{GSI=0;gsiErr()};document.head.appendChild(sc)}
function gsiErr(){$('gBtn').style.display='flex';const e=$('authErr');e.textContent='Google sign-in could not load. Check your connection or play as guest.';e.style.display='block'}
function gsiCred(r){try{const b=r.credential.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
    const j=JSON.parse(decodeURIComponent(atob(b).split('').map(c=>'%'+('00'+c.charCodeAt(0).toString(16)).slice(-2)).join('')));
    acSetUser({id:'g:'+j.sub,name:j.name||j.given_name||'Pilot',pic:j.picture||'',guest:false});splashDone()}catch(e){gsiErr()}}
$('spStart').onclick=splashStart;
$('guestBtn').onclick=()=>{acSetUser({id:'guest',name:'Guest pilot',guest:true});splashDone()};
$('gBtn').onclick=()=>{if(!GOOGLE_CLIENT_ID){const e=$('authErr');e.textContent='Google sign-in is being set up. Play as guest for now: your progress moves to your Google account when you sign in later.';e.style.display='block';return}gsiInit()};
addEventListener('keydown',e=>{const s=$('splash');if(s.style.display!=='none'&&!s.classList.contains('step2')&&!s.classList.contains('out')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();splashStart()}});
$('spStartCash').textContent=fmt$(ECON.start);
// Səhifə açılanda: əvvəlki istifadəçinin məlumatı fonda yüklənir (menyu hazır olsun)
{let u=null;try{u=JSON.parse(lsGet('fsUser')||'null')}catch(e){}ACCT.user=u&&u.id?u:{id:'guest',name:'Guest pilot',guest:true};ACCT.d=acLoad(ACCT.user);if(!acOwned(sel.ac))sel.ac='A320';acctUI()}
