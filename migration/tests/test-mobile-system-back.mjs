import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync('server/mobile-history.js','utf8');
const patch=readFileSync('server/files-patch.mjs','utf8');
assert.match(patch,/mobileHistoryBootstrap\(\)/);
assert.match(patch,/mobileHistoryRecord\(\)/);
assert.match(patch,/mobileHistoryBack\(\)/);
assert.match(patch,/mobileHistoryClient=readFileSync/);
const entries=[{state:null}],events={};
let position=0,view='chat',project='p1',convo='c1',renders=0,connects=0,refreshes=0;
const history={
 get state(){return entries[position].state},
 pushState(state){entries.splice(++position);entries.push({state})},
 replaceState(state){entries[position]={state}},
 back(){if(position===0)return;position--;events.popstate?.({state:this.state})}
};
const data={projects:[{id:'p1'}],convos:[{id:'c1',project:'p1'},{id:'c2',project:'p1'}]};
const ctx={history,location:{href:'https://artae.example/'},data,
 window:{matchMedia:()=>({matches:true}),addEventListener:(name,fn)=>{events[name]=fn}},
 get view(){return view},set view(v){view=v},
 get project(){return project},set project(p){project=p},
 get convo(){return convo},set convo(c){convo=c},
 switchView(v){view=v;ctx.mobileHistoryRecord();renders++},
 syncMessages(){refreshes++},connectRealtime(){connects++},
 explorerLoad:async()=>{},saveWorkplace(){}
};
runInNewContext(source+'\nthis.mobileHistoryAPI={boot:mobileHistoryBootstrap,record:mobileHistoryRecord,back:mobileHistoryBack};',ctx);
const api=ctx.mobileHistoryAPI;
api.boot();
assert.equal(entries.length,3,'Restored chat gets projects, conversation list, chat entries');
assert.equal(history.state.artae_mobile_route_v1.view,'chat');
assert.equal(api.back(),true);
assert.equal(view,'conversations');
assert.equal(project,'p1');
assert.equal(convo,null);
api.back();
assert.equal(view,'projects');
assert.equal(project,null);
assert.equal(api.back(),false,'At root do not trap browser Back');
project='p1';convo='c2';view='chat';api.record();
assert.equal(history.state.artae_mobile_route_v1.convo,'c2');
assert.equal(entries.length,2,'New navigation discards future entries');
assert.equal(history.state.artae_mobile_route_v1.view,'chat');
api.back();
assert.equal(view,'projects');
assert.ok(renders>=3);
assert.equal(connects,0,'No reconnect on a non-chat restore');
console.log('MOBILE_SYSTEM_BACK_OK restored_deep_link=true hierarchy=true stack=true no_exit_from_chat=true');
