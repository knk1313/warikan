import {DurableObject} from 'cloudflare:workers';
import {authorize,loginInfo} from './auth.js';
const json=(b,s=200)=>Response.json(b,{status:s,headers:{'cache-control':'no-store'}});
const str=(v,n)=>typeof v==='string'&&v.length<=n;
const pos=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<=max;
const ID=/^[a-f0-9]{32}$/,MID=/^[a-f0-9]{8}$/;

function cleanEvent(e){
  if(!e||!str(e.name,60)||!e.name.trim()||!Array.isArray(e.members)||e.members.length<2||e.members.length>30)return null;
  if(!e.members.every(m=>m&&MID.test(m.id)&&str(m.name,20)&&m.name)||new Set(e.members.map(m=>m.id)).size!==e.members.length)return null;
  if(!pos(e.rates?.EUR,1e5)||!pos(e.rates?.USD,1e5))return null;
  return{name:e.name,members:e.members.map(({id,name})=>({id,name})),rates:{EUR:e.rates.EUR,USD:e.rates.USD},created:Number(e.created)||Date.now()};
}
function cleanExpense(x,id,ev){
  const ids=new Set(ev.members.map(m=>m.id));
  if(!x||!['pay','transfer'].includes(x.kind)||!['JPY','EUR','USD'].includes(x.cur)||!str(x.memo,60)||!pos(x.amount,1e9)||!pos(x.at,1e14)||!ids.has(x.payer))return null;
  if(!Array.isArray(x.targets)||!x.targets.length||new Set(x.targets).size!==x.targets.length||!x.targets.every(t=>ids.has(t)))return null;
  if(x.kind==='transfer'&&(x.targets.length!==1||x.cur!=='JPY'))return null;
  let custom=null;
  if(x.custom){custom={};let sum=0;for(const t of x.targets){const v=x.custom[t];if(typeof v!=='number'||!(v>=0&&v<=1e9))return null;custom[t]=v;sum+=v}if(Math.abs(sum-x.amount)>.01)return null}
  return{id,kind:x.kind,memo:x.memo,payer:x.payer,cur:x.cur,amount:x.amount,targets:x.targets,custom,at:x.at};
}

export class EventRoom extends DurableObject{
  async read(){
    const event=await this.ctx.storage.get('event');if(!event)return null;
    return{event,expenses:[...(await this.ctx.storage.list({prefix:'x:'})).values()]};
  }
  async create(event){await this.ctx.storage.put('event',event)}
  async saveEvent(event,rev=0){
    const s=await this.read();if(!s)return 404;const now=s.event.rev||0;if(rev!==now)return 412;
    const ids=new Set(event.members.map(m=>m.id));
    if(s.expenses.some(x=>!ids.has(x.payer)||x.targets.some(t=>!ids.has(t))))return 409;
    await this.ctx.storage.put('event',{...event,created:s.event.created,rev:now+1});return 200;
  }
  async put(id,body){
    const s=await this.read();if(!s)return 404;
    const x=cleanExpense(body,id,s.event);if(!x)return 400;
    if(s.expenses.length>=1000&&!s.expenses.some(o=>o.id===id))return 409;
    await this.ctx.storage.put('x:'+id,x);return 200;
  }
  async del(id){if(!await this.ctx.storage.get('event'))return 404;await this.ctx.storage.delete('x:'+id);return 200}
}

const ERR={400:'入力の内容を確かめてください。',404:'見つかりません。',409:'記録に使われているメンバーは外せません。または件数が上限です。',412:'ほかの人が先に変えました。もう一度お試しください。'};
const reply=c=>c===200?json({ok:true}):json({error:ERR[c]},c);

export default{async fetch(req,env){
  const denied=await authorize(req,env);if(denied)return denied;
  const p=new URL(req.url).pathname.split('/').filter(Boolean),m=req.method;
  if(p[0]!=='api')return env.ASSETS.fetch(req);
  if(p[1]==='login'&&m==='GET')return loginInfo(env);
  if(p[1]==='rates'&&m==='GET'){
    try{const r=await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=JPY,USD',{cf:{cacheTtl:3600,cacheEverything:true},signal:AbortSignal.timeout(3000)});
      const{rates}=await r.json();if(!pos(rates?.JPY,1e5)||!pos(rates?.USD,1e5))throw 0;
      return json({EUR:Math.round(rates.JPY*100)/100,USD:Math.round(rates.JPY/rates.USD*100)/100});
    }catch{return json({error:'レートを取得できませんでした。'},502)}
  }
  if(p[1]!=='events')return json({error:ERR[404]},404);
  let body;
  if(m==='POST'||m==='PUT'){const t=await req.text();if(t.length>20000)return reply(400);try{body=JSON.parse(t)}catch{return reply(400)}}
  const room=id=>env.ROOMS.get(env.ROOMS.idFromName(id));
  if(p.length===2&&m==='POST'){const e=cleanEvent(body);if(!e)return reply(400);const id=crypto.randomUUID().replaceAll('-','');await room(id).create(e);return json({id})}
  if(!ID.test(p[2]||''))return reply(404);
  const r=room(p[2]);
  if(p.length===3&&m==='GET'){const s=await r.read();return s?json(s):reply(404)}
  if(p.length===3&&m==='PUT'){const e=cleanEvent(body);return reply(e?await r.saveEvent(e,body.rev):400)}
  if(p.length===5&&p[3]==='expenses'&&ID.test(p[4])){if(m==='PUT')return reply(await r.put(p[4],body));if(m==='DELETE')return reply(await r.del(p[4]))}
  return reply(404);
}};
