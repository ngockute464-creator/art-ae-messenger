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
 composerManualHeight:0,document:{getElementById:()=>null}};
const markup=runInNewContext(canSend+'\n'+mic+'\n'+chat+'\nchatView()',ctx);
assert.match(markup,/data-composer-resize/);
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
   const field=page.locator('#draft'),handle=page.locator('[data-composer-resize]');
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
    assert.ok(g.field.left>=g.viewport.left-1&&g.field.width>=100,label);
    assert.ok(g.scroll<=g.client+1,label);
    return g;
   }
   await geometry('.voiceMic','empty');
   await field.focus();
   await field.fill('Текст '.repeat(130));
   await geometry('.composerSend','long input');
   await field.fill('Короткий текст');
   const compact=await field.evaluate(el=>el.getBoundingClientRect().height);
   await handle.tap();
   await page.waitForFunction(()=>document.querySelector('[data-composer-resize]').getAttribute('aria-expanded')==='true');
   const expanded=await field.evaluate(el=>el.getBoundingClientRect().height);
   assert.ok(expanded>compact+40,name+' '+width+' tap expands '+compact+' -> '+expanded);
   await field.fill('Другой текст');
   assert.ok(await field.evaluate(el=>el.getBoundingClientRect().height)>=expanded-1,'Typing must preserve manual height');
   assert.equal(await field.inputValue(),'Другой текст');
   await geometry('.composerSend','expanded');
   // Simulate reduced visible viewport height; not a real iOS system keyboard.
   await page.setViewportSize({width,height:400});
   await page.waitForFunction(()=>parseFloat(document.querySelector('#draft').style.height)<220);
   await geometry('.composerSend','reduced viewport');
   await page.setViewportSize({width,height:812});
   await page.waitForFunction(expected=>parseFloat(document.querySelector('#draft').style.height)>=expected-1,expanded);
   await handle.tap();
   await page.waitForFunction(()=>document.querySelector('[data-composer-resize]').getAttribute('aria-expanded')==='false');
   assert.ok(await field.evaluate(el=>el.getBoundingClientRect().height)<=compact+1,'Collapse returns to automatic height');
   // Drag is tested with actual pointer events; touch toggle is tested above.
   const box=await handle.boundingBox();
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
   await page.mouse.down();
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2-85,{steps:5});
   await page.mouse.up();
   assert.ok(await field.evaluate(el=>el.getBoundingClientRect().height)>compact+40,'Drag increases height');
   assert.equal(await field.inputValue(),'Другой текст','Resize must not modify the draft');
   await geometry('.composerSend','dragged');
   await page.reload();
   await page.addScriptTag({content:bootstrap});
   assert.ok(await field.evaluate(el=>el.getBoundingClientRect().height)>compact+40,'Manual height restored after reload');
   await handle.tap();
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
   console.log('COMPOSER_BROWSER_OK',name,width,'empty,long,manual_resize,reduced_viewport,drag,persistence,voice');
  }
 }finally{await browser.close()}
}
