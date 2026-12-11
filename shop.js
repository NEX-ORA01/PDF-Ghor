/* ===== PDF ঘর — ফরম্যাট শপ: তালিকা, প্রিভিউ, অর্ডার ফর্ম =====
   পেমেন্ট ও ফাইল পাঠানো হাতে-হাতে: গ্রাহক টাকা পাঠিয়ে TrxID দেয়, আপনি টাকা এসেছে দেখে Drive-এ তার Gmail-এ ফাইল শেয়ার করেন।
   পেইড ফাইলের কোনো লিংক এই সাইটে নেই। */
(()=>{'use strict';
const {$,$$,t:T}=PG,C=PG.C||{},D=window.SHOP_DATA;
const isBn=()=>document.documentElement.lang==='bn';
const num=n=>{const s=String(n);return isBn()?s.replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]):s};
const money=n=>'৳'+num(n);
const nm=x=>isBn()?x.bn:x.en;
const sz=k=>k>=1024?num((k/1024).toFixed(k>=10240?0:1))+' MB':num(k)+' KB';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const all=[...D.bundles.map(b=>({...b,bundle:1})),...D.items],byId={};all.forEach(x=>byId[x.id]=x);
const cart=new Set();let cat='all';
const docIc='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>';
const singlesSum=c=>D.items.filter(i=>i.cat===c).reduce((a,i)=>a+i.price,0);
const bundleOf=c=>D.bundles.find(b=>b.cat===c);
const total=()=>[...cart].reduce((a,id)=>a+byId[id].price,0);

function cardHtml(x){
 const on=cart.has(x.id),b=x.bundle,bd=b?bundleOf(x.cat):0,save=b?singlesSum(x.cat)-x.price:0,n=b?D.items.filter(i=>i.cat===x.cat).length:0;
 const th=x.imgs>0?'<img loading="lazy" src="/shop/preview/'+x.id+'-1.jpg" alt="'+esc(nm(x))+'">':docIc;
 return '<div class="sc'+(b?' bun':'')+'"><div class="sth" data-pv="'+x.id+'">'+th+'<span class="pvt">'+T('প্রিভিউ','Preview')+'</span></div><div class="sb"><b>'+esc(nm(x))+'</b>'
  +(b?'<small>'+T(num(n)+'টি ফরম্যাট প্যাক একসাথে','All '+n+' format packs together')+'</small>'+(save>0?'<span class="sv">'+T(money(save)+' সাশ্রয়','Save '+money(save))+'</span>':''):'<small>ZIP · '+sz(x.size)+'</small>')
  +'<span class="sp">'+money(x.price)+'</span><div class="sa"><button class="btn" data-pv="'+x.id+'">'+T('প্রিভিউ','Preview')+'</button><button class="btn '+(on?'on':'pri')+'" data-add="'+x.id+'">'+(on?'✓ '+T('যোগ হয়েছে','Added'):T('অর্ডারে যোগ','Add to order'))+'</button></div></div></div>'}
function render(){
 const tabs=$('#stabs'),g=$('#sgrid');if(!tabs||!g)return;
 tabs.innerHTML='<button data-cat="all" class="'+(cat==='all'?'on':'')+'">'+T('সব','All')+'</button>'+D.cats.map(c=>'<button data-cat="'+c.id+'" class="'+(cat===c.id?'on':'')+'">'+esc(nm(c))+'</button>').join('');
 const cs=cat==='all'?D.cats:D.cats.filter(c=>c.id===cat);let h='';
 cs.forEach(c=>{const xs=all.filter(x=>x.cat===c.id).sort((a,b)=>(b.bundle?1:0)-(a.bundle?1:0));
  if(!xs.length){if(cat!=='all')h+='<div class="soon">'+esc(nm(c))+' — '+T('শীঘ্রই আসছে','coming soon')+'</div>';return}
  if(cat==='all')h+='<h2 style="grid-column:1/-1;margin:14px 0 0">'+esc(nm(c))+'</h2>';h+=xs.map(cardHtml).join('')});
 g.innerHTML=h;bar()}
function bar(){const b=$('#obar');if(!b)return;b.classList.toggle('show',cart.size>0);
 $('#obt').textContent=num(cart.size)+' '+T('টি আইটেম','items')+' · '+money(total());
 const d=$('#od');if(d&&d.open)drawOrder()}
function add(id){const x=byId[id];if(!x)return;
 if(cart.has(id)){cart.delete(id)}
 else if(x.bundle){D.items.filter(i=>i.cat===x.cat).forEach(i=>cart.delete(i.id));cart.add(id);PG.toast(T('বান্ডেলে সব প্যাক আছে — আলাদা প্যাকগুলো বাদ দেওয়া হলো','The bundle includes every pack — single packs removed'))}
 else{const bu=bundleOf(x.cat);if(bu&&cart.has(bu.id)){PG.toast(T('এই প্যাক বান্ডেলেই আছে','This pack is already in the bundle'));return}cart.add(id)}
 render()}
/* ---- প্রিভিউ ---- */
function mkDlg(id){let d=$('#'+id);if(!d){d=document.createElement('dialog');d.id=id;d.className='sd';document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d)d.close()})}return d}
function preview(id){const x=byId[id],d=mkDlg('pd');let im='';for(let i=1;i<=(x.imgs||0);i++)im+='<img loading="lazy" src="/shop/preview/'+id+'-'+i+'.jpg" alt="'+esc(nm(x))+' '+i+'">';
 d.innerHTML='<div class="sdh"><b>'+esc(nm(x))+'</b><button class="sdx" aria-label="Close">✕</button></div><div class="sdb"><div class="pvi">'+(im||'<p class="soon" style="margin:0 0 14px">'+T('এই প্যাকের প্রিভিউ শীঘ্রই যোগ হবে।','Preview for this pack is coming soon.')+'</p>')+'</div>'
  +(im?'<p class="pn">'+T('প্রিভিউতে ওয়াটারমার্ক আছে। কেনার পর আসল ফাইল পাবেন।','Previews are watermarked. You get the original files after purchase.')+'</p>':'')
  +'<div class="bar"><span class="sp">'+money(x.price)+'</span><button class="btn pri" data-add="'+id+'" id="pda">'+(cart.has(id)?'✓ '+T('যোগ হয়েছে','Added'):T('অর্ডারে যোগ করুন','Add to order'))+'</button></div></div>';
 d.querySelector('.sdx').onclick=()=>d.close();d.showModal()}
/* ---- অর্ডার ---- */
const wa=()=>String(C.shopWhatsapp||'').replace(/\D/g,'');
function lines(){return [...cart].map(id=>'• '+byId[id].en+' ('+byId[id].bn+') — '+money(byId[id].price).replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c)))}
function drawOrder(){const d=$('#od');if(!d)return;const st=d.dataset.state;
 if(st==='done'){d.querySelector('.sdb').innerHTML='<div class="ok2"><div class="ok">✓</div><h2>'+T('অর্ডার পাঠানো হয়েছে','Order sent')+'</h2><p>'+T('টাকা এসেছে কি না দেখে আমরা আপনার Gmail-এ ফাইল শেয়ার করব। সাধারণত অল্প সময়েই হয়ে যায়।','We will check your payment and share the files to your Gmail shortly.')+'</p>'+(wa()?'<a class="btn pri big" target="_blank" rel="noopener" href="https://wa.me/'+wa()+'?text='+encodeURIComponent(d._msg||'')+'">'+T('WhatsApp-এও জানান','Also tell us on WhatsApp')+'</a>':'')+'</div>';return}
 const ids=[...cart];if(!ids.length){d.close();return}
 const hasB=ids.some(i=>byId[i].bundle);let tip='';
 if(!hasB){const cs=[...new Set(ids.map(i=>byId[i].cat))];cs.forEach(c=>{const bu=bundleOf(c);if(!bu)return;const s=ids.filter(i=>byId[i].cat===c).reduce((a,i)=>a+byId[i].price,0);if(s>=bu.price)tip+='<div class="tip">'+T('আপনার প্যাকগুলোর দাম '+money(s)+'। পুরো বান্ডেল নিলে মাত্র '+money(bu.price)+' — সব ফরম্যাট পাবেন।','Your packs cost '+money(s)+'. The full bundle is only '+money(bu.price)+' and has every format.')+'<br><button class="btn pri sm" data-add="'+bu.id+'">'+T('বান্ডেল নিন','Switch to bundle')+'</button></div>'})}
 const m=C.shopBkash||C.shopNagad?'':'';
 const pay='<div class="pay"><b>'+T('টাকা পাঠানোর নিয়ম','How to pay')+'</b><br>'+(C.shopBkash?'bKash: <b>'+esc(C.shopBkash)+'</b> ':'')+(C.shopNagad?'· Nagad: <b>'+esc(C.shopNagad)+'</b>':'')+(C.shopBkash||C.shopNagad?'<br>':'')+T('"Send Money" করুন ঠিক '+money(total())+' টাকা, তারপর নিচে যে নম্বর থেকে পাঠিয়েছেন ও TrxID লিখুন।','Use "Send Money" for exactly '+money(total())+', then enter the sender number and TrxID below.')+'</div>';
 d.querySelector('.sdb').innerHTML='<ul class="cl">'+ids.map(i=>'<li><span>'+esc(nm(byId[i]))+'</span><b>'+money(byId[i].price)+'</b><button data-rm="'+i+'" aria-label="Remove">✕</button></li>').join('')+'</ul><div class="tot"><span>'+T('মোট','Total')+'</span><span>'+money(total())+'</span></div>'+tip+pay
  +'<form class="of" id="of" novalidate><label>'+T('আপনার নাম','Your name')+'<input type="text" name="name" autocomplete="name" required></label>'
  +'<label>'+T('Gmail (এই Gmail-এ ফাইল শেয়ার হবে)','Gmail (files will be shared to this Gmail)')+'<input type="email" name="email" autocomplete="email" inputmode="email" required></label>'
  +'<label>'+T('Gmail আবার লিখুন','Re-enter Gmail')+'<input type="email" name="email2" inputmode="email" required></label>'
  +'<label>'+T('ফোন / WhatsApp নম্বর','Phone / WhatsApp number')+'<input type="tel" name="phone" autocomplete="tel" inputmode="tel" required></label>'
  +'<div class="rd"><label><input type="radio" name="method" value="bKash" checked>bKash</label><label><input type="radio" name="method" value="Nagad">Nagad</label></div>'
  +'<label>'+T('যে নম্বর থেকে টাকা পাঠিয়েছেন','Number you paid from')+'<input type="tel" name="from" inputmode="tel" required></label>'
  +'<label>TrxID<input type="text" name="trx" autocapitalize="characters" autocomplete="off" required></label>'
  +'<input class="hp" type="checkbox" name="botcheck" tabindex="-1" autocomplete="off">'
  +'<div class="err" id="oerr"></div><div class="bar"><button type="submit" class="btn pri big" id="osub">'+T('অর্ডার পাঠান','Send order')+'</button>'+(wa()?'<button type="button" class="btn big" id="owa">'+T('WhatsApp-এ পাঠান','Send on WhatsApp')+'</button>':'')+'</div>'
  +'<p class="pn">'+T('আপনার তথ্য শুধু অর্ডার সম্পন্ন করতে ব্যবহার হবে, অন্য কাউকে দেওয়া হবে না। ফরম্যাটগুলো নমুনা, আইনি পরামর্শ নয়।','Your details are used only to complete this order and are never shared. Formats are samples, not legal advice.')+'</p></form>';
 $('#of').onsubmit=submit;const w=$('#owa');if(w)w.onclick=()=>{const v=read();if(v.err)return;window.open('https://wa.me/'+wa()+'?text='+encodeURIComponent(msg(v)),'_blank')}}
const read=()=>{const f=$('#of'),v=Object.fromEntries(new FormData(f).entries());['name','email','email2','phone','from','trx'].forEach(k=>v[k]=(v[k]||'').trim());
 let e='';const mail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
 if(!v.name||!v.phone||!v.from||!v.trx)e=T('সব ঘর পূরণ করুন','Please fill in every field');
 else if(!mail.test(v.email))e=T('সঠিক Gmail লিখুন','Enter a valid Gmail');
 else if(v.email.toLowerCase()!==v.email2.toLowerCase())e=T('দুইবার লেখা Gmail মিলছে না','The two Gmail entries do not match');
 $('#oerr').textContent=e;v.err=e;return v};
const msg=v=>'New order — PDF Ghor Format Shop\n\n'+lines().join('\n')+'\n\nTotal: '+('৳'+total())+'\nName: '+v.name+'\nGmail: '+v.email+'\nPhone: '+v.phone+'\nPaid via: '+v.method+' from '+v.from+'\nTrxID: '+v.trx;
async function submit(e){e.preventDefault();const v=read();if(v.err)return;const d=$('#od'),m=msg(v);d._msg=m;
 if(v.botcheck)return;
 if(C.web3formsKey){const b=$('#osub');b.disabled=true;
  try{const r=await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({access_key:C.web3formsKey,subject:'New order — PDF Ghor Format Shop ('+v.name+')',from_name:'PDF Ghor Shop',name:v.name,email:v.email,message:m})}),j=await r.json();
   if(!j.success)throw 0;cart.clear();d.dataset.state='done';render();drawOrder();return}
  catch(x){b.disabled=false;$('#oerr').textContent=T('পাঠানো যায়নি — নেট দেখে আবার চেষ্টা করুন, অথবা WhatsApp-এ পাঠান','Could not send — check your connection and retry, or use WhatsApp');return}}
 const to=C.email||'';window.open('https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(to)+'&su='+encodeURIComponent('New order — PDF Ghor Format Shop')+'&body='+encodeURIComponent(m),'_blank')}
function openOrder(){const d=mkDlg('od');d.dataset.state='';d.innerHTML='<div class="sdh"><b>'+T('আপনার অর্ডার','Your order')+'</b><button class="sdx" aria-label="Close">✕</button></div><div class="sdb"></div>';d.querySelector('.sdx').onclick=()=>d.close();drawOrder();if(cart.size)d.showModal()}
document.addEventListener('click',e=>{
 const c=e.target.closest('[data-cat]');if(c){cat=c.dataset.cat;render();return}
 const a=e.target.closest('[data-add]');if(a){add(a.dataset.add);const p=$('#pda');if(p&&byId[a.dataset.add]){p.textContent=cart.has(a.dataset.add)?'✓ '+T('যোগ হয়েছে','Added'):T('অর্ডারে যোগ করুন','Add to order')}return}
 const p=e.target.closest('[data-pv]');if(p){preview(p.dataset.pv);return}
 const r=e.target.closest('[data-rm]');if(r){cart.delete(r.dataset.rm);render();return}
 if(e.target.closest('#obo'))openOrder()});
PG.cb.push(render);render();
})();
