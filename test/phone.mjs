import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const worker=await import('data:text/javascript,'+encodeURIComponent(read('src/worker.js')
  .replace("import {DurableObject} from 'cloudflare:workers';",'class DurableObject{constructor(ctx){this.ctx=ctx}}')
  .replace("'./auth.js'",`'data:text/javascript,${encodeURIComponent(read('src/auth.js')).replaceAll("'",'%27')}'`)));
const script=read('app.html').split('<script>{')[1].split('}</script>')[0];
const AUTH='Basic '+Buffer.from('taro:pass').toString('base64');

export function server(){
  const rooms=new Map(),storage=()=>{const m=new Map();return{get:async k=>structuredClone(m.get(k)),put:async(k,v)=>{m.set(k,structuredClone(v))},
    delete:async k=>m.delete(k),list:async({prefix})=>new Map([...m].filter(([k])=>k.startsWith(prefix)))}};
  const ROOMS={idFromName:n=>n,get:n=>{if(!rooms.has(n))rooms.set(n,new worker.EventRoom({storage:storage()}));return rooms.get(n)}};
  const env={BASIC_USER:'taro',BASIC_PASS:'pass',ROOMS};
  const send=(method,path,body)=>worker.default.fetch(new Request('https://example.com'+path,{method,body,headers:{authorization:AUTH}}),env);
  const json=async(...a)=>(await send(...a)).json();
  return{send,read:id=>json('GET','/api/events/'+id),
    create:async names=>(await json('POST','/api/events',JSON.stringify({name:'旅行',members:names.map((name,i)=>({id:String(i).repeat(8),name})),rates:{EUR:170,USD:160}}))).id}}

export const settle=()=>new Promise(r=>setTimeout(r,20));

export async function phone(srv,id){
  const els={},timers=new Map(),net={online:true,loseReply:false};let now=0;
  const el=()=>({textContent:'',innerHTML:'',value:'',hidden:false,disabled:false,dataset:{},on:{},addEventListener(t,f){this.on[t]=f},querySelector:()=>el(),focus(){},select(){},scrollIntoView(){},reset(){}});
  const $=i=>els[i]??=el(),button=dataset=>({...el(),dataset,closest:s=>s==='button'||Object.keys(dataset).some(k=>s===`[data-${k}]`)?{dataset}:null});
  const fetch=async(url,o={})=>{if(!net.online)throw new TypeError('Failed to fetch');const r=await srv.send(o.method||'GET',url,o.body);
    if(net.loseReply&&o.method==='PUT'){net.loseReply=false;throw new TypeError('Failed to fetch')}return r};
  const setTimeout=(f,ms)=>{timers.set(++now,{f,ms});return now},clearTimeout=t=>timers.delete(t),store=new Map();
  new Function('document','window','location','localStorage','navigator','fetch','addEventListener','scrollTo','setTimeout','clearTimeout',script)(
    {getElementById:$,addEventListener(){},hidden:false,activeElement:null},{},{hash:'#e-'+id,href:'https://example.com/#e-'+id},
    {getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},{clipboard:{writeText:async()=>{}}},fetch,()=>{},()=>{},setTimeout,clearTimeout);
  await settle();
  const submit=async i=>{$(i).onsubmit({preventDefault(){},target:$(i)});await settle()};
  return{$,net,button,submit,tap:async(i,dataset)=>{$(i).onclick?.({target:button(dataset)});$(i).on.click?.({target:button(dataset)});await settle()},
    after:async ms=>{for(const[k,t]of[...timers])if(t.ms===ms){timers.delete(k);t.f()}await settle()},
    pay:async(amount,payer)=>{$('amount').value=amount;$('payer').onchange({target:{value:payer}});await submit('pay')}}}
