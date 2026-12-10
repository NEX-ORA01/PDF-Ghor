/* PDF ঘর — Photo Studio v2
   ক্রপ, সোজা করা, ব্যাকগ্রাউন্ড রিমুভ (অটো/AI + ব্রাশ), এনহ্যান্স, যৌথ ছবি,
   এবং আলাদা প্রিন্ট পেজ (পাসপোর্ট ও স্ট্যাম্প সাইজ একসাথে)।
   বাংলা ও English দুই পেজই এই একটি ফাইল ব্যবহার করে। সব কাজ ব্রাউজারেই হয়। */
(()=>{
'use strict';
const $=PG.$,$$=PG.$$,T=PG.t;
/* ---------- চিহ্ন (NID প্রিন্ট পেজের মতো সাধারণ অক্ষর-চিহ্ন) ---------- */
const ICO={undo:'↶',redo:'↷',rotl:'⟲',rotr:'⟳',add:'+',phone:'📱',folder:'📁',down:'⬇',print:'🖨',home:'←',back:'←',wand:'✦',check:'✓',resetframe:'↺',reset:'↺',
 eye:'👁',eyeoff:'⦸',trash:'🗑',grip:'⋮⋮',close:'✕',link:'🔗',chl:'‹',chr:'›',pdf:'⬇',image:'⬇',minus:'−',plus:'+',warn:'⚠',joint:'⧉'};
const ico=n=>'<span class="ic" aria-hidden="true">'+(ICO[n]||'')+'</span>';
const hydrate=root=>(root||document).querySelectorAll('i.ic[data-i]').forEach(e=>{if(e.dataset.d)return;e.dataset.d='1';e.textContent=ICO[e.dataset.i]||''});
/* সাইটের "Support Us" ভাসমান বোতাম এই পেজে দেখাবে না */
(()=>{const hide=()=>document.querySelectorAll('[class^="sk-widget"],[class*=" sk-widget"]').forEach(e=>{e.style.setProperty('display','none','important')});
 hide();try{new MutationObserver(hide).observe(document.body,{childList:true,subtree:true})}catch(e){}})();
const PREV=1000,MAXSIDE=2400,DPI=300,MANSIDE=1000,IN=25.4;

/* ---------- মাপ ও কাগজ ---------- */
const PSIZES=[
 ['1.5x1.9','১.৫×১.৯ ইঞ্চি (পাসপোর্ট)','1.5×1.9 inch (passport)',1.5*IN,1.9*IN],
 ['35x45','৩৫×৪৫ মিমি','35×45 mm',35,45],
 ['40x50','৪০×৫০ মিমি','40×50 mm',40,50],
 ['1.5x2','১.৫×২ ইঞ্চি','1.5×2 inch',1.5*IN,2*IN],
 ['2x2','২×২ ইঞ্চি','2×2 inch',2*IN,2*IN],
 ['custom','নিজের মাপ (মিমি)','Custom size (mm)',0,0]
];
const SSIZES=[
 ['0.8x1','০.৮×১ ইঞ্চি (স্ট্যাম্প)','0.8×1 inch (stamp)',.8*IN,1*IN],
 ['25x30','২৫×৩০ মিমি','25×30 mm',25,30],
 ['1x1','১×১ ইঞ্চি','1×1 inch',1*IN,1*IN],
 ['custom','নিজের মাপ (মিমি)','Custom size (mm)',0,0]
];
const PAPERS=[
 ['a4','A4 (২১০×২৯৭ মিমি)','A4 (210×297 mm)',210,297],
 ['a5','A5 (১৪৮×২১০ মিমি)','A5 (148×210 mm)',148,210],
 ['letter','Letter (২১৬×২৭৯ মিমি)','Letter (216×279 mm)',215.9,279.4],
 ['4x6','৪×৬ ইঞ্চি','4×6 inch',101.6,152.4],
 ['5x7','৫×৭ ইঞ্চি','5×7 inch',127,177.8]
];
const COLORS=['#ffffff','#65d4ff','#b9d7f2','#2f6fb3','#d9d9d9','#c0392b'];
const DEF={paper:'a4',land:false,gap:3,mt:2,ml:2,perRow:0,center:false,marks:true,border:false,rowPer:false,rotP:false,rotS:false};

const S=Object.assign({items:[],cur:-1,tab:'crop',pp:{key:'1.5x1.9',w:PSIZES[0][3],h:PSIZES[0][4]},st:{key:'0.8x1',w:SSIZES[0][3],h:SSIZES[0][4]},
 free:false,crop:null,quad:null,ctrl:false,jp:0,page:0,pick:false,brush:null,bsize:40,bp:null,nid:1,view:false},DEF);
const cur=()=>S.items[S.cur]||null;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const num=(el,d)=>{const v=parseFloat(el.value);return isFinite(v)?v:d};
const tick=()=>new Promise(r=>setTimeout(r,0));
const cloneC=c=>{if(!c)return null;const o=mk(c.width,c.height);o.getContext('2d').drawImage(c,0,0);return o};

/* ---------- পিক্সেল কাজ ---------- */
function autoRef(d,w,h){
 const R=[],G=[],B=[],st=Math.max(1,Math.floor(Math.max(w,h)/200));
 const add=i=>{const p=i*4;R.push(d[p]);G.push(d[p+1]);B.push(d[p+2])};
 for(let x=0;x<w;x+=st){add(x);add((h-1)*w+x)}
 for(let y=0;y<h;y+=st){add(y*w);add(y*w+w-1)}
 const med=a=>{a.sort((p,q)=>p-q);return a[a.length>>1]};
 return[med(R),med(G),med(B)];
}
/* গ্রেস্কেল ইরোশন (সাধারণ ও নরম মাস্ক—দুটোতেই কাজ করে) */
function erode(m,w,h,times){
 for(let k=0;k<times;k++){
  const o=new Uint8Array(m);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x;let v=m[i];
   if(m[i-1]<v)v=m[i-1];if(m[i+1]<v)v=m[i+1];if(m[i-w]<v)v=m[i-w];if(m[i+w]<v)v=m[i+w];
   o[i]=v;
  }
  m=o;
 }
 return m;
}
function blur3(m,w,h){
 const t=new Uint8Array(m.length),o=new Uint8Array(m.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,a=m[x>0?i-1:i],c=m[x<w-1?i+1:i];t[i]=(a+m[i]+c)/3}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,a=t[y>0?i-w:i],c=t[y<h-1?i+w:i];o[i]=(a+t[i]+c)/3}
 return o;
}
/* কিনারা থেকে ফ্লাড-ফিল করে একরঙা ব্যাকগ্রাউন্ড খোঁজে (০=মুছবে, ২৫৫=থাকবে) */
function keyMask(d,w,h,rm){
 const ref=rm.ref||autoRef(d,w,h),t2=rm.tol*rm.tol,n=w*h;
 const vis=new Uint8Array(n),st=new Int32Array(n);let sp=0;
 const push=i=>{if(vis[i])return;const p=i*4,a=d[p]-ref[0],b=d[p+1]-ref[1],c=d[p+2]-ref[2];if(a*a+b*b+c*c<=t2){vis[i]=1;st[sp++]=i}};
 for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}
 for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
 while(sp){const i=st[--sp],x=i%w;if(x>0)push(i-1);if(x<w-1)push(i+1);if(i>=w)push(i-w);if(i<n-w)push(i+w)}
 const m=new Uint8Array(n);for(let i=0;i<n;i++)m[i]=vis[i]?0:255;
 return m;
}
/* "কিনারা পরিষ্কার" (আবছা অংশ কাটা) ও "কিনারা ছোট" */
function refine(m,w,h,rm){
 if(rm.clean>0){
  const lo=rm.clean/250,hi=1-rm.clean/500,lut=new Uint8Array(256);
  for(let i=0;i<256;i++)lut[i]=clamp((i/255-lo)/(hi-lo),0,1)*255;
  for(let i=0;i<m.length;i++)m[i]=lut[m[i]];
 }
 const n=Math.round(rm.shrink*Math.max(w,h)/PREV);
 return n>0?erode(m,w,h,n):m;
}
function unsharp(d,w,h,amt){
 const src=new Uint8ClampedArray(d),t=new Uint8ClampedArray(d.length),b=new Uint8ClampedArray(d.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,l=x>0?i-4:i,r=x<w-1?i+4:i;
  for(let k=0;k<3;k++)t[i+k]=(src[l+k]+src[i+k]+src[r+k])/3}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,u=y>0?i-w*4:i,v=y<h-1?i+w*4:i;
  for(let k=0;k<3;k++)b[i+k]=(t[u+k]+t[i+k]+t[v+k])/3}
 for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)d[i+k]=src[i+k]+(src[i+k]-b[i+k])*amt;
}
function adjust(c,a){
 if(!a.br&&!a.co&&!a.sa&&!a.sh)return;
 const w=c.width,h=c.height,g=c.getContext('2d',{willReadFrequently:true}),id=g.getImageData(0,0,w,h),d=id.data;
 if(a.br||a.co){
  const C=a.co*1.2,f=(259*(C+255))/(255*(259-C)),add=a.br*1.2,lut=new Uint8ClampedArray(256);
  for(let i=0;i<256;i++)lut[i]=f*(i-128)+128+add;
  for(let p=0;p<d.length;p+=4){d[p]=lut[d[p]];d[p+1]=lut[d[p+1]];d[p+2]=lut[d[p+2]]}
 }
 if(a.sa){
  const s=1+a.sa/100;
  for(let p=0;p<d.length;p+=4){const y=.299*d[p]+.587*d[p+1]+.114*d[p+2];d[p]=y+(d[p]-y)*s;d[p+1]=y+(d[p+1]-y)*s;d[p+2]=y+(d[p+2]-y)*s}
 }
 if(a.sh)unsharp(d,w,h,a.sh/100*2);
 g.putImageData(id,0,0);
}
function sharpenCanvas(c,amt){
 const g=c.getContext('2d',{willReadFrequently:true}),id=g.getImageData(0,0,c.width,c.height);
 unsharp(id.data,c.width,c.height,amt);g.putImageData(id,0,0);
}

/* ---------- কাত করা (সোজা করার জন্য) ---------- */
function drawTilt(g,src,w,h,deg){
 g.imageSmoothingQuality='high';
 if(!deg){g.drawImage(src,0,0,w,h);return}
 g.save();g.translate(w/2,h/2);g.rotate(deg*Math.PI/180);g.drawImage(src,-w/2,-h/2,w,h);g.restore();
}
function tiltC(c,deg){const o=mk(c.width,c.height);drawTilt(o.getContext('2d'),c,o.width,o.height,deg);return o}
function tiltData(src,w,h,deg){const t=mk(w,h),g=t.getContext('2d',{willReadFrequently:true});drawTilt(g,src,w,h,deg);return g.getImageData(0,0,w,h).data}

/* ---------- ছবির পাইপলাইন: সোজা → কাটআউট → ব্রাশ → ব্যাকগ্রাউন্ড রং → এনহ্যান্স ---------- */
function render(it,max){
 const src=it.base,k=Math.min(1,max/Math.max(src.width,src.height)),w=Math.max(1,Math.round(src.width*k)),h=Math.max(1,Math.round(src.height*k));
 const c=mk(w,h),g=c.getContext('2d',{willReadFrequently:true});
 drawTilt(g,src,w,h,it.tilt);
 let m=null,blur=false;
 const mode=it.rm.mode;
 if(mode==='color'){m=refine(keyMask(g.getImageData(0,0,w,h).data,w,h,it.rm),w,h,it.rm);blur=true}
 else if(mode==='ai'&&it.cut){
  const a=tiltData(it.cut,w,h,it.tilt);m=new Uint8Array(w*h);
  for(let i=0,p=3;i<w*h;i++,p+=4)m[i]=a[p];
  m=refine(m,w,h,it.rm);blur=true;
 }
 if(it.man){
  if(!m)m=new Uint8Array(w*h).fill(255);
  const a=tiltData(it.man,w,h,it.tilt);
  for(let i=0,p=0;i<w*h;i++,p+=4){const al=a[p+3];if(al){const t=a[p]>127?255:0;m[i]=m[i]+(t-m[i])*al/255}}
  blur=true;
 }
 if(m){
  if(blur)m=blur3(m,w,h);
  const id=g.getImageData(0,0,w,h),d=id.data;
  for(let i=0,p=3;i<w*h;i++,p+=4)d[p]=Math.min(d[p],m[i]);
  g.putImageData(id,0,0);
 }
 const o=mk(w,h),og=o.getContext('2d',{willReadFrequently:true});
 og.fillStyle=it.bg;og.fillRect(0,0,w,h);og.drawImage(c,0,0);
 adjust(o,it.adj);
 return o;
}
function coverInto(src,w,h){
 const c=mk(w,h),g=c.getContext('2d');g.imageSmoothingQuality='high';
 const k=Math.max(w/src.width,h/src.height),dw=src.width*k,dh=src.height*k;
 g.drawImage(src,(w-dw)/2,(h-dh)*.3,dw,dh);return c;
}

/* ---------- হিস্টরি ---------- */
const snap=it=>({base:it.base,cut:it.cut,man:cloneC(it.man),tilt:it.tilt,rm:{...it.rm,ref:it.rm.ref&&it.rm.ref.slice()},bg:it.bg,adj:{...it.adj},parts:it.parts?it.parts.map(p=>({...p})):null});
const restore=(it,s)=>{it.base=s.base;it.cut=s.cut;it.man=s.man;it.tilt=s.tilt;it.rm=s.rm;it.bg=s.bg;it.adj=s.adj;it.parts=s.parts;it.jdirty=false};
function pushHist(it){it.hist.push(snap(it));if(it.hist.length>15)it.hist.shift();it.fut=[]}
function undo(){const it=cur();if(!it||!it.hist.length)return;it.fut.push(snap(it));restore(it,it.hist.pop());S.crop=null;S.quad=null;changed(it,true)}
function redo(){const it=cur();if(!it||!it.fut.length)return;it.hist.push(snap(it));restore(it,it.fut.pop());S.crop=null;S.quad=null;changed(it,true)}
function bump(it){it.ver++;it.pvc=null;it.ph=null}
function changed(it,sync){
 bump(it);draw();thumb(it);renderTray();schedSheet();
 if(sync)syncPanel();updTop();
}

/* ---------- ছবির উপর অপারেশন (সোজা করা কাত আগে "বেক" হয়) ---------- */
function xform(fn,msg,keepMan,it0){
 const it=it0||cur();if(!it)return;
 const t=it.tilt,wrap=c=>c&&fn(t?tiltC(c,t):c),fnM=keepMan?(c=>c):fn;
 const nb=wrap(it.base),nc=wrap(it.cut),nm=it.man?fnM(t?tiltC(it.man,t):it.man):null;
 if(!nb)return;
 pushHist(it);it.base=nb;it.cut=nc;it.man=nm;it.tilt=0;it.parts=null;S.crop=null;S.quad=null;changed(it,it===cur());
 if(msg)PG.toast(msg);
}
const rotC=dir=>c=>{const o=mk(c.height,c.width),g=o.getContext('2d');g.translate(o.width/2,o.height/2);g.rotate(dir*Math.PI/2);g.drawImage(c,-c.width/2,-c.height/2);return o};
const cropC=r=>c=>{const x=Math.round(r.x*c.width),y=Math.round(r.y*c.height),w=Math.max(8,Math.round(r.w*c.width)),h=Math.max(8,Math.round(r.h*c.height));
 const o=mk(w,h),g=o.getContext('2d');g.drawImage(c,x,y,w,h,0,0,w,h);return o};
/* ---------- ৪ কোণা ক্রপ (বাঁকা তোলা ছবি সোজা করা) ---------- */
function convexQ(q){
 let sg=0;
 for(let i=0;i<4;i++){
  const a=q[i],b=q[(i+1)%4],c=q[(i+2)%4],z=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
  if(Math.abs(z)<1e-6)return false;
  const sn=z>0?1:-1;if(!sg)sg=sn;else if(sn!==sg)return false;
 }
 return true;
}
/* চার কোণার চতুর্ভুজ → সোজা আয়তক্ষেত্র (পার্সপেক্টিভ), প্রি-মাল্টিপ্লাইড বাইলিনিয়ার স্যাম্পলিং */
const warpC=(q,rt)=>c=>{
 const W=c.width,H=c.height,P=q.map(p=>[p[0]*W,p[1]*H]),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 let ow=(dist(P[0],P[1])+dist(P[3],P[2]))/2,oh=rt?ow/rt:(dist(P[0],P[3])+dist(P[1],P[2]))/2;
 const lim=Math.min(1,5200/Math.max(ow,oh));
 ow=Math.max(8,Math.round(ow*lim));oh=Math.max(8,Math.round(oh*lim));
 const sd=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data;
 const o=mk(ow,oh),og=o.getContext('2d'),od=og.createImageData(ow,oh),dd=od.data;
 const[x0,y0]=P[0],[x1,y1]=P[1],[x2,y2]=P[2],[x3,y3]=P[3];
 const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3;
 let a,b,d,e,g=0,h=0;
 if(Math.abs(dx3)<1e-9&&Math.abs(dy3)<1e-9){a=x1-x0;b=x2-x1;d=y1-y0;e=y2-y1}
 else{const den=dx1*dy2-dx2*dy1;g=(dx3*dy2-dx2*dy3)/den;h=(dx1*dy3-dx3*dy1)/den;a=x1-x0+g*x1;b=x3-x0+h*x3;d=y1-y0+g*y1;e=y3-y0+h*y3}
 for(let y=0;y<oh;y++){
  const v=(y+.5)/oh;
  for(let x=0;x<ow;x++){
   const u=(x+.5)/ow,w=g*u+h*v+1;
   const sx=clamp((a*u+b*v+x0)/w-.5,0,W-1),sy=clamp((d*u+e*v+y0)/w-.5,0,H-1);
   const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,jx=Math.min(W-1,ix+1),jy=Math.min(H-1,iy+1);
   const i00=(iy*W+ix)*4,i10=(iy*W+jx)*4,i01=(jy*W+ix)*4,i11=(jy*W+jx)*4;
   const w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy;
   const a00=sd[i00+3]*w00,a10=sd[i10+3]*w10,a01=sd[i01+3]*w01,a11=sd[i11+3]*w11,A=a00+a10+a01+a11,p=(y*ow+x)*4;
   if(A>0){for(let k=0;k<3;k++)dd[p+k]=(sd[i00+k]*a00+sd[i10+k]*a10+sd[i01+k]*a01+sd[i11+k]*a11)/A;dd[p+3]=A}
  }
 }
 og.putImageData(od,0,0);return o;
};

/* ---------- AI ব্যাকগ্রাউন্ড রিমুভ (Transformers.js + BiRefNet_lite / MODNet) ----------
   ১) WebGPU থাকলে BiRefNet_lite (fp16, সেরা মান, চুলের ধারও ভালো) — প্রথমবার প্রায় ১২০ MB নামে, তারপর ব্রাউজারে জমা থাকে।
   ২) WebGPU না থাকলে বা ১ নম্বর ব্যর্থ হলে MODNet (প্রায় ২৬ MB, পোর্ট্রেটে ভালো)।
   ৩) দুটোই ব্যর্থ হলে আগের মতো একরঙা ব্যাকগ্রাউন্ড অটো মোছা (removeBg-এর catch)।
   মডেলের মাস্ক guided filter দিয়ে ছবির আসল ধারের সাথে মিলিয়ে পরিষ্কার করা হয়। */
const AISIDE=1024;
const AICDN=v=>'https://cdn.jsdelivr.net/npm/@huggingface/transformers@'+v;
const AITIERS=[
 {id:'modnet',lib:'3.8.1',repo:'Xenova/modnet',gpu:false,key:'input',sig:false,opts:{device:'wasm',dtype:'fp32'}},
 {id:'birefnet',lib:'4.3.1',repo:'wonfy/BiRefNet_lite-ONNX-webgpu',gpu:true,key:'input_image',sig:true,opts:{device:'webgpu',dtype:'fp32',model_file_name:'model_fp16'}}
];
let aiUsed='',aiLibs={},aiGpuP=null,aiBusy=false,aiWarmed=false,aiStart=0,aiOnp=null,aiLastErr='';
const aiErrTxt=e=>String((e&&(e.message||e))||e).replace(/\s+/g,' ').slice(0,200);
const aiEng={};
const aiLoad=v=>aiLibs[v]||(aiLibs[v]=import(AICDN(v)).catch(e=>{delete aiLibs[v];throw e}));
/* WebGPU আছে কিনা সত্যিকারের অ্যাডাপ্টার চেয়ে দেখা — না থাকলে ১২০ MB নামানোই হবে না */
const aiGpu=()=>aiGpuP||(aiGpuP=(async()=>{try{return !!(navigator.gpu&&await navigator.gpu.requestAdapter())}catch(e){return false}})());
const aiTierList=async()=>{
 const g=await aiGpu();let l=AITIERS.filter(t=>!t.gpu||g);
 /* পরীক্ষার জন্য: ?ai=modnet বা ?ai=birefnet দিলে শুধু সেই মডেল চলবে */
 let q='';try{q=new URLSearchParams(location.search).get('ai')||''}catch(e){}
 if(q){const o=l.filter(t=>t.id===q);if(o.length)l=o}
 return l;
};
/* ডাউনলোডের মোট অগ্রগতি (সব ফাইল মিলিয়ে) */
const aiProg=()=>{const f={};return p=>{
 if(!p||p.status!=='progress'||!p.total||!aiOnp)return;
 f[p.file]=[p.loaded||0,p.total];
 let a=0,b=0;for(const k in f){a+=f[k][0];b+=f[k][1]}
 if(b)aiOnp('dl',a,b);
}};
function aiGet(tr){
 return aiEng[tr.id]||(aiEng[tr.id]=(async()=>{
  const L=await aiLoad(tr.lib),cb=aiProg();
  const model=await L.AutoModel.from_pretrained(tr.repo,{...tr.opts,progress_callback:cb});
  const proc=await L.AutoProcessor.from_pretrained(tr.repo,{progress_callback:cb});
  return{tr,L,model,proc};
 })().catch(e=>{delete aiEng[tr.id];throw e}));
}
function aiWarm(){
 if(aiWarmed||navigator.onLine===false)return;
 const c=navigator.connection;
 if(c&&(c.saveData||/^(slow-2g|2g|3g)$/.test(c.effectiveType||'')))return; /* ধীর নেটে আগেভাগে নামাই না — বাটন চাপলে নামবে */
 aiWarmed=true;
 aiTierList().then(l=>aiGet(l[Math.min(aiStart,l.length-1)])).catch(()=>{aiWarmed=false});
}
/* মডেল চালিয়ে 0..1 মাস্ক (Float32Array, w×h) আনা */
async function aiInfer(eng,blob){
 const {L,model,proc,tr}=eng;
 const img=await L.RawImage.fromBlob(blob);
 const {pixel_values}=await proc(img);
 const res=await model({[tr.key]:pixel_values});
 const t=res.output_image||res.output||res[Object.keys(res)[0]];
 const d=t.dims,h=d[d.length-2],w=d[d.length-1],src=t.data,n=w*h,m=new Float32Array(n);
 for(let i=0;i<n;i++){const v=+src[i];m[i]=tr.sig?1/(1+Math.exp(-v)):Math.min(1,Math.max(0,v))}
 return{m,w,h};
}
/* Guided filter (He et al.) — box filter integral image দিয়ে O(N) */
function aiBox(src,w,h,r){
 const out=new Float32Array(w*h),tmp=new Float64Array(w*h);
 for(let y=0;y<h;y++){
  let s=0,o=y*w;
  for(let x=0;x<=r&&x<w;x++)s+=src[o+x];
  for(let x=0;x<w;x++){
   const c=Math.min(w-1,x+r)-Math.max(0,x-r)+1;
   tmp[o+x]=s/c;
   const add=x+r+1,sub=x-r;
   if(add<w)s+=src[o+add];
   if(sub>=0)s-=src[o+sub];
  }
 }
 for(let x=0;x<w;x++){
  let s=0;
  for(let y=0;y<=r&&y<h;y++)s+=tmp[y*w+x];
  for(let y=0;y<h;y++){
   const c=Math.min(h-1,y+r)-Math.max(0,y-r)+1;
   out[y*w+x]=s/c;
   const add=y+r+1,sub=y-r;
   if(add<h)s+=tmp[add*w+x];
   if(sub>=0)s-=tmp[sub*w+x];
  }
 }
 return out;
}
function aiGuided(I,p,w,h,r,eps){
 const n=w*h,Ip=new Float32Array(n),II=new Float32Array(n);
 for(let i=0;i<n;i++){Ip[i]=I[i]*p[i];II[i]=I[i]*I[i]}
 const mI=aiBox(I,w,h,r),mp=aiBox(p,w,h,r),mIp=aiBox(Ip,w,h,r),mII=aiBox(II,w,h,r);
 const a=new Float32Array(n),b=new Float32Array(n);
 for(let i=0;i<n;i++){
  const vr=mII[i]-mI[i]*mI[i],cv=mIp[i]-mI[i]*mp[i];
  a[i]=cv/(vr+eps);b[i]=mp[i]-a[i]*mI[i];
 }
 const ma=aiBox(a,w,h,r),mb=aiBox(b,w,h,r),q=new Float32Array(n);
 for(let i=0;i<n;i++)q[i]=Math.min(1,Math.max(0,ma[i]*I[i]+mb[i]));
 return q;
}
/* কানেক্টেড কম্পোনেন্ট লেবেল (৪-দিক) — mask[i]==val এমন পিক্সেলের দল */
function aiLabel(mask,w,h,val){
 const n=w*h,lab=new Int32Array(n).fill(-1),sizes=[],touch=[],st=new Int32Array(n);
 for(let s=0;s<n;s++){
  if(lab[s]!==-1||mask[s]!==val)continue;
  const id=sizes.length;let sp=0,cnt=0,tb=false;
  st[sp++]=s;lab[s]=id;
  while(sp){
   const p=st[--sp],x=p%w,y=(p-x)/w;cnt++;
   if(x===0||y===0||x===w-1||y===h-1)tb=true;
   if(x>0&&lab[p-1]===-1&&mask[p-1]===val){lab[p-1]=id;st[sp++]=p-1}
   if(x<w-1&&lab[p+1]===-1&&mask[p+1]===val){lab[p+1]=id;st[sp++]=p+1}
   if(y>0&&lab[p-w]===-1&&mask[p-w]===val){lab[p-w]=id;st[sp++]=p-w}
   if(y<h-1&&lab[p+w]===-1&&mask[p+w]===val){lab[p+w]=id;st[sp++]=p+w}
  }
  sizes.push(cnt);touch.push(tb);
 }
 return{lab,sizes,touch};
}
/* ছোট ছিটকে থাকা টুকরো মুছে ফেলা + ভেতরের ছোট ফুটো ভরাট
   নিরাপত্তা: কোনো টুকরো মোছা হয় কেবল তখনই যখন সেটা ছোট এবং মূল শরীর থেকে অনেক দূরে।
   মুখ/হিজাবের কাছাকাছি টুকরো (সরু ফাঁক দিয়ে আলাদা হলেও) কখনো মোছা হয় না। */
function aiCleanAlpha(a,w,h){
 const n=w*h,fg=new Uint8Array(n);
 for(let i=0;i<n;i++)fg[i]=a[i]>.5?1:0;
 const L=aiLabel(fg,w,h,1);
 let mx=0;for(const s of L.sizes)if(s>mx)mx=s;
 const big=L.sizes.map(s=>s>=mx*.04);
 const kf=new Float32Array(n);
 for(let i=0;i<n;i++)if(fg[i]&&big[L.lab[i]])kf[i]=1;
 const R=Math.max(6,Math.round(Math.max(w,h)/25)),kd=aiBox(kf,w,h,R);
 const near=new Uint8Array(L.sizes.length);
 for(let i=0;i<n;i++)if(fg[i]&&kd[i]>1e-4)near[L.lab[i]]=1;
 const keep=L.sizes.map((s,i)=>big[i]||near[i]===1);
 const dead=new Uint8Array(n);
 for(let i=0;i<n;i++)if(fg[i]&&!keep[L.lab[i]])dead[i]=1;
 for(let i=0;i<n;i++){
  if(!dead[i])continue;
  const x=i%w,y=(i-x)/w;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;
   const j=yy*w+xx;
   if(!(fg[j]&&keep[L.lab[j]]))a[j]=0;
  }
 }
 /* ভেতরের ছোট ফুটো (বাইরের সাথে যুক্ত নয়) */
 const hm=new Uint8Array(n);for(let i=0;i<n;i++)hm[i]=a[i]>.5?1:0;
 const H=aiLabel(hm,w,h,0),lim=n*.003;
 for(let i=0;i<n;i++){const l=H.lab[i];if(l>=0&&!H.touch[l]&&H.sizes[l]<lim)a[i]=1}
 return a;
}
/* ধারের রঙ পরিষ্কার: আলফা থেকে আসল সামনের রঙ অনুমান (blur-fusion) */
function aiFgEst(ch,a,w,h){
 const n=w*h,r1=Math.max(6,Math.round(Math.max(w,h)/14)),r2=3;
 const F=new Float32Array(n),B=new Float32Array(n),ia=new Float32Array(n);
 for(let i=0;i<n;i++)ia[i]=1-a[i];
 const pass=(I,r)=>{
  const Ia=new Float32Array(n),Ib=new Float32Array(n);
  for(let i=0;i<n;i++){Ia[i]=I[i]*a[i];Ib[i]=I[i]*ia[i]}
  const bIa=aiBox(Ia,w,h,r),bA=aiBox(a,w,h,r),bIb=aiBox(Ib,w,h,r),bB=aiBox(ia,w,h,r),o=new Float32Array(n);
  for(let i=0;i<n;i++){
   const f1=bIa[i]/(bA[i]+1e-4),b1=bIb[i]/(bB[i]+1e-4);
   const f=f1+a[i]*(I[i]-a[i]*f1-ia[i]*b1);
   o[i]=Math.min(1,Math.max(0,f));
  }
  return o;
 };
 const s1=pass(ch,r1);
 return pass(s1,r2).map((v,i)=>a[i]>.98?ch[i]:v);
}

/* ধার পরিষ্কার: সামান্য কনট্রাস্ট বাড়িয়ে ঝাপসা কিনারার ছায়া কমানো */
const aiCurve=v=>{const t=Math.min(1,Math.max(0,(v-.08)/.84));return t*t*(3-2*t)};
async function aiCut(it,onp){
 aiOnp=onp||null;aiLastErr='';
 const bw=it.base.width,bh=it.base.height;
 const k=Math.min(1,AISIDE/Math.max(bw,bh)),sw=Math.max(1,Math.round(bw*k)),sh=Math.max(1,Math.round(bh*k));
 const sm=mk(sw,sh),sg=sm.getContext('2d');
 sg.imageSmoothingQuality='high';sg.drawImage(it.base,0,0,sw,sh);
 const blob=await PG.blob(sm,'image/png'),tiers=await aiTierList();
 let r=null,err=null;
 for(let i=Math.min(aiStart,tiers.length-1);i<tiers.length&&!r;i++){
  try{r=await aiInfer(await aiGet(tiers[i]),blob);aiStart=i;aiUsed=tiers[i].id}
  catch(e){err=e;aiLastErr+=(aiLastErr?' | ':'')+tiers[i].id+': '+aiErrTxt(e);console.warn('bg-removal tier failed:',tiers[i].id,e);delete aiEng[tiers[i].id];aiStart=i+1}
 }
 if(!r){aiStart=0;throw err||new Error('ai')}
 /* মাস্ক → ছবির মাপে বড় করা (bilinear) */
 try{
 const mc=mk(r.w,r.h),mg=mc.getContext('2d'),md=mg.createImageData(r.w,r.h);
 for(let i=0;i<r.m.length;i++)md.data[i*4+3]=Math.round(r.m[i]*255);
 mg.putImageData(md,0,0);
 const up=mk(sw,sh),ug=up.getContext('2d');
 ug.imageSmoothingEnabled=true;ug.imageSmoothingQuality='high';ug.drawImage(mc,0,0,sw,sh);
 const ud=ug.getImageData(0,0,sw,sh).data,sd=sg.getImageData(0,0,sw,sh).data,n=sw*sh;
 const P=new Float32Array(n),G=new Float32Array(n),CR=new Float32Array(n),CG=new Float32Array(n),CB=new Float32Array(n);
 for(let i=0;i<n;i++){
  P[i]=ud[i*4+3]/255;
  CR[i]=sd[i*4]/255;CG[i]=sd[i*4+1]/255;CB[i]=sd[i*4+2]/255;
  G[i]=CR[i]*.299+CG[i]*.587+CB[i]*.114;
 }
 const rad=Math.max(3,Math.round(Math.max(sw,sh)/170));
 const Q=aiGuided(G,P,sw,sh,rad,1e-4),A=new Float32Array(n);
 for(let i=0;i<n;i++)A[i]=aiCurve(Q[i]);
 /* ডিফল্ট = যাচাই-করা নিরাপদ পথ (guided filter + destination-in)।
    এক্সট্রা ধাপ শুধু URL-এ ?pp=c (টুকরো মোছা) ও ?pp=f (ধারের রঙ পরিষ্কার) দিলে চালু হয়। */
 let pp='';try{pp=new URLSearchParams(location.search).get('pp')||''}catch(e){}
 const doClean=pp.indexOf('c')>=0,doF=pp.indexOf('f')>=0&&bw*bh<=6e6;
 if(doClean)aiCleanAlpha(A,sw,sh);
 const fd=ug.createImageData(sw,sh);
 for(let i=0;i<n;i++)fd.data[i*4+3]=Math.round(A[i]*255);
 const fm=mk(sw,sh);fm.getContext('2d').putImageData(fd,0,0);
 /* আসল মাপের ছবিতে বসানো */
 const c=mk(bw,bh),g=c.getContext('2d');
 g.imageSmoothingQuality='high';g.drawImage(it.base,0,0,bw,bh);
 if(doF){
  const FR=aiFgEst(CR,A,sw,sh),FG=aiFgEst(CG,A,sw,sh),FB=aiFgEst(CB,A,sw,sh);
  const cd0=ug.createImageData(sw,sh);
  for(let i=0;i<n;i++){cd0.data[i*4]=Math.round(FR[i]*255);cd0.data[i*4+1]=Math.round(FG[i]*255);cd0.data[i*4+2]=Math.round(FB[i]*255);cd0.data[i*4+3]=255}
  const fcs=mk(sw,sh);fcs.getContext('2d').putImageData(cd0,0,0);
  const od=g.getImageData(0,0,bw,bh),o=od.data;
  const ac=mk(bw,bh),ag=ac.getContext('2d');ag.imageSmoothingEnabled=true;ag.imageSmoothingQuality='high';ag.drawImage(fm,0,0,bw,bh);
  const fc=mk(bw,bh),fg2=fc.getContext('2d');fg2.imageSmoothingEnabled=true;fg2.imageSmoothingQuality='high';fg2.drawImage(fcs,0,0,bw,bh);
  const ad=ag.getImageData(0,0,bw,bh).data,fdat=fg2.getImageData(0,0,bw,bh).data;
  for(let i=0,m=bw*bh;i<m;i++){
   const al=ad[i*4+3],q=i*4;
   if(al<250){o[q]=fdat[q];o[q+1]=fdat[q+1];o[q+2]=fdat[q+2]}
   o[q+3]=al;
  }
  g.putImageData(od,0,0);
 }else{
  g.globalCompositeOperation='destination-in';g.drawImage(fm,0,0,bw,bh);
  g.globalCompositeOperation='source-over';
 }
 return c;
 }catch(e){aiLastErr='post: '+aiErrTxt(e);throw e}
}
const AIBTNS=['#rmbg','#bgAll','#autoAll','#autoCrop'];
const setBusyBtns=b=>AIBTNS.forEach(x=>{const e=$(x);if(e)e.disabled=b});
const MSG_DONE=()=>T('হয়েছে ✓ — বাকি দাগ থাকলে নিচের ব্রাশ দিয়ে ঠিক করুন।','Done ✓ — use the brush below to fix any leftovers.');
const MSG_OFF=()=>T('ইন্টারনেট ছাড়া AI চলে না — একরঙা ব্যাকগ্রাউন্ড অটো মোছা হয়েছে। বাকি দাগ ব্রাশ দিয়ে ঠিক করুন।','AI needs internet — a plain background was removed automatically instead. Fix leftovers with the brush.');
async function removeBg(){
 const it=cur(),st=$('#aist');
 if(!it||aiBusy)return;
 if(it.cut){
  if(it.rm.mode!=='ai'){pushHist(it);it.rm.mode='ai';changed(it,true)}
  st.textContent=MSG_DONE();return;
 }
 aiBusy=true;setBusyBtns(true);
 st.textContent=T('কাজ চলছে… প্রথমবার মডেল নামবে, একটু সময় লাগবে।','Working… the model downloads the first time, please wait.');
 try{
  const c=await aiCut(it,(key,cc,t)=>{if(t)st.textContent=T('মডেল/প্রসেসিং: ','Model / processing: ')+Math.round(cc/t*100)+'%'});
  pushHist(it);it.cut=c;it.rm.mode='ai';changed(it,true);
  st.textContent=MSG_DONE()+' ['+aiUsed+']';
 }catch(e){
  console.error(e);
  pushHist(it);it.rm.mode='color';it.rm.ref=null;changed(it,true);
  st.textContent=MSG_OFF()+(aiLastErr?' ['+aiLastErr+']':'');
 }finally{aiBusy=false;setBusyBtns(false)}
}

/* ---------- একসাথে সব ছবিতে: ব্যাকগ্রাউন্ড রিমুভ ও অটো ক্রপ ---------- */
async function bgOne(it){
 if(it.cut){if(it.rm.mode!=='ai'){pushHist(it);it.rm.mode='ai';changed(it,it===cur())}return}
 let c=null;
 try{c=await aiCut(it)}catch(e){console.error(e)}
 pushHist(it);
 if(c){it.cut=c;it.rm.mode='ai'}else{it.rm.mode='color';it.rm.ref=null}
 changed(it,it===cur());
}
function frameFrom(cx,top,ch,rt,W,H){
 let cw=ch*rt;
 if(cw>W){cw=W;ch=cw/rt}
 if(ch>H){ch=H;cw=ch*rt}
 const x=clamp(cx-cw/2,0,W-cw),y=clamp(top,0,H-ch);
 return{x:x/W,y:y/H,w:cw/W,h:ch/H};
}
/* মুখ চেনা (Chrome-এ FaceDetector চালু থাকলে) */
async function faceFrame(it,rt){
 if(!('FaceDetector' in window))return null;
 try{
  const r=await new FaceDetector({fastMode:true,maxDetectedFaces:3}).detect(it.base);
  if(!r.length)return null;
  r.sort((p,q)=>q.boundingBox.width*q.boundingBox.height-p.boundingBox.width*p.boundingBox.height);
  const b=r[0].boundingBox,ch=b.height*2.3;
  return frameFrom(b.x+b.width/2,b.y+b.height/2-ch*.42,ch,rt,it.base.width,it.base.height);
 }catch(e){return null}
}
/* কাটআউট/একরঙা মাস্ক থেকে মাথার উপর-নিচ খুঁজে পাসপোর্ট ফ্রেম */
function smallAlpha(c){
 const k=Math.min(1,160/Math.max(c.width,c.height)),w=Math.max(8,Math.round(c.width*k)),h=Math.max(8,Math.round(c.height*k));
 const t=mk(w,h),g=t.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,w,h);
 const d=g.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);
 for(let i=0;i<w*h;i++)a[i]=d[i*4+3];
 return{a,w,h};
}
function smallColorMask(c){
 const k=Math.min(1,160/Math.max(c.width,c.height)),w=Math.max(8,Math.round(c.width*k)),h=Math.max(8,Math.round(c.height*k));
 const t=mk(w,h),g=t.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,w,h);
 return{a:keyMask(g.getImageData(0,0,w,h).data,w,h,{ref:null,tol:40}),w,h};
}
function maskFrame(m,rt,W,H){
 const{a,w,h}=m,mn=new Int32Array(h).fill(w),mx=new Int32Array(h).fill(-1),wd=new Float32Array(h);
 for(let y=0;y<h;y++){for(let x=0;x<w;x++)if(a[y*w+x]>128){if(x<mn[y])mn[y]=x;if(x>mx[y])mx[y]=x}wd[y]=mx[y]>=mn[y]?mx[y]-mn[y]+1:0}
 const thr=Math.max(2,w*.02);
 let y0=0;while(y0<h&&wd[y0]<thr)y0++;
 if(y0>=h-4)return null;
 let y1=h-1;while(y1>y0&&wd[y1]<thr)y1--;
 const sh=y1-y0+1,sm=Float32Array.from(wd,(v,i)=>(wd[Math.max(0,i-1)]+v+wd[Math.min(h-1,i+1)])/3);
 let run=0,yn=-1;
 for(let y=y0;y<=y1;y++){run=Math.max(run,sm[y]);if(y>y0+sh*.08&&y>y0+3&&sm[y]<run*.82){yn=y;break}}
 const headH=yn>0?(yn-y0)*1.1:sh*.5;
 let sx=0,n=0;for(let y=y0;y<=Math.min(y1,y0+Math.round(headH));y++)if(mx[y]>=mn[y]){sx+=(mn[y]+mx[y])/2;n++}
 const cx=n?sx/n:w/2,ch=headH/.54,top=y0-ch*.09,fx=W/w,fy=H/h;
 return frameFrom(cx*fx,top*fy,ch*fy,rt,W,H);
}
async function cropOne(it){
 if(it.tilt)xform(c=>c,null,false,it);
 const d=dims(it,'pp'),rt=d[0]/d[1],W=it.base.width,H=it.base.height;
 let f=await faceFrame(it,rt);
 if(!f){
  let m=null;
  if(!it.cut){try{it.cut=await aiCut(it)}catch(e){console.error(e)}}
  m=it.cut?smallAlpha(it.cut):smallColorMask(it.base);
  f=maskFrame(m,rt,W,H);
 }
 if(!f){const fw=Math.min(W*.82,H*.82*rt);f=frameFrom(W/2,H*.12,fw/rt,rt,W,H)}
 xform(cropC(f),null,false,it);
}
async function bulkRun(kind,list){
 if(aiBusy)return;
 list=list||S.items.filter(i=>!i.joint);
 const st=$('#bulkst')||{};
 if(!list.length){PG.toast(T('কোনো ছবি নেই','No photos'));return}
 aiBusy=true;setBusyBtns(true);aiWarm();
 try{
  for(let i=0;i<list.length;i++){
   st.textContent=T('কাজ চলছে ','Working ')+(i+1)+'/'+list.length+' — '+list[i].name;
   await tick();
   try{if(kind==='bg')await bgOne(list[i]);else await cropOne(list[i])}catch(e){console.error(e)}
  }
  st.textContent=T('হয়েছে ✓ ('+list.length+'টি ছবি) — দরকার হলে আলাদা করে ঠিক করুন।','Done ✓ ('+list.length+' photos) — fine-tune any photo if needed.');
  syncPanel();
 }finally{aiBusy=false;setBusyBtns(false)}
}

/* ---------- প্রিভিউ ক্যানভাস, ক্রপ ফ্রেম, ব্রাশ ---------- */
const cv=$('#cv'),cg=cv.getContext('2d');
/* যৌথ ছবির মাপ = পাসপোর্ট/স্ট্যাম্প মাপের আড়াআড়ি (landscape) রূপ, যেমন ১.৯×১.৫ ইঞ্চি */
const dims=(it,type)=>{const z=S[type];return it&&it.joint?[z.h,z.w]:[z.w,z.h]};
const ratio=()=>{const it=cur();if(S.free)return 0;const d=dims(it,'pp');return d[0]/d[1]};
function initCrop(W,H){
 const r=ratio()||W/H;let fw=Math.min(W*.82,H*.82*r),fh=fw/r;
 S.crop={x:(W-fw)/2/W,y:(H-fh)*.2/H,w:fw/W,h:fh/H};
}
function pvOf(it){
 if(!it.pvc||it.pvc.ver!==it.ver)it.pvc={ver:it.ver,c:render(it,PREV)};
 return it.pvc.c;
}
let rafD=0;const schedDraw=()=>{if(!rafD)rafD=requestAnimationFrame(()=>{rafD=0;draw()})};
function draw(){
 const it=cur();
 if(!it){cg.clearRect(0,0,cv.width,cv.height);return}
 if(it.jdirty){it.jdirty=false;jtBuild(it);bump(it)}
 quadUI();
 const pv=pvOf(it);
 if(cv.width!==pv.width||cv.height!==pv.height){cv.width=pv.width;cv.height=pv.height}
 cg.drawImage(pv,0,0);
 const W=pv.width,H=pv.height,s=W/(cv.clientWidth||W);
 if(S.tab==='crop'&&S.quad)drawQuad(W,H,s);
 if(S.tab==='crop'&&!S.quad&&(S.crop||!it.nof)){
  if(!S.crop)initCrop(W,H);
  const f=S.crop,x=f.x*W,y=f.y*H,w=f.w*W,h=f.h*H;
  cg.fillStyle='rgba(15,23,42,.55)';
  cg.fillRect(0,0,W,y);cg.fillRect(0,y+h,W,H-y-h);cg.fillRect(0,y,x,h);cg.fillRect(x+w,y,W-x-w,h);
  cg.strokeStyle='#fff';cg.lineWidth=2*s;cg.strokeRect(x,y,w,h);
  cg.lineWidth=1*s;cg.strokeStyle='rgba(255,255,255,.45)';
  for(let i=1;i<3;i++){cg.beginPath();cg.moveTo(x+w*i/3,y);cg.lineTo(x+w*i/3,y+h);cg.moveTo(x,y+h*i/3);cg.lineTo(x+w,y+h*i/3);cg.stroke()}
  cg.fillStyle='#fff';const q=9*s;
  [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].forEach(p=>cg.fillRect(p[0]-q/2,p[1]-q/2,q,q));
  if(S.ctrl)[[x+w/2,y],[x+w,y+h/2],[x+w/2,y+h],[x,y+h/2]].forEach(p=>{cg.beginPath();cg.arc(p[0],p[1],q*.6,0,7);cg.fill()});
 }
 if(S.tab==='jt'&&it.parts)drawJt(it,W,H,s);
 if(S.tab==='bg'&&S.brush&&S.bp){
  const r=S.bsize/2*s;cg.beginPath();cg.arc(S.bp.x*W,S.bp.y*H,r,0,7);
  cg.lineWidth=2*s;cg.strokeStyle='#fff';cg.stroke();cg.lineWidth=1*s;cg.strokeStyle=S.brush==='erase'?'#dc2626':'#16a34a';cg.stroke();
 }
}
let drag=null,stroke=null,jdrag=null;
function quadUI(){const e=$('#quad');if(e)e.checked=!!S.quad}
function makeQuad(){
 const it=cur();if(!it||S.quad)return;
 const pv=pvOf(it);if(!S.crop)initCrop(pv.width,pv.height);
 const f=S.crop;S.quad=[[f.x,f.y],[f.x+f.w,f.y],[f.x+f.w,f.y+f.h],[f.x,f.y+f.h]];
 draw();
}
function drawQuad(W,H,s){
 const q=S.quad.map(p=>[p[0]*W,p[1]*H]),L=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 cg.save();cg.fillStyle='rgba(15,23,42,.55)';cg.beginPath();cg.rect(0,0,W,H);
 cg.moveTo(q[0][0],q[0][1]);cg.lineTo(q[3][0],q[3][1]);cg.lineTo(q[2][0],q[2][1]);cg.lineTo(q[1][0],q[1][1]);cg.closePath();cg.fill('evenodd');cg.restore();
 cg.strokeStyle='#fff';cg.lineWidth=2*s;cg.beginPath();q.forEach((p,i)=>i?cg.lineTo(p[0],p[1]):cg.moveTo(p[0],p[1]));cg.closePath();cg.stroke();
 cg.lineWidth=1*s;cg.strokeStyle='rgba(255,255,255,.45)';cg.beginPath();
 for(let i=1;i<3;i++){const t=i/3,a=L(q[0],q[1],t),b=L(q[3],q[2],t),c=L(q[0],q[3],t),d=L(q[1],q[2],t);cg.moveTo(a[0],a[1]);cg.lineTo(b[0],b[1]);cg.moveTo(c[0],c[1]);cg.lineTo(d[0],d[1])}
 cg.stroke();
 cg.fillStyle='#fff';const z=9*s;q.forEach(p=>cg.fillRect(p[0]-z/2,p[1]-z/2,z,z));
 for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];cg.beginPath();cg.arc((a[0]+b[0])/2,(a[1]+b[1])/2,6*s,0,7);cg.fillStyle='#0f766e';cg.fill();cg.strokeStyle='#fff';cg.lineWidth=2*s;cg.stroke()}
}
function qhit(e){
 const r=cv.getBoundingClientRect(),q=S.quad;if(!q)return null;
 const px=e.clientX-r.left,py=e.clientY-r.top,P=q.map(p=>[p[0]*r.width,p[1]*r.height]),t=16;
 for(let i=0;i<4;i++)if(Math.hypot(px-P[i][0],py-P[i][1])<t)return'p'+i;
 for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4];if(Math.hypot(px-(a[0]+b[0])/2,py-(a[1]+b[1])/2)<t)return'e'+i}
 let ins=false;
 for(let i=0,j=3;i<4;j=i++){const a=P[i],b=P[j];if((a[1]>py)!==(b[1]>py)&&px<(b[0]-a[0])*(py-a[1])/(b[1]-a[1])+a[0])ins=!ins}
 return ins?'move':null;
}
function quadDrag(nx,ny){
 const q0=drag.q,dx=nx-drag.nx,dy=ny-drag.ny,c=v=>clamp(v,0,1),m=drag.m;
 let q=q0.map(p=>p.slice());
 if(m==='move'){
  const xs=q0.map(p=>p[0]),ys=q0.map(p=>p[1]),ddx=clamp(dx,-Math.min(...xs),1-Math.max(...xs)),ddy=clamp(dy,-Math.min(...ys),1-Math.max(...ys));
  q=q0.map(p=>[p[0]+ddx,p[1]+ddy]);
 }else if(m[0]==='p'){const i=+m[1];q[i]=[c(q0[i][0]+dx),c(q0[i][1]+dy)]}
 else{const i=+m[1],j=(i+1)%4;[i,j].forEach(k=>{q[k]=[c(q0[k][0]+dx),c(q0[k][1]+dy)]})}
 S.quad=q;draw();
}

/* ---------- যৌথ ছবি: প্রতিটি অংশ আলাদা সরানো/বড়-ছোট করা যায় ---------- */
function jtBuild(it){
 const n=it.parts.length,w=it.jw,h=it.jh,c=mk(w*n,h),g=c.getContext('2d');g.imageSmoothingQuality='high';
 it.parts.forEach((p,i)=>{
  g.save();g.beginPath();g.rect(i*w,0,w,h);g.clip();
  g.fillStyle=p.bg;g.fillRect(i*w,0,w,h);
  const dw=p.c.width*p.k*p.s,dh=p.c.height*p.k*p.s;
  g.drawImage(p.c,i*w+p.cx-dw/2,p.cy-dh/2,dw,dh);g.restore();
 });
 it.base=c;it.cut=null;it.man=null;if(it.rm.mode==='ai')it.rm.mode='none';
}
function jtFlush(it){if(it&&it.jdirty){it.jdirty=false;jtBuild(it);bump(it)}}
function jtPart(it){return it&&it.parts?it.parts[Math.min(S.jp,it.parts.length-1)]:null}
function syncJts(){
 const it=cur(),p=jtPart(it);if(!p)return;
 const v=Math.round(p.s*100),e=$('#jts');if(e)e.value=v;const o=$('#vjts');if(o)o.textContent=v;
 const l=$('#jtl');if(l)l.textContent=T('ছবি ','Photo ')+(Math.min(S.jp,it.parts.length-1)+1)+' / '+it.parts.length;
}
function drawJt(it,W,H,s){
 const n=it.parts.length,cw=W/n,i=Math.min(S.jp,n-1);
 cg.save();cg.strokeStyle='rgba(255,255,255,.95)';cg.lineWidth=1*s;cg.setLineDash([6*s,4*s]);cg.beginPath();
 for(let k=1;k<n;k++){cg.moveTo(k*cw,0);cg.lineTo(k*cw,H)}
 cg.stroke();cg.restore();
 cg.strokeStyle='#0f766e';cg.lineWidth=3*s;cg.strokeRect(i*cw+1.5*s,1.5*s,cw-3*s,H-3*s);
 cg.fillStyle='#fff';const z=11*s;
 [[i*cw,0],[(i+1)*cw,0],[i*cw,H],[(i+1)*cw,H]].forEach(p=>{cg.fillRect(clamp(p[0]-z/2,0,W-z),clamp(p[1]-z/2,0,H-z),z,z)});
}
function jtDown(e,it,nx,ny){
 const n=it.parts.length,r=cv.getBoundingClientRect(),i=clamp(Math.floor(nx*n),0,n-1);S.jp=i;
 const p=it.parts[i],cw=r.width/n,px=e.clientX-r.left,py=e.clientY-r.top;
 const corner=[[i*cw,0],[(i+1)*cw,0],[i*cw,r.height],[(i+1)*cw,r.height]].some(c=>Math.hypot(px-c[0],py-c[1])<18);
 const W=it.jw*n,H=it.jh,cx=i*it.jw+p.cx,cy=p.cy;
 jdrag={i,mode:corner?'scale':'move',x0:nx*W,y0:ny*H,p0:{...p},cx,cy,d0:Math.max(20,Math.hypot(nx*W-cx,ny*H-cy)),pushed:false};
 cv.setPointerCapture(e.pointerId);syncJts();draw();e.preventDefault();
}
function jtMove(nx,ny){
 const it=cur();if(!it||!it.parts||!jdrag)return;
 const n=it.parts.length,W=it.jw*n,H=it.jh,p=it.parts[jdrag.i],x=nx*W,y=ny*H;
 if(!jdrag.pushed){pushHist(it);jdrag.pushed=true}
 if(jdrag.mode==='move'){p.cx=jdrag.p0.cx+(x-jdrag.x0);p.cy=jdrag.p0.cy+(y-jdrag.y0)}
 else p.s=clamp(jdrag.p0.s*Math.hypot(x-jdrag.cx,y-jdrag.cy)/jdrag.d0,.2,6);
 it.jdirty=true;schedDraw();syncJts();
}
function hit(e){
 if(S.quad)return qhit(e);
 const r=cv.getBoundingClientRect(),f=S.crop;if(!f)return null;
 const px=e.clientX-r.left,py=e.clientY-r.top,fx=f.x*r.width,fy=f.y*r.height,fw=f.w*r.width,fh=f.h*r.height,t=16;
 const near=(a,b)=>Math.abs(px-a)<t&&Math.abs(py-b)<t;
 if(near(fx,fy))return'nw';if(near(fx+fw,fy))return'ne';if(near(fx,fy+fh))return'sw';if(near(fx+fw,fy+fh))return'se';
 if(px>fx&&px<fx+fw&&py>fy&&py<fy+fh)return'move';return null;
}
function paint(it,nx,ny){
 if(!it.man){const k=Math.min(1,MANSIDE/Math.max(it.base.width,it.base.height));it.man=mk(it.base.width*k,it.base.height*k)}
 const m=it.man,g=m.getContext('2d'),r=cv.getBoundingClientRect(),rad=(S.bsize/2)/r.width*m.width,x=nx*m.width,y=ny*m.height;
 g.fillStyle=g.strokeStyle=S.brush==='erase'?'#000':'#fff';g.lineCap='round';g.lineJoin='round';g.lineWidth=rad*2;
 if(!stroke.last){g.beginPath();g.arc(x,y,rad,0,7);g.fill()}
 else{g.beginPath();g.moveTo(stroke.last[0],stroke.last[1]);g.lineTo(x,y);g.stroke()}
 stroke.last=[x,y];bump(it);schedDraw();
}
cv.addEventListener('pointerdown',e=>{
 const it=cur();if(!it)return;
 const r=cv.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width,ny=(e.clientY-r.top)/r.height;
 if(S.tab==='jt'&&it.parts){jtDown(e,it,nx,ny);return}
 if(S.tab==='bg'&&S.brush){
  if(it.tilt)xform(c=>c);
  pushHist(it);stroke={last:null};cv.setPointerCapture(e.pointerId);paint(it,nx,ny);e.preventDefault();return;
 }
 if(S.tab!=='crop')return;
 if(e.ctrlKey&&!S.quad&&hit(e))makeQuad();
 if(!S.quad&&!S.crop&&it.nof){cv.setPointerCapture(e.pointerId);drag={m:'new',nx,ny};e.preventDefault();return}   // ফ্রেম না থাকলে টেনে নতুন এলাকা বাছা
 const m=hit(e);if(!m)return;
 cv.setPointerCapture(e.pointerId);
 drag={m,nx,ny,f:S.crop&&{...S.crop},q:S.quad&&S.quad.map(p=>p.slice())};e.preventDefault();
});
cv.addEventListener('pointermove',e=>{
 const r=cv.getBoundingClientRect(),nx=clamp((e.clientX-r.left)/r.width,0,1),ny=clamp((e.clientY-r.top)/r.height,0,1);
 if(jdrag){jtMove(nx,ny);return}
 if(S.tab==='jt'){cv.style.cursor=cur()&&cur().parts?'move':'';return}
 if(S.tab==='bg'&&S.brush){
  S.bp={x:nx,y:ny};
  if(stroke){const it=cur();if(it)paint(it,nx,ny)}else schedDraw();
  return;
 }
 if(!drag){
  if(S.tab==='crop'&&!S.pick){const m=hit(e),itc=cur();cv.style.cursor=(!m&&!S.crop&&itc&&itc.nof&&!S.quad)?'crosshair':!m?'default':m==='move'?'move':(m==='nw'||m==='se')?'nwse-resize':'nesw-resize'}
  return;
 }
 if(S.quad){quadDrag(nx,ny);return}
 const f0=drag.f,W=cv.width,H=cv.height;
 if(drag.m==='new'){
  const ax=drag.nx,ay=drag.ny,east=nx>=ax,south=ny>=ay,availW=east?1-ax:ax,availH=south?1-ay:ay;
  let w=clamp(Math.abs(nx-ax),0,availW),h;
  if(S.free)h=clamp(Math.abs(ny-ay),0,availH);
  else{const rt=ratio();h=w*W/(H*rt);if(h>availH){h=availH;w=h*H*rt/W}}
  S.crop=w>.02&&h>.02?{x:east?ax:ax-w,y:south?ay:ay-h,w,h}:null;
 }else if(drag.m==='move'){
  S.crop={...f0,x:clamp(f0.x+nx-drag.nx,0,1-f0.w),y:clamp(f0.y+ny-drag.ny,0,1-f0.h)};
 }else{
  const east=drag.m==='ne'||drag.m==='se',south=drag.m==='sw'||drag.m==='se';
  const ax=east?f0.x:f0.x+f0.w,ay=south?f0.y:f0.y+f0.h,availW=east?1-ax:ax,availH=south?1-ay:ay;
  let w=clamp(Math.abs(nx-ax),.04,availW),h;
  if(S.free)h=clamp(Math.abs(ny-ay),.04,availH);
  else{const rt=ratio();h=w*W/(H*rt);if(h>availH){h=availH;w=h*H*rt/W}}
  S.crop={x:east?ax:ax-w,y:south?ay:ay-h,w,h};
 }
 draw();
});
const endDrag=()=>{
 drag=null;
 if(jdrag){jdrag=null;const it=cur();if(it){jtFlush(it);thumb(it);renderTray();schedSheet();updTop()}}
 if(stroke){stroke=null;const it=cur();if(it){thumb(it);renderTray();schedSheet();updTop()}}
};
cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
cv.addEventListener('pointerleave',()=>{if(S.bp){S.bp=null;schedDraw()}});
let wheelHeld=false,wheelTm=0;
cv.addEventListener('wheel',e=>{
 if(S.tab!=='jt')return;const it=cur();if(!it||!it.parts)return;
 e.preventDefault();
 const r=cv.getBoundingClientRect(),n=it.parts.length;S.jp=clamp(Math.floor((e.clientX-r.left)/r.width*n),0,n-1);
 if(!wheelHeld){pushHist(it);wheelHeld=true}
 const p=it.parts[S.jp];p.s=clamp(p.s*Math.exp(-e.deltaY*.0015),.2,6);
 it.jdirty=true;schedDraw();syncJts();
 clearTimeout(wheelTm);wheelTm=setTimeout(()=>{wheelHeld=false;jtFlush(it);thumb(it);renderTray();schedSheet();updTop()},350);
},{passive:false});

/* ---------- ছবির ট্রে (এডিটর) ---------- */
function thumb(it){it.th=render(it,120)}
const SVG_EYE=ico('eye');
const SVG_EYE0=ico('eyeoff');
function rename(it,nm){
 const inp=document.createElement('input');inp.className='nm-i';inp.value=it.jn?T('যৌথ','Joint'):it.name;nm.replaceWith(inp);inp.focus();inp.select();
 let fin=false;const done=()=>{if(fin)return;fin=true;{const v=inp.value.trim().slice(0,30);if(v){it.name=v;it.jn=0}}renderTray();if(S.view)renderPvList()};
 inp.onblur=done;inp.onclick=e=>e.stopPropagation();
 inp.onkeydown=e=>{if(e.key==='Enter')inp.blur();if(e.key==='Escape'){inp.value=it.name;inp.blur()}};
}
function startReorder(e,i,row){
 e.preventDefault();e.stopPropagation();
 const box=$('#tray'),rows=[...box.children],n=rows.length,gap=parseFloat(getComputedStyle(box).rowGap)||6,step=row.getBoundingClientRect().height+gap,y0=e.clientY,h=e.currentTarget;
 let t=i;h.setPointerCapture(e.pointerId);row.classList.add('drag');
 const mv=ev=>{
  const dy=ev.clientY-y0;row.style.transform='translateY('+dy+'px)';t=clamp(Math.round(i+dy/step),0,n-1);
  rows.forEach((r,k)=>{if(k===i)return;let sh=0;if(i<t&&k>i&&k<=t)sh=-step;else if(i>t&&k<i&&k>=t)sh=step;r.style.transform=sh?'translateY('+sh+'px)':''});
 };
 const up=()=>{
  h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);
  if(t!==i){const c=cur(),[m]=S.items.splice(i,1);S.items.splice(t,0,m);S.cur=S.items.indexOf(c);schedSheet();if(S.view)renderPvList()}
  renderTray();
 };
 h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);
}
function renderTray(){
 const box=$('#tray');box.innerHTML='';
 S.items.forEach((it,i)=>{
  if(!it.th)thumb(it);
  const d=document.createElement('div');d.className='ps-ly'+(i===S.cur?' on':'')+(it.hide?' off':'');
  const gr=document.createElement('span');gr.className='gr';gr.innerHTML=ico('grip');gr.title=T('ধরে টেনে ওপর-নিচ করুন','Drag to reorder');
  gr.onpointerdown=e=>startReorder(e,i,d);d.appendChild(gr);
  const ey=document.createElement('button');ey.type='button';ey.className='ey';ey.innerHTML=it.hide?SVG_EYE0:SVG_EYE;
  ey.title=it.hide?T('প্রিন্ট শিটে যোগ করুন','Show in print sheet'):T('প্রিন্ট শিট থেকে লুকান','Hide from print sheet');
  ey.onclick=e=>{e.stopPropagation();it.hide=!it.hide;renderTray();schedSheet();if(S.view)renderPvList()};d.appendChild(ey);
  const cvs=document.createElement('canvas');cvs.width=it.th.width;cvs.height=it.th.height;cvs.getContext('2d').drawImage(it.th,0,0);d.appendChild(cvs);
  const inf=document.createElement('div');inf.className='inf';
  const nm=document.createElement('div');nm.className='nm';nm.textContent=(it.jn?T('যৌথ','Joint'):it.name)+(it.joint?' ×'+it.joint:'');nm.title=T('নাম বদলাতে ডাবল-ক্লিক করুন','Double-click to rename');
  nm.ondblclick=e=>{e.stopPropagation();rename(it,nm)};inf.appendChild(nm);
  if(!it.joint){
   const lb=document.createElement('label');lb.className='jk';lb.onclick=e=>e.stopPropagation();
   const ck=document.createElement('input');ck.type='checkbox';ck.checked=!!it.sel;ck.onchange=()=>{it.sel=ck.checked;updJoint()};
   lb.appendChild(ck);lb.appendChild(document.createTextNode(' '+T('যৌথ','Joint')));inf.appendChild(lb);
  }else{
   const jl=document.createElement('div');jl.className='jl';
   jl.innerHTML=ico('link')+'<span>'+T(String(it.joint).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d])+'টি ছবি জোড়া',it.joint+' photos joined')+'</span>';inf.appendChild(jl);
  }
  d.appendChild(inf);
  const x=document.createElement('button');x.type='button';x.className='rm';x.innerHTML=ico('close');x.setAttribute('aria-label','remove');
  x.onclick=e=>{e.stopPropagation();removeItem(i)};d.appendChild(x);
  d.onclick=()=>{if(i!==S.cur){S.cur=i;S.crop=null;S.quad=null;syncPanel();draw();renderTray();updTop()}};
  box.appendChild(d);
 });
 updJoint();
}
function removeItem(i){
 if(i<0)return;
 S.items.splice(i,1);if(i<S.cur)S.cur--;S.cur=Math.max(0,Math.min(S.cur,S.items.length-1));S.crop=null;S.quad=null;
 if(!S.items.length){S.cur=-1;S.jp=0;S.pp={key:'1.5x1.9',w:PSIZES[0][3],h:PSIZES[0][4]};syncSize('pp');setEmpty(true);updTabs();renderTray();updTop();draw();if(location.hash==='#print')leavePrint();return}
 syncPanel();draw();renderTray();updTop();schedSheet();if(S.view)renderPvList();
}
function updJoint(){
 const n=S.items.filter(i=>i.sel&&!i.joint).length,b=$('#joint');
 b.disabled=n<2||n>4;
 b.querySelector('span').textContent=n>=2&&n<=4?T('যৌথ ছবি বানান ('+n+'টি)','Make joint photo ('+n+')'):T('যৌথ ছবি বানান','Make joint photo');
}
/* যৌথ ছবি: ২–৪টি ছবি পাশাপাশি জোড়া লেগে একটি ছবি */
async function makeJoint(){
 const sel=S.items.filter(i=>i.sel&&!i.joint);if(sel.length<2||sel.length>4)return;
 PG.busy(T('যৌথ ছবি বানানো হচ্ছে…','Building joint photo…'));await tick();
 try{
  const n=sel.length,tw=Math.round(S.pp.h/IN*DPI),h=Math.round(S.pp.w/IN*DPI),w=Math.round(tw/n);   // মোট মাপ = পাসপোর্টের আড়াআড়ি রূপ
  const parts=sel.map(it=>{
   const c=render(it,Math.max(w,h)*2),k=Math.max(w/c.width,h/c.height),dh=c.height*k,cy=(h-dh)*.3+dh/2;
   return{c,k,s:1,cx:w/2,cy,cx0:w/2,cy0:cy,bg:it.bg};
  });
  const it=newItem(T('যৌথ','joint'),mk(w,h));it.joint=sel.length;it.jn=1;it.pp=0;it.st=0;it.parts=parts;it.jw=w;it.jh=h;jtBuild(it);
  S.items.forEach(x=>x.sel=false);S.items.push(it);S.cur=S.items.length-1;S.crop=null;S.quad=null;S.jp=0;
  syncPanel();setTab('jt');renderTray();updTop();schedSheet();if(S.view)renderPvList();
  PG.toast(T('যৌথ ছবি তৈরি হয়েছে — ছবি টেনে সরান, কোণা টেনে বড়-ছোট করুন','Joint photo created — drag to move, drag a corner to resize'));
 }catch(e){console.error(e);PG.toast(T('কাজটি হয়নি','Failed'))}finally{PG.busy()}
}
$('#joint').onclick=makeJoint;

/* ---------- ফাইল যোগ (বাছাই, ড্র্যাগ, Ctrl+V পেস্ট) ---------- */
async function loadFile(f){
 let bm;
 try{bm=await createImageBitmap(f,{imageOrientation:'from-image'})}
 catch(e){bm=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=URL.createObjectURL(f)})}
 const w=bm.width||bm.naturalWidth,h=bm.height||bm.naturalHeight,k=Math.min(1,MAXSIDE/Math.max(w,h));
 const c=mk(w*k,h*k),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(bm,0,0,c.width,c.height);return c;
}
function newItem(name,base){
 return{id:S.nid++,name,base,cut:null,man:null,tilt:0,rm:{mode:'none',tol:40,shrink:1,clean:20,ref:null},bg:'#ffffff',adj:{br:0,co:0,sa:0,sh:0},
  pp:0,st:0,joint:0,sel:false,hide:false,parts:null,jw:0,jh:0,jdirty:false,hist:[],fut:[],ver:0,pvc:null,ph:null,th:null};
}
async function addFiles(fs,quiet){
 fs=fs.filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|bmp)$/i.test(f.name));
 if(!fs.length)return;
 if(!quiet)PG.busy(T('ছবি খোলা হচ্ছে…','Opening photos…'));
 const first=S.items.length;
 try{
  for(const f of fs){
   try{
    const base=await loadFile(f);
    S.items.push(newItem((f.name||'photo').replace(/\.[a-z0-9]+$/i,'').slice(0,24)||'photo',base));
   }catch(e){console.error(e);PG.toast(T('একটি ফাইল খোলা যায়নি','Could not open a file'))}
  }
 }finally{if(!quiet)PG.busy()}
 if(S.items.length>first){
  const keep=quiet&&first>0;   // ফোনের ছবি এলে চলতি ছবি বদলায় না
  if(!keep){S.cur=first;S.crop=null;S.quad=null}
  document.documentElement.classList.add('ps-app');
  $('#drop').classList.add('hidden');$('#work').classList.remove('hidden');setEmpty(false);
  if(keep){renderTray();updTop()}else{syncPanel();draw();renderTray();updTop()}
  schedSheet();if(S.view)renderPvList();
 }
}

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
 for(let r=0;r<n;r++)for(let x=0;x<n;x++)if(q.isDark(r,x))g.fillRect((x+m)*k,(r+m)*k,k,k);
}
function phUI(){
 const b=$('#phb');
 [$('#goPh'),$('#goPh0')].forEach(x=>x&&x.classList.toggle('on',!!ph.rp&&phOn()>0));
 if(!b)return;
 let h='';
 if(ph.code){
  const msg=T('ফটো স্টুডিওতে ছবি পাঠাতে এই লিংক খুলুন: ','Open this link to send photos to Photo Studio: ')+phLink();
  h+='<div class="ps-qr"><canvas id="phq"></canvas><div class="foot">'+T('কাস্টমার ফোনের ক্যামেরা দিয়ে QR স্ক্যান করুন','The customer scans this QR with the phone camera')+'</div></div>'
   +'<div class="foot">'+T('QR না হলে ফোনে ','No QR? On the phone open ')+'<b>'+location.host+'/send</b>'+T(' খুলে এই কোড দিন',' and type this code')+'</div>'
   +'<div class="ps-code">'+ph.code+'</div>'
   +'<div class="ps-two"><button type="button" class="btn" data-ph="copy">'+ico('link')+'<span>'+T('লিংক কপি','Copy link')+'</span></button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(msg)+'">WhatsApp</a></div>'
   +'<div class="ps-ok">'+(phOn()?ico('phone')+' '+T('ফোন যুক্ত · পাওয়া ছবি: ','Phone connected · photos received: ')+bnum(ph.n):T('ফোনের জন্য অপেক্ষা করা হচ্ছে…','Waiting for phone…'))+'</div>'
   +'<button type="button" class="btn w" data-ph="stop">'+T('সংযোগ বন্ধ করুন','Stop receiving')+'</button>';
 }else if(ph.err){
  h+='<p class="ps-note">'+ph.st+'</p><button type="button" class="btn pri w" data-ph="retry">'+T('আবার চেষ্টা করুন','Try again')+'</button>';
 }else{
  h+='<p class="ps-note" style="text-align:center;padding:20px 0">'+(ph.st||T('সংযোগ তৈরি হচ্ছে…','Connecting…'))+'</p>';
 }
 b.innerHTML=h;if(ph.code)phQR();
}
async function phStart(){
 ph.err=false;ph.st=T('সংযোগ তৈরি হচ্ছে…','Connecting…');phUI();
 try{
  await needPeer();
  let p=null;
  for(let i=0;i<5&&!p;i++){
   const code=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>AL[x%AL.length]).join('');
   const r=await new Promise(res=>{const t=new Peer(PFX+code);t.on('open',()=>res(t));t.on('error',e=>{t.destroy();res(e.type==='unavailable-id'?null:false)})});
   if(r===false)throw 0;
   if(r){p=r;ph.code=code}
  }
  if(!p)throw 0;
  ph.rp=p;ph.conns=[];
  p.on('connection',c=>{
   ph.conns.push(c);
   c.on('open',()=>{try{c.send({hello:'ps'})}catch(e){}phUI()});
   c.on('close',phUI);
   c.on('data',d=>{
    if(!d||!d.buf)return;
    const f=new File([d.buf],d.name||'phone.jpg',{type:d.type||'image/jpeg'});ph.n++;
    ph.q=ph.q.then(()=>addFiles([f],true)).then(()=>{PG.toast(T('ফোন থেকে ছবি এসেছে','Photo received from phone'));phUI()});
   });
  });
  p.on('disconnected',()=>{try{p.reconnect()}catch(e){}});
 }catch(e){ph.err=true;ph.code='';ph.st=T('সংযোগ করা যায়নি, ইন্টারনেট দেখুন','Could not connect, check your internet')}
 phUI();
}
function phStop(){if(ph.rp)ph.rp.destroy();Object.assign(ph,{rp:null,code:'',conns:[],st:'',err:false,n:0});phUI()}
const openPh=()=>{$('#phd').showModal();if(!ph.rp)phStart();else phUI()};
const openFolder=()=>{window.PGOpenInbox?PGOpenInbox():(location.href='/my-qr')};$('#goPh').onclick=openFolder;$('#goPh0').onclick=openFolder;
$('#phx').onclick=()=>$('#phd').close();
$('#phd').addEventListener('click',async e=>{
 if(e.target===$('#phd')){$('#phd').close();return}
 const a=e.target.closest('[data-ph]');if(!a)return;const k=a.dataset.ph;
 if(k==='retry'){phStart();return}
 if(k==='copy'){try{await navigator.clipboard.writeText(phLink());PG.toast(T('লিংক কপি হয়েছে','Link copied'))}catch(x){prompt('Link',phLink())}return}
 if(k==='stop')phStop();
});
PG.drop($('#drop'),$('#inp'),addFiles);
$('#add').onclick=()=>$('#inp').click();
/* ছবি না থাকলেও স্টুডিও খোলা থাকে — মাঝখানে ফাঁকা অবস্থা দেখায় */
const stage=$('.ps-stage');
function setEmpty(on){stage.classList.toggle('empty',on);$('#work').classList.toggle('ps-none',on)}
$('#emptyadd').onclick=()=>$('#inp').click();
$('#emptyph').onclick=()=>openFolder();
stage.addEventListener('dragover',e=>{if(!S.items.length){e.preventDefault();stage.classList.add('dz')}});
stage.addEventListener('dragleave',()=>stage.classList.remove('dz'));
stage.addEventListener('drop',e=>{if(S.items.length)return;e.preventDefault();stage.classList.remove('dz');addFiles([...(e.dataTransfer.files||[])])});
document.addEventListener('paste',e=>{
 const dt=e.clipboardData;if(!dt)return;
 let fs=[...(dt.files||[])].filter(f=>/^image\//.test(f.type));
 if(!fs.length)fs=[...(dt.items||[])].filter(i=>i.kind==='file'&&/^image\//.test(i.type)).map(i=>i.getAsFile()).filter(Boolean);
 if(!fs.length)return;
 e.preventDefault();
 fs=fs.map((f,i)=>f.name&&f.name!=='image.png'?f:new File([f],'paste-'+(S.nid+i)+'.png',{type:f.type}));
 addFiles(fs);PG.toast(T('ছবি পেস্ট হয়েছে','Photo pasted'));
});

/* ---------- প্যানেল সিঙ্ক ---------- */
function updTabs(){
 const it=cur(),has=!!(it&&it.parts),tb=$('#tabjt'),tabs=$('.ps-tabs');
 tb.classList.toggle('hidden',!has);tabs.classList.toggle('four',has);
 if(!has&&S.tab==='jt')setTab('crop');
}
function syncPanel(){
 const it=cur();if(!it)return;
 const set=(id,v)=>{const e=$(id);if(e)e.value=v};
 set('#tilt',it.tilt);set('#br',it.adj.br);set('#co',it.adj.co);set('#sa',it.adj.sa);set('#sh',it.adj.sh);
 $('#rmoff').classList.toggle('hidden',it.rm.mode==='none');
 if(!aiBusy)$('#aist').textContent='';
 $$('#sw button').forEach(b=>b.classList.toggle('on',b.dataset.c===it.bg));
 $('#bgc').value=it.bg;
 updTabs();syncJts();vals();
}
function vals(){['tilt','br','co','sa','sh'].forEach(k=>{const e=$('#'+k),o=$('#v'+k);if(e&&o)o.textContent=e.value})}
function updTop(){const it=cur();$('#un').disabled=!it||!it.hist.length;$('#re').disabled=!it||!it.fut.length}

/* ---------- টুল ট্যাব ---------- */
function setTab(t){
 S.tab=t;S.pick=false;cv.style.cursor='';if(t==='bg')aiWarm();
 $$('.ps-tabs button').forEach(x=>x.classList.toggle('on',x.dataset.tab===t));
 $$('.ps-pane[data-pane]').forEach(p=>p.classList.toggle('hidden',p.dataset.pane!==t));
 brushUI();draw();
}
$$('.ps-tabs button').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
$('#free').onchange=e=>{S.free=e.target.checked;S.crop=null;S.quad=null;draw()};
$('#cr').onclick=()=>{const it=cur();if(it)it.nof=false;S.crop=null;S.quad=null;draw()};
$('#ca').onclick=()=>{
 if(S.quad){
  const q=S.quad.map(p=>p.slice());
  if(!convexQ(q)){PG.toast(T('চার কোণা ঠিকমতো সাজান — কোণা গুলো আড়াআড়ি হয়ে গেছে','Arrange the four corners properly — they are crossing'));return}
  PG.busy(T('ছবি সোজা করা হচ্ছে…','Straightening…'));
  setTimeout(()=>{try{xform(warpC(q,S.free?0:ratio()),T('ছবি সোজা হয়েছে','Straightened'))}catch(e){console.error(e);PG.toast(T('কাজটি হয়নি','Failed'))}finally{PG.busy()}},30);
  return;
 }
 if(!S.crop)return;xform(cropC({...S.crop}),T('ক্রপ হয়েছে','Cropped'));
 const it=cur();if(it){it.nof=true;S.crop=null;draw()}   // ক্রপের পর ফ্রেম মুছে যায়
};
/* কিবোর্ডে Enter চাপলে ক্রপ হবে */
document.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 const a=document.activeElement,tg=a&&a.tagName;
 if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||tg==='BUTTON'||tg==='A')return;
 if(S.tab!=='crop'||S.view||!cur()||!S.crop)return;
 const d=$('#phd');if(d&&d.open)return;
 e.preventDefault();$('#ca').click();
});
$('#quad').onchange=e=>{const it=cur();if(!it){e.target.checked=false;return}if(e.target.checked)makeQuad();else{S.quad=null;draw()}};
$('#rl').onclick=()=>xform(rotC(-1));
$('#rr').onclick=()=>xform(rotC(1));
$('#un').onclick=undo;$('#re').onclick=redo;
function slider(id,set,after){
 const el=$(id);let held=false;
 el.addEventListener('input',()=>{const it=cur();if(!it)return;if(!held){pushHist(it);held=true}set(it,+el.value);vals();bump(it);if(after)after(it);draw();schedSheet()});
 el.addEventListener('change',()=>{held=false;const it=cur();if(it){thumb(it);renderTray();updTop()}});
}
/* সোজা করা */
slider('#tilt',(it,v)=>{it.tilt=v});
$('#tiltr').onclick=()=>{const it=cur();if(!it||!it.tilt)return;pushHist(it);it.tilt=0;changed(it,true)};
/* ব্যাকগ্রাউন্ড মুছুন (এক ক্লিক) */
$('#rmbg').onclick=removeBg;
$('#rmoff').onclick=()=>{const it=cur();if(!it||it.rm.mode==='none')return;pushHist(it);it.rm.mode='none';changed(it,true);$('#aist').textContent=''};
/* যৌথ ছবির অংশ */
slider('#jts',(it,v)=>{const p=jtPart(it);if(p){p.s=v/100;it.jdirty=true;$('#vjts').textContent=v}});
function jtReset(all){
 const it=cur();if(!it||!it.parts)return;
 pushHist(it);(all?it.parts:[jtPart(it)]).forEach(p=>Object.assign(p,{s:1,cx:p.cx0,cy:p.cy0}));
 it.jdirty=true;draw();syncJts();thumb(it);renderTray();schedSheet();updTop();
}
$('#jtr').onclick=()=>jtReset(false);$('#jta').onclick=()=>jtReset(true);
/* ব্রাশ */
function brushUI(){
 $$('#brush button[data-b]').forEach(b=>b.classList.toggle('on',b.dataset.b===(S.brush||'off')));
 cv.style.cursor=(S.brush&&S.tab==='bg')?'none':'';S.bp=null;
}
$$('#brush button[data-b]').forEach(b=>b.onclick=()=>{S.brush=b.dataset.b==='off'?null:b.dataset.b;S.pick=false;brushUI();draw()});
$('#bsz').oninput=e=>{S.bsize=+e.target.value;$('#vbsz').textContent=e.target.value};
$('#brs').onclick=()=>{const it=cur();if(!it||!it.man)return;pushHist(it);it.man=null;changed(it,true)};
/* এনহ্যান্স */
slider('#br',(it,v)=>{it.adj.br=v});slider('#co',(it,v)=>{it.adj.co=v});
slider('#sa',(it,v)=>{it.adj.sa=v});slider('#sh',(it,v)=>{it.adj.sh=v});
$('#fxr').onclick=()=>{const it=cur();if(!it)return;pushHist(it);it.adj={br:0,co:0,sa:0,sh:0};changed(it,true)};
$('#auto').onclick=()=>{
 const it=cur();if(!it)return;
 const pv=render({...it,adj:{br:0,co:0,sa:0,sh:0}},200),d=pv.getContext('2d').getImageData(0,0,pv.width,pv.height).data;
 let s=0,n=0,lo=255,hi=0;for(let i=0;i<d.length;i+=4){const y=.299*d[i]+.587*d[i+1]+.114*d[i+2];s+=y;n++;if(y<lo)lo=y;if(y>hi)hi=y}
 const mean=s/n;
 pushHist(it);
 it.adj={br:Math.round(clamp((128-mean)*.35,-12,22)),co:Math.round(clamp((200-(hi-lo))*.12+8,4,22)),sa:10,sh:35};
 changed(it,true);PG.toast(T('অটো এনহ্যান্স হয়েছে','Auto enhance applied'));
};

/* ---------- মাপ নিয়ন্ত্রণ (এডিটর ও প্রিন্ট পেজ—দুই জায়গাতেই একই স্টেট) ---------- */
const sizeCtls={pp:[],st:[]};
function sizeCtl(type,sel,cust,we,he){
 const list=type==='pp'?PSIZES:SSIZES;
 list.forEach(s=>{const o=document.createElement('option');o.value=s[0];o.textContent=T(s[1],s[2]);sel.appendChild(o)});
 sizeCtls[type].push({sel,cust,we,he});
 const apply=()=>{
  const s=list.find(x=>x[0]===sel.value);
  if(s[0]==='custom'){S[type]={key:'custom',w:clamp(num(we,25),8,200),h:clamp(num(he,30),8,280)}}
  else S[type]={key:s[0],w:s[3],h:s[4]};
  syncSize(type);S.crop=null;S.quad=null;S.items.forEach(i=>{i.ph=null});draw();schedSheet();
 };
 sel.onchange=apply;we.onchange=apply;he.onchange=apply;
}
function syncSize(type){
 sizeCtls[type].forEach(c=>{
  c.sel.value=S[type].key;c.cust.classList.toggle('hidden',S[type].key!=='custom');
  if(S[type].key==='custom'){c.we.value=+S[type].w.toFixed(1);c.he.value=+S[type].h.toFixed(1)}
 });
}
if($('#size'))sizeCtl('pp',$('#size'),$('#cust'),$('#cw'),$('#chh'));
sizeCtl('pp',$('#pvpp'),$('#pvppc'),$('#pvppw'),$('#pvpph'));
sizeCtl('st',$('#pvst'),$('#pvstc'),$('#pvstw'),$('#pvsth'));
syncSize('pp');syncSize('st');

/* ---------- ব্যাকগ্রাউন্ড রং ---------- */
const sw=$('#sw');
COLORS.forEach(c=>{const b=document.createElement('button');b.type='button';b.className='sw';b.dataset.c=c;b.style.background=c;b.setAttribute('aria-label',c);sw.insertBefore(b,$('#bgcw'))});
function setBg(c,all){
 const it=cur();if(!it)return;
 pushHist(it);
 (all?S.items:[it]).forEach(x=>{x.bg=c;bump(x);x.th=null});
 draw();S.items.forEach(thumb);renderTray();schedSheet();syncPanel();updTop();
}
sw.onclick=e=>{const b=e.target.closest('button');if(b)setBg(b.dataset.c,false)};
$('#bgc').onchange=e=>setBg(e.target.value,false);
$('#bgall').onclick=()=>{const it=cur();if(it)setBg(it.bg,true)};

/* ============================================================
   প্রিন্ট পেজ
   ============================================================ */
const selPaper=$('#paper');
PAPERS.forEach(p=>{const o=document.createElement('option');o.value=p[0];o.textContent=T(p[1],p[2]);selPaper.appendChild(o)});
function enterPrint(){
 if(!S.items.length){PG.toast(T('আগে ছবি যোগ করুন','Add a photo first'));return}
 if(location.hash!=='#print')location.hash='print';else showView();
}
function leavePrint(){history.replaceState(null,'',location.pathname+location.search);showView()}
function showView(){
 const on=location.hash==='#print'&&S.items.length>0;
 S.view=on;$('#pview').classList.toggle('hidden',!on);document.documentElement.classList.toggle('ps-lock',on);
 if(on){renderPvList();syncSettings();buildPreview()}
}
window.addEventListener('hashchange',showView);
$('#goprint').onclick=enterPrint;
$('#pvback').onclick=leavePrint;

/* ছবি ও কপি তালিকা (পাসপোর্ট / স্ট্যাম্প) */
function renderPvList(){
 const box=$('#pvlist');box.innerHTML='';
 S.items.forEach(it=>{
  if(!it.th)thumb(it);
  const row=document.createElement('div');row.className='pv-row';
  const c=document.createElement('canvas');c.width=it.th.width;c.height=it.th.height;c.getContext('2d').drawImage(it.th,0,0);
  const tw=document.createElement('div');tw.className='pv-thumb';tw.appendChild(c);
  const rb=document.createElement('button');rb.type='button';rb.className='pv-rot'+(it.rot?' on':'');rb.title=T('এই ছবি ঘুরিয়ে বসান (৯০°)','Rotate this photo (90°)');
  rb.innerHTML=ico('rotr');
  rb.onclick=()=>{it.rot=!it.rot;rb.classList.toggle('on',!!it.rot);schedSheet()};
  tw.appendChild(rb);row.appendChild(tw);
  const info=document.createElement('div');info.className='pv-i';
  const nm=document.createElement('b');nm.textContent=it.name+(it.joint?' ×'+it.joint:'');info.appendChild(nm);
  [['pp',T('পাসপোর্ট','Passport')],['st',T('স্ট্যাম্প','Stamp')]].forEach(([k,lb])=>{
   const line=document.createElement('div');line.className='cnt';
   line.innerHTML='<span></span><button type="button" class="btn sm" data-d="-1">−</button><input type="number" min="0" max="200"><button type="button" class="btn sm" data-d="1">+</button>';
   line.firstChild.textContent=lb;
   const inp=line.querySelector('input');inp.value=it[k];
   const set=v=>{it[k]=clamp(v|0,0,200);inp.value=it[k];schedSheet()};
   line.onclick=e=>{const d=e.target.dataset.d;if(d)set(it[k]+ +d)};
   inp.onchange=()=>set(parseInt(inp.value)||0);
   info.appendChild(line);
  });
  row.appendChild(info);
  const act=document.createElement('div');act.className='act';
  const eyeB=document.createElement('button');eyeB.type='button';eyeB.title=T('প্রিন্টে আনুন/সরান','Show/hide on sheet');
  eyeB.innerHTML=ico('eye');
  eyeB.onclick=()=>{it.hide=!it.hide;row.classList.toggle('off',it.hide);eyeB.innerHTML=ico(it.hide?'eyeoff':'eye');schedSheet()};eyeB.innerHTML=ico(it.hide?'eyeoff':'eye');row.classList.toggle('off',!!it.hide);
  const x=document.createElement('button');x.type='button';x.className='rm';x.title=T('মুছুন','Delete');
  x.innerHTML=ico('trash');
  x.onclick=()=>removeItem(S.items.indexOf(it));
  act.appendChild(eyeB);act.appendChild(x);row.appendChild(act);
  box.appendChild(row);
 });
}

/* লেআউট: সারি ধরে সাজানো, পাসপোর্ট ও স্ট্যাম্প একসাথে */
function layout(){
 const pp=PAPERS.find(p=>p[0]===S.paper),pw=S.land?pp[4]:pp[3],ph=S.land?pp[3]:pp[4];
 const g=S.gap,ml=S.ml,mt=S.mt,uw=pw-2*ml,uh=ph-2*mt;
 const L={pw,ph,g,ml,mt,pages:[],total:0,np:0,ns:0,warn:false};
 const groups=[],mkg=(it,type)=>{const n=it.hide?0:it[type];if(n>0)groups.push({it,type,n})};
 S.items.forEach(it=>{mkg(it,'pp');mkg(it,'st')});   // প্রতিটি ছবির পাসপোর্ট, তারপর স্ট্যাম্প — একটানা বসে
 /* একই মাপের ছবি একসাথে বসে (পাসপোর্ট আগে, স্ট্যাম্প নিচে) — তাই কাগজ কম লাগে */
 groups.forEach(gr=>{const dm=dims(gr.it,gr.type);gr.rot=!!gr.it.rot;gr.cw=gr.rot?dm[1]:dm[0];gr.ch=gr.rot?dm[0]:dm[1];gr.key=gr.type+'|'+gr.cw+'x'+gr.ch});
 const order=[];groups.forEach(gr=>{if(!order.includes(gr.key))order.push(gr.key)});
 order.sort((a,b)=>(a[0]==='s')-(b[0]==='s'));
 groups.sort((a,b)=>order.indexOf(a.key)-order.indexOf(b.key));
 const rows=[];let row=null,last=null;
 groups.filter(g=>g.type==='pp').forEach(gr=>{
  const rot=gr.rot,cw=gr.cw,ch=gr.ch;
  if(cw>uw+.01||ch>uh+.01)L.warn=true;
  if(row&&last&&last.key!==gr.key){rows.push(row);row=null}
  for(let i=0;i<gr.n;i++){
   if(row&&((row.w+g+cw>uw+.01)||(S.perRow>0&&row.cells.length>=S.perRow))){rows.push(row);row=null}
   if(!row)row={cells:[],w:0,h:0};
   row.w+=(row.cells.length?g:0)+cw;row.h=Math.max(row.h,ch);
   row.cells.push({it:gr.it,type:gr.type,rot,w:cw,h:ch});
   L.total++;if(gr.type==='pp')L.np++;else L.ns++;
  }
  last=gr;
 });
 if(row)rows.push(row);
 /* স্ট্যাম্প: আগে পাসপোর্ট সারির ডান পাশের ফাঁকা জায়গায় বসে, না আঁটলে নিচের নতুন সারিতে */
 const sc=[];groups.filter(g=>g.type==='st').forEach(gr=>{if(gr.cw>uw+.01||gr.ch>uh+.01)L.warn=true;for(let i=0;i<gr.n;i++)sc.push({it:gr.it,type:'st',rot:gr.rot,w:gr.cw,h:gr.ch})});
 rows.forEach(r=>{
  while(sc.length){
   const c=sc[0];
   if(c.h>r.h+.01||r.w+g+c.w>uw+.01||(S.perRow>0&&r.cells.length>=S.perRow))break;
   /* কলামে উপর-নিচ সাজানো: সারির উচ্চতায় আঁটলে (বা ৮ মিমির মতো বেশি হলেও) পরপর বসে */
   const per=Math.max(1,Math.floor((r.h+8+g)/(c.h+g)));let n=0;
   while(n<per&&sc.length&&sc[0].w===c.w&&sc[0].h===c.h){const x=sc.shift();x.stack=n>0;x.dy=n*(c.h+g);r.cells.push(x);L.total++;L.ns++;n++}
   r.h=Math.max(r.h,n*c.h+(n-1)*g);r.w+=g+c.w;
  }
 });
 let srow=null;
 sc.forEach(c=>{
  if(srow&&((srow.w+g+c.w>uw+.01)||(S.perRow>0&&srow.cells.length>=S.perRow))){rows.push(srow);srow=null}
  if(!srow)srow={cells:[],w:0,h:0};
  srow.w+=(srow.cells.length?g:0)+c.w;srow.h=Math.max(srow.h,c.h);srow.cells.push(c);L.total++;L.ns++;
 });
 if(srow)rows.push(srow);
 let page=null,y=0;
 const pages=[];
 rows.forEach(r=>{
  if(!page||(y+r.h>uh+.01&&page.rows.length)){page={rows:[],cells:[]};pages.push(page);y=0}
  const x0=S.center?ml+(uw-r.w)/2:ml;let x=x0;
  const pr={y,h:r.h,x1:x0,x2:x0+r.w,cells:[]};
  let lx=x0;r.cells.forEach(c=>{const px=c.stack?lx:x;if(!c.stack){lx=x;x+=c.w+g}const pc={...c,x:px,y:0};pr.cells.push(pc);page.cells.push(pc)});
  page.rows.push(pr);y+=r.h+g;
 });
 pages.forEach(p=>{
  const lr=p.rows[p.rows.length-1],bh=lr?lr.y+lr.h:0,y0=S.center?mt+(uh-bh)/2:mt;
  p.rows.forEach(r=>{r.y+=y0;r.cells.forEach(c=>{c.y=r.y+(c.dy||0)})});
 });
 L.pages=pages;return L;
}
const rotCache=new WeakMap();
function rotCW(c){
 if(rotCache.has(c))return rotCache.get(c);
 const o=mk(c.height,c.width),g=o.getContext('2d');g.translate(o.width/2,o.height/2);g.rotate(Math.PI/2);g.drawImage(c,-c.width/2,-c.height/2);
 rotCache.set(c,o);return o;
}
function cellCanvas(it,type){
 const dm=dims(it,type),w=Math.round(dm[0]/IN*DPI),h=Math.round(dm[1]/IN*DPI),key=type+'|'+w+'x'+h;
 if(!it.ph)it.ph={};
 if(!it.ph[key])it.ph[key]=coverInto(render(it,Math.max(w,h)*2),w,h);
 return it.ph[key];
}
function drawSheet(L,pi,dpi){
 const k=dpi/IN,c=mk(L.pw*k,L.ph*k),g=c.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
 const pg=L.pages[pi];if(!pg)return c;
 if(S.marks){
  const hg=L.g/2,ext=Math.min(3,L.ml,L.mt);
  g.strokeStyle='#8a8f98';g.lineWidth=Math.max(1,.12*k);g.setLineDash([2.5*k,1.5*k]);g.beginPath();
  pg.rows.forEach(r=>{
   const y1=r.y-hg,y2=r.y+r.h+hg,xa=Math.max(0,r.x1-hg-ext)*k,xb=Math.min(L.pw,r.x2+hg+ext)*k;
   g.moveTo(xa,y1*k);g.lineTo(xb,y1*k);g.moveTo(xa,y2*k);g.lineTo(xb,y2*k);
   r.cells.forEach(cl=>[cl.x-hg,cl.x+cl.w+hg].forEach(x=>{g.moveTo(x*k,Math.max(0,y1-ext)*k);g.lineTo(x*k,Math.min(L.ph,y2+ext)*k)}));
  });
  g.stroke();g.setLineDash([]);
 }
 pg.cells.forEach(cl=>{
  let img=cellCanvas(cl.it,cl.type);if(cl.rot)img=rotCW(img);
  const x=Math.round(cl.x*k),y=Math.round(cl.y*k),w=Math.round(cl.w*k),h=Math.round(cl.h*k);
  g.imageSmoothingQuality='high';g.drawImage(img,x,y,w,h);
  if(S.border){g.strokeStyle='#000';const lw=Math.max(1,.2*k);g.lineWidth=lw;g.strokeRect(x+lw/2,y+lw/2,w-lw,h-lw)}
 });
 return c;
}
let sheetTok=0,sheetTm=null;
function schedSheet(){if(!S.view)return;clearTimeout(sheetTm);sheetTm=setTimeout(()=>{buildPreview()},250)}
async function buildPreview(){
 const tok=++sheetTok,L=layout(),info=$('#sinfo'),pc=$('#spv');
 if(!S.items.length)return;
 S.page=clamp(S.page,0,Math.max(0,L.pages.length-1));
 info.textContent=T('মোট '+L.total+' টি ছবি (পাসপোর্ট '+L.np+', স্ট্যাম্প '+L.ns+') · '+Math.max(1,L.pages.length)+' পেজ','Total '+L.total+' photos (passport '+L.np+', stamp '+L.ns+') · '+Math.max(1,L.pages.length)+' page(s)')
  +(L.warn?T(' · ⚠ কোনো ছবি কাগজে আঁটছে না',' · ⚠ a photo does not fit the paper'):'');
 $('#pg').textContent=(S.page+1)+' / '+Math.max(1,L.pages.length);
 $('#pgbar').classList.toggle('hidden',L.pages.length<2);
 const pg=L.pages[S.page];
 if(pg){
  const need=new Map();pg.cells.forEach(c=>need.set(c.it.id+c.type,c));
  for(const c of need.values()){await tick();if(tok!==sheetTok)return;cellCanvas(c.it,c.type)}
 }
 if(tok!==sheetTok)return;
 const c=drawSheet(L,S.page,110);
 pc.width=c.width;pc.height=c.height;pc.getContext('2d').drawImage(c,0,0);
 drawRulers(L);
}
/* স্কেল (ইঞ্চি) — প্রিভিউয়ের উপরে ও বামে */
function drawRulers(L){
 const pc=$('#spv'),w=pc.clientWidth,h=pc.clientHeight,rt=$('#rlt'),rl=$('#rll');
 if(!w||!rt||!rl)return;
 const pxIn=w/(L.pw/25.4);
 [[rt,L.pw,w,'x'],[rl,L.ph,h,'y']].forEach(([el,mm,len,ax])=>{
  el.style.setProperty('--u',(pxIn/8)+'px');
  el.style[ax==='x'?'width':'height']=len+'px';
  el.innerHTML='';
  for(let k=1;k<=mm/25.4;k++){const sp=document.createElement('span');sp.textContent=k;sp.style[ax==='x'?'left':'top']=(k*pxIn)+'px';el.appendChild(sp)}
 });
}
window.addEventListener('resize',()=>{if(S.view)schedSheet()});
$('#q1').onclick=()=>{S.items.forEach(it=>{it.pp=1});renderPvList();schedSheet()};

const ST_IDS=['land','marks','border','center'];
ST_IDS.forEach(id=>$('#'+id).addEventListener('change',e=>{S[id]=e.target.checked;S.page=0;schedSheet()}));
selPaper.onchange=()=>{S.paper=selPaper.value;S.page=0;schedSheet()};
[['gap',0,30],['mt',0,40],['ml',0,40],['perRow',0,30]].forEach(([id,a,b])=>$('#'+id).addEventListener('input',e=>{S[id]=clamp(num(e.target,0),a,b);S.page=0;schedSheet()}));
function syncSettings(){
 selPaper.value=S.paper;
 ST_IDS.forEach(id=>{$('#'+id).checked=S[id]});
 ['gap','mt','ml','perRow'].forEach(id=>{$('#'+id).value=S[id]});
}
$('#rset').onclick=()=>{Object.assign(S,DEF);S.page=0;syncSettings();schedSheet()};
$('#pgp').onclick=()=>{S.page=Math.max(0,S.page-1);buildPreview()};
$('#pgn').onclick=()=>{S.page++;buildPreview()};

/* ---------- আউটপুট: প্রিন্ট / PDF / JPG ---------- */
async function sheetBlobs(){
 const L=layout();if(!L.pages.length){PG.toast(T('প্রিন্টের জন্য কোনো ছবি নেই','No photos to print'));return null}
 const out=[];
 for(let p=0;p<L.pages.length;p++){
  const need=new Map();L.pages[p].cells.forEach(c=>need.set(c.it.id+c.type,c));
  for(const c of need.values()){await tick();cellCanvas(c.it,c.type)}
  await tick();
  out.push(await PG.blob(drawSheet(L,p,DPI),'image/jpeg',.95));
 }
 return{L,blobs:out};
}
$('#prt').onclick=async()=>{
 const w=window.open('','_blank');
 if(!w){PG.toast(T('পপ-আপ ব্লক করা আছে — অনুমতি দিন','Pop-up blocked — please allow pop-ups'));return}
 w.document.write('<!doctype html><title>Print</title><body style="font-family:sans-serif;padding:30px">'+T('প্রস্তুত হচ্ছে…','Preparing…'));
 PG.busy(T('প্রিন্টের জন্য তৈরি হচ্ছে…','Preparing for print…'));
 try{
  const r=await sheetBlobs();if(!r){w.close();return}
  const urls=r.blobs.map(b=>URL.createObjectURL(b));
  w.document.open();
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Photo sheet</title><style>@page{size:'+r.L.pw+'mm '+r.L.ph+'mm;margin:0}html,body{margin:0;padding:0;background:#fff}img{display:block;width:'+r.L.pw+'mm;height:'+r.L.ph+'mm;page-break-after:always}img:last-child{page-break-after:auto}</style></head><body>'+urls.map(u=>'<img src="'+u+'">').join('')+'</body></html>');
  w.document.close();
  await Promise.all([...w.document.images].map(i=>i.decode?i.decode().catch(()=>{}):0));
  w.focus();w.print();
 }catch(e){console.error(e);PG.toast(T('কাজটি হয়নি','Failed'));try{w.close()}catch(x){}}
 finally{PG.busy()}
};
$('#pdf').onclick=async()=>{
 PG.busy(T('PDF তৈরি হচ্ছে…','Building PDF…'));
 try{
  const r=await sheetBlobs();if(!r)return;
  const pdf=await PDFLib.PDFDocument.create(),W=r.L.pw*72/IN,H=r.L.ph*72/IN;
  for(const b of r.blobs){const im=await pdf.embedJpg(await b.arrayBuffer()),pg=pdf.addPage([W,H]);pg.drawImage(im,{x:0,y:0,width:W,height:H})}
  PG.save(await pdf.save(),PG.fname('photo-sheet','pdf'),'application/pdf');
 }catch(e){console.error(e);PG.toast(T('কাজটি হয়নি','Failed'))}finally{PG.busy()}
};
$('#jpg').onclick=async()=>{
 PG.busy(T('ছবি তৈরি হচ্ছে…','Building image…'));
 try{
  const r=await sheetBlobs();if(!r)return;
  r.blobs.forEach((b,i)=>PG.save(b,PG.fname('photo-sheet'+(r.blobs.length>1?'-'+(i+1):''),'jpg'),'image/jpeg'));
 }catch(e){console.error(e);PG.toast(T('কাজটি হয়নি','Failed'))}finally{PG.busy()}
};
$('#dl1').onclick=async()=>{
 const it=cur();if(!it)return;
 PG.busy(T('তৈরি হচ্ছে…','Working…'));
 try{await tick();PG.save(await PG.blob(cellCanvas(it,'pp'),'image/jpeg',.95),PG.fname(it.name+'-photo','jpg'),'image/jpeg')}
 catch(e){console.error(e);PG.toast(T('কাজটি হয়নি','Failed'))}finally{PG.busy()}
};

addEventListener('keydown',e=>{if(e.key==='Control'&&!S.ctrl){S.ctrl=true;if(S.tab==='crop'&&cur()&&!S.view)draw()}});
addEventListener('keyup',e=>{if(e.key==='Control'&&S.ctrl){S.ctrl=false;if(S.tab==='crop'&&cur()&&!S.view)draw()}});
addEventListener('blur',()=>{if(S.ctrl){S.ctrl=false;draw()}});

/* ---------- নতুন বোতাম ---------- */
const onc=(id,fn)=>{const e=$(id);if(e)e.onclick=fn};
onc('#autoCrop',async()=>{
 const it=cur();if(!it||it.joint)return;
 PG.busy(T('অটো ক্রপ হচ্ছে…','Auto cropping…'));
 try{await bulkRun('crop',[it])}finally{PG.busy()}
});

/* ভাষা বদল: ছবি থাকলে পেজ রিলোড ছাড়াই (site.js এটা PG.stay দিয়ে জানে) */
PG.stay=()=>S.items.length>0||!$('#work').classList.contains('hidden');
PG.title={bn:'ফটো স্টুডিও — ব্যাকগ্রাউন্ড রিমুভ, ক্রপ, এনহ্যান্স ও পাসপোর্ট/স্ট্যাম্প ছবির প্রিন্ট শিট (ফ্রি) | PDF ঘর',en:'Photo Studio — Remove Background, Crop, Enhance &amp; Print Passport Photo Sheets (Free) | PDF Ghor'};
function relabel(){
 [['#size',PSIZES],['#pvpp',PSIZES],['#pvst',SSIZES],['#paper',PAPERS]].forEach(([id,list])=>{const el=$(id);if(!el)return;[...el.options].forEach(o=>{const z=list.find(x=>x[0]===o.value);if(z)o.textContent=T(z[1],z[2])})});
 $$('button[data-tt],a[data-tt]').forEach(b=>{const p=b.dataset.tt.split('|');b.title=T(p[0],p[1]||p[0])});
}
PG.cb.push(()=>{try{relabel();renderTray();syncPanel();updTop();if(S.view){renderPvList();schedSheet()}}catch(e){console.error(e)}});
PG.ps={keyMask,layout,S,render};
/* দোকানের ইনবক্স থেকে ছবি নেওয়া */
window.PGInboxTab='photo';window.PGInboxUse=async items=>{await addFiles(items.map(i=>i.file),true)};
hydrate();
$$('button[data-tt],a[data-tt]').forEach(b=>{if(!b.title){const p=b.dataset.tt.split('|');b.title=T(p[0],p[1]||p[0])}});
showView();
})();
