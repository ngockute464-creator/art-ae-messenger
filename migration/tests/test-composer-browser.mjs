// Real browser geometry on the assembled chat markup and all compiled styles.
// No server, personal data or production credentials are used.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const {chromium,webkit}=await import(process.env.ARTAE_PLAYWRIGHT_MODULE||'playwright');
const app=readFileSync('public/app.js','utf8');
const css=readFileSync('public/styles.css','utf8')+'\n'+readFileSync('public/auth.css','utf8');
function section(start,end){
 const a=app.indexOf(start),b=app.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a,'Compiled template marker missing: '+start);
 return app.slice(a,b);
}
const chat=section('function chatView(){','function pinIndicator(');
const mic=section('function voiceMicButton(){',"root.addEventListener('pointerdown',voiceGestureStart");
const canSend=section('function composerHasSendableText(','function composerRefresh(');
const draft={text:'',files:[]};
const ctx={data:{messages:[],files:[]},convo:'demo',project:'project',
 cc:()=>({id:'demo',name:'Длинное название разговора'}),getDraft:()=>draft,
 esc:s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
 chatDraftItems:()=>[],chatFileDraftHtml:()=>'',voicePanel:()=>'',messageView:()=>'',
 document:{getElementById:()=>null}};
const markup=runInNewContext(canSend+'\n'+mic+'\n'+chat+'\nchatView()',ctx);
assert.doesNotMatch(markup,/data-composer-resize/);
assert.match(markup,/id="draft" rows="1"/);
const html='<!doctype html><html lang="ru"><head><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>'+css+'</style></head><body><div id="app"><div class="app mobile-chat"><header class="top"><button class="brand">АРТ-АЕ</button><div class="topright"><button class="btn small headerNav">Назад</button></div></header><div class="workspace"><main class="main"><div class="crumb"><h1>Разговор</h1></div><div class="split">'+markup+'</div></main></div></div></div></body></html>';
const controls=readFileSync('server/composer-controls.js','utf8');
const layout=readFileSync('server/composer-layout-client.js','utf8');
const viewport=section('function syncVisualViewport(){','function openModal(');
const bootstrap="const root=document.querySelector('#app');let openMenu=null;const getDraft=()=>({text:'',files:[]});const chatDraftItems=()=>[];\n"+viewport+'\n'+controls+'\n'+layout;
for(const [name,engine] of [['WebKit',webkit],['Chromium',chromium]]){
 const browser=await engine.launch({headless:true});
 try{
  for(const width of [320,375,390,430]){
   const context=await browser.newContext({viewport:{width,height:812},deviceScaleFactor:3,isMobile:true,hasTouch:true});
   const page=await context.newPage();
   const errors=[];
   page.on('pageerror',error=>errors.push(String(error)));
   await page.route('https://artae-test.invalid/',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:html}));
   await page.goto('https://artae-test.invalid/');
   await page.addScriptTag({content:bootstrap});
   const field=page.locator('#draft');
   const height=()=>field.evaluate(el=>el.getBoundingClientRect().height);
   async function geometry(action,phase){
    const g=await page.evaluate(action=>{
     const select=s=>document.querySelector(s),rect=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,height:r.height,top:r.top,bottom:r.bottom}};
     const line=select('.composeLine'),field=select('#draft'),attach=select('.composerAttach'),button=select(action),app=select('.app');
     const vv=window.visualViewport;
     return {viewport:{left:vv?.offsetLeft||0,right:(vv?.offsetLeft||0)+(vv?.width||innerWidth)},app:rect(app),line:rect(line),field:rect(field),attach:rect(attach),button:rect(button),font:getComputedStyle(field).fontSize,display:getComputedStyle(line).display,tracks:getComputedStyle(line).gridTemplateColumns,hidden:button.hidden,scroll:line.scrollWidth,client:line.clientWidth};
    },action);
    const label=name+' '+width+' '+phase+' '+JSON.stringify(g);
    assert.equal(g.display,'grid',label);
    assert.equal(g.font,'16px',label);
    assert.ok(!g.hidden&&g.button.width>=39,label);
    assert.ok(g.button.right<=g.viewport.right+1&&g.button.right<=g.app.right+1,label);
    assert.ok(g.attach.right<=g.button.left+1&&g.field.right<=g.attach.left+1,label);
    assert.ok(Math.abs(g.field.bottom-g.button.bottom)<=1&&Math.abs(g.attach.bottom-g.button.bottom)<=1,label);
    assert.ok(g.field.left>=g.viewport.left-1&&g.field.width>=100,label);
    assert.ok(g.scroll<=g.client+1,label);
    return g;
   }
   await geometry('.voiceMic','empty');
   const compact=await height();
   assert.equal(compact,40,'Empty field has one row');
   await field.focus();
   await field.fill('Первый текст');
   assert.equal(await height(),compact,'Short text stays one row');
   await field.press('End');
   await field.press('Enter');
   assert.equal(await field.inputValue(),'Первый текст\n');
   assert.ok(await height()>=compact+19,'An empty second line must grow the field');
   const twoLines=await height();
   await field.press('Enter');
   assert.ok(await height()>=twoLines+19,'Third line must grow the field');
   await geometry('.composerSend','multiline');
   await field.fill('Текст '.repeat(130));
   const capped=await height();
   assert.ok(capped>=120&&capped<=140,'Six-line limit: '+capped);
   assert.ok(await field.evaluate(el=>el.scrollHeight>el.clientHeight&&getComputedStyle(el).overflowY==='auto'),'Long text scrolls internally');
   assert.ok(await field.evaluate(el=>el.scrollHeight-el.scrollTop-el.clientHeight<=2),'End of long text remains visible');
   await geometry('.composerSend','wrapped long input');
   await field.fill('Текст '.repeat(9));
   assert.ok(await height()>compact&&await height()<capped,'Soft wraps grow without Enter');
   await field.fill('Текст '.repeat(130));
   // Simulate reduced visible viewport height; not a real iOS system keyboard.
   await page.setViewportSize({width,height:400});
   await page.waitForFunction(()=>parseFloat(document.querySelector('#draft').style.height)<140);
   assert.ok(await height()<=120,'Reduced viewport caps editor height at 30%');
   assert.ok(await field.evaluate(el=>el.scrollHeight-el.scrollTop-el.clientHeight<=2),'Caret remains visible after viewport shrinks');
   await geometry('.composerSend','reduced viewport');
   await page.setViewportSize({width,height:812});
   await page.waitForFunction(expected=>parseFloat(document.querySelector('#draft').style.height)>=expected-1,capped);
   await field.fill('Короткий текст');
   assert.equal(await height(),compact,'Deleting text shrinks to one row');
   assert.equal(await field.evaluate(el=>el.scrollTop),0,'Short field has no scroll');
   await field.fill('Первая\nВторая\nТретья');
   assert.ok(await height()>compact);
   // Normal optimistic-send path clears the value and calls composerRefresh.
   await page.evaluate(()=>{document.querySelector('#draft').value='';composerRefresh()});
   assert.equal(await height(),compact,'Sending collapses editor');
   await geometry('.voiceMic','cleared after send');
   // Auto-growth must not pull the most recent messages offscreen or
   // force someone reading older messages to jump to the bottom.
   await page.evaluate(()=>{
    const list=document.querySelector('#msgscroll');
    list.innerHTML=Array.from({length:50},(_,i)=>'<div style="flex:none;height:40px">Message '+i+'</div>').join('');
    list.scrollTop=list.scrollHeight;
   });
   await field.fill('Первая\nВторая\nТретья');
   assert.ok(await page.locator('#msgscroll').evaluate(el=>el.scrollHeight-el.scrollTop-el.clientHeight<=2),'Newest message remains visible');
   await page.locator('#msgscroll').evaluate(el=>el.scrollTop=100);
   await field.fill('Первая\nВторая\nТретья\nЧетвертая');
   assert.ok(await page.locator('#msgscroll').evaluate(el=>Math.abs(el.scrollTop-100)<=2),'Reading position is preserved');
   await field.fill('');
   // A previous manual expansion must not be loaded from storage.
   await page.evaluate(()=>localStorage.setItem('artae-composer-height-v1','280'));
   await page.reload();
   await page.addScriptTag({content:bootstrap});
   assert.equal(await height(),compact,'Obsolete manual height ignored');
   // Rerender with a saved draft, including a trailing newline.
   await page.evaluate(()=>{
    const root=document.querySelector('#app');root.innerHTML=root.innerHTML;
    document.querySelector('#draft').value='Сохраненный\nчерновик\n';
   });
   await page.waitForFunction(()=>document.querySelector('#draft').getBoundingClientRect().height>40);
   assert.equal(await field.inputValue(),'Сохраненный\nчерновик\n');
   await field.fill('');
   await geometry('.voiceMic','cleared');
   await page.evaluate(()=>{
    const line=document.querySelector('.composeLine');line.classList.add('voice-holding');
    line.querySelector('.voiceHoldStatus').hidden=false;
   });
   const voice=await page.evaluate(()=>{
    const line=document.querySelector('.composeLine'),bar=line.querySelector('.voiceHoldStatus'),mic=line.querySelector('.voiceMic');
    const a=bar.getBoundingClientRect(),b=mic.getBoundingClientRect(),r=line.getBoundingClientRect();
    return {barRight:a.right,micLeft:b.left,micRight:b.right,viewport:visualViewport.width,scroll:line.scrollWidth,client:line.clientWidth,width:r.width};
   });
   assert.ok(voice.barRight<=voice.micLeft+3&&voice.micRight<=voice.viewport+1&&voice.scroll<=voice.client+4,JSON.stringify(voice));
   assert.deepEqual(errors,[],name+' '+width+' JS errors');
   await context.close();
   console.log('COMPOSER_BROWSER_OK',name,width,'empty,newline,soft_wrap,cap,scroll,shrink,send,restore,old_preference_ignored,voice');
  }
  const desktop=await browser.newContext({viewport:{width:1440,height:900}});
  try{
   const page=await desktop.newPage();
   const desktopHtml=html.replace('<div class="split">','<div class="split"><aside class="convos"></aside>').replace(markup+'</div>',markup+'<aside class="desktopRail"></aside></div>');
   await page.route('https://artae-test.invalid/',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:desktopHtml}));
   await page.goto('https://artae-test.invalid/');
   await page.addScriptTag({content:bootstrap});
   const field=page.locator('#draft');
   const height=()=>field.evaluate(el=>el.getBoundingClientRect().height);
   await field.fill('Короткий текст');
   assert.equal(await height(),40);
   await field.press('Enter');
   assert.ok(await height()>=59,'Desktop newline grows field');
   await field.fill('Текст '.repeat(400));
   assert.ok(await height()<=140&&await height()>=120,'Desktop height cap');
   const buttons=await page.evaluate(()=>{
    const f=document.querySelector('#draft').getBoundingClientRect();
    const a=document.querySelector('.composerAttach').getBoundingClientRect();
    const b=document.querySelector('.composerSend').getBoundingClientRect();
    return {f:f.bottom,a:a.bottom,b:b.bottom};
   });
   assert.ok(Math.abs(buttons.f-buttons.b)<=1&&Math.abs(buttons.a-buttons.b)<=1,'Desktop actions stay along bottom');
   await field.fill('');
   assert.equal(await height(),40);
   console.log('COMPOSER_BROWSER_OK',name,'desktop 1440','newline,cap,shrink,bottom_actions');
  }finally{await desktop.close()}
 }finally{await browser.close()}
}
