/* PDF ঘর — Photo Studio v2
   ক্রপ, সোজা করা, ব্যাকগ্রাউন্ড রিমুভ (অটো/AI + ব্রাশ), এনহ্যান্স, যৌথ ছবি,
   এবং আলাদা প্রিন্ট পেজ (পাসপোর্ট ও স্ট্যাম্প সাইজ একসাথে)।
   বাংলা ও English দুই পেজই এই একটি ফাইল ব্যবহার করে। সব কাজ ব্রাউজারেই হয়। */
(()=>{
'use strict';
const $=PG.$,$$=PG.$$,T=PG.t;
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
const DEF={paper:'a4',land:false,gap:3,mt:2,ml:2,perRow:0,center:false,marks:true,border:false,rowPer:true,rotP:false,rotS:false};

const S=Object.assign({items:[],cur:-1,tab:'crop',pp:{key:'1.5x1.9',w:PSIZES[0][3],h:PSIZES[0][4]},st:{key:'0.8x1',w:SSIZES[0][3],h:SSIZES[0][4]},
 free:false,crop:null,page:0,pick:false,brush:null,bsize:40,bp:null,hq:false,nid:1,view:false},DEF);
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
  m=refine(m,w,h,it.rm);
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
const snap=it=>({base:it.base,cut:it.cut,man:cloneC(it.man),tilt:it.tilt,rm:{...it.rm,ref:it.rm.ref&&it.rm.ref.slice()},bg:it.bg,adj:{...it.adj}});
const restore=(it,s)=>{it.base=s.base;it.cut=s.cut;it.man=s.man;it.tilt=s.tilt;it.rm=s.rm;it.bg=s.bg;it.adj=s.adj};
function pushHist(it){it.hist.push(snap(it));if(it.hist.length>15)it.hist.shift();it.fut=[]}
function undo(){const it=cur();if(!it||!it.hist.length)return;it.fut.push(snap(it));restore(it,it.hist.pop());S.crop=null;changed(it,true)}
function redo(){const it=cur();if(!it||!it.fut.length)return;it.hist.push(snap(it));restore(it,it.fut.pop());S.crop=null;changed(it,true)}
function bump(it){it.ver++;it.pvc=null;it.ph=null}
function changed(it,sync){
 bump(it);draw();thumb(it);renderTray();schedSheet();
 if(sync)syncPanel();updTop();
}

/* ---------- ছবির উপর অপারেশন (সোজা করা কাত আগে "বেক" হয়) ---------- */
function xform(fn,msg,keepMan){
 const it=cur();if(!it)return;
 const t=it.tilt,wrap=c=>c&&fn(t?tiltC(c,t):c),fnM=keepMan?(c=>c):fn;
 const nb=wrap(it.base),nc=wrap(it.cut),nm=it.man?fnM(t?tiltC(it.man,t):it.man):null;
 if(!nb)return;
 pushHist(it);it.base=nb;it.cut=nc;it.man=nm;it.tilt=0;S.crop=null;changed(it,true);
 if(msg)PG.toast(msg);
}
const rotC=dir=>c=>{const o=mk(c.height,c.width),g=o.getContext('2d');g.translate(o.width/2,o.height/2);g.rotate(dir*Math.PI/2);g.drawImage(c,-c.width/2,-c.height/2);return o};
const cropC=r=>c=>{const x=Math.round(r.x*c.width),y=Math.round(r.y*c.height),w=Math.max(8,Math.round(r.w*c.width)),h=Math.max(8,Math.round(r.h*c.height));
 const o=mk(w,h),g=o.getContext('2d');g.drawImage(c,x,y,w,h,0,0,w,h);return o};
function upscale(){
 const it=cur();if(!it)return;
 if(Math.max(it.base.width,it.base.height)*2>5200){PG.toast(T('ছবি আগে থেকেই যথেষ্ট বড়','Image is already large enough'));return}
 PG.busy(T('বড় করা হচ্ছে…','Upscaling…'));
 setTimeout(()=>{try{
  xform(c=>{const o=mk(c.width*2,c.height*2),g=o.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(c,0,0,o.width,o.height);sharpenCanvas(o,.6);return o},T('২× বড় করা হয়েছে','Upscaled 2×'),true);
 }catch(e){console.error(e);PG.toast(T('কাজটি হয়নি','Failed'))}finally{PG.busy()}},30);
}

/* ---------- AI ব্যাকগ্রাউন্ড রিমুভ (@imgly/background-removal) ---------- */
let aiLib=null;
const aiLoad=()=>aiLib||(aiLib=import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm'));
async function runAI(it){
 const st=$('#aist');st.textContent=T('লোড হচ্ছে… প্রথমবার মডেল নামবে, একটু সময় লাগবে।','Loading… the model downloads the first time, please wait.');
 try{
  const lib=await aiLoad(),rb=lib.removeBackground||lib.default;
  const blob=await PG.blob(it.base,'image/png');
  const prog=(key,c,t)=>{if(t)st.textContent=T('মডেল/প্রসেসিং: ','Model / processing: ')+Math.round(c/t*100)+'%'};
  let out;
  if(S.hq){try{out=await rb(blob,{model:'isnet',progress:prog})}catch(e){console.warn('hq model failed',e);out=await rb(blob,{progress:prog})}}
  else out=await rb(blob,{progress:prog});
  const bm=await createImageBitmap(out),c=mk(it.base.width,it.base.height);
  c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
  pushHist(it);it.cut=c;it.rm.mode='ai';changed(it,true);
  st.textContent=T('হয়েছে ✓ — বাকি দাগ থাকলে নিচের ব্রাশ দিয়ে মুছুন।','Done ✓ — use the brush below to fix any leftovers.');
 }catch(e){
  console.error(e);
  st.textContent=T('AI মোড চালু হয়নি (ইন্টারনেট লাগে)। "অটো" মোড বা ব্রাশ ব্যবহার করুন।','AI mode could not start (needs internet). Use "Auto" mode or the brush.');
  it.rm.mode='none';syncPanel();
 }
}

/* ---------- প্রিভিউ ক্যানভাস, ক্রপ ফ্রেম, ব্রাশ ---------- */
const cv=$('#cv'),cg=cv.getContext('2d');
const ratio=()=>{const it=cur();return S.free?0:(S.pp.w*((it&&it.joint)||1))/S.pp.h};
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
 const pv=pvOf(it);
 if(cv.width!==pv.width||cv.height!==pv.height){cv.width=pv.width;cv.height=pv.height}
 cg.drawImage(pv,0,0);
 const W=pv.width,H=pv.height,s=W/(cv.clientWidth||W);
 if(S.tab==='crop'){
  if(!S.crop)initCrop(W,H);
  const f=S.crop,x=f.x*W,y=f.y*H,w=f.w*W,h=f.h*H;
  cg.fillStyle='rgba(15,23,42,.55)';
  cg.fillRect(0,0,W,y);cg.fillRect(0,y+h,W,H-y-h);cg.fillRect(0,y,x,h);cg.fillRect(x+w,y,W-x-w,h);
  cg.strokeStyle='#fff';cg.lineWidth=2*s;cg.strokeRect(x,y,w,h);
  cg.lineWidth=1*s;cg.strokeStyle='rgba(255,255,255,.45)';
  for(let i=1;i<3;i++){cg.beginPath();cg.moveTo(x+w*i/3,y);cg.lineTo(x+w*i/3,y+h);cg.moveTo(x,y+h*i/3);cg.lineTo(x+w,y+h*i/3);cg.stroke()}
  cg.fillStyle='#fff';const q=9*s;
  [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].forEach(p=>cg.fillRect(p[0]-q/2,p[1]-q/2,q,q));
 }
 if(S.tab==='bg'&&S.brush&&S.bp){
  const r=S.bsize/2*s;cg.beginPath();cg.arc(S.bp.x*W,S.bp.y*H,r,0,7);
  cg.lineWidth=2*s;cg.strokeStyle='#fff';cg.stroke();cg.lineWidth=1*s;cg.strokeStyle=S.brush==='erase'?'#dc2626':'#16a34a';cg.stroke();
 }
}
let drag=null,stroke=null;
function hit(e){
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
 if(S.pick){
  const b=it.base,g=b.getContext('2d',{willReadFrequently:true}),p=g.getImageData(clamp(Math.floor(nx*b.width),0,b.width-1),clamp(Math.floor(ny*b.height),0,b.height-1),1,1).data;
  pushHist(it);it.rm.ref=[p[0],p[1],p[2]];it.rm.mode='color';S.pick=false;cv.style.cursor='';changed(it,true);return;
 }
 if(S.tab==='bg'&&S.brush){
  if(it.tilt)xform(c=>c);
  pushHist(it);stroke={last:null};cv.setPointerCapture(e.pointerId);paint(it,nx,ny);e.preventDefault();return;
 }
 if(S.tab!=='crop')return;
 const m=hit(e);if(!m)return;
 cv.setPointerCapture(e.pointerId);
 drag={m,nx,ny,f:{...S.crop}};e.preventDefault();
});
cv.addEventListener('pointermove',e=>{
 const r=cv.getBoundingClientRect(),nx=clamp((e.clientX-r.left)/r.width,0,1),ny=clamp((e.clientY-r.top)/r.height,0,1);
 if(S.tab==='bg'&&S.brush){
  S.bp={x:nx,y:ny};
  if(stroke){const it=cur();if(it)paint(it,nx,ny)}else schedDraw();
  return;
 }
 if(!drag){
  if(S.tab==='crop'&&!S.pick){const m=hit(e);cv.style.cursor=!m?'default':m==='move'?'move':(m==='nw'||m==='se')?'nwse-resize':'nesw-resize'}
  return;
 }
 const f0=drag.f,W=cv.width,H=cv.height;
 if(drag.m==='move'){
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
 if(stroke){stroke=null;const it=cur();if(it){thumb(it);renderTray();schedSheet();updTop()}}
};
cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
cv.addEventListener('pointerleave',()=>{if(S.bp){S.bp=null;schedDraw()}});

/* ---------- ছবির ট্রে (এডিটর) ---------- */
function thumb(it){it.th=render(it,120)}
function renderTray(){
 const box=$('#tray');box.innerHTML='';
 S.items.forEach((it,i)=>{
  if(!it.th)thumb(it);
  const d=document.createElement('div');d.className='ps-ti'+(i===S.cur?' on':'');
  const cvs=document.createElement('canvas');cvs.width=it.th.width;cvs.height=it.th.height;cvs.getContext('2d').drawImage(it.th,0,0);
  d.appendChild(cvs);
  const nm=document.createElement('div');nm.className='nm';nm.textContent=it.name+(it.joint?' ×'+it.joint:'');d.appendChild(nm);
  if(!it.joint){
   const lb=document.createElement('label');lb.className='jk';lb.onclick=e=>e.stopPropagation();
   const ck=document.createElement('input');ck.type='checkbox';ck.checked=!!it.sel;ck.onchange=()=>{it.sel=ck.checked;updJoint()};
   lb.appendChild(ck);lb.appendChild(document.createTextNode(' '+T('যৌথ','Joint')));d.appendChild(lb);
  }
  const x=document.createElement('button');x.type='button';x.className='rm';x.textContent='✕';x.setAttribute('aria-label','remove');
  x.onclick=e=>{e.stopPropagation();removeItem(i)};d.appendChild(x);
  d.onclick=()=>{if(i!==S.cur){S.cur=i;S.crop=null;syncPanel();draw();renderTray();updTop()}};
  box.appendChild(d);
 });
 updJoint();
}
function removeItem(i){
 if(i<0)return;
 S.items.splice(i,1);if(i<S.cur)S.cur--;S.cur=Math.max(0,Math.min(S.cur,S.items.length-1));S.crop=null;
 if(!S.items.length){$('#work').classList.add('hidden');$('#drop').classList.remove('hidden');document.documentElement.classList.remove('ps-app');if(location.hash==='#print')leavePrint();return}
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
  const w=Math.round(S.pp.w/IN*DPI),h=Math.round(S.pp.h/IN*DPI),c=mk(w*sel.length,h),g=c.getContext('2d');
  sel.forEach((it,i)=>{g.drawImage(coverInto(render(it,Math.max(w,h)*2),w,h),i*w,0)});
  const it=newItem(T('যৌথ','joint'),c);it.joint=sel.length;it.pp=4;it.st=0;
  S.items.forEach(x=>x.sel=false);S.items.push(it);S.cur=S.items.length-1;S.crop=null;
  syncPanel();draw();renderTray();updTop();schedSheet();if(S.view)renderPvList();
  PG.toast(T('যৌথ ছবি তৈরি হয়েছে','Joint photo created'));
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
  pp:5,st:4,joint:0,sel:false,hist:[],fut:[],ver:0,pvc:null,ph:null,th:null};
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
  if(!keep){S.cur=first;S.crop=null}
  document.documentElement.classList.add('ps-app');
  $('#drop').classList.add('hidden');$('#work').classList.remove('hidden');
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
   +'<div class="ps-two"><button type="button" class="btn" data-ph="copy">🔗 '+T('লিংক কপি','Copy link')+'</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(msg)+'">WhatsApp</a></div>'
   +'<div class="ps-ok">'+(phOn()?'📱 '+T('ফোন যুক্ত · পাওয়া ছবি: ','Phone connected · photos received: ')+bnum(ph.n):T('ফোনের জন্য অপেক্ষা করা হচ্ছে…','Waiting for phone…'))+'</div>'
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
$('#goPh').onclick=openPh;$('#goPh0').onclick=openPh;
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
function syncPanel(){
 const it=cur();if(!it)return;
 const set=(id,v)=>{const e=$(id);if(e)e.value=v};
 set('#tol',it.rm.tol);set('#shr',it.rm.shrink);set('#cln',it.rm.clean);set('#tilt',it.tilt);
 set('#br',it.adj.br);set('#co',it.adj.co);set('#sa',it.adj.sa);set('#sh',it.adj.sh);
 $$('#modes button').forEach(b=>b.classList.toggle('on',b.dataset.m===it.rm.mode));
 $('#colorOpts').classList.toggle('hidden',it.rm.mode!=='color');
 $('#refOpts').classList.toggle('hidden',it.rm.mode==='none');
 $('#airun').classList.toggle('hidden',it.rm.mode!=='ai');
 $$('#sw button').forEach(b=>b.classList.toggle('on',b.dataset.c===it.bg));
 $('#bgc').value=it.bg;
 vals();
}
function vals(){['tol','shr','cln','tilt','br','co','sa','sh'].forEach(k=>{const e=$('#'+k),o=$('#v'+k);if(e&&o)o.textContent=e.value})}
function updTop(){const it=cur();$('#un').disabled=!it||!it.hist.length;$('#re').disabled=!it||!it.fut.length}

/* ---------- টুল ট্যাব ---------- */
$$('.ps-tabs button').forEach(b=>b.onclick=()=>{
 S.tab=b.dataset.tab;S.pick=false;cv.style.cursor='';
 $$('.ps-tabs button').forEach(x=>x.classList.toggle('on',x===b));
 $$('.ps-pane').forEach(p=>p.classList.toggle('hidden',p.dataset.pane!==S.tab));
 brushUI();draw();
});
$('#free').onchange=e=>{S.free=e.target.checked;S.crop=null;draw()};
$('#cr').onclick=()=>{S.crop=null;draw()};
$('#ca').onclick=()=>{if(!S.crop)return;xform(cropC({...S.crop}),T('ক্রপ হয়েছে','Cropped'))};
$('#rl').onclick=()=>xform(rotC(-1));
$('#rr').onclick=()=>xform(rotC(1));
$('#un').onclick=undo;$('#re').onclick=redo;
$('#upx').onclick=upscale;
function slider(id,set,after){
 const el=$(id);let held=false;
 el.addEventListener('input',()=>{const it=cur();if(!it)return;if(!held){pushHist(it);held=true}set(it,+el.value);vals();bump(it);if(after)after(it);draw();schedSheet()});
 el.addEventListener('change',()=>{held=false;const it=cur();if(it){thumb(it);renderTray();updTop()}});
}
/* সোজা করা */
slider('#tilt',(it,v)=>{it.tilt=v});
$('#tiltr').onclick=()=>{const it=cur();if(!it||!it.tilt)return;pushHist(it);it.tilt=0;changed(it,true)};
/* ব্যাকগ্রাউন্ড মুছুন */
$$('#modes button').forEach(b=>b.onclick=()=>{
 const it=cur();if(!it)return;const m=b.dataset.m;
 if(m==='ai'&&!it.cut){runAI(it);return}
 if(it.rm.mode===m)return;
 pushHist(it);it.rm.mode=m;changed(it,true);
});
$('#airun').onclick=()=>{const it=cur();if(it)runAI(it)};
$('#hq').onchange=e=>{S.hq=e.target.checked};
const modeSync=it=>{$$('#modes button').forEach(b=>b.classList.toggle('on',b.dataset.m===it.rm.mode));$('#colorOpts').classList.toggle('hidden',it.rm.mode!=='color');$('#refOpts').classList.toggle('hidden',it.rm.mode==='none')};
slider('#tol',(it,v)=>{it.rm.tol=v;if(it.rm.mode==='none')it.rm.mode='color'},modeSync);
slider('#shr',(it,v)=>{it.rm.shrink=v});
slider('#cln',(it,v)=>{it.rm.clean=v});
$('#pick').onclick=()=>{S.pick=true;S.brush=null;brushUI();cv.style.cursor='crosshair';PG.toast(T('ছবির ব্যাকগ্রাউন্ডে ক্লিক করুন','Click on the background of the photo'))};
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
  syncSize(type);S.crop=null;S.items.forEach(i=>{i.ph=null});draw();schedSheet();
 };
 sel.onchange=apply;we.onchange=apply;he.onchange=apply;
}
function syncSize(type){
 sizeCtls[type].forEach(c=>{
  c.sel.value=S[type].key;c.cust.classList.toggle('hidden',S[type].key!=='custom');
  if(S[type].key==='custom'){c.we.value=+S[type].w.toFixed(1);c.he.value=+S[type].h.toFixed(1)}
 });
}
sizeCtl('pp',$('#size'),$('#cust'),$('#cw'),$('#chh'));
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
  const c=document.createElement('canvas');c.width=it.th.width;c.height=it.th.height;c.getContext('2d').drawImage(it.th,0,0);row.appendChild(c);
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
  const x=document.createElement('button');x.type='button';x.className='rm';x.textContent='✕';x.onclick=()=>removeItem(S.items.indexOf(it));row.appendChild(x);
  box.appendChild(row);
 });
}

/* লেআউট: সারি ধরে সাজানো, পাসপোর্ট ও স্ট্যাম্প একসাথে */
function layout(){
 const pp=PAPERS.find(p=>p[0]===S.paper),pw=S.land?pp[4]:pp[3],ph=S.land?pp[3]:pp[4];
 const g=S.gap,ml=S.ml,mt=S.mt,uw=pw-2*ml,uh=ph-2*mt;
 const L={pw,ph,g,ml,mt,pages:[],total:0,np:0,ns:0,warn:false};
 const groups=[],mkg=(it,type)=>{const n=it[type];if(n>0)groups.push({it,type,n})};
 if(S.rowPer)S.items.forEach(it=>{mkg(it,'pp');mkg(it,'st')});
 else{S.items.forEach(it=>mkg(it,'pp'));S.items.forEach(it=>mkg(it,'st'))}
 const rows=[];let row=null,last=null;
 groups.forEach(gr=>{
  const rot=gr.type==='pp'?S.rotP:S.rotS,sz=S[gr.type],bw=sz.w*(gr.it.joint||1),bh=sz.h,cw=rot?bh:bw,ch=rot?bw:bh;
  if(cw>uw+.01||ch>uh+.01)L.warn=true;
  if(row&&(S.rowPer||(last&&last.type!==gr.type))){rows.push(row);row=null}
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
 let page=null,y=0;
 const pages=[];
 rows.forEach(r=>{
  if(!page||(y+r.h>uh+.01&&page.rows.length)){page={rows:[],cells:[]};pages.push(page);y=0}
  const x0=S.center?ml+(uw-r.w)/2:ml;let x=x0;
  const pr={y,h:r.h,x1:x0,x2:x0+r.w,cells:[]};
  r.cells.forEach(c=>{const pc={...c,x,y:0};pr.cells.push(pc);page.cells.push(pc);x+=c.w+g});
  page.rows.push(pr);y+=r.h+g;
 });
 pages.forEach(p=>{
  const lr=p.rows[p.rows.length-1],bh=lr?lr.y+lr.h:0,y0=S.center?mt+(uh-bh)/2:mt;
  p.rows.forEach(r=>{r.y+=y0;r.cells.forEach(c=>{c.y=r.y})});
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
 const sz=S[type],n=it.joint||1,w=Math.round(sz.w*n/IN*DPI),h=Math.round(sz.h/IN*DPI),key=type+'|'+w+'x'+h;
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
}
const ST_IDS=['land','marks','border','center','rowPer','rotP','rotS'];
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

PG.ps={keyMask,layout,S,render};
showView();
})();
