// One manual height preference, local to this device; no draft content is stored here.
// Native selection and input events remain untouched.
const composerHeightKey='artae-composer-height-v1';
let composerManualHeight=0,composerResizeGesture=null,composerLayoutQueued=false;
try{const n=Number(localStorage.getItem(composerHeightKey));if(Number.isFinite(n))composerManualHeight=Math.max(0,Math.min(360,n))}catch{}
function composerHeightLimit(field){
 const chat=field.closest('.chat');
 const h=chat?.clientHeight||window.visualViewport?.height||window.innerHeight||640;
 return Math.max(40,Math.min(320,Math.floor(h*.55)-45));
}
function composerResizeField(field){
 if(!field||!field.isConnected)return;
 const scroll=field.scrollTop;
 field.style.height='40px';
 const borders=field.offsetHeight-field.clientHeight;
 const auto=Math.min(128,Math.max(40,field.scrollHeight+borders));
 const target=Math.min(composerHeightLimit(field),Math.max(auto,composerManualHeight||40));
 field.style.height=target+'px';
 field.scrollTop=scroll;
 const handle=field.closest('.composerBody')?.querySelector('[data-composer-resize]');
 if(handle){
  const expanded=composerManualHeight>0;
  handle.setAttribute('aria-expanded',String(expanded));
  handle.title=expanded?'Свернуть поле ввода':'Расширить поле ввода';
  handle.setAttribute('aria-label',handle.title+'; перетащите для изменения высоты');
 }
}
function composerSaveHeight(){
 try{localStorage.setItem(composerHeightKey,String(composerManualHeight))}catch{}
}
function composerSetHeight(height,save=true){
 composerManualHeight=height<=40?0:Math.min(360,Math.round(height));
 const field=root.querySelector('#draft');
 if(field)composerResizeField(field);
 if(save)composerSaveHeight();
}
function composerToggleHeight(){
 composerSetHeight(composerManualHeight>0?0:220);
}
function composerLayoutSchedule(){
 if(composerLayoutQueued)return;
 composerLayoutQueued=true;
 queueMicrotask(()=>{
  composerLayoutQueued=false;
  if(typeof syncVisualViewport==='function')syncVisualViewport();
  const field=root.querySelector('#draft');
  if(field)composerRefresh();
 });
}
root.addEventListener('pointerdown',event=>{
 const handle=event.target?.closest?.('[data-composer-resize]');
 const field=root.querySelector('#draft');
 if(!handle||!field||event.button!==0||event.isPrimary===false||composerResizeGesture)return;
 event.preventDefault();event.stopImmediatePropagation();
 composerResizeGesture={pointerId:event.pointerId,startY:event.clientY,
  height:field.getBoundingClientRect().height,original:composerManualHeight,dragged:false};
 try{handle.setPointerCapture(event.pointerId)}catch{}
},true);
window.addEventListener('pointermove',event=>{
 const g=composerResizeGesture;
 if(!g||event.pointerId!==g.pointerId)return;
 const delta=g.startY-event.clientY;
 if(!g.dragged&&Math.abs(delta)<5)return;
 g.dragged=true;
 const field=root.querySelector('#draft');
 if(field)composerSetHeight(Math.min(composerHeightLimit(field),g.height+delta),false);
});
function composerEndResize(event,cancelled=false){
 const g=composerResizeGesture;
 if(!g||g.pointerId!==event.pointerId)return;
 composerResizeGesture=null;
 if(cancelled){composerSetHeight(g.original);return}
 if(g.dragged)composerSaveHeight();else composerToggleHeight();
}
window.addEventListener('pointerup',event=>composerEndResize(event));
window.addEventListener('pointercancel',event=>composerEndResize(event,true));
window.addEventListener('blur',()=>{
 if(composerResizeGesture)composerEndResize({pointerId:composerResizeGesture.pointerId},true);
});
root.addEventListener('click',event=>{
 if(!event.target?.closest?.('[data-composer-resize]'))return;
 event.preventDefault();event.stopImmediatePropagation();
 // Pointer activation was handled on pointerup. Keyboard activation emits detail=0.
 if(event.detail===0)composerToggleHeight();
},true);
for(const type of ['focusin','focusout'])root.addEventListener(type,event=>{
 if(event.target?.id==='draft')composerLayoutSchedule();
},true);
window.visualViewport?.addEventListener('resize',composerLayoutSchedule);
window.addEventListener('resize',composerLayoutSchedule);
// Only whole-app render creates a new editor. Never observe its style changes.
new MutationObserver(composerLayoutSchedule).observe(root,{childList:true});
composerLayoutSchedule();
