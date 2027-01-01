import test from 'node:test';
import assert from 'node:assert/strict';
import {server,phone} from './phone.mjs';
const SHOWN=1800;
test('returns to its own name after コピーしました even when the button is pressed again before the message is gone',async()=>{const s=server(),p=await phone(s,await s.create(['A','B']));
  p.$('share').textContent='招待文をコピー';await p.tap('share',{});assert.equal(p.$('share').textContent,'コピーしました');await p.tap('share',{});await p.after(SHOWN);
  assert.equal(p.$('share').textContent,'招待文をコピー');await p.tap('share',{});assert.equal(p.$('share').textContent,'コピーしました')});
