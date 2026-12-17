// Remove legacy long-press action-menu routing entirely.
// Browsers alone own contextmenu and text selection on message content.
// The app's explicit ··· buttons continue using data-act=toggleMenu.
import {readFileSync,writeFileSync} from 'node:fs';
const path='public/app.js';
let app=readFileSync(path,'utf8');
const start='// На сенсорном экране долгое нажатие открывает то же меню действий.';
const end="window.addEventListener('keydown',e=>{if(e.key==='Escape'";
const a=app.indexOf(start),b=app.indexOf(end,a);
if(a<0||b<=a||app.indexOf(start,a+1)>=0||app.indexOf(end,b+1)>=0)
 throw Error('Native selection patch: legacy handlers changed');
const previous=app.slice(a,b);
for(const token of ["root.addEventListener('pointerdown'","root.addEventListener('contextmenu'","holdTimer"])
 if(!previous.includes(token))throw Error('Native selection patch missing '+token);
app=app.slice(0,a)+
 '// Mobile native selection: no custom pointer, touch or contextmenu handlers on message surfaces.\n'+
 app.slice(b);
if(app.includes('holdTimer')||app.includes('holdTriggered'))throw Error('Legacy long-press state still present');
if(!app.includes("if(action==='toggleMenu'){toggleMessageMenuDom(el);return}"))
 throw Error('Explicit three-dot action menu is missing');
new Function(app);
writeFileSync(path,app);
console.log('ART-AE: only explicit three-dot controls open message menus');
