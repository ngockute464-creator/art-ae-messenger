// Deleting a conversation is explicit and never optimistically destructive.
let artaeConvoDeleteBusy=false;
async function artaeDeleteConversation(id){
 if(artaeConvoDeleteBusy||!id)return;
 const item=data.convos.find(c=>c.id===id);
 if(!item){alert('Разговор не найден. Обновите список.');return}
 if(!confirm('Удалить разговор «'+item.name+'»?\n\nРазговор и его сообщения станут недоступны всем участникам. Отменить удаление нельзя.'))return;
 artaeConvoDeleteBusy=true;
 try{
  await syncApi('deleteConvo',{id});
  if(convo===id){
   if(typeof stopRealtime==='function')stopRealtime();
   convo=null;
   view='conversations';
  }
  data.convos=data.convos.filter(c=>c.id!==id);
  data.messages=data.messages.filter(m=>m.convo!==id);
  data.pins=data.pins.filter(p=>p.scopeId!==id&&p.convoId!==id);
  if(typeof drafts!=='undefined')delete drafts[id];
  if(typeof lastMessageCursor!=='undefined')delete lastMessageCursor[id];
  modal=null;openMenu=null;
  if(typeof saveWorkplace==='function')saveWorkplace();
  render();
  await syncOverview().catch(error=>console.warn('ART-AE: refresh conversations',error));
 }catch(error){
  alert('Не удалось удалить разговор: '+String(error?.message||error));
 }finally{artaeConvoDeleteBusy=false}
}


root.addEventListener('click',event=>{
 const button=event.target.closest?.('[data-act="deleteConvo"]');
 if(!button||!root.contains(button))return;
 event.preventDefault();
 event.stopImmediatePropagation();
 void artaeDeleteConversation(button.dataset.id||convo);
},true);
