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


(function(){
 let queued=false;
 function syncButton(){
  queued=false;
  const header=root.querySelector('.top');
  const existing=root.querySelector('.artaeConvoDelete');
  if(view!=='chat'||!convo||!header){existing?.remove();return}
  if(existing&&existing.parentElement===header){
   existing.dataset.id=convo;return;
  }
  existing?.remove();
  const button=document.createElement('button');
  button.type='button';
  button.className='btn small headerNav artaeConvoDelete';
  button.dataset.act='deleteConvo';
  button.dataset.id=convo;
  button.textContent='🗑';
  button.title='Удалить разговор';
  button.setAttribute('aria-label','Удалить разговор');
  const menu=header.querySelector('.profileMenuWrap');
  if(menu)header.insertBefore(button,menu);else header.append(button);
 }
 function schedule(){
  if(queued)return;
  queued=true;
  queueMicrotask(syncButton);
 }
 root.addEventListener('click',event=>{
  const button=event.target.closest?.('[data-act="deleteConvo"]');
  if(!button||!root.contains(button))return;
  event.preventDefault();
  event.stopImmediatePropagation();
  void artaeDeleteConversation(button.dataset.id||convo);
 },true);
 new MutationObserver(schedule).observe(root,{childList:true,subtree:true});
 schedule();
})();
