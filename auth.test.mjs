import test from 'node:test'
import assert from 'node:assert/strict'
import {LORE} from './lore-records.js'
import worker from './worker.js'
import {campaignState,ownership,openedLore,CAMPAIGNS,loadAccount,loadOwnership} from './account.js'
const origin='https://vault.example.workers.dev'
const env={BUNGIE_CLIENT_SECRET:crypto.randomUUID(),BUNGIE_API_KEY:crypto.randomUUID(),BUNGIE_CLIENT_ID:'12345'}
const send=(path,cookie='',method='GET',from=origin)=>worker.fetch(new Request(origin+path,{headers:{Cookie:cookie,Origin:from},method}),env)
test('campaign state from records and activities',()=>{
 const r={profileRecords:{data:{records:{3003120420:{state:0},2016548461:{state:4}}}},characterRecords:{data:{a:{records:{3288157334:{state:1}}}}}}
 const s=campaignState(r,new Map([[2276204547,2],[553537971,0]]))
 assert.equal(s.forsaken,true);assert.equal(s.witchqueen,false);assert.equal(s.finalshape,true)
 assert.equal(s.coo,true);assert.equal(s.redwar,false);assert.equal(s.lightfall,null)
 assert.equal(campaignState(r,null).coo,null)
 assert.equal(Object.keys(CAMPAIGNS).length,16)
 assert.equal(s.d1,null)
 const o=campaignState(r,null,new Map([[1403880578,1],[3568014988,2],[157980450,0]]))
 assert.deepEqual([o.d1,o.tdb,o.how,o.ttk,o.roi],[true,false,false,true,false])
})
test('ownership from collectibles and lore records',()=>{
 const o=ownership({profileCollectibles:{data:{collectibles:{36:{state:0},37:{state:1},38:{state:5},39:{state:1}}}},
  characterCollectibles:{data:{a:{collectibles:{39:{state:16},40:{state:1}}},b:{collectibles:{39:{state:1}}}}}})
 assert.deepEqual([o.got,o.not,o.hid],['10 13','11 14','12'])
 const [a,b]=[...LORE]
 assert.equal(openedLore({profileRecords:{data:{records:{1:{state:0},[a]:{state:0},[b]:{state:4}}}}}),Number(a).toString(36))
 assert.equal(ownership({}),null)
})
test('login, refresh and guardian',async t=>{
 const start=await send('/auth/login')
 const loc=new URL(start.headers.get('location'));assert.equal(loc.searchParams.get('client_id'),'12345')
 const state=loc.searchParams.get('state'),flow=start.headers.get('set-cookie').split(';')[0]
 assert.match((await send('/auth/callback?state=bad&code=x',flow)).headers.get('location'),/invalid/)
 let access='a1',grants=[]
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  if(url.endsWith('/oauth/token/')){const b=new URLSearchParams(init.body);grants.push(b.get('grant_type'));if(b.get('grant_type')==='refresh_token')access='a2'
   return Response.json({access_token:access,expires_in:grants.length===1?1:3600,refresh_token:'r1',refresh_expires_in:7776000})}
  if(init.headers.Authorization!=='Bearer '+access)return new Response('',{status:401})
  let R
  if(url.includes('/DestinyInventoryItemDefinition/'))R=url.includes('/22/')?{displayProperties:{name:'문양'},secondarySpecial:'/common/a.jpg',secondaryOverlay:'/common/b.png',backgroundColor:{red:1,green:2,blue:3}}:{}
  else if(url.includes('/User/'))R={destinyMemberships:[{membershipId:'42',membershipType:3,crossSaveOverride:3,bungieGlobalDisplayName:'판옵'},{membershipId:'51',membershipType:1,crossSaveOverride:3},{membershipId:'52',membershipType:2,crossSaveOverride:3}]}
  else if(url.includes('/d1/')){
   if(url.includes('/1/51/'))return Response.json({ErrorCode:1670,Message:'legacy platform'})
   R=url.includes('/Stats/Account/')?{characters:[{characterId:'9',deleted:false},{characterId:'10',deleted:true}]}:{data:{activities:url.includes('/10/')?[{activityHash:3263216023,values:{activityCompletions:{basic:{value:1}}}}]:[]}}
  }
  else if(url.includes('/Profile/'))R={profile:{data:{characterIds:['7','8']}},characters:{data:{7:{dateLastPlayed:'2026-12-01T00:00:00Z',emblemHash:11},8:{dateLastPlayed:'2026-12-20T00:00:00Z',emblemHash:22}}},profileRecords:{data:{records:{3003120420:{state:0}}}}}
  else R={activities:url.includes('/7/')?[{activityHash:2276204547,values:{activityCompletions:{basic:{value:1}}}}]:[]}
  return Response.json({ErrorCode:1,Response:R})
 })
 const cb=await send('/auth/callback?code=x&state='+state,flow)
 const ses=cb.headers.getSetCookie().find(x=>x.startsWith('__Host-guardian='))
 assert.match(ses,/Max-Age=77759\d\d/)
 const res=await send('/api/me',ses.split(';')[0]);const me=await res.json()
 assert.equal(me.name,'판옵');assert.equal(me.member,'3.42');assert.deepEqual(me.d1,['1.51','2.52']);assert.equal(me.campaigns,undefined)
 assert.deepEqual(grants,['authorization_code','refresh_token'])
 assert.ok(res.headers.getSetCookie().some(x=>x.startsWith('__Host-guardian=')))
 // 브라우저 쪽 정리: 같은 출처 주소는 Worker로, 나머지는 번지 모의 응답으로 보낸다
 const jar=res.headers.getSetCookie()[0].split(';')[0],bungie=globalThis.fetch,asked=[]
 globalThis.fetch=(u,o)=>String(u).startsWith('/')?(asked.push(u.split('?')[0]),send(u,jar)):bungie(u,o)
 let d,own;try{d=await loadAccount(me);own=await loadOwnership(me.member)}finally{globalThis.fetch=bungie}
 assert.equal(d.name,'판옵');assert.equal(d.campaigns.forsaken,true);assert.equal(d.campaigns.coo,true);assert.equal(d.campaigns.redwar,false)
 assert.equal(d.campaigns.ttk,true);assert.equal(d.campaigns.roi,false)
 assert.deepEqual(d.emblem,['문양','/common/a.jpg','/common/b.png','rgb(1,2,3)'])
 assert.equal(own,null)
 assert.deepEqual(asked.sort(),['/api/activities','/api/activities','/api/collection','/api/d1-activities','/api/d1-activities','/api/d1-stats','/api/d1-stats','/api/emblem','/api/records'])
 for(const bad of ['/api/collection?m=x','/api/records','/api/activities?m=3.42&c=7/..','/api/emblem?h=1/2','/api/d1-stats?m=2','/api/d1-activities?m=2.52'])assert.equal((await send(bad,jar)).status,400,bad)
 assert.equal((await send('/api/records?m=3.42','')).status,200)
 assert.equal((await (await send('/api/records?m=3.42','')).json()).signedIn,false)
 assert.equal((await (await send('/api/me',ses.split(';')[0]+'x')).json()).signedIn,false)
 assert.equal((await send('/auth/logout','','POST','https://evil.example')).status,403)
})
test('missing settings send login back to the site',async()=>{
 const bare=path=>worker.fetch(new Request(origin+path),{})
 const login=await bare('/auth/login')
 assert.equal(login.status,303);assert.equal(login.headers.get('location'),'/?login=setup#home')
 assert.equal((await bare('/api/me')).status,503)
})
test('other sites and floods are turned away before Bungie',async t=>{
 const calls=t.mock.method(globalThis,'fetch',async()=>{throw Error('bungie must not be asked')})
 const ask=(path,headers={},more={})=>worker.fetch(new Request(origin+path,{headers}),{...env,...more})
 for(const from of ['cross-site','same-site'])assert.equal((await ask('/api/me',{'Sec-Fetch-Site':from})).status,403)
 for(const from of ['same-origin','none'])assert.equal((await ask('/api/me',{'Sec-Fetch-Site':from})).status,200)
 const keys=[],full={limit:async o=>{keys.push(o.key);return {success:false}}},broken={limit:async()=>{throw Error('down')}}
 assert.equal((await ask('/api/me',{'CF-Connecting-IP':'203.0.113.7'},{API_LIMIT:full})).status,429)
 assert.deepEqual(keys,['203.0.113.7'])
 const res=await ask('/api/me',{},{API_LIMIT:broken})
 assert.equal(res.status,200)
 assert.match(res.headers.get('Content-Security-Policy'),/default-src 'none'/)
 assert.equal(res.headers.get('Cross-Origin-Resource-Policy'),'same-origin')
 const start=await ask('/auth/login'),state=new URL(start.headers.get('location')).searchParams.get('state')
 const cb=await ask('/auth/callback?code=x&state='+state,{Cookie:start.headers.get('set-cookie').split(';')[0]},{LOGIN_LIMIT:full})
 assert.match(cb.headers.get('location'),/login=upstream/)
 assert.equal(calls.mock.callCount(),0)
})
