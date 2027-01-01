/* ===== PDF ঘর — ফরম্যাট শপ: ফাইলের তালিকা, অর্ডার ও পেমেন্ট ফর্ম =====
   পেমেন্ট ও ফাইল পাঠানো হাতে-হাতে: গ্রাহক টাকা পাঠিয়ে TrxID দেয়, আপনি টাকা এসেছে দেখে Drive-এ তার Gmail-এ ফাইল শেয়ার করেন।
   পেইড ফাইলের কোনো লিংক এই সাইটে নেই। */
(()=>{'use strict';
const {$,t:T}=PG,C=PG.C||{},D=window.SHOP_DATA;
const isBn=()=>document.documentElement.lang==='bn';
const num=n=>{const s=String(n);return isBn()?s.replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]):s};
const money=n=>'৳'+num(n);
const nm=x=>isBn()?x.bn:x.en;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
D.items.forEach(i=>i.price=D.unit);
const BUN={id:'all',bundle:1,price:D.bundle,bn:'সব ফাইল একসাথে',en:'All files together'};
const byId={all:BUN};D.items.forEach(x=>byId[x.id]=x);
const cart=new Set();let cat='all',q='';
const total=()=>cart.has('all')?D.bundle:[...cart].reduce((a,id)=>a+byId[id].price,0);
const count=()=>cart.has('all')?D.items.length:cart.size;
const save=()=>D.items.length*D.unit-D.bundle;
const phones=[['bKash',C.shopBkash,'bk'],['Nagad',C.shopNagad,'ng']];
const wa=()=>String(C.shopWhatsapp||'').replace(/\D/g,'');

function rowHtml(x){const on=cart.has(x.id)||(cart.has('all')&&!x.bundle),b=x.bundle;
 return '<label class="rw'+(b?' bun':'')+(on?' on':'')+'"><input type="checkbox" data-add="'+x.id+'"'+(on?' checked':'')+'><span class="ck2">'+(on?'✓':'')+'</span><span class="wi">'+(b?'★':'W')+'</span>'
  +'<span class="rn">'+esc(nm(x))+(b?(save()>0?'<span class="sv">'+T(money(save())+' সাশ্রয়','Save '+money(save()))+'</span>':''):'')+'<small>'+(b?T(num(D.items.length)+'টি ফাইল · '+D.fmt,D.items.length+' files · '+D.fmt):D.fmt)+'</small></span><span class="rp">'+money(x.price)+'</span></label>'}
function render(){
 const cs=D.cats.filter(c=>D.items.some(i=>i.cat===c.id)),tabs=$('#stabs');
 tabs.innerHTML=cs.length>1?'<button data-cat="all" class="'+(cat==='all'?'on':'')+'">'+T('সব','All')+'</button>'+cs.map(c=>'<button data-cat="'+c.id+'" class="'+(cat===c.id?'on':'')+'">'+esc(nm(c))+'</button>').join(''):'';
 const s=q.trim().toLowerCase(),xs=D.items.filter(i=>(cat==='all'||i.cat===cat)&&(!s||(i.bn+' '+i.en).toLowerCase().includes(s)));
 $('#slist').innerHTML=(s?'':rowHtml(BUN))+(xs.length?xs.map(rowHtml).join(''):'<div class="sem">'+T('কিছু পাওয়া যায়নি','Nothing found')+'</div>');
 side()}
function side(){const n=count(),on=n>0;
 const sd=$('#sside');if(sd)sd.innerHTML='<h3>'+T('আপনার অর্ডার','Your order')+'</h3>'+(on?'<div class="srow"><span>'+T('ফাইল','Files')+'</span><span>'+num(n)+T('টি','')+'</span></div><div class="amt">'+money(total())+'</div><button class="btn pri big" id="obo2">'+T('অর্ডার করুন','Order now')+'</button><p class="mt">'+T('টাকা পাঠিয়ে TrxID দিলে Gmail-এ ফাইল পাবেন।','Pay, enter your TrxID, and get the files on your Gmail.')+'</p>':'<p class="sempty">'+T('তালিকা থেকে ফাইল বেছে নিন। প্রতিটি '+money(D.unit)+', সব ফাইল একসাথে '+money(D.bundle)+'।','Pick files from the list. Each '+money(D.unit)+', all files together '+money(D.bundle)+'.')+'</p>');
 const b=$('#obar');b.classList.toggle('show',on);$('#obt').textContent=num(n)+' '+T('টি ফাইল','files')+' · '+money(total());
 const d=$('#od');if(d&&d.open)drawOrder()}
function add(id){if(id==='all'){if(cart.has('all'))cart.delete('all');else{cart.clear();cart.add('all')}}
 else{if(cart.has('all')){cart.delete('all');D.items.forEach(i=>cart.add(i.id));cart.delete(id)}else if(cart.has(id))cart.delete(id);else cart.add(id)}
 render()}
function mkDlg(id){let d=$('#'+id);if(!d){d=document.createElement('dialog');d.id=id;d.className='sd';document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d)d.close()})}return d}
const lines=()=>cart.has('all')?['• ALL FILES ('+D.items.length+' files) — Tk '+D.bundle]:[...cart].map(id=>'• '+byId[id].en+' — Tk '+byId[id].price);
const copy=async(txt,btn)=>{try{await navigator.clipboard.writeText(txt)}catch(e){const t=document.createElement('textarea');t.value=txt;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(_){}t.remove()}
 const o=btn.dataset.l||btn.textContent;btn.dataset.l=o;btn.textContent='✓ '+T('কপি হয়েছে','Copied');btn.classList.add('ok');setTimeout(()=>{btn.textContent=o;btn.classList.remove('ok')},1600)};
function drawOrder(){const d=$('#od');if(!d)return;const body=d.querySelector('.sdb');
 if(d.dataset.state==='done'){body.innerHTML='<div class="ok2"><div class="ok">✓</div><h2>'+T('অর্ডার পাঠানো হয়েছে','Order sent')+'</h2><p class="lead" style="margin:0 auto 16px">'+T('টাকা এসেছে কি না দেখে আপনার Gmail-এ ফাইল শেয়ার করা হবে।','We will check your payment and share the files to your Gmail.')+'</p>'+(wa()?'<a class="btn pri big" target="_blank" rel="noopener" href="https://wa.me/'+wa()+'?text='+encodeURIComponent(d._msg||'')+'">'+T('WhatsApp-এও জানান','Also tell us on WhatsApp')+'</a>':'')+'</div>';return}
 if(!count()){d.close();return}
 const all=cart.has('all'),ids=all?[]:[...cart];let tip='';
 if(!all&&total()>=D.bundle)tip='<div class="tip">'+T('আপনার ফাইলের দাম '+money(total())+'। মাত্র '+money(D.bundle)+'-এ সব ফাইল নিতে পারেন।','Your files cost '+money(total())+'. Get every file for just '+money(D.bundle)+'.')+'<br><button class="btn pri sm" data-add="all">'+T('সব ফাইল নিন','Get all files')+'</button></div>';
 const list=all?'<li><span><b>'+esc(nm(BUN))+'</b> ('+num(D.items.length)+T('টি ফাইল',' files')+')</span><b>'+money(D.bundle)+'</b></li>':ids.map(i=>'<li><span>'+esc(nm(byId[i]))+'</span><b>'+money(byId[i].price)+'</b><button data-rm="'+i+'" aria-label="Remove">✕</button></li>').join('');
 const pm=phones.filter(p=>p[1]),opts=pm.length?pm:phones.map(p=>[p[0],'',p[2]]);
 const pays='<div class="pm am"><span class="lg">৳</span><div class="inf"><small>'+T('পাঠানোর পরিমাণ','Amount to send')+'</small><b>'+money(total())+'</b></div><button type="button" class="cp" data-cp="'+total()+'">'+T('কপি','Copy')+'</button></div>'
  +pm.map(p=>'<div class="pm '+p[2]+'"><span class="lg">'+(p[2]==='bk'?'bKash':'Nagad')+'</span><div class="inf"><small>'+p[0]+' · Send Money</small><b>'+esc(p[1])+'</b></div><button type="button" class="cp" data-cp="'+esc(p[1])+'">'+T('কপি','Copy')+'</button></div>').join('');
 body.innerHTML='<div class="stp"><i>১</i>'+T('টাকা পাঠান','Send the payment')+'</div><ul class="cl">'+list+'</ul><div class="tot"><span>'+T('মোট','Total')+'</span><b>'+money(total())+'</b></div>'+tip+pays
  +'<p class="pnote">'+T('উপরের নম্বরে “Send Money” করুন, তারপর নিচের তথ্য দিন।','Use “Send Money” to the number above, then fill in the details below.')+'</p>'
  +'<div class="stp"><i>২</i>'+T('আপনার তথ্য দিন','Your details')+'</div><form class="of" id="of" novalidate><label>'+T('আপনার নাম','Your name')+'<input type="text" name="name" autocomplete="name" required></label>'
  +'<label>'+T('Gmail (এই Gmail-এ ফাইল শেয়ার হবে)','Gmail (files will be shared to this Gmail)')+'<input type="email" name="email" autocomplete="email" inputmode="email" required></label>'
  +'<div class="rd">'+opts.map((p,i)=>'<label><input type="radio" name="method" value="'+p[0]+'"'+(i?'':' checked')+'>'+p[0]+'</label>').join('')+'</div>'
  +'<label>'+T('যে নম্বর থেকে টাকা পাঠিয়েছেন','Number you paid from')+'<input type="tel" name="from" inputmode="tel" required></label>'
  +'<label>TrxID<input type="text" name="trx" autocapitalize="characters" autocomplete="off" required></label>'
  +'<input class="hp" type="checkbox" name="botcheck" tabindex="-1" autocomplete="off">'
  +'<div class="err" id="oerr"></div><div class="bar"><button type="submit" class="btn pri big" id="osub">'+T('অর্ডার পাঠান','Send order')+'</button>'+(wa()?'<button type="button" class="btn big" id="owa">'+T('WhatsApp-এ পাঠান','Send on WhatsApp')+'</button>':'')+'</div>'
  +'<p class="pn">'+T('আপনার তথ্য শুধু অর্ডার সম্পন্ন করতে ব্যবহার হবে, অন্য কাউকে দেওয়া হবে না। ফরম্যাটগুলো নমুনা, আইনি পরামর্শ নয়।','Your details are used only to complete this order and are never shared. Formats are samples, not legal advice.')+'</p></form>';
 $('#of').onsubmit=submit;const w=$('#owa');if(w)w.onclick=()=>{const v=read();if(v.err)return;window.open('https://wa.me/'+wa()+'?text='+encodeURIComponent(msg(v)),'_blank')}}
const read=()=>{const f=$('#of'),v=Object.fromEntries(new FormData(f).entries());['name','email','from','trx'].forEach(k=>v[k]=(v[k]||'').trim());
 let e='';
 if(!v.name||!v.email||!v.from||!v.trx)e=T('সব ঘর পূরণ করুন','Please fill in every field');
 else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))e=T('সঠিক Gmail লিখুন','Enter a valid Gmail');
 $('#oerr').textContent=e;v.err=e;return v};
const msg=v=>'New order — PDF Ghor Format Shop\n\n'+lines().join('\n')+'\n\nTotal: Tk '+total()+'\nName: '+v.name+'\nGmail: '+v.email+'\nPaid via: '+v.method+' from '+v.from+'\nTrxID: '+v.trx;
async function submit(e){e.preventDefault();const v=read();if(v.err||v.botcheck)return;const d=$('#od'),m=msg(v);d._msg=m;
 if(C.web3formsKey){const b=$('#osub');b.disabled=true;
  try{const r=await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({access_key:C.web3formsKey,subject:'New order — PDF Ghor Format Shop ('+v.name+')',from_name:'PDF Ghor Shop',name:v.name,email:v.email,message:m})}),j=await r.json();
   if(!j.success)throw 0;cart.clear();d.dataset.state='done';render();drawOrder();return}
  catch(x){b.disabled=false;$('#oerr').textContent=T('পাঠানো যায়নি — নেট দেখে আবার চেষ্টা করুন, অথবা WhatsApp-এ পাঠান','Could not send — check your connection and retry, or use WhatsApp');return}}
 window.open('https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent((C.shopEmail||C.email)||'')+'&su='+encodeURIComponent('New order — PDF Ghor Format Shop')+'&body='+encodeURIComponent(m),'_blank')}
function openOrder(){if(!count())return;const d=mkDlg('od');d.dataset.state='';d.innerHTML='<div class="sdh"><b>'+T('অর্ডার সম্পন্ন করুন','Complete your order')+'</b><button class="sdx" aria-label="Close">✕</button></div><div class="sdb"></div>';d.querySelector('.sdx').onclick=()=>d.close();drawOrder();d.showModal()}
document.addEventListener('click',e=>{
 const c=e.target.closest('[data-cat]');if(c){cat=c.dataset.cat;render();return}
 const a=e.target.closest('[data-add]');if(a){add(a.dataset.add);return}
 const r=e.target.closest('[data-rm]');if(r){cart.delete(r.dataset.rm);render();return}
 const k=e.target.closest('[data-cp]');if(k){copy(k.dataset.cp,k);return}
 if(e.target.closest('#obo,#obo2'))openOrder()});
$('#ssr').addEventListener('input',e=>{q=e.target.value;render()});
PG.cb.push(render);render();
})();
