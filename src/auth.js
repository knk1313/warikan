const deny=(status,text,headers={})=>new Response(text,{status,headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store',...headers}});
const digest=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));

async function same(a,b){
  const[x,y]=await Promise.all([digest(a),digest(b)]);
  let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];
  return diff===0;
}
function credentials(header){
  const m=/^basic +([A-Za-z0-9+/=]+)$/i.exec(header||'');if(!m)return null;
  try{return new TextDecoder().decode(Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0)))}catch{return null}
}

export async function authorize(req,env){
  if(!env.BASIC_USER||!env.BASIC_PASS)return deny(503,'ログインの設定が済んでいません。');
  const given=credentials(req.headers.get('authorization'));
  if(given!==null&&await same(given,`${env.BASIC_USER}:${env.BASIC_PASS}`))return null;
  return deny(401,'ログインが必要です。',{'www-authenticate':'Basic realm="warikan", charset="UTF-8"'});
}

export const loginInfo=env=>Response.json({id:env.BASIC_USER,password:env.BASIC_PASS},{headers:{'cache-control':'no-store'}});
