// 보관소 번지 로그인: /auth/* 로그인·로그아웃, /api/me 닉네임, 나머지 /api/*는 번지 기록을 그대로 전달(정리는 account.js)
// 정적 파일은 그대로 assets가 내보내고, 이 Worker는 /auth/*, /api/*에서만 먼저 돈다
const api='https://www.bungie.net/Platform/',api1='https://www.bungie.net/d1/Platform/'
const encoder=new TextEncoder()
// API 응답에는 _headers가 붙지 않으므로 여기서 같은 보호를 붙인다
const SHIELD={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'Cross-Origin-Resource-Policy':'same-origin','Strict-Transport-Security':'max-age=31536000'}
// 다른 사이트의 화면이 부른 요청인지. 이 머리글을 보내지 않는 옛 브라우저는 통과시킨다
const foreign=req=>['cross-site','same-site'].includes(req.headers.get('Sec-Fetch-Site'))
// 한 접속지에서 1분에 너무 많이 부르면 번지에 묻지 않는다(wrangler.jsonc의 ratelimits). 제한 기능이 없거나 고장 나면 막지 않는다
async function crowded(req,limiter){
  try{return !(await limiter.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'})).success}catch{return false}
}
const cookie=(name,value,seconds)=>'__Host-'+name+'='+value+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age='+seconds
function read(req,name){
  const prefix='__Host-'+name+'='
  return req.headers.get('Cookie')?.split(/; */).find(x=>x.startsWith(prefix))?.slice(prefix.length)
}
function reply(data,status=200,cookies=[]){
  const headers=new Headers(SHIELD)
  for(const c of cookies)headers.append('Set-Cookie',c)
  if(status===303){headers.set('Location',data);return new Response(null,{status,headers})}
  return Response.json(data,{status,headers})
}
async function sessionKey(env,origin){
  const material=await crypto.subtle.importKey('raw',encoder.encode(env.BUNGIE_CLIENT_SECRET),'HKDF',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:encoder.encode(origin),info:encoder.encode('vault-session-v1')},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function seal(env,origin,session){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await sessionKey(env,origin),encoder.encode(JSON.stringify(session)))
  const value=btoa(String.fromCharCode(...iv,...new Uint8Array(cipher)))
  if(value.length>3900)throw Error('session too large')
  const until=Math.max(session.refreshExpires||0,session.expires)
  return cookie('guardian',value,Math.max(1,Math.floor((until-Date.now())/1000)))
}
async function unseal(env,origin,value){
  if(!value||value.length>3900)return
  try{
    const bytes=Uint8Array.from(atob(value),c=>c.charCodeAt(0))
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await sessionKey(env,origin),bytes.slice(12))
    const data=JSON.parse(new TextDecoder().decode(plain))
    if(data.expires>Date.now()||(data.refresh&&data.refreshExpires>Date.now()))return data
  }catch{return}
}
// 액세스 토큰은 1시간. 리프레시 토큰(기밀 클라이언트, 최대 90일)으로 로그인을 이어 간다
function session(result){
  const ttl=Math.min(3600,Number(result.expires_in))
  if(!result.access_token||!(ttl>0))return
  const data={access:result.access_token,expires:Date.now()+ttl*1000}
  const keep=Math.min(90*86400,Number(result.refresh_expires_in))
  if(result.refresh_token&&keep>0){data.refresh=result.refresh_token;data.refreshExpires=Date.now()+keep*1000}
  return data
}
function token(env,body){
  return fetch('https://www.bungie.net/platform/app/oauth/token/',{
    method:'POST',redirect:'manual',
    headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},
    body:new URLSearchParams({...body,client_id:String(env.BUNGIE_CLIENT_ID).trim(),client_secret:env.BUNGIE_CLIENT_SECRET.trim()}).toString(),signal:AbortSignal.timeout(12000)
  })
}
async function renew(env,data){
  const response=await token(env,{grant_type:'refresh_token',refresh_token:data.refresh})
  if(response.status>=500)throw Error('bungie')
  const result=await response.json().catch(()=>({}))
  const next=response.ok&&session(result)
  if(!next)throw Error('expired')
  if(!next.refresh){next.refresh=data.refresh;next.refreshExpires=data.refreshExpires}
  return next
}
const clear=cookie('guardian','',0),clearState=cookie('flow','',0)
async function callback(req,url,env){
  const code=url.searchParams.get('code'),state=read(req,'flow')
  const fail=reason=>reply('/?login='+reason+'#home',303,[clearState])
  if(!state||state!==url.searchParams.get('state'))return fail('invalid')
  if(!code)return fail('cancel')
  if(await crowded(req,env.LOGIN_LIMIT))return fail('upstream')
  let stage='service'
  try{
    const response=await token(env,{grant_type:'authorization_code',code})
    if(response.status>=500)return fail('upstream')
    if(response.status>=300&&response.status<400)return fail('redirect')
    stage='response'
    const result=await response.json()
    if(result.error==='invalid_client')return fail('client')
    if(result.error==='invalid_grant')return fail('grant')
    const data=response.ok&&session(result)
    if(!data)return fail('failed')
    stage='session'
    return reply('/?login=ok#home',303,[clearState,await seal(env,url.origin,data)])
  }catch{return fail(stage)}
}
// 몇 MB짜리 번지 응답은 풀지 않고 압축된 그대로 브라우저로 흘려보낸다. 고르고 정리하는 일은 브라우저가 한다(무료 요금제의 실행 시간 10ms를 지키려는 것)
function stream(response,cookies){
  if(!response.ok||!/json/.test(response.headers.get('Content-Type')||''))throw Error('bungie')
  const headers=new Headers({'Content-Type':'application/json; charset=utf-8',...SHIELD})
  const packed=response.headers.get('Content-Encoding')
  if(packed)headers.set('Content-Encoding',packed)
  for(const c of cookies)headers.append('Set-Cookie',c)
  return new Response(response.body,{headers})
}
// [이름, 배너, 문양, 배경색]: data/emblems.js와 같은 순서
export function emblemOf(item){
  const path=p=>/^\/[\w/.-]+$/.test(p||'')?p:'',banner=path(item?.secondarySpecial),c=item?.backgroundColor||{}
  return banner?[item.displayProperties?.name||'',banner,path(item.secondaryOverlay),`rgb(${[c.red,c.green,c.blue].map(n=>Number(n)||0)})`]:null
}
// 번지에 묻는 것들. m은 /api/me가 알려 준 계정, c는 캐릭터 번호, h는 문양 해시. /api/d1-*는 데스티니 1 기록
const number=v=>/^\d{1,20}$/.test(v||'')
const ASK={
  '/api/records':(m)=>m&&'Destiny2/'+m[1]+'/Profile/'+m[2]+'/?components=100,200,900',
  '/api/activities':(m,q)=>m&&number(q.get('c'))&&'Destiny2/'+m[1]+'/Account/'+m[2]+'/Character/'+q.get('c')+'/Stats/AggregateActivityStats/',
  '/api/collection':(m)=>m&&'Destiny2/'+m[1]+'/Profile/'+m[2]+'/?components=800',
  '/api/d1-stats':(m)=>m&&'Destiny/Stats/Account/'+m[1]+'/'+m[2]+'/',
  '/api/d1-activities':(m,q)=>m&&number(q.get('c'))&&'Destiny/Stats/AggregateActivityStats/'+m[1]+'/'+m[2]+'/'+q.get('c')+'/',
  '/api/emblem':(m,q)=>number(q.get('h'))&&'Destiny2/Manifest/DestinyInventoryItemDefinition/'+q.get('h')+'/?lc=ko'
}
async function guardian(req,url,env){
  let data=await unseal(env,url.origin,read(req,'guardian'))
  if(!data)return reply({signedIn:false},200,[clear])
  const cookies=[]
  async function refresh(){
    if(!data.refresh||!(data.refreshExpires>Date.now()))throw Error('expired')
    data=await renew(env,data)
    cookies.length=0
    cookies.push(await seal(env,url.origin,data))
  }
  async function call(path,wait,retry=true){
    if(!(data.expires>Date.now()+60000)&&data.refresh)await refresh()
    const response=await fetch((path.startsWith('Destiny/')?api1:api)+path,{headers:{'X-API-Key':env.BUNGIE_API_KEY,Authorization:'Bearer '+data.access},redirect:'manual',signal:AbortSignal.timeout(wait)})
    if(response.status===401){
      if(retry&&data.refresh){await refresh();return call(path,wait,false)}
      throw Error('expired')
    }
    return response
  }
  async function get(path){
    const response=await call(path,14000),result=await response.json()
    if(!response.ok||result.ErrorCode!==1||!result.Response)throw Error('bungie')
    return result.Response
  }
  try{
    if(url.pathname!=='/api/me'){
      const path=ASK[url.pathname](/^(\d{1,3})\.(\d{1,20})$/.exec(url.searchParams.get('m')||''),url.searchParams)
      if(!path)return reply({error:'noProfile'},400,cookies)
      if(url.pathname==='/api/emblem')return reply({emblem:emblemOf(await get(path))},200,cookies)
      return stream(await call(path,28000),cookies)
    }
    const user=await get('User/GetMembershipsForCurrentUser/')
    // 데스티니 1은 Xbox(1)와 PlayStation(2)에만 있었다. 교차 저장으로 가려진 계정에도 기록이 남아 있다
    const d1=(user.destinyMemberships||[]).filter(m=>/^\d+$/.test(m.membershipId)&&(m.membershipType===1||m.membershipType===2)).map(m=>m.membershipType+'.'+m.membershipId)
    const profiles=(user.destinyMemberships||[]).filter(m=>/^\d+$/.test(m.membershipId)&&Number.isInteger(m.membershipType)&&(!m.crossSaveOverride||m.crossSaveOverride===m.membershipType))
    if(!profiles.length)return reply({error:'noProfile'},404,cookies)
    const preferred=url.searchParams.get('platform')
    const current=profiles.find(m=>String(m.membershipType)===preferred)||profiles.find(m=>m.membershipId===user.primaryMembershipId)||profiles[0]
    return reply({signedIn:true,name:current.bungieGlobalDisplayName||current.displayName||'수호자',platform:current.membershipType,platforms:profiles.map(m=>m.membershipType),member:current.membershipType+'.'+current.membershipId,d1},200,cookies)
  }catch(e){
    if(e.message==='expired')return reply({error:'expired'},401,[clear])
    return reply({error:'bungie'},502,cookies)
  }
}
export default {
  async fetch(req,env){
    const url=new URL(req.url),path=url.pathname,origin=url.origin
    if(path.startsWith('/api/')){
      if(foreign(req))return reply({},403)
      if(await crowded(req,env.API_LIMIT))return reply({error:'busy'},429)
    }
    if(path==='/auth/logout'){
      if(req.method!=='POST'||req.headers.get('Origin')!==origin)return reply({},403)
      return reply({signedIn:false},200,[clear,clearState])
    }
    if(req.method!=='GET')return reply({},405)
    if(!env.BUNGIE_API_KEY||!env.BUNGIE_CLIENT_SECRET||!env.BUNGIE_CLIENT_ID){
      const missing=['BUNGIE_API_KEY','BUNGIE_CLIENT_SECRET','BUNGIE_CLIENT_ID'].filter(k=>!env[k])
      console.warn('설정되지 않은 값: '+missing.join(', '))
      return path.startsWith('/auth/')?reply('/?login=setup#home',303):reply({error:'setup'},503)
    }
    if(path==='/auth/login'){
      const state=crypto.randomUUID()
      return reply('https://www.bungie.net/en/OAuth/Authorize?'+new URLSearchParams({client_id:String(env.BUNGIE_CLIENT_ID).trim(),response_type:'code',state}),303,[cookie('flow',state,600)])
    }
    if(path==='/auth/callback')return callback(req,url,env)
    if(path==='/api/me'||Object.hasOwn(ASK,path))return guardian(req,url,env)
    return reply({},404)
  }
}
