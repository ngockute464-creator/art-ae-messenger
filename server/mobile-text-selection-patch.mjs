// Run after the existing UI and conversation-delete build patches.
import {readFileSync,writeFileSync} from 'node:fs';
const path='public/app.js',cssPath='public/styles.css';
let app=readFileSync(path,'utf8');
function replaceOnce(from,to,label){
 const count=app.split(from).length-1;
 if(count!==1)throw Error('Mobile selection anchor '+label+': '+count);
 app=app.replace(from,to);
}
// Touching message text must not open the custom action menu after 550ms.
replaceOnce(
 "holdTimer=setTimeout(()=>{const button=[...root.querySelectorAll('.moreBtn')].find(b=>b.dataset.menu===key);if(button){toggleMessageMenuDom(button);holdTriggered=true}},550);",
 "holdTimer=null; /* Native long-press selects message text; ··· opens actions. */",
 'long press'
);
// Safari long-press contextmenu events on text must remain native.
replaceOnce(
 "if(btn){e.preventDefault();toggleMessageMenuDom(btn)}",
 "if(btn&&!e.target.closest?.('.msgtext')){e.preventDefault();toggleMessageMenuDom(btn)}",
 'context menu'
);
// Whole-message copy is a distinct action, never used for selecting a fragment.
replaceOnce(
 "return pinActions+menuEntry('editMessage','✎ Изменить сообщение',",
 "return pinActions+menuEntry('copyMessage','📋 Скопировать текст',`data-id=\"\${id}\"`)+menuEntry('editMessage','✎ Изменить сообщение',",
 'copy action'
);
const selectionClient=readFileSync('server/mobile-text-selection-client.js','utf8');
replaceOnce('function cp(){',selectionClient+'\nfunction cp(){','selection helpers');
new Function(app);
writeFileSync(path,app);
// The browser's own iOS/Android text selection must be enabled in the bubble.
let css=readFileSync(cssPath,'utf8');
css+='\n'+`
/* Native text selection, including iOS Safari callout and Android handles. */
.app .msgtext,.app .msgtext *:not(button):not(input):not(textarea),
.app .message .who,.app .message .when{
 -webkit-user-select:text!important;user-select:text!important;
 -webkit-touch-callout:default;
}
.app .msgtext{touch-action:pan-y pinch-zoom}
.app .moreBtn{-webkit-user-select:none;user-select:none}
`;
writeFileSync(cssPath,css);
console.log('ART-AE: mobile message selection and copy action enabled');
