// 번지 기록을 브라우저에서 정리한다: 캠페인 완료, 수집품 소지, 연 지식. app.js가 로그인했을 때만 불러온다
import {LORE} from './lore-records.js'
// 캠페인 완료 기준 (번지 매니페스트 확인)
// rec: 업적 기록이 완료면 완료. 빛의 저편·마녀 여왕·빛의 추락은 캠페인 제3장, 최후의 형체는 '미래를 밝히는 빛'(캠페인과 적출 완료 후 창백한 심장 귀환)
// act: 마지막 캠페인 임무를 한 번이라도 완료했으면 완료(현재 캐릭터의 활동 기록 기준)
// d1: 데스티니 1 활동 기록에 마지막 이야기 임무 완료가 있으면 완료. 같은 임무의 일반·영웅 난이도 해시를 모두 본다
export const CAMPAIGNS={
  d1:{d1:[1403880578,1438195119,2853745856]},    // 검은 정원
  tdb:{d1:[3711414562,455063520,1112015031]},    // The Wakening
  how:{d1:[1614355423,1227144460,3543525727]},   // 여왕의 몸값(Queen's Ransom)
  ttk:{d1:[3263216023,3568014988,3674885127]},   // Regicide
  roi:{d1:[157980450,430914016]},                // The Iron Tomb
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
const recordDone=e=>Number.isInteger(e?.state)&&(!!(e.state&1)||!(e.state&(4|8|16|32)))
export function campaignState(records,activities,old){
  const sources=[records.profileRecords?.data,...Object.values(records.characterRecords?.data||{})].filter(Boolean)
  const out={}
  for(const [id,rule] of Object.entries(CAMPAIGNS)){
    if(rule.rec){
      const seen=rule.rec.flatMap(h=>sources.map(s=>s.records?.[h]).filter(Boolean))
      out[id]=seen.length?seen.some(recordDone):null
    }else if(rule.d1)out[id]=old?rule.d1.some(h=>(old.get(h)||0)>0):null
    else{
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
async function ask(path){
  const res=await fetch(path,{cache:'no-store'}),d=await res.json().catch(()=>({}))
  if(res.status===401||d.signedIn===false)throw Error('expired')
  if(!res.ok||(d.ErrorCode!==undefined&&d.ErrorCode!==1))throw Error('bungie')
  return d.Response||d
}
// 활동 목록의 완료 횟수를 해시별로 더한다
function addUp(map,list){
  for(const a of list||[])map.set(a.activityHash,(map.get(a.activityHash)||0)+(a.values?.activityCompletions?.basic?.value||0))
}
// 데스티니 1 기록. 삭제한 캐릭터도 목록에 남아 있으면 함께 본다. 기록이 없거나(구세대 콘솔, D2부터 시작) 못 받으면 null
async function loadD1(members){
  const map=new Map()
  let seen=false
  await Promise.all((members||[]).map(async id=>{
    try{
      const m='?m='+id,chars=(await ask('/api/d1-stats'+m)).characters||[]
      await Promise.all(chars.filter(c=>/^\d+$/.test(c.characterId)).map(async c=>{
        try{addUp(map,(await ask('/api/d1-activities'+m+'&c='+c.characterId)).data?.activities);seen=true}catch{}
      }))
    }catch{}
  }))
  return seen?map:null
}
// 닉네임 다음에 부른다. me: /api/me 응답
export async function loadAccount(me){
  const old=loadD1(me.d1),m='?m='+me.member,records=await ask('/api/records'+m)
  const ids=(records.profile?.data?.characterIds||[]).filter(x=>/^\d+$/.test(x))
  // 가장 최근에 플레이한 캐릭터가 장착한 문양. 못 받아도 로그인은 그대로 진행한다
  const recent=Object.values(records.characters?.data||{}).sort((a,b)=>String(b.dateLastPlayed).localeCompare(String(a.dateLastPlayed)))[0]
  const emblemJob=/^\d+$/.test(recent?.emblemHash)?ask('/api/emblem?h='+recent.emblemHash).then(d=>d.emblem).catch(()=>null):null
  let activities=new Map()
  try{
    for(const list of await Promise.all(ids.map(c=>ask('/api/activities'+m+'&c='+c))))addUp(activities,list.activities)
  }catch(e){if(e.message==='expired')throw e;activities=null}
  return {...me,campaigns:campaignState(records,activities,await old),lore:openedLore(records),emblem:await emblemJob}
}
export const loadOwnership=async member=>ownership(await ask('/api/collection?m='+member))
