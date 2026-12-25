const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),script=html.split('<script>')[1].split('</script>')[0];
const meta=JSON.parse(script.match(/const gallery = (.*);/)[1]);
const {selectSlots}=require('./gallery-slots.cjs');
const entries=JSON.parse(fs.readFileSync('demo-src/card/cards.json'));
assert.equal(meta.sources.length+entries.length,12);
assert.equal(new Set(meta.slots).size,12-entries.length);
assert.deepEqual(meta.slots,selectSlots(entries));
assert.equal(meta.sources.length,6);
assert.equal(new Set(meta.sources).size,6);
const sample=entries.slice();
while(sample.length<12){
 const before=selectSlots(sample);
 sample.push({id:'test'+sample.length,peg:{a:1,r:.2,t:.5}});
 const after=selectSlots(sample);
 assert.equal(after.length,12-sample.length);
 assert(after.every(i=>before.includes(i)));
}
assert.throws(()=>selectSlots([...sample,sample[0]]),/12/);
assert.equal(meta.postcards.length,entries.length);
entries.forEach(({dir,mode,format='jpg'},j)=>(mode==='camera'?['front']:['front','back']).forEach((side,i)=>assert.ok(meta.postcards[j].faces[i]==='data:image/'+(format==='jpg'?'jpeg':format)+';base64,'+fs.readFileSync('demo-src/'+dir+'/'+side+'.'+format,'base64'),side+' image differs from project source')));
const noop=()=>{},c=new Proxy({getImageData:()=>({data:new Uint8ClampedArray([10,22,250,255])}),measureText:()=>({width:210}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
function el(){return {showModal(){this.open=true},close(){this.open=false;this.onclose?.()},focus:noop,style:{setProperty:noop},getContext:t=>t==='2d'?c:null,replaceChildren(first,last){this.firstChild=first;this.lastChild=last},append:noop,remove:noop,setPointerCapture:noop,addEventListener(k,fn){this[k==="close"?"onclose":k]=fn}}}
const elements={},document={getElementById:id=>elements[id]??=el(),addEventListener:noop,createElement:el};
const sim={document,window:el(),matchMedia:q=>({matches:false}),getComputedStyle:()=>({}),requestAnimationFrame:noop,Image:class {width=2000;height=1500;style={};set src(x){const data=Buffer.from(x.split(',')[1],'base64');
 if(data.toString('ascii',1,4)==='PNG'){this.width=data.readUInt32BE(16);this.height=data.readUInt32BE(20)}
 if(data.toString('ascii',12,16)==='VP8X'){this.width=1+data.readUIntLE(24,3);this.height=1+data.readUIntLE(27,3)}
 for(let pos=2;pos+9<data.length&&data[pos]===255;pos+=2+data.readUInt16BE(pos+2)){
   if([192,193,194].includes(data[pos+1])){this.width=data.readUInt16BE(pos+7);this.height=data.readUInt16BE(pos+5);break}
 }this.onload()}},assert,console};
vm.runInNewContext(script.slice(0,script.lastIndexOf('start().catch'))+`
(async()=>{
await start();
assert.equal(memory.length,12);assert.equal(pegs.length,memory.length+2);
const settle=(n=1)=>{for(let i=0;i<n*60;i++)advance(1/60);render()};
let time=0;
function ptr(kind,x,y,id=1){stage['pointer'+kind]({button:0,clientX:x,clientY:y,pointerId:id,timeStamp:time+=80,type:'pointer'+kind,pointerType:'touch'})}
function touch(x,y,delay=1.35){ptr('down',x,y);ptr('up',x,y);settle(delay)}
function checkOpen(){
 if(!unfolds())return checkFront();
 assert(s.viewOpen&&s.chosen===cardId&&!postcard.hidden&&hinge.hidden);
 assert.equal(s.flip,1);assert.equal(postcard.lastChild,memory[cardId].faces[1]);
 assert(!postcard.lastChild.hidden&&postcard.firstChild.hidden);
 assert(Math.abs(viewRatio()-postcard.lastChild.height/postcard.lastChild.width)<1e-6);
 assert(parseFloat(postcard.style.height)<=H-topInset-bottom-150);
 assert.equal(hit(CX,viewerY()+viewerWidth()*viewRatio()*.47),'flip')
}
let cardId; function checkFront(){assert.equal(postcard.firstChild,memory[cardId].faces[0]);assert.equal(postcard.lastChild,memory[cardId].faces[1]);assert(s.viewOpen&&s.chosen===cardId&&!postcard.hidden);assert.equal(s.flip,0);assert(!memory[cardId].faces[0].hidden);assert(memory[cardId].faces[1].hidden)}
for(const [width,height] of [[390,844],[320,568],[844,390],[1280,720]]){
 stage.clientWidth=width;stage.clientHeight=height;resize();
 s.angle=0;stopSpin(60);settle(3);
 assert.deepEqual(gallery.postcards.map(e=>e.id).sort(),['biarritz','capture','contax','pond','seaside','tennis']);
 assert.equal(cards.filter(p=>p.toy||['capture','contax'].includes(gallery.postcards[p.id-photoCount]?.id)).length,4);
 for(const toy of toys){
  const item=()=>cards.find(p=>p.toy===toy);
  const {x,y,roll}=item();
  touch(x,y,.1);assert(item().roll>roll&&!s.viewOpen&&!s.scattered);
  settle(.2);assert(item().roll<roll);
  settle(1);assert.equal(item().roll,roll)
 }
 for(let i=0;i<photoCount;i++){
  s.angle=-pegs[i].a;stopSpin(60);settle(3);
  const print=cards.find(p=>p.id===i);
  touch(print.x,print.y);assert(s.viewOpen&&s.chosen===i&&postcard.hidden);
  changePhoto(-1);settle();assert.equal(s.chosen,(i-1+memory.length)%memory.length);
  closeCard();settle()
 }
 for(cardId=photoCount;cardId<memory.length;cardId++){
 stage.clientWidth=width;stage.clientHeight=height;resize();s.angle=-pegs[cardId].a;s.t=0;stopSpin(60);settle(3);
 const p=cards.find(c=>c.id===cardId);
 assert(p&&p.alpha>.9);assert.equal(hit(p.x,p.y),cardId);
 if(isCamera(cardId)){
  touch(p.x,p.y,.3);assert(s.flashAt==null);
  settle(.2);assert(s.t-s.flashAt<.1&&s.flashAt!=null);
  assert.equal(postcard.className,'letter camera');assert.equal(postcard.firstChild,memory[cardId].faces[0]);
  settle(1);const first=s.flashAt;touch(CX,viewerY(),.1);assert(s.flashAt>first&&!s.flipped&&s.flip===0);
  changePhoto(1);settle();changePhoto(-1);settle();assert.equal(s.flashAt,null);
  closeCard();settle();console.log(width,height,cardId,'camera passed');continue
 }
 const manual=gallery.postcards[cardId-photoCount].autoOpen===false;
 if(unfolds(cardId)){
  touch(p.x,p.y,.3);assert.equal(s.flip,0);
  if(manual){
   settle(1.2);checkFront();touch(CX,viewerY(),.3);
   assert(postcard.firstChild.style.opacity>postcard.lastChild.style.opacity&&postcard.lastChild.style.opacity>0);
   settle(.35);assert(postcard.lastChild.style.opacity>postcard.firstChild.style.opacity);
  }else if(memory[cardId].fade){
   settle(.4);assert(hinge.hidden&&!postcard.hidden);
   assert(postcard.firstChild.style.opacity>postcard.lastChild.style.opacity&&postcard.lastChild.style.opacity>0);
   settle(.35);assert(postcard.lastChild.style.opacity>postcard.firstChild.style.opacity);
  }else{
  settle(.4);assert(!hinge.hidden&&s.flip>0&&s.flip<.5);assert.equal(leaf.className,'cover');
  settle(.35);assert(!hinge.hidden&&s.flip>.5);assert.equal(leaf.className,'');
  }
  settle(.5);checkOpen();touch(CX,viewerY())
 }else touch(p.x,p.y);
 checkFront();const size=[postcard.style.width,postcard.style.height];
 touch(CX,viewerY());assert(s.flip===1&&memory[cardId].faces[0].hidden&&!memory[cardId].faces[1].hidden);
 if(unfolds())checkOpen();else assert.deepEqual([postcard.style.width,postcard.style.height],size);
 touch(CX,viewerY());checkFront();
 ptr('down',CX-25,viewerY());ptr('down',CX+25,viewerY(),2);ptr('move',CX+75,viewerY(),2);ptr('up',CX+75,viewerY(),2);ptr('up',CX-25,viewerY());settle();
 assert.equal(s.photoZoom,2);checkFront();ptr('down',CX,viewerY());ptr('move',CX+21,viewerY()+23);ptr('up',CX+21,viewerY()+23);settle();checkFront();assert.equal(s.dy,23);
 touch(CX,viewerY());assert(s.flipped);
 touch(5,15);assert(!s.viewOpen&&postcard.hidden);
 touch(p.x,p.y);manual?checkFront():checkOpen();changePhoto(1);settle();assert.equal(s.chosen,(cardId+1)%memory.length);assert.equal(postcard.hidden,!isCard(s.chosen));if(!postcard.hidden)assert.equal(postcard.firstChild,memory[s.chosen].faces[0]);
 assert.equal(viewRatio(cardId),cardRatio(cardId));
 changePhoto(-1);settle();checkFront();
 if(unfolds()){
  touch(CX,viewerY());checkOpen();
  changePhoto(-1);settle();assert.equal(viewRatio(cardId),cardRatio(cardId));
  changePhoto(1);settle();checkFront();assert(!s.flipped);
 }
 closeCard();settle();
 s.angle=-pegs[cardId].a;scatterTree();settle(1.6);const spread=cards.find(c=>c.id===cardId);
 touch(spread.x,spread.y);manual?checkFront():checkOpen();touch(CX,viewerY());assert.equal(s.flip,unfolds()&&!manual?0:1);
 closeCard();settle();toggleHeart();settle(2);assert(s.heart);assert.equal(cards.length,0);assert(!envelope.hidden&&!envelope.disabled);
 envelope.click();assert(letter.open&&!s.viewOpen);assert.equal(s.chosen,cardId);
 $('foldLetter').click();assert(!letter.open&&s.heart);restoreTree();settle(2);assert(envelope.hidden);
 console.log(width,height,cardId,'passed');}
}
})()`,sim);
