// Final layout integration after all other UI overlays.
import {readFileSync,writeFileSync} from 'node:fs';
const path='public/app.js',cssPath='public/styles.css';
let app=readFileSync(path,'utf8');
function once(from,to,label){
 if(app.split(from).length!==2)throw Error('Composer layout anchor: '+label);
 app=app.replace(from,to);
}
const handle='<button type="button" class="composerResize" data-composer-resize aria-controls="draft" aria-expanded="false" aria-label="Расширить поле ввода; перетащите для изменения высоты" title="Расширить поле ввода"><svg viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8l5-4 5 4M5 14h14"/></svg></button>';
once('<div class="composeLine">',handle+'<div class="composeLine">','resize handle markup');
const anchor="  document.documentElement.style.setProperty('--ts-viewport-top',Math.round(vv?.offsetTop??0)+'px');";
once(anchor,anchor+
 "\n  document.documentElement.style.setProperty('--ts-viewport-width',Math.floor(vv?.width??window.innerWidth)+'px');"+
 "\n  document.documentElement.style.setProperty('--ts-viewport-left',Math.max(0,Math.round(vv?.offsetLeft??0))+'px');"+
 "\n  document.documentElement.classList.toggle('artae-composer-viewport',document.activeElement?.id==='draft'&&window.matchMedia('(max-width:650px)').matches);",
 'visual viewport width and offset');
once('function cp(){',readFileSync('server/composer-layout-client.js','utf8')+'\nfunction cp(){','layout client');
new Function(app);
writeFileSync(path,app);
writeFileSync(cssPath,readFileSync(cssPath,'utf8')+'\n'+readFileSync('server/composer-layout.css','utf8'));
console.log('ART-AE: mobile Grid layout, 16px editor, visible viewport and portable height handle');
