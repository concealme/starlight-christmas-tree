const $=id=>document.getElementById(id);
const stage=$('stage'),sky=$('sky'),lights=$('lights'),front=$('front');
const ctx=front.getContext('2d'), back=sky.getContext('2d');
const drawCloud=particleEngine(lights), isTouch=matchMedia('(pointer:coarse)').matches;
const sr=$('state'), restore=$('restore');
const postcard=$('postcard'),photoCount=gallery.sources.length;
const toyStart=photoCount+gallery.postcards.length;
const isCard=id=>id>=photoCount&&id<toyStart;
const toys=gallery.toys.map(toy=>({...toy,started:-Infinity}));
function swing(toy){
 const u=clamp((state.t-toy.started)/1.08);
 return reduce?0:.24*Math.sin(TAU*2.5*u)*(1-u)**1.65
}
const cardRatio=(id=state.chosen)=>memory[id]?.ratio??2/3;
const hinge=$('hinge'),leaf=$('leaf'),stationary=$('stationary');
const isCamera=(id=state.chosen)=>memory[id]?.mode==='camera';
const unfolds=(id=state.chosen)=>memory[id]?.mode==='unfold';
const viewRatio=(id=state.chosen)=>id===state.chosen&&unfolds(id)?mix(cardRatio(id),memory[id].insideRatio,smooth(0,1,state.flip)):cardRatio(id);
const neutralTilt=.076, tiltGain=1.3;
let W=0,H=0,D=1,S=0,CX=0,CY=0,bottom=0,topInset=0;
const state={
  t:0,angle:0,tilt:neutralTilt,zoom:1,panX:0,panY:0,velocity:0,hold:10,morph:0,heart:false,
  scattered:false,scatter:0,
  chosen:photoCount,viewer:0,viewOpen:false,photoZoom:1,dx:0,dy:0,swipe:0,pull:0,swap:0,
  flipped:false,flip:0,
  hint:0,paused:false,flyFrom:null
};
const rand=rng(2512),memory=[], cards=[], icons=[], glows=[];
const temp=document.createElement('canvas'),tmp=temp.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const canvas2=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
const polar=(a,r)=>[Math.sin(a)*r,-Math.cos(a)*r];
function path(c,p){
 c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
}
function dot(c,x,y,r,col){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()
}
function halo(c,x,y,r,rgb,strength=1){
 const grad=c.createRadialGradient(x,y,0,x,y,r);
 for(const [p,q] of [[0,1],[.18,.57],[.43,.23],[.72,.075],[1,0]])grad.addColorStop(p,'rgba('+rgb+','+strength*q+')');
 c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r)
}
function lamp(rgb,white){
 const cv=canvas2(96,96),c=cv.getContext('2d');
 halo(c,48,48,48,rgb,.38);halo(c,48,48,20,rgb,.76);halo(c,48,48,8,white,.99);
 dot(c,48,48,2.8,'rgb('+white+')');return cv
}
glows.push(lamp('255,151,22','255,251,203'),lamp('255,71,60','255,240,211'),lamp('173,239,225','255,255,255'));
function glow(x,y,r,i=0){ctx.drawImage(glows[i],x-r,y-r,r*2,r*2)}
function glimmer(x,y,r,colour='#fff5cd'){
 ctx.save();ctx.translate(x,y);ctx.scale(r,r);ctx.fillStyle=colour;
 ctx.beginPath();ctx.moveTo(0,-1);ctx.quadraticCurveTo(.06,-.06,.76,0);ctx.quadraticCurveTo(.06,.06,0,1);
 ctx.quadraticCurveTo(-.06,.06,-.76,0);ctx.quadraticCurveTo(-.06,-.06,0,-1);ctx.fill();ctx.restore()
}
function backdrop(){
 const c=back, r=rng(445);
 c.setTransform(D,0,0,D,0,0);
 const g=c.createRadialGradient(CX,CY,0,CX,CY,Math.max(W*.65,H*.68));
 g.addColorStop(0,'#08271f');g.addColorStop(.36,'#041e16');g.addColorStop(.74,'#001510');g.addColorStop(1,'#010b0a');
 c.fillStyle=g;c.fillRect(0,0,W,H);
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<55;i++){
   const x=r()*W,y=r()*H;
   halo(c,x,y,S*(.08+.38*r()),i%4?'15,62,47':'79,80,32',.014+.044*r());
 }
 halo(c,CX,CY+S*.39,S*.53,'9,54,39',.48);
 for(let j=0;j<Math.min(2400,W*H/420);j++){
   const x=r()*W,y=r()*H,a=r();
   dot(c,x,y,.19+r()*.52,'rgba(255,237,184,'+(.09+.5*a*a)+')');
 }
 for(let j=0;j<68;j++){
  const x=r()*W,y=r()*H,s=S*(.002+.026*r()**3);
  halo(c,x,y,s,j%3?'255,196,91':'127,248,203',.05+.22*r());
 }
 c.restore()
}
function resize(){
 W=stage.clientWidth;H=stage.clientHeight;
 const safe=getComputedStyle($('safe'));topInset=parseFloat(safe.paddingTop)||0;bottom=parseFloat(safe.paddingBottom)||0;
 const h=H-topInset-bottom;
 D=Math.min(window.devicePixelRatio||1,2.5,Math.sqrt(4400000/(W*H)));
 S=Math.min(h*.665,W*1.292);CX=W*.5;CY=topInset+h*.456;placeEnvelope();
 for(const a of [sky,lights,front]){a.width=Math.round(W*D);a.height=Math.round(H*D)}
 temp.width=Math.max(64,Math.floor(W/13));temp.height=Math.max(80,Math.floor(H/13));
 ctx.setTransform(D,0,0,D,0,0); backdrop()
}
function ornament(red){
 const a=canvas2(96,108),c=a.getContext('2d');
 const g=c.createRadialGradient(34,39,3,48,58,46);
 const colors=red?['#ffb995','#fa4332','#ce1812','#720909','#370908','#a32415']:['#fffcd1','#ffe697','#df9925','#aa530c','#602907','#ecae42'];
 [0,.13,.33,.65,.89,1].forEach((v,i)=>g.addColorStop(v,colors[i]));
 c.strokeStyle='#c28f41';c.lineWidth=3;c.beginPath();c.arc(48,9,7,0,TAU);c.stroke();
 c.fillStyle='#e5ac55';c.fillRect(38,9,20,13);
 dot(c,48,59,45,g);dot(c,31,34,5,'#fff9cf');
 c.beginPath();c.ellipse(48,59,39,38,-.42,.4,2.8);c.strokeStyle='rgba(255,217,109,.51)';c.stroke();
 halo(c,59,94,14,'255,194,82',.62);return a
}
const baubles=[ornament(false),ornament(true)],balls=[];
for(let j=0;j<7;j++){
 const q=5+j*2;
 for(let i=0;i<q;i++){
   const t=.14+j*.126+rand()*.056;
   balls.push({t,a:(i+.48*rand())/q*TAU+j*1.27,r:.013+(.292+.033*rand())*t,size:(.015+.023*rand())*(.75+.42*t),red:rand()>.55?1:0})
 }
}
const dust=Array.from({length:1150},()=>[rand()*TAU,.296+(rand()+rand())*.040,rand(),rand()]);
const snow=Array.from({length:250},()=>[rand(),rand(),rand(),rand()*TAU,rand()]);
const twinkles=Array.from({length:205},()=>[rand(),rand(),rand(),rand()*TAU]);
const strandAngle=t=>(t-.175)*TAU/.199;
const strandR=t=>.018+.312*t+.004*Math.sin(t*43);
// Keep all four keepsakes visible on the first turn.
function arrangeMemories(){
 function shuffle(ids){
  for(let i=ids.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [ids[i],ids[j]]=[ids[j],ids[i]]
  }
  return ids
 }
 const photos=shuffle(gallery.slots.map((_,i)=>i));
 const cardId=name=>photoCount+gallery.postcards.findIndex(entry=>entry.id===name);
 const keepsakes=shuffle([toyStart,toyStart+1,cardId('capture'),cardId('contax')]);
 const letters=shuffle(gallery.postcards.map((_,i)=>photoCount+i).filter(id=>!keepsakes.includes(id)));
 // A short ornament leaves clearance above the first pair of photos.
 const top=keepsakes.splice(keepsakes.findIndex(id=>id===toyStart+1||id===cardId('contax')),1)[0];
 const front=[top], other=shuffle([photos.pop(),photos.pop(),letters.pop()]);
 for(const id of keepsakes)front.push(...shuffle([id,other.pop()]));
 const rear=[photos.pop()];
 while(photos.length)rear.push(...shuffle([photos.pop(),letters.pop()]));
 const result=[];
 for(const [face,ids] of [front,rear].entries()){
  const sign=Math.random()<.5?1:-1;
  const stagger=.062+Math.random()*.026;
  const jitter=amount=>(Math.random()-.5)*amount;
  // Shift the lower branches across the cone without stacking adjacent rows.
  const slots=[
   [face?.178:.205, -.18],
   [.342,-.83],[.342+stagger,.72],
   [.545,-.52],[.545+stagger,.84],
   [.757,-.88],[.757+stagger,.46]
  ];
  ids.forEach((id,i)=>{
   const [level,offset]=slots[i];
   const t=level+jitter(.018),a=face*Math.PI+sign*(offset+jitter(.19));
   const turn=(t-.175)/.199-a/TAU;
   const anchor=i===0?.175:.175+(Math.floor(turn)+a/TAU)*.199;
   result[id]={...gallery.postcards[id-photoCount]?.peg,id,t,a,
    r:strandR(t)+.024+jitter(.014),anchor,lean:jitter(.32)}
  })
 }
 return result
}
const pegs=arrangeMemories();
function camera(){
 const s=state,m=s.morph,h=smooth(0,1,m),size=S*mix(s.zoom,1,h);
 const tilt=s.tilt*(1-h);
 const scatter=smooth(0,1,s.scatter),spread=Math.min(1.22,W*.459/S);
 return {dpr:D,w:W,h:H,x:CX+s.panX*(1-h),y:CY+s.panY*(1-h),angle:s.angle,seconds:s.t,
  size,tilt,ct:Math.cos(tilt),st:Math.sin(tilt),morph:m,scatter,spread,opening:reduce?1:clamp((s.t-.24)/2.31)}
}
function project(v,a,r,t,width=r){
 const u=a+v.angle, z=Math.cos(u)*r,y=t-.5;
 const k=3.5/(3.5-z*v.ct+y*v.st);
 return {x:v.x+Math.sin(u)*width*v.size*k,y:v.y+(y*v.ct+z*v.st)*v.size*k,z,k,face:Math.cos(u)}
}
// Walk a ray through the same tilted cone used for the particle and decoration passes.
function onTree(x,y){
 const v=camera(),u=(x-v.x)/v.size,w=(y-v.y)/v.size;
 if(v.opening<.25||Math.abs(u)>.39||Math.abs(w)>.69)return false;
 for(let i=0;i<=64;i++){
  const z=i/50-.64,k=1-z/3.5,localY=w*k*v.ct-z*v.st+.5;
  if(localY<0||localY>Math.min(1,v.opening*1.16))continue;
  if(Math.hypot(u*k,w*k*v.st+z*v.ct)<.021+.308*localY)return true
 }
 return false
}
function drawGround(v){
 const c=ctx, a=smooth(.67,1,v.opening)*(1-smooth(.05,.44,v.morph));
 if(a<=0)return;
 const base=.996,near=project(v,-v.angle,.339,base),far=project(v,Math.PI-v.angle,.339,base);
 c.save();c.translate(v.x,(near.y+far.y)/2);
 c.scale(v.size,Math.max(.038*v.size,Math.abs(near.y-far.y)/.678));
 c.globalAlpha=a*.72;halo(c,0,0,.49,'208,147,43',.24);
 c.restore();c.save();
 for(let i=0;i<2;i++){
  c.beginPath();
  for(let j=0;j<=96;j++){
   const pt=project(v,j*TAU/96,.339-i*.021,base);
   c.lineTo(pt.x,pt.y)
  }
  c.closePath();c.globalAlpha=a*.8;c.lineWidth=Math.max(.6,v.size*.00175);
  c.strokeStyle=i?'#b9823470':'#ffbf67b8';c.stroke();
 }
 c.globalCompositeOperation='lighter';
 for(const [p,r,b,f] of dust){
   const pt=project(v,p+v.seconds*.071,r,base+.012*(b-.5));
   const width=(.00096+b*.00225)*v.size*pt.k;
   c.globalAlpha=a*(.55+.4*Math.sin(f*78+v.seconds*2))*(.89+.11*pt.face);
   c.fillStyle=b>.75?'#fff3ad':'#ecaa4c';
   c.fillRect(pt.x-width/2,pt.y-width/2,width,width)
 }
 c.restore()
}
function atmosphere(v){
 const c=ctx, t=v.seconds;
 c.save();c.globalCompositeOperation='lighter';
 for(const [x,y,q,p] of twinkles){
  const bright=Math.pow(Math.max(0,Math.sin(t*(.43+q*.61)+p)),6);
  c.globalAlpha=.09+bright*.62;
  glow(W*x,H*y,2+q*q*S*.015,q<.5?2:0);
  if(q>.9&&bright>.5)glimmer(W*x,H*y,bright*.008*S)
 }
 for(let i=0;i<Math.min(snow.length,Math.max(85,W*H/3700));i++){
  const [x,y,f,p,k]=snow[i];
  const px=((x*W+Math.sin(p+t*.5)*S*.026+t*(k-.5)*9+3*W)%(W+50)+W+50)%(W+50)-25;
  const py=((y*(H+54)+t*(.011+f*f*.034)*H)%(H+54))-27;
  const d=Math.abs(px-CX)/S;
  c.globalAlpha=(.17+.54*k)*(.38+.62*smooth(.08,.38,d));
  const r=.38+f*f*S*.0024;
  if(f>.88)halo(c,px,py,r*3.3,'221,249,255',.69);
  else dot(c,px,py,r,'#fffbea');
 }
 c.restore()
}
function garland(v){
 const c=ctx,t=v.seconds,size=v.size, alpha=1-smooth(.03,.49,v.morph);
 if(!alpha)return;
 c.save();
 const d=v.scatter;
 for(const [i,b] of balls.entries()){
  // Fade the same evenly spaced ornaments on every turn, keeping the intact tree unchanged.
  const opacity=Math.round((i+1)*.3)>Math.round(i*.3)?1-d:1;
  if(!opacity)continue;
  const radius=.34+.62*(i*.618%1);
  const p=project(v,b.a+d*(Math.sin(i*7)*.94+.12*Math.sin(t*.63+i)),mix(b.r,radius*.4,d),
    b.t+.026*d*Math.sin(i*8+t),mix(b.r,v.spread*radius,d));
  if(p.face<0||b.t>v.opening*1.2)continue;
  c.globalAlpha=opacity*smooth(0,.22,p.face)*alpha*smooth(b.t-.05,b.t+.01,v.opening*1.2);
  const w=b.size*size*p.k*(1+d*(p.face*.58-.26));
  c.drawImage(baubles[b.red],p.x-w*.5,p.y-w*.58,w,w*1.125)
 }
 if(d>.001){
  const count=Math.round(167*scatterDensity);
  for(let j=0;j<count;j++){
   const f=.056+.902*j/count,r=strandR(f),radius=.16+.82*(j*.75488%1);
   const p=project(v,strandAngle(f)+d*(2.5*Math.sin(j*7)+.036*t),mix(r,.4*radius,d),
      f+d*.066*Math.sin(j*21+t*.5),mix(r,v.spread*radius,d));
   c.globalAlpha=d*alpha*(.64+.31*Math.cos(t*2+j))*(.73+p.face*.27);
   glow(p.x,p.y,size*(.016+.009*p.face));
   if(j%14===0)glimmer(p.x,p.y,size*.01)
  }
 }
 if(d>=1){c.restore();return}
 const end=Math.min(.958,v.opening*1.16);
 let prev;
 for(let j=0;j<=500;j++){
  const f=.056+.902*j/500;if(f>end)break;
  const p=project(v,strandAngle(f),strandR(f),f);
  const face=smooth(-.29,.26,p.face)*(1-d);
  if(prev&&face>0){
   c.globalAlpha=face*alpha;
   c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(p.x,p.y);
   c.lineWidth=Math.max(.65,size*.0021);c.strokeStyle='#f1b657';c.stroke();
   if(j%3===0){
    const brightness=.5+.5*Math.cos(j*.74+t*2.7), wave=Math.pow(.5+.5*Math.cos(j*.042+t*1.65),7);
    const b=(.017+brightness*.017+wave*.022)*size;
    c.globalAlpha=alpha*face*(.72+.28*brightness);glow(p.x,p.y,b);
    dot(c,p.x,p.y,size*(.0017+.0018*brightness),'#fff6b4');
    if((j%21===0||wave>.89)&&brightness>.72)glimmer(p.x,p.y,size*(.005+wave*.013))
   }
  }
  prev=p;
 }
 if(prev&&end<.958){c.globalAlpha=alpha;glow(prev.x,prev.y,.084*size);glimmer(prev.x,prev.y,.03*size)}
 c.restore()
}
function star(v){
 const c=ctx, t=v.seconds, p=project(v,0,0,-.038);
 const k=reduce?1:smooth(0,.58,t);
 const pulse=.5+.5*Math.cos(t*2.3), flare=Math.sin(v.morph*Math.PI);
 const R=.055*v.size*(1+.022*pulse+.14*flare)*k;
 const y=p.y+v.size*.016*v.morph;
 icons.push({id:'star',x:p.x,y,w:Math.max(54,R*2.37),h:Math.max(54,R*2.37)});
 if(R<=0)return;
 c.save();c.translate(p.x,y);
 c.globalCompositeOperation='lighter';
 const cue=v.scatter*(1-v.morph)*(reduce?.75:.48+.52*pulse);
 halo(c,0,0,R*(3.45+flare*2+1.08*cue),'244,146,24',.46+.13*pulse+.23*cue);
 glow(0,0,R*(1.99+.48*cue));
 c.globalAlpha=.11+pulse*.07;glimmer(0,0,R*1.56,'#ffda84');
 c.globalAlpha=1;c.globalCompositeOperation='source-over';c.scale(R*(.97+.03*Math.cos(t*1.8)),R);
 const pts=Array.from({length:10},(_,i)=>polar(i*Math.PI/5,i%2?.452:1));
 for(let i=0;i<10;i++){
  const [x,y]=pts[i],[xx,yy]=pts[(i+1)%10], lum=Math.sin(t*1.71+i*1.2);
  const g=c.createLinearGradient(0,0,x+xx,y+yy);
  g.addColorStop(0,i%2?'#fffacc':'#ffdd82');
  g.addColorStop(.61,'hsl('+(39+lum*6)+',95%,'+((i%2?69:48)+lum*11)+'%)');
  g.addColorStop(1,'#fff2ba');
  path(c,[[0,0],[x,y],[xx,yy]]);c.fillStyle=g;c.fill();c.lineWidth=.012;c.strokeStyle='#fff2a4';c.stroke()
 }
 path(c,pts);c.strokeStyle='#fff9c7';c.lineWidth=.029;c.stroke();
 c.globalCompositeOperation='lighter';glow(-.31,-.26,.55);
 glimmer(-.31,-.26,.33+.24*pulse);c.restore()
}
function heartDust(v){
 const c=ctx,a=smooth(.46,.99,v.morph);
 if(!a)return;
 const beat=1+.026*Math.max(0,Math.sin(v.seconds*3.45))**4+.009*Math.sin(v.seconds*3.45);
 c.save();c.translate(v.x,v.y);c.globalCompositeOperation='lighter';
 c.globalAlpha=a*.62;halo(c,0,0,v.size*.46,'217,28,29',.49);
 for(let j=0;j<dust.length;j+=2){
  const [theta,r,b,f]=dust[j],d=theta+.022*v.seconds;
  const q=v.size*beat*(1+(r-.336)*(b<.25?3.7:1.18));
  const x=q*.306*Math.sin(d)**3;
  const y=q*(.015-.0185*(13*Math.cos(d)-5*Math.cos(2*d)-2*Math.cos(3*d)-Math.cos(4*d)+2.5));
  const hot=(.5+.5*Math.sin(f*112+v.seconds*(2+b)))**3;
  c.globalAlpha=a*(.16+.83*hot);
  glow(x,y,(.003+.021*hot)*q,b>.38?1:0);
  if(hot>.9&&j%10===0)glimmer(x,y,q*.018)
 }
 c.restore()
}
function imageOf(src){
 return new Promise((ok,fail)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=fail;im.src=src})
}
// Lift dark tones once at load time. The curve rolls off toward white.
function litFace(img,gain){
 if(!gain)return img;
 const layer=canvas2(img.width,img.height),c=layer.getContext('2d');
 c.drawImage(img,0,0);
 const pixels=c.getImageData(0,0,img.width,img.height),p=pixels.data;
 const curve=Uint8ClampedArray.from({length:256},(_,i)=>255*gain*i/(255+(gain-1)*i));
 for(let i=0;i<p.length;i+=4){
  p[i]=curve[p[i]];p[i+1]=curve[p[i+1]];p[i+2]=curve[p[i+2]]
 }
 c.putImageData(pixels,0,0);
 return layer
}
async function loadPhotos(){
 await Promise.all(toys.map(async toy=>{toy.img=await imageOf(toy.src)}));
 for(let i=0;i<photoCount;i++){
  const slot=gallery.slots[i],src=await imageOf(gallery.sources[i]),frame=gallery.framing[slot]||{};
  const w=src.width,h=src.height,side=Math.round(Math.min(w,h)*(frame.size??1));
  const img=canvas2(side,side),photo=img.getContext('2d');
  photo.translate(side/2,side/2);
  photo.rotate(-(frame.angle||0));
  photo.drawImage(src,-clamp(w*(frame.cx??.5),side/2,w-side/2),-clamp(h*(frame.cy??.5),side/2,h-side/2));
  const x=0,y=0;
  const crop={img,x,y,side};
  const cv=canvas2(440,578), c=cv.getContext('2d');
  c.translate(20,60);c.fillStyle='#f9f1de';c.fillRect(0,0,400,489);
  const g=c.createLinearGradient(0,0,350,360);
  g.addColorStop(0,'#fffef4');g.addColorStop(.48,'#f4ebd8');g.addColorStop(1,'#e6d2b0');
  c.fillStyle=g;c.fillRect(0,0,400,489);
  c.fillStyle='#8b6c4344';for(let j=0;j<7000;j++)c.fillRect(rand()*400,rand()*489,1,1);
  c.drawImage(img,x,y,side,side,23,23,354,354);
  c.fillStyle='#462c1b';c.font='italic 48px "Snell Roundhand","Apple Chancery",Georgia,serif';c.textAlign='center';c.fillText(String(slot+1).padStart(2,'0'),200,447,350);
  memory.push({cv,crop})
 }
 for(const entry of gallery.postcards){
  const faces=await Promise.all(entry.faces.map(async (src,i)=>litFace(await imageOf(src),entry.lightGain?.[i])));
  const [front,back=front]=faces;
  const fold=entry.mode==='unfold';
  if(!fold&&(front.width!==back.width||front.height!==back.height))throw Error(entry.id+' 卡面尺寸不一致');
  const ratio=front.height/front.width;
  const thumb=canvas2(450,Math.round(450*ratio));
  const c=thumb.getContext('2d');c.imageSmoothingQuality='high';
  c.drawImage(front,0,0,thumb.width,thumb.height);
  const fade=fold&&entry.transition==='fade';
  const layers=fold&&!fade?await Promise.all([entry.faces[1],...entry.faces].map(imageOf)):null;
  memory.push({faces,thumb,ratio,fade,autoOpen:fold&&entry.autoOpen!==false,labels:entry.labels,mode:entry.mode,crease:entry.crease??.5,layers,insideRatio:back.height/back.width})
 }
}
function drawClip(c){
 c.save();c.translate(201,7);c.rotate(.035);
 c.shadowColor='#30190688';c.shadowBlur=4;c.shadowOffsetX=3;c.shadowOffsetY=5;
 const g=c.createLinearGradient(-16,0,17,0);
 [[0,'#874916'],[.13,'#f9cf88'],[.5,'#e6a452'],[.72,'#d6923c'],[.81,'#ffdb8e'],[1,'#8e5019']].forEach(a=>g.addColorStop(...a));
 c.fillStyle=g;c.fillRect(-16,-65,32,113);c.shadowColor='transparent';
 c.strokeStyle='#744017';c.lineWidth=2;c.strokeRect(-16,-65,32,113);
 c.fillStyle='#634022';c.fillRect(-17,-13,33,9);c.fillStyle='#fbe09a';c.fillRect(-17,-12,34,3);
 c.restore()
}
function printPhoto(id,x,y,w,roll,alpha,clip=true,viewer=false){
 if(alpha<.005||!memory[id])return;
 const c=ctx;
 if(isCard(id)){
  const h=w*cardRatio(id);
  c.save();c.globalAlpha=clamp(alpha);c.translate(x,y);c.rotate(roll);
  c.shadowColor='#000a';c.shadowBlur=w*.055*D;c.shadowOffsetY=w*.032*D;
  c.drawImage(viewer?memory[id].faces[0]:memory[id].thumb,-w/2,-h/2,w,h);
  c.restore();return
 }
 c.save();c.globalAlpha=clamp(alpha);c.translate(x,y);c.rotate(roll);c.scale(w/400,w/400);
 c.translate(-200,-244.5);c.fillStyle='#010b08a6';c.fillRect(5,7,400,489);
 c.drawImage(memory[id].cv,-20,-60);
 if(viewer){
  const {img,x,y,side}=memory[id].crop,z=state.photoZoom;
  c.save();c.beginPath();c.rect(23,23,354,354);c.clip();
  const l=354*z;
  c.drawImage(img,x,y,side,side,200-l*.5+state.dx*400/w,200-l*.5+state.dy*400/w,l,l);
  c.restore();
 }
 if(clip)drawClip(c);
 c.restore()
}
function strandAnchor(v,id){
 const t=pegs[id].anchor;
 return project(v,strandAngle(t),strandR(t),t)
}
function cardHanger(v,p){
 const c=ctx,x=p.x+Math.sin(p.roll)*p.h/2,y=p.y-Math.cos(p.roll)*p.h/2;
 const anchor=strandAnchor(v,p.id);
 c.save();c.globalAlpha=p.alpha*(1-v.scatter);
 c.strokeStyle='#f7c77e';c.lineWidth=Math.max(.7,p.w*.008);
 c.beginPath();c.moveTo(anchor.x,anchor.y);c.lineTo(x,y);c.stroke();
 dot(c,anchor.x,anchor.y,p.w*.02,'#ffeaaf');glow(anchor.x,anchor.y,p.w*.15);
 c.restore()
}
function pegClip(p){
 const c=ctx,x=p.x+Math.sin(p.roll)*p.h/2,y=p.y-Math.cos(p.roll)*p.h/2;
 c.save();c.globalAlpha=p.alpha;c.translate(x,y);c.rotate(p.roll);
 c.scale(p.w/600,p.w/600);c.translate(-201,0);drawClip(c);
 c.restore()
}
function layoutPhotos(v){
 cards.length=0;
 if(v.morph<.55){
  for(const b of pegs){
   const d=v.scatter, a=b.a+d*.083*Math.sin(v.seconds*.55+b.id);
   const p=project(v,a,mix(b.r,.29,d),b.t+.024*d*Math.sin(v.seconds*.7+b.id*3),
     mix(b.r,Math.max(.26,v.spread*.78),d));
   const alpha=smooth(.375-.37*d,.520-.20*d,p.face)*smooth(.68+.16*b.t, .98+.16*b.t,v.opening*1.15)*(1-smooth(.01,.46,v.morph));
   if(alpha<.01)continue;
   const toy=toys[b.id-toyStart];
   const scale=clamp((v.opening*1.15-.68-.16*b.t)/.26),roll=toy?b.lean*.32+swing(toy):b.lean+Math.sin(v.seconds*1.6+b.id*2.1)*.028;
   const wide=isCard(b.id);
   const w=v.size*(toy?Math.min(.168,.17*toy.img.width/toy.img.height):wide?Math.min(.199,.175/cardRatio(b.id))*(b.scale??1):.117+.021*b.t)*p.k*(.73+.27*p.face)*(.75+.25*scale)*(1-.56*v.morph)*(1-.08*d);
   const h=w*(toy?toy.img.height/toy.img.width:wide?cardRatio(b.id):1.2225);
   cards.push({toy,id:b.id,x:p.x-Math.sin(roll)*h/2,y:p.y+Math.cos(roll)*h/2,w,h,roll,alpha,z:p.z})
  }
  cards.sort((a,b)=>b.z-a.z);
  // Keep neighbouring instant prints readable as they pass the edge of the tree.
  for(let i=1;i<cards.length;i++){
   const c=cards[i];
   for(let j=0;j<i;j++){
    const other=cards[j];if(other.alpha<.48)continue;
    const dist=Math.max(Math.abs(c.x-other.x)*2/(c.w+other.w),Math.abs(c.y-other.y)*2/(c.h+other.h));
    if(dist<1.04){
      const sign=c.x>other.x?1:-1;
      c.x+=sign*(1.04-dist)*c.w*.55*other.alpha;
      c.y+=Math.sign(c.y-other.y)*(1.04-dist)*c.h*.24*other.alpha;
      c.alpha*=smooth(.26,.74,dist)
    }
   }
  }
  // Leave visible cord above the camera clip even on the topmost loop.
  for(const card of cards){
   if(!isCamera(card.id))continue;
   const clipY=card.y-Math.cos(card.roll)*card.h/2;
   const gap=clipY-strandAnchor(v,card.id).y;
   card.y+=Math.max(0,card.w*.39-gap)*(1-v.scatter)
  }
  cards.reverse()
 }
 envelope.hidden=v.morph<=.54;
 if(!envelope.hidden){
  envelope.style.opacity=smooth(.54,.93,v.morph);
  envelope.disabled=v.morph<1
 }
 for(const p of cards)cardHanger(v,p);
 for(const p of cards){
  if(p.toy){
   ctx.save();ctx.globalAlpha=p.alpha;ctx.translate(p.x,p.y);ctx.rotate(p.roll);
   ctx.shadowColor='#180900a0';ctx.shadowBlur=p.w*.09;ctx.shadowOffsetY=p.w*.045;
   ctx.drawImage(p.toy.img,-p.w/2,-p.h/2,p.w,p.h);
   ctx.restore();
   continue
  }
  if(!state.viewer||p.id!==state.chosen)printPhoto(p.id,p.x,p.y,p.w,p.roll,p.alpha,false);
  pegClip(p)
 }
}
function label(txt,x,y,size,color,face='-apple-system,"PingFang SC","Microsoft YaHei",sans-serif',spacing=0){
 const c=ctx;
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font=size+'px '+face;
 if('letterSpacing' in c)c.letterSpacing=spacing+'px';
 c.fillText(txt,x,y);
 if('letterSpacing' in c)c.letterSpacing='0px'
}
function greeting(v){
 const s=state,c=ctx,h=H-bottom-topInset,t=s.t;
 const line=topInset+h*.879-(H>620?clamp(77-h*.10,0,14)*Math.max(s.morph,v.scatter):0);
 const reveal=reduce?1:smooth(1.82,2.72,t);
 if(!reveal)return;
 c.save();
 const fs=Math.min(h*.068,W*.109)*(1-.12*Math.max(s.morph,v.scatter));
 const face='"Snell Roundhand","Edwardian Script ITC","Apple Chancery","Brush Script MT","URW Chancery L",Georgia,serif';
 c.font=fs+'px '+face;
 const text='Merry Christmas', width=c.measureText(text).width;
 const fit=Math.min(1,W*.81/width);
 const fade=clamp(1-Math.max(0,s.zoom-1)*5-Math.max(0,s.panY/S)*8-Math.max(0,s.tilt-.14)*4.5,0,1);
 c.globalAlpha=reveal*mix(fade,1,s.morph)*(1-s.viewer);
 c.translate(CX,line+(1-reveal)*16);c.scale(fit,fit);
 c.shadowColor='#f8ab4180';c.shadowBlur=fs*.31;
 label(text,0,0,fs,'#ffe3a5',face);
 if(s.morph>.65){
  c.save();
  c.globalAlpha*=smooth(.65,1,s.morph);
  label('Dear You',0,(topInset+h*.74-line)/fit,fs,'#ffe3a5',face);
  c.restore()
 }
 c.shadowBlur=0;
 for(const sign of [-1,1]){
  const x=sign*(width/2+fs*.48);
  glimmer(x,-fs*.01,fs*.122,'#e5bc6c');
  glimmer(x+sign*fs*.18,-fs*.15,fs*.048,'#fff0c2')
 }
 c.restore();
 if(s.heart||s.scattered||s.morph||s.scatter)return;
 const hintY=topInset+h*.951;
 const hints=reduce?1:Math.max(1-smooth(7,8.5,s.t),1-smooth(s.hint+2,s.hint+3,s.t));
 c.save();c.globalAlpha=reveal*hints*.84*(1-s.viewer);
 const hint=(isTouch||W<600)?'滑动旋转  ·  双指缩放  ·  轻点树身散开':'拖动旋转  ·  滚轮缩放  ·  点击树身散开';
 label(hint,CX,hintY,clamp(h*.0147,10.5,14),'#d7cfad',undefined,.72);
 c.restore()
}
function smallButton(id,x,y,type){
 const c=ctx;c.save();c.translate(x,y);
 c.strokeStyle='#f8e6bd66';c.lineWidth=.9;c.fillStyle='#051d18a8';
 c.beginPath();c.arc(0,0,17,0,TAU);c.fill();c.stroke();
 c.strokeStyle='#fff1cd';c.lineCap='round';c.lineJoin='round';c.lineWidth=1.45;
 c.beginPath();
 if(type==='x'){c.moveTo(-5,-5);c.lineTo(5,5);c.moveTo(-5,5);c.lineTo(5,-5)}
 else if(type==='reset'){c.arc(0,0,7,-2.5,2.97);c.moveTo(-6,-9);c.lineTo(-6,-4);c.lineTo(-1,-4)}
 else{c.scale(type==='left'?-1:1,1);c.moveTo(-2.5,-5);c.lineTo(2.5,0);c.lineTo(-2.5,5)}
 c.stroke();c.restore();icons.push({id,x,y,w:46,h:46})
}
function viewerWidth(id=state.chosen){
 const h=H-bottom-topInset;
 return isCard(id)?Math.min(W*.88,Math.max(h*.45,h-152)/viewRatio(id),840)*(pegs[id].viewerScale??1):Math.min(W*.8,h*.54,590)
}
function viewerY(id=state.chosen){return topInset+(H-bottom-topInset)*(isCard(id)?.5:.476)}
// Keep the bottom page still relative to the crease. Change the upper texture
// edge-on so the handwriting always faces the reader.
function drawFold(x,y,w,roll,t){
 const item=memory[state.chosen],inside=t>=.5;
 const [base,cover,top]=item.layers,face=inside?top:cover;
 if(stationary.firstChild!==base)stationary.replaceChildren(base);
 if(leaf.firstChild!==face)leaf.replaceChildren(face);
 const full=w*item.insideRatio,upper=full*item.crease,closed=w*item.ratio;
 const lower=mix(closed,full-upper,t),angle=180*(t-Number(inside));
 const crease=y+viewRatio()*w/2-lower;
 hinge.hidden=false;postcard.hidden=true;
 hinge.style.width=w+'px';
 hinge.style.transform=`translate3d(${x-w/2}px,${crease}px,0) rotate(${roll}rad)`;
 hinge.style.setProperty('--fold',Math.sin(Math.PI*t));
 stationary.style.height=lower+'px';
 stationary.style.opacity=smooth(0,.1,t);
 leaf.className=inside?'':'cover';
 base.style.height=100/(1-item.crease)+'%';
 top.style.height=100/item.crease+'%';
 leaf.style.height=(inside?upper:closed)+'px';
 leaf.style.transformOrigin='50% 0';
 leaf.style.transform=`perspective(${w*6.6}px) rotateX(${angle}deg) translateY(${inside?-100:0}%)`
}
function showPostcard(x,y,w,roll){
 const s=state,turn=smooth(0,1,s.flip),reverse=turn>=.5;
 if(memory[s.chosen].fade){
  const faces=memory[s.chosen].faces,h=w*viewRatio(),style=postcard.style;
  postcard.className='letter';
  if(postcard.firstChild!==faces[0])postcard.replaceChildren(...faces);
  style.width=w+'px';style.height=h+'px';style.setProperty('--shade',0);
  style.transform='translate3d('+(x-w/2)+'px,'+(y-h/2)+'px,0) rotate('+roll+'rad)';
  faces.forEach((face,i)=>{
   const alpha=i?turn:1-turn;
   face.hidden=alpha===0;
   face.style.objectFit='contain';
   face.style.opacity=alpha;
   face.style.transform='translate('+s.dx+'px,'+s.dy+'px) scale('+s.photoZoom+')'
  });
  return
 }
 if(unfolds()&&turn>0&&turn<1)return drawFold(x,y,w,roll,turn);
 postcard.className=isCamera()?'letter camera':unfolds()?'letter':'';
 const h=w*viewRatio();
 // Switch textures edge-on. Keeping the visible half-turn within ±90° preserves the handwriting.
 const angle=(turn-Number(reverse))*180;
 const style=postcard.style;
 style.width=w+'px';style.height=h+'px';
 style.transform=`translate3d(${x-w/2}px,${y-h/2}px,0) rotate(${roll}rad) perspective(${w*2.45}px) rotateY(${angle}deg)`;
 style.setProperty('--shade',Math.sin(turn*Math.PI));
 const faces=memory[s.chosen].faces;
 if(postcard.firstChild!==faces[0])postcard.replaceChildren(...faces);
 if(isCamera()){
  const age=s.flashAt==null?Infinity:s.t-s.flashAt;
  const intensity=age>=0&&age<.48?(1-smooth(.04,.48,age))**2:0;
  style.setProperty('--flash',intensity);
  style.setProperty('--lens-transform','translate('+s.dx+'px,'+s.dy+'px) scale('+s.photoZoom+')');
 }else{
  faces[0].hidden=reverse;faces[1].hidden=!reverse
 }
 faces[Number(reverse)].style.transform=`translate(${s.dx}px,${s.dy}px) scale(${s.photoZoom})`
}
function drawViewer(v){
 const s=state,c=ctx,a=smooth(0,1,s.viewer);
 const wide=isCard(s.chosen);
 hinge.hidden=true;
 postcard.hidden=!wide||a<=0;
 if(a<=0)return;
 const from=cards.find(p=>p.id===s.chosen)||s.flyFrom||{x:CX,y:CY,w:S*.13,roll:0};
 const w0=viewerWidth(),pull=clamp(Math.abs(s.pull)/(H*.48));
 const w=mix(from.w,w0*(1-pull*.22),a);
 const x=mix(from.x,CX,a)+s.swipe,y=mix(from.y,viewerY(),a)+s.pull;
 const roll=mix(from.roll,wide?0:-.03,a)+s.swipe/W*.13;
 // Downsampling the live scene gives an inexpensive, consistent lens blur.
 tmp.drawImage(sky,0,0,temp.width,temp.height);
 tmp.drawImage(lights,0,0,temp.width,temp.height);
 tmp.drawImage(front,0,0,temp.width,temp.height);
 c.save();
 c.globalAlpha=a*(1-.32*pull);c.drawImage(temp,0,0,W,H);
 c.fillStyle='rgba(0,14,11,.52)';c.fillRect(0,0,W,H);
 for(let i=0;i<74;i++){
  const [u,l,q]=twinkles[i];
  const r=.052*S*q, xx=u*W, yy=l*H;
  halo(c,xx,yy,r*1.53,'245,177,59',.24);
  dot(c,xx,yy,r*.72,'rgba(255,185,71,'+(.056+.12*q)+')')
 }
 c.restore();
 if(wide)showPostcard(x,y,w,roll);
 else printPhoto(s.chosen,x,y,w,roll,1,true,true);
 if(Math.abs(s.swipe)>1){
   const d=s.swipe<0?1:-1;
   const id=(s.chosen+d+memory.length)%memory.length;
   printPhoto(id,x+d*W,viewerY(id),viewerWidth(id),isCard(id)?0:-.03,1,!isCard(id),true)
 }
 if(a<.9)return;
 c.save();c.globalAlpha=smooth(.9,1,a);
 smallButton('close',W-34,topInset+36,'x');
 const tick=Math.min(H-bottom-40,viewerY()+(wide?w0*viewRatio()/2+48:w0*.727+24));
 if(wide){
  const hint=isCamera()?'点按闪光':memory[s.chosen].fade?(s.flipped?'点按合上':'点按打开'):unfolds()?(s.flipped?'点按合上':'点按展开'):(s.flipped?'点按翻回正面':'点按卡片翻面');
  label(hint,CX,tick,14,'#ffedc5',undefined,1.2);
  icons.push({id:'flip',x:CX,y:tick,w:122,h:44})
 }else label(String(s.chosen+1).padStart(2,'0')+'   /   '+memory.length,CX,tick,15,'#fff1cc','Georgia,serif',1.3);
 smallButton('prev',CX-89,tick,'left');smallButton('next',CX+89,tick,'right');c.restore()
}
function render(){
 icons.length=0;
 const hide=(!state.scattered&&!state.heart)||state.viewOpen||state.viewer>0;
 if(restore.hidden!==hide)restore.hidden=hide;
 const v=camera();
 ctx.clearRect(0,0,W,H);
 drawCloud(v);drawGround(v);garland(v);heartDust(v);atmosphere(v);
 layoutPhotos(v);star(v);greeting(v);
 if(!state.heart&&(Math.abs(state.zoom-1)>.04||Math.abs(state.panX)+Math.abs(state.panY)>4||Math.abs(state.tilt-neutralTilt)>.12))smallButton('reset',W-34,topInset+36,'reset');
 drawViewer(v)
}
