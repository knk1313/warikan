import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../app.html',import.meta.url),'utf8');
test('shows 割り勘 as the app name, and keeps warikan only for the repository, the address, and the ASCII-only login realm',()=>{assert.match(html,/<title>割り勘<\/title>/);assert.match(html,/<h1>割り勘<\/h1>/);assert.doesNotMatch(html,/warikan/i)});
test('uses generic placeholders without personal names or a specific place',()=>{for(const p of['例：旅行','例：Aさん、Bさん、Cさん','例：食事'])assert.ok(html.includes(`placeholder="${p}"`),p);assert.doesNotMatch(html,/ゆうた|沖縄/)});
