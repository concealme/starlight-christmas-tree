// One location per memory, including both sides of each card.
const capacity=12;
function selectSlots(entries){
 if(entries.length>capacity)throw Error('相册最多 12 张贺卡，请先选择替换目标。');
 return Array.from({length:capacity-entries.length},(_,i)=>i)
}
module.exports={capacity,selectSlots};
