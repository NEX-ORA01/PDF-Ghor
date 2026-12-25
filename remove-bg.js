/* Remove BG tool. AI part is copied from photo-studio.js (MODNet / BiRefNet_lite). */
(()=>{'use strict';
const $=PG.$,T=PG.t;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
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

let cut=null,base=null,name='photo',bg='',busy=false;
const out=$('#out'),st=$('#st');
function paint(){
 if(!base)return;const src=cut||base;out.width=src.width;out.height=src.height;const g=out.getContext('2d');
 g.clearRect(0,0,out.width,out.height);
 if(cut&&bg){g.fillStyle=bg;g.fillRect(0,0,out.width,out.height)}
 g.drawImage(src,0,0);
}
async function load(files){
 const f=[...files].find(x=>/^image\//.test(x.type));
 if(!f){PG.toast(T('একটি ছবি বাছাই করুন','Choose an image'));return}
 if(busy)return;
 let bmp;try{bmp=await createImageBitmap(f,{imageOrientation:'from-image'})}catch(e){PG.toast(T('ছবিটি খোলা যায়নি','Could not open this image'));return}
 const k=Math.min(1,4000/Math.max(bmp.width,bmp.height));
 base=mk(bmp.width*k,bmp.height*k);base.getContext('2d').drawImage(bmp,0,0,base.width,base.height);
 name=f.name.replace(/\.[^.]+$/,'')||'photo';cut=null;busy=true;
 $('#drop').classList.add('hidden');$('#work').classList.remove('hidden');$('#dl').disabled=true;$('#again').disabled=true;
 const o=$('#orig');o.width=base.width;o.height=base.height;o.getContext('2d').drawImage(base,0,0);paint();
 st.textContent=T('কাজ চলছে… প্রথমবার মডেল নামবে, একটু সময় লাগবে।','Working… the model downloads the first time, please wait.');
 try{
  cut=await aiCut({base},(k2,c,t)=>{if(t)st.textContent=T('মডেল নামছে: ','Downloading model: ')+Math.round(c/t*100)+'%'});
  st.textContent=T('হয়েছে ✓ নিচে রং বাছাই করে ডাউনলোড করুন।','Done ✓ Pick a background and download.');$('#dl').disabled=false;paint();
 }catch(e){console.error(e);st.textContent=T('ব্যাকগ্রাউন্ড মোছা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন, অথবা ফটো স্টুডিও ব্যবহার করুন।','Could not remove the background. Check your internet and try again, or use Photo Studio.')}
 finally{busy=false;$('#again').disabled=false}
}
PG.drop($('#drop'),$('#inp'),load);
$('#again').onclick=()=>{base=cut=null;$('#inp').value='';$('#work').classList.add('hidden');$('#drop').classList.remove('hidden')};
const mark=el=>document.querySelectorAll('.sw').forEach(x=>x.classList.toggle('on',x===el));
document.querySelectorAll('[data-bg]').forEach(b=>b.onclick=()=>{bg=b.dataset.bg;mark(b);paint()});
document.addEventListener('paste',e=>{const f=[...((e.clipboardData||{}).files||[])];if(f.length){e.preventDefault();load(f)}});
$('#bgc').oninput=e=>{bg=e.target.value;mark(e.target);paint()};
$('#dl').onclick=()=>out.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name+'-no-bg.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},'image/png');
PG.title={bn:'Remove BG — ছবির ব্যাকগ্রাউন্ড রিমুভ ফ্রি | PDF ঘর',en:'Remove BG — Free Image Background Remover Online | PDF Ghor'};
})();
