/* ফটো প্রিন্ট — যেকোনো ছবি ক্রপ/রিসাইজ করে A4 বা Legal পেজে সাজিয়ে প্রিন্ট বা PDF করুন। সব কাজ ব্রাউজারেই হয়। */
(()=>{'use strict';
const {$,$$}=PG,T=PG.t;
const PAPER={a4:[210,297],legal:[215.9,355.6]};
const PRESET={pass:[35,45],stamp:[20,25],card:[85.6,54],'4x6':[101.6,152.4],'3r':[88.9,127],a5:[148,210],a6:[105,148]};
const S={paper:'a4',ori:'p',mar:5,border:false,guide:true,pages:[[]],cur:0,sel:null,zoom:1,lock:true};
let uid=1,scale=2,drag=null;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const r1=v=>Math.round(v*10)/10;
const el=(c)=>{const d=document.createElement('div');d.className=c;return d};
const PW=()=>S.ori==='p'?PAPER[S.paper][0]:PAPER[S.paper][1];
const PH=()=>S.ori==='p'?PAPER[S.paper][1]:PAPER[S.paper][0];
const items=()=>S.pages[S.cur];
const find=id=>items().find(i=>i.id===id);
const cur=()=>S.sel?find(S.sel):null;

/* ---------- ছবি তৈরি/ঘোরানো/ক্রপ ---------- */
function rotC(s,r){r=((r%4)+4)%4;if(!r)return s;const o=cv(r%2?s.height:s.width,r%2?s.width:s.height),g=o.getContext('2d');g.translate(o.width/2,o.height/2);g.rotate(r*Math.PI/2);g.drawImage(s,-s.width/2,-s.height/2);return o}
const rotRect=(k,d)=>d>0?{x:1-k.y-k.h,y:k.x,w:k.h,h:k.w}:{x:k.y,y:1-k.x-k.w,w:k.h,h:k.w};
function build(it){
 let c=rotC(it.orig,it.rot);
 if(it.crop){const k=it.crop,sx=Math.round(k.x*c.width),sy=Math.round(k.y*c.height),sw=Math.max(1,Math.round(k.w*c.width)),sh=Math.max(1,Math.round(k.h*c.height));const o=cv(sw,sh);o.getContext('2d').drawImage(c,sx,sy,sw,sh,0,0,sw,sh);c=o}
 it.src=c;
 const m=Math.min(1,1100/Math.max(c.width,c.height));
 it.prev=cv(c.width*m,c.height*m);const g=it.prev.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,it.prev.width,it.prev.height);
}
async function loadFile(f){
 let bm;try{bm=await createImageBitmap(f,{imageOrientation:'from-image'})}catch(e){bm=await createImageBitmap(f)}
 const m=Math.min(1,4200/Math.max(bm.width,bm.height));
 const c=cv(bm.width*m,bm.height*m),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(bm,0,0,c.width,c.height);if(bm.close)bm.close();return c}
function clampIn(it){
 if(it.w>PW()){const k=PW()/it.w;it.w*=k;it.h*=k}
 if(it.h>PH()){const k=PH()/it.h;it.w*=k;it.h*=k}
 it.x=clamp(it.x,0,PW()-it.w);it.y=clamp(it.y,0,PH()-it.h)}
function place(it){
 const a=it.src.width/it.src.height,m=S.mar,aw=PW()-2*m,ah=PH()-2*m,n=items().length,f=n===0,k=f?.6:.45;
 const w=Math.min(aw*k,ah*k*a);it.w=w;it.h=w/a;
 it.x=f?m+(aw-w)/2:clamp(m+n*6,0,PW()-w);it.y=f?m:clamp(m+n*6,0,PH()-it.h)}
async function addFiles(fs){
 fs=[...fs].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name||''));
 if(!fs.length){PG.toast(T('কোনো ছবি পাওয়া যায়নি','No image found'));return}
 PG.busy(T('ছবি প্রস্তুত হচ্ছে…','Preparing…'));
 try{for(const f of fs){const o=await loadFile(f),it={id:uid++,orig:o,rot:0,crop:null,x:0,y:0,w:10,h:10};build(it);place(it);items().push(it);S.sel=it.id}}
 catch(e){console.error(e);PG.toast(T('ছবি খোলা যায়নি (JPG/PNG/WebP চলবে)','Could not open the image (JPG/PNG/WebP work)'))}
 finally{PG.busy();render()}}

/* ---------- রেন্ডার ---------- */
function render(){
 const W=PW(),H=PH(),box=$('#pgw'),availW=Math.max(240,box.clientWidth-8);
 scale=(innerWidth>900?Math.min(availW/W,Math.max(box.clientHeight-10,240)/H):Math.min(availW/W,Math.max(innerHeight*.8/H,1.1)))*S.zoom;
 $('#zl').textContent=Math.round(S.zoom*100)+'%';
 const pg=$('#pg');pg.style.width=W*scale+'px';pg.style.height=H*scale+'px';pg.innerHTML='';
 if(S.guide&&S.mar>0){const g=el('mg');g.style.inset=S.mar*scale+'px';pg.appendChild(g)}
 items().forEach(it=>{
  const n=el('it'+(it.id===S.sel?' on':'')+(S.border?' bd':''));n.dataset.id=it.id;
  it.prev.className='pv';n.appendChild(it.prev);
  if(it.id===S.sel)['nw','ne','sw','se'].forEach(h=>{const d=el('hd '+h);d.dataset.h=h;n.appendChild(d)});
  pg.appendChild(n);styleNode(it,n)});
 if(!items().length){const e=el('emp');e.innerHTML='<b>'+T('ছবি যোগ করুন','Add a photo')+'</b><span>'+T('এখানে ক্লিক করুন · ছবি টেনে আনুন · Ctrl+V দিয়ে পেস্ট করুন','Click here · drop a photo · paste with Ctrl+V')+'</span>';e.onclick=()=>$('#inp').click();pg.appendChild(e)}
 const any=S.pages.some(p=>p.length);$('#prt').disabled=!any;$('#pdf').disabled=!any;
 tabs();panel()}
function styleNode(it,n){n=n||$('#pg .it[data-id="'+it.id+'"]');if(!n)return;n.style.left=it.x*scale+'px';n.style.top=it.y*scale+'px';n.style.width=it.w*scale+'px';n.style.height=it.h*scale+'px'}
function tabs(){
 const t=$('#tabs');t.innerHTML='';
 S.pages.forEach((p,i)=>{const b=document.createElement('button');b.className='btn sm'+(i===S.cur?' on':'');b.textContent=T('পেজ ','Page ')+(i+1);b.onclick=()=>{S.cur=i;S.sel=null;render()};t.appendChild(b)});
 const a=document.createElement('button');a.className='btn sm';a.textContent='+ '+T('নতুন পেজ','New page');a.onclick=()=>{S.pages.push([]);S.cur=S.pages.length-1;S.sel=null;render()};t.appendChild(a);
 if(S.pages.length>1){const d=document.createElement('button');d.className='btn sm';d.textContent='✕ '+T('এই পেজ মুছুন','Delete page');d.onclick=()=>{S.pages.splice(S.cur,1);S.cur=Math.max(0,S.cur-1);S.sel=null;render()};t.appendChild(d)}}
function panelValues(){
 const it=cur();if(!it)return;const f=document.activeElement&&document.activeElement.id;
 [['iw','w'],['ih','h'],['ix','x'],['iy','y']].forEach(([id,k])=>{if(f!==id)$('#'+id).value=r1(it[k])});
 $('#ipx').textContent=it.src.width+'×'+it.src.height+' px · '+Math.round(it.src.width/(it.w/25.4))+' DPI'}
function panel(){const it=cur();$('#pn-none').classList.toggle('hidden',!!it);$('#pn-sel').classList.toggle('hidden',!it);if(it)panelValues()}

/* ---------- মাউস/টাচ দিয়ে সরানো ও মাপ বদল ---------- */
function snap(it,x,y){
 const th=6/scale,m=S.mar,W=PW(),H=PH();
 const near=(v,c)=>{let b=v,d=th;for(const t of c){if(Math.abs(v-t)<d){d=Math.abs(v-t);b=t}}return b};
 return{x:near(x,[0,m,(W-it.w)/2,W-it.w-m,W-it.w]),y:near(y,[0,m,(H-it.h)/2,H-it.h-m,H-it.h])}}
$('#pg').addEventListener('pointerdown',e=>{
 const hd=e.target.closest('.hd'),n=e.target.closest('.it');
 if(!n){if(S.sel){S.sel=null;render()}return}
 const it=find(+n.dataset.id);if(!it)return;e.preventDefault();
 const ch=S.sel!==it.id;S.sel=it.id;if(ch)render();
 drag={mode:hd?hd.dataset.h:'move',sx:e.clientX,sy:e.clientY,x:it.x,y:it.y,w:it.w,h:it.h,id:it.id};
 try{const nn=$('#pg .it[data-id="'+it.id+'"]');nn&&nn.setPointerCapture(e.pointerId)}catch(x){}});
window.addEventListener('pointermove',e=>{
 if(!drag)return;const it=find(drag.id);if(!it)return;
 const dx=(e.clientX-drag.sx)/scale,dy=(e.clientY-drag.sy)/scale,m=drag.mode;
 if(m==='move'){const p=snap(it,drag.x+dx,drag.y+dy);it.x=p.x;it.y=p.y}
 else{const a=drag.w/drag.h;let w=Math.max(4,(m==='se'||m==='ne')?drag.w+dx:drag.w-dx);const h=w/a;
  it.w=w;it.h=h;it.x=(m==='nw'||m==='sw')?drag.x+drag.w-w:drag.x;it.y=(m==='nw'||m==='ne')?drag.y+drag.h-h:drag.y}
 styleNode(it);panelValues()});
['pointerup','pointercancel'].forEach(n=>window.addEventListener(n,()=>{drag=null}));
document.addEventListener('keydown',e=>{
 const t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||$('#cd').open||$('#phd').open)return;
 const it=cur();if(!it)return;
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();act('del')}
 else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){e.preventDefault();act('dup')}
 else if(e.key.startsWith('Arrow')){e.preventDefault();const s=e.shiftKey?5:.5;if(e.key==='ArrowLeft')it.x-=s;if(e.key==='ArrowRight')it.x+=s;if(e.key==='ArrowUp')it.y-=s;if(e.key==='ArrowDown')it.y+=s;styleNode(it);panelValues()}});

/* ---------- পাশের প্যানেল ---------- */
function numIn(id,fn){$('#'+id).addEventListener('input',e=>{const it=cur(),v=parseFloat(e.target.value),pos=id==='ix'||id==='iy';if(!it||isNaN(v)||(!pos&&v<=0))return;fn(it,v);styleNode(it);panelValues()})}
numIn('iw',(it,v)=>{const a=it.w/it.h;it.w=Math.max(3,v);if(S.lock)it.h=it.w/a});
numIn('ih',(it,v)=>{const a=it.w/it.h;it.h=Math.max(3,v);if(S.lock)it.w=it.h*a});
numIn('ix',(it,v)=>{it.x=v});numIn('iy',(it,v)=>{it.y=v});
$('#lock').onchange=e=>{S.lock=e.target.checked};
function scaleBy(it,k){const cx=it.x+it.w/2,cy=it.y+it.h/2;it.w=Math.max(3,it.w*k);it.h=Math.max(3,it.h*k);it.x=cx-it.w/2;it.y=cy-it.h/2}
function rotate(it,d){
 it.rot=(it.rot+d+4)%4;if(it.crop)it.crop=rotRect(it.crop,d);build(it);
 const cx=it.x+it.w/2,cy=it.y+it.h/2;[it.w,it.h]=[it.h,it.w];it.x=cx-it.w/2;it.y=cy-it.h/2;clampIn(it)}
function coverCrop(it,ratio){
 const sw=it.rot%2?it.orig.height:it.orig.width,sh=it.rot%2?it.orig.width:it.orig.height;
 if(sw/sh>ratio){const w=sh*ratio/sw;it.crop={x:(1-w)/2,y:0,w,h:1}}else{const h=sw/ratio/sh;it.crop={x:0,y:(1-h)/2,w:1,h}}}
function preset(it,k){
 const m=S.mar,aw=PW()-2*m,ah=PH()-2*m;
 if(k==='fitpage'||k==='fitw'||k==='half'){
  const a=it.src.width/it.src.height;let w=k==='fitw'?aw:Math.min(aw,ah*a);if(k==='half')w=Math.min(aw/2,ah/2*a);
  it.w=w;it.h=w/a;if(k!=='half'){it.x=m+(aw-w)/2;it.y=k==='fitpage'?m+(ah-it.h)/2:m}return}
 let [w,h]=PRESET[k];const sw=it.rot%2?it.orig.height:it.orig.width,sh=it.rot%2?it.orig.width:it.orig.height;
 if(w!==h&&(sw>sh)!==(w>h))[w,h]=[h,w];
 coverCrop(it,w/h);build(it);
 const f=Math.min(1,aw/w,ah/h);it.w=w*f;it.h=h*f;clampIn(it)}
function fill(it){
 const g=3,m=S.mar,aw=PW()-2*m,ah=PH()-2*m,cols=Math.floor((aw+g)/(it.w+g)),rows=Math.floor((ah+g)/(it.h+g));
 if(cols<1||rows<1){PG.toast(T('এই মাপের ছবি পেজে ধরে না','This size does not fit on the page'));return}
 const ox=m+(aw-(cols*it.w+(cols-1)*g))/2,oy=m+(ah-(rows*it.h+(rows-1)*g))/2,list=items();let n=0;
 for(let r=0;r<rows&&n<200;r++)for(let c=0;c<cols&&n<200;c++){
  const x=ox+c*(it.w+g),y=oy+r*(it.h+g);
  if(n===0){it.x=x;it.y=y}else{const cp={...it,id:uid++,x,y};build(cp);list.push(cp)}n++}
 PG.toast(T(n+'টি কপি পেজে বসানো হয়েছে',n+' copies placed on the page'))}
function act(a){
 const it=cur();if(!it)return;const list=items();
 if(a==='del'){S.pages[S.cur]=list.filter(i=>i!==it);S.sel=null}
 else if(a==='dup'){const cp={...it,id:uid++,x:it.x+5,y:it.y+5};build(cp);clampIn(cp);list.push(cp);S.sel=cp.id}
 else if(a==='rl')rotate(it,-1);else if(a==='rr')rotate(it,1);
 else if(a==='big')scaleBy(it,1.1);else if(a==='small')scaleBy(it,1/1.1);
 else if(a==='ch')it.x=(PW()-it.w)/2;else if(a==='cv')it.y=(PH()-it.h)/2;
 else if(a==='front'){list.splice(list.indexOf(it),1);list.push(it)}
 else if(a==='back'){list.splice(list.indexOf(it),1);list.unshift(it)}
 else if(a==='fill')fill(it);
 else if(a==='rc'){it.crop=null;build(it);it.h=it.w/(it.src.width/it.src.height);clampIn(it)}
 else if(a==='crop'){openCrop(it);return}
 render()}
$('#panel').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)act(b.dataset.a)});
$('#preset').onchange=e=>{const it=cur(),k=e.target.value;e.target.value='';if(!it||!k)return;preset(it,k);render()};

/* ---------- ক্রপ ডায়ালগ ---------- */
const cd={it:null,rot:0,base:null,img:null,r:null,r0:null,asp:0,mode:null,sx:0,sy:0};
const cvs=()=>$('#cc');
function openCrop(it){
 cd.it=it;cd.rot=it.rot;cd.base=it.orig;cd.asp=0;$('#casp').value='0';
 cdSetup(it.crop?{...it.crop}:{x:0,y:0,w:1,h:1});$('#cd').showModal();cdDraw()}
function cdSetup(f){
 cd.img=rotC(cd.base,cd.rot);
 const k=Math.min(Math.min(innerWidth*.86,900)/cd.img.width,Math.max(innerHeight*.58,220)/cd.img.height),c=cvs();
 c.width=Math.round(cd.img.width*k);c.height=Math.round(cd.img.height*k);
 cd.r={x:f.x*c.width,y:f.y*c.height,w:f.w*c.width,h:f.h*c.height}}
const cdFrac=()=>{const c=cvs(),r=cd.r;return{x:r.x/c.width,y:r.y/c.height,w:r.w/c.width,h:r.h/c.height}};
function cdAsp(){
 if(!cd.asp)return;const c=cvs(),r=cd.r,cx=r.x+r.w/2,cy=r.y+r.h/2;let w=r.w,h=r.h;
 if(w/h>cd.asp)w=h*cd.asp;else h=w/cd.asp;
 w=Math.min(w,c.width);h=Math.min(h,c.height);
 cd.r={x:clamp(cx-w/2,0,c.width-w),y:clamp(cy-h/2,0,c.height-h),w,h}}
function cdDraw(){
 const c=cvs(),g=c.getContext('2d'),r=cd.r;
 g.clearRect(0,0,c.width,c.height);g.drawImage(cd.img,0,0,c.width,c.height);
 g.fillStyle='rgba(15,23,42,.55)';g.fillRect(0,0,c.width,r.y);g.fillRect(0,r.y+r.h,c.width,c.height-r.y-r.h);g.fillRect(0,r.y,r.x,r.h);g.fillRect(r.x+r.w,r.y,c.width-r.x-r.w,r.h);
 g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=1;g.beginPath();
 for(let i=1;i<3;i++){g.moveTo(r.x+r.w*i/3,r.y);g.lineTo(r.x+r.w*i/3,r.y+r.h);g.moveTo(r.x,r.y+r.h*i/3);g.lineTo(r.x+r.w,r.y+r.h*i/3)}g.stroke();
 g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(r.x,r.y,r.w,r.h);
 g.fillStyle='#0f766e';g.strokeStyle='#fff';g.lineWidth=1.5;
 hpts().forEach(p=>{g.beginPath();g.rect(p[1]-6,p[2]-6,12,12);g.fill();g.stroke()})}
const hpts=()=>{const r=cd.r,x=r.x,y=r.y,x2=r.x+r.w,y2=r.y+r.h,mx=x+r.w/2,my=y+r.h/2;return[['nw',x,y],['n',mx,y],['ne',x2,y],['e',x2,my],['se',x2,y2],['s',mx,y2],['sw',x,y2],['w',x,my]]};
const cpt=e=>{const c=cvs(),b=c.getBoundingClientRect();return[(e.clientX-b.left)*c.width/b.width,(e.clientY-b.top)*c.height/b.height]};
cvs().addEventListener('pointerdown',e=>{
 const [px,py]=cpt(e);let m=null;
 for(const p of hpts())if(Math.abs(px-p[1])<=16&&Math.abs(py-p[2])<=16){m=p[0];break}
 if(!m){const r=cd.r;if(px>=r.x&&px<=r.x+r.w&&py>=r.y&&py<=r.y+r.h)m='move'}
 if(!m)return;e.preventDefault();cd.mode=m;cd.r0={...cd.r};cd.sx=px;cd.sy=py;try{cvs().setPointerCapture(e.pointerId)}catch(x){}});
cvs().addEventListener('pointermove',e=>{
 if(!cd.mode)return;const c=cvs(),[px,py]=cpt(e),m=cd.mode,o=cd.r0,CW=c.width,CH=c.height;
 if(m==='move'){cd.r={x:clamp(o.x+px-cd.sx,0,CW-o.w),y:clamp(o.y+py-cd.sy,0,CH-o.h),w:o.w,h:o.h};cdDraw();return}
 let x=o.x,y=o.y,x2=o.x+o.w,y2=o.y+o.h;
 if(m.includes('w'))x=clamp(px,0,x2-24);if(m.includes('e'))x2=clamp(px,x+24,CW);
 if(m.includes('n'))y=clamp(py,0,y2-24);if(m.includes('s'))y2=clamp(py,y+24,CH);
 let w=x2-x,h=y2-y;
 if(cd.asp){
  if(m.length===2){h=w/cd.asp;if(m.includes('n'))y=y2-h;else y2=y+h}
  else if(m==='w'||m==='e'){h=w/cd.asp;y=o.y+o.h/2-h/2}
  else{w=h*cd.asp;x=o.x+o.w/2-w/2}}
 if(x<-.5||y<-.5||x+w>CW+.5||y+h>CH+.5||w<24||h<24)return;
 cd.r={x,y,w,h};cdDraw()});
['pointerup','pointercancel'].forEach(n=>cvs().addEventListener(n,()=>{cd.mode=null}));
$('#casp').onchange=e=>{cd.asp=+e.target.value;cdAsp();cdDraw()};
function cdRot(d){const f=cdFrac();cd.rot=(cd.rot+d+4)%4;cdSetup(rotRect(f,d));if(cd.asp)cd.asp=0,$('#casp').value='0';cdDraw()}
$('#crl').onclick=()=>cdRot(-1);$('#crr').onclick=()=>cdRot(1);
$('#crs').onclick=()=>{cd.asp=0;$('#casp').value='0';const c=cvs();cd.r={x:0,y:0,w:c.width,h:c.height};cdDraw()};
$('#ccn').onclick=()=>$('#cd').close();
$('#cok').onclick=()=>{
 const it=cd.it,f=cdFrac(),full=f.x<.002&&f.y<.002&&f.w>.996&&f.h>.996,rotChanged=cd.rot!==it.rot;
 if(rotChanged&&(cd.rot-it.rot+4)%2){const cx=it.x+it.w/2,cy=it.y+it.h/2;[it.w,it.h]=[it.h,it.w];it.x=cx-it.w/2;it.y=cy-it.h/2}
 it.rot=cd.rot;it.crop=full?null:f;build(it);
 it.h=it.w/(it.src.width/it.src.height);clampIn(it);$('#cd').close();render()};

/* ---------- ফাইল, পেস্ট, ড্র্যাগ-ড্রপ ---------- */
$('#inp').onchange=e=>{addFiles(e.target.files);e.target.value=''};
$('#add').onclick=()=>$('#inp').click();
document.addEventListener('paste',e=>{
 const d=e.clipboardData;if(!d)return;
 const fs=[...(d.files||[])].filter(f=>/^image\//.test(f.type));
 if(fs.length){e.preventDefault();addFiles(fs)}});
$('#pst').onclick=async()=>{
 try{const its=await navigator.clipboard.read(),fs=[];
  for(const i of its){const t=i.types.find(x=>x.startsWith('image/'));if(t)fs.push(new File([await i.getType(t)],'pasted.'+t.split('/')[1],{type:t}))}
  if(fs.length)addFiles(fs);else PG.toast(T('ক্লিপবোর্ডে কোনো ছবি নেই','No image on the clipboard'))}
 catch(e){PG.toast(T('Ctrl+V চেপে পেস্ট করুন','Press Ctrl+V to paste'))}};
const stg=$('#stage');
['dragover','dragenter'].forEach(n=>stg.addEventListener(n,e=>{e.preventDefault();stg.classList.add('over')}));
['dragleave','drop'].forEach(n=>stg.addEventListener(n,()=>stg.classList.remove('over')));
stg.addEventListener('drop',e=>{e.preventDefault();addFiles(e.dataTransfer.files)});

/* ---------- পেপার সেটিংস ---------- */
function paperChanged(){S.pages.forEach(p=>p.forEach(clampIn));render()}
$('#paper').onchange=e=>{S.paper=e.target.value;paperChanged()};
$('#ori').onchange=e=>{S.ori=e.target.value;paperChanged()};
$('#mar').oninput=e=>{S.mar=clamp(parseFloat(e.target.value)||0,0,40);render()};
$('#bord').onchange=e=>{S.border=e.target.checked;render()};
$('#guide').onchange=e=>{S.guide=e.target.checked;render()};
$('#zi').onclick=()=>{S.zoom=Math.min(3,S.zoom+.15);render()};
$('#zo').onclick=()=>{S.zoom=Math.max(.4,S.zoom-.15);render()};
$('#zr').onclick=()=>{S.zoom=1;render()};
$('#clr').onclick=()=>{if(!S.pages.some(p=>p.length)||confirm(T('সব পেজের সব ছবি মুছে ফেলবেন?','Remove all photos from all pages?'))){S.pages=[[]];S.cur=0;S.sel=null;render()}};
let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(render,120)});

/* ---------- PDF ও প্রিন্ট ---------- */
function exportCanvas(it){
 const tw=Math.round(it.w/25.4*300),k=Math.min(1,tw/it.src.width),w=Math.max(1,Math.round(it.src.width*k)),h=Math.max(1,Math.round(it.src.height*k));
 const c=cv(w,h),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(it.src,0,0,w,h);return c}
const toBlob=(c,q)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
async function makePdf(){
 const {PDFDocument,rgb}=PDFLib,doc=await PDFDocument.create(),W=PW(),H=PH(),k=72/25.4;
 for(const p of S.pages){
  if(!p.length&&S.pages.length>1)continue;
  const pg=doc.addPage([W*k,H*k]);
  for(const it of p){
   const b=await toBlob(exportCanvas(it),.92),img=await doc.embedJpg(await b.arrayBuffer());
   pg.drawImage(img,{x:it.x*k,y:(H-it.y-it.h)*k,width:it.w*k,height:it.h*k});
   if(S.border)pg.drawRectangle({x:it.x*k,y:(H-it.y-it.h)*k,width:it.w*k,height:it.h*k,borderWidth:.6,borderColor:rgb(0,0,0)})}}
 return doc.save()}
$('#pdf').onclick=async()=>{
 PG.busy(T('PDF তৈরি হচ্ছে…','Building PDF…'));
 try{const bytes=await makePdf();PG.save(new Blob([bytes],{type:'application/pdf'}),PG.fname('photo-print','pdf'))}
 catch(e){console.error(e);PG.toast(T('PDF তৈরি হয়নি','Could not build the PDF'))}finally{PG.busy()}};
$('#prt').onclick=async()=>{
 PG.busy(T('প্রিন্টের জন্য তৈরি হচ্ছে…','Getting ready to print…'));
 try{
  const W=PW(),H=PH(),urls=[];let body='';
  for(const p of S.pages){
   if(!p.length&&S.pages.length>1)continue;body+='<div class="p">';
   for(const it of p){const u=URL.createObjectURL(await toBlob(exportCanvas(it),.92));urls.push(u);
    body+='<img src="'+u+'" style="left:'+it.x+'mm;top:'+it.y+'mm;width:'+it.w+'mm;height:'+it.h+'mm'+(S.border?';border:.25mm solid #000':'')+'">'}
   body+='</div>'}
  const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
  const d=f.contentDocument;d.open();
  d.write('<!doctype html><html><head><meta charset="utf-8"><title>Photo Print</title><style>@page{size:'+W+'mm '+H+'mm;margin:0}html,body{margin:0;padding:0;background:#fff}.p{position:relative;width:'+W+'mm;height:'+H+'mm;overflow:hidden;page-break-after:always;break-after:page}.p:last-child{page-break-after:auto;break-after:auto}img{position:absolute;display:block;box-sizing:border-box}</style></head><body>'+body+'</body></html>');d.close();
  await Promise.all([...d.images].map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r})));
  PG.busy();f.contentWindow.focus();f.contentWindow.print();
  setTimeout(()=>{f.remove();urls.forEach(u=>URL.revokeObjectURL(u))},120000)}
 catch(e){console.error(e);PG.toast(T('প্রিন্ট শুরু হয়নি — PDF ডাউনলোড করে প্রিন্ট করুন','Could not start printing — download the PDF and print it'))}finally{PG.busy()}};

/* ---------- ফোন থেকে ছবি (QR) — সরাসরি P2P, কোনো সার্ভারে জমা হয় না। ফোনের দিক /send পেজে ---------- */
const AL='23456789ABCDEFGHJKMNPQRSTUVWXYZ',PFX='pdfghor-nid-';
const ph={rp:null,code:'',conns:[],n:0,st:'',err:false,q:Promise.resolve()};
const bnum=n=>T(String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]),String(n));
const loadJs=u=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=no;document.head.appendChild(e)});
const needPeer=async()=>{if(!window.Peer)await loadJs('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js')};
const phLink=()=>location.origin+'/send#ph='+ph.code+'&m=ps';
const phOn=()=>ph.conns.filter(c=>c.open).length;
function phQR(){
 const c=$('#phq');if(!c||!window.__QR)return;
 const q=new __QR(-1,1);q.addData(phLink());q.make();
 const n=q.getModuleCount(),m=2,k=6,z=(n+2*m)*k;c.width=c.height=z;
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,z,z);g.fillStyle='#000';
 for(let r=0;r<n;r++)for(let x=0;x<n;x++)if(q.isDark(r,x))g.fillRect((x+m)*k,(r+m)*k,k,k)}
function phUI(){
 const b=$('#phb');$('#goPh').classList.toggle('on',!!ph.rp&&phOn()>0);if(!b)return;let h='';
 if(ph.code){
  const msg=T('ছবি পাঠাতে এই লিংক খুলুন: ','Open this link to send photos: ')+phLink();
  h+='<div class="pp-qr"><canvas id="phq"></canvas><div class="foot">'+T('ফোনের ক্যামেরা দিয়ে QR স্ক্যান করুন','Scan this QR with the phone camera')+'</div></div>'
   +'<div class="foot">'+T('QR না হলে ফোনে ','No QR? On the phone open ')+'<b>'+location.host+'/send</b>'+T(' খুলে এই কোড দিন',' and type this code')+'</div>'
   +'<div class="pp-code">'+ph.code+'</div>'
   +'<div class="pp-two"><button type="button" class="btn" data-ph="copy">🔗 '+T('লিংক কপি','Copy link')+'</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(msg)+'">WhatsApp</a></div>'
   +'<div class="pp-ok">'+(phOn()?'📱 '+T('ফোন যুক্ত · পাওয়া ছবি: ','Phone connected · photos received: ')+bnum(ph.n):T('ফোনের জন্য অপেক্ষা করা হচ্ছে…','Waiting for phone…'))+'</div>'
   +'<button type="button" class="btn w" data-ph="stop">'+T('সংযোগ বন্ধ করুন','Stop receiving')+'</button>'}
 else if(ph.err)h+='<p class="pp-note">'+ph.st+'</p><button type="button" class="btn pri w" data-ph="retry">'+T('আবার চেষ্টা করুন','Try again')+'</button>';
 else h+='<p class="pp-note" style="text-align:center;padding:20px 0">'+(ph.st||T('সংযোগ তৈরি হচ্ছে…','Connecting…'))+'</p>';
 b.innerHTML=h;if(ph.code)phQR()}
async function phStart(){
 ph.err=false;ph.st=T('সংযোগ তৈরি হচ্ছে…','Connecting…');phUI();
 try{
  await needPeer();let p=null;
  for(let i=0;i<5&&!p;i++){
   const code=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>AL[x%AL.length]).join('');
   const r=await new Promise(res=>{const t=new Peer(PFX+code);t.on('open',()=>res(t));t.on('error',e=>{t.destroy();res(e.type==='unavailable-id'?null:false)})});
   if(r===false)throw 0;if(r){p=r;ph.code=code}}
  if(!p)throw 0;ph.rp=p;ph.conns=[];
  p.on('connection',c=>{
   ph.conns.push(c);
   c.on('open',()=>{try{c.send({hello:'ps'})}catch(e){}phUI()});
   c.on('close',phUI);
   c.on('data',d=>{if(!d||!d.buf)return;const f=new File([d.buf],d.name||'phone.jpg',{type:d.type||'image/jpeg'});ph.n++;
    ph.q=ph.q.then(()=>addFiles([f])).then(()=>{PG.toast(T('ফোন থেকে ছবি এসেছে','Photo received from phone'));phUI()})})});
  p.on('disconnected',()=>{try{p.reconnect()}catch(e){}})}
 catch(e){ph.err=true;ph.code='';ph.st=T('সংযোগ করা যায়নি, ইন্টারনেট দেখুন','Could not connect, check your internet')}
 phUI()}
function phStop(){if(ph.rp)ph.rp.destroy();Object.assign(ph,{rp:null,code:'',conns:[],st:'',err:false,n:0});phUI()}
$('#goPh').onclick=()=>{window.PGOpenInbox?PGOpenInbox():(location.href='/my-qr')};
$('#phx').onclick=()=>$('#phd').close();
$('#phd').addEventListener('click',async e=>{
 if(e.target===$('#phd')){$('#phd').close();return}
 const a=e.target.closest('[data-ph]');if(!a)return;const k=a.dataset.ph;
 if(k==='retry'){phStart();return}
 if(k==='copy'){try{await navigator.clipboard.writeText(phLink());PG.toast(T('লিংক কপি হয়েছে','Link copied'))}catch(x){prompt('Link',phLink())}return}
 if(k==='stop')phStop()});

PG.cb.push(()=>{render();if($('#phd').open)phUI()});
/* দোকানের ইনবক্স থেকে ছবি নেওয়া */
window.PGInboxTab='a4';window.PGInboxUse=async items=>{await addFiles(items.map(i=>i.file))};
render();
})();
