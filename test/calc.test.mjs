import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
const src=readFileSync(new URL('../app.html',import.meta.url),'utf8').split('/*CALC*/')[1].split('/*END*/')[0];
const {summarize,transfers,parseNum}=new Function(src+';return{summarize,transfers,parseNum}')();
const ev=n=>({members:[...'ABCDEFGH'].slice(0,n).map(id=>({id})),rates:{EUR:170,USD:160}});
const pay=(payer,amount,targets,o={})=>({kind:'pay',payer,amount,targets:[...targets],cur:'JPY',custom:null,...o});
const run=(n,xs)=>{const r=summarize(ev(n),xs);return{...r,t:transfers(r.per)}};
test('settles three people with two transfers when two of them paid',()=>{
  assert.deepEqual(run(3,[pay('A',9000,'ABC'),pay('B',3000,'ABC')]).t,[{from:'C',to:'A',yen:4000},{from:'B',to:'A',yen:1000}])});
test('charges the leftover yen of an even split to the payer',()=>{const r=run(3,[pay('A',1000,'ABC')]);assert.equal(r.per.A.owe,334);assert.deepEqual(r.t.map(t=>t.yen),[333,333])});
test('charges the leftover yen to the payer even when the payer is not a target',()=>{const r=run(3,[pay('A',1001,'BC')]);assert.equal(r.per.A.owe,1);assert.equal(r.per.A.bal,1000)});
test('converts each custom euro share to yen with the event rate',()=>{const r=run(2,[pay('A',30,'AB',{cur:'EUR',custom:{A:10,B:20}})]);assert.equal(r.total,5100);assert.deepEqual(r.t,[{from:'B',to:'A',yen:3400}])});
test('leaves no transfers and keeps the total after a transfer is recorded',()=>{const r=run(2,[pay('A',1000,'AB'),{kind:'transfer',payer:'B',targets:['A'],amount:500,cur:'JPY'}]);assert.deepEqual(r.t,[]);assert.equal(r.total,1000)});
test('minimizes transfers by splitting members into groups that sum to zero',()=>{const per=Object.fromEntries([-5,-4,-3,3,4,5].map((bal,i)=>['p'+i,{bal}]));assert.equal(transfers(per).length,3);
  const q=Object.fromEntries([-6,-4,5,5,-3,3].map((bal,i)=>['p'+i,{bal}]));assert.equal(transfers(q).length,4)});
test('brings every balance to zero for random payments',()=>{for(let k=0;k<300;k++){const xs=Array.from({length:8},()=>{const t=[...'ABCDEFGH'].filter(()=>Math.random()<.6);return pay('ABCDEFGH'[k%8],1+Math.floor(Math.random()*9999),t.length?t:['A'],{cur:['JPY','EUR','USD'][k%3]})});
  const r=run(8,xs),b=Object.fromEntries(Object.entries(r.per).map(([i,p])=>[i,p.bal]));for(const t of r.t){assert.ok(t.yen>0);b[t.from]+=t.yen;b[t.to]-=t.yen}assert.ok(Object.values(b).every(v=>v===0));assert.ok(r.t.length<8)}});
test('reads full-width digits and commas, and rejects text',()=>{assert.equal(parseNum('１，２００'),1200);assert.ok(isNaN(parseNum('abc')))});
