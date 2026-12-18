// Grow only with the draft's content. No manual height or persisted preference.
let composerLayoutQueued=false,composerObservedLine=null,composerObservedWidth=0;
function composerHeightLimit(field,style,borders){
 const visibleHeight=window.visualViewport?.height||window.innerHeight||640;
 const chatHeight=field.closest('.chat')?.clientHeight||visibleHeight;
 const lineHeight=parseFloat(style.lineHeight)||20;
 const padding=(parseFloat(style.paddingTop)||0)+(parseFloat(style.paddingBottom)||0);
 // At most six text lines and 30% of the available chat/visual viewport.
 return Math.max(40,Math.min(Math.ceil(6*lineHeight+padding+borders),
  Math.floor(Math.min(chatHeight,visibleHeight)*.30)));
}
function composerResizeField(field,followCaret=false){
 if(!field||!field.isConnected||!field.getClientRects().length)return;
 const list=field.closest('.chat')?.querySelector('#msgscroll');
 const atBottom=list&&list.scrollHeight-list.scrollTop-list.clientHeight<24;
 const previousScroll=field.scrollTop;
 const style=getComputedStyle(field);
 const borders=(parseFloat(style.borderTopWidth)||0)+(parseFloat(style.borderBottomWidth)||0);
 // Measure without the scrollbar or any previous inline height.
 field.style.overflowY='hidden';
 field.style.height='40px';
 // WebKit includes placeholder geometry in scrollHeight for an empty textarea.
 // A placeholder is not draft content; an empty editor is always one row.
 const natural=field.value.length?Math.max(40,Math.ceil(field.scrollHeight+borders)):40;
 const target=Math.min(natural,composerHeightLimit(field,style,borders));
 field.style.height=target+'px';
 field.style.overflowY=natural>target?'auto':'hidden';
 // Preserve editing position; after actual text input at the end, reveal the
 // caret (including a newly inserted empty line) instead of the old scroll.
 field.scrollTop=followCaret&&document.activeElement===field&&
  field.selectionStart===field.selectionEnd&&field.selectionEnd===field.value.length
  ?field.scrollHeight:previousScroll;
 if(atBottom)list.scrollTop=list.scrollHeight;
}
const composerWidthObserver=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
 const width=entries[0]?.contentRect.width;
 if(width===undefined||width===composerObservedWidth)return;
 composerObservedWidth=width;composerLayoutSchedule();
}):null;
function composerLayoutSchedule(){
 if(composerLayoutQueued)return;
 composerLayoutQueued=true;
 queueMicrotask(()=>{
  composerLayoutQueued=false;
  if(typeof syncVisualViewport==='function')syncVisualViewport();
  const field=root.querySelector('#draft');
  const line=field?.closest('.composeLine')||null;
  if(line!==composerObservedLine){
   composerWidthObserver?.disconnect();
   composerObservedLine=line;
   composerObservedWidth=line?.clientWidth||0;
   if(line)composerWidthObserver?.observe(line);
  }
  if(field)composerRefresh(true);
 });
}
for(const type of ['focusin','focusout'])root.addEventListener(type,event=>{
 if(event.target?.id==='draft')composerLayoutSchedule();
},true);
window.visualViewport?.addEventListener('resize',composerLayoutSchedule);
window.addEventListener('resize',composerLayoutSchedule);
// Only whole-app render creates a new editor. Never observe its style changes.
new MutationObserver(composerLayoutSchedule).observe(root,{childList:true});
composerLayoutSchedule();
