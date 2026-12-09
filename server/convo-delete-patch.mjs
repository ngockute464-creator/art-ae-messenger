// Install conversation deletion controls within the app closure.
import {readFileSync,writeFileSync} from 'node:fs';
const path='public/app.js',anchor='function cp(){';
let app=readFileSync(path,'utf8');
if(app.split(anchor).length!==2)throw Error('Convo delete: integration anchor mismatch');
const client=readFileSync('server/convo-delete-client.js','utf8');
app=app.replace(anchor,client+'\n'+anchor);
new Function(app);
writeFileSync(path,app);
console.log('ART-AE: confirmed conversation deletion available');
