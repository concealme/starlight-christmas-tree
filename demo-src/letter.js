const envelope=$('envelope'),letter=$('letter'),letterScroll=$('letterScroll');
function placeEnvelope(){
 envelope.style.left=CX+'px';
 envelope.style.top=(CY+.033*S)+'px';
 envelope.style.width=Math.max(82,Math.min(.307*S,W*.39,260))+'px'
}
function updateScrollMark(){
 if(!letter.open)return;
 const track=$('letterTrack'),thumb=$('letterThumb');
 const {scrollHeight,clientHeight,scrollTop}=letterScroll;
 const range=scrollHeight-clientHeight;
 track.hidden=range<=1;
 if(track.hidden)return;
 const height=track.clientHeight;
 const length=Math.max(22,height*clientHeight/scrollHeight);
 thumb.style.height=length+'px';
 thumb.style.transform='translateY('+clamp(scrollTop/range)*(height-length)+'px)'
}
function openLetter(){
 if(!state.heart||state.morph<1||letter.open)return;
 letter.showModal();
 letterScroll.scrollTop=0;
 updateScrollMark()
}
envelope.addEventListener('click',openLetter);
$('foldLetter').addEventListener('click',()=>letter.close());
letter.addEventListener('click',e=>{if(e.target===letter)letter.close()});
letter.addEventListener('close',()=>envelope.focus({preventScroll:true}));
letterScroll.addEventListener('scroll',updateScrollMark,{passive:true});
window.addEventListener('resize',updateScrollMark);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(updateScrollMark).observe(letterScroll);
