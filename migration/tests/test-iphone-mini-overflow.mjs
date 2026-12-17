import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync('public/styles.css','utf8');
const layout=readFileSync('server/composer-layout.css','utf8');
for(const selector of ['.workspace,','.main,','.split,','.chat{','.composeLine{','.composeLine>textarea#draft{','.composeLine>.composerAttach','.composeLine>.voiceMic','.composeLine>.composerSend'])
 assert.ok(layout.includes(selector),selector);
assert.match(layout,/width:100%;max-width:100%;min-width:0/);
assert.match(layout,/grid-template-columns:minmax\(0,1fr\) 40px 40px/);
assert.doesNotMatch(layout,/overflow-x:\s*hidden/,'Do not mask overflowing controls');
assert.match(css,/@media\(max-width:390px\)/);
console.log('IPHONE_MINI_OVERFLOW_OK final_layout=true fixed_tracks=true actual_browser_test_separate=true');
