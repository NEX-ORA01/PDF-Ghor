/* ===== PDF ঘর — দোকানের ইনবক্স (Shop inbox) =====
   দোকানের কম্পিউটারে ফোন থেকে আসা ছবি জমা রাখে।
   - দোকানের একটাই স্থায়ী কোড/QR (এই ব্রাউজারে সেভ থাকে, কোনো সার্ভারে যায় না)
   - ওয়েবসাইটের যেকোনো ট্যাব খোলা থাকলে সেই ট্যাব ছবি গ্রহণ করে (একসাথে একটা ট্যাবই)
   - ছবি এই ব্রাউজারের IndexedDB-তে NID / Photo / A4 ফোল্ডারে জমা থাকে, ২৪ ঘণ্টা পর নিজে মুছে যায়
   - ফোনের দিক: /send  */
(()=>{'use strict';
if(window.PGShop)return;
const LANG=/^\/en(\/|$)/.test(location.pathname)?'en':'bn',T=(b,e)=>LANG==='bn'?b:e;
const AL='23456789ABCDEFGHJKMNPQRSTUVWXYZ',PFX='pdfghor-shop-',KEY='pg-shop',DBN='pdfghor-shop';
const TTL=24*3600*1000;            /* কত সময় পর ছবি নিজে মুছবে */
const MAX_ITEMS=300,MAX_BYTES=25e6; /* ইনবক্সে সর্বোচ্চ ছবি, একটা ছবির সর্বোচ্চ সাইজ */
const KINDS=['nid','photo','a4'];
const coarse=matchMedia('(pointer:coarse)').matches&&innerWidth<900;
const bnum=n=>LANG==='bn'?String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]):String(n);
const KN={nid:T('NID','NID'),photo:T('ছবি','Photo'),a4:T('A4 কাগজ','A4 paper')};

/* ---------- সেটিংস (কোড + দোকানের নাম) ---------- */
const get=()=>{try{const s=JSON.parse(localStorage.getItem(KEY)||'null');return s&&/^[A-Z2-9]{8}$/.test(s.code)?s:null}catch(e){return null}};
const put=s=>{try{s?localStorage.setItem(KEY,JSON.stringify(s)):localStorage.removeItem(KEY)}catch(e){}};
const newCode=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(x=>AL[x%AL.length]).join('');
const cleanCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const link=c=>location.origin+'/send#ph='+c;

/* ---------- IndexedDB ---------- */
let dbp=null;
const db=()=>dbp||(dbp=new Promise((ok,no)=>{const q=indexedDB.open(DBN,1);q.onupgradeneeded=()=>q.result.createObjectStore('inbox',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}));
const tx=async(m,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('inbox',m),s=t.objectStore('inbox'),r=f(s);t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})};
const all=async()=>{try{return(await tx('readonly',s=>s.getAll()))||[]}catch(e){return[]}};
const putRec=r=>tx('readwrite',s=>s.put(r));
const delRec=id=>tx('readwrite',s=>s.delete(id));
async function purge(){const l=await all(),lim=Date.now()-TTL;let k=0;for(const r of l)if(r.t<lim){await delRec(r.id);k++}if(k)bc&&bc.postMessage({t:'inbox'});return k}

/* ---------- ট্যাবগুলোর মধ্যে যোগাযোগ ---------- */
const bc=window.BroadcastChannel?new BroadcastChannel('pg-shop'):null;
const subs=[];const emit=()=>subs.forEach(f=>{try{f(state())}catch(e){}});
let isHost=false,online=false,phones=0,err='',remote={online:false,phones:0,t:0,has:false},peer=null,conns=new Set(),retryT=0,electing=false;
const state=()=>({enabled:!!get(),host:isHost,online:isHost?online:remote.has&&remote.online,phones:isHost?phones:remote.phones,otherTab:!isHost&&remote.has,err});
const tell=()=>{bc&&bc.postMessage({t:'st',online,phones});emit();chipUpd()};

/* ---------- ছবি গ্রহণ (শুধু যে ট্যাব "হোস্ট") ---------- */
const loadJs=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
const needPeer=async()=>{if(!window.Peer)await loadJs('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js')};
function stopPeer(){clearTimeout(retryT);if(peer){try{peer.destroy()}catch(e){}}peer=null;conns=new Set();online=false;phones=0}
async function openPeer(){
 clearTimeout(retryT);const s=get();if(!s||!isHost)return;
 try{await needPeer()}catch(e){err='net';tell();retryT=setTimeout(openPeer,10000);return}
 stopPeer();err='';const p=peer=new Peer(PFX+s.code),retry=ms=>{if(peer!==p)return;try{p.destroy()}catch(e){}peer=null;online=false;tell();retryT=setTimeout(openPeer,ms)};
 p.on('open',()=>{online=true;err='';tell()});
 p.on('error',e=>{if(peer!==p)return;err=e.type==='unavailable-id'?'busy':'net';retry(e.type==='unavailable-id'?8000:10000)});
 p.on('disconnected',()=>{if(peer!==p)return;online=false;tell();try{p.reconnect()}catch(e){}});
 p.on('connection',c=>{conns.add(c);const upd=()=>{phones=[...conns].filter(x=>x.open).length;tell()};
  c.on('open',()=>{try{c.send({hello:'shop',name:(get()||{}).name||''})}catch(e){}upd()});
  c.on('close',()=>{conns.delete(c);upd()});c.on('error',()=>{conns.delete(c);upd()});
  c.on('data',onData)})}
async function onData(d){
 if(!d||!d.buf)return;const n=d.buf.byteLength||d.buf.size||0;if(!n||n>MAX_BYTES)return;
 const l=await all();if(l.length>=MAX_ITEMS)return;
 const kind=KINDS.includes(d.kind)?d.kind:'photo',type=/^image\/(jpeg|png|webp)$/.test(d.type)?d.type:'image/jpeg';
 const rec={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),kind,name:String(d.name||'photo.jpg').replace(/[^\w.\- ]/g,'').slice(0,60)||'photo.jpg',type,
  blob:new Blob([d.buf],{type}),sid:d.sid?String(d.sid).replace(/[^\w-]/g,'').slice(0,40):'',side:d.side==='b'?'b':d.side==='f'?'f':'',t:Date.now(),used:false};
 try{await putRec(rec)}catch(e){return}
 bc&&bc.postMessage({t:'inbox'});toast(T('ফোন থেকে '+KN[kind]+' এসেছে','Received '+KN[kind]+' from phone'));refresh()}
let lockHeld=false;
function startHost(){
 if(coarse||!get())return;
 const go=()=>{lockHeld=true;isHost=true;tell();openPeer()};
 if(lockHeld){go();return}
 if(electing)return;electing=true;
 if(navigator.locks)navigator.locks.request('pg-shop-host',()=>{go();return new Promise(()=>{})});
 else go()}

/* ---------- ছোট টোস্ট ---------- */
let tt;function toast(m){if(window.PG&&PG.toast){PG.toast(m);return}let e=document.getElementById('pgsh-toast');if(!e){e=document.createElement('div');e.id='pgsh-toast';e.className='pgsh-toast';document.body.appendChild(e)}e.textContent=m;e.style.display='block';clearTimeout(tt);tt=setTimeout(()=>e.style.display='none',3500)}

/* ---------- ইউআই ---------- */
let chip=null,dlg=null,tab='nid',sel=new Set(),urls=[],cache=[];
const css='.pgsh-chip{position:fixed;left:16px;bottom:16px;z-index:60;display:flex;align-items:center;gap:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:999px;padding:9px 14px;font:600 14px/1 "Noto Sans Bengali","Hind Siliguri",system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 20px -6px rgba(15,23,42,.35)}'
+'.pgsh-chip i{width:9px;height:9px;border-radius:50%;background:#94a3b8;display:block}.pgsh-chip.on i{background:#16a34a}.pgsh-chip.wait i{background:#f59e0b}.pgsh-chip.off i{background:#dc2626}'
+'.pgsh-chip b{background:#0f766e;color:#fff;border-radius:999px;min-width:20px;height:20px;padding:0 6px;display:none;align-items:center;justify-content:center;font-size:12px}.pgsh-chip b.has{display:inline-flex}'
+'.pgsh-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:72px;z-index:80;background:#0f172a;color:#fff;border-radius:10px;padding:10px 16px;font:500 14px "Noto Sans Bengali",system-ui,sans-serif;display:none}'
+'dialog.pgsh{border:0;border-radius:16px;padding:0;width:min(780px,94vw);max-height:88vh;color:#0f172a;font:14px/1.5 "Noto Sans Bengali","Hind Siliguri",system-ui,sans-serif;box-shadow:0 30px 80px -20px rgba(15,23,42,.5)}dialog.pgsh::backdrop{background:rgba(15,23,42,.45)}'
+'.pgsh-in{display:flex;flex-direction:column;max-height:88vh}.pgsh-h{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #e2e8f0}.pgsh-h b{font-size:16px}.pgsh-h span{flex:1;color:#64748b;font-size:13px}'
+'.pgsh-tabs{display:flex;gap:6px;padding:10px 16px 0}.pgsh-tabs button{border:1px solid #e2e8f0;background:#fff;border-radius:999px;padding:6px 14px;font:inherit;font-weight:600;cursor:pointer;color:#475569}.pgsh-tabs button.on{background:#0f766e;border-color:#0f766e;color:#fff}'
+'.pgsh-bar{display:flex;flex-wrap:wrap;gap:8px;padding:10px 16px;align-items:center}.pgsh-b{border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-weight:600;cursor:pointer;color:#0f172a;text-decoration:none;display:inline-flex;align-items:center}.pgsh-b.pri{background:#0f766e;border-color:#0f766e;color:#fff}.pgsh-b:disabled{opacity:.4;pointer-events:none}'
+'.pgsh-g{overflow:auto;padding:4px 16px 14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}.pgsh-g:empty::before{content:attr(data-empty);grid-column:1/-1;text-align:center;color:#64748b;padding:34px 0}'
+'.pgsh-c{position:relative;border:2px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#f8fafc;cursor:pointer}.pgsh-c.sel{border-color:#0f766e;box-shadow:0 0 0 3px #e6f4f2}.pgsh-c img{display:block;width:100%;aspect-ratio:3/2;object-fit:cover}'
+'.pgsh-c small{display:block;padding:3px 6px;font-size:11.5px;color:#475569;background:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pgsh-c em{position:absolute;top:4px;left:4px;background:#0f766e;color:#fff;border-radius:6px;font:600 11px/1 system-ui;padding:3px 6px;font-style:normal}.pgsh-c em.u{background:#64748b}'
+'.pgsh-c a{position:absolute;top:4px;right:4px;background:#fff;border-radius:6px;width:24px;height:24px;display:grid;place-items:center;text-decoration:none;font-size:13px;color:#0f172a;border:1px solid #e2e8f0}'
+'.pgsh-f{padding:10px 16px;border-top:1px solid #e2e8f0;color:#64748b;font-size:12.5px}';
function ui(){if(chip||coarse||!get())return;
 const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 chip=document.createElement('button');chip.type='button';chip.className='pgsh-chip';chip.innerHTML='<i></i><span>'+T('কাস্টমার ফোল্ডার','Customer folder')+'</span><b></b>';chip.onclick=openDlg;if(window.PGInboxPos)chip.style.cssText+=window.PGInboxPos;document.body.appendChild(chip);
 dlg=document.createElement('dialog');dlg.className='pgsh';dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});dlg.addEventListener('close',()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[]});document.body.appendChild(dlg);
 chipUpd();refresh()}
function stText(){const s=state();if(!s.enabled)return T('বন্ধ','Off');
 if(s.host){if(s.err==='busy')return T('অন্য ট্যাব/কম্পিউটারে চালু আছে, একটু অপেক্ষা…','Active elsewhere, waiting…');if(s.err==='net')return T('ইন্টারনেট সমস্যা, আবার চেষ্টা চলছে…','Network problem, retrying…');if(!s.online)return T('সংযোগ হচ্ছে…','Connecting…');return T('অনলাইন — ফোন থেকে ছবি নিতে তৈরি','Online — ready to receive')+(s.phones?' · '+bnum(s.phones)+T(' ফোন যুক্ত',' phone(s) connected'):'')}
 if(s.otherTab)return s.online?T('অনলাইন (অন্য ট্যাবে চলছে)','Online (running in another tab)'):T('অন্য ট্যাবে সংযোগ হচ্ছে…','Connecting in another tab…');return T('সংযোগ হচ্ছে…','Connecting…')}
function chipUpd(){if(!chip)return;const s=state();chip.className='pgsh-chip '+(s.online?'on':(s.err==='net'?'off':'wait'));chip.title=stText();
 const n=cache.filter(r=>!r.used).length,b=chip.querySelector('b');b.textContent=bnum(n);b.classList.toggle('has',n>0);if(dlg&&dlg.open)head()}
async function refresh(){cache=await all();chipUpd();if(dlg&&dlg.open)render()}
const so=x=>x==='f'?0:x==='b'?1:2;
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/60000));return m<1?T('এইমাত্র','just now'):m<60?bnum(m)+T(' মিনিট আগে',' min ago'):bnum(Math.round(m/60))+T(' ঘণ্টা আগে',' h ago')};
function head(){const e=dlg.querySelector('.pgsh-h span');if(e)e.textContent=((get()||{}).name?(get().name+' · '):'')+stText()}
function openDlg(){tab=window.PGInboxTab||tab;sel=new Set();dlg.innerHTML='<div class="pgsh-in"><div class="pgsh-h"><b>'+T('কাস্টমার ফোল্ডার','Customer folder')+'</b><span></span><button type="button" class="pgsh-b" data-a="x">✕</button></div>'
 +'<div class="pgsh-tabs"></div><div class="pgsh-bar"></div><div class="pgsh-g" data-empty="'+T('এই ফোল্ডারে এখন কোনো ছবি নেই','No photos in this folder yet')+'"></div>'
 +'<div class="pgsh-f">'+T('ছবি শুধু এই কম্পিউটারের ব্রাউজারে থাকে, সার্ভারে যায় না। ২৪ ঘণ্টা পর নিজে মুছে যায়। কাজ শেষে নিজেও মুছে দিন।','Photos stay only in this computer\'s browser, never on a server. They are deleted automatically after 24 hours. Delete them yourself when the job is done.')+'</div></div>';
 dlg.onclick=onClick;dlg.showModal();head();render()}
function render(){if(!dlg||!dlg.open)return;head();urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
 const by=k=>cache.filter(r=>r.kind===k);
 dlg.querySelector('.pgsh-tabs').innerHTML=KINDS.map(k=>'<button type="button" data-tab="'+k+'" class="'+(k===tab?'on':'')+'">'+KN[k]+' ('+bnum(by(k).length)+')</button>').join('');
 const use=typeof window.PGInboxUse==='function',ns=sel.size;
 dlg.querySelector('.pgsh-bar').innerHTML='<button type="button" class="pgsh-b" data-a="all">'+T('সব বাছুন','Select all')+'</button>'
  +(use?'<button type="button" class="pgsh-b pri" data-a="use"'+(ns?'':' disabled')+'>'+T('এই টুলে নিন','Add to this tool')+(ns?' ('+bnum(ns)+')':'')+'</button>'
   :'<a class="pgsh-b" href="'+(LANG==='en'?'/en/':'/')+'nid-print">NID print</a><a class="pgsh-b" href="'+(LANG==='en'?'/en/':'/')+'photo-print">'+T('ফটো প্রিন্ট','Photo print')+'</a><a class="pgsh-b" href="'+(LANG==='en'?'/en/':'/')+'photo-studio">'+T('ফটো স্টুডিও','Photo studio')+'</a>')
  +'<button type="button" class="pgsh-b" data-a="del"'+(ns?'':' disabled')+'>'+T('মুছুন','Delete')+'</button>';
 const l=by(tab).sort((a,b)=>tab==='nid'?(a.sid===b.sid?so(a.side)-so(b.side):(a.t-b.t)):b.t-a.t);
 dlg.querySelector('.pgsh-g').innerHTML=l.map(r=>{const u=URL.createObjectURL(r.blob);urls.push(u);
  const lb=r.kind==='nid'&&r.side?(r.side==='f'?T('সামনে','Front'):T('পেছনে','Back')):'';
  return '<div class="pgsh-c'+(sel.has(r.id)?' sel':'')+'" data-id="'+r.id+'"><img alt="" src="'+u+'">'+(r.used?'<em class="u">'+T('নেওয়া হয়েছে','used')+'</em>':(lb?'<em>'+lb+'</em>':''))
   +'<a href="'+u+'" download="'+r.name+'" title="'+T('ডাউনলোড','Download')+'" data-dl="1">⬇</a><small>'+ago(r.t)+'</small></div>'}).join('')}
async function onClick(e){
 if(e.target.closest('[data-dl]')){e.stopPropagation();return}
 const t=e.target.closest('[data-tab]');if(t){tab=t.dataset.tab;sel=new Set();render();return}
 const c=e.target.closest('.pgsh-c');if(c){const id=c.dataset.id;sel.has(id)?sel.delete(id):sel.add(id);render();return}
 const a=e.target.closest('[data-a]');if(!a)return;const k=a.dataset.a;
 if(k==='x'){dlg.close();return}
 if(k==='all'){const ids=cache.filter(r=>r.kind===tab).map(r=>r.id);ids.every(i=>sel.has(i))?sel.clear():ids.forEach(i=>sel.add(i));render();return}
 if(k==='del'){if(!sel.size)return;for(const id of sel)await delRec(id);sel=new Set();bc&&bc.postMessage({t:'inbox'});await refresh();return}
 if(k==='use'){const rs=cache.filter(r=>sel.has(r.id)).sort((x,y)=>x.sid===y.sid?(so(x.side)-so(y.side))||x.t-y.t:x.t-y.t);if(!rs.length)return;
  dlg.close();
  try{await window.PGInboxUse(rs.map(r=>({file:new File([r.blob],r.name,{type:r.type}),sid:r.sid,side:r.side,kind:r.kind,name:r.name})));
   for(const r of rs){r.used=true;await putRec(r)}bc&&bc.postMessage({t:'inbox'});await refresh()}
  catch(x){console.error(x);toast(T('ছবি নেওয়া যায়নি','Could not add the photos'))}}}

/* ---------- বাইরের API (My QR পেজ ও টুলগুলোর জন্য) ---------- */
const cfgChanged=()=>{bc&&bc.postMessage({t:'cfg'});startHost();ui();chipUpd()};
window.PGShop={
 enabled:()=>!!get(),get,link,cleanCode,
 create(name){const s={code:newCode(),name:String(name||'').trim().slice(0,60)};put(s);cfgChanged();return s},
 rename(name){const s=get();if(!s)return null;s.name=String(name||'').trim().slice(0,60);put(s);bc&&bc.postMessage({t:'cfg'});dlg&&head();return s},
 restore(code,name){const c=cleanCode(code);if(!/^[A-Z2-9]{8}$/.test(c))return null;const s={code:c,name:String(name!=null?name:(get()||{}).name||'').trim().slice(0,60)};put(s);cfgChanged();return s},
 disable(){put(null);stopPeer();isHost=false;bc&&bc.postMessage({t:'cfg'});if(chip){chip.remove();chip=null}emit()},
 state,on:f=>{subs.push(f);f(state())},refresh,openInbox:()=>{ui();if(dlg)openDlg()},coarse};
window.PGOpenInbox=()=>{if(get()&&!coarse){ui();if(dlg)openDlg()}else location.href=(LANG==='en'?'/en/':'/')+'my-qr'};
if(bc)bc.onmessage=e=>{const m=e.data||{};
 if(m.t==='inbox')refresh();
 else if(m.t==='st'){remote={online:!!m.online,phones:m.phones|0,t:Date.now(),has:true};emit();chipUpd()}
 else if(m.t==='who'&&isHost)tell();
 else if(m.t==='cfg'){if(isHost&&get()){stopPeer();openPeer()}else if(!get()&&isHost){stopPeer()}ui();chipUpd();emit()}};
if(!coarse&&get()){purge().then(refresh);setInterval(()=>purge(),600000);
 const boot=()=>{ui();bc&&bc.postMessage({t:'who'});startHost()};
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',boot):boot()}
})();
