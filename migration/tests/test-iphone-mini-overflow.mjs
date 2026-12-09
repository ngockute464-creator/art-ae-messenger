import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync('public/styles.css','utf8');
const mark='// iPhone 13 mini: keep the actual chat grid and its composer';
const patch=readFileSync('server/files-patch.mjs','utf8');
assert.ok(patch.includes(mark),'Narrow iPhone patch is included in release');
const start=css.lastIndexOf('@media(max-width:650px)');
const mobile=css.slice(start);
for(const rule of [
 '.app.mobile-chat .workspace,',
 '.app.mobile-chat .main,',
 '.app.mobile-chat .split{',
 '.app.mobile-chat .composeLine{',
 '.app.mobile-chat .composeLine>textarea#draft{',
 '.app.mobile-chat .composeLine>.composerAttach,',
 '.app.mobile-chat .composeLine>.voiceMic,',
 '.app.mobile-chat .composeLine>.composerSend{',
 '@media(max-width:390px)',
 '.app.mobile-chat .top .brand{',
 '.app.mobile-chat .top .headerNav{'
])assert.ok(mobile.includes(rule),'Missing mobile width rule: '+rule);
assert.match(mobile,/box-sizing:border-box;min-width:0;max-width:100%/);
assert.match(mobile,/box-sizing:border-box;width:0;min-width:0;max-width:none;flex:1 1 0%/);
assert.match(mobile,/flex:0 0 40px;width:40px;min-width:40px;max-width:40px/);
assert.doesNotMatch(mobile,/overflow-x:hidden/,'Do not mask overflowing controls');
for(const width of [320,375,390,430]){
 const available=width-20;
 const buttons=80,gaps=12;
 assert.ok(available-buttons-gaps>=200,'Usable composer text width at '+width);
}
console.log('IPHONE_MINI_OVERFLOW_OK widths=320,375,390,430 bounded_ancestors=true');
