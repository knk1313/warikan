import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../app.html',import.meta.url),'utf8');
const rule=s=>html.split('\n').flatMap(l=>l.split('}')).find(r=>r.startsWith(s+'{'))||'';
test('keeps every button label on one line and never lets a neighbor squeeze it; a label wider than the screen is cut with an ellipsis',()=>{for(const p of['white-space:nowrap','flex:none','max-width:100%','text-overflow:ellipsis'])assert.ok(rule('button').includes(p),p)});
test('gives the event title its own line, so that the invitation button never sits beside a multi-line title',()=>{assert.match(html,/<h1 id="ename"><\/h1>\n<div class="row sp"><p class="sub" id="etotal">/)});
test('says nothing about the split total until an amount is entered, because zero equal to zero is not a useful match',()=>{assert.ok(html.includes("$('rest').textContent=!(a>0)?''"))});
test('picks the payer from a pull-down and the targets from a checklist, because member buttons spread over many lines; the three currencies stay as buttons',()=>{assert.match(html,/<select id="payer">/);assert.ok(html.includes('type="checkbox" id="t-${esc(m.id)}"'));assert.doesNotMatch(html,/id="payers"/);assert.match(html,/<div class="three" id="curs"/)});
