// Install screen History API integration after all other app overlays.
import {readFileSync,writeFileSync} from 'node:fs';
const path='public/app.js',anchor='function cp(){';
let app=readFileSync(path,'utf8');
if(app.split(anchor).length!==2)throw Error('Navigation: app integration anchor mismatch');
const client=readFileSync('server/navigation-client.js','utf8');
app=app.replace(anchor,client+'\n'+anchor);
new Function(app);
writeFileSync(path,app);
console.log('ART-AE: screen browser history enabled');
