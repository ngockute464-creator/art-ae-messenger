// Preserve native text selection and provide whole-message copy from the ··· menu.
function artaeSelectionInMessages(){
 const selection=window.getSelection?.();
 if(!selection||selection.isCollapsed||!selection.toString().trim())return false;
 const list=root.querySelector('#msgscroll');
 return !!(list&&(list.contains(selection.anchorNode)||list.contains(selection.focusNode)));
}
let artaePendingSelectionRender=false;
let artaeSelectionFlushTimer=null;
document.addEventListener('selectionchange',()=>{
 if(!artaePendingSelectionRender)return;
 clearTimeout(artaeSelectionFlushTimer);
 artaeSelectionFlushTimer=setTimeout(()=>{
  if(!artaePendingSelectionRender||artaeSelectionInMessages())return;
  artaePendingSelectionRender=false;
  if(view==='chat'&&!modal&&!editing&&!openMenu)render();
 },850);
});
async function artaeCopyMessage(id){
 const message=data.messages.find(m=>m.id===id&&!m.deletedAt);
 if(!message)return;
 const text=message.text||'';
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);
  else{
   const field=document.createElement('textarea');
   field.value=text;
   field.setAttribute('readonly','');
   field.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';
   document.body.appendChild(field);
   field.select();
   const copied=document.execCommand('copy');
   field.remove();
   if(!copied)throw Error('copy unavailable');
  }
  openMenu=null;
  root.querySelector('.app > .actionDropdown')?.remove();
  root.querySelectorAll('.moreBtn[aria-expanded="true"]').forEach(button=>button.setAttribute('aria-expanded','false'));
 }catch(error){alert('Не удалось скопировать сообщение. Выделите текст долгим нажатием и выберите «Копировать».')}
}
root.addEventListener('click',event=>{
 const button=event.target.closest?.('[data-act="copyMessage"]');
 if(!button||!root.contains(button))return;
 event.preventDefault();
 event.stopImmediatePropagation();
 void artaeCopyMessage(button.dataset.id);
},true);
