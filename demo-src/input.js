const s=state, fingers=new Map();
const minTilt=neutralTilt+(-.18-neutralTilt)*tiltGain, maxTilt=neutralTilt+(.31-neutralTilt)*tiltGain;
let drag=null,pinch=null,lastTap=null,paused=false,lastTime=0;
function stopSpin(seconds=5){
 s.velocity=0;s.hold=s.t+seconds;
}
function fitPan(){
 const limit=S*(.14+.36*Math.max(0,s.zoom-1));
 s.panX=clamp(s.panX,-limit,limit);s.panY=clamp(s.panY,-limit,limit)
}
function resetView(){
 s.panX=s.panY=0;s.zoom=1;s.tilt=neutralTilt;stopSpin(2)
}
function resetPhoto(){
 s.photoZoom=1;s.dx=s.dy=s.swipe=s.pull=s.swap=0
}
function containPhoto(){
 const wide=isCard(s.chosen);
 const dx=viewerWidth()*(wide?1:354/400)*(s.photoZoom-1)*.5;
 const dy=wide?dx*viewRatio():dx;
 s.dx=clamp(s.dx,-dx,dx);s.dy=clamp(s.dy,-dy,dy)
}
function hit(x,y){
 if(s.morph>0&&s.morph<1)return null;
 if(s.viewer>0&&s.viewer<1)return null;
 const ico=icons.slice().reverse().find(p=>Math.abs(x-p.x)<p.w/2&&Math.abs(y-p.y)<p.h/2&&
    (s.viewOpen?['close','prev','next','flip'].includes(p.id):['star','reset'].includes(p.id)));
 if(ico)return ico.id;
 if(s.viewOpen){
  if(s.swap)return null;
  if(isCard(s.chosen)){
   const w=viewerWidth();
   if(unfolds()&&s.flip!==Number(s.flipped))return null;
   if(Math.abs(x-CX-s.swipe)<=w/2&&Math.abs(y-viewerY()-s.pull)<=w*viewRatio()/2)return 'flip';
   return 'close'
  }
  return Math.abs(x-CX)<viewerWidth()*.52&&Math.abs(y-viewerY())<viewerWidth()*.705?'print':'close'
 }
 for(let i=cards.length-1;i>=0;i--){
  const p=cards[i];if(p.alpha<.42)continue;
  const dx=x-p.x,dy=y-p.y,l=Math.cos(p.roll),j=Math.sin(p.roll);
  const offset=p.w*(isCard(p.id)?.03:.044);
  if(Math.abs(dx*l+dy*j)<Math.max(23,p.w*.54)&&Math.abs(-dx*j+dy*l+offset)<Math.max(25,p.h/2+offset+3))return p.toy??p.id
 }
 if(!s.heart&&!s.scattered&&!s.scatter&&onTree(x,y))return 'tree';
 return null
}
function scatterTree(){
 if(s.scattered||s.scatter||s.heart||s.morph||s.viewOpen||s.viewer)return;
 stopSpin();s.scattered=true;
 sr.textContent='粒子已散开，仍可旋转和查看照片'
}
function restoreTree(){
 stopSpin();s.heart=false;s.scattered=false;s.hint=s.t+1;
 sr.textContent='圣诞树'
}
restore.addEventListener('click',()=>{restoreTree();stage.focus({preventScroll:true})});
function toggleHeart(){
 if(s.viewer||s.viewOpen)return;
 stopSpin();s.scattered=false;s.heart=!s.heart;s.hint=s.t+1.3;
 sr.textContent=s.heart?'星光爱心，点信封读信，再点星星回到圣诞树':'圣诞树'
}
function announcePhoto(){
 if(!isCard(s.chosen)){sr.textContent='第 '+(s.chosen+1)+' 张照片';return}
 if(isCamera()){sr.textContent=memory[s.chosen].labels[0]+'。点按或按回车触发闪光灯';return}
 const [front,back]=memory[s.chosen].labels;
 if(unfolds()){
  sr.textContent=s.flipped?back+'。点按或按回车合上':front+'。点按或按回车打开';
  return
 }
 sr.textContent=s.flipped?'贺卡背面，'+back+'。再点翻回正面':'贺卡正面，'+front+'。点按卡片或按回车翻面'
}
function flipCard(){
 if(!s.viewOpen||s.viewer<1||!isCard(s.chosen)||s.swap||s.flip!==Number(s.flipped))return;
 if(isCamera()){
  if(s.flashAt==null||s.t-s.flashAt>.8)s.flashAt=s.t;
  return
 }
 if(unfolds())resetPhoto();
 s.flipped=!s.flipped;announcePhoto()
}
function openCard(id){
 if(s.viewer||s.heart&&s.morph!==1||!s.heart&&s.morph!==0)return;
 stopSpin();resetPhoto();s.chosen=id;s.flyFrom=cards.find(p=>p.id===id);
 s.flip=0;s.flipped=!!memory[id].autoOpen;s.viewOpen=true;announcePhoto()
}
function closeCard(){
 if(!s.viewOpen)return;
 s.flashAt=null;resetPhoto();s.flipped=false;s.viewOpen=false;stopSpin();
 sr.textContent=s.heart?'星光爱心':s.scattered?'粒子已散开':'圣诞树'
}
function changePhoto(dir){
 if(!s.viewOpen||s.swap)return;
 s.flashAt=null;s.photoZoom=1;s.dx=s.dy=s.pull=0;s.swap=dir
}
function changeDone(){
 s.chosen=(s.chosen+s.swap+memory.length)%memory.length;
 s.flipped=false;s.flip=0;
 if(!s.heart){
  const p=pegs[s.chosen],angle=s.angle+p.a;
  if(Math.cos(angle)<.83)s.angle-=Math.atan2(Math.sin(angle),Math.cos(angle));
  if(s.zoom>1.14||Math.abs(s.panX)+Math.abs(s.panY)>12)resetView()
 }
 s.swipe=s.swap=0;announcePhoto()
}
function zoomAt(next,x,y,ox=x,oy=y){
 if(s.viewOpen){
  if(unfolds()&&s.flip!==Number(s.flipped))return;
  const z=clamp(next,1,4),r=z/s.photoZoom;
  s.dx=x-CX-(ox-CX-s.dx)*r;s.dy=y-viewerY()-(oy-viewerY()-s.dy)*r;
  s.photoZoom=z;containPhoto()
 }else if(!s.heart&&!s.viewer&&!s.morph){
  const z=clamp(next,.78,2.4),r=z/s.zoom;
  s.panX=x-CX-(ox-CX-s.panX)*r;s.panY=y-CY-(oy-CY-s.panY)*r;
  s.zoom=z;fitPan()
 }
}
function tap(target,x,y,time){
 const twice=lastTap&&time-lastTap.time<325&&Math.hypot(lastTap.x-x,lastTap.y-y)<32&&lastTap.target===target;
 lastTap={time,x,y,target};
 if(toys.includes(target))target.started=s.t;
 else if(typeof target==='number')openCard(target);
 else if(target==='tree')scatterTree();
 else if(target==='star')toggleHeart();
 else if(target==='close')closeCard();
 else if(target==='flip')flipCard();
 else if(target==='prev'||target==='next')changePhoto(target==='prev'?-1:1);
 else if(target==='print'&&twice)zoomAt(s.photoZoom>1?1:2.25,x,y);
 else if(target==='reset'||(twice&&target===null&&!s.heart))resetView();
 else if(target===null)s.hint=s.t;
 if(twice)lastTap=null
}
function fingerPair(){
 const [a,b]=[...fingers.values()];
 return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,d:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))}
}
stage.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 const x=e.clientX,y=e.clientY;
 stage.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x,y});stopSpin();
 if(fingers.size===1){
  drag={x,y,lastX:x,lastY:y,time:e.timeStamp,lastTime:e.timeStamp,moved:false,mode:'',target:hit(x,y)};
  stage.style.cursor='grabbing'
 }else{
  drag=null;lastTap=null;s.swipe=s.pull=0;pinch=fingerPair()
 }
});
stage.addEventListener('pointermove',e=>{
 const x=e.clientX,y=e.clientY;
 if(!fingers.has(e.pointerId)){
  if(e.pointerType==='mouse')stage.style.cursor=hit(x,y)!==null?'pointer':'grab';
  return
 }
 fingers.set(e.pointerId,{x,y});
 if(fingers.size>=2&&pinch){
  const next=fingerPair();
  zoomAt((s.viewOpen?s.photoZoom:s.zoom)*next.d/pinch.d,next.x,next.y,pinch.x,pinch.y);
  pinch=next;return
 }
 if(!drag||s.swap)return;
 const dx=x-drag.x,dy=y-drag.y;
 if(!drag.moved){
  if(Math.hypot(dx,dy)<7)return;
  drag.moved=true;drag.mode=Math.abs(dx)>Math.abs(dy)?'slide':'pull'
 }
 const ax=x-drag.lastX,ay=y-drag.lastY;
 if(s.viewOpen){
  if(s.photoZoom>1.001){s.dx+=ax;s.dy+=ay;containPhoto()}
  else if(drag.mode==='slide')s.swipe=dx;
  else s.pull=dy*.8
 }else if(!s.heart&&!s.viewer&&!s.morph){
  if(e.shiftKey){s.panX+=ax;s.panY+=ay;fitPan()}
  else{
   const speed=4.05/(S*s.zoom);
   s.angle+=ax*speed;
   s.tilt=clamp(s.tilt+ay*.003*tiltGain,minTilt,maxTilt);
   const dt=clamp(e.timeStamp-drag.lastTime,10,70);
   s.velocity=mix(s.velocity,clamp(ax*speed*1000/dt,-4,4),.4)
  }
 }
 Object.assign(drag,{lastX:x,lastY:y,lastTime:e.timeStamp})
});
function release(e){
 if(!fingers.has(e.pointerId))return;
 fingers.delete(e.pointerId);
 if(fingers.size) {pinch=fingers.size>=2?fingerPair():null;return}
 stage.style.cursor='grab';s.hold=s.t+5;
 if(drag&&e.type==='pointerup'){
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8&&e.timeStamp-drag.time<540)tap(drag.target,e.clientX,e.clientY,e.timeStamp);
  else if(s.viewOpen){
   if(Math.abs(s.swipe)>Math.min(68,W*.14))changePhoto(s.swipe>0?-1:1);
   else if(s.pull>Math.min(86,H*.095))closeCard()
  }
  if(e.timeStamp-drag.lastTime>105)s.velocity=0
 }else s.velocity=0;
 drag=pinch=null
}
for(const evt of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(evt,release);
stage.addEventListener('wheel',e=>{
 e.preventDefault();stopSpin();
 const d=e.deltaY*(e.deltaMode===1?15:1);
 zoomAt((s.viewOpen?s.photoZoom:s.zoom)*Math.exp(-clamp(d,-160,160)*(e.ctrlKey?.011:.0016)),e.clientX,e.clientY)
},{passive:false});
for(const name of ['gesturestart','gesturechange','gestureend','contextmenu'])stage.addEventListener(name,e=>e.preventDefault(),{passive:false});
window.addEventListener('keydown',e=>{
 if(letter.open||e.target===envelope&&['Enter',' '].includes(e.key)||e.metaKey||e.ctrlKey||e.altKey||e.target===restore&&[' ','Enter'].includes(e.key))return;
 const key=e.key;
 if(!['ArrowLeft','ArrowRight','Escape','Enter',' ','+','=','-','0','s','S'].includes(key))return;
 e.preventDefault();stopSpin();
 if(key==='Escape'){if(s.viewOpen)closeCard();else if(s.heart||s.scattered)restoreTree();else resetView()}
 else if(key.toLowerCase()==='s')scatterTree();
 else if(key===' '&&!e.repeat)toggleHeart();
 else if(key==='Enter'&&!e.repeat){
  if(s.viewOpen){if(isCard(s.chosen))flipCard();else closeCard()}
  else if(s.heart)openLetter();
  else {
   const item=cards.findLast(p=>isCard(p.id)&&p.alpha>.5)??cards.findLast(p=>!p.toy);
   if(item)openCard(item.id)
  }
 }
 else if(key==='ArrowLeft'||key==='ArrowRight'){
  const direction=key==='ArrowRight'?1:-1;
  if(s.viewOpen)changePhoto(direction);
  else if(!s.heart)s.angle+=direction*.23
 }else if(key==='0')s.viewOpen?resetPhoto():resetView();
 else if(key!=='Enter'&&key!==' ')zoomAt((s.viewOpen?s.photoZoom:s.zoom)*(key==='-'?.86:1.16),CX,CY)
});
function advance(dt){
 s.t+=dt;
 const step=(v,goal,amount)=>v<goal?Math.min(goal,v+amount):Math.max(goal,v-amount);
 s.morph=step(s.morph,s.heart?1:0,reduce?1:dt/1.88);
 s.scatter=step(s.scatter,s.scattered?1:0,reduce?1:dt/(s.scattered?1.42:1.16));
 const arriving=s.viewOpen&&s.viewer<1;
 s.viewer=step(s.viewer,s.viewOpen?1:0,reduce?1:dt/(s.viewOpen?.46:.36));
 if(arriving&&s.viewer===1&&isCamera()&&!reduce)s.flashAt=s.t;
 if(!unfolds()||!s.viewOpen||s.viewer===1)
  s.flip=step(s.flip,Number(s.flipped),reduce?1:dt/(s.viewOpen?(unfolds()?.8:.58):.30));
 if(s.swap){
  s.swipe=step(s.swipe,-s.swap*W,reduce?2*W:W*dt/.29);
  if(Math.abs(s.swipe)>=W-.01)changeDone()
 }else if(!fingers.size){
  s.swipe*=Math.exp(-dt*18);s.pull*=Math.exp(-dt*18)
 }
 if(!fingers.size&&!s.heart&&!s.morph&&!s.viewOpen&&!s.viewer){
  s.angle+=s.velocity*dt;s.velocity*=Math.exp(-dt*4.8);
  if(!reduce&&s.zoom<=1.08&&Math.abs(s.panX)+Math.abs(s.panY)<15)s.angle+=dt*.062*smooth(Math.max(4,s.hold),Math.max(4,s.hold)+1.5,s.t)
 }
}
function frame(now){
 if(!paused){
  const dt=lastTime?clamp((now-lastTime)/1000,0,.075):0;lastTime=now;
  advance(dt);render()
 }
 requestAnimationFrame(frame)
}
window.addEventListener('resize',()=>{resize();fitPan();containPhoto()});
document.addEventListener('visibilitychange',()=>{paused=document.hidden;lastTime=0});
lights.addEventListener('webglcontextlost',e=>e.preventDefault());
lights.addEventListener('webglcontextrestored',()=>location.reload());
async function start(){
 resize();await loadPhotos();$('notice').remove();requestAnimationFrame(frame)
}
start().catch(err=>{$('notice').textContent='相片加载失败，请重新打开';console.error(err)});
