// Mobile OS/browser Back should traverse ART-AE screens before leaving the PWA.
// History contains only route identifiers: never drafts, message bodies or credentials.
const MOBILE_HISTORY_KEY='artae_mobile_route_v1';
let mobileHistoryReady=false;
let mobileHistoryRestoring=false;
let mobileHistorySequence=0;
const mobileHistoryEnabled=()=>window.matchMedia('(max-width: 650px)').matches;
function mobileHistorySnapshot(){
 return {view,project:project||null,convo:convo||null};
}
function mobileHistorySame(a,b){
 return !!a&&a.view===b.view&&a.project===b.project&&a.convo===b.convo;
}
function mobileHistoryState(route,seq){
 return {...history.state,[MOBILE_HISTORY_KEY]:{...route,seq}};
}
function mobileHistoryBootstrap(){
 if(!mobileHistoryEnabled()||mobileHistoryReady)return;
 mobileHistoryReady=true;
 const existing=history.state?.[MOBILE_HISTORY_KEY];
 if(existing&&Number.isSafeInteger(existing.seq)&&existing.seq>=0){
  mobileHistorySequence=existing.seq;
  if(!mobileHistorySame(existing,mobileHistorySnapshot()))
   mobileHistoryApply(existing);
  return;
 }
 // A restored deep link needs its own Back entries. This also covers a PWA
 // launched directly into a previously open chat, without a prior page visit.
 const initial=mobileHistorySnapshot();
 const base={view:'projects',project:null,convo:null};
 history.replaceState(mobileHistoryState(base,0),'',location.href);
 mobileHistorySequence=0;
 if(initial.view!=='projects'&&initial.project){
  const conversations={view:'conversations',project:initial.project,convo:null};
  history.pushState(mobileHistoryState(conversations,++mobileHistorySequence),'',location.href);
  if(!mobileHistorySame(conversations,initial))
   history.pushState(mobileHistoryState(initial,++mobileHistorySequence),'',location.href);
 }else if(!mobileHistorySame(base,initial)){
  history.pushState(mobileHistoryState(initial,++mobileHistorySequence),'',location.href);
 }
}
function mobileHistoryRecord(){
 if(!mobileHistoryEnabled()||!mobileHistoryReady||mobileHistoryRestoring)return;
 const next=mobileHistorySnapshot();
 if(mobileHistorySame(history.state?.[MOBILE_HISTORY_KEY],next))return;
 history.pushState(mobileHistoryState(next,++mobileHistorySequence),'',location.href);
}
function mobileHistoryBack(){
 const current=history.state?.[MOBILE_HISTORY_KEY];
 if(!mobileHistoryEnabled()||!mobileHistoryReady||!current||current.seq<=0)return false;
 history.back();
 return true;
}
function mobileHistoryApply(route){
 if(!mobileHistoryEnabled()||!route)return;
 mobileHistoryRestoring=true;
 try{
  const validProject=route.project&&data.projects.some(p=>p.id===route.project);
  const targetProject=validProject?route.project:null;
  const validConvo=targetProject&&route.convo&&
   data.convos.some(c=>c.id===route.convo&&c.project===targetProject);
  project=targetProject;
  convo=validConvo?route.convo:null;
  let target=route.view;
  if(!['projects','conversations','chat','files','pins','projectpins'].includes(target))
   target='projects';
  if(!project&&target!=='projects')target='projects';
  if(target==='chat'&&!convo)target='conversations';
  if(target==='pins'&&!convo)target='conversations';
  switchView(target);
  if(target==='chat'){
   syncMessages(true);
   connectRealtime(convo);
  }
  if(target==='files')void explorerLoad(explorer.path||'');
  saveWorkplace();
 }finally{mobileHistoryRestoring=false}
}
window.addEventListener('popstate',event=>{
 if(!mobileHistoryReady||!mobileHistoryEnabled())return;
 const route=event.state?.[MOBILE_HISTORY_KEY];
 if(!route||!Number.isSafeInteger(route.seq))return;
 mobileHistorySequence=route.seq;
 mobileHistoryApply(route);
});
