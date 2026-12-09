// Browser-history navigation for ART-AE screens.
// Kept inside the existing app closure: no second router or hash rewriting.
const artaeScreenHistory=(()=>{
 'use strict';
 const token='artae-screen-v1';
 const states=['projects','conversations','chat','files','pins','projectpins'];
 let started=false,restoring=false,scheduled=false,serial=0;
 let current=null;
 const valid=()=>typeof view==='string'&&states.includes(view)&&
   typeof root!=='undefined'&&!!root.querySelector('.app');
 const snapshot=()=>({screen:view,project:project||null,convo:convo||null});
 const equal=(a,b)=>a&&b&&a.screen===b.screen&&a.project===b.project&&a.convo===b.convo;
 const state=(screen,pr,cv,index)=>({[token]:true,screen,project:pr||null,convo:cv||null,index});
 const depth=s=>s.screen==='projects'?0:s.screen==='conversations'?1:2;
 function initialize(){
  if(!valid())return;
  const s=snapshot();
  const external=history.state;
  if(external?.[token]){
   current={screen:external.screen,project:external.project,convo:external.convo,index:external.index};
   started=true;
   return;
  }
  // An installed PWA frequently starts directly inside the last conversation.
  // Build real predecessor entries so the first hardware Back stays in the app.
  const path=[];
  if(s.screen!=='projects')path.push(state('projects',null,null,0));
  if(depth(s)>1)path.push(state('conversations',s.project,null,path.length));
  path.push(state(s.screen,s.project,s.convo,path.length));
  const first=path.shift();
  history.replaceState(first,'');
  for(const entry of path)history.pushState(entry,'');
  current={...s,index:history.state.index};
  started=true;
 }
 function sync(){
  scheduled=false;
  if(restoring||!valid())return;
  if(!started)initialize();
  if(!started)return;
  const s=snapshot();
  if(equal(s,current))return;
  const old=current;
  // The application's own Back button has already switched screens.
  // Walk the actual browser history instead of creating a loop.
  if(old&&depth(s)<depth(old)&&history.state?.[token]&&history.state.index>0){
   const expected=s;
   const before=history.state;
   history.back();
   // If the previous entry belongs to a different project, the popstate
   // handler will restore that entry, as a normal history traversal should.
   // No artificial pushState is used to cancel browser Back.
   return;
  }
  const i=(history.state?.[token]?history.state.index:0)+1;
  history.pushState(state(s.screen,s.project,s.convo,i),'');
  current={...s,index:i};
 }
 function schedule(){
  if(scheduled)return;
  scheduled=true;
  queueMicrotask(sync);
 }
 function restore(event){
  const next=event.state;
  if(!next?.[token]||!states.includes(next.screen))return;
  if(!valid())return;
  // An OS Back used to hide the soft keyboard must not discard a draft.
  // We do not overwrite any textarea value or remove its draft.
  restoring=true;
  const epoch=++serial;
  try{
   if(next.project&&data.projects.some(p=>p.id===next.project))project=next.project;
   const hasConvo=next.convo&&data.convos.some(c=>c.id===next.convo&&c.project===project);
   if(hasConvo)convo=next.convo;
   const target=next.screen==='chat'&&!hasConvo?'conversations':next.screen;
   if(typeof closeProjectsDrawer==='function')closeProjectsDrawer();
   switchView(target);
   if(target==='chat'&&hasConvo){syncMessages(true);connectRealtime(convo)}
   if(typeof saveWorkplace==='function')saveWorkplace();
   current={...snapshot(),index:next.index};
   if(target!==next.screen)
    history.replaceState(state(target,project,convo,next.index),'');
  }catch(error){console.warn('ART-AE: history restore',error)}
  finally{setTimeout(()=>{if(serial===epoch){restoring=false;schedule()}},0)}
 }
 window.addEventListener('popstate',restore);
 const observer=new MutationObserver(schedule);
 observer.observe(root,{childList:true});
 document.addEventListener('click',()=>setTimeout(schedule,0),true);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape')setTimeout(schedule,0);
 },true);
 schedule();
 return {sync:schedule};
})();
