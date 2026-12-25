import {readFile,writeFile,readdir} from 'node:fs/promises';
import slotsConfig from './gallery-slots.cjs';
const dir=new URL('./demo-src/',import.meta.url);
const read=(name,enc='utf8')=>readFile(new URL(name,dir),enc);
const list=await readdir(new URL('photos/',dir));
const data=async name=>'data:image/'+(name.endsWith('png')?'png':name.endsWith('webp')?'webp':'jpeg')+';base64,'+await read(name,'base64');
const entries=JSON.parse(await read('card/cards.json'));
const slots=slotsConfig.selectSlots(entries);
const sources=await Promise.all(slots.map(async i=>{
  const file=list.find(f=>new RegExp('^'+String(i+1).padStart(2,'0')+'[.](jpg|jpeg|png|webp)$','i').test(f));
  if(!file)throw Error('缺少拍立得照片 '+(i+1));
  return data('photos/'+file);
}));
const postcards=await Promise.all(entries.map(async ({dir,format='jpg',...info})=>({
  ...info,faces:await Promise.all((info.mode==='camera'?['front']:['front','back']).map(side=>data(dir+'/'+side+'.'+format)))
})));
const toys=await Promise.all(['圣诞花环','热可可杯'].map(async name=>({
  name,src:await data('toys/'+name+'.png')
})));
const gallery={toys,slots,postcards,sources,framing:JSON.parse(await read('photos/framing.json'))};
const code=(await Promise.all(['particles.js','stage.js','letter.js','input.js'].map(f=>read(f)))).join('\n');
const paragraphs=(await read('letter.txt')).trim().split(/(?:\r?\n){2,}/).map(line=>'<p>'+line.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</p>').join('');
const letter=(await read('letter.html')).replace('<!--LETTER-->',()=>paragraphs);
const letterCSS=await read('letter.css');
const album=(await read('page.html')).replace('/*LETTER_CSS*/',()=>letterCSS).replace('<!--ENVELOPE-->',()=>letter).replace('/*GALLERY*/',()=>JSON.stringify(gallery).replaceAll('<','\\u003c')).replace('/*CODE*/',()=>code);
for(const file of ['index.html','星光相册-手机版.html']){
  await writeFile(new URL(file,import.meta.url),album);
  console.log(file,Math.round(Buffer.byteLength(album)/1024)+' KiB');
}
// Simulate a notched iPhone in full screen without changing the actual device layout.
const screen=album.replaceAll('env(safe-area-inset-top)','47px').replaceAll('env(safe-area-inset-bottom)','34px')
  .replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const preview=(await read('iphone-preview.html')).replace('<!--ALBUM-->',()=>screen);
await writeFile(new URL('星光相册-iPhone预览.html',import.meta.url),preview);
