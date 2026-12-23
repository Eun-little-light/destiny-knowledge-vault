// 보관소 번지 로그인: /auth/* 로그인·로그아웃, /api/guardian 닉네임·캠페인 완료·연 지식, /api/collection 수집품 소지 기록
// 정적 파일은 그대로 assets가 내보내고, 이 Worker는 /auth/*, /api/*에서만 먼저 돈다
import {LORE} from './lore-records.mjs'
const api='https://www.bungie.net/Platform/'
const encoder=new TextEncoder()
// 캠페인 완료 기준 (번지 매니페스트 확인)
// rec: 업적 기록이 완료면 완료. 빛의 저편·마녀 여왕·빛의 추락은 캠페인 제3장, 최후의 형체는 '미래를 밝히는 빛'(캠페인과 적출 완료 후 창백한 심장 귀환)
// act: 마지막 캠페인 임무를 한 번이라도 완료했으면 완료(현재 캐릭터의 활동 기록 기준)
export const CAMPAIGNS={
  redwar:{act:[553537971,1011304245]},          // 선택받은 자
  coo:{act:[2276204547]},                        // 오메가
  warmind:{act:[2718696427]},                    // 수천 명의 의지(임무)
  forsaken:{rec:[3003120420]},                   // 복수: 포세이큰 캠페인 완료
  shadowkeep:{act:[1517708944,778535230,2294600711,1326496189]}, // 저편
  beyond:{rec:[1209487294]},                     // 빛의 저편 - 제3장
  witchqueen:{rec:[2016548461]},                 // 마녀 여왕—제3장
  lightfall:{rec:[1194314956]},                  // 빛의 추락—제3장
  finalshape:{rec:[3288157334]},                 // 미래를 밝히는 빛
  edge:{rec:[3854636015]},                       // 운명의 경계에서
  renegades:{rec:[587536046]}                    // 저항자의 여정
}
const cookie=(name,value,seconds)=>'__Host-'+name+'='+value+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age='+seconds
function read(req,name){
  const prefix='__Host-'+name+'='
  return req.headers.get('Cookie')?.split(/; */).find(x=>x.startsWith(prefix))?.slice(prefix.length)
}
function reply(data,status=200,cookies=[]){
  const headers=new Headers({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'})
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
const recordDone=e=>Number.isInteger(e?.state)&&(!!(e.state&1)||!(e.state&(4|8|16|32)))
export function campaignState(records,activities){
  const sources=[records.profileRecords?.data,...Object.values(records.characterRecords?.data||{})].filter(Boolean)
  const out={}
  for(const [id,rule] of Object.entries(CAMPAIGNS)){
    if(rule.rec){
      const seen=rule.rec.flatMap(h=>sources.map(s=>s.records?.[h]).filter(Boolean))
      out[id]=seen.length?seen.some(recordDone):null
    }else{
      if(!activities)out[id]=null
      else out[id]=rule.act.some(h=>(activities.get(h)||0)>0)
    }
  }
  return out
}
// 수집품: 번지 수집품 상태 비트(1 = 아직 얻지 않음, 4 = 목록에 숨김). 한 캐릭터라도 얻었으면 소지한 것으로 본다
// 지식: 지식 글을 여는 업적이 완료면 연 것으로 본다. 해시는 36진수로 줄여 보낸다
const join=list=>list.sort((a,b)=>a-b).map(n=>n.toString(36)).join(' ')
export function ownership(records){
  const seen=new Map()
  for(const s of [records.profileCollectibles?.data,...Object.values(records.characterCollectibles?.data||{})]){
    for(const [h,c] of Object.entries(s?.collectibles||{})){
      if(!Number.isInteger(c?.state))continue
      const now=!(c.state&1)?2:c.state&4?0:1
      if(!(seen.get(h)>=now))seen.set(h,now)
    }
  }
  if(!seen.size)return null
  const got=[],not=[],hid=[]
  for(const [h,v] of seen)(v===2?got:v===1?not:hid).push(Number(h))
  return {got:join(got),not:join(not),hid:join(hid)}
}
export function openedLore(records){
  const lore=new Set()
  for(const s of [records.profileRecords?.data,...Object.values(records.characterRecords?.data||{})])
    for(const [h,r] of Object.entries(s?.records||{}))if(LORE.has(h)&&recordDone(r))lore.add(Number(h))
  return join([...lore])
}
// [이름, 배너, 문양, 배경색]: data/emblems.js와 같은 순서
export function emblemOf(item){
  const path=p=>/^\/[\w/.-]+$/.test(p||'')?p:'',banner=path(item?.secondarySpecial),c=item?.backgroundColor||{}
  return banner?[item.displayProperties?.name||'',banner,path(item.secondaryOverlay),`rgb(${[c.red,c.green,c.blue].map(n=>Number(n)||0)})`]:null
}
async function guardian(req,url,env,collection=false){
  let data=await unseal(env,url.origin,read(req,'guardian'))
  if(!data)return reply({signedIn:false},200,[clear])
  const cookies=[]
  async function refresh(){
    if(!data.refresh||!(data.refreshExpires>Date.now()))throw Error('expired')
    data=await renew(env,data)
    cookies.length=0
    cookies.push(await seal(env,url.origin,data))
  }
  async function get(path,retry=true){
    if(!(data.expires>Date.now()+60000)&&data.refresh)await refresh()
    const response=await fetch(api+path,{headers:{'X-API-Key':env.BUNGIE_API_KEY,Authorization:'Bearer '+data.access},redirect:'manual',signal:AbortSignal.timeout(14000)})
    if(response.status===401){
      if(retry&&data.refresh){await refresh();return get(path,false)}
      throw Error('expired')
    }
    const result=await response.json()
    if(!response.ok||result.ErrorCode!==1||!result.Response)throw Error('bungie')
    return result.Response
  }
  try{
    // 기록과 수집품을 한 번에 받으면 응답이 너무 커져서 나눠 받는다. 계정 번호는 /api/guardian이 알려 준 것
    if(collection){
      const [,type,id]=/^(\d{1,3})\.(\d{1,20})$/.exec(url.searchParams.get('m')||'')||[]
      if(!id)return reply({error:'noProfile'},400,cookies)
      const own=ownership(await get('Destiny2/'+type+'/Profile/'+id+'/?components=800'))
      return reply({signedIn:true,own},200,cookies)
    }
    const user=await get('User/GetMembershipsForCurrentUser/')
    const profiles=(user.destinyMemberships||[]).filter(m=>/^\d+$/.test(m.membershipId)&&Number.isInteger(m.membershipType)&&(!m.crossSaveOverride||m.crossSaveOverride===m.membershipType))
    if(!profiles.length)return reply({error:'noProfile'},404,cookies)
    const preferred=url.searchParams.get('platform')
    const current=profiles.find(m=>String(m.membershipType)===preferred)||profiles.find(m=>m.membershipId===user.primaryMembershipId)||profiles[0]
    const base='Destiny2/'+current.membershipType+'/Profile/'+current.membershipId+'/'
    const records=await get(base+'?components=100,200,900')
    const ids=(records.profile?.data?.characterIds||[]).filter(x=>/^\d+$/.test(x))
    // 가장 최근에 플레이한 캐릭터가 장착한 문양. 못 받아도 로그인은 그대로 진행한다
    const recent=Object.values(records.characters?.data||{}).sort((a,b)=>String(b.dateLastPlayed).localeCompare(String(a.dateLastPlayed)))[0]
    const emblemJob=/^\d+$/.test(recent?.emblemHash)?get('Destiny2/Manifest/DestinyInventoryItemDefinition/'+recent.emblemHash+'/?lc=ko').then(emblemOf).catch(()=>null):null
    let activities=new Map()
    try{
      const lists=await Promise.all(ids.map(c=>get('Destiny2/'+current.membershipType+'/Account/'+current.membershipId+'/Character/'+c+'/Stats/AggregateActivityStats/')))
      for(const list of lists)for(const a of list.activities||[]){
        const n=a.values?.activityCompletions?.basic?.value||0
        activities.set(a.activityHash,(activities.get(a.activityHash)||0)+n)
      }
    }catch(e){if(e.message==='expired')throw e;activities=null}
    return reply({signedIn:true,name:current.bungieGlobalDisplayName||current.displayName||'수호자',platform:current.membershipType,platforms:profiles.map(m=>m.membershipType),campaigns:campaignState(records,activities),member:current.membershipType+'.'+current.membershipId,lore:openedLore(records),emblem:await emblemJob},200,cookies)
  }catch(e){
    if(e.message==='expired')return reply({error:'expired'},401,[clear])
    return reply({error:'bungie'},502,cookies)
  }
}
export default {
  async fetch(req,env){
    const url=new URL(req.url),path=url.pathname,origin=url.origin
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
    if(path==='/api/guardian')return guardian(req,url,env)
    if(path==='/api/collection')return guardian(req,url,env,true)
    return reply({},404)
  }
}
