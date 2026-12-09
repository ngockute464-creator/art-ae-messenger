// Install conversation deletion controls within the app closure.
import {readFileSync,writeFileSync} from 'node:fs';
const path='public/app.js',anchor='function cp(){';
let app=readFileSync(path,'utf8');
if(app.split(anchor).length!==2)throw Error('Convo delete: integration anchor mismatch');
const client=readFileSync('server/convo-delete-client.js','utf8');
// Put the delete button in the header template, not in post-render DOM mutations.
const headerAnchor='${backButton}${pinButton}';
if(app.split(headerAnchor).length!==2)throw Error('Convo delete: chat header anchor mismatch');
const deleteButton="${view==='chat'&&convo?'<button type=\"button\" class=\"btn small headerNav artaeConvoDelete\" data-act=\"deleteConvo\" data-id=\"'+esc(convo)+'\" aria-label=\"Удалить разговор\" title=\"Удалить разговор\">🗑</button>':''}";
app=app.replace(headerAnchor,headerAnchor+deleteButton);
app=app.replace(anchor,client+'\n'+anchor);
new Function(app);
writeFileSync(path,app);
console.log('ART-AE: confirmed conversation deletion available');
