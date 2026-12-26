const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// 한 파일로 묶은 판(build_single.py)에서는 READ와 ASSET이 파일 안의 데이터와 사진을 꺼내 준다
const A=window.ASSET||(u=>/^img\/(coo|warmind)\.jpg$/.test(u)?u+'?v=keyart-full':u),B='https://www.bungie.net',RAR=['경이','전설','희귀','고급','일반'],AMMO=['','주 무기 탄약','특수 탄약','중화기 탄약'],CLS=['타이탄','헌터','워록','공용'],SLOT=['물리 무기','에너지 무기','파워 무기'],PART=['헬멧','건틀릿','가슴 방어구','다리 방어구','직업 아이템'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
// 템플릿 값은 기본으로 이스케이프하고, 이미 만든 조각(h 결과와 그 배열)만 그대로 넣는다
class Raw extends String{}
const put=v=>v instanceof Raw?v:Array.isArray(v)?v.map(put).join(''):v===false||v==null?'':esc(v);
const h=(s,...v)=>new Raw(s.reduce((a,x,i)=>a+put(v[i-1])+x));
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const finePtr=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;
// 적은 그대로 맞는 것이 없으면 이름을 초성으로 찾는다(seek.js). run(has): has는 글이 맞는지 보는 함수이고, 초성일 때 긴 본문은 보지 않는다
const seekHas=(is,loose)=>s=>!!s&&(!loose||s.length<60)&&is(s);
const seek=(q,run)=>SEEK.seek(q,(is,loose)=>run(seekHas(is,loose)),s=>s.toLowerCase().includes(q));
const setHash=x=>{try{history.replaceState(history.state,'',x)}catch{}};
const cache={},// 파일을 더블클릭해 열면 fetch가 막히므로 스크립트로 읽는다
  load=n=>cache[n]??=window.READ?READ(n):new Promise((ok,no)=>{notePre(n);const s=document.createElement('script');s.src=`data/${n}.js`+(n==="acts"?"?v=oblation":"");s.onload=()=>ok(DATA[n]);s.onerror=()=>{delete cache[n];s.remove();no(Error(n))};document.head.append(s)});
/* 이 화면이 쓴 데이터 파일을 적어 두면, 새로고침 때 index.html이 미리 받는다. */
function notePre(n){
  if(!/^https?:$/.test(location.protocol)||n==='acts')return;
  try{const k=location.hash.slice(1).split('/')[0]||'home',m=JSON.parse(localStorage.getItem('bnPre')||'{}'),a=m[k]||[];
    if(!a.includes(n)&&a.length<8){m[k]=[...a,n];localStorage.setItem('bnPre',JSON.stringify(m))}}catch{}
}
let main=$('#main');
const dlg=$('#dlg'),sdlg=$('#sdlg'),setdlg=$('#setdlg');

const limit=()=>{const stop=store.get('spoil'),i=STORY.findIndex(s=>s.id===stop);return i<0?STORY.length-1:i};
const seen=s=>STORY.indexOf(s)<=limit();
// 단일 파일의 사진은 화면에 가까워질 때만 base64를 풀어 쓴다.
// 터치 기기에서만 화면 가까운 사진을 두 장까지 처리한다.
const mobilePhotos=()=>!!window.matchMedia?.('(pointer:coarse), (hover:none) and (max-width:980px)').matches;
// 화면에 놓이는 크기에 맞는 사진을 받는다(img/w640·w1280, 만드는 법은 tools/variants.mjs). 큰 화면과 크게 보기는 원본
// 'card': 목록 칸, 'wide': 글 속 사진과 표지. 한 파일로 묶은 판에는 원본만 있다
const SMALL={wide:/^img\/([^/]+\.jpg|(hero|key|chronicles|cut)\/[^/]+)$/,card:/^img\/([^/]+\.jpg|(key|chronicles)\/[^/]+)$/};
function photoSet(path,kind='wide'){
  const f=path.replace(/\?.*/,'');
  if(window.ASSET||!SMALL[kind].test(f)||encounterFrames[f.split('/').pop()])return null;
  const at=w=>f.replace('img/',`img/w${w}/`)+`.webp ${w}w`;
  return [`${kind==='card'?at(640)+', ':''}${at(1280)}, ${A(path)} 2560w`,kind==='card'?'(max-width:700px) 100vw, 460px':'(max-width:700px) 100vw, 2560px'];
}
const setAttr=(path,kind)=>{const p=photoSet(path,kind);return p?h` srcset="${p[0]}" sizes="${p[1]}"`:''};
const lazySrc=(path,kind)=>window.IntersectionObserver&&(window.ASSET||mobilePhotos())?h`data-lazy="${path}"${kind?h` data-kind="${kind}"`:''}`:h`src="${A(path)}"${setAttr(path,kind)}`;
// 배경으로 까는 그림. 목록 칸과 휴대폰에서는 1280 사진이면 충분하다
const bigPic=path=>window.ASSET?A(path):path.replace('img/','img/w1280/')+'.webp';
const dimPic=id=>matchMedia('(max-width:700px)').matches?bigPic(`img/${id}.jpg`):A(`img/${id}.jpg`);
// 대문처럼 같은 칸의 그림을 바꿔 끼울 때
function setPhoto(el,path,kind){
  const p=photoSet(path,kind);
  if(p){el.sizes=p[1];el.srcset=p[0]}else el.removeAttribute('srcset');
  el.src=A(path);
}
function resolvePhoto(el,src){
  const path=el.dataset.lazy;
  if(!path)return;
  if(src)el.src=src;else setPhoto(el,path,el.dataset.kind);
  el.removeAttribute('data-lazy');
}
function desktopObserver(){
  return new IntersectionObserver((entries,observer)=>{
    for(const entry of entries)if(entry.isIntersecting){
      observer.unobserve(entry.target);
      const image=entry.target;
      if(!image.isConnected)continue;
      // 관찰자가 이미 거리를 판단했다. PC에서는 브라우저가 다시 로딩을 미루지 않게 한다.
      image.loading='eager';
      image.decoding='async';
      const r=entry.boundingClientRect;
      image.fetchPriority=r.top<innerHeight&&r.bottom>0?'high':'auto';
      resolvePhoto(image);
    }
  },{rootMargin:Math.max(1500,Math.round(innerHeight*2))+'px 0px'});
}
function mobileObserver(){
  const pending=new Map();
  let active=0,frame=0,closed=false;
  const schedule=()=>{
    if(!closed&&!frame&&active<2&&pending.size)frame=requestAnimationFrame(run);
  };
  async function run(){
    frame=0;
    const center=scrollY+innerHeight/2;
    let image,distance=Infinity;
    for(const [el,y] of pending){
      if(!el.isConnected||!el.dataset.lazy){pending.delete(el);continue}
      const d=Math.abs(y-center);
      if(d<distance){distance=d;image=el}
    }
    if(!image)return;
    pending.delete(image);
    observer.unobserve(image);
    active++;
    schedule();
    try{
      const path=image.dataset.lazy;
      const src=window.mobileAsset?await window.mobileAsset(path):'';
      if(closed||!image.isConnected||!image.dataset.lazy)return;
      image.decoding='async';
      image.loading='eager';
      resolvePhoto(image,src);
      if(image.decode)await image.decode().catch(()=>{});
    }finally{active--;schedule()}
  }
  const observer=new IntersectionObserver(entries=>{
    if(closed)return;
    for(const {target,isIntersecting,boundingClientRect:r} of entries){
      if(isIntersecting)pending.set(target,scrollY+r.top+r.height/2);
      else pending.delete(target);
    }
    schedule();
  },{rootMargin:'360px 0px'});
  return {observe:el=>observer.observe(el),disconnect(){
    closed=true;observer.disconnect();pending.clear();cancelAnimationFrame(frame);
  }};
}
let photoObserver=null;
function resetPhotos(){photoObserver?.disconnect();photoObserver=null}
function watchPhotos(root){
  if(!window.IntersectionObserver||(!window.ASSET&&!mobilePhotos()))return;
  photoObserver??=mobilePhotos()?mobileObserver():desktopObserver();
  root.querySelectorAll('img[data-lazy]').forEach(image=>photoObserver.observe(image));
}
const img=(s,lazy=true)=>{const i=h`<img data-cover="${s.id}" ${lazy?lazySrc(`img/${s.id}.jpg`,'card'):h`src="${A('img/'+s.id+'.jpg')}"${setAttr(`img/${s.id}.jpg`)}`} alt="" ${lazy?new Raw('loading="lazy"'):''}>`;return s.v?h`<span class="tall">${i}${i}</span>`:i};

// 원본 비율로 사진 자리를 먼저 확보한다. 기본 비율은 16:9.
const artSizes={"img/cut/c21.jpg":[1280,637],"img/chronicles/ex-wrath.jpg":[1920,977],"img/chronicles/boss-avalon-1.jpg":[2560,1188],"img/chronicles/boss-crown-1.jpg":[1920,891],"img/chronicles/boss-crown-2.jpg":[1920,891],"img/chronicles/boss-nightmares-2.jpg":[1920,891],"img/chronicles/boss-oblation-4.jpg":[2560,1188],"img/chronicles/boss-presage-1.jpg":[2560,1188],"img/chronicles/boss-starcrossed-1.jpg":[1920,891],"img/chronicles/boss-vow-1.jpg":[2560,1188],"img/chronicles/boss-wish-2.jpg":[1920,891],"img/act/0.jpg":[504,500],"img/act/1.jpg":[504,500],"img/act/10.jpg":[504,500],"img/act/11.jpg":[504,500],"img/act/12.jpg":[900,506],"img/act/13.jpg":[504,500],"img/act/14.jpg":[504,500],"img/act/17.jpg":[1267,713],"img/act/2.jpg":[504,500],"img/act/3.jpg":[504,500],"img/act/4.jpg":[504,500],"img/act/5.jpg":[900,506],"img/act/6.jpg":[504,500],"img/act/7.jpg":[504,500],"img/act/8.jpg":[504,500],"img/act/9.jpg":[504,500],"img/act/conductors-keep.jpg":[1100,618],"img/act/dungeon.png":[256,256],"img/act/fallen-bunker.jpg":[1100,618],"img/act/fire-and-ice.jpg":[1100,618],"img/act/oblation-bloodline.jpg":[1100,618],"img/act/oblation-immolation.jpg":[1100,618],"img/act/oblation-soulfed.jpg":[1100,618],"img/act/oblation.jpg":[1100,618],"img/act/rushdown.jpg":[1100,507],"img/cut/b10.jpg":[1600,804],"img/cut/b102.jpg":[1416,798],"img/cut/b115.jpg":[1600,868],"img/cut/b118.jpg":[1424,793],"img/cut/b119.jpg":[1600,670],"img/cut/b123.jpg":[1412,794],"img/cut/b126.jpg":[1600,658],"img/cut/b13.jpg":[1600,657],"img/cut/b150.jpg":[1545,784],"img/cut/b153.jpg":[1597,798],"img/cut/b20.jpg":[1415,796],"img/cut/b27.jpg":[1600,916],"img/cut/b3.jpg":[1600,842],"img/cut/b67.jpg":[1410,793],"img/cut/b82.jpg":[1600,662],"img/cut/b9.jpg":[1600,662],"img/cut/b92.jpg":[1400,768],"img/cut/c12.jpg":[1440,706],"img/cut/c31.jpg":[1459,802],"img/cut/c57.jpg":[1600,819],"img/cut/c60.jpg":[1600,666],"img/cut/c66.jpg":[1600,666],"img/cut/c84.jpg":[1600,663],"img/cut/c90.jpg":[1600,662],"img/cut/c94.jpg":[1600,663],"img/cut/c96.jpg":[1438,766],"img/cut/c97.jpg":[1405,786],"img/cut/c98.jpg":[1540,945],"img/cut/r10.jpg":[1600,660],"img/cut/r14.jpg":[1461,822],"img/cut/r9.jpg":[1600,665],"img/cut/r90.jpg":[1600,671],"img/cut/r93.jpg":[1600,661]};
function photoSize(path){
  const [w,hgt]=artSizes[path]||[16,9];
  return h`width="${w}" height="${hgt}"`;
}
// Keep the same character framing in the article and expanded view.
const encounterFrames={
  'portrait-cauor.png':[720,226,65,456,570],
  'portrait-thuun.jpg':[1679,644,0,951,770],
  'portrait-harrow.jpg':[561,0,0,561,330],
  'portrait-brakion.png':[747,83,0,664,440]
};
const framedPhoto=(frame,img)=>frame?h`<i class="encounter-frame" style="${frame}">${img}</i>`:img;
function artFrame(path){
  const rect=encounterFrames[path.split('/').pop()];
  if(!rect)return '';
  const [width,x,y,w,hgt]=rect;
  return `--frame-ratio:${w/hgt};--frame-width:${width/w*100}%;--frame-left:${-100*x/w}%;--frame-top:${-100*y/hgt}%`;
}
const storyArt=(path,caption,ref=false,size=null)=>h`<figure class="cut${ref?' story-ref':''}">
  <button class="cut-open" aria-label="${caption} 크게 보기">${framedPhoto(artFrame(path),h`<img ${lazySrc(path)} ${size||photoSize(path)} alt="${caption}" loading="lazy" decoding="async">`)}</button>
  <figcaption>${caption}</figcaption></figure>`;
const fig=([,f,c])=>storyArt(`img/cut/${f}.jpg`,c);
function rich(t,P=[],references=[]){
  let n=0;
  return t.trim().split(/\n\s*\n/).flatMap((p,i)=>{
    const x=esc(p.trim()).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(_,k,v)=>CODEX[k]?`<button class="term" data-c="${k}">${v||k}</button>`:v||k);
    const l=x.match(/^&#62; (.+?)\|([^]+)/),H=x.startsWith('## ')&&++n;
    const e=new Raw(H?`<h2>${x.slice(3)}</h2>`:l?`<blockquote><b>${l[1]}</b>${l[2]}</blockquote>`:`<p>${x}</p>`),at=k=>P.filter(f=>f[0]==k).map(fig);
    const row=H?[...at(H),e]:i?[e]:[e,...at(0)];
    for(const [start,path,caption,w,hgt] of references){
      if(typeof start==='number'?i===start:p.startsWith(start))row.push(storyArt('img/'+path,caption,true,w?h`width="${w}" height="${hgt}"`:null));
    }
    return row;
  }).concat(P.filter(f=>f[0]<0).map(fig));
}
const tag=k=>h`<span class="tag ${k=='공식 설정'?'':'fan'}">${k}</span>`;
const ext=(l,u)=>h`<a href="${u}" target="_blank" rel="noopener">${l}</a>`;

/* 스토리 */
const SAGA_DESC={
  '빛과 어둠의 사가':'옛 러시아의 고철 더미에서 처음 눈을 뜬 날부터 여행자의 심장에서 목격자와 맞선 마지막 순간까지. 십 년에 걸쳐 쓰인 빛과 어둠의 전쟁 기록',
  '운명의 사가':'목격자가 사라진 뒤, 아홉의 부름을 따라 태양계의 끝으로. 수호자의 운명은 다시 미지의 경계를 향한다'
};
const TL_SVG=new Set(['d1','tdb','how','roi','redwar','coo','warmind','forsaken','shadowkeep','beyond']);
// 연표와 같은 문양을 사용한다. 4시즌은 포세이큰과 문양을 공유한다.
function chapterSymbol(s){
  const key=TLG_DLC[s.id] || (TLG_SEA.has(s.id) && s.id);
  const path=key?'img/tl/sea/'+key+'.png':tlIco(s.id==='s4'?'forsaken':s.id);
  return h`<img class="chapter-symbol" width="24" height="24" src="${A(path)}" alt="">`;
}
const tlIco=id=>`img/tl/${id}.${TL_SVG.has(id)?'svg':'png'}`;
const D1_IDS=new Set(['d1','tdb','how','ttk','roi']);
const isD1Story=s=>D1_IDS.has(s.id)||D1_IDS.has(s.p);
const eraTag=d1=>h`<span class="era-b ${d1?'d1':'d2'}">${d1?'데스티니 1':'데스티니 2'}</span>`;
const HERO_QUOTES={
  d1:[['고스트','수호자… 수호자? 눈을 뜨세요, 수호자!'],['엑소 스트레인저','왜 설명할 시간이 없는지 설명할 시간도 없어.']],
  tdb:[["에리스 몬","우린 복수를 하러 달에 갔습니다. 하지만 복수가 먼저 우릴 찾아왔죠. 오릭스의 아들, 크로타. 그런 적은 처음이었습니다. 결국 저만 남았습니다."]],
  how:[["바릭스","놈들이 널 죽이려 들 거다. 너도 놈들을 죽여라."]],
  ttk:[["오릭스","마침내, 복수를 이루리라!"],["케이드-6","다른 수호자들도 착륙할 수 있게 물질 전송 장치 설치하는 거 잊지 마. 누구나 은신 기술에다 군체 냄새가 풀풀 나는 우주선까지 갖고 있는 건 아니잖아. 행운을 빌어, 수호자."]],
  roi:[["살라딘 경","이 검은 자네 것일세, 젊은 늑대여. 자네로부터 새 세대가 시작되네. 이제 강철 군주의 자리에 오르게."],["살라딘 경","놈들이 감지망을 공격하고 있네. SIVA가 어디 있는지 아는 게 분명해! 수호자, 당장 발사 기지로 가게! 세픽스를 놓치면 몰락자만이 문제가 아닐 걸세!"]],
  redwar:[["가울","용감한 것이 아니다. 그저 죽음의 공포를 잊었을 뿐. 내가 다시 가르쳐 주마."],["대변자","헌신은 용기를 고취하고 용기는 희생을 불러온다. 희생은 죽음으로 이어진다. 그러니 어디 한번 죽어 봐라."],['대변자','빛은 모든 곳에 존재한다. 모든 것 안에도. 막을 수도 있고 가두려 해볼 수도 있겠지. 하지만 빛은 늘 길을 찾아낸다. 그리고 여행자는 자신을 보호할 것이다.']],
  coo:[["오시리스","판옵테스! 덤벼라! 내가 최대한 막을 테니, 놈의 방어를 뚫어!"]],
  warmind:[["라스푸틴","나는 오늘을 기점으로 내 방식대로 인류를 지킨다. 나 라스푸틴은 감지하는 모든 것을 지킨다... 나와 대등한 존재는 없다."],["솔","너는 심연의 끝으로 떨어지리라."]],
  forsaken:[['케이드-6','누나는 잘 있지?'],['수호자','그럴 일 없습니다. 울드렌 소프는 제 겁니다.'],['울드렌 소프','재밌군. 빛과 어둠의 경계가 이리도 흐릿할 줄이야. 너흰 어느 쪽에 서 있는지 아나?']],
  s4:[["리븐","난 그대가 원하는 누구라도 될 수 있지, 오 나의 살인자여."]],
  s7:[["칼루스","짐을 찾아와 힘을 먹고 살을 찌워라."]],
  shadowkeep:[["수호자의 모습을 한 존재","우린 네 친구가 아니다. 적도 아니고… 우린 너의… 구원이다."]],
  s10:[["선봉대 사령관 자발라","저들이 오면 우린 함께 대항할걸세. 동등하게. 수호자로서."]],
  s11:[["어둠","고대 힘이 유로파에서 널 기다리고 있다."]],
  beyond:[["엑소 스트레인저","명심해. 빛과 어둠의 경계가 아주 모호하다는 걸."],["클로비스 브레이 AI","이제 신의 처벌을 목도해라. 그 고난이 영원까지 계속되길."]],
  s12:[["까마귀","왜 우릴 위해 이러는 거지?"],["수호자","그야… 당신은 수호자니까."]],
  s13:[['카이아틀','복종하라.'],['선봉대 사령관 자발라','아니.']],
  s14:[["미스락스","그 누구도 살아남을 수 없었다. 그것이 바로… 세인트였다."]],
  s15:[["사바툰","고맙구나…"]],
  witchqueen:[["고스트","어째서 저 고스트는 군체를 돕고 있는 거죠?"],["사바툰","하지만 목격자가 오고 있다. 지금부터는 네 몫이다. 승리하든… 패하든."],["목격자","끝내자. 죽음을 끝내자. 생명도 끝내자. 너에게 움직일 말은 이제 없다. 게임은 끝났다."]],
  s16:[['살라딘 경','목숨에는 목숨이라고? 내 걸 주겠다.']],
  s19:[['목격자','더 이상 도망갈 곳이 없으니까.']],
  lightfall:[["오시리스","실패를 통해, 상실을 통해… 우린 불가능을 극복할 수 있다."]],
  s21:[["아흐사 (슬론을 통해)","마녀 여왕이 반드시 필요하다."]],
  s22:[["에리스 몬","아이앗, 아이앗, 아이앗!"]],
  s23:[['리븐','소원을 거절하는 데 이유가 필요 없다. 들어줄 때 필요한 거지.']],
  finalshape:[["케이드-6","바로 이게 내 선택이라고 전해 줘. 내 빛이고, 내 운명은 내가 정하는 거니까. 그거 알지? 널 제일 아끼는 거."],["목격자","우리는— 나는— 난 이해할 수 없다."],["반대자들","존재하는 것은 사멸할 수 있다."]],
  ep1:[['세인트-14','새 황금기가 오고 있어. 가짜 따위는 없지… 나같은.']],
  mot:[['아이코라 레이','이제 수호자들이 할 수 있는 건 태양계의 사람들을 지키는 것이지.']]
};
let heroTm=null,heroQTm=null,heroCtrl=null;
function heroPool(sl){
  const list=HERO_QUOTES[sl.id]||Array.from((STORY.find(s=>s.id===sl.id)?.x||'').matchAll(/^> ([^|\n]+)\|(.+)$/gm),m=>[m[1],m[2].replace(/^\[[^\]]*\]\s*/,'')]);
  return (list&&list.length)?list:[['',sl.t]];
}
const heroFrame=()=>h`<section class="hero home-hero" id="home-hero"><img class="hslide" decoding="async" alt=""><img class="hslide" decoding="async" alt="">
    <div class="wrap hero-ov">
      <div class="hero-cap" id="h-cap"></div>
    </div>
  </section>`;
// 공식 키 아트가 따로 없는 시즌(무법자 시즌은 포세이큰과 함께 시작)은 대문에서 뺀다
const HERO_NONE=new Set(['s4']);
// 카드 그림(img/<id>.jpg)과 별도로 대문에 쓰는 키 아트
const HERO_ART=new Set('s5 s6 s7 s8 s9 s10 s11 s12 s13 s14 s15 s18 s19 s22 s27 s28 anniv30 itl ep1 ep2 renegades mot'.split(' '));
function startHero(baseSlides,first){
  clearInterval(heroQTm);
  const host=$('#home-hero');
  const visible=()=>!document.hidden&&host.isConnected&&host.getBoundingClientRect().bottom>0;
  let shuf=store.get('hkOrd')=='rand',auto=store.get('hkAuto')!='0';
  const makeOrder=()=>{
    const arr=[...baseSlides];
    if(shuf)for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
    return arr;
  };
  let slides=makeOrder();
  let hi=0,qi=0,pool=[];
  const syncSet=()=>{
    const cnt=$('#hk-cnt'),ob=$('#hk-ord'),tb=$('#hk-tog');
    if(cnt)cnt.textContent=`${String(hi+1).padStart(2,'0')} / ${slides.length} · ${slides[hi]?.t||''}`;
    if(ob){ob.textContent=shuf?'순서: 무작위':'순서: 출시순';ob.ariaPressed=shuf;}
    if(tb){tb.textContent=auto?'자동 순환 켜짐':'자동 순환 꺼짐';tb.ariaPressed=auto;}
  };
  const drawCap=()=>{
    const sl=slides[hi],q=pool[qi%pool.length]||['',sl.t],cap=$('#h-cap');
    if(!cap)return;
    if(sl.record){
      const r=sl.record;
      cap.innerHTML=h`<a href="#cases/${r.slug}"><div class="hc-top"><small>CHRONICLES · ${r.type}</small></div><p class="case-name">${caseName(r)}</p><span>${r.flavor}</span></a>`;
      return;
    }
    cap.innerHTML=q[0]?h`<div><p>“${q[1]}”</p>${q[0]?h`<span>— ${q[0]}</span>`:''}</div>`:h`<div><p>${sl.t}</p></div>`;
  };
  const frames=$$('#home-hero .hslide');
  let front=frames[0].classList.contains('on')?0:1;
  for(const frame of frames)frame.onload=null;
  const go=n=>{
    hi=(n+slides.length)%slides.length;
    const next=1-front,im=frames[next];
    im.onload=()=>{
      frames[front].classList.remove('on');
      im.classList.add('on');front=next;
    };
    im.dataset.cover=!slides[hi].record&&slides[hi].src.startsWith('img/cut/')?'':slides[hi].id;
    setPhoto(im,slides[hi].src);
    pool=slides[hi].record?[]:heroPool(slides[hi]);qi=0;
    drawCap();syncSet();
    clearInterval(heroQTm);
    if(pool.length>1)heroQTm=setInterval(()=>{if(!visible())return;qi=(qi+1)%pool.length;drawCap()},4000);
  };
  const run=()=>{clearInterval(heroTm);if(auto&&slides.length>1)heroTm=setInterval(()=>visible()&&go(hi+1),8000)};
  heroCtrl={
    step:d=>{go(hi+d);run()},
    toggleAuto:()=>{auto=!auto;store.set('hkAuto',auto?'1':'0');syncSet();run()},
    toggleOrd:()=>{
      shuf=!shuf;store.set('hkOrd',shuf?'rand':'rel');
      slides=makeOrder();
      go(0);run();
    }
  };
  go(first?Math.max(0,slides.findIndex(s=>s.id===first)):0);run();
}
// 출시 순서대로 확장팩·시즌의 키 아트를 한 장씩
const heroSlides=()=>STORY.filter(seen).filter(s=>!HERO_NONE.has(s.id)).map(s=>({id:s.id,src:`img/${HERO_ART.has(s.id)?'hero/':''}${s.id}.jpg`,t:s.t,d1:isD1Story(s)}));
// 탭을 밀 때 미리 보일 대문: 첫 그림과 첫 대사
function firstHero(root){
  const slides=heroSlides(),first=progressFirst(),s=slides[Math.max(0,slides.findIndex(x=>x.id===first))],im=root.querySelector('.hslide');
  if(!s||!im)return;
  im.dataset.cover=s.id;setPhoto(im,s.src);im.classList.add('on');
  const [who,line]=heroPool(s)[0]||['',s.t];
  root.querySelector('.hero-cap').innerHTML=who?h`<div><p>“${line}”</p><span>— ${who}</span></div>`:h`<div><p>${s.t}</p></div>`;
}
function home(){
  const vis=STORY.filter(seen),last=STORY.find(s=>s.id==store.get('last')&&seen(s));
  const sagas=[...new Set(vis.map(s=>s.g))];
  const baseSlides=heroSlides();
  main.innerHTML=h`${heroFrame()}
  <div class="wrap">
    ${STORY.length?h`<div class="home-bar"><a class="hb-main" href="#s/${(last||STORY[0]).id}"><small>${last?'이어 읽기':'여정 시작하기'}</small><b>${last?last.t:STORY[0].t} →</b></a><a class="hb-sub" href="#veteran">베테랑 기록 열기 →</a></div>`:''}
    ${sagas.map(g=>h`<div class="saga"><h2>${g}</h2>${SAGA_DESC[g]?h`<p>${SAGA_DESC[g]}</p>`:''}</div><div class="bt-grid">${vis.filter(s=>s.g==g&&!s.p).map(e=>{
      const sea=vis.filter(s=>s.p==e.id);
      return h`<article class="bt-card${campDone(e.id)?' is-done':''}" data-sid="${e.id}"><a class="bt-bg" href="#s/${e.id}">${img(e)}</a><div class="bt-in"><div class="bt-top"><img class="bt-ico" src="${A(tlIco(e.id))}" alt="" data-gone>${eraTag(isD1Story(e))}</div><div class="bt-btm"><a class="bt-ttl" href="#s/${e.id}"><small lang="en">${e.en} · ${e.d.slice(0,4)}</small><h3>${e.t}${campMark(e.id)}</h3><p>${TLG_TAG[e.id]||e.s}</p></a>${sea.length?h`<div class="bt-seas">${sea.map(s=>h`<a href="#s/${s.id}" data-sid="${s.id}">${s.t.replace(/^(시즌: |에피소드: )/,'')}</a>`)}</div>`:''}</div></div></article>`;
    })}</div>`)}
  </div>`;
  clearInterval(heroTm);clearInterval(heroQTm);
  startHero(baseSlides,progressFirst());
  // 메인 캠페인 카드·시즌 호버 팝업 미리보기
  const bySid=new Map(vis.map(s=>[s.id,s]));
  let ctip=$('#cp-tip');
  if(!ctip){ctip=document.createElement('div');ctip.id='cp-tip';ctip.className='cp-tip';ctip.setAttribute('aria-hidden','true');document.body.append(ctip)}
  let curT=null;
  const hideCT=()=>{if(!curT)return;curT=null;ctip.classList.remove('on')};
  const showCT=(el,sid)=>{
    if(!matchMedia('(hover:hover)').matches)return;
    const s=bySid.get(sid);if(!s)return;
    curT=el;
    const seas=vis.filter(x=>x.p==s.id);
    ctip.innerHTML=h`<img data-cover="${s.id}" src="${A(`img/${s.id}.jpg`)}"${setAttr(`img/${s.id}.jpg`,'card')} alt=""><div class="cp-b"><div class="cp-h">${eraTag(isD1Story(s))}<small>${s.d} · ${s.g}</small></div><strong>${s.t}</strong><span lang="en">${s.en}</span><p>${s.s}</p>${seas.length?h`<div class="cp-s">포함 시즌: ${seas.map(x=>x.t.replace(/^(시즌: |에피소드: )/,'')).join(' · ')}</div>`:''}<em>클릭하여 스토리 읽기 →</em></div>`;
    ctip.classList.add('on');
    const r=el.getBoundingClientRect(),tw=ctip.offsetWidth||340,th=ctip.offsetHeight||280,gap=14;
    let left=r.right+gap;
    if(left+tw>innerWidth-12)left=r.left-tw-gap;
    if(left<12)left=Math.max(12,Math.min(innerWidth-tw-12,r.left));
    let top=r.top;
    if(top+th>innerHeight-12)top=Math.max(12,innerHeight-th-12);
    ctip.style.left=left+'px';ctip.style.top=top+'px';
  };
  main.onmouseover=e=>{
    if(!finePtr())return;
    const el=e.target.closest('.bt-seas a[data-sid], .bt-card[data-sid]');
    if(el&&el!=curT)showCT(el,el.dataset.sid);
  };
  main.onmouseout=e=>{if(curT&&!curT.contains(e.relatedTarget))hideCT()};
  main.onclick=hideCT;
  addEventListener('scroll',hideCT,{passive:true,signal:pageScope.signal});
  pageScope.signal.addEventListener('abort',hideCT,{once:true});
}
async function read(id){
  const s=STORY.find(s=>s.id==id);
  if(!s)return miss();
  if(!seen(s)){main.innerHTML=h`<div class="wrap empty"><p>아직 열지 않은 기록입니다. 아래 막대의 ‘이야기 범위’를 넓히면 읽으실 수 있습니다.</p></div>`;return}
  store.set('last',id);
  const at=location.hash,all=[...ACT1,...await load('acts').catch(()=>[])];
  if(location.hash!=at)return;
  const vis=STORY.filter(seen),i=vis.indexOf(s),near=all.filter(a=>a.s==s.id||!a.d1==s.d>'2017.09'&&(NEAR[s.id]?.includes(a.n)||s.x.includes(`'${a.n}'`)||s.x.includes(`\n## ${a.n}\n`)));
  main.innerHTML=h`<div class="read"><section class="hero" data-chapter="${s.id}">${img(s,false)}<div class="wrap">${s.p?h`<span class="en" lang="en">${s.en}</span><h1>${s.t}</h1>`:h`<h1 class="ent" lang="en">${s.en}</h1><span class="kt">${s.t}${campMark(s.id)}</span>`}<p>${TLG_TAG[s.id]||s.s}</p></div></section>
  <div class="wrap cols"><nav class="rail" aria-label="장 목록">${vis.map(x=>h`<a href="#s/${x.id}" class="${x.p?'sub':''}" ${x==s?new Raw('aria-current="page"'):''}>${chapterSymbol(x)}${x.t}</a>`)}</nav>
  <div><article>${rich(s.x,PICS[s.id],STORY_FIGURES[s.id])}${chapterCases(s)}${near.length?h`<section class="near"><h2>이 장에 나오는 활동</h2><div class="agrid">${near.map(act)}</div></section>`:''}${(s.n||[]).map(([k,t,b,l,u])=>h`<aside class="note"><h3>${t}${tag(k)}</h3>${rich(b)}<small>${l?h`근거: ${u?ext(l,u):l}`:''}</small></aside>`)}</article>
  <p class="src">출시 ${s.d} · 줄거리 확인 ${ext('위키백과',s.u||'https://en.wikipedia.org/wiki/Destiny_2')}${s.i?h` · 그림 ${s.i}`:''}${['s5','s8','s17','s18','s20','s6','anniv30','itl','ep3','s27','renegades','s28'].includes(s.id)?' · 대사 출처 국내 플레이 영상 한국어 자막':s.x.includes('\n> ')?' · 대사는 뜻을 살려 옮겼으며 게임 자막과 표현이 다를 수 있습니다':''}</p>
  <nav class="pn" aria-label="앞뒤 장">${i?h`<a href="#s/${vis[i-1].id}"><small>이전 기록</small>${vis[i-1].t}</a>`:''}${vis[i+1]?h`<a href="#s/${vis[i+1].id}"><small>다음 기록</small>${vis[i+1].t}</a>`:''}</nav></div></div></div>`;
  $('.rail [aria-current]')?.scrollIntoView({block:'nearest'});
}
const miss=()=>main.innerHTML='<div class="wrap empty"><p>찾으시는 기록이 없습니다. 위쪽 메뉴에서 다시 골라 주세요.</p></div>';

/* 무기·방어구 */
const rk=b=>Math.max(0,RAR.indexOf(b.r));
const flav=s=>{s=String(s||'').trim();return /^["“]/.test(s)&&/["”]$/.test(s)?s:`"${s}"`};
const pic=(u,c='')=>u?h`<img src="${A(B+u)}" alt="" loading="lazy" class="${c}">`:'';
const icon=b=>h`<span class="ico r${rk(b)}">${pic(b.i)}${pic(b.w)}</span>`;
const sub=(b,w)=>w?h`${SLOT[b.o]} · <span class="d${b.d}">${b.d}</span> · ${b.t}`:h`${CLS[b.c]} · ${b.t}`;
async function items(w){
  main.innerHTML='<div class="wrap empty"><p>장비 목록을 불러오고 있습니다.</p></div>';
  const at=location.hash,[L,P]=await Promise.all([load(w?'weapons':'armor'),w?load('perks'):[]]);
  if(location.hash!=at)return;
  const top=w?SLOT:CLS.slice(0,3),of=x=>w?x.o:x.c,parts=w?[...new Set(L.map(b=>b.t))].sort((a,b)=>a.localeCompare(b,'ko')):PART,els=['물리','전기','태양','공허','시공','초월'];
  const part=x=>w?x.t:PART[Math.min(4,PART.indexOf(x.t)<0?4:PART.indexOf(x.t))];
  const sel=(id,l,o)=>h`<select id="${id}" aria-label="${l}"><option value="">${l} 전체</option>${o.map(x=>h`<option>${x}</option>`)}</select>`;
  main.innerHTML=h`<div class="wrap"><div class="ph vault-head"><img src="${A('img/'+(w?'col/weapons-ig.png':'col/armor-ig.png'))}" alt=""><span class="en" lang="en">${w?'ARMORY · WEAPONS':'ARMORY · ARMOR'}</span><h1>${w?'무기 지식':'방어구 지식'}</h1><p>${w?'수호자의 무기고에 기록된 모든 무기를 슬롯과 속성별로 정리했습니다. 각 무기를 선택하면 능력치와 특성, 새겨진 지식 기록이 열립니다.':'타이탄, 헌터, 워록의 장비를 부위별로 정리했습니다. 방어구를 선택하면 고유 경이 속성과 세트 효과, 새겨진 전설을 확인하실 수 있습니다.'}</p></div>
  <div class="chips" id="top-k">${top.map((t,i)=>h`<button data-k="${i}" aria-pressed="${!i}">${t}</button>`)}</div>
  <div class="filt"><input id="fq" type="search" placeholder="${w?'무기 이름, 특성 이름':'방어구 이름, 세트 이름'}" aria-label="이름으로 찾기">${sel('f1','등급',[...RAR].reverse())}${sel('f2',w?'종류':'부위',parts)}${w?sel('f3','속성',els):''}<select id="fsort" aria-label="정렬 기준"><option value="rar_asc">일반→경이순</option><option value="rel">출시일순</option><option value="name">이름순</option></select></div>
  <p class="count" id="cnt" aria-live="polite"></p><div id="g"></div></div>`;
  let k=0;
  const cells=R=>h`<div class="grid">${R.map(x=>h`<button class="it" data-i="${(w?'w':'a')+x.h}">${icon(x)}<span><b>${x.n}</b><small>${x.r}${w?' · '+AMMO[x.a]:''}</small></span></button>`)}</div>`;
  const draw=()=>{
    const q=$('#fq').value.trim().toLowerCase(),a=$('#f1').value,b=$('#f2').value,c=$('#f3')?.value,so=$('#fsort')?.value||'rar_asc';
    let R=seek(q,has=>{
      const pq=new Set(q?P.flatMap((p,i)=>has(p[0])?[i]:[]):[]);
      return L.filter(x=>(!a||x.r==a)&&(!b||part(x)==b)&&(!c||x.d==c)&&(!q||has(x.n)||has(x.set?.[0])||pq.size&&[...(x.x||[]),...(x.p||[]).flat()].some(i=>pq.has(i))));
    });
    if(so=='rar_asc')R=[...R].sort((x,y)=>rk(y)-rk(x)||(x.rel??9e9)-(y.rel??9e9));
    else if(so=='name')R=[...R].sort((x,y)=>x.n.localeCompare(y.n,'ko'));
    else R=[...R].sort((x,y)=>(x.rel??9e9)-(y.rel??9e9));
    const n=top.map((_,i)=>R.filter(x=>of(x)==i).length);
    if(!n[k]&&R.length)k=n.findIndex(Boolean);
    $$('#top-k button').forEach((e,i)=>{e.ariaPressed=i==k;e.textContent=`${top[i]} ${n[i].toLocaleString()}`});
    $('#cnt').textContent=R.length?'':'조건에 맞는 장비가 없습니다. 낱말이나 조건을 줄여 보세요.';
    const V=R.filter(x=>of(x)==k);
    $('#g').innerHTML=put(parts.map(p=>[p,V.filter(x=>part(x)==p)]).filter(([,r])=>r.length).map(([p,r])=>h`<section class="kind"><h2>${!w&&p==PART[4]?r[0].t:p}<small>${r.length}</small></h2>${w?els.map(e=>[e,r.filter(x=>x.d==e)]).filter(([,z])=>z.length).map(([e,z])=>h`<h3 class="d${e}">${e}<small>${z.length}</small></h3>${cells(z)}`):cells(r)}</section>`));
  };
  $('.filt').oninput=draw;
  $('#top-k').onclick=e=>{const b=e.target.closest('button');if(b){k=+b.dataset.k;draw()}};
  draw();
  // 데스티니 2 인게임 스타일 호버 팝업 툴팁
  const byId=new Map(L.map(x=>[x.h,x]));
  let tip=$('#it-tip');
  if(!tip){tip=document.createElement('div');tip.id='it-tip';tip.className='it-tip';tip.setAttribute('aria-hidden','true');document.body.append(tip)}
  let curBtn=null;
  const hideTip=()=>{if(!curBtn)return;curBtn=null;tip.classList.remove('on')};
  const placeTip=r=>{
    const tw=tip.offsetWidth||330,th=tip.offsetHeight||220,gap=12;
    let left=r.right+gap;
    if(left+tw>innerWidth-12)left=r.left-tw-gap;
    if(left<12)left=Math.max(12,innerWidth-tw-12);
    let top=r.top;
    if(top+th>innerHeight-12)top=Math.max(12,innerHeight-th-12);
    tip.style.left=left+'px';tip.style.top=top+'px';
  };
  const showTip=btn=>{
    if(!matchMedia('(hover:hover)').matches)return;
    const b=byId.get(+btn.dataset.i.slice(1));if(!b)return;
    curBtn=btn;
    const intr=(b.x||[]).map(i=>P[i]).filter(Boolean);
    const perks=(b.p||[]).flatMap(c=>c.slice(0,1)).map(i=>P[i]).filter(Boolean).slice(0,4);
    tip.className=`it-tip r${rk(b)} on`;
    tip.innerHTML=h`<div class="it-th"><b>${b.n}</b><small>${b.r} · ${sub(b,w)}${w?' · '+AMMO[b.a]:''}</small></div>
    <div class="it-tb">${b.f?h`<p class="it-fl">${flav(b.f)}</p>`:''}${b.v?h`<div class="it-st">${b.v.slice(0,6).map(([k,v])=>h`<div><span>${k}</span><b>${v}</b>${['탄창','분당 발사 수','충전 시간','당기는 시간'].includes(k)?'':h`<i><u style="width:${Math.min(100,v)}%"></u></i>`}</div>`)}</div>`:''}${intr.length?h`<div class="it-pk">${intr.map(p=>h`<div class="it-pr">${pic(p[3])}<span><b>${p[0]}</b><small>${p[1].slice(0,72)}${p[1].length>72?'…':''}</small></span></div>`)}</div>`:''}${perks.length?h`<div class="it-pks">${perks.map(p=>h`<span>${pic(p[3])}${p[0]}</span>`)}</div>`:''}${b.set?h`<div class="it-set"><b>세트: ${b.set[0]}</b><small>${b.set.slice(1).map(([n,t])=>`${n}개 · ${t}`).join(' / ')}</small></div>`:''}<div class="it-ft">클릭하여 상세 능력치 및 지식 보기</div></div>`;
    placeTip(btn.getBoundingClientRect());
  };
  const gEl=$('#g');
  gEl.onmouseover=e=>{if(!finePtr())return;const btn=e.target.closest('.it[data-i]');if(btn&&btn!=curBtn)showTip(btn)};
  gEl.onmouseout=e=>{if(curBtn&&!curBtn.contains(e.relatedTarget))hideTip()};
  gEl.onclick=hideTip;
  addEventListener('scroll',hideTip,{passive:true,signal:pageScope.signal});
  pageScope.signal.addEventListener('abort',hideTip,{once:true});
}
/* 고스트 의체·참새·우주선 장비 */
const GEAR_CATS=['고스트 의체','참새','우주선'];
async function gear(){
  main.innerHTML='<div class="wrap empty"><p>장비 목록을 불러오고 있습니다.</p></div>';
  const at=location.hash,L=await load('gear');
  if(location.hash!=at)return;
  const sel=(id,l,o)=>h`<select id="${id}" aria-label="${l}"><option value="">${l} 전체</option>${o.map(x=>h`<option>${x}</option>`)}</select>`;
  main.innerHTML=h`<div class="wrap"><div class="ph vault-head"><img src="${A('img/col/equipment-ig.png')}" alt=""><span class="en" lang="en">ARMORY · GEAR</span><h1>고스트·참새·우주선</h1><p>수호자와 함께하는 고스트 의체, 참새, 우주선 장비를 등급과 출시 순서대로 정리했습니다. 커서를 올리면 미리보기가 열리고 클릭하면 상세 지식 기록이 표시됩니다.</p></div>
  <div class="chips" id="top-k">${GEAR_CATS.map((t,i)=>h`<button data-k="${i}" aria-pressed="${!i}">${t}</button>`)}</div>
  <div class="filt"><input id="fq" type="search" placeholder="고스트·참새·우주선 이름, 획득처" aria-label="장비 찾기">${sel('f1','등급',[...RAR].reverse())}<select id="fsort" aria-label="정렬 기준"><option value="rar_asc">일반→경이순</option><option value="rel">출시일순</option><option value="name">이름순</option></select></div>
  <p class="count" id="cnt" aria-live="polite"></p><div id="g"></div></div>`;
  let k=0;
  const catOf=x=>x.k==0?0:x.k==3?2:1;
  const draw=()=>{
    const q=$('#fq').value.trim().toLowerCase(),a=$('#f1').value,so=$('#fsort')?.value||'rar_asc';
    let R=seek(q,has=>L.filter(x=>(!a||x.r==a)&&(!q||has(x.n)||has(x.f)||has(x.src))));
    if(so=='rar_asc')R=[...R].sort((x,y)=>rk(y)-rk(x)||(x.rel??9e9)-(y.rel??9e9));
    else if(so=='name')R=[...R].sort((x,y)=>x.n.localeCompare(y.n,'ko'));
    else R=[...R].sort((x,y)=>(x.rel??9e9)-(y.rel??9e9));
    const n=GEAR_CATS.map((_,i)=>R.filter(x=>catOf(x)==i).length);
    if(!n[k]&&R.length)k=n.findIndex(Boolean);
    $$('#top-k button').forEach((e,i)=>{e.ariaPressed=i==k;e.textContent=`${GEAR_CATS[i]} ${n[i].toLocaleString()}`});
    const V=R.filter(x=>catOf(x)==k);
    $('#cnt').textContent=V.length?`${V.length.toLocaleString()}개`:'조건에 맞는 장비가 없습니다.';
    $('#g').innerHTML=V.length?put(h`<div class="grid">${V.map(x=>h`<button class="it" data-i="g${x.h}">${icon(x)}<span><b>${x.n}</b><small>${x.r} · ${x.t}</small></span></button>`)}</div>`):'';
  };
  $('.filt').oninput=draw;
  $('#top-k').onclick=e=>{const b=e.target.closest('button');if(b){k=+b.dataset.k;draw()}};
  draw();
  const byId=new Map(L.map(x=>[x.h,x]));
  let tip=$('#it-tip');
  if(!tip){tip=document.createElement('div');tip.id='it-tip';tip.className='it-tip';tip.setAttribute('aria-hidden','true');document.body.append(tip)}
  let curBtn=null;
  const hideTip=()=>{if(!curBtn)return;curBtn=null;tip.classList.remove('on')};
  const showTip=btn=>{
    if(!matchMedia('(hover:hover)').matches)return;
    const b=byId.get(+btn.dataset.i.slice(1));if(!b)return;
    curBtn=btn;
    tip.className=`it-tip r${rk(b)} on`;
    tip.innerHTML=h`<div class="it-th"><b>${b.n}</b><small>${b.r} · ${b.t}</small></div>
    <div class="it-tb">${b.f?h`<p class="it-fl">${flav(b.f)}</p>`:''}${b.src?h`<div class="it-set"><b>얻는 곳</b><small>${b.src}</small></div>`:''}<div class="it-ft">${b.l?'클릭하여 상세 정보 및 지식 보기':'클릭하여 상세 정보 보기'}</div></div>`;
    const r=btn.getBoundingClientRect(),tw=tip.offsetWidth||330,th=tip.offsetHeight||180,gap=12;
    let left=r.right+gap;
    if(left+tw>innerWidth-12)left=r.left-tw-gap;
    if(left<12)left=Math.max(12,innerWidth-tw-12);
    let top=r.top;
    if(top+th>innerHeight-12)top=Math.max(12,innerHeight-th-12);
    tip.style.left=left+'px';tip.style.top=top+'px';
  };
  const gEl=$('#g');
  gEl.onmouseover=e=>{if(!finePtr())return;const btn=e.target.closest('.it[data-i]');if(btn&&btn!=curBtn)showTip(btn)};
  gEl.onmouseout=e=>{if(curBtn&&!curBtn.contains(e.relatedTarget))hideTip()};
  gEl.onclick=hideTip;
  addEventListener('scroll',hideTip,{passive:true,signal:pageScope.signal});
  pageScope.signal.addEventListener('abort',hideTip,{once:true});
}
/* 활동·지식 */
// 출시 순서대로 장마다 묶는다. 시기를 모르는 것은 맨 뒤로 보낸다
const eras=(L,of,cell,rest)=>put([...STORY.filter(seen),null].map(s=>[s,L.filter(a=>of(a)==(s?s.id:''))]).filter(([,r])=>r.length).map(([s,r])=>h`<section class="kind"><h2>${s?h`<a href="#s/${s.id}">${s.t}</a>`:rest}<small>${s?s.d:''}</small></h2>${cell(r)}</section>`));
const MAIN=['공격전','레이드','던전'];
const ACT_SYM=k=>k=='공격전'||k=='전장'?'img/act/strike.svg':k=='레이드'?'img/act/raid.svg':k=='던전'?'img/act/dungeon.png':k=='경이 임무'?'img/act/exotic-mission.png':'img/act/vanguard.svg';
const actSymImg=k=>h`<img class="act-sym" src="${A(ACT_SYM(k))}" alt="" aria-hidden="true">`;
const isBG=a=>!a.d1&&/전장:|Battleground:/i.test(`${a.n} ${a.e||''}`);
async function acts(id){
  const at=location.hash,L=[...ACT1,...await load('acts')];
  if(location.hash!=at)return;
  const when={};for(const i in NEAR)for(const n of NEAR[i])when[n]??=i;
  const tabs=[
    ['데스티니 1',a=>a.d1,''],
    ['공격전',a=>!a.d1&&a.k=='공격전'&&!isBG(a),'공격전'],
    ['전장',a=>isBG(a),'전장'],
    ['레이드',a=>!a.d1&&a.k=='레이드','레이드'],
    ['던전',a=>!a.d1&&a.k=='던전','던전'],
    ['임무·모험·황혼전',a=>!a.d1&&!MAIN.includes(a.k)&&!isBG(a),'임무']
  ];let k=tabs[id]?+id:0;
  main.innerHTML=h`<div class="wrap"><div class="ph vault-head"><img src="${A('img/act/vanguard.svg')}" alt=""><span class="en" lang="en">OPERATIONS · ACTIVITIES</span><h1>활동</h1><p>공격전, 전장, 레이드, 던전과 주요 작전을 출시 순서대로 분류했습니다. 태양계 곳곳에서 치른 결전의 기록을 종류별로 살펴보십시오.</p></div><div class="chips">${tabs.map(([t,,ic],i)=>h`<button data-k="${i}" aria-pressed="${i==k}">${ic?actSymImg(ic):''}${t}</button>`)}</div>
  <div class="filt"><input id="fq" type="search" placeholder="활동 이름, 장소, 설명" aria-label="활동 찾기"></div><p class="count" id="cnt" aria-live="polite"></p><div id="g"></div></div>`;
  const draw=()=>{const q=$('#fq').value.trim().toLowerCase(),R=seek(q,has=>L.filter(a=>tabs[k][1](a)&&(!q||[a.n,a.e,a.p,a.x].some(has))));
    const single=k>=1&&k<=4;
    $('#g').innerHTML=eras(R,a=>a.s||when[a.n]||'',r=>single?h`<div class="agrid">${r.map(act)}</div>`:[...new Set(r.map(a=>a.k))].sort((a,b)=>MAIN.indexOf(a)-MAIN.indexOf(b)).map(c=>h`<h3 class="act-gh">${actSymImg(c)}${c}</h3><div class="agrid">${r.filter(a=>a.k==c).map(act)}</div>`),'나온 시기를 확인하지 못한 활동');
    if(mobilePhotos()){resetPhotos();watchPhotos($('#g'))}
    const n=$$('#g .ac').length;$('#cnt').textContent=n?`${n.toLocaleString()}개`:'일치하는 활동이 없습니다. 더 짧은 낱말로 찾아보세요.'};
  $('.chips').onclick=e=>{const b=e.target.closest('button');if(b){k=+b.dataset.k;$$('.chips button').forEach(x=>x.ariaPressed=x==b);draw()}};
  $('#fq').oninput=draw;draw();
}
const actkey=n=>{let p;do{p=n;n=n.replace(/^(황혼전 그랜드마스터|무장주간 황혼전|그랜드마스터|시련|황혼전|미확인 프레임|일일 영웅 이야기 임무|영웅 이야기 임무|전설 캠페인|전설|진행 중인 임무): |^전설 | ?\((전설|영웅|에픽|전문가|마스터)\)$|: 비공개$| \(비공개\)$/g,'')}while(n!=p);return n},actsum=a=>{const S=window.ACTSUM||{};return S[a.n]||S[actkey(a.n)]||(a.x.length<20&&S[a.x])||''};
const act=a=>h`<div class="ac">${a.i.startsWith("img/")?h`<img ${mobilePhotos()?lazySrc(a.i):h`src="${A(a.i)}"`} alt="" loading="lazy">`:pic(a.i)}<div><h3 class="act-th">${actSymImg(a.k)}<span>${a.n}</span></h3><span class="en" lang="en">${a.e}</span><small>${a.d1?'데스티니 1 ':''}${a.k}${a.p?' · '+a.p:''}</small><p>${a.x}</p>${(s=>s?h`<p class="ay">${s}</p>`:'')(actsum(a))}${caseLink(a)}</div></div>`;
const cover=(b,i)=>b[6]?h`<img src="${A(`img/book/${i}.webp`)}" alt="" loading="lazy">`:h`<i aria-hidden="true">${b[0]}</i>`;
const D2_CATS=['선봉대','빛','황혼과 새벽','어둠','의식'];
const D2_ICO={
  '선봉대':'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 7h7l7 14 7-14h7L16 27 2 7zm9.5 0h9L16 16 11.5 7z" fill="currentColor"/></svg>',
  '빛':'<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 5l4.2 6.8L27 16l-6.8 4.2L16 27l-4.2-6.8L5 16l6.8-4.2z" fill="currentColor"/></svg>',
  '황혼과 새벽':'<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,3 28,10 28,22 16,29 4,22 4,10" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="16" cy="16" r="7" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M16 9v14M9 16h14" stroke="currentColor" stroke-width="1.2"/></svg>',
  '어둠':'<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,3 29,16 16,29 3,16" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="16" cy="16" r="5.5" fill="currentColor"/></svg>',
  '의식':'<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 3"/><circle cx="16" cy="16" r="3" fill="currentColor"/></svg>'
};
const D1_ICO={
  'Guardian':'<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,3 27,9 27,23 16,29 5,23 5,9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 8l5 8-5 8-5-8z" fill="currentColor"/></svg>',
  'Inventory':'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 12h20l-2 13H8L6 12zm5-5h10v5H11V7z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 17h8" stroke="currentColor" stroke-width="1.8"/></svg>',
  'Allies':'<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="16" cy="16" r="4" fill="currentColor"/><path d="M16 2v4M16 26v4M2 16h4M26 16h4" stroke="currentColor" stroke-width="1.5"/></svg>',
  'Enemies':'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4l11 22H5L16 4z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="16" cy="18" r="3" fill="currentColor"/></svg>',
  'Places':'<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><ellipse cx="16" cy="16" rx="14" ry="4.5" fill="none" stroke="currentColor" stroke-width="1.4" transform="rotate(-22 16 16)"/></svg>',
  'Activities':'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 6l18 10-18 10V6z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 12l7 4-7 4v-8z" fill="currentColor"/></svg>'
};
const LORE_BOOK_ICO='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 6h10a3 3 0 0 1 2 1 3 3 0 0 1 2-1h10v19H18a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4V6z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 7v19" stroke="currentColor" stroke-width="1.4"/><polygon points="16,12 19,15 16,18 13,15" fill="currentColor"/></svg>';
const PAGE_ICO=n=>new Raw(`<svg viewBox="0 0 28 34" aria-hidden="true"><path d="M2 12L12 2h14v20" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2 12h10V2" fill="currentColor" opacity=".85"/><path d="M2 12v20h12" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span>${n}</span>`);
let grimRx=null,grimMap=null;
function initGrimTerms(terms){
  if(grimRx)return;
  grimMap=new Map();
  const keys=[];
  for(const [en,ko,cx] of terms){
    const k=en.toLowerCase();
    if(!grimMap.has(k)){grimMap.set(k,[en,ko,cx]);keys.push(en.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));}
  }
  keys.sort((a,b)=>b.length-a.length);
  grimRx=new RegExp(`\\b(${keys.join('|')})\\b`,'gi');
}
function renderGrimText(text,mode,terms){
  if(!text)return '';
  initGrimTerms(terms);
  const paras=text.trim().split(/\n\s*\n/);
  return paras.map(p=>{
    const escaped=esc(p.trim());
    const linked=escaped.replace(grimRx,m=>{
      const info=grimMap.get(m.toLowerCase());
      if(!info)return m;
      const [,ko,cx]=info;
      const hasCx=cx&&CODEX[cx];
      if(mode=='annot'){
        return hasCx?`<button class="term" data-c="${cx}">${m}<em class="gk">(${ko})</em></button>`:`<span class="gterm">${m}<em class="gk">(${ko})</em></span>`;
      }
      return hasCx?`<button class="term" data-c="${cx}" title="${ko}">${m}</button>`:m;
    });
    return new Raw(`<p>${linked.replace(/\n/g,'<br>')}</p>`);
  });
}
function findGrimTerms(text,terms){
  if(!text)return [];
  initGrimTerms(terms);
  const seenT=new Set(),out=[];
  for(const m of text.matchAll(grimRx)){
    const info=grimMap.get(m[0].toLowerCase());
    if(info&&!seenT.has(info[1])){seenT.add(info[1]);out.push(info);}
  }
  return out;
}
const gcover=(img,ko,en)=>img?h`<span class="gcov"><img src="${A(B+img)}" alt="" loading="lazy" data-gone><i aria-hidden="true"><span>${ko}</span><small lang="en">${en}</small></i></span>`:h`<i aria-hidden="true">${ko}</i>`;
const LORE_CAT_IMG={'선봉대':'img/lore/vanguard.png','빛':'img/lore/light.png','황혼과 새벽':'img/lore/dusk.png','어둠':'img/lore/darkness.png','의식':'img/lore/ritual.png'};
let loreCxRev=null;
async function loreCxPills(bi,ei){
  const box=$('#l-cx');if(!box)return;
  try{if(!loreCxRev){const idx=await load('cxlore');loreCxRev=new Map();for(const [k,L] of Object.entries(idx))for(const [b,e] of L){const key=b+'/'+e;if(!loreCxRev.has(key))loreCxRev.set(key,[]);loreCxRev.get(key).push(k)}}}catch{return}
  const ks=(loreCxRev.get(bi+'/'+ei)||[]).filter(k=>CODEX[k]);
  if(!ks.length||$('#l-cx')!==box)return;
  box.innerHTML=put(h`<div class="gterms" aria-label="백과에서 더 보기"><small>백과</small>${ks.map(k=>h`<button class="gpill term" data-c="${k}">${k}</button>`)}</div>`);
}
async function lore(id,n,subId){
  const at=location.hash,isD1=id=='d1',isSub=id=='sub',isPan=id=='pantheon',isCE=id=='ce';
  if(isCE){
    const C=await load('collectors');
    if(location.hash!=at)return;
    let selBook=(n!=null&&C[+n])?+n:0;
    let selCh=(subId!=null&&C[selBook].chs[+subId])?+subId:0;

    const totalChs=C.reduce((a,b)=>a+b.chs.length,0);
    main.innerHTML=h`<div class="bt-lore"><div class="wrap">
      <div class="btl-top">
        <div class="btl-bc"><b>Lore</b><span>//</span><em id="l-cur">컬렉터즈 에디션 로어</em></div>
        <div class="d2l-right">
          <div class="d2l-sw"><a href="#lore">데스티니 2 지식</a><a href="#lore/d1">데스티니 1 그리모어</a><a href="#lore/sub">하위직업 지식</a><a href="#lore/pantheon">만신전 보스</a><a href="#lore/ce" aria-current="page">컬렉터즈 로어</a></div>
          <div class="d2l-tot"><small>한정판 로어북</small><b>${C.length}권 · ${totalChs}장</b></div>
        </div>
      </div>
      <div class="btl-3 btl-sub">
        <aside class="btl-col1">
          <div class="ce-hd"><b>COLLECTOR'S EDITION</b><small>확장팩 실물 한정판 공식 로어북 완역</small></div>
          <div class="sub-list" id="ce-list">${C.map((b,i)=>h`<button class="sub-row ce-row" data-ci="${i}" aria-current="${i==selBook}">
            <span class="pan-num">${b.yr}</span>
            <span><b>${b.t}</b><small>${b.exp} · ${b.chs.length}장</small></span>
          </button>`)}</div>
        </aside>
        <section class="btl-col2" id="l-mid"></section>
        <section class="btl-col3" id="l-read"></section>
      </div>
    </div></div>`;

    const showCh=ci=>{
      const b=C[selBook];
      selCh=Math.max(0,Math.min(b.chs.length-1,ci));
      const ch=b.chs[selCh];
      $$('#ce-list button').forEach(el=>el.ariaCurrent=+el.dataset.ci==selBook?'true':'false');
      $('#l-mid').innerHTML=h`<div class="btl-mh">${b.t}</div>
      <div class="sub-art ce-art"><img src="${A(b.img)}" alt="${b.t}" loading="lazy" data-gone><span class="pan-wk">${b.exp} · ${b.yr}</span></div>
      <div class="btl-cnt">${selCh+1} / ${b.chs.length}</div>
      <div class="btl-nums" id="l-nums">${b.chs.map((x,j)=>h`<button data-ch="${j}" aria-current="${j==selCh}" title="${x.t}">${j+1}</button>`)}</div>`;
      $('#l-read').innerHTML=h`<div class="btl-rh sub-rh"><span>${ch.t}</span><span class="sub-tag" lang="en">${b.en}</span></div>
      <div class="btl-rbody"><div class="btl-txt">${ch.x}</div>${ch.en?h`<details class="gorig"><summary>영어 원문 보기 <span lang="en">${ch.te||b.en}</span></summary><div class="lt gtxt" lang="en">${ch.en}</div></details>`:''}</div>`;
      setHash(`#lore/ce/${selBook}/${selCh}`);
    };

    $('#ce-list').onclick=e=>{const b=e.target.closest('[data-ci]');if(b){selBook=+b.dataset.ci;showCh(0)}};
    $('#l-mid').onclick=e=>{const b=e.target.closest('[data-ch]');if(b)showCh(+b.dataset.ch)};
    showCh(selCh);
    return;
  }
  if(isPan){
    const P=await load('pantheon');
    if(location.hash!=at)return;
    let selIdx=(n!=null&&P[+n])?+n:0;

    main.innerHTML=h`<div class="bt-lore"><div class="wrap">
      <div class="btl-top">
        <div class="btl-bc"><b>Lore</b><span>//</span><em id="l-cur">만신전 · 선봉대 표적 보고서</em></div>
        <div class="d2l-right">
          <div class="d2l-sw"><a href="#lore">데스티니 2 지식</a><a href="#lore/d1">데스티니 1 그리모어</a><a href="#lore/sub">하위직업 지식</a><a href="#lore/pantheon" aria-current="page">만신전 보스</a><a href="#lore/ce">컬렉터즈 로어</a></div>
          <div class="d2l-tot"><small>선봉대 급보</small><b>${P.length}명</b></div>
        </div>
      </div>
      <div class="btl-3 btl-sub">
        <aside class="btl-col1">
          <div class="pan-hd"><b>선봉대 – 수호자 급보</b><small>전국 지명 수배 · 만신전 공식 보스 설정</small></div>
          <div class="sub-list" id="pan-list">${P.map((b,i)=>h`<button class="sub-row pan-row" data-pi="${i}" aria-current="${i==selIdx}">
            <span class="pan-num">${String(i+1).padStart(2,'0')}</span>
            <span><b>${b.n}</b><small>${b.raid} · ${b.wk.split(' · ')[0]}</small></span>
          </button>`)}</div>
        </aside>
        <section class="btl-col2" id="l-mid"></section>
        <section class="btl-col3" id="l-read"></section>
      </div>
    </div></div>`;

    const showBoss=i=>{
      selIdx=Math.max(0,Math.min(P.length-1,i));
      const b=P[selIdx];
      $$('#pan-list button').forEach(el=>el.ariaCurrent=+el.dataset.pi==selIdx?'true':'false');
      $('#l-mid').innerHTML=h`<div class="btl-mh">${b.n}</div>
      <div class="sub-art pan-art"><img src="${A(B+b.img)}" alt="${b.n}" loading="lazy" data-gone><span class="pan-wk">${b.wk}</span></div>
      <div class="pan-meta"><div><small>영문 표기</small><b lang="en">${b.en}</b></div><div><small>출전 레이드</small><b>${b.raid}</b></div><div><small>공식 출처</small><b>${b.src}</b></div></div>
      <div class="btl-cnt">${selIdx+1} / ${P.length}</div>
      <div class="btl-nums" id="l-nums">${P.map((x,j)=>h`<button data-pi="${j}" aria-current="${j==selIdx}" title="${x.n}">${j+1}</button>`)}</div>`;
      $('#l-read').innerHTML=h`<div class="btl-rh sub-rh"><span>${b.n}</span><span class="pan-alert">VANGUARD DISPATCH · 지명 수배</span></div>
      <div class="btl-rbody">
        <div class="pan-box"><h3>분류</h3><p>${b.cls}</p></div>
        <div class="pan-box pan-haz"><h3>위험 요소</h3><ul>${b.haz.map(x=>h`<li>${x}</li>`)}</ul></div>
        <div class="pan-box"><h3>정보</h3><div class="btl-txt">${b.intel}</div></div>
        <div class="pan-box pan-note"><h3>참고</h3><ul>${b.note.map(x=>h`<li>${x}</li>`)}</ul></div>
      </div>`;
      setHash(`#lore/pantheon/${selIdx}`);
    };

    $('#pan-list').onclick=e=>{const b=e.target.closest('[data-pi]');if(b)showBoss(+b.dataset.pi)};
    $('#l-mid').onclick=e=>{const b=e.target.closest('[data-pi]');if(b)showBoss(+b.dataset.pi)};
    showBoss(selIdx);
    return;
  }
  if(isSub){
    const S=await load('subclasses');
    if(location.hash!=at)return;
    const totalLore=S.reduce((a,s)=>a+1+(s.lo?1:0),0);
    const clsNames=['타이탄','헌터','워록'];
    const elCol={void:'#9d6bff',solar:'#f2852c',arc:'#5ec8e8',stasis:'#4a78e8',strand:'#38d67a',prism:'#e879c6'};
    let selIdx=(n!=null&&S[+n])?+n:0;
    let selCls=S[selIdx].c;
    let verMode='both';

    main.innerHTML=h`<div class="bt-lore"><div class="wrap">
      <div class="btl-top">
        <div class="btl-bc"><b>Lore</b><span>//</span><em id="l-cur">하위직업 · ${clsNames[selCls]}</em></div>
        <div class="d2l-right">
          <div class="d2l-sw"><a href="#lore">데스티니 2 지식</a><a href="#lore/d1">데스티니 1 그리모어</a><a href="#lore/sub" aria-current="page">하위직업 지식</a><a href="#lore/pantheon">만신전 보스</a><a href="#lore/ce">컬렉터즈 로어</a></div>
          <div class="d2l-tot"><small>하위직업 · 기록</small><b>${S.length}종 · ${totalLore}편</b></div>
        </div>
      </div>
      <div class="btl-3 btl-sub">
        <aside class="btl-col1">
          <div class="sub-cls" id="sub-cls">${clsNames.map((cn,ci)=>h`<button data-ci="${ci}" aria-pressed="${ci==selCls}">${cn}</button>`)}</div>
          <div class="sub-list" id="sub-list"></div>
        </aside>
        <section class="btl-col2" id="l-mid"></section>
        <section class="btl-col3" id="l-read"></section>
      </div>
    </div></div>`;

    const renderRead=()=>{
      const s=S[selIdx],col=elCol[s.ek]||'#fff';
      const hasOld=!!s.lo;
      const show3=!hasOld||verMode=='both'||verMode=='3';
      const showOld=hasOld&&(verMode=='both'||verMode=='old');
      $('#l-read').innerHTML=h`<div class="btl-rh sub-rh">
        <span>${s.n} <small style="color:${col};font-weight:600;margin-left:6px">${s.ck} · ${s.e}</small></span>
        ${hasOld?h`<div class="sub-ver" id="sub-ver">
          <button data-v="both" aria-pressed="${verMode=='both'}">함께 보기</button>
          <button data-v="3" aria-pressed="${verMode=='3'}">하위직업 3.0</button>
          <button data-v="old" aria-pressed="${verMode=='old'}">개편 전</button>
        </div>`:h`<span class="sub-tag" style="border-color:${col};color:${col}">하위직업 3.0</span>`}
      </div>
      <div class="btl-rbody">
        ${show3?h`<div class="sub-sec">
          <div class="sub-sh"><span class="sub-badge" style="border-color:${col};color:${col}">하위직업 3.0</span><small>${s.n} · 개편 후 공식 지식</small></div>
          <div class="btl-txt">${s.l3}</div>
        </div>`:''}
        ${showOld?h`<div class="sub-sec sub-sec-old">
          <div class="sub-sh"><span class="sub-badge sub-badge-old">개편 전 (구 버전)</span><small>${s.n} · 하위직업 3.0 이전 공식 지식</small></div>
          ${s.los?h`<p class="sub-oldsub">${flav(s.los)}</p>`:''}
          <div class="btl-txt">${s.lo}</div>
        </div>`:''}
      </div>`;
      $('#sub-ver')?.addEventListener('click',e=>{
        const b=e.target.closest('[data-v]');if(!b)return;
        verMode=b.dataset.v;renderRead();
      });
    };

    const showSub=gi=>{
      selIdx=gi;
      const s=S[selIdx],col=elCol[s.ek]||'#fff';
      const list=S.map((x,i)=>[x,i]).filter(([x])=>x.c==selCls);
      const pos=list.findIndex(([,i])=>i==selIdx);
      $$('#sub-list button').forEach(b=>b.ariaCurrent=+b.dataset.si==selIdx?'true':'false');
      $('#l-mid').innerHTML=h`<div class="btl-mh">${s.n}</div>
      <div class="sub-art" style="--el:${col}">${s.s?h`<img src="${A(B+s.s)}" alt="${s.n}" loading="lazy" data-gone>`:''}${s.i?h`<img class="sub-ico" src="${A(B+s.i)}" alt="" aria-hidden="true">`:''}</div>
      ${s.f?h`<p class="sub-flav">${flav(s.f)}</p>`:''}
      <div class="btl-cnt">${pos+1} / ${list.length}</div>
      <div class="btl-nums" id="l-nums">${list.map(([x,i],j)=>h`<button data-si="${i}" aria-current="${i==selIdx}" title="${x.n}">${j+1}</button>`)}</div>`;
      renderRead();
      setHash(`#lore/sub/${selIdx}`);
    };

    const drawCls=pickIdx=>{
      $('#l-cur').textContent=`하위직업 · ${clsNames[selCls]}`;
      const list=S.map((x,i)=>[x,i]).filter(([x])=>x.c==selCls);
      if(pickIdx!=null&&list.some(([,i])=>i==pickIdx))selIdx=pickIdx;
      else if(!list.some(([,i])=>i==selIdx))selIdx=list[0][1];
      $('#sub-list').innerHTML=put(list.map(([x,i])=>h`<button class="sub-row" data-si="${i}" aria-current="${i==selIdx}" style="--el:${elCol[x.ek]||'#fff'}">
        <img src="${A(B+x.i)}" alt="" loading="lazy">
        <span><b>${x.n}</b><small>${x.e} · ${x.lo?'3.0 · 개편 전':'3.0'}</small></span>
      </button>`));
      showSub(selIdx);
    };

    $('#sub-cls').onclick=e=>{
      const b=e.target.closest('[data-ci]');if(!b)return;
      selCls=+b.dataset.ci;
      $$('#sub-cls button').forEach(x=>x.ariaPressed=+x.dataset.ci==selCls);
      drawCls();
    };
    $('#sub-list').onclick=e=>{const b=e.target.closest('[data-si]');if(b)showSub(+b.dataset.si)};
    $('#l-mid').onclick=e=>{const b=e.target.closest('[data-si]');if(b)showSub(+b.dataset.si)};
    drawCls(selIdx);
    return;
  }
  if(isD1){
    const G=await load('grimoire');
    if(location.hash!=at)return;
    const {themes,pages,terms}=G;
    const totalCards=pages.reduce((s,p)=>s+p[4],0);
    let selPage=(n!=null&&pages[+n])?+n:0;
    let selTheme=pages[selPage][0];
    let curCards=[],curIdx=0,q='';

    main.innerHTML=h`<div class="bt-lore"><div class="wrap">
      <div class="btl-top">
        <div class="btl-bc"><b>Lore</b><span>//</span><em id="l-cur">${themes[selTheme][1]}</em></div>
        <div class="d2l-right">
          <div class="d2l-sw"><a href="#lore">데스티니 2 지식</a><a href="#lore/d1" aria-current="page">데스티니 1 그리모어</a><a href="#lore/sub">하위직업 지식</a><a href="#lore/pantheon">만신전 보스</a><a href="#lore/ce">컬렉터즈 로어</a></div>
          <div class="d2l-tot"><small>전체 기록</small><b>${totalCards.toLocaleString()}</b></div>
        </div>
      </div>
      <div class="btl-3">
        <aside class="btl-col1">
          <div class="btl-cats d1c" id="l-cats">${themes.map(([tid,ko],ti)=>h`<button data-c="${ti}" aria-pressed="${ti==selTheme}" title="${ko}">${new Raw(D1_ICO[tid]||'')}</button>`)}</div>
          <input class="d2l-q" id="fq" type="search" placeholder="분류·카드 제목 검색" aria-label="그리모어 찾기">
          <div class="btl-glist" id="l-list"></div>
        </aside>
        <section class="btl-col2" id="l-mid"></section>
        <section class="btl-col3" id="l-read"></section>
      </div>
    </div></div>`;

    const showCard=i=>{
      if(!curCards.length)return;
      curIdx=Math.max(0,Math.min(curCards.length-1,i));
      const p=pages[selPage];
      const [cid,ko,en,im,ik,ak,xk,ie,ae,xe]=curCards[curIdx];
      const found=findGrimTerms(`${ie}\n${xe}`,terms);
      const koHtml=h`<div class="btl-txt">${ik?h`<blockquote class="gquote"><p>${ik}</p>${ak?h`<cite>— ${ak}</cite>`:''}</blockquote>`:''}${xk||xe}</div>`;
      const enHtml=h`<details class="gorig"><summary>영어 원문 보기 <span lang="en">${en}</span></summary><div class="lt gtxt" lang="en">${ie?h`<blockquote class="gquote">${renderGrimText(ie,'en',terms)}${ae?h`<cite>— ${ae}</cite>`:''}</blockquote>`:''}${renderGrimText(xe,'en',terms)}</div></details>`;
      $('#l-mid').innerHTML=h`<div class="btl-mh">${p[1]}</div>
      <div class="btl-big">${im?h`<img src="${A(B+im)}" alt="${ko}" data-gone>`:gcover(p[3],p[1],p[2])}</div>
      <div class="btl-cnt">${curIdx+1} / ${curCards.length}</div>
      <div class="btl-nums" id="l-nums">${curCards.map((c,j)=>h`<button data-ln="${j}" aria-current="${j==curIdx}" title="${c[1]}">${j+1}</button>`)}</div>`;
      $('#l-read').innerHTML=h`<div class="btl-rh"><span>${ko}</span><img src="${A('img/lore/lore.png')}" alt="" aria-hidden="true"></div>
      <div class="btl-rbody"><span class="en" lang="en">${en}</span>${found.length?h`<div class="gterms" aria-label="등장 고유명사"><small>고유명사</small>${found.slice(0,16).map(([e,k,cx])=>cx&&CODEX[cx]?h`<button class="gpill term" data-c="${cx}">${k} <span lang="en">${e}</span></button>`:h`<span class="gpill">${k} <span lang="en">${e}</span></span>`)}</div>`:''}${koHtml}${enHtml}</div>`;
      setHash(`#lore/d1/${selPage}/${curIdx}`);
    };

    const selectPage=async(pi,openIdx)=>{
      selPage=pi;
      $$('#l-list button').forEach(b=>b.ariaCurrent=+b.dataset.p==pi?'true':'false');
      $('#l-read').innerHTML='<p class="d2l-msg">불러오는 중...</p>';
      curCards=await load('grim-'+pi);
      if(!location.hash.startsWith('#lore/d1'))return;
      showCard(openIdx!=null?openIdx:0);
    };

    const drawList=(initOpen)=>{
      const ql=q.toLowerCase();
      const vis=seek(ql,has=>pages.map((p,i)=>[p,i]).filter(([p])=>(ql?[p[1],p[2],...p[5],...p[6]].some(has):p[0]==selTheme)));
      $('#l-cur').textContent=ql?`검색: ${q}`:themes[selTheme][1];
      $('#l-list').innerHTML=vis.length?put(vis.map(([p,i])=>h`<button data-p="${i}" aria-current="${i==selPage}"><span>${p[1]}</span><small>${p[4]}</small></button>`)):'<p class="d2l-msg">일치하는 분류가 없습니다.</p>';
      if(vis.length&&!vis.some(([,i])=>i==selPage))selPage=vis[0][1];
      if(vis.length)selectPage(selPage,initOpen);
      else{$('#l-mid').innerHTML='';$('#l-read').innerHTML='<p class="d2l-msg">일치하는 그리모어가 없습니다.</p>';}
    };

    $('#l-cats').onclick=e=>{const b=e.target.closest('button');if(b){q='';$('#fq').value='';selTheme=+b.dataset.c;$$('#l-cats button').forEach(x=>x.ariaPressed=x==b);drawList()}};
    $('#l-list').onclick=e=>{const b=e.target.closest('button[data-p]');if(b)selectPage(+b.dataset.p,0)};
    $('#l-mid').onclick=e=>{const b=e.target.closest('button[data-ln]');if(b)showCard(+b.dataset.ln)};
    $('#fq').oninput=e=>{q=e.target.value.trim();drawList()};
    drawList(subId!=null?+subId:0);
    return;
  }

  // 데스티니 2 지식 — Bray.tech 3단 분할 + 번지 공식 심볼 & 무광 플랫 버튼
  const L=await load('books');
  if(location.hash!=at)return;
  const cats=D2_CATS.filter(c=>L.some(b=>b[1]==c));
  const totalEntries=L.reduce((s,b)=>s+b[3],0);
  let selBook=(id!=null&&id!='d2'&&L[+id])?+id:L.findIndex(b=>b[1]==cats[0]);
  if(selBook<0)selBook=0;
  let selCat=L[selBook][1];
  let curEntries=[],curIdx=0,q='';

  main.innerHTML=h`<div class="bt-lore"><div class="wrap">
    <div class="btl-top">
      <div class="btl-bc"><b>Lore</b><span>//</span><em id="l-cur">${selCat}</em></div>
      <div class="d2l-right">
        <div class="d2l-sw"><a href="#lore" aria-current="page">데스티니 2 지식</a><a href="#lore/d1">데스티니 1 그리모어</a><a href="#lore/sub">하위직업 지식</a><a href="#lore/pantheon">만신전 보스</a><a href="#lore/ce">컬렉터즈 로어</a></div>
        <div class="d2l-tot"><small>전체 기록</small><b>${totalEntries.toLocaleString()}</b></div>
      </div>
    </div>
    <div class="btl-3">
      <aside class="btl-col1">
        <div class="btl-cats" id="l-cats">${cats.map(c=>h`<button data-c="${c}" aria-pressed="${c==selCat}" title="${c}"><img src="${A(LORE_CAT_IMG[c]||'img/lore/lore.png')}" alt="${c}"></button>`)}</div>
        <input class="d2l-q" id="fq" type="search" placeholder="책 · 글 제목 검색" aria-label="지식 찾기">
        <div class="btl-books" id="l-list"></div>
      </aside>
      <section class="btl-col2" id="l-mid"></section>
      <section class="btl-col3" id="l-read"></section>
    </div>
  </div></div>`;

  const showEntry=i=>{
    if(!curEntries.length)return;
    curIdx=Math.max(0,Math.min(curEntries.length-1,i));
    const b=L[selBook];
    $('#l-mid').innerHTML=h`<div class="btl-mh">${b[0]}</div>
    <div class="btl-big">${cover(b,selBook)}</div>
    <div class="btl-cnt">${curIdx+1} / ${curEntries.length}</div>
    <div class="btl-nums" id="l-nums">${curEntries.map((e,j)=>h`<button data-ln="${j}" aria-current="${j==curIdx}" title="${e[0]}">${j+1}</button>`)}</div>`;
    $('#l-read').innerHTML=h`<div class="btl-rh"><span>${curEntries[curIdx][0]}</span><img src="${A('img/lore/lore.png')}" alt="" aria-hidden="true"></div>
    <div class="btl-rbody"><div class="btl-txt">${curEntries[curIdx][1]}</div><div id="l-cx"></div></div>`;
    loreCxPills(selBook,curIdx);
    setHash(`#lore/${selBook}/${curIdx}`);
  };

  const selectBook=async(bi,openIdx)=>{
    selBook=bi;
    $$('#l-list button').forEach(b=>b.ariaCurrent=+b.dataset.b==bi?'true':'false');
    $('#l-read').innerHTML='<p class="d2l-msg">불러오는 중...</p>';
    curEntries=await load('book-'+bi);
    if(location.hash.split('/')[0]!='#lore')return;
    showEntry(openIdx!=null?openIdx:0);
  };

  const drawList=(initOpen)=>{
    const ql=q.toLowerCase();
    const vis=seek(ql,has=>L.map((b,i)=>[b,i]).filter(([b])=>(ql?[b[0],b[2],...b[4]].some(has):b[1]==selCat)));
    $('#l-cur').textContent=ql?`검색: ${q}`:selCat;
    $('#l-list').innerHTML=vis.length?put(vis.map(([b,i])=>h`<button class="btl-bk" data-b="${i}" aria-current="${i==selBook}" title="${b[0]}">${cover(b,i)}<span class="btl-bn">${b[0]}</span></button>`)):'<p class="d2l-msg">일치하는 서적이 없습니다.</p>';
    if(vis.length&&!vis.some(([,i])=>i==selBook))selBook=vis[0][1];
    if(vis.length)selectBook(selBook,initOpen);
    else{$('#l-mid').innerHTML='';$('#l-read').innerHTML='<p class="d2l-msg">일치하는 지식이 없습니다.</p>';}
  };

  $('#l-cats').onclick=e=>{const b=e.target.closest('button');if(b){q='';$('#fq').value='';selCat=b.dataset.c;$$('#l-cats button').forEach(x=>x.ariaPressed=x==b);drawList()}};
  $('#l-list').onclick=e=>{const b=e.target.closest('button[data-b]');if(b)selectBook(+b.dataset.b,0)};
  $('#l-mid').onclick=e=>{const b=e.target.closest('button[data-ln]');if(b)showEntry(+b.dataset.ln)};
  $('#fq').oninput=e=>{q=e.target.value.trim();drawList()};
  drawList(n!=null?+n:0);
}
// 무기·방어구·장비 목록에 없는 수집품(장식, 문양, 안료, 개조 부품 등)의 공식 설명
const extraItems=async()=>Object.assign({},...await Promise.all([load('armor-extra'),load('col-extra')]));
async function inspect(key){
  const kind=key[0],w=kind=='w',extra=kind=='o',g=kind=='g'||extra,id=+key.slice(1);
  const [L,P]=await Promise.all([extra?extraItems():load(w?'weapons':g?'gear':'armor'),g?[]:load('perks')]);
  const b=extra?L[id]:L.find(x=>x.h==id);
  if(!b)return;
  const pk=i=>h`<button class="pk" data-p="${i}" aria-label="${P[i][0]}" title="${P[i][0]}">${pic(P[i][3])}</button>`;
  const full=i=>h`<div class="intr"><span class="pk">${pic(P[i][3])}</span><span><b>${P[i][0]}</b><br>${P[i][1]}</span></div>`;
  open(h`<button class="x" aria-label="닫기">×</button><div class="insp r${rk(b)}">${pic(b.s,'shot')}<div class="ihead"><h2>${b.n}</h2>${b.r} · ${g?b.t:sub(b,w)}${w?' · '+AMMO[b.a]:''}</div>
  <div class="ibody"><div>${b.f?h`<p class="flav">${extra?b.f:flav(b.f)}</p>`:''}${b.v?h`<h3>능력치</h3>${b.v.map(([k,v])=>h`<div class="stat"><span>${k}</span><b>${v}</b>${['탄창','분당 발사 수','충전 시간','당기는 시간'].includes(k)?'':h`<i style="--w:${Math.min(100,v)}%"></i>`}</div>`)}`:''}
  <h3>얻는 곳</h3><p>${b.src||'공식 데이터에 획득처가 적혀 있지 않습니다.'}</p></div>
  ${g?'':h`<div>${b.x?h`<h3>고유 속성</h3>${b.x.map(full)}`:''}${b.p?h`<h3>특성</h3>${b.p.map(c=>h`<div class="pcol">${c.map(pk)}</div>`)}<div class="pd" id="pd" aria-live="polite">문양을 누르면 특성 설명이 열립니다.</div>`:''}
  ${b.set?h`<h3>세트: ${b.set[0]}</h3>${b.set.slice(1).map(([n,t,d])=>h`<p><b>${n}개 착용 · ${t}</b><br>${d}</p>`)}`:''}${!b.x&&!b.p&&!b.set?h`<h3>특성</h3><p>고유 속성이나 세트 효과가 없는 방어구입니다.</p>`:''}</div>`}</div>
  ${b.lore?h`<details class="lore" open><summary>지식</summary>${b.lore}</details>`:b.l?h`<details class="lore" open><summary>지식</summary><div id="lore">불러오고 있습니다.</div></details>`:''}</div>`);
  dlg.onclick=e=>{const t=e.target.closest('.pk[data-p]');if(t){const p=P[t.dataset.p];$$('.pk[data-p]').forEach(x=>x.ariaPressed=x==t);$('#pd').innerHTML=h`<b>${p[0]}</b>${p[2]?p[2]+'\n':''}${p[1]}`}};
  const d=dlg.querySelector('#lore');
  if(d)(async()=>{try{d.textContent=(await load('lore-'+id%16))[id]}catch{d.textContent='지식을 불러오지 못했습니다. 창을 닫았다가 다시 열어 보세요.'}})();
}

/* 백과·연표·베테랑 — 사건·출시 연대순 정렬 */
const CX_ORDER=[
  // 선봉대와 최후의 도시 (암흑기 → 강철 군주 → 여섯 전선/황혼의 틈 → D1 → D2)
  '수호자','고스트','대변자','강철 군주','살라딘','펠윈터','샤크스 경','세인트-14','오시리스','자발라','아이코라 레이','안달 브라스크','케이드-6','선댄스','드레젠 요르','신 말푸르','에리스 몬','밴시-44','마스터 라훌','아만다 홀리데이','에바 레반테','집행자 히데오','신 군주국','아라크 자랄','죽은 궤도','락슈미-2','미래 전쟁 교단','반스 형제','여왕의 분노','테스 에버리스','시로-4',
  '호손','데브림','슬론','애셔 미르','은신자','검은 무기고','에이다-1','오노르','글린트','쇼 한','사피야','케이버','미카-10','실천의 세력','드레젠 베일',
  // 각성자와 리프
  '각성자','마라 소프','울드렌 소프','테키언','페트라 벤지','까마귀',
  // 황금기와 엑소
  '황금기','브레이테크','클로비스 브레이','아나 브레이','엘시 브레이','전쟁지능','라스푸틴','전쟁위성','SIVA','붕괴','안전장치','엑소 스트레인저',
  // 네오무나
  '마야 순다레시','키오마 에시','구름 질주자','로한','님부스','지휘자',
  // 아홉과 쥴
  '아홉','쥴','오린','사절','로디',
  // 방랑자와 갬빗
  '드레젠','방랑자','갬빗',
  // 몰락자
  '엘릭스니','몰락자','악마의 가문','겨울의 가문','국왕의 가문','늑대의 가문','스콜라스','바릭스','타닉스','악시스','황혼의 가문','거미','시빅스','미스락스','빛의 가문','구원의 가문','에라미스','아트락스','융합자','아이도','파이크 조직',
  // 경멸자
  '경멸자','피크룰','아라스케스','카닉스','하이라크스','레크시스 반',
  // 군체와 굴복자
  '벌레 신','아카','군체','오릭스','사바툰','시부 아라스','크로타','이르 유트','옴니굴','굴복자','알아크훌','솔','노크리스','해시라둔','분노의 자손','임마루','핀치','아흐사','루자쿠',
  // 기갑단
  '기갑단','칼루스','가울','붉은 군단','전능자','발 카우오르','갈란','카이아틀','그림자 군단','바란트 제국','전체성 분파',
  // 벡스
  '벡스','아테온','관문 군주','큐리아','판옵테스','아르고스','코레고스','타르시스 개혁단',
  // 목격자와 공포의 군단
  '목격자','신봉자','룰크','네자렉','박해자','공포의 군단','케잇터',
  // 아함카라
  '아함카라','위대한 사냥','리븐','타라니스',
  // 케플러
  '추방의 가문','아이오니언','레바스츠크',
  // 장소 (D1 → D2 출시·사건순)
  '최후의 도시','탑','발사 기지','달','금성','유리 금고','화성','검은 정원','리프','고대의 감옥','드레드노트','역병지대',
  '유럽 데드 존','농장','어둠의 숲','타이탄','네소스','이오','리바이어던','수성','무한의 숲','뒤엉킨 해안','꿈의 도시','조각난 왕관','진홍빛 요새','이단의 구덩이','유로파','딥스톤 무덤','헬름','영원','왕좌 세계','탐욕의 손아귀','네오무나','구름방주','창백한 심장','원천','토대','케플러','타르시스 전초기지',
  // 빛과 어둠
  '여행자','어둠','베일','검은 심장','검의 논리','왕의 검의 논리','죽음의 노래','슬픔의 무기','태양파괴자','폭풍소환사','밤추적자','악몽','시공','심안','초월','키질꾼','최후의 형체','프리즘','메아리','이상한 물질','특이성',
  // 물건과 사건
  '황혼의 틈','가시','걀라르호른','오시리스의 시험','굴복자 전쟁','붉은 전쟁','벌레의 속삭임','스페이드 에이스','충직한 바릭스','의지파괴자','이자나기의 짐','고로 존재한다','토닉','염원의 서','실천의 칼날','늑대쐐기풀','컬의 그림자'
].reduce((m,k,i)=>(m[k]=i,m),{});
const CX_D1=new Set([
  '수호자','고스트','대변자','강철 군주','살라딘','펠윈터','샤크스 경','세인트-14','오시리스','자발라','아이코라 레이','안달 브라스크','케이드-6','선댄스','드레젠 요르','신 말푸르','에리스 몬','밴시-44','마스터 라훌','아만다 홀리데이','에바 레반테','집행자 히데오','신 군주국','아라크 자랄','죽은 궤도','락슈미-2','미래 전쟁 교단','반스 형제','여왕의 분노','테스 에버리스','시로-4',
  '각성자','마라 소프','울드렌 소프','테키언','페트라 벤지',
  '황금기','브레이테크','클로비스 브레이','아나 브레이','전쟁지능','라스푸틴','전쟁위성','SIVA','붕괴','엑소 스트레인저',
  '마야 순다레시','아홉','쥴',
  '엘릭스니','몰락자','악마의 가문','겨울의 가문','국왕의 가문','늑대의 가문','스콜라스','바릭스','타닉스','악시스',
  '벌레 신','아카','군체','오릭스','사바툰','시부 아라스','크로타','이르 유트','옴니굴','굴복자','알아크훌',
  '기갑단','벡스','아테온','관문 군주','큐리아','아함카라','위대한 사냥',
  '최후의 도시','탑','발사 기지','달','금성','유리 금고','화성','검은 정원','리프','고대의 감옥','드레드노트','역병지대',
  '여행자','어둠','검은 심장','검의 논리','왕의 검의 논리','죽음의 노래','슬픔의 무기','태양파괴자','폭풍소환사','밤추적자',
  '황혼의 틈','가시','걀라르호른','오시리스의 시험','굴복자 전쟁','스페이드 에이스'
]);
const cxMeta=k=>{
  const c=CODEX[k];
  if(c?.c=='시즌 유물'){
    const m=(CXI[k]||'').match(/art_(\d+)/),sn=m?+m[1]:99;
    return {ord:1000+sn,d1:false};
  }
  return {ord:CX_ORDER[k]??900,d1:CX_D1.has(k)};
};
function codex(){
  const cats=['전체',...new Set(Object.values(CODEX).map(c=>c.c).filter(c=>c!='시즌 유물'))];
  const meta=Object.fromEntries(Object.keys(CODEX).map(k=>[k,cxMeta(k)]));
  let curCat='전체',curEra='all';
  main.innerHTML=h`<div class="wrap"><div class="ph vault-head"><img src="${A('img/lore/lore.png')}" alt=""><span class="en" lang="en">CODEX · ENCYCLOPEDIA</span><h1>백과</h1><p>태양계를 수놓은 인물과 세력, 전장과 초인과적 힘의 기록을 사건 순서대로 정리했습니다. 이야기 본문에 표시된 푸른 낱말을 눌러도 같은 항목이 열립니다.</p></div>
  <div class="cx-bar"><div class="chips" id="c-era"><button data-e="all" aria-pressed="true">전체 시대</button><button data-e="d1" aria-pressed="false">데스티니 1</button><button data-e="d2" aria-pressed="false">데스티니 2</button></div></div>
  <div class="chips" id="c-cat">${cats.map((c,i)=>h`<button aria-pressed="${!i}">${c}</button>`)}</div><div id="cg"></div></div>`;
  const draw=()=>{
    const matchEra=k=>curEra=='all'||(curEra=='d1'?meta[k].d1:!meta[k].d1);
    $('#cg').innerHTML=put(cats.slice(1).filter(x=>curCat=='전체'||x==curCat).map(x=>{
      const list=Object.entries(CODEX).filter(([k,v])=>v.c==x&&matchEra(k)).sort(([a],[b])=>meta[a].ord-meta[b].ord);
      if(!list.length)return '';
      return h`<section class="kind"><h2>${x}<small>${list.length}</small></h2><div class="cards ${!/장소|빛과 어둠|물건과 사건|시즌 유물/.test(x)?'who':''}">${list.map(([k,v])=>h`<button data-c="${k}">${cimg(k)}<span class="cx-hd"><b>${k}</b>${eraTag(meta[k].d1)}</span><span>${v.t}</span></button>`)}</div></section>`;
    }).filter(Boolean))||'<p class="d2l-msg">선택한 시대에 해당하는 항목이 없습니다.</p>';
  };
  $('#c-cat').onclick=e=>{if(e.target.matches('button')){$$('#c-cat button').forEach(b=>b.ariaPressed=b==e.target);curCat=e.target.textContent;draw()}};
  $('#c-era').onclick=e=>{const b=e.target.closest('button[data-e]');if(b){$$('#c-era button').forEach(x=>x.ariaPressed=x==b);curEra=b.dataset.e;draw()}};
  draw();
}
const cimg=k=>CXI[k]?h`<img src="${A(`img/${CXI[k]}`)}" alt="" loading="lazy">`:'';
async function cxLoreList(k){
  const box=$('#cx-lore');if(!box)return;
  let idx,B;try{[idx,B]=await Promise.all([load('cxlore'),load('books')])}catch{return}
  const L=idx[k];if(!L||!L.length||$('#cx-lore')!==box)return;
  const groups=new Map();for(const [bi,ei,t] of L){if(!groups.has(bi))groups.set(bi,[]);groups.get(bi).push([ei,t])}
  box.innerHTML=put(h`<h3>나오는 지식 <small>${L.length}편 · ${groups.size}권</small></h3><div class="cxl-list">${[...groups].map(([bi,es])=>h`<div class="cxl-book"><b>${B[bi]?.[0]||'지식'}</b>${es.map(([ei,t])=>h`<a href="#lore/${bi}/${ei}">${t}</a>`)}</div>`)}</div>`);
}
function entry(k){
  const c=CODEX[k];if(!c)return;
  const m=cxMeta(k),S=STORY.filter(s=>seen(s)&&(s.x.includes(`[[${k}]]`)||s.x.includes(`[[${k}|`)));
  open(h`<button class="x" aria-label="닫기">×</button><div class="cx">${cimg(k)}<div class="cx-mh"><h2>${k}</h2>${eraTag(m.d1)}</div><span class="en" lang="en">${c.e}</span>${rich(c.t)}${S.length?h`<p class="src">나오는 기록: ${S.map((s,i)=>h`${i?', ':''}<a href="#s/${s.id}">${s.t}</a>`)}</p>`:''}<div class="cx-lore" id="cx-lore"></div></div>`,true);
  cxLoreList(k);
}
// 타임라인을 다시 그려도 한 번의 관성 스크롤은 한 시대만 이동한다.
function timelineInput(root,signal,canMove,move,touch=true){
  let sum=0,last=-Infinity,locked=false,direction=0;
  root.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||e.defaultPrevented)return;
    const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY);
    // 새 연표의 좌우 밀기는 lineSwiper가 맡는다
    if(horizontal&&!touch)return;
    const delta=horizontal?e.deltaX:e.deltaY;
    if(!delta)return;
    const step=Math.sign(delta),now=performance.now();
    if(now-last>155||direction!==step){sum=0;locked=false}
    last=now;direction=step;
    // 끝에서는 일반 세로 스크롤을 허용하고, 확대 동작은 브라우저에 맡긴다.
    if(!locked&&!canMove(step))return;
    if(e.cancelable)e.preventDefault();
    if(locked)return;
    sum+=Math.abs(delta)*(e.deltaMode===1?40:e.deltaMode===2?innerWidth:1);
    if(sum>=36){locked=true;move(step)}
  },{signal,passive:false});
  if(!touch)return;

  let start=null;
  root.addEventListener('touchstart',e=>{
    const t=e.touches[0];
    start=e.touches.length===1?{x:t.clientX,y:t.clientY}:null;
  },{signal,passive:true});
  root.addEventListener('touchmove',e=>{
    if(!start)return;
    const t=e.touches[0];
    if(e.touches.length!==1||Math.abs(t.clientY-start.y)>Math.max(12,Math.abs(t.clientX-start.x)))start=null;
  },{signal,passive:true});
  root.addEventListener('touchcancel',()=>{start=null},{signal,passive:true});
  root.addEventListener('touchend',e=>{
    if(!start)return;
    const t=e.changedTouches[0],dx=start.x-t.clientX,dy=start.y-t.clientY;
    start=null;
    if(e.touches.length||Math.abs(dx)<40||Math.abs(dx)<1.4*Math.abs(dy))return;
    if(e.cancelable)e.preventDefault();
    if(canMove(Math.sign(dx)))move(Math.sign(dx));
  },{signal,passive:false});
}
function chrono(){
  const vis=STORY.filter(seen);
  const exps=vis.filter(s=>!s.p).map(e=>({e,seas:vis.filter(s=>s.p==e.id)}));
  const PER=3,totalPg=Math.max(1,Math.ceil(exps.length/PER));
  const visit=currentVisit;
  let pg=Math.min(visit.timelinePage??totalPg-1,totalPg-1),bgId=exps.at(-1)?.e.id||vis[0].id;
  const canMove=step=>pg+step>=0&&pg+step<totalPg;
  const move=step=>{
    if(!canMove(step)||!step)return;
    pg+=step;
    visit.timelinePage=pg;
    draw();
  };

  const draw=()=>{
    const slice=exps.slice(pg*PER,(pg+1)*PER);
    if(!slice.some(x=>x.e.id==bgId||x.seas.some(s=>s.id==bgId)))bgId=slice[0].e.id;
    const popCard=s=>h`<div class="d2tl-pop"><img data-cover="${s.id}" src="${A(`img/${s.id}.jpg`)}"${setAttr(`img/${s.id}.jpg`,'card')} alt=""><div class="d2tl-pb"><small>${isD1Story(s)?'데스티니 1':'데스티니 2'} · ${s.d} · ${s.g}</small><strong>${s.t}</strong><span lang="en">${s.en}</span><p>${s.s}</p><em>클릭하여 이야기 읽기 →</em></div></div>`;
    main.innerHTML=h`<div class="d2tl" id="d2tl" style="--tlbg:url('${dimPic(bgId)}')">
      <div class="d2tl-in">
        <header class="d2tl-hdr"><span lang="en">TIMELINE</span><small>${slice[0].e.g}</small></header>
        <div class="d2tl-stage">
          <button class="d2tl-arr" id="tl-prev" ${pg<=0?new Raw('disabled'):''} aria-label="이전 시대">◀</button>
          <div class="d2tl-track">
            <div class="d2tl-axis" aria-hidden="true"></div>
            ${slice.map((item,idx)=>{
              const up=idx%2==0,isCur=item.e.id==exps.at(-1).e.id;
              return h`<div class="d2tl-node ${up?'up':'dn'}">
                <div class="d2tl-stem" aria-hidden="true"><i></i></div>
                <div class="d2tl-box">
                  <div class="d2tl-wrap"><a class="d2tl-art" href="#s/${item.e.id}" data-bg="${item.e.id}" title="${item.e.t}"><img src="${A(tlIco(item.e.id))}" alt="${item.e.t}" data-alt="${A(`img/${item.e.id}.jpg`)}"></a>${popCard(item.e)}</div>
                  <div class="d2tl-meta">
                    <div class="d2tl-badges">${isCur?h`<span class="d2tl-tag">최신 기록</span>`:h`<span class="d2tl-yr">${item.e.d.slice(0,4)}</span>`}${eraTag(isD1Story(item.e))}</div>
                    <a class="d2tl-name" href="#s/${item.e.id}" data-bg="${item.e.id}"><b lang="en">${item.e.en}</b><span>${item.e.t}</span></a>
                    <p>${item.e.s}</p>
                    ${item.seas.length?h`<div class="d2tl-seas">${item.seas.map((s,si)=>h`${si?new Raw('<span class="d2tl-ln"></span>'):''}<span class="d2tl-sw"><a href="#s/${s.id}" data-bg="${s.id}">${s.t.replace(/^(시즌: |에피소드: )/,'')}</a>${popCard(s)}</span>`)}</div>`:''}
                  </div>
                </div>
              </div>`;
            })}
          </div>
          <button class="d2tl-arr" id="tl-next" ${pg>=totalPg-1?new Raw('disabled'):''} aria-label="다음 시대">▶</button>
        </div>
        <div class="d2tl-dots">${Array.from({length:totalPg},(_,i)=>h`<button data-pg="${i}" aria-current="${i==pg}" aria-label="${i+1}페이지"></button>`)}</div>
      </div>
    </div>`;
    $('#tl-prev')?.addEventListener('click',()=>move(-1));
    $('#tl-next')?.addEventListener('click',()=>move(1));
    $$('.d2tl-dots button').forEach(b=>b.onclick=()=>move(+b.dataset.pg-pg));
    $$('[data-bg]').forEach(a=>a.onmouseenter=()=>{bgId=a.dataset.bg;$('#d2tl')?.style.setProperty('--tlbg',`url('${dimPic(bgId)}')`)});
  };
  timelineInput(main,pageScope.signal,canMove,move);
  draw();
}
function veteran(){
  const dialogue=(lines,version)=>h`<span class="tag ${version===1?'fan':''}">${version===1?'신규':'베테랑'}</span>
    <div>${lines.filter(line=>line[version]).map(line=>h`<div><b>${line[0]}</b> “${line[version]}”</div>`)}</div>`;
  main.innerHTML=h`<div class="vet"><div class="wrap"><div class="ph vault-head"><img src="${A('img/tl/d1.svg')}" alt=""><span class="en" lang="en">LEGACY OF THE GUARDIAN</span><h1>돌아온 수호자에게</h1>${rich(VET.intro||'')}</div>
  <div class="panels">${VET.panels.map(([e,k,t],i)=>h`<figure><img ${mobilePhotos()?lazySrc(`img/vet${String(i+1).padStart(2,0)}.jpg`):h`src="${A(`img/vet${String(i+1).padStart(2,0)}.jpg`)}"`} alt="${k} 회상 삽화" loading="lazy" width="1920" height="1080"><figcaption><span><b>${k}</b><span class="en" lang="en">${e}</span></span><span>${t}</span></figcaption></figure>`)}</div>
  <h2>오래된 이름을 기억하는 목소리</h2>${VET.lines.map(([title,lines])=>h`<div class="vl"><b>${title}</b>${dialogue(lines,1)}${dialogue(lines,2)}</div>`)}</div></div>`;
}

/* 공통 */
function open(html,small){dlg.className=small?'s':'';dlg.onclick=null;dlg.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
/* 수집품 통합 허브 (데스티니 2 인게임 3x2 + Bray.tech 2단 상세) */
const COL_ICO={
  exotic:'<svg viewBox="0 0 64 64"><g stroke="#d9c16c" stroke-width="1.6" stroke-linecap="round"><line x1="32" y1="6" x2="32" y2="14"/><line x1="32" y1="50" x2="32" y2="58"/><line x1="6" y1="32" x2="14" y2="32"/><line x1="50" y1="32" x2="58" y2="32"/><line x1="13" y1="13" x2="19" y2="19"/><line x1="45" y1="45" x2="51" y2="51"/><line x1="51" y1="13" x2="45" y2="19"/><line x1="19" y1="45" x2="13" y2="51"/></g><polygon points="32,14 48,23 48,41 32,50 16,41 16,23" fill="#e6e1d3" stroke="#d9c16c" stroke-width="1.8"/><path d="M32 14v18l16 9M32 32L16 41" fill="none" stroke="#9e8c52" stroke-width="1.3"/></svg>',
  weapons:'<svg viewBox="0 0 64 64"><g fill="#d9c16c" opacity=".82"><rect x="13" y="24" width="4" height="16" rx="1"/><rect x="19" y="24" width="4" height="16" rx="1"/><rect x="41" y="24" width="4" height="16" rx="1"/><rect x="47" y="24" width="4" height="16" rx="1"/></g><g fill="#edeae0"><path d="M25 12h4v25l-4 3v11h-3V36l-3-2v-8h6V12z"/><path d="M39 12h-4v25l4 3v11h3V36l3-2v-8h-6V12z"/></g></svg>',
  armor:'<svg viewBox="0 0 64 64"><g fill="#d9c16c" opacity=".85"><rect x="14" y="18" width="5" height="5" transform="rotate(45 16.5 20.5)"/><rect x="45" y="18" width="5" height="5" transform="rotate(45 47.5 20.5)"/><rect x="14" y="40" width="5" height="5" transform="rotate(45 16.5 42.5)"/><rect x="45" y="40" width="5" height="5" transform="rotate(45 47.5 42.5)"/></g><path d="M32 14c-8 0-13 6-13 15v13l6 6h4V35l3-3 3 3v13h4l6-6V29c0-9-5-15-13-15zm-5 14h-4v-3h4v3zm14 0h-4v-3h4v3z" fill="#edeae0"/></svg>',
  artifacts:'<svg viewBox="0 0 64 64"><rect x="16" y="16" width="32" height="32" rx="3" fill="#edeae0" stroke="#d9c16c" stroke-width="2"/><circle cx="32" cy="32" r="9" fill="#3a3f47" stroke="#d9c16c" stroke-width="2"/><circle cx="32" cy="32" r="4" fill="#edeae0"/><g fill="#d9c16c"><rect x="30" y="10" width="4" height="6"/><rect x="30" y="48" width="4" height="6"/><rect x="10" y="30" width="6" height="4"/><rect x="48" y="30" width="6" height="4"/></g></svg>',
  equipment:'<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="19" fill="none" stroke="#d9c16c" stroke-width="2"/><polygon points="32,12 46,32 32,52 18,32" fill="none" stroke="#d9c16c" stroke-width="1.6"/><polygon points="32,18 42,32 32,46 22,32" fill="#edeae0"/><circle cx="32" cy="32" r="5" fill="#3a3f47"/><circle cx="32" cy="32" r="2.2" fill="#d9c16c"/></svg>',
  flair:'<svg viewBox="0 0 64 64"><path d="M18 16h28v18c0 9-14 16-14 16s-14-7-14-16V16z" fill="none" stroke="#d9c16c" stroke-width="2.2"/><rect x="22" y="21" width="20" height="16" fill="#edeae0" stroke="#d9c16c" stroke-width="1.4"/><path d="M22 21l20 16M42 21L22 37" stroke="#9e8c52" stroke-width="1.2"/><path d="M26 11l3 3 3-4 3 4 3-3" fill="none" stroke="#d9c16c" stroke-width="1.8" stroke-linecap="round"/></svg>'
};
const colImg=id=>h`<img class="col-em" src="${A(`img/col/${id}.png`)}" alt="" aria-hidden="true">`;
async function collections(tab){
  const at=location.hash,scope=pageScope.signal;
  main.innerHTML='<div class="wrap empty"><p>수집품 데이터를 불러오고 있습니다.</p></div>';
  const allItems=!tab||tab==='exotic';
  const [W,AR,G,P,EMB]=await Promise.all([
    allItems||tab==='weapons'?load('weapons'):[],
    allItems||tab==='armor'?load('armor'):[],
    allItems||tab==='equipment'?load('gear'):[],
    tab&&['exotic','weapons','armor'].includes(tab)?load('perks'):[],
    !tab||tab==='flair'?load('emblems').catch(()=>[]):[]
  ]);
  if(location.hash!=at||scope.aborted)return;
  const ARTS=Object.entries(CODEX).filter(([,v])=>v.c=='시즌 유물').sort(([a],[b])=>cxMeta(a).ord-cxMeta(b).ord);
  const EX_W=W.filter(x=>x.r=='경이'),EX_A=AR.filter(x=>x.r=='경이'),EX_G=G.filter(x=>x.r=='경이');
  const totalAll=W.length+AR.length+G.length+ARTS.length+EMB.length;

  // 1) 허브 화면 (데스티니 2 인게임 3x2 + 좌측 세로 ITEMS 레일)
  if(!tab){
    const cards=[
      {id:'exotic',en:'EXOTIC',ko:'경이',n:EX_W.length+EX_A.length+EX_G.length},
      {id:'weapons',en:'WEAPONS',ko:'무기',n:W.length},
      {id:'armor',en:'ARMOR',ko:'방어구',n:AR.length},
      {id:'artifacts',en:'ARTIFACTS',ko:'시즌 유물',n:ARTS.length},
      {id:'equipment',en:'EQUIPMENT',ko:'고스트·참새·우주선',n:G.length},
      {id:'flair',en:'FLAIR',ko:'공식 문양',n:EMB.length}
    ];
    main.innerHTML=h`<div class="col-wrap"><div class="wrap col-stage">
      <div class="col-rail" aria-label="전체 수집품"><span lang="en">ITEMS</span><b>${totalAll.toLocaleString()}</b><i></i></div>
      <div class="col-hub">${cards.map(c=>h`<a class="col-tile" href="#collections/${c.id}"><span class="col-svg">${colImg(c.id)}</span><span class="col-lbl"><b lang="en">${c.en}</b><small>${c.ko}</small></span><span class="col-cnt">${c.n.toLocaleString()}</span></a>`)}</div>
    </div></div>`;
    return;
  }

  // 2) Bray.tech 2단 상세 뷰 (#collections/exotic|weapons|armor|equipment|artifacts|flair)
  const SUB_META={
    exotic:{en:'Exotic',ko:'경이'},
    weapons:{en:'Weapons',ko:'무기'},
    armor:{en:'Armor',ko:'방어구'},
    artifacts:{en:'Artifacts',ko:'시즌 유물'},
    equipment:{en:'Equipment',ko:'고스트·참새·우주선'},
    flair:{en:'Flair',ko:'공식 문양'}
  };
  const sm=SUB_META[tab]||SUB_META.weapons;
  const ELS=['물리','전기','태양','공허','시공','초월'];
  const W_TYPES=[...new Set(W.map(x=>x.t))].sort((a,b)=>a.localeCompare(b,'ko'));
  let curSide=0,q='',rarF='',typeF='',elF='',partF='',sortBy='rar_asc';

  // 사이드바 필터 구성
  const sides=
    tab=='exotic'?[{l:'경이 무기',n:EX_W.length},{l:'경이 방어구',n:EX_A.length},{l:'경이 장비',n:EX_G.length}]:
    tab=='weapons'?SLOT.map((t,i)=>({l:t,n:W.filter(x=>x.o==i).length})):
    tab=='armor'?CLS.slice(0,3).map((t,i)=>({l:t,n:AR.filter(x=>x.c==i).length})):
    tab=='equipment'?GEAR_CATS.map((t,i)=>({l:t,n:G.filter(x=>(x.k==0?0:x.k==3?2:1)==i).length})):
    tab=='artifacts'?[{l:'시즌 패스 유물 (S08~S28)',n:ARTS.length}]:
    [{l:'데스티니 2 공식 문양',n:EMB.length}];
  const allCnt=sides.reduce((s,x)=>s+x.n,0);

  main.innerHTML=h`<div class="col-detail"><div class="wrap">
    <div class="col-dh">
      <div class="col-bc"><a href="#collections">Collections</a><span>//</span><b>${sm.ko}</b><small lang="en">${sm.en}</small></div>
      <a class="d2l-back" href="#collections">← 수집품 목록</a>
    </div>
    <div class="col-split">
      <aside class="col-side">
        <div class="col-ico-bar">${Object.entries(SUB_META).map(([k,v])=>h`<a href="#collections/${k}" aria-current="${k==tab}" title="${v.ko}">${colImg(k)}</a>`)}</div>
        <button class="col-all" id="col-all" aria-pressed="true"><span>전체 ${sm.ko}</span><b>${allCnt.toLocaleString()}</b></button>
        <div class="col-nav" id="col-nav">${sides.map((s,i)=>h`<button data-si="${i}" aria-pressed="false"><span>${s.l}</span><b>${s.n.toLocaleString()}</b></button>`)}</div>
        <div class="col-ctrl">
          <input id="col-q" type="search" placeholder="${sm.ko} 검색" aria-label="수집품 검색">
          ${tab=='weapons'?h`<select id="col-type" aria-label="무기 유형"><option value="">유형 전체</option>${W_TYPES.map(x=>h`<option>${x}</option>`)}</select><select id="col-el" aria-label="무기 속성"><option value="">속성 전체</option>${ELS.map(x=>h`<option>${x}</option>`)}</select>`:''}
          ${tab=='armor'?h`<select id="col-part" aria-label="방어구 부위"><option value="">부위 전체</option>${PART.map(x=>h`<option>${x}</option>`)}</select>`:''}
          ${tab!='artifacts'&&tab!='flair'&&tab!='exotic'?h`<select id="col-rar" aria-label="등급 필터"><option value="">등급 전체</option>${[...RAR].reverse().map(x=>h`<option>${x}</option>`)}</select>`:''}
          ${tab!='artifacts'&&tab!='flair'?h`<select id="col-sort" aria-label="정렬 기준"><option value="rar_asc">일반→경이순</option><option value="rel">출시일순</option><option value="name">이름순</option></select>`:''}
        </div>
      </aside>
      <section class="col-main" id="col-main"></section>
    </div>
  </div></div>`;

  let showAll=true;
  const sortList=arr=>{
    if(sortBy=='rar_asc')return [...arr].sort((x,y)=>rk(y)-rk(x)||(x.sn??99)-(y.sn??99)||(x.rel??9e9)-(y.rel??9e9));
    if(sortBy=='name')return [...arr].sort((x,y)=>x.n.localeCompare(y.n,'ko'));
    return [...arr].sort((x,y)=>(x.sn??99)-(y.sn??99)||(x.rel??9e9)-(y.rel??9e9));
  };
  const itemMap=new Map();
  const reg=(pfx,arr)=>arr.forEach(x=>itemMap.set(pfx+x.h,[pfx,x]));
  reg('w',W);reg('a',AR);reg('g',G);

  // 검색과 키보드 탐색을 위해 각 항목의 텍스트는 먼저 그린다.
  const fillTile=tile=>{
    if(tile.dataset.em!=null){
      tile.style.backgroundImage=`url("${A(B+tile.dataset.banner)}")`;
      tile.removeAttribute('data-banner');
      return;
    }
    const holder=tile.querySelector('.ico');
    const hit=itemMap.get(tile.dataset.i);
    if(!holder||!hit)return;
    const x=hit[1];
    holder.innerHTML=put([pic(x.i),pic(x.w)]);
  };
  const tiles=window.IntersectionObserver?new IntersectionObserver((entries,observer)=>{
    for(const {target,isIntersecting} of entries)if(isIntersecting){
      observer.unobserve(target);
      if(target.isConnected)fillTile(target);
    }
  },{rootMargin:mobilePhotos()?'650px 0px':'1250px 0px'}):null;
  pageScope.signal.addEventListener('abort',()=>tiles?.disconnect(),{once:true});
  const btCards=(pfx,arr)=>h`<div class="bt-it-grid">${arr.map(x=>h`<button class="bt-it it" data-i="${pfx+x.h}"><span class="ico r${rk(x)}"></span><span class="bt-it-tx"><b>${x.n}</b><small>${x.r} · ${pfx=='w'?x.d+' '+x.t:pfx=='a'?CLS[x.c]+' '+x.t:x.t}${x.sn?' · S'+x.sn:''}</small></span></button>`)}</div>`;

  const renderList=out=>{
    const ql=q.toLowerCase();
    if(tab=='artifacts'){
      const list=seek(ql,has=>ARTS.filter(([k,v])=>!ql||has(k)||has(v.e)||has(v.t)));
      out.innerHTML=put(h`<div class="col-sec"><div class="col-sh"><span>시즌 패스 유물 (불멸의 시즌 ~ 무법 시즌)</span><b>${list.length}</b></div><div class="bt-it-grid">${list.map(([k,v])=>h`<button class="bt-it" data-c="${k}">${cimg(k)}<span class="bt-it-tx"><b>${k}</b><small lang="en">${v.e}</small></span></button>`)}</div></div>`);
      return;
    }
    if(tab=='flair'){
      const list=seek(ql,has=>EMB.filter(([nm])=>!ql||has(nm)));
      out.innerHTML=put(h`<div class="col-sec"><div class="col-sh"><span>공식 문양</span><b>${list.length.toLocaleString()}</b></div><div class="emb-grid">${list.slice(0,240).map(([nm,ban,cr],idx)=>h`<div class="emb-tile" data-em="${idx}" data-banner="${ban}">${cr?h`<img src="${A(B+cr)}" alt="" loading="lazy">`:''}<span>${nm}</span></div>`)}</div>${list.length>240?h`<p class="col-more">검색어로 원하는 문양을 빠르게 찾을 수 있습니다 (총 ${list.length.toLocaleString()}종 중 상위 240종 표시).</p>`:''}</div>`);
      return;
    }
    const rowHit=has=>x=>(!rarF||x.r==rarF)&&(!ql||has(x.n)||has(x.f)||has(x.src)||has(x.set?.[0]));
    const found=new Set(seek(ql,has=>(tab=='weapons'?W:tab=='armor'?AR:tab=='equipment'?G:[...EX_W,...EX_A,...EX_G]).filter(rowHit(has)))),matchItem=x=>found.has(x);
    if(tab=='weapons'){
      const base=sortList(W.filter(x=>(showAll||x.o==curSide)&&(!typeF||x.t==typeF)&&(!elF||x.d==elF)&&matchItem(x)));
      const types=W_TYPES.filter(t=>base.some(x=>x.t==t));
      out.innerHTML=types.length?put(types.map(t=>{
        const subW=base.filter(x=>x.t==t);
        const byEl=ELS.map(el=>[el,subW.filter(x=>x.d==el)]).filter(([,r])=>r.length);
        return h`<div class="col-sec"><div class="col-sh"><span>${t}</span><b>${subW.length.toLocaleString()}</b></div>${byEl.map(([el,r])=>h`<div class="col-subh d${el}"><span>${el}</span><small>${r.length}</small></div>${btCards('w',r)}`)}</div>`;
      })):'<p class="d2l-msg">조건에 맞는 무기가 없습니다.</p>';
      return;
    }
    let secs=[];
    if(tab=='exotic'){
      const groups=[['경이 무기','w',EX_W],['경이 방어구','a',EX_A],['경이 고스트·참새·우주선','g',EX_G]];
      secs=(showAll?groups:[groups[curSide]]).map(([ttl,pfx,arr])=>[ttl,pfx,sortList(arr.filter(matchItem))]).filter(([, ,r])=>r.length);
    }else if(tab=='armor'){
      const partOf=x=>PART[Math.min(4,PART.indexOf(x.t)<0?4:PART.indexOf(x.t))];
      const base=sortList(AR.filter(x=>(showAll||x.c==curSide)&&(!partF||partOf(x)==partF)&&matchItem(x)));
      secs=PART.map(p=>[p,'a',base.filter(x=>partOf(x)==p)]).filter(([, ,r])=>r.length);
    }else if(tab=='equipment'){
      const groups=GEAR_CATS.map((t,i)=>[t,'g',G.filter(x=>(x.k==0?0:x.k==3?2:1)==i)]);
      secs=(showAll?groups:[groups[curSide]]).map(([ttl,pfx,arr])=>[ttl,pfx,sortList(arr.filter(matchItem))]).filter(([, ,r])=>r.length);
    }
    out.innerHTML=secs.length?put(secs.map(([ttl,pfx,arr])=>h`<div class="col-sec"><div class="col-sh"><span>${ttl}</span><b>${arr.length.toLocaleString()}</b></div>${btCards(pfx,arr)}</div>`)):'<p class="d2l-msg">조건에 맞는 수집품이 없습니다.</p>';
  };

  const draw=()=>{
    const out=$('#col-main');
    tiles?.disconnect();
    renderList(out);
    for(const tile of out.querySelectorAll('.bt-it[data-i],.emb-tile[data-banner]')){
      if(tiles)tiles.observe(tile);else fillTile(tile);
    }
  };
  $('#col-all').onclick=()=>{showAll=true;$('#col-all').ariaPressed='true';$$('#col-nav button').forEach(b=>b.ariaPressed='false');draw()};
  $('#col-nav').onclick=e=>{const b=e.target.closest('button[data-si]');if(!b)return;showAll=false;curSide=+b.dataset.si;$('#col-all').ariaPressed='false';$$('#col-nav button').forEach(x=>x.ariaPressed=x==b);draw()};
  const searchItems=()=>{q=$('#col-q').value.trim();draw()};
  const queueSearch=delayedInput(searchItems);
  $('#col-q').oninput=e=>e.isTrusted?queueSearch(e):searchItems();
  $('#col-type')?.addEventListener('change',e=>{typeF=e.target.value;draw()});
  $('#col-el')?.addEventListener('change',e=>{elF=e.target.value;draw()});
  $('#col-part')?.addEventListener('change',e=>{partF=e.target.value;draw()});
  $('#col-rar')?.addEventListener('change',e=>{rarF=e.target.value;draw()});
  $('#col-sort')?.addEventListener('change',e=>{sortBy=e.target.value;draw()});
  draw();

  // 호버 미리보기 팝업 (#it-tip) — 무기·방어구·장비·시즌 유물 전체 지원
  let tip=$('#it-tip');
  if(!tip){tip=document.createElement('div');tip.id='it-tip';tip.className='it-tip';tip.setAttribute('aria-hidden','true');document.body.append(tip)}
  let curBtn=null;
  const hideTip=()=>{if(!curBtn)return;curBtn=null;tip.classList.remove('on')};
  const placeTip=btn=>{
    const r=btn.getBoundingClientRect(),tw=tip.offsetWidth||340,th=tip.offsetHeight||210,gap=12;
    let left=r.right+gap;
    if(left+tw>innerWidth-12)left=r.left-tw-gap;
    if(left<12)left=Math.max(12,innerWidth-tw-12);
    let top=r.top;
    if(top+th>innerHeight-12)top=Math.max(12,innerHeight-th-12);
    tip.style.left=left+'px';tip.style.top=top+'px';
  };
  const showTip=btn=>{
    if(btn.dataset.em!=null){
      const ql=q.toLowerCase(),list=seek(ql,has=>EMB.filter(([nm])=>!ql||has(nm)));
      const em=list[+btn.dataset.em];if(!em)return;
      curBtn=btn;
      tip.className='it-tip r1 on';
      tip.innerHTML=h`<div class="it-th"><b>${em[0]}</b><small>공식 문양 · Flair</small></div><div class="it-tb"><div class="it-em-prev" style="background-image:url('${A(B+em[1])}')">${em[2]?h`<img src="${A(B+em[2])}" alt="">`:''}</div></div>`;
      placeTip(btn);return;
    }
    if(btn.dataset.c){
      const c=CODEX[btn.dataset.c];if(!c)return;
      curBtn=btn;
      tip.className='it-tip r0 on';
      tip.innerHTML=h`<div class="it-th"><b>${btn.dataset.c}</b><small>${c.c} · ${c.e}</small></div><div class="it-tb"><p class="it-fl">${c.t.slice(0,160)}${c.t.length>160?'…':''}</p><div class="it-ft">클릭하여 상세 기록 보기</div></div>`;
      placeTip(btn);return;
    }
    const hit=itemMap.get(btn.dataset.i);if(!hit)return;
    const [pfx,b]=hit,isW=pfx=='w',isG=pfx=='g';
    curBtn=btn;
    const intr=isG?[]:(b.x||[]).map(i=>P[i]).filter(Boolean);
    const perks=isG?[]:(b.p||[]).flatMap(c=>c.slice(0,1)).map(i=>P[i]).filter(Boolean).slice(0,4);
    tip.className=`it-tip r${rk(b)} on`;
    tip.innerHTML=h`<div class="it-th"><b>${b.n}</b><small>${b.r} · ${isG?b.t:sub(b,isW)}${isW?' · '+AMMO[b.a]:''}${b.sn?' · 시즌 '+b.sn:''}</small></div>
    <div class="it-tb">${b.f?h`<p class="it-fl">${flav(b.f)}</p>`:''}${b.v?h`<div class="it-st">${b.v.slice(0,6).map(([k,v])=>h`<div><span>${k}</span><b>${v}</b>${['탄창','분당 발사 수','충전 시간','당기는 시간'].includes(k)?'':h`<i><u style="width:${Math.min(100,v)}%"></u></i>`}</div>`)}</div>`:''}${intr.length?h`<div class="it-pk">${intr.map(p=>h`<div class="it-pr">${pic(p[3])}<span><b>${p[0]}</b><small>${p[1].slice(0,72)}${p[1].length>72?'…':''}</small></span></div>`)}</div>`:''}${perks.length?h`<div class="it-pks">${perks.map(p=>h`<span>${pic(p[3])}${p[0]}</span>`)}</div>`:''}${b.set?h`<div class="it-set"><b>세트: ${b.set[0]}</b><small>${b.set.slice(1).map(([n,t])=>`${n}개 · ${t}`).join(' / ')}</small></div>`:''}${isG&&b.src?h`<div class="it-set"><b>얻는 곳</b><small>${b.src}</small></div>`:''}<div class="it-ft">클릭하여 상세 정보 및 지식 보기</div></div>`;
    placeTip(btn);
  };
  const mEl=$('#col-main');
  mEl.onpointerover=e=>{if(e.pointerType=='touch')return;const btn=e.target.closest('.bt-it[data-i], .bt-it[data-c], .emb-tile[data-em]');if(btn&&btn!=curBtn)showTip(btn)};
  mEl.onpointerout=e=>{if(curBtn&&!curBtn.contains(e.relatedTarget))hideTip()};
  mEl.onclick=hideTip;
  addEventListener('scroll',hideTip,{passive:true,signal:pageScope.signal});
  pageScope.signal.addEventListener('abort',hideTip,{once:true});
}

// 사건은 최초 발생 시점에 연결한다. 복각판과 봉헌의 하위 임무는 같은 사건을 가리킨다.
function caseAvailable(c){
  return !!c && STORY.some(s=>s.id===c.chapter&&seen(s));
}
function caseLink(a){
  const name=actkey(a.n).replace(/^(봉헌|앙코르|켈의 몰락): .+$/,'$1').replace(/^경이 임무 "초현실"$/,'초현실');
  const c=CASES.find(c=>c.name===name&&caseAvailable(c));
  return c?h`<p><a href="#cases/${c.slug}">사건 기록 · ${c.title} →</a></p>`:'';
}
function chapterCases(s){
  const entries=CASES.filter(c=>c.chapter===s.id||(s.id==='forsaken'&&c.chapter==='s4')||(s.id==='s27'&&c.slug==='desert'));
  const links=entries.filter(caseAvailable);
  return links.length?h`<section class="near"><h2>이어지는 사건 기록</h2>${links.map(c=>h`<p><a href="#cases/${c.slug}">${c.name} · ${c.title} →</a></p>`)}</section>`:'';
}
// 봉헌은 임무 내부 사진을 사용한다. 기계의 분노(D1)는 기존 그림을 쓴다.
const CASE_KEY=new Set('vault crota kings-fall leviathan eater spire-stars whisper wish throne scourge zero-hour crown garden pit prophecy crypt harbinger presage avarice vow vox duality seraph spire nightmares avalon ghosts starcrossed ruin salvation encore vesper kell sundered derealize desert heliostat fire-ice equilibrium'.split(' '));
const caseKey=c=>c.slug==='oblation'?'img/chronicles/oblation-40-2.webp':CASE_KEY.has(c.slug)?'img/key/key-'+c.slug+'.jpg':c.pic;
// CASES는 각 분류 안에서 최초 출시 순서다. 복각 레이드는 원작에서 한 번만 표시한다.
const caseGroup=c=>c.type==='경이 임무'?c.type:(D1_IDS.has(c.chapter)?'데스티니 1 ':'데스티니 2 ')+c.type;
const caseGroups=['데스티니 1 레이드','데스티니 2 레이드','데스티니 2 던전','경이 임무'];
const caseName=c=>h`${actSymImg(c.type)}${c.name}`;
function cases(slug){
  const groups=caseGroups.map(label=>[label,CASES.filter(c=>caseGroup(c)===label&&caseAvailable(c))]);
  const openCases=groups.flatMap(([,entries])=>entries);
  if(!slug){
    const types=['전체',...caseGroups];
    main.innerHTML=h`${openCases.length?heroFrame():''}<div class="wrap"><div class="ph vault-head"><img src="${A('img/act/raid.svg')}" alt=""><span class="en">CHRONICLES</span><h1>사건 기록</h1>
      <p>각 사건의 결말까지 수록했습니다.</p>
      </div><div class="chips" id="case-types">${types.map((t,i)=>h`<button aria-pressed="${!i}" data-kind="${t}">${t}</button>`)}</div>
      <div class="filt"><input type="search" id="case-q" aria-label="사건 찾기" placeholder="사건 · 활동 · 인물 · 무기 · 캠페인"></div>
      <p class="count" id="case-count" aria-live="polite"></p><div id="case-list"></div></div>`;
    const chapters=new Map(STORY.map(s=>[s.id,s]));
    let kind='전체',coverKey='';
    const draw=()=>{
      const q=$('#case-q').value.trim().toLowerCase();
      const hits=seek(q,has=>openCases.filter(c=>(kind==='전체'||kind===caseGroup(c))&&(!q||[c.title,c.flavor,caseGroup(c),c.name,c.en,c.body,c.weapon,chapters.get(c.chapter).t].some(has))));
      const covers=hits.length?hits:openCases;
      const key=covers.map(c=>c.slug).join('/');
      if(key!==coverKey){
        coverKey=key;
        startHero(covers.map(c=>({id:c.slug,src:caseKey(c),t:c.name,record:c})));
      }
      $('#case-count').textContent=hits.length?hits.length+'개 사건':'일치하는 사건이 없습니다.';
      resetPhotos();
      const card=c=>{
        const chapter=chapters.get(c.chapter),url='#cases/'+c.slug;
        return h`<article class="bt-card">
          <a class="bt-bg" href="${url}" tabindex="-1" aria-hidden="true"><img ${lazySrc(caseKey(c),'card')} alt="" loading="lazy" decoding="async"></a>
          <div class="bt-in"><div class="bt-top">${eraTag(isD1Story(chapter))}</div>
            <div class="bt-btm"><a class="bt-ttl" href="${url}"><small>${c.type} · <span lang="en">${c.en}</span></small><h3 class="case-name">${caseName(c)}</h3><p>${c.flavor}</p></a>
              <div class="bt-seas"><a href="#s/${chapter.id}">${chapter.t}</a>${c.weapon?h`<button class="term" data-i="w${c.hash}">${c.weapon}</button>`:''}</div>
            </div>
          </div>
        </article>`;
      };
      $('#case-list').innerHTML=put(groups.map(([label,entries])=>{
        const shown=entries.filter(c=>hits.includes(c));
        return shown.length?h`<section><div class="saga"><h2>${label}</h2></div><div class="bt-grid">${shown.map(card)}</div></section>`:'';
      }));
      watchPhotos($('#case-list'));
    };
    $('#case-types').onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      kind=b.dataset.kind;
      $$('#case-types button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));draw();
    };
    $('#case-q').oninput=draw;draw();return;
  }
  const c=openCases.find(x=>x.slug===slug);
  if(!c)return miss();
  const campaign=STORY.find(s=>s.id===c.chapter);
  const others=openCases.filter(x=>c.related.includes(x.slug));
  const back=({vault:'s14',crota:'s22','kings-fall':'s18'})[slug];
  const reprised=STORY.find(s=>s.id===back&&seen(s));
  const index=openCases.indexOf(c),prev=openCases[index-1],next=openCases[index+1];
  const linked=new Set();
  const body=c.body.split('\n\n').map(p=>{
    if(p.startsWith('## ')||p.startsWith('> '))return p;
    for(const term of c.terms){
      if(linked.has(term)||!p.includes(term))continue;
      p=p.replace(term,'[['+term+']]');
      linked.add(term);
    }
    return p;
  });
  const cuts=(c.cuts||[]).map(([at,f])=>{
    const pic=Object.values(PICS).flat().find(x=>x[1]===f);
    return [at,f,pic[2]];
  });
  main.innerHTML=h`<div class="read"><section class="hero case-hero"><img fetchpriority="high" data-case="${c.slug}" src="${A(caseKey(c))}"${setAttr(caseKey(c))} alt="">
    <div class="wrap"><span class="en" lang="en">${c.en}</span><h1 class="case-name">${caseName(c)}</h1><p>${c.flavor}</p></div></section>
    <div class="wrap cols"><nav class="rail" aria-label="사건 목록"><a href="#cases">‹ 사건 기록</a>
      ${groups.map(([label,entries])=>entries.length?h`<strong class="case-group">${label}</strong>${entries.map(x=>h`<a href="#cases/${x.slug}" ${x===c?new Raw('aria-current="page"'):''}>${caseName(x)}</a>`)}`:'')}
    </nav><div><article>
      ${rich(body.join('\n\n'),cuts,[[c.at,c.pic.slice(4),c.caption],
        ...(c.scenes||[]).map(([at,name,caption,w,height])=>[at,'chronicles/'+name,caption,w,height])])}
      <section class="near"><h2>관련 기록</h2><p><a href="#s/${campaign.id}">캠페인 · ${campaign.t} →</a></p>
      ${reprised?h`<p><a href="#s/${reprised.id}">데스티니 2 복각 · ${reprised.t} →</a></p>`:''}
      ${c.weapon?h`<p><button class="term" data-i="w${c.hash}">수집품 · ${c.weapon}</button></p>`:''}
      ${slug==='presage'?h`<p><a href="#lore/24/0">지식 · 함장의 기록 →</a></p>`:''}
      ${others.map(x=>h`<p><a href="#cases/${x.slug}">${x.name} · ${x.title} →</a></p>`)}
      </section></article>
      <p class="src">${c.type} · ${campaign.t} · <a href="#cases">사건 기록 목록</a></p>
      <nav class="pn" aria-label="앞뒤 사건">
        ${prev?h`<a href="#cases/${prev.slug}"><small>이전 기록</small>${prev.name}</a>`:''}
        ${next?h`<a href="#cases/${next.slug}"><small>다음 기록</small>${next.name}</a>`:''}
      </nav></div></div></div>`;
  $('.rail [aria-current]')?.scrollIntoView({block:'nearest',inline:'nearest'});
}

function guide(){
  main.innerHTML=h`<div class="wrap updates guide">
    <div class="ph vault-head"><img src="${A('img/lore/light.png')}" alt=""><span class="en">GUIDE · 이용 공지</span><h1>금고 이용 안내</h1>
    <p>돌아오신 걸 환영합니다, 수호자. 아직 끝내지 못한 이야기가 있다면, 먼저 오른쪽 위의 톱니바퀴를 열어 어디까지 읽으셨는지 알려 주세요.</p></div>
    <section><h2>기록 열람</h2><div><h3>여정을 이어 가세요</h3>
    <p><a href="#home">스토리</a>에서 확장팩이나 시즌을 선택하세요. 본문에 표시된 이름을 누르면 해당 인물이나 장소의 기록이 열립니다. 마지막으로 읽은 장은 첫 화면에서 다시 열 수 있습니다.</p>
    <p>설정에서 캠페인 공개 범위와 글자 크기, 줄 간격을 조절할 수 있습니다. 지식과 백과에는 이후의 사건도 기록되어 있으니 주의하세요.</p></div></section>
    <section><h2>조작 방법</h2><div><h3>탭과 페이지 이동</h3>
    <p><kbd>A</kbd> 이전 탭　<kbd>D</kbd> 다음 탭　상단 메뉴 양옆의 A, D 표시를 직접 눌러도 됩니다. 메뉴는 스토리, 수집품, 연표, 베테랑, 이용 안내, 업데이트 순서이며, 마지막 탭에서 한 번 더 이동하면 첫 탭으로 돌아옵니다.</p>
    <p>휴대폰과 태블릿에서는 화면을 왼쪽으로 밀면 다음 탭, 오른쪽으로 밀면 이전 탭입니다. 노트북 트랙패드에서도 두 손가락으로 똑같이 밀 수 있습니다. 연표에서는 가운데 타임라인을 밀면 타임라인만 움직이고, 그 위나 아래를 밀면 탭이 넘어갑니다. 이야기나 지식을 읽는 화면에서는 탭이 넘어가지 않습니다.</p>
    <p><kbd>←</kbd> <kbd>→</kbd> 캠페인에서는 앞뒤 장으로, 지식과 그리모어에서는 번호가 매겨진 앞뒤 페이지로 이동합니다.</p>
    <p><kbd>Esc</kbd> 어느 화면에서든 방금 있던 화면으로 돌아갑니다. 앞뒤 장이나 다른 책으로 옮겨 다닌 뒤에도 한 번에 그 전 화면으로 나갑니다. 열린 창이 있으면 창부터 닫히고, 첫 화면에서는 게임처럼 설정이 열립니다.</p>
    <p>화면 오른쪽 아래에는 지금 화면에서 쓸 수 있는 키가 표시됩니다. 표시를 직접 눌러도 됩니다. 폰에서는 <kbd>Esc</kbd> 닫기만 보이며, 글을 내려 읽는 동안에는 숨었다가 위로 올리면 다시 나타납니다.</p></div>
    <div><h3>홈 화면에 추가</h3><p>크롬은 ⋮ 메뉴의 홈 화면에 추가, 삼성 인터넷은 ≡ 메뉴의 현재 페이지 추가, 아이폰과 아이패드는 사파리 공유 메뉴의 홈 화면에 추가를 누르면 주소창 없이 앱처럼 열립니다.</p><p>새 버전이 올라오면 다른 앱에 다녀왔을 때 저절로 적용됩니다. 계속 켜 두었다면 ‘새 버전이 있습니다’ 표시를 누르세요. 읽던 자리는 그대로 남습니다.</p></div>
    <div><h3>기록 찾기</h3><p><kbd>/</kbd> 또는 상단의 검색 버튼을 누른 뒤 이름을 입력하세요. <kbd>Esc</kbd>를 누르면 열린 창이 닫힙니다. 검색어를 입력하는 동안에는 A와 D로 탭이 바뀌지 않습니다.</p></div></section>
    <section><h2>금고 둘러보기</h2><div><h3>수호자의 발자취</h3>
    <p>지식, 백과, 사건 기록, 활동은 <a href="#collections">수집품</a> 오른쪽의 <b>기록</b>에서 엽니다. <a href="#cases">사건 기록</a>에서 한 사건의 전말을 읽으세요. 임무 이름이나 인물, 무기로 검색할 수 있습니다. 기록 끝에는 관련 캠페인과 그 사건에서 이어지는 이야기가 있습니다.</p>
    <p><a href="#acts">활동</a>에서 함께 싸운 전장을, <a href="#chrono">연표</a>에서 사건의 순서를 확인하세요. <a href="#veteran">베테랑</a>에는 오랜 여정의 회상과 베테랑 수호자에게만 들리는 대사가 남아 있습니다.</p>
    <p><a href="#lore">지식</a>에서 지식 기록을 읽고, <a href="#codex">백과</a>에서 낯선 이름을 찾아보세요. <a href="#collections">수집품</a>에서는 아이템을 선택해 상세 정보를 볼 수 있습니다.</p></div>
    <div><h3>빛과 어둠의 대서사시</h3>
    <p><a href="#chrono">연표</a>는 게임 속 화면처럼 확장팩과 시즌을 시간 순서로 펼쳐 놓았습니다. 양옆의 화살표나 아래 막대, 방향키 <kbd>←</kbd> <kbd>→</kbd>로 쪽을 넘기세요. 휴대폰과 세로로 든 태블릿에서는 같은 연표를 좌우로 밀어서 봅니다. 확장팩이나 시즌 문양에 마우스를 올리면 설명 창이 열리고, 선택하면 그 이야기가 열립니다.</p></div>
    <div><h3>수집품 둘러보기</h3>
    <p><a href="#collections">수집품</a> 왼쪽의 아이템 카드(경이, 무기, 방어구, 시즌 유물, 장비, 문양)를 선택하면 게임 속 수집품 화면이 열립니다. 위쪽 문양 버튼으로 큰 분류를, 왼쪽 목록으로 세부 분류를 고르고, 오른쪽 화살표로 쪽을 넘기세요. 이 화면에서는 <kbd>W</kbd> <kbd>S</kbd>로 왼쪽 분류를 위아래로, <kbd>A</kbd> <kbd>D</kbd>로 쪽을 넘깁니다. 아이템에 마우스를 올리면 미리보기 창이 열립니다. 방어구는 세트별로 묶여 있습니다. 아이템을 선택하면 상세 정보가 열리고, <kbd>Esc</kbd>나 오른쪽 아래의 닫기를 누르면 수집품으로 돌아갑니다.</p>
    <p>지식과 백과도 같은 화면으로 열립니다. 지식은 위쪽 버튼으로 데스티니 2 지식, 데스티니 1 그리모어, 하위직업, 만신전, 한정판 로어북을 고르고, 백과는 시대를 고른 뒤 왼쪽에서 진영을 고르세요.</p>
    <p>책이나 백과 항목을 선택하면 게임 속 지식 화면이 열립니다. 왼쪽에 그 분류의 책이 전부 놓이고, 책을 고르면 가운데와 오른쪽에서 바로 열립니다. <kbd>W</kbd> <kbd>S</kbd>로 책을 옮기고, <kbd>A</kbd> <kbd>D</kbd>나 아래 쪽 문양으로 책 속 글을 넘깁니다. <kbd>Esc</kbd>로 목록에 돌아갑니다. 그리모어와 한정판 로어북은 ‘영어 원문’ 버튼으로 원문을 볼 수 있습니다.</p>
    <p>오른쪽 아래 <b>배지</b>는 출시순으로 놓여 있습니다. 마우스를 올리면 배지 구성이, 선택하면 직업별 아이템이 보입니다.</p></div>
    <div><h3>지식과 백과를 오가며</h3>
    <p>지식을 읽다가 낯선 이름이 보이면 본문 아래의 <b>백과</b> 표시를 누르세요. 그 글에 나오는 인물과 세력, 장소의 기록이 열립니다.</p>
    <p>반대로 백과에서 한 인물을 열면 <b>나오는 지식</b>이 책별로 정리되어 있습니다. 대변자가 붉은 전쟁 말고 어느 기록에 또 나오는지 궁금하다면 거기서 바로 그 글로 건너가세요.</p></div></section>
    <section><h2>나만의 금고</h2><div><h3>번지 로그인</h3>
    <p>톱니바퀴의 <b>번지 로그인</b>을 누르고 번지 계정으로 로그인하세요. 로그인하는 동안에는 왼쪽 위 DKV 자리에 번지 닉네임이 걸리고, 로그아웃하면 다시 DKV로 돌아갑니다. 문양은 가장 최근에 플레이한 캐릭터가 장착한 것부터 걸리고, 이어서 다른 문양으로 순환합니다. 장착한 문양만 걸어 두고 싶으면 톱니바퀴의 <b>상단 문양 순환</b>을 끄고 새로고침하세요. 로그아웃하거나 번지 인증 기한(최대 90일)이 끝날 때까지 로그인이 유지됩니다.</p>
    <p>계정 기록에서 완료한 캠페인에는 제목 옆에 <b>✓</b> 표시가 붙고, 첫 화면 대문이 마지막으로 끝낸 캠페인의 키 아트와 대사부터 시작합니다. 붉은 전쟁, 오시리스의 저주, 전쟁지능, 섀도우킵은 지금 남아 있는 캐릭터의 마지막 임무 완료 기록으로, 나머지는 번지 업적 기록으로 확인합니다. 데스티니 1을 플레이한 PlayStation이나 Xbox 계정이 번지 계정에 연결되어 있으면, 데스티니 1 캠페인도 그때의 마지막 임무 완료 기록으로 ✓ 표시가 붙습니다. PlayStation 3와 Xbox 360에만 남은 기록은 번지가 더 이상 제공하지 않아 확인할 수 없습니다. 시즌은 표시되지 않습니다. 금고는 번지 기록을 읽기만 하고 바꾸지 않습니다.</p>
    <p>로그인하는 동안 <a href="#collections">수집품</a>은 계정 기록을 따릅니다. 카드와 배지의 숫자는 소지한 수와 전체 수이고, 소지하지 않은 경이, 무기, 방어구, 시즌 유물, 장비, 문양은 흐리게 보입니다. 배지는 한 직업의 아이템을 모두 모으면 밝아집니다. 데스티니 2 지식도 아직 열지 못한 책과 글의 표시가 흐려지지만, 글은 그대로 읽을 수 있습니다. 데스티니 1 그리모어, 하위직업, 만신전, 한정판 로어북과 백과는 번지 수집 기록에 없어 원래대로 보입니다. 로그아웃하면 모두 밝게 돌아갑니다.</p></div></section>
  </div>`;
}
function updates(){
  const covers=STORY.filter(s=>['coo','warmind','forsaken','shadowkeep','beyond'].includes(s.id)&&seen(s));
  const chapter=(id,label)=>STORY.some(s=>s.id===id&&seen(s))?h`<a href="#s/${id}">${label}</a>`:label;
  const features=[
    ['캠페인',h`
      <div>
        <h3><a href="#home">다시, 여행자 아래에서</a></h3>
        <p>수호자 여러분, 처음 탑에 도착한 날을 기억하시나요? 그날 여러분은 곧장 선봉대를 찾아가셨나요? 아니면 난간에서 도시를 한참 내려다보셨나요? 이번 주에는 여행자와 수호자들이 함께한 풍경으로 보관소의 문을 엽니다.</p>
        <p>탭을 오갈 때는 A와 D를 눌러 보세요. 화면 양쪽의 키 표시를 눌러도 됩니다. <a href="#guide">이용 안내</a>에 금고를 둘러보는 방법을 모았습니다. 첫 화면에서는 한 번에 두 장의 그림만 불러오도록 바꾸고, 다른 탭으로 떠나면 그림 순환을 멈추도록 했습니다.</p>
        <p>첫 화면을 가리던 커다란 글자를 걷어 내고, 확장팩과 시즌의 키 아트에 그 시절의 목소리를 짝지었습니다. 한 장면에 대사가 여럿이면 그림이 넘어가기 전에 다음 대사가 나타납니다. 읽던 장으로 돌아가는 길은 그림 바로 아래에 있습니다.</p>
        <p>붉은 전쟁에 묶여 있던 오시리스의 저주와 전쟁지능은 각각 독립된 확장팩으로 꺼내 놓았습니다. 오시리스의 저주부터 빛의 저편까지 다섯 확장팩에 제목 로고가 없는 공식 키 아트를 썼습니다. 첫 화면에서는 확장팩이 바뀌어도 원화의 구도가 그대로 보이도록 그림의 비율을 맞췄습니다. 첫 화면과 목록, 각 장을 펼쳤을 때도 같은 그림이 여러분을 맞이합니다.</p>
        ${covers.length>0&&h`<div class="update-art">${covers.map(s=>h`<a href="#s/${s.id}"><img data-cover="${s.id}" src="${A('img/'+s.id+'.jpg')}"${setAttr('img/'+s.id+'.jpg','card')} alt=""><span>${s.t}</span></a>`)}</div>`}
      </div>
      <div>
        <h3>임무가 끝나고 궤도로 돌아간 뒤</h3>
        <p>캠페인이 막을 내려도 이야기는 이어집니다. 오릭스가 검을 거두고 사라진 뒤 드레드노트 깊은 곳에서 무슨 일이 있었을까요? 옛 러시아의 발사 기지에서 업적의 기념비까지, 44개 장을 다시 읽으며 레이드와 던전, 경이 임무, 시즌 마지막에 이어진 사건을 제자리에 넣었습니다.</p>
        <p>두 사가의 소개부터 각 장의 본문까지 되풀이되는 해설을 덜고, 인물의 행동과 대사가 이어지도록 손봤습니다. 회상 삽화는 전설에 남겨 두고 캠페인에는 해당 전투와 레이드 장면을 배치했습니다. 44개 장에 인물과 장소, 무기 이야기를 덧붙이고 삽화 48장을 더했습니다. 이제 164장의 그림을 해당 대목에서 설명과 함께 볼 수 있습니다. 공식 설정과 수호자들의 해석도 출처와 함께 구분했습니다.</p>
        <p>${chapter('how','늑대의 가문')}의 ‘여왕의 몸값’에도 정정할 대목이 있었습니다. 스콜라스가 무릎을 꿇은 곳은 금성의 벡스 성채 꼭대기입니다. 리프는 페트라 벤지가 그를 생포한 뒤 향한 곳이죠. 본문과 삽화 설명, 백과에 이 순서를 반영했습니다.</p>
      </div>`],
    ['대사',h`
      <div>
        <h3>“그럴 일 없습니다. 울드렌 소프는 제 겁니다.”</h3>
        <p>늘 고스트가 우리 몫까지 말해 주곤 했죠. 하지만 케이드를 잃은 그날, 선봉대 앞에서 입을 연 건 수호자였습니다. ${chapter('forsaken','포세이큰')}에는 그 한마디와 함께 ‘케이드의 유언’ 임무에서 찾은 은닉물의 메시지 열 편을 실었습니다. 에리스 몬에게 남긴 첫 녹음부터, 강인하고 과묵한 누군가에게 남긴 마지막 녹음까지요.</p>
        <p>검은 무기고의 문 앞에서 에이다-1이 수호자에게 건넨 첫마디를 기억하시나요? 대장간 시즌부터 무법 시즌까지 열두 장에 국내 플레이 영상에서 한국어 자막을 확인한 대사를 실었습니다. 장비 설명과 지식 기록에서 가져온 인용문은 캠페인과 첫 화면에서 거두었습니다.</p>
        <p>정식 한국어판이 없는 ${chapter('d1','데스티니')} 본편부터 강철의 봉기까지는 영어판 플레이 영상에서 대사 여덟 개를 확인해 직접 번역했습니다. 고스트와 엑소 스트레인저, 에리스 몬, 바릭스, 케이드-6, 오릭스, 살라딘 경의 말투는 데스티니 2 한국어판을 따랐습니다.</p>
      </div>
      <div>
        <h3>무전 기록을 다시 들었습니다</h3>
        <ul>
          <li>${chapter('s10','자격의 시즌')}에서는 이오의 벙커에서 자발라가 한 말을 바로잡았습니다. ${chapter('s13','선택받은 자 시즌')}에서 카이아틀이 내린 명령과 자발라의 짧은 대답은 두 사람의 대사로 나눴습니다.</li>
          <li>${chapter('beyond','빛의 저편')}에서는 지구라트에서 어둠의 단편을 조율하는 과정과 에라미스가 수호자와 고스트를 얼리는 순서를 고쳤습니다. 엑소 스트레인저의 조언과 딥스톤 무덤의 우주 유영 중 울리던 클로비스 브레이 AI의 경고도 자막과 대조했습니다.</li>
          <li>${chapter('witchqueen','마녀 여왕')}에서 군체를 돕는 고스트를 처음 본 순간과 ${chapter('finalshape','최후의 형체')}에서 반대자들이 자발라에게 건넨 말을 다시 확인했습니다.</li>
          <li>${chapter('ep1','메아리')}에서는 세인트-14가 새 황금기를 이야기하며 말을 멈추는 대목을 살렸습니다. ${chapter('ep2','망령')}에서는 시장에서 미스락스의 저주가 드러나는 장면을 구출 작전 앞으로 옮기고, 뒤이어 들리는 피크룰의 무전을 구분했습니다.</li>
          <li>${chapter('edge','운명의 경계')}에서 로디가 전한 III의 경고를 확인하고, 저항자와 뒤섞였던 인용문을 정리했습니다. ${chapter('mot','업적의 기념비')}에서는 두 가지 선택지를 제시한 V와 탈출 계획을 설명한 로디의 말을 구분했습니다.</li>
        </ul>
      </div>`],
    ['고유명사',h`
      <div>
        <h3>베일이 둘이라고요?</h3>
        <p>그렇습니다. 요르의 그림자와 함께한 드레젠 베일(Vale)과 ${chapter('renegades','저항자')}에서 만난 드레젠 베일(Bael)은 서로 다른 인물입니다. 같은 이름 뒤에 가려졌던 두 사람의 행적을 구분했습니다. 수장 룸과 황혼의 이름도 함께 바로잡았습니다.</p>
        <p>번지의 한국어 게임 데이터와 공개 자료를 기준으로 캠페인과 백과, 활동, 회상 기록에 쓰인 이름을 대조했습니다. 특히 전사 파일랙스는 단일 HTML에 담긴 기록까지 찾아 표기를 통일했습니다.</p>
        <ul>
          <li>인물과 적의 이름에는 기술사관 프락시스, 에리아나-3, 벨 탈로위, ‘시간의 융합체, 아테온’, 몰락자 엑소 아트락스-1을 반영했습니다. 갬빗에서 마지막으로 불러내는 적은 굴복자 원시괴수입니다.</li>
          <li>${chapter('shadowkeep','섀도우킵')}에서 피라미드의 장벽을 넘을 때 입는 것은 꿈의 파멸 방어구입니다. 한탄, 어둠의 단편, 도약선, 방사 기둥과 ${chapter('itl','빛 속으로')}의 무기 제조사 바이스트도 한국어판 표기로 맞췄습니다.</li>
          <li>첫 확장팩은 번지의 한국어 영상에 쓰인 ‘도사리는 어둠’으로, 달의 레이드는 ‘크로타의 최후’로 표기했습니다. 오시리스의 시험과 경이 임무, 돌격자, 새벽의 수호물, 폭풍몰입의 이름도 정리했습니다.</li>
        </ul>
      </div>`],
    ['전설',h`
      <div>
        <h3><a href="#veteran">돌아온 수호자에게</a></h3>
        <p>“여기다, 타이탄!” 누군가에게는 익숙한 첫인사일 겁니다. 그런데 강철 사원의 계단을 올랐던 수호자를 보자 샤크스 경은 이렇게 외쳤죠. “아! 살라딘의 어린 늑대로군!”</p>
        <p>고스트와 함께 지난 여정을 돌아보는 긴 글에 이어 검은 정원부터 여행자 아래의 수호자들까지, 한국어 회상 영상에서 가져온 삽화 열두 장과 그에 딸린 글을 순서대로 실었습니다. 왼쪽 아래의 한글 제목을 복원하고 오른쪽 위의 GB 표식과 오른쪽 아래의 화력팀 이름, 하위직업 표시는 가렸습니다. 제목이 없던 마지막 장에는 보관소의 회상 제목을 넣었습니다.</p>
        <p>‘오래된 이름을 기억하는 목소리’에서는 귀향부터 유로파의 제국 사냥까지 스무 장면을 골랐습니다. 임무와 화자 아래에 신규 수호자와 베테랑 수호자의 대사를 나란히 놓았습니다. 네소스의 ‘식스’는 방산충과 벡스, 케이드의 뿔에 얽힌 대화를 따로 나눴고, ‘절도’에서 베테랑에게만 이어지는 말은 그쪽에만 실었습니다.</p>
        <p>전사 파일랙스가 베테랑을 부르는 호칭은 영어 대사와 한국어 지식 기록을 대조해 옮겼습니다. 대사 비교에서는 장면 사진과 재생 링크, 업적과 문양 소개를 덜어 냈습니다.</p>
      </div>`],
    ['지식',h`
      <div>
        <h3><a href="#lore">탑의 서고에 자리를 더 마련했습니다</a></h3>
        <p>카드를 한 장 읽으려고 들어왔다가 어느새 책 한 권을 다 읽어 본 적 있으신가요? 이제 책을 바꿀 때마다 창을 닫을 필요가 없습니다. 한 화면에 책장과 목차, 본문을 펼치고 지식 분류마다 게임의 상징을 붙였습니다. 책을 고르는 동안 빛이 번쩍이던 효과도 걷어 냈습니다.</p>
        <p>데스티니 2 지식 111권, 1,096편을 번지의 분류에 따라 선봉대, 빛, 황혼과 새벽, 어둠, 의식 순으로 나눴습니다. 책 이름이나 수록된 글의 제목을 검색해 바로 펼칠 수 있습니다.</p>
        <p><a href="#lore/d1">데스티니 1 그리모어</a>에는 여섯 주제와 62개 분류에 걸친 카드 834장의 한국어 번역을 담았습니다. 원문이 궁금하다면 카드 아래에서 영어 본문을 펼쳐 보세요. 등장인물의 이름을 따라 백과로 건너갈 수도 있습니다.</p>
      </div>
      <div>
        <h3>같은 빛을 휘두르던 두 시절</h3>
        <p><a href="#lore/sub">하위직업 지식</a>에 타이탄, 헌터, 워록의 하위직업 18종을 모았습니다. 빛 하위직업 아홉 종은 개편 전과 3.0의 기록을 함께 실었습니다. 파수병이 방패를 드는 이유가 어떻게 달라졌는지 두 글을 나란히 읽어 보세요.</p>
        <p><a href="#lore/pantheon">만신전</a>에는 2024년 5월 번지가 주차별로 공개한 보스 여덟 명의 기록을 모았습니다. 골고로스에서 네자렉까지, 각 보스가 등장한 레이드와 그 주의 기록을 함께 볼 수 있습니다.</p>
        <p><a href="#lore/ce">컬렉터즈 로어</a>에는 케이드의 보물섬 책과 클로비스 브레이의 일지, 은신자 기밀 서류철을 비롯해 한정판에 딸린 기록 11권, 195장의 본문을 수록했습니다. 긴 글은 장별로 나누고 책마다 발행 연도 네 자리가 테두리 안에 들어가도록 표시 칸을 맞췄습니다.</p>
      </div>`],
    ['활동과 연표',h`
      <div>
        <h3><a href="#cases">구조 신호를 보낸 헌터는 어떻게 됐을까요?</a></h3>
        <p>수호자 여러분의 의견을 반영해 사건 기록을 열었습니다. <a href="#cases/presage">예지</a>에서는 글라이콘에 오른 카타베이시스와 길가메시의 행적을, <a href="#cases/wrath">기계의 분노</a>에서는 강철 군주들이 쓰러진 땅으로 돌아간 여섯 수호자의 여정을 따라가 보세요. 던전과 경이 임무, 레이드에서 벌어진 일을 한 편씩 읽고 관련 캠페인으로 돌아갈 수 있습니다.</p>
      </div>
      <div>
        <h3><a href="#acts">같은 소굴, 달라진 적</a></h3>
        <p>악마의 소굴에서 세픽스를 처치한 기억이 분명한데 또 그곳으로 가라고요? 악마 융합자들이 무슨 짓을 했는지 알아볼 때입니다.</p>
        <p>데스티니 1의 공격전과 레이드 28개를 따로 묶었습니다. 굴복자의 왕에서 굴복자가 나타난 공격전과 강철의 봉기에서 다시 찾은 전장을 원래 임무와 구분했습니다. 완벽해진 세픽스와 처음 쓰러뜨린 세픽스의 기록을 나란히 살펴보세요.</p>
        <p>데스티니 2의 <a href="#acts/2">전장</a>은 공격전에서 분리했습니다. 공격전과 레이드, 던전에는 활동별 상징을 붙이고 맞지 않던 사진을 교체했습니다. 임무와 모험, 황혼전까지 출시 시기에 따라 묶고, 짧은 소개만으로는 알기 어려웠던 작전의 목적과 수호자가 해낸 일을 490개 항목에 덧붙였습니다.</p>
      </div>
      <div>
        <h3><a href="#chrono">그 일이 언제였더라?</a></h3>
        <p>게임 속 연표처럼 확장팩을 따라 시즌을 배치했습니다. 굴복자의 왕을 비롯한 각 확장팩에 대표 문양을 붙이고, 마우스를 올리면 출시일과 배경, 줄거리가 보이도록 했습니다. 캠페인 목록에서도 장을 열기 전에 내용을 미리 볼 수 있습니다.</p>
        <p><a href="#codex">백과</a>에는 마스터 라훌과 안달 브라스크, 가시와 걀라르호른, 황혼의 틈 등 빠졌던 항목 35개를 더했습니다. 232개 항목을 14개 진영과 장소, 빛과 어둠, 물건과 사건으로 나누고 두 작품에서의 등장 순서를 반영했습니다. 비어 있던 그림을 채우고 인물 사진은 목록에서도 얼굴이 보이게 조정했습니다.</p>
      </div>`],
    ['수집품',h`
      <div>
        <h3><a href="#collections">금고에서 그 총을 찾으셨나요?</a></h3>
        <p>이름은 같은데 특성이 다르다고요? 기억하시는 그 무기가 맞을지도 모릅니다. 시즌을 건너 다시 돌아온 무기를 복원해 1,982종을 수록했습니다. 최초 발행과 재발행 표지, 별도의 발행 이력은 덜어 내고 각 무기의 특성을 바로 비교할 수 있게 했습니다.</p>
        <p>경이, 무기, 방어구, 시즌 유물, 장비, 공식 문양을 한곳에 모았습니다. 8시즌부터 28시즌까지의 <a href="#collections/artifacts">시즌 유물</a> 21개도 이곳으로 옮겨 백과와 겹치지 않게 했습니다.</p>
        <ul>
          <li><a href="#collections/weapons">무기</a>는 슬롯과 유형, 속성으로, <a href="#collections/armor">방어구</a> 2,961종은 직업과 부위로 좁혀 볼 수 있습니다. 기본 순서는 일반부터 경이까지입니다. 같은 등급 안에서는 출시 순으로 정렬하며, 전체를 출시일이나 이름 순으로 바꿀 수도 있습니다.</li>
          <li><a href="#collections/equipment">장비</a>에 고스트 의체와 참새, 우주선 1,650종을 더했습니다. 마우스를 올리면 무기와 방어구부터 유물과 문양까지 미리 볼 수 있습니다. 장비를 선택하면 상세 기록이 열리고 무기와 방어구의 지식은 처음부터 펼쳐집니다.</li>
          <li>옛 무기 203종에 남아 있던 빈 기원 소켓을 없앴습니다. 이름이 겹치는 강화 특성과 유품 추적기까지 합쳐 무기 925종의 표시를 정리했습니다. 특성 1,317개의 설명과 장비에 새겨진 문구를 구분하고, 짧은 인용문에는 따옴표를 붙였습니다.</li>
        </ul>
      </div>`],
    ['이용 안내',h`
      <div>
        <h3>여러분의 탑, 여러분의 문양</h3>
        <p>상단에 걸리는 문양을 30개에서 <a href="#collections/flair">951개</a>로 늘렸습니다. 마음에 드는 문양이 보이면 오른쪽 위 설정에서 순환을 멈추세요. 다음 문양을 직접 고르거나, 첫 화면의 그림을 앞뒤로 넘기고 출시순과 무작위 순서 중 하나를 고를 수도 있습니다.</p>
        <p>왼쪽에는 금고 이름을, 캠페인 앞에는 통합 검색을 두었습니다. 슬래시 키로 검색하고 Esc로 창을 닫을 수 있습니다. 캠페인에서 좌우 방향키를 누르면 앞뒤 장으로, 지식에서는 같은 책의 앞뒤 쪽으로 넘어갑니다. 글자 크기와 줄 간격, 어디까지 읽을지도 설정에서 정할 수 있습니다.</p>
      </div>
      <div>
        <h3>어느 화면에서든 이어지는 여정</h3>
        <p>메뉴를 영문으로 통일하고 확장팩의 영문 제목 아래에 한국어 이름을 두었습니다. 본문과 장비 문구의 글꼴을 통일하고 속성별 색상과 금빛 강조를 살렸습니다. 화면을 옮길 때의 움직임은 남기고, 전환이 끝난 뒤에도 빛이 남던 효과는 지웠습니다.</p>
        <p>표지부터 지식 도서까지 이미지 493장을 대조했습니다. 넓은 화면에서는 삽화가 지나치게 확대되지 않게 하고, 휴대폰과 태블릿에서는 긴 제목과 수집품 목록, 지식 본문이 화면 폭에 맞게 이어지도록 했습니다. 이를 위해 이야기의 길이를 줄이지는 않았습니다.</p>
        <p>브라우저와 단일 HTML의 이름을 ‘데스티니 지식 컨텐츠 금고’로 맞췄습니다. 보관소 첫 주소에서 캠페인으로 연결되도록 고치고, 아이폰과 아이패드 홈 화면에서 열 때 쓸 데스티니 아이콘과 시작 경로를 지정했습니다. 모든 화면 아래에는 번지의 저작권과 팬 보관소임을 밝혔습니다.</p>
      </div>`]
  ];
  main.innerHTML=h`<div class="wrap updates">
    <div class="ph vault-head"><img src="${A('img/lore/ritual.png')}" alt="">
      <span class="en">PATCH NOTES · <time datetime="2026-12-19">2026.12.19</time></span>
      <h1>보관소 업데이트</h1>
      <p>수호자 여러분, 이번에는 궤도로 돌아가기 전에 화력팀이 남긴 이야기를 조금 더 들여다보겠습니다.</p>
    </div>
    <section aria-labelledby="patch-control">
      <h2 id="patch-control">인게임 조작 · <time datetime="2026-12-25">2026.12.25</time></h2>
      <div>
        <ul>
          <li>휴대폰과 태블릿에서 화면을 좌우로 밀어 탭을 넘길 수 있습니다. 화면이 손가락을 따라 움직이고, 마지막 탭과 첫 탭은 서로 이어집니다.</li>
          <li>새 버전이 올라오면 앱을 껐다 켜지 않아도 됩니다. 다른 앱에 다녀오면 저절로 적용되고, 계속 켜 두셨다면 ‘새 버전이 있습니다’ 표시를 눌러 적용할 수 있습니다. 읽던 자리는 그대로 남습니다.</li>
          <li>휴대폰과 태블릿에서 연표를 밀면 타임라인만 움직입니다. 제목과 양옆 화살표, 아래 막대는 제자리에 있고, 타임라인의 위나 아래를 밀면 탭이 넘어갑니다.</li>
          <li>아이패드와 사파리에서 탭을 넘긴 직후 화면이 잠깐 비며 번쩍이던 문제를 고쳤습니다.</li>
          <li>기계의 분노 레이드에 나오는 대사제의 이름을 ‘보식’으로 바로잡았습니다. 사건 기록과 그리모어 카드에 모두 반영했습니다.</li>
          <li>노트북 트랙패드에서 두 손가락으로 좌우로 밀어 탭을 넘길 수 있습니다. 연표에서는 타임라인의 쪽이 넘어가고, 타임라인의 위나 아래에서 밀면 탭이 넘어갑니다.</li>
          <li>PC에서 메뉴를 누르거나 A와 D로 탭을 넘길 때도 옆 화면이 부드럽게 밀려 들어옵니다. 연표의 쪽도 같은 움직임으로 넘어갑니다.</li>
          <li>휴대폰과 세로로 든 태블릿의 연표를 PC와 같은 모습으로 바꿨습니다. 세로로 쌓지 않고, 좌우로 밀어 처음부터 끝까지 이어서 볼 수 있습니다.</li>
          <li>모든 화면에서 <kbd>Esc</kbd>를 누르면 뒤로 돌아갑니다. 첫 화면에서는 설정이 열립니다.</li>
          <li>게임처럼 화면 아래에 조작 키를 표시합니다. 화면마다 쓸 수 있는 키가 바뀌고, 누르면 그대로 작동합니다. 목록과 지식, 연표에 따로 있던 키 표시는 이 자리로 모았습니다.</li>
          <li>칸을 고르면 게임 속 흰 겹테두리가 둘리고, 누르는 순간 밝아집니다. 정보 창은 살짝 미끄러지며 떠오릅니다.</li>
          <li>화면에 들어갈 때와 돌아갈 때의 움직임을 구분했습니다. 수집품과 목록, 지식, 연표는 커서를 움직이는 반대쪽으로 화면이 조금씩 밀립니다.</li>
          <li>마우스 커서를 게임 메뉴의 흰 화살표로 바꿨습니다. 설정의 ‘커서’에서 끌 수 있습니다.</li>
          <li>휴대폰에서 글을 내려 읽을 때 상단의 상태 표시줄 뒤로 본문이 비치던 문제를 수정했습니다.</li>
          <li>아이폰 사파리에서 상단 메뉴가 숨으면 화면 맨 위가 흐려지던 문제를 수정했습니다.</li>
          <li>다른 사이트가 이 화면을 끼워 넣거나 허용하지 않은 스크립트를 실행하지 못하도록 막았습니다.</li>
        </ul>
      </div>
    </section>
    <section aria-labelledby="patch-bungie">
      <h2 id="patch-bungie">번지 로그인 · <time datetime="2026-12-23">2026.12.23</time></h2>
      <div><h3>수호자, 돌아오셨군요</h3>
        <ul>
          <li>설정에서 번지 계정으로 로그인할 수 있습니다. 로그인하면 왼쪽 위에 번지 닉네임이 걸립니다.</li>
          <li>이름표가 번지 닉네임으로 바뀌어, 설정에서 직접 적던 ‘수호자 이름’ 칸은 없앴습니다.</li>
          <li>상단 이름표를 게임 속 메뉴의 비율로 키웠습니다. 문양은 테두리 없이 크게 놓이고, 로그인하면 게임에서 장착한 문양과 배경부터 걸리고 다른 문양으로 순환합니다.</li>
          <li>계정 기록에서 완료한 데스티니 2 캠페인은 카드와 첫머리의 제목 옆에 ✓ 표시가 붙습니다.</li>
          <li>데스티니 1을 플레이했다면 그때의 기록도 불러와, 완료한 데스티니 1 캠페인에도 ✓ 표시가 붙습니다.</li>
          <li>첫 화면 대문은 확장팩과 시즌의 키 아트만 한 장씩 돌고, 대사도 그 이야기에 나온 것만 흐릅니다. 로그인하면 마지막으로 끝낸 캠페인의 키 아트부터 시작합니다.</li>
          <li>대문 대사 위에 있던 문구는 걷어 냈습니다.</li>
          <li>첫 화면과 사건 기록 대문의 그림 높이를 화면 너비에 맞춰 다시 잡았습니다.</li>
          <li>첫 화면의 캠페인 카드와 캠페인 대문의 긴 소개를 연표와 같은 한 줄 문구로 바꿨습니다. 긴 소개는 첫 화면 카드에 커서를 올리면 뜨는 창에 그대로 있습니다.</li>
          <li>화면 곳곳에 나뉘어 있던 여행자와 궤도 문양을 걷어 내고, 배경에 크게 하나만 두었습니다.</li>
          <li>정보 창이 뜨지 않던 문양, 안료, 장식, 개조 부품과 일부 무기 등 수집품 3,492개에 공식 설명과 얻는 곳을 채웠습니다. 선택하면 상세 정보도 열립니다.</li>
          <li>영상에서 가져온 장면 사진 아래쪽에 남아 있던 자막과 검은 띠를 잘라 냈습니다.</li>
          <li>다시 방문하면 지난번 닉네임과 완료 표시가 먼저 뜨고, 번지 기록은 뒤이어 새로 불러옵니다.</li>
          <li>로그인하면 수집품과 배지, 데스티니 2 지식이 계정 기록을 따릅니다. 카드에 소지한 수가 적히고, 소지하지 않은 것은 게임에서처럼 흐리게 보입니다.</li>
          <li>새로고침하거나 메뉴를 옮길 때 화면이 늦게 바뀌던 부분을 줄였습니다. 닉네임과 ✓ 표시는 첫 화면부터 바로 뜹니다.</li>
          <li>로그인은 번지 인증 기한(최대 90일) 동안 유지됩니다. 자세한 기준은 <a href="#guide">이용 안내</a>에 적었습니다.</li>
        </ul>
      </div>
    </section>
    <section aria-labelledby="patch-ingame">
      <h2 id="patch-ingame">인게임 화면 · <time datetime="2026-12-21">2026.12.21</time></h2>
      <div><h3><a href="#chrono">빛과 어둠의 대서사시</a></h3>
        <ul>
          <li>연표를 게임 속 ‘빛과 어둠의 대서사시’ 화면처럼 다시 만들었습니다. 확장팩은 육각형, 추가 확장팩은 마름모, 시즌과 에피소드는 문양으로 표시하고, 화면 전체를 채웁니다.</li>
          <li>양옆 화살표, 아래 막대, 방향키 ←와 →, 오른쪽 아래 ‹ › 표시로 다섯 쪽을 넘길 수 있습니다.</li>
          <li>노드에 마우스를 올리면 게임 속 툴팁 모양의 설명 창이 열립니다. 확장판과 시즌 설명은 번지 공식 게임 데이터의 문구를 썼고, 공식 문구가 없는 항목은 보관소 소개문을 보여 줍니다.</li>
          <li>데스티니, 붉은 전쟁, 업적의 기념비와 추가 확장팩(도사리는 어둠, 늑대의 가문, 오시리스의 저주, 전쟁지능, 번지 30주년, 빛 속으로)에도 설명을 붙였습니다. 확장팩 옆 문구는 게임처럼 한 줄로 두고, 노드는 쪽마다 같은 간격으로 놓았습니다.</li>
          <li>확장팩 옆 한 줄 문구는 긴 설명을 잘라 쓰지 않고, 확장팩마다 이야기에 맞는 짧은 문구를 따로 달았습니다(예: 굴복자의 왕 ‘오릭스가 토성에 닻을 내립니다’). 전체 설명은 마우스를 올린 설명 창에 그대로 있습니다.</li>
        </ul>
      </div>
      <div><h3><a href="#collections">수집품</a></h3>
        <ul>
          <li>수집품을 게임 속 화면처럼 왼쪽 ‘아이템’, 오른쪽 ‘기록’과 ‘배지’로 나눴습니다. 최근 발견 칸은 두지 않았습니다.</li>
          <li>아이템 카드 여섯 장의 문양과 글씨, 카운트를 게임 화면에 맞췄습니다. 카운트는 게임처럼 ‘수집 수 / 전체 수’로 표시하며, 보관소에 수록된 아이템을 모두 수집한 상태로 보여 줍니다.</li>
          <li>기록에서 지식, 백과, 사건 기록, 활동으로 이동합니다. 이 네 메뉴는 상단 바에서 빼고 이곳으로 옮겼습니다.</li>
          <li>배지 39개를 번지 공식 게임 데이터에서 가져와 출시순으로 정렬했습니다. 세 줄씩 넘겨 볼 수 있고, 마우스를 올리면 배지 구성이, 선택하면 직업별 아이템 목록이 열립니다. 목록의 아이템을 선택하면 상세 정보를 볼 수 있습니다.</li>
        </ul>
      </div>
      <div><h3>수집품 · 지식 · 백과 목록 화면</h3>
        <ul>
          <li>경이, 무기, 방어구, 시즌 유물, 장비, 문양 카드를 선택하면 게임 속 수집품 목록 화면이 열립니다. 제목과 문양, 위쪽 분류 버튼, 왼쪽 세부 분류, 오른쪽 3열 목록과 쪽 넘김을 게임과 같은 배치로 만들었습니다.</li>
          <li>분류와 이름, 순서는 번지 공식 게임 데이터의 수집품 분류를 그대로 따랐습니다. 무기는 주 무기·특수 화기·중화기, 방어구는 직업과 획득처별 세트, 장비는 시즌별로 나뉩니다.</li>
          <li>지식과 백과의 첫 화면도 같은 목록 화면으로 바꿨습니다.</li>
          <li><kbd>W</kbd> <kbd>S</kbd>로 왼쪽 분류를 위아래로 옮기고, <kbd>A</kbd> <kbd>D</kbd>로 쪽을 넘깁니다. <kbd>Esc</kbd>나 오른쪽 아래 닫기로 수집품 화면에 돌아갑니다.</li>
          <li>아이템과 백과 항목에 마우스를 올리면 기존 수집품과 같은 미리보기 창이 열립니다.</li>
        </ul>
      </div>
      <div><h3><a href="#lore">지식</a> · <a href="#codex">백과</a> 읽기 화면</h3>
        <ul>
          <li>책이나 항목을 선택하면 게임 속 지식 화면이 열립니다. 왼쪽에 제목과 분류 문양, 그 분류의 책 전부가 놓이고, 책을 고르면 화면을 옮기지 않고 가운데에 책 제목과 표지, ‘n / N’ 표시, 오른쪽에 글 제목과 본문이 열립니다.</li>
          <li>아래 쪽 문양(1, 2, 3…)은 책에 담긴 글입니다. 긴 글은 본문 칸 안에서 아래로 내려 읽습니다. 넓은 화면에서는 남는 폭만큼 본문 칸이 넓어집니다.</li>
          <li><kbd>W</kbd> <kbd>S</kbd>로 왼쪽 책을 위아래로 옮기고, <kbd>A</kbd> <kbd>D</kbd>로 책 속 글을 넘깁니다. <kbd>Esc</kbd>로 목록에 돌아갑니다.</li>
          <li>데스티니 2 지식, 데스티니 1 그리모어, 하위직업, 만신전, 한정판 로어북과 백과 항목이 모두 같은 화면을 씁니다. 그리모어와 한정판 로어북은 오른쪽 위 ‘영어 원문’ 버튼으로 원문을 볼 수 있고, 등장 고유명사와 백과 연결, 나오는 지식 목록도 본문 끝에 그대로 있습니다.</li>
          <li>그리모어는 왼쪽에 주제의 분류 전부가, 한정판 로어북은 로어북 전부가, 만신전은 보스 전부가 놓입니다. 백과 항목은 위쪽 버튼으로 전체·데스티니 1·데스티니 2를 고르고, 같은 분류의 항목 전부가 왼쪽에 놓입니다. 본문의 푸른 낱말을 누르면 지금처럼 백과 창이 열립니다.</li>
        </ul>
      </div>
      <div><h3>배경</h3>
        <ul>
          <li>연표를 뺀 모든 화면의 배경을 수집품 화면과 같은 회보라색으로 바꿨습니다. 밝아진 배경에 맞춰 흐린 글씨를 더 밝게 했습니다.</li>
          <li>상단 바를 뺀 카드, 버튼, 입력칸, 창, 미리보기를 수집품 화면처럼 반투명 회색 판과 얇은 테두리로 바꿨습니다. 선택된 버튼은 게임처럼 밝은 바탕에 어두운 글씨로 표시하고, 본문의 고유명사 링크는 금색으로 바꿨습니다.</li>
        </ul>
      </div>
      <div><h3><a href="#guide">이용 안내</a></h3>
        <ul>
          <li>바뀐 한글 메뉴 이름과 연표, 수집품, 지식, 백과 화면 사용법을 이용 안내에 반영했습니다.</li>
        </ul>
      </div>
      <div><h3>상단 메뉴</h3>
        <ul>
          <li>상단 메뉴를 한글(스토리, 수집품, 연표, 베테랑, 이용 안내, 업데이트)로 바꾸고, 게임처럼 양옆의 A와 D 표시로 메뉴를 넘길 수 있게 했습니다.</li>
        </ul>
      </div>
    </section>
    <section aria-labelledby="patch-cxlore">
      <h2 id="patch-cxlore">지식 및 백과</h2>
      <div><h3><a href="#codex">백과와 지식 연결</a></h3>
        <ul>
          <li>백과 항목에 ‘나오는 지식’을 추가했습니다. 해당 인물이나 세력, 장소가 등장하는 데스티니 2 지식 글을 책별로 모아 바로 열 수 있습니다.</li>
          <li>백과 항목에서 굵직한 캠페인 이름만 표시되어, 같은 인물이 어떤 지식에 또 나오는지 찾기 어렵던 문제를 수정했습니다.</li>
          <li>지식 본문 아래에 그 글에 등장하는 백과 항목을 표시합니다. 이름을 선택하면 백과 기록이 열립니다.</li>
        </ul>
      </div>
    </section>
    <section aria-labelledby="patch-persona">
      <h2 id="patch-persona">일반</h2>
      <div><h3>수호자 이름</h3>
        <ul>
          <li>설정에 ‘수호자 이름’을 추가했습니다. 이름을 입력하면 게임 속 이름표처럼 왼쪽 위 DKV 자리에 표시됩니다.</li>
          <li>왼쪽 상단 금고 이름을 DKV로 바꾸고, 그 아래에 ‘데스티니 지식 컨텐츠 금고’를 작게 표시합니다.</li>
          <li>아이폰에서 상단 문양 그림이 다이내믹 아일랜드 영역까지 표시됩니다.</li>
          <li>아래로 스크롤하면 상단 바가 숨고, 위로 올리면 다시 나타납니다. 읽기 진행 막대는 화면 하단으로 옮겼습니다.</li>
          <li>사건 기록의 표지와 본문 상단 그림에 각 활동의 공식 이미지를 적용했습니다.</li>
        </ul>
      </div>
    </section>
    <section aria-labelledby="patch-chronicles">
      <h2 id="patch-chronicles">사건 기록</h2>
      <div><h3><a href="#cases">레이드, 던전 및 경이 임무</a></h3>
        <ul>
          <li>레이드 16편, 던전 11편, 경이 임무 14편의 이야기를 확장했습니다. 각 사건의 발단부터 전투가 끝난 뒤의 이야기까지 캠페인과 같은 형식으로 읽을 수 있습니다.</li>
          <li>‘예지’에 카타베이시스와 길가메시가 글라이콘에 남긴 기록을 보강했습니다. ‘기계의 분노’에서는 강철 군주들이 봉인한 SIVA가 악마의 가문에 넘어간 뒤의 행적을 다룹니다.</li>
          <li>‘마지막 소원’, ‘딥스톤 무덤’, ‘신봉자의 서약’에 각각 리븐, 클로비스 브레이 AI, 룰크의 대사를 해당 장면에 배치했습니다.</li>
        </ul>
      </div>
      <div><h3>표지 및 탐색</h3>
        <ul>
          <li>레이드와 던전 전편에 내부 장면을 추가했습니다. ‘예지’를 비롯한 경이 임무에서도 이동 경로와 전투 구역을 더 자세히 볼 수 있습니다.</li>
          <li>작은 화면에서 표지 아래 여백을 줄이고 본문 삽화를 화면 너비에 맞췄습니다. 화면에 가까워진 그림부터 불러오도록 통합 파일의 읽기 방식을 개선했습니다.</li>
          <li>사건 기록 첫 화면에 활동별 키 아트를 추가했습니다. 표지의 제목을 선택하면 해당 사건이 열립니다.</li>
          <li>활동 유형과 검색어에 맞춰 표지와 목록이 함께 바뀝니다. 무기 이름으로 검색하거나 카드에서 경이 무기를 선택해 수집품을 확인할 수 있습니다.</li>
          <li>장 목록과 이전 및 다음 기록을 추가했습니다. 설정에서 선택한 이야기 범위 안에서만 이동할 수 있습니다.</li>
        </ul>
      </div>
    </section>
    <section aria-labelledby="patch-reading">
      <h2 id="patch-reading">화면 및 본문</h2>
      <div><h3>스토리 및 사건 기록</h3>
        <ul>
          <li>본문의 참조 이미지를 더 크게 표시합니다. 삽화를 선택하면 화면 크기에 맞춰 확대됩니다. 다시 선택하거나 Esc 키를 누르면 읽던 곳으로 돌아갑니다.</li>
          <li>‘예지’와 ‘탐욕의 손아귀’에서 줄바꿈 기호가 본문에 표시되던 문제를 수정했습니다.</li>
          <li>‘불과 얼음’에서 드레젠 베일의 이름에 백과 링크가 겹치던 문제를 수정했습니다.</li>
        </ul>
      </div>
    </section>
    <div class="ph vault-head"><img src="${A('img/lore/ritual.png')}" alt="">
      <span class="en">업데이트 로그 · <time datetime="2026-12-17">2026.12.17</time> – <time datetime="2026-12-19">12.19</time></span>
      <h2 class="weekly-title">이번 주 보관소 소식</h2>
      <p>이번 주에는 샤크스 경이 여러분을 어떻게 기억하는지 들어 보고, 케이드의 마지막 녹음을 되짚어 봅니다. 그리모어 카드 834장이 우리말로 서고에 들어왔고, 금고에서 한동안 보이지 않던 무기들도 돌아왔습니다.</p>
    </div>
    <nav class="chips" aria-label="이번 주 소식 목차">${features.map(([name],i)=>h`<button data-topic="${i}">${name}</button>`)}</nav>
    ${features.map(([name,body],i)=>h`<section aria-labelledby="topic-${i}">
      <h2 tabindex="-1" id="topic-${i}">${name}</h2>${body}
    </section>`)}
    <p class="updates-end">이번 주 소식은 여기까지입니다. 떠나시기 전에 케이드가 마지막으로 남긴 은닉물 하나만 더 열어 보세요. 강인하고 과묵한 수호자에게 전할 말이 남아 있답니다.</p>
  </div>`;
  $('.updates nav').onclick=e=>{
    const button=e.target.closest('[data-topic]');
    if(!button)return;
    const heading=$('#topic-'+button.dataset.topic);
    heading.focus({preventScroll:true});
    scrollBy(0,heading.getBoundingClientRect().top-$('#top').getBoundingClientRect().bottom);
  };
  // 웹 글꼴을 불러온 뒤에도 좁은 화면에서 마지막 탭이 잘리지 않도록 한다.
}

let pageScope=new AbortController();
function revealTab(){
  const row=$('#top .nav-tabs'),link=row?.querySelector('[aria-current]');
  if(!link)return;
  const r=row.getBoundingClientRect(),a=link.getBoundingClientRect();
  row.scrollLeft+=Math.min(0,a.left-r.left)||Math.max(0,a.right-r.right);
}
document.fonts?.ready.then(revealTab);
addEventListener('resize',revealTab);
function stepTab(d){
  const tabs=$$('#top nav a'),i=tabs.findIndex(a=>a.hasAttribute('aria-current'));
  if(document.activeElement?.closest('#top nav'))document.activeElement.blur();
  if(!swiper?.turn(d))location.hash=tabs[(i+d+tabs.length)%tabs.length].hash;
  const key=$(`.nav-step[data-step="${d}"]`);
  if(!key)return;
  key.classList.add('pressed');
  setTimeout(()=>key.classList.remove('pressed'),150);
}
$$('.nav-step').forEach(b=>b.onclick=()=>stepTab(+b.dataset.step));
const R={home,cases,guide,updates,collections,weapons:()=>collections('weapons'),armor:()=>collections('armor'),gear:()=>collections('equipment'),acts,lore,codex,chrono,veteran};
// 같은 주소를 여러 번 열어도 방문 기록마다 별도의 읽기 위치를 둔다.
if('scrollRestoration' in history)history.scrollRestoration='manual';
const visits=new Map();
let currentVisit=null,visitNumber=0,resetHeader=()=>{};
// line: 연표를 쪽 단위로 보일 때(PC 배치)의 쪽 넘기기. 연표 구역은 lineSwiper가, 그 위아래와 다른 화면은 swiper가 맡는다
let swiper=null,line=null,lineSwiper=null;
/* Esc로 뒤로 가기: 지나온 화면의 종류와 깊이를 방문 기록에 함께 적어 두고, 같은 종류의 화면(앞뒤 장, 다른 책)은 건너뛰어 돌아간다. */
let trail=null,trailGoingBack=false;
function screenOf(hash=location.hash){
  const [k,id]=decodeURIComponent(hash.slice(1)).split('/');
  if(!k||k=='home')return {kind:'home',depth:0};
  if(k=='s')return {kind:'s',depth:3,up:'#home'};
  if(k=='cases')return id?{kind:'case',depth:3,up:'#cases'}:{kind:'cases',depth:2,up:'#collections'};
  if(k=='codex')return id?{kind:'codex-entry',depth:3,up:'#codex'}:{kind:'codex',depth:2,up:'#collections'};
  if(k=='lore')return {kind:'lore',depth:3,up:'#collections'};
  if(k=='acts')return {kind:'acts',depth:2,up:'#collections'};
  if(['weapons','armor','gear'].includes(k)||(k=='collections'&&id))return {kind:'col-'+(id||k),depth:2,up:'#collections'};
  return {kind:k,depth:1,up:'#home'};
}
function trackScreen(){
  const saved=history.state?.dkvTrail;
  if(saved){trail=saved;return}
  trail=trail?[...trail,[trackScreen.kind,trackScreen.depth]].slice(-60):[];
  try{history.replaceState({...history.state,dkvTrail:trail},'')}catch{}
}
function goBack(){
  const now=screenOf();
  if(!now.up){if(setdlg&&!setdlg.open)setdlg.showModal();return}
  trailGoingBack=true;
  for(let i=trail.length-1;i>=0;i--){
    const [kind,depth]=trail[i];
    if(kind!==now.kind&&depth<=now.depth){history.go(i-trail.length);return}
  }
  location.hash=now.up;
}
// 지금 화면에서 읽던 자리와 고른 것을 방문 기록에 적는다
function keepVisit(){
  if(currentVisit?.ready){
    const v=currentVisit;
    v.y=scrollY;
    v.header=document.body.classList.contains('hdr-off');
    v.panels=[...main.querySelectorAll('.rail,#l-list,#l-mid,.btl-rbody,.d2l-scroll,.d2l-list')].map(el=>[el.scrollLeft,el.scrollTop]);
    v.expanded=[...main.querySelectorAll('details')].map(el=>el.open);
    v.fields={};
    for(const el of main.querySelectorAll('#fq,#case-q,#col-q,.col-ctrl select'))v.fields[el.id]=el.value;
    v.filters=[];
    for(const selector of ['#case-types','.chips:not([id])','#c-era','#c-cat','#col-nav']){
      const buttons=[...main.querySelectorAll(selector+' button')];
      const index=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true');
      if(index>=0)v.filters.push([selector,index]);
    }
    // 가변 높이 카드와 본문은 화면 안에 있던 요소를 기준으로 재정렬한다.
    const anchor=document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('.bt-card,.read article>*,.ac,.btl-txt,.updates section,.bt-it,.emb-tile');
    v.path=null;
    if(v.y>0&&anchor&&main.contains(anchor)){
      v.offset=anchor.getBoundingClientRect().top;
      v.path=[];
      for(let el=anchor;el!==main;el=el.parentElement)v.path.unshift(Array.prototype.indexOf.call(el.parentElement.children,el));
    }
  }
}
function enterVisit(){
  keepVisit();
  let key=history.state?.dkvVisit;
  if(!key){
    key=Date.now()+'-'+(++visitNumber);
    try{history.replaceState({...history.state,dkvVisit:key},'')}catch{}
  }
  currentVisit=visits.get(key)||{};
  visits.delete(key);
  visits.set(key,currentVisit);
  if(visits.size>100)visits.delete(visits.keys().next().value);
  return currentVisit;
}
function restoreVisit(v,signal){
  if(!v.ready){v.ready=true;scrollTo(0,0);resetHeader(false);return}
  for(const [selector,index] of v.filters){
    const b=main.querySelectorAll(selector+' button')[index];
    if(b&&b.getAttribute('aria-pressed')!=='true')b.click();
  }
  for(const [id,value] of Object.entries(v.fields)){
    const el=document.getElementById(id);
    if(!el||el.value===value)continue;
    el.value=value;
    el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
  }
  main.querySelectorAll('details').forEach((el,i)=>{if(i<v.expanded.length)el.open=v.expanded[i]});
  main.querySelectorAll('.rail,#l-list,#l-mid,.btl-rbody,.d2l-scroll,.d2l-list').forEach((el,i)=>{
    if(v.panels[i])el.scrollTo(...v.panels[i]);
  });
  const anchor=v.path?.reduce((el,i)=>el?.children[i],main);
  const align=()=>{
    if(signal.aborted)return;
    const y=anchor?.isConnected?scrollY+anchor.getBoundingClientRect().top-v.offset:v.y;
    scrollTo(0,y);
    resetHeader(v.header);
  };
  align();
  // 지연 렌더링이 끝난 직후 한 번 더 맞추되, 직접 스크롤하면 즉시 양보한다.
  const startY=scrollY;
  requestAnimationFrame(()=>{if(scrollY===startY)align()});
}
async function route(){
  const[k,id,n,subId]=decodeURIComponent(location.hash.slice(1)).split('/');
  if(k=='main'){trackScreen();trackScreen.kind='main';trackScreen.depth=9;return}
  const visit=enterVisit();
  trackScreen();
  {const now=screenOf();trackScreen.kind=now.kind;trackScreen.depth=now.depth}
  const back=trailGoingBack;trailGoingBack=false;
  pageScope.abort();resetPhotos();pageScope=new AbortController();
  const {signal}=pageScope;
  clearInterval(heroTm);clearInterval(heroQTm);heroCtrl=null;line=null;
  main.onmouseover=main.onmouseout=main.onclick=null;
  try{if(dlg?.open)dlg.close();if(sdlg?.open)sdlg.close();if(setdlg?.open)setdlg.close()}catch{}
  const navKey=['weapons','armor','gear','lore','codex','cases','acts'].includes(k)?'collections':(k=='s'||!k?'home':k);
  $$('#top nav a').forEach(a=>a.hash=='#'+navKey?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  revealTab();
  try{await(k=='s'?read(id):(R[k||'home']||miss)(id,n,subId))}catch(e){if(signal.aborted)return;main.innerHTML='<div class="wrap empty"><p>기록을 불러오지 못했습니다. 연결을 확인하고 새로 고쳐 주세요.</p></div>';console.error(e)}
  if(signal.aborted)return;
  watchPhotos(main);
  main.classList.remove('view-in','view-back');
  if(finePtr()&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    void main.offsetWidth; // 다 그린 화면이 한 번 보였다가 다시 흐려지지 않게 같은 프레임에서 시작
    main.classList.add('view-in');
    if(back)main.classList.add('view-back');
  }
  const s=k=='s'&&STORY.find(s=>s.id==id);
  document.title=(s?s.t+' · ':k==='cases'?(CASES.find(x=>x.slug===id&&caseAvailable(x))?.title||'사건 기록')+' · ':k==='guide'?'이용 안내 · ':k==='updates'?'업데이트 로그 · ':'')+'데스티니 지식 컨텐츠 금고';
  restoreVisit(visit,signal);prog();syncFoot();swiper?.ready();
}
const prog=()=>{const a=$('.read article'),b=$('#bar');if(!a){if(b.style.transform!=='scaleX(0)')b.style.transform='scaleX(0)';return}const r=a.getBoundingClientRect();b.style.transform=`scaleX(${Math.min(1,Math.max(0,(innerHeight-r.top)/r.height))})`};
addEventListener('hashchange',route);
// 터치로 좌우로 밀어 탭 넘기기. 장이나 책을 읽는 화면에서는 읽던 자리를 잃지 않게 넘기지 않는다
const tabHrefs=()=>$$('#top .nav-tabs a').map(a=>a.getAttribute('href'));
// 옆 탭의 첫 화면을 그림으로만 만든다. 화면 함수를 #main 대신 빈 칸으로 돌려 HTML을 넘기는 순간 멈추므로 뒤따르는 동작은 붙지 않는다
async function sketchTab(href){
  const name=href.slice(1),box=document.createElement('main');
  if(name==='collections')box.innerHTML=await collectionsD2(true);
  else{
    const real=main,stop={};
    try{main={set innerHTML(v){stop.html=v;throw stop}};R[name]()}catch(e){if(e!==stop)throw e}finally{main=real}
    box.innerHTML=stop.html;
  }
  if(name==='home')firstHero(box);
  // 같은 id가 둘이 되면 화면 함수가 엉뚱한 것을 집는다
  box.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
  return box;
}
function settleTab(root){
  const slide=root.querySelector('.tlg-slide');
  if(slide&&root!==main)slide.scrollLeft=slide.lastElementChild.offsetLeft;
  root.querySelectorAll('img[data-lazy]').forEach(el=>{const r=el.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)resolvePhoto(el)});
  const hero=root===main&&root.querySelector('.home-hero');
  // 대문 그림이 다 떠오를 때까지
  if(hero)return new Promise(f=>hero.addEventListener('transitionend',f,{once:true}));
}
// 트랙패드로 밀 때 타임라인 위아래 구역인지. 터치는 .tlg-edge가 맡는다
const tlgEdge=e=>{
  const b=e&&$('#main .tlg-frame')?.getBoundingClientRect();
  return !!b&&(e.clientY<b.top+b.height*.17||e.clientY>b.bottom-b.height*.14);
};
swiper=tabSwipe({main,tabs:tabHrefs,at:()=>tabHrefs().indexOf(location.hash||'#home'),sketch:sketchTab,show:route,settle:settleTab,
  from:()=>$$('#top .nav-tabs a').findIndex(a=>a.hasAttribute('aria-current')),
  light(href){$$('#top .nav-tabs a').forEach(a=>a.hash===href?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));revealTab()},
  area:(el,e)=>main.contains(el)&&(!el.closest?.('.tlg-slide,.tlg-stage,.tlg-arr')||tlgEdge(e))});
// 메뉴나 본문의 탭 링크를 눌러도 같은 움직임으로 넘어간다. 마우스를 올리면 그 화면을 미리 그려 둔다
document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[href^="#"]');
  if(a&&!e.defaultPrevented&&!e.button&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&swiper.to(a.getAttribute('href')))e.preventDefault();
});
$('#top .nav-tabs').addEventListener('pointerover',e=>{const a=e.pointerType==='mouse'&&e.target.closest('a');if(a)swiper.warm(a.getAttribute('href'))});
lineSwiper=tabSwipe({main:()=>$('#main .tlg-stage>.tlg-track'),loop:false,tabs:()=>line?.tabs||[],at:()=>line?line.at():-1,
  sketch:i=>line.sketch(i),open:i=>line.go(+i),show:()=>line.show(),area:(el,e)=>!!line&&!!el.closest?.('#main .tlg-stage')&&!tlgEdge(e),
  lay(el){const stage=$('#main .tlg-stage');if(el.parentElement!==stage)stage?.append(el)}});
document.addEventListener('click',e=>{
  const art=e.target.closest('.cut-open');
  if(art){
    const image=art.querySelector('img'),viewer=document.createElement('dialog');
    resolvePhoto(image);
    viewer.className='cut-view';
    viewer.setAttribute('aria-label',image.alt);
    viewer.innerHTML=h`<button aria-label="닫기" autofocus>${framedPhoto(image.closest('.encounter-frame')?.getAttribute('style'),h`<img src="${image.src}" alt="${image.alt}">`)}<span>${image.alt}</span><b aria-hidden="true">×</b></button>`;
    document.body.append(viewer);
    viewer.onclick=()=>viewer.close();
    const close=()=>viewer.close(),scope=pageScope.signal;
    scope.addEventListener('abort',close,{once:true});
    viewer.onclose=()=>{scope.removeEventListener('abort',close);viewer.remove()};
    viewer.showModal();
    return;
  }
  const c=e.target.closest('[data-c]'),i=e.target.closest('[data-i]');
  if(c){entry(c.dataset.c);return}
  if(i){inspect(i.dataset.i).catch(console.error);return}
  const a=e.target.closest('a[href^="#"]');
  if(a&&!a.target&&!e.metaKey&&!e.ctrlKey){
    const h=a.getAttribute('href');
    if(h&&h!='#main'){
      e.preventDefault();
      if(location.hash==h)route();else location.hash=h;
      return;
    }
  }
  if(e.target.closest('.x')||e.target==dlg){try{dlg.close()}catch{}}
  else if(e.target==sdlg){try{sdlg.close()}catch{}}
  else if(e.target==setdlg){try{setdlg.close()}catch{}}
});
async function find(loose){
  const q=$('#q').value.trim().toLowerCase(),o=[];
  if(!q)return $('#res').innerHTML='';
  const has=typeof loose==='function'?seekHas(loose,true):s=>s&&s.toLowerCase().includes(q);
  STORY.filter(seen).forEach(s=>{if(has(s.t)||has(s.en)||has(s.x))o.push([has(s.t)?0:3,h`<a href="#s/${s.id}">${s.t}<small>이야기</small></a>`])});
  Object.entries(CODEX).forEach(([k,c])=>{if(has(k)||has(c.e))o.push([1,h`<a href="#codex" data-c="${k}">${k}<small>${c.c}</small></a>`])});
  CASES.filter(c=>caseAvailable(c)&&[c.name,c.title,c.weapon,c.body].some(has)).forEach(c=>o.push([has(c.name)||has(c.title)?0:3,h`<a href="#cases/${c.slug}">${c.title}<small>사건 기록 · ${c.name}</small></a>`]));
  let bad='';
  try{
    [...ACT1,...await load('acts')].filter(a=>has(a.n)||has(a.e)).slice(0,10).forEach(a=>o.push([1,h`<a href="#acts/${a.d1?0:isBG(a)?2:a.k=='공격전'?1:a.k=='레이드'?3:a.k=='던전'?4:5}">${a.n}<small>${a.d1?'데스티니 1 ':''}${a.k}</small></a>`]));
    (await load('books')).forEach((b,i)=>{if(has(b[0])||b[4].some(has))o.push([2,h`<a href="#lore/${i}">${b[0]}<small>지식 · ${b[1]}</small></a>`])});
    const gr=await load('grimoire').catch(()=>null);
    if(gr)gr.pages.forEach((p,i)=>{
      if(has(p[1])||has(p[2]))o.push([2,h`<a href="#lore/d1/${i}">${p[1]}<small>D1 그리모어 · ${p[2]}</small></a>`]);
      else{const ci=p[5].findIndex((t,j)=>has(t)||has(p[6][j]));if(ci>=0)o.push([2,h`<a href="#lore/d1/${i}/${ci}">${p[5][ci]}<small>D1 그리모어 · ${p[1]}</small></a>`])}
    });
    const sb=await load('subclasses').catch(()=>null);
    if(sb)sb.forEach((s,i)=>{if(has(s.n)||has(s.ck)||has(s.e))o.push([2,h`<a href="#lore/sub/${i}">${s.n}<small>하위직업 지식 · ${s.ck} ${s.e}</small></a>`])});
    const pn=await load('pantheon').catch(()=>null);
    if(pn)pn.forEach((b,i)=>{if(has(b.n)||has(b.en)||has(b.raid))o.push([2,h`<a href="#lore/pantheon/${i}">${b.n}<small>만신전 보스 보고서 · ${b.raid}</small></a>`])});
    const ce=await load('collectors').catch(()=>null);
    if(ce)ce.forEach((b,i)=>{if(has(b.t)||has(b.exp)||has(b.en))o.push([2,h`<a href="#lore/ce/${i}">${b.t}<small>컬렉터즈 로어 · ${b.exp}</small></a>`])});
    for(const[n,p,l]of[['weapons','w','무기'],['armor','a','방어구'],['gear','g','장비']])(await load(n)).filter(b=>has(b.n)).slice(0,12).forEach(b=>o.push([2,h`<a href="#${n}" data-i="${p+b.h}">${b.n}<small>${b.r} ${b.t||l}</small></a>`]))}catch{bad='활동·지식·장비 목록을 불러오지 못해 일부만 찾았습니다.'}
  if(q!=$('#q').value.trim().toLowerCase())return;
  // 적은 그대로 맞는 것이 없으면 초성으로 한 번 더 찾는다
  if(!o.length&&typeof loose!=='function'){const is=SEEK.loose(q);if(is)return find(is)}
  $('#res').innerHTML=put([bad&&h`<p>${bad}</p>`,o.length?o.sort((a,b)=>a[0]-b[0]).slice(0,40).map(x=>x[1]):h`<p>일치하는 기록이 없습니다. 더 짧은 낱말로 찾아보세요.</p>`]);
}
function delayedInput(fn){
  let timer;
  return e=>{
    clearTimeout(timer);
    timer=setTimeout(()=>{if(e.target.isConnected)fn(e)},120);
  };
}
$('#q').oninput=delayedInput(find);
$('#res').onclick=e=>{const a=e.target.closest('a');if(a){sdlg.close();if(a.dataset.c||a.dataset.i)e.preventDefault()}};
const ask=()=>{if(!sdlg.open){sdlg.showModal();$('#q').select()}};
$('#find')?.addEventListener('click',ask);
$('#top-set')?.addEventListener('click',()=>{if(setdlg&&!setdlg.open)setdlg.showModal()});
$('#inst-t').innerHTML=instTitle;$('#inst-n').innerHTML=instNote.replaceAll('.</span>','</span>');$('#inst-box').innerHTML=installHtml();
{const r=$('#move-row');r.innerHTML=movePan((t,n,b)=>`<div><b>${t}</b><small>${n}</small></div><div>${b}</div>`,'mv-go');r.hidden=!r.innerHTML}
setdlg?.addEventListener('click',e=>{if(e.target.closest('.x'))setdlg.close()});
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&sdlg.open&&!e.isComposing&&!dlg.open){e.preventDefault();sdlg.close();return}
  // 페이지 안의 검색 칸에서는 첫 Esc가 입력을 끝내고, 다음 Esc가 뒤로 간다
  if(e.key==='Escape'&&!e.defaultPrevented&&!e.isComposing&&e.target.matches?.('main input')){e.target.blur();return}
  if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target.isContentEditable||e.target.matches('input,select,textarea')||document.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){e.preventDefault();if(!e.repeat)goBack();return}
  const dir=e.code==='KeyA'||/^a$/i.test(e.key)?-1:e.code==='KeyD'||/^d$/i.test(e.key)?1:0;
  if(dir){e.preventDefault();if(!e.repeat)stepTab(dir);return}
  if(e.key=='/'){e.preventDefault();ask();return}
  if(dlg.open||sdlg.open||setdlg?.open)return;
  if(e.key=='ArrowLeft'||e.key=='ArrowRight'){
    const d=e.key=='ArrowRight'?1:-1;
    // 로어/그리모어 페이지 번호 버튼 이동
    const curLore=$('#l-nums button[aria-current="true"]');
    if(curLore){
      const btns=$$('#l-nums button'),i=btns.indexOf(curLore),ni=i+d;
      if(btns[ni]){e.preventDefault();btns[ni].click();return}
    }
    // 캠페인 이야기 앞/뒤 장 이동
    if(location.hash.startsWith('#s/')){
      const id=decodeURIComponent(location.hash.slice(3)),vis=STORY.filter(seen),i=vis.findIndex(s=>s.id==id),ni=i+d;
      if(i>=0&&vis[ni]){e.preventDefault();location.hash=`#s/${vis[ni].id}`;return}
    }
  }
});
const sp=$('#spoil');
sp.innerHTML=put([h`<option value="">전부 보기</option>`,STORY.map(s=>h`<option value="${s.id}">${s.t}까지</option>`)]);
sp.value=store.get('spoil')||'';sp.onchange=()=>{store.set('spoil',sp.value);route()};
let z=+store.get('z')||1;
const zoom=()=>{document.documentElement.style.setProperty('--z',z);const zv=$('#z-val');if(zv)zv.textContent=Math.round(z*100)+'%'};zoom();
$('.size').onclick=e=>{const b=e.target.closest('[data-z]');if(!b)return;const d=+b.dataset.z;z=d?Math.min(1.5,Math.max(.8,+(z+d*.1).toFixed(2))):1;store.set('z',z);zoom()};
let lh=+store.get('lh')||2;
const setLh=v=>{lh=v;document.documentElement.style.setProperty('--lh',lh);store.set('lh',lh);$$('#lh-ctl button').forEach(b=>b.ariaPressed=+b.dataset.lh==lh)};
setLh(lh);
$('#lh-ctl')?.addEventListener('click',e=>{const b=e.target.closest('[data-lh]');if(b)setLh(+b.dataset.lh)});

/* 상단 데스티니 2 전체 문양 무작위 자동 순환 배너 */
var embMine=null;
$('#top-find')?.addEventListener('click',ask);
(async()=>{
  const el=$('#emb'),bgEl=$('#emb-bg'),crEl=$('#emb-cr'),nmEl=$('#emb-nm');
  if(!el||!bgEl)return;
  let mine=null,order=[],idx=0,tm=null,auto=store.get('embAuto')!='0';
  const paint=([name,banner,crest,bg])=>{
    el.style.setProperty('--ebg',bg);
    bgEl.style.backgroundImage=`url('${A(B+banner)}')`;
    if(crEl)crEl.innerHTML=crest?`<img src="${A(B+crest)}" alt="" data-gone>`:'';
    if(nmEl)nmEl.textContent=name;
  };
  // 로그인하면 게임에서 장착한 문양을 먼저 걸고, 자동 순환은 설정대로 이어 간다
  embMine=e=>{
    if((e?.[1]||'')===(mine?.[1]||''))return;
    mine=e||null;
    if(mine)paint(mine);
    else if(order.length)show(idx);
    start();
  };
  const list=await load('emblems').catch(()=>[]);
  if(!list.length)return;
  order=[...list];
  for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  function syncBtn(){const b=$('#emb-tog');if(b){b.textContent=auto?'자동 순환 켜짐':'자동 순환 꺼짐';b.ariaPressed=auto}}
  function show(i){
    idx=(i+order.length)%order.length;
    paint(order[idx]);
  }
  function start(){clearInterval(tm);if(auto&&order.length)tm=setInterval(()=>!document.hidden&&!document.body.classList.contains('hdr-off')&&show(idx+1),10000)}
  $('#emb-tog')?.addEventListener('click',()=>{auto=!auto;store.set('embAuto',auto?'1':'0');syncBtn();start()});
  $('#emb-next')?.addEventListener('click',()=>{show(idx+1);start()});
  el.onmouseenter=()=>clearInterval(tm);
  el.onmouseleave=start;
  syncBtn();if(!mine)show(0);start();
})();
$('#hk-prev')?.addEventListener('click',()=>heroCtrl?.step(-1));
$('#hk-next')?.addEventListener('click',()=>heroCtrl?.step(1));
$('#hk-ord')?.addEventListener('click',()=>heroCtrl?.toggleOrd());
$('#hk-tog')?.addEventListener('click',()=>heroCtrl?.toggleAuto());
/* 인게임 '빛과 어둠의 대서사시' 타임라인 (2026-12-20 사용자 요청, 기존 chrono는 그대로 두고 화면만 교체) */
const TLG_PAGES=[
  {g:'빛과 어둠의 대서사시',n:[['d1','start',11],['tdb','dlc',26,'dn'],['ttk','hex',41,'up'],['how','dlc',56,'dn'],['roi','hex',71,'up']]},
  {g:'빛과 어둠의 대서사시',n:[['redwar','start',12],['coo','dlc',42,'dn'],['warmind','dlc',72,'dn']]},
  {g:'빛과 어둠의 대서사시',n:[['forsaken','hex',12,'up','sh'],['shadowkeep','hex',42,'dn','pt'],['beyond','hex',72,'up','sh']]},
  {g:'빛과 어둠의 대서사시',n:[['anniv30','dlc',11,'dn'],['witchqueen','hex',26,'up','sh'],['lightfall','hex',41,'dn','sh'],['itl','dlc',69,'dn'],['finalshape','hex',74,'up']]},
  {g:'운명의 서사',n:[['edge','hex',12,'dn'],['renegades','hex',46,'up'],['mot','end',80]]}
];
const TLG_SH={forsaken:'#6d6a2a',beyond:'#1e2a72',witchqueen:'#17664a',lightfall:'#6a2a4a'};
const TLG_SEA=new Set(['s5','s6','s7','s8','s9','s10','s11','s12','s13','s14','s15','s16','s17','s18','s19','s20','s21','s22','s23','ep1','ep2','ep3','s27','s28']);
const TLG_DLC={coo:'dlc-coo',warmind:'dlc-warmind',anniv30:'dlc-anniv30',itl:'dlc-itl'};
// 번지 매니페스트 공식 설명 (확장판: 캠페인 활동 정의, 시즌·에피소드: DestinySeasonDefinition). 없는 항목은 보관소 소개문
const TLG_DESC={"beyond": "빛의 저편으로 가서 유로파의 얼어붙은 국경지대에 숨겨진 어둠의 비밀을 밝혀내세요.", "shadowkeep": "달의 그림자로부터 새로운 악몽이 출현했습니다. 그리고 과거의 환각에 시달리던 에리스 몬이 돌아왔습니다. 악몽이 달을 벗어나 인류를 암흑기로 되돌리기 전에 에리스 몬과 힘을 합쳐서 그들을 처치하세요.", "forsaken": "무법의 개척지이자 부서진 자들의 고향인 리프로 돌아가십시오.\n\n살인자와 그 무리를 추적하고, 이 행성계의 하층민들과 연합하여, 옳지 않은 쪽에 서서 정의를 실현하십시오.", "witchqueen": "사바툰의 초현실적인 왕좌 세계로 침투하여 숨겨진 기억을 드러내고 거짓 그물망을 노출시키세요.", "anniv30": "쥴이 당신을 영원의 해안으로 초대합니다. 그곳에서 당신은 실력을 시험받고… 합당한 보상을 얻을 것입니다. 게임 업계의 전설적인 유산에 헌정하는 새로운 콘텐츠와 함께 번지의 30주년을 함께 축하해 주세요.", "lightfall": "목격자가 나타나 도시와 여행자, 태양계 전체를 위협합니다. 목격자는 새로운 신봉자, 칼루스 황제의 도움을 받아, 세계에 두 번째 붕괴를 불러오려 합니다.\n\n칼루스 황제를 태양계 끝까지 추격하세요. 구름 질주자의 방식을 배우고, 새로운 어둠의 힘인 초월을 휘둘러 칼루스의 통치에 종말을 가져오세요.", "finalshape": "최후의 형체가 다가옵니다. 목격자의 뒤틀린 설계에 맞추어 현실이 악몽처럼 경화된 형체입니다.\n\n여행자의 중심부로 향하는 위험한 여정에 착수하고, 선봉대를 결집하여, 빛과 어둠의 전쟁을 끝내세요.", "edge": "뭔가가 우리를 부르고 있습니다. 태양계 가장자리에 위치한 행성에서 도착한 메시지가 선봉대를 이끕니다. 그 초대의 출처를 추적하고, 우리의 미래를 재정의할 진실을 밝혀내세요.", "renegades": "범죄의 세계에 뛰어들어 악의 제국을 물리치세요. 무법지대로 나아가 태양계의 새로운 드레젠에 관한 비밀을 밝혀보세요. 전투력과 크레딧, 평판을 쌓아가세요.", "s4": "새 시즌이 열렸습니다! 뒤엉킨 해안을 탐험하고, 사망한 전설을 대신해 복수하고, 갬빗에서 악당으로 활약해보세요.", "s5": "새로운 시즌이 시작되었습니다! 과거의 영광을 다시 찾고 아름다운 새 파괴 도구를 획득하세요.", "s6": "새로운 시즌이 시작되었습니다! 어떤 수호자가 되고 싶은지 선택할 시간입니다. 앞으로의 여정을 위해 결단을 내리세요.", "s7": "새로운 시즌이 시작됐습니다! 강대한 칼루스 황제로부터 선물을 받으세요. 행성계 전역에서 잃어버린 보물을 찾으세요.", "s8": "…순환합니다. 고대의 적이 옛 전장을 더럽히려 돌아옵니다. 시간은 원을 그리며…", "s9": "수성에서 시간의 가닥을 다시 엮고 희망의 불씨를 피우세요.", "s10": "전능자가 최후의 도시로 돌진해 오고 있습니다. 각계각층의 수호자들은 기갑단 태양 파괴자에 대항하고 오랜 경쟁자들과 새로운 유대관계를 형성하기 위해 힘을 모아 연합해야 합니다.", "s11": "전능자가 최후의 도시로 돌진해 오고 있습니다. 이 위기를 극복하기 위해서는 다른 동맹들과 힘을 합쳐 태양계에 마지막 남은 기갑단의 흔적을 전멸시켜야 합니다.", "s12": "피라미드로 인해 행성계가 혼돈에 빠진 지금, 수호자들은 예상 밖의 동지와 손을 잡고 시부 아라스의 무시무시한 세력을 쫓으며 군체 신의 정체 모를 비밀석탑 망을 해체해야만 합니다.", "s13": "카이아틀 여제의 세력과 싸우고 기갑단의 용사를 상대로 자신의 힘을 증명하세요.", "s14": "최후의 도시가 끝없는 밤에 잠식되었습니다. 신성한 융합자인 미스락스의 도움을 받아 벡스 네트워크를 해킹해야 합니다.", "s15": "숨어있던 사바툰이 모습을 드러내면서 밝혀진 끔찍한 사실에 선봉대는 충격에 휩싸입니다. 시부 아라스가 자매인 사바툰을 바짝 뒤쫓아 오자, 그녀는 벌레로부터 자신을 해방시켜 주면 어둠에 대한 진실을 알려 주겠다고 제안합니다.", "s16": "사바툰의 빛의 군체가 수호자의 힘의 근원을 위협하자, 선봉대와 카이아틀 여제의 위태로운 연합이 인류의 생존을 지탱하는 마지막 디딤돌이 됩니다. 빛을 억제하는 기술이 도입된 창을 들고, 수호자는 살라딘 경과 카이아틀이 가장 신뢰하는 사이온과 힘을 합쳐 빛의 군체 정신에 감춰진 비밀을 찾아내고 적의 끔찍한 계획을 막아내야 합니다.", "s17": "추방된 기갑단 황제 칼루스의 감옥 함선이 돌아왔습니다. 그 함선의 귀환이 끝의 시작을 알리고, 한때 잠들었던 달의 피라미드가 다시 꿈틀거리며 깨어납니다. 에리스 몬의 주술의 도움을 받아, 수호자는 카이아틀 여제와 자발라 사령관, 까마귀와 함께 리바이어던과 달의 피라미드의 수수께끼를 풀어내고 너무 늦기 전에 칼루스를 막아야 합니다.", "s18": "구원의 가문의 켈 에라미스가 유로파의 얼음 감옥에서 빠져나왔습니다. 에라미스가 엘릭스니 전설의 옛 해적 군주들을 집결시킵니다. 수호자는 자신의 선원을 모아 강력한 어둠의 성물이 에라미스의 손에 떨어지기 전에 되찾아야 합니다.", "s19": "아나 브레이와 오시리스를 도와 전쟁지능 라스푸틴을 복원할 방법을 찾아 태양계의 적을 물리치세요.", "s20": "목격자의 공격 이후 선봉대는 가까운 아군들을 소집합니다. 수호자는 각성자의 정의로운 힘을 마스터하여 그림자 군단의 침략을 막고, 여왕 근위병으로서의 면모를 보여주어야 합니다.", "s21": "타이탄의 메탄 바다 깊은 수심으로 잠수하여 잃어버린 기술과 지식을 찾으세요.", "s22": "사바툰의 고스트인 임마루가 선봉대에게 접근하여 엄청난 거래를 제안합니다. 마녀 여왕이 목격자를 추적하는 데 필요한 정보를 가지고 있으니, 먼저 그녀의 여동생 시부 아라스와 싸워주면 정보를 주겠다는 것입니다. \n\n신비로운 의식의 힘으로 수호자들은 에리스 몬을 위한 공물을 모아 그녀가 군체 거짓의 신과 맺은 위험한 조약을 이행할 수 있도록 도와야 합니다.", "s23": "꿈의 도시로 돌아가 마라 여왕이 마지막 소원을 빌 수 있도록 도우세요.", "coo": "새 시즌이 열렸습니다! 무한의 숲을 탐험하여 오시리스의 비밀을 밝히고 수성에서 새로운 도전을 해 보세요.", "warmind": "새 시즌이 열렸습니다! 과거의 성물을 찾아 라스푸틴과 얼어붙은 화성 지면 아래에 있는 잊혀진 것들의 비밀을 알아내십시오.", "ep1": "최후의 형체 사건의 여파로 행성계 전체가 혼란에 빠진 가운데, 정체불명의 물체가 네소스로 추락했습니다. \n\n수호자들은 신비로운 네소스의 핵으로 깊이 들어가, 새롭게 등장한 놀랍고 무서운 힘을 휘두르는 위협에 맞서 싸워야 합니다.", "ep2": "엘릭스니의 상황이 좋지 않습니다. 빛의 가문 지도자 미스락스가 초인과적 저주에 걸려 서서히 타락하고 있으며, 새로운 망령 경멸자의 등장으로 태양계가 또다시 위협받고 있습니다.\n \n아이도의 도움을 받아 수호자들은 부활한 경멸자들과 맞서 싸우고, 미스락스 영혼의 운명을 걸고 형이상학적인 전투에도 맞서 싸워야 합니다.", "ep3": "드레드노트가 돌아옵니다. 강력한 굴복자들이 행성계를 압도하며 위협합니다.\n\n격렬한 공격에서 살아남기 위해, 수호자들은 굴복자 힘의 비밀을 알아내어 이를 이용해야 합니다.", "s27": "선봉대가 태양계의 끝에서 우주의 비밀을 파헤치는 동안, 도시 방어군은 가까운 곳에서 잃어버린 영토를 되찾기 위해 치열하게 싸우고 있습니다.", "mot": "수호자의 신조, 수호자, 그리고 인류의 끈기에 보내는 찬사입니다.", "redwar": "인류 최후의 안전한 도시가 압도적인 침략군에게 함락당했습니다. 무자비한 붉은 군단의 사령관 도미누스 가울은 이 도시의 수호자의 힘을 빼앗았고, 생존자들은 도망칠 수밖에 없었습니다. 수수께끼에 싸인 태양계의 미개척 행성들을 탐험하며, 파괴적인 무기와 강력한 방어구를 획득하세요."};
// 공식 설명이 없는 항목의 연표 소개문
// 연표와 캠페인 대문, 첫 화면 카드의 한 줄 문구. 마녀 여왕부터 저항자까지 다섯 항목은 게임 화면 원문, 나머지는 보관소 작성.
const TLG_TAG={
  "d1": "전설이 되세요.",
  "tdb": "크로타의 부활을 막으세요.",
  "how": "늑대의 켈을 사냥하세요.",
  "ttk": "굴복자의 왕에게 맞서세요.",
  "roi": "강철 군주의 유산을 이으세요.",
  "redwar": "최후의 도시를 탈환하세요.",
  "coo": "무한의 숲에서 오시리스를 찾으세요.",
  "warmind": "전쟁지능을 깨우세요.",
  "forsaken": "케이드의 죽음에 복수하세요.",
  "shadowkeep": "악몽에 맞서세요.",
  "beyond": "어둠을 휘두르세요.",
  "anniv30": "영원의 도전에 응하세요.",
  "witchqueen": "빛을 되찾으세요.",
  "lightfall": "대재앙을 막으세요.",
  "finalshape": "망각을 마주하세요.",
  "itl": "최후의 도시를 지키세요.",
  "edge": "우리를 부르는 미지의 세계",
  "renegades": "외곽 궤도가 부상합니다…",
  "mot": "당신의 전설을 기리세요."
};
const tlgSpace=t=>t.replace(/\s+/g,'\u2003').split('').join(' ');
function chronoD2(){
  const byId=Object.fromEntries(STORY.map(s=>[s.id,s]));
  const pages=TLG_PAGES.map(p=>({...p,n:p.n.filter(([id])=>byId[id]&&seen(byId[id]))})).filter(p=>p.n.length);
  if(!pages.length){main.innerHTML='<div class="wrap empty"><p>아직 열람할 수 있는 기록이 없습니다.</p></div>';return}
  const total=pages.length,visit=currentVisit,cur=STORY.filter(s=>!s.p&&seen(s)).at(-1)?.id;
  let pg=Math.min(visit.tlgPage??total-1,total-1);
  const canMove=step=>pg+step>=0&&pg+step<total;
  // 폰과 세로로 든 태블릿: PC와 같은 쪽을 옆으로 이어 붙이고 좌우로 밀어서 본다
  const slideMq=matchMedia('(max-width:860px),(pointer:coarse) and (orientation:portrait),(pointer:coarse) and (max-height:500px)');
  const move=step=>{if(!canMove(step)||!step)return;if(slideMq.matches)return slideTo(pg+step,true);if(Math.abs(step)===1?lineSwiper?.turn(step):lineSwiper?.to(String(pg+step)))return;pg+=step;visit.tlgPage=pg;draw()};
  const bgOf=P=>P.n.find(n=>n[1]!='dlc')?.[0]||P.n[0][0];
  // 옆 쪽 배경을 미리 받아 두어 넘길 때 비지 않게 한다
  const warm=()=>[pg-1,pg+1].forEach(i=>{if(pages[i])new Image().src=dimPic(bgOf(pages[i]))});
  // 타임라인 위아래 구역. 여기서 밀면 타임라인이 아니라 탭이 넘어간다
  const edges=new Raw('<i class="tlg-edge t"></i><i class="tlg-edge b"></i>');
  const arrows=()=>h`<button class="tlg-arr l" id="tlg-prev" ${pg<=0?new Raw('disabled'):''} aria-label="이전 페이지">◀</button>
          <button class="tlg-arr r" id="tlg-next" ${pg>=total-1?new Raw('disabled'):''} aria-label="다음 페이지">▶</button>`;
  // 타임라인이 움직여도 제자리에 있는 것들(제목, 배경, 화살표, 아래 막대)을 지금 쪽에 맞춘다
  function markPage(){
    $('#tlg .tlg-hd').textContent=tlgSpace(pages[pg].g);
    // 배경은 다 받은 뒤에 바꾼다. 받는 동안 비어 번쩍이지 않게 한다
    const at=pg,box=$('#tlg'),url=dimPic(bgOf(pages[pg])),pic=new Image();
    pic.src=url;
    pic.decode().catch(()=>{}).then(()=>{if(pg===at)box.style.setProperty('--tlbg',`url('${url}')`)});
    $('#tlg-prev').disabled=pg<=0;$('#tlg-next').disabled=pg>=total-1;
    $$('#tlg .tlg-dots button').forEach((b,n)=>b.setAttribute('aria-current',n==pg));
    warm();
  }
  function slideTo(i,smooth){
    const tr=$('#tlg .tlg-slide'),p=tr?.children[i];if(!p)return;
    tr.scrollTo({left:p.offsetLeft,behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
  }
  function drawSlide(){
    main.innerHTML=h`<div class="tlg slide" id="tlg" style="--tlbg:url('${dimPic(bgOf(pages[pg]))}')">
      <div class="tlg-frame">
        <h1 class="tlg-hd">${tlgSpace(pages[pg].g)}</h1>
        <div class="tlg-slide" tabindex="0" aria-label="연표. 좌우로 밀어서 봅니다">${pages.map((P,i)=>h`<div class="tlg-page">
          <div class="tlg-track"><i class="tlg-axis"></i>${P.n.map(node)}</div>
        </div>`)}</div>
        ${arrows()}${edges}
        <div class="tlg-dots">${pages.map((_,i)=>h`<button data-pg="${i}" aria-current="${i==pg}" aria-label="${i+1}페이지"></button>`)}</div>
      </div></div>`;
    const tr=$('#tlg .tlg-slide');
    $$('#tlg button[data-pg]').forEach(b=>b.onclick=()=>slideTo(+b.dataset.pg,true));
    $('#tlg-prev').onclick=()=>move(-1);$('#tlg-next').onclick=()=>move(1);
    warm();
    if(visit.tlgAt!=null)tr.scrollLeft=visit.tlgAt*tr.scrollWidth;else slideTo(pg);
    // 상단 바 높이나 화면 방향이 바뀌어 쪽 너비가 달라지면 보던 자리를 다시 맞춘다
    let wide=tr.scrollWidth;
    new ResizeObserver(()=>{wide=tr.scrollWidth;tr.scrollLeft=(visit.tlgAt??pg/total)*wide}).observe(tr.firstElementChild);
    tr.addEventListener('scroll',()=>{
      if(tr.scrollWidth!==wide)return;
      visit.tlgAt=tr.scrollLeft/tr.scrollWidth;
      const mid=tr.scrollLeft+tr.clientWidth/2,i=Math.min(total-1,Math.floor(mid/(tr.scrollWidth/total)));
      if(i==pg)return;
      pg=visit.tlgPage=i;markPage();
    },{passive:true});
  }
  const ico=id=>A(tlIco(id));
  const seas=id=>STORY.filter(s=>s.p==id&&seen(s)&&!TLG_DLC[s.id]);
  const glyph=s=>TLG_SEA.has(s.id)?h`<img src="${A(`img/tl/sea/${s.id}.png`)}" alt="">`:h`<i class="tlg-gdot"></i>`;
  const node=([id,kind,x,dir,axis])=>{
    const s=byId[id],isCur=id==cur,lnk=`#s/${id}`;
    if(kind=='start'||kind=='end')return h`<div class="tlg-n tlg-${kind}" style="--x:${x}%;--xn:${x}"><a class="tlg-orb" href="${lnk}" data-bg="${id}" title="${s.t}"><img src="${ico(id)}" alt=""></a><a class="tlg-orbl" href="${lnk}" data-bg="${id}">${isCur?h`<em>최신 기록</em>`:''}${s.t}<span class="tlg-nd">${TLG_TAG[id]}</span></a></div>`;
    if(kind=='dlc')return h`<div class="tlg-n tlg-dlc ${dir}" style="--x:${x}%;--xn:${x}"><i class="tlg-stem"></i><i class="tlg-pt"></i><a class="tlg-dia" href="${lnk}" data-bg="${id}" title="${s.t}"><span><img src="${TLG_DLC[id]?A(`img/tl/sea/${TLG_DLC[id]}.png`):ico(id)}" alt=""></span></a><a class="tlg-dial" href="${lnk}" data-bg="${id}">${s.t}<span class="tlg-nd">${TLG_TAG[id]}</span></a></div>`;
    const ss=seas(id);
    return h`<div class="tlg-n tlg-hex ${dir}" style="--x:${x}%;--xn:${x}">
      <i class="tlg-stem"></i>${axis=='sh'?h`<a class="tlg-sh" href="${lnk}" data-bg="${id}" style="--shc:${TLG_SH[id]}"><img src="${ico(id)}" alt=""></a>`:axis=='pt'?h`<a class="tlg-ptn" href="${lnk}" data-bg="${id}"><img src="${ico(id)}" alt=""></a>`:h`<i class="tlg-pt"></i>`}
      <div class="tlg-box">
        <a class="tlg-hx" href="${lnk}" data-bg="${id}" title="${s.t}"><span class="tlg-hx1"><span class="tlg-hx2"><img src="${ico(id)}" alt=""></span></span></a>
        <div class="tlg-tx">
          ${isCur?h`<small class="tlg-cur">현재 확장판</small>`:''}
          <a class="tlg-tt" href="${lnk}" data-bg="${id}">${tlgSpace(s.t)}</a>
          <p>${TLG_TAG[id]}</p>
          ${ss.length?h`<div class="tlg-sea">${ss.map((x,i)=>h`${i?new Raw('<i class="tlg-dash"></i>'):''}<a href="#s/${x.id}" data-bg="${x.id}" title="${x.t}" aria-label="${x.t}">${glyph(x)}</a>`)}</div>`:''}
        </div>
      </div></div>`;
  };
  const draw=()=>{
    if(slideMq.matches){line=null;return drawSlide()}
    visit.tlgAt=null;
    const P=pages[pg],bg=bgOf(P);
    main.innerHTML=h`<div class="tlg" id="tlg" style="--tlbg:url('${dimPic(bg)}')">
      <div class="tlg-frame">
        <h1 class="tlg-hd">${tlgSpace(P.g)}</h1>
        <div class="tlg-stage">
          <i class="tlg-axis"></i>
          <div class="tlg-track">${P.n.map(node)}</div>
          ${arrows()}
        </div>${edges}
        <div class="tlg-dots">${pages.map((_,i)=>h`<button data-pg="${i}" aria-current="${i==pg}" aria-label="${i+1}페이지"></button>`)}</div>
        <div class="tlg-pop" id="tlg-pop" aria-hidden="true"></div>
      </div></div>`;
    $('#tlg-prev')?.addEventListener('click',()=>move(-1));
    $('#tlg-next')?.addEventListener('click',()=>move(1));
    $$('.tlg-dots button').forEach(b=>b.onclick=()=>move(+b.dataset.pg-pg));
    line={tabs:pages.map((_,i)=>String(i)),at:()=>pg,go(i){pg=visit.tlgPage=i},sketch(i){
      const box=document.createElement('div');
      box.innerHTML=h`<div class="tlg-track">${pages[i].n.map(node)}</div>`;
      return box;
    },show(){
      $('#main .tlg-stage>.tlg-track').innerHTML=h`${pages[pg].n.map(node)}`;
      markPage();hover();lineSwiper.ready();
    }};
    hover();warm();lineSwiper?.ready();
  };
  function hover(){
    $$('#tlg [data-bg]').forEach(a=>a.onmouseenter=()=>$('#tlg')?.style.setProperty('--tlbg',`url('${dimPic(a.dataset.bg)}')`));
    const pop=$('#tlg-pop'),fr=$('#tlg .tlg-frame');
    const hide=()=>pop.classList.remove('on');
    $$('#tlg [data-bg]').forEach(el=>{
      el.addEventListener('mouseenter',()=>{
        if(!finePtr())return;
        const s=byId[el.dataset.bg];if(!s)return;
        pop.style.setProperty('--pc',TLG_SH[s.id]||'#0f4d50');
        pop.innerHTML=h`<div class="tlg-ph">${s.t}</div><img src="${A(`img/${s.id}.jpg`)}"${setAttr(`img/${s.id}.jpg`,'card')} alt=""><div class="tlg-pb"><p>${TLG_DESC[s.id]||s.s}</p></div><div class="tlg-pf">${isD1Story(s)?'데스티니 1':'데스티니 2'} · ${s.d.slice(0,4)} · 클릭하여 이야기 읽기</div>`;
        const r=el.getBoundingClientRect(),f=fr.getBoundingClientRect(),pw=pop.offsetWidth||380,ph=pop.offsetHeight||300;
        const rx=r.right-f.left+16,lx=r.left-f.left-pw-16;
        const x=rx+pw<=f.width-8?rx:Math.max(8,lx);
        const y=Math.max(8,Math.min(r.top-f.top+r.height/2-ph/2,f.height-ph-8-($('#foot')?.offsetHeight||0)));
        pop.style.left=x+'px';pop.style.top=y+'px';pop.style.bottom='';
        pop.classList.add('on');
      });
      el.addEventListener('mouseleave',hide);
    });
  }
  // 먼저 그린다. 탭을 밀 때 쓰는 미리보기는 여기서 멈춰 아래 동작을 붙이지 않는다
  draw();
  timelineInput(main,pageScope.signal,step=>!slideMq.matches&&canMove(step),move,false);
  slideMq.addEventListener('change',()=>{if($('#tlg')){visit.tlgAt=null;draw()}},{signal:pageScope.signal});
  // 화면의 ‹ › 표시대로 방향키로도 쪽을 넘김
  addEventListener('keydown',e=>{if(!$('#tlg')||e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.('input,select,textarea')||document.querySelector('dialog[open]'))return;
    const d=e.key=='ArrowRight'?1:e.key=='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();move(d)},{signal:pageScope.signal});
}
R.chrono=chronoD2;

/* 인게임 수집품 화면 (아이템 3x2 + 최근 발견 + 기록 + 문양), 상세 화면은 기존 collections 그대로 */
// sketch: 탭을 밀 때 미리 보일 HTML만 돌려준다
async function collectionsD2(sketch){
  const at=location.hash,scope=pageScope.signal;
  if(!sketch)main.innerHTML='<div class="wrap empty"><p>수집품 데이터를 불러오고 있습니다.</p></div>';
  const [W,AR,G,EMB,BD,CN]=await Promise.all([load('weapons'),load('armor'),load('gear'),load('emblems').catch(()=>[]),load('badges').catch(()=>[]),load('colnodes').catch(()=>null)]);
  const own=await ownIndex(),UI=own&&await load('colui').catch(()=>null);
  if(!sketch&&(location.hash!=at||scope.aborted))return;
  const ARTS=Object.entries(CODEX).filter(([,v])=>v.c=='시즌 유물');
  const EX=[W,AR,G].reduce((n,L)=>n+L.filter(x=>x.r=='경이').length,0);
  const cards=[['exotic','경이',EX],['weapons','무기',W.length],['armor','방어구',AR.length],['artifacts','시즌 유물',ARTS.length],['equipment','장비',G.length],['flair','문양',EMB.length]];
  const total=W.length+AR.length+G.length+ARTS.length+EMB.length;
  // 인게임과 같은 '수록 / 전체' 표기: 전체 = 번지 매니페스트 수집품 노드의 아이템 수, 수록 = 그중 보관소에 있는 것
  const HS=new Set([...W,...AR,...G].map(x=>x.h)),NS=new Set([...W,...AR,...G].map(x=>x.n).concat(EMB.map(e=>e[0]),ARTS.map(([k])=>k)));
  const cov=id=>{const c=CN?.[id];if(!c)return null;let g=0;c.h.forEach((x,i)=>{if(HS.has(x)||NS.has(c.n[i]))g++});return [g,c.h.length]};
  const CV=Object.fromEntries(cards.map(([id])=>[id,cov(id)]));
  const sumG=Object.values(CV).reduce((n,v)=>n+(v?v[0]:0),0),sumT=Object.values(CV).reduce((n,v)=>n+(v?v[1]:0),0);
  const ct=(id,n)=>h`<b>${n.toLocaleString()}</b><i>&thinsp;/&thinsp;${n.toLocaleString()}</i>`;
  const recs=[['#lore','지식','img/witchqueen.jpg'],['#codex','백과','img/finalshape.jpg'],['#cases','사건 기록','img/ttk.jpg'],['#acts','활동','img/lightfall.jpg']];
  const sp=t=>t.split('').join(' ');
  // 번지 로그인 중이면 계정이 소지한 수 / 전체
  const OC=UI?Object.fromEntries(cards.map(([id])=>[id,own.count(colItems(UI[id]))])):null,sumO=OC&&Object.values(OC).reduce((a,v)=>[a[0]+v[0],a[1]+v[1]],[0,0]);
  const classDone=its=>own.count(its.map(x=>x[2])),badgeDone=b=>!own||b.c.some(([,its])=>{const [g,n]=classDone(its);return n&&g>=n});
  const visit=sketch?{}:currentVisit;let bp=visit.badgePage??0;
  const per=9,tot=Math.max(1,Math.ceil(BD.length/per));
  const badgeCells=()=>h`${BD.slice(bp*per,(bp+1)*per).map(b=>h`<a class="clg-bc${badgeDone(b)?'':' no-own'}" href="#collections/badge/${b.h}" data-b="${b.h}" aria-label="${b.n}"><img src="${window.ASSET||!/^img\/badge\/\d/.test(b.a)?A(b.a):b.a.replace('img/','img/w640/')+'.webp'}" alt="" loading="lazy"></a>`)}`;
  const badgeDots=()=>h`${Array.from({length:tot},(_,i)=>h`<i class="${i==bp?'on':''}"></i>`)}`;
  const page=h`<div class="clg"><div class="clg-in">
    <section class="clg-l">
      <h2 class="clg-bar">${sp('아이템')} &nbsp;–&nbsp; ${sp(sumO?sumO.join('/'):total+'/'+total)}</h2>
      <div class="clg-grid">${cards.map(([id,ko,n])=>h`<a class="clg-card" href="#collections/${id}"><span class="clg-ic"><img class="col-em" src="${A(`img/col/${id}-ig.png`)}" alt="" aria-hidden="true"></span><span class="clg-nm">${ko}</span><span class="clg-ct">${OC?h`<b>${OC[id][0].toLocaleString()}</b><i>&thinsp;/&thinsp;${OC[id][1].toLocaleString()}</i>`:ct(id,n)}</span></a>`)}</div>
    </section>
    <section class="clg-r">
      <h2 class="clg-bar">${sp('기록')}</h2>
      <div class="clg-recs">${recs.map(([href,ko,img])=>h`<a class="clg-rc" href="${href}" style="--rcbg:url('${bigPic(img)}')"><span>${ko}</span></a>`)}</div>
      <h2 class="clg-bar">${sp('배지')} &nbsp;–&nbsp; ${sp(own?BD.filter(badgeDone).length+'/'+BD.length:String(BD.length))}</h2>
      <div class="clg-bdg"><button class="clg-pg" id="bdg-p" aria-label="이전 배지">◀</button><div class="clg-bg" id="bdg-g">${badgeCells()}</div><button class="clg-pg" id="bdg-n" aria-label="다음 배지">▶</button></div>
      <div class="clg-rdots" id="bdg-d">${badgeDots()}</div>
    </section>
  </div><div class="clg-tip" id="bdg-tip" aria-hidden="true"></div></div>`;
  if(sketch)return page;
  main.innerHTML=page;
  const tip=$('#bdg-tip');
  document.body.append(tip);
  scope.addEventListener('abort',()=>tip.remove(),{once:true});
  const drawB=()=>{
    $('#bdg-g').innerHTML=badgeCells();
    $('#bdg-d').innerHTML=badgeDots();
    $$('#bdg-g [data-b]').forEach(el=>{
      el.onmouseenter=()=>{
        if(!finePtr())return;
        const b=BD.find(x=>x.h==el.dataset.b);if(!b)return;
        tip.innerHTML=h`<div class="clg-th"><b>${b.n}</b><small>배지</small></div><p>${b.d}</p><div class="clg-tb"><p>이 배지를 완료하려면 하나의 수호자 직업에 대한 모든 아이템을 발견해야 합니다.</p><h4>배지 구성</h4>${b.c.map(([cn,items])=>h`<div class="clg-trow"><img src="${A(`img/badge/cls-${CLS_EN[cn]||'hunter'}.png`)}" alt=""><span>${cn}</span><em>${own?classDone(items).join(' / '):items.length+'개'}</em></div>`)}</div><div class="clg-tf">클릭하여 콘텐츠 보기</div>`;
        placeCollectionPreview(tip,el);
        tip.classList.add('on');
      };
      el.onmouseleave=()=>tip.classList.remove('on');
    });
  };
  const go=d=>{bp=(bp+d+tot)%tot;visit.badgePage=bp;tip.classList.remove('on');drawB()};
  $('#bdg-p').onclick=()=>go(-1);$('#bdg-n').onclick=()=>go(1);
  drawB();
}
const CLS_EN={'헌터':'hunter','타이탄':'titan','워록':'warlock'};
// 재발행 방어구와 장식도 수집품의 원래 아이템 해시로 조회한다.
function collectionIndex(weapons,armor,gear,extra){
  const items=new Map(),keys=new Map();
  const add=(prefix,hash,item)=>{
    const key=prefix+hash;
    items.set(key,[prefix,item]);
    keys.set(+hash,key);
  };
  for(const [prefix,list] of [['w',weapons],['a',armor],['g',gear]]){
    for(const item of list)add(prefix,item.h,item);
  }
  for(const hash in extra)add('o',hash,extra[hash]);
  return {items,keys};
}
async function badgeD2(hash){
  const at=location.hash,scope=pageScope.signal;
  main.innerHTML='<div class="wrap empty"><p>배지를 불러오고 있습니다.</p></div>';
  const [BD,W,AR,G,PK,extra]=await Promise.all([load('badges'),load('weapons'),load('armor'),load('gear'),load('perks').catch(()=>[]),extraItems()]);
  const own=await ownIndex();
  if(location.hash!=at||scope.aborted)return;
  const b=BD.find(x=>x.h==hash);
  if(!b){main.innerHTML='<div class="wrap empty"><p>배지를 찾지 못했습니다.</p></div>';return}
  const {items,keys}=collectionIndex(W,AR,G,extra);
  const key=hh=>keys.get(hh);
  const ord=['헌터','타이탄','워록'],C=[...b.c].sort((x,y)=>ord.indexOf(x[0])-ord.indexOf(y[0]));
  let ci=0;
  main.innerHTML=h`<div class="bdv"><div class="bdv-in">
    <aside class="bdv-l">
      <a class="bdv-back" href="#collections">← 수집품</a>
      <img class="bdv-art" src="${A(b.a)}" alt="">
      <h1>${b.n}</h1><p>${b.d}</p>
      <div class="bdv-prog"><small>배지 구성</small>${C.map(([cn,items])=>h`<div class="bdv-row"><img src="${A(`img/badge/cls-${CLS_EN[cn]||'hunter'}.png`)}" alt=""><span>${cn}</span><em>${own?own.count(items.map(x=>x[2])).join(' / '):items.length+'개'}</em></div>`)}</div>
    </aside>
    <section class="bdv-r">
      <div class="bdv-cls">${C.map(([cn],i)=>h`<button data-ci="${i}" aria-pressed="${i==0}" title="${cn}" aria-label="${cn}"><img src="${A(`img/badge/cls-${CLS_EN[cn]||'hunter'}.png`)}" alt=""></button>`)}</div>
      <div class="bdv-grid" id="bdv-g"></div>
    </section>
  </div></div>`;
  const draw=()=>{
    $('#bdv-g').innerHTML=h`${C[ci][1].map(([n,ic,hh,tier,wm])=>{const k=key(hh),no=own?.has(hh)===false?' no-own':'';return k?h`<button class="bdv-it${no}" data-i="${k}"><span class="bdv-ic">${pic(ic)}${pic(wm,'wm')}</span><b>${n}</b></button>`:h`<div class="bdv-it${no}" data-tn="${n}" data-tt="${tier||''}"><span class="bdv-ic">${pic(ic)}${pic(wm,'wm')}</span><b>${n}</b></div>`})}`;
    $$('.bdv-cls button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.ci==ci));
  };
  $$('.bdv-cls button').forEach(x=>x.onclick=()=>{ci=+x.dataset.ci;draw()});
  draw();
  // 배지 안 아이템 호버 미리보기 (수집품과 같은 창)
  igTip(items,PK,'.bdv');
}
{const _col=R.collections;R.collections=(tab,n)=>tab=="badge"?badgeD2(n):tab?_col(tab):collectionsD2();}

// ===== 인게임 목록 화면 (수집품 하위·지식·백과 공용, 2026-12-21) =====
// spec: {t 제목, ic 제목 문양, back 닫기 주소, key 상태 키, tabs:[{n,ic,l:[{n, i:[{n,img,wm,attr,href}], s:[[세트이름,[아이템...]]]}]}]}
function igList(spec){
  const visit=currentVisit,st=visit[spec.key]||(visit[spec.key]={t:0,l:0,p:0});
  const ROWS=7,COLS=3;
  const draw=()=>{
    const T=spec.tabs[st.t]||spec.tabs[0],L=T.l[st.l]||T.l[0]||{n:'',i:[]};
    const sets=L.s&&L.s.length?L.s:null,per=sets?ROWS:ROWS*COLS;
    const all=sets?[...(L.i||[]).map(x=>[x.n,[x]]),...sets]:(L.i||[]);
    const pages=Math.max(1,Math.ceil(all.length/per));if(st.p>=pages)st.p=pages-1;
    const cur=all.slice(st.p*per,(st.p+1)*per);
    const tile=x=>{const inner=h`<span class="igl-im"><img src="${x.img}" alt="" loading="lazy">${x.wm?h`<img class="igl-wm" src="${x.wm}" alt="">`:''}</span><span class="igl-nm">${x.n}</span>`;
      return x.href?h`<a class="igl-t" href="${x.href}" ${x.cx?new Raw(`data-cx="${esc(x.cx)}"`):''}>${inner}</a>`:x.dc?h`<button class="igl-t${x.no?' no-own':''}" data-c="${x.dc}">${inner}</button>`:x.attr?h`<button class="igl-t${x.no?' no-own':''}" data-i="${x.attr}">${inner}</button>`:h`<div class="igl-t${x.no?' no-own':''}">${inner}</div>`};
    const setRow=([n,its])=>h`<div class="igl-set">${its.slice(0,5).map(x=>x.attr?h`<button class="igl-sim${x.no?' no-own':''}" data-i="${x.attr}" aria-label="${x.n}"><img src="${x.img}" alt="" loading="lazy">${x.wm?h`<img class="igl-wm" src="${x.wm}" alt="">`:''}</button>`:h`<span class="igl-sim${x.no?' no-own':''}" title="${x.n}"><img src="${x.img}" alt="" loading="lazy">${x.wm?h`<img class="igl-wm" src="${x.wm}" alt="">`:''}</span>`)}<span class="igl-nm">${n}</span></div>`;
    const empty=per-cur.length;
    main.innerHTML=h`<div class="igl"><div class="igl-in">
      <header class="igl-hd">${spec.ic?h`<img class="igl-hic" src="${spec.ic}" alt="">`:''}<div><h1>${spec.t}</h1><p>${T.l.length>1||spec.tabs.length>1?(spec.tabs.length>1?T.n:L.n):T.n}</p></div></header>
      <i class="igl-cn a"></i><i class="igl-cn b"></i><i class="igl-cn c"></i><i class="igl-cn d"></i>
      <aside class="igl-side">
        ${spec.tabs.length>1?h`<div class="igl-tabs" style="--n:${spec.tabs.length}">${spec.tabs.map((x,i)=>h`<button class="igl-tab ${i==st.t?'on':''}" data-t="${i}" title="${x.n}" aria-label="${x.n}">${x.ic?h`<img src="${x.ic}" alt="">`:h`<span>${x.s||x.n}</span>`}</button>`)}</div>`:''}
        <div class="igl-ls" id="igl-ls">${T.l.map((x,i)=>h`<button class="igl-li ${i==st.l?'on':''}" data-l="${i}">${x.n}</button>`)}${Array.from({length:Math.max(0,9-T.l.length)},()=>h`<span class="igl-li e"></span>`)}</div>
      </aside>
      <section class="igl-main">
        <button class="igl-pg l" id="igl-p" ${st.p<=0?new Raw('disabled'):''} aria-label="이전 쪽">◀</button>
        <div class="igl-grid ${sets?'sets':''}">${sets?cur.map(setRow):cur.map(tile)}${Array.from({length:empty},()=>h`<span class="igl-t e"></span>`)}</div>
        <button class="igl-pg r" id="igl-n" ${st.p>=pages-1?new Raw('disabled'):''} aria-label="다음 쪽">▶</button>
        <div class="igl-dots">${pages>1?Array.from({length:Math.min(pages,40)},(_,i)=>h`<i class="${i==st.p?'on':''}"></i>`):''}</div>
      </section>
    </div></div>`;
    $$('.igl-tab').forEach(b=>b.onclick=()=>{st.t=+b.dataset.t;st.l=0;st.p=0;draw()});
    $$('.igl-li[data-l]').forEach(b=>b.onclick=()=>{st.l=+b.dataset.l;st.p=0;draw()});
    $('#igl-p').onclick=()=>{st.p--;draw()};$('#igl-n').onclick=()=>{st.p++;draw()};
    const ls=$('#igl-ls'),on=ls.querySelector('.on');if(on)ls.scrollTop=Math.max(0,Math.min(ls.scrollTop,on.offsetTop-ls.offsetTop),on.offsetTop-ls.offsetTop+on.offsetHeight-ls.clientHeight);
    spec.onDraw?.();
  };
  draw();
  const key=e=>{if(!document.querySelector('.igl'))return;
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select')||document.querySelector('dialog[open]'))return;
    const k=e.key.toLowerCase(),T=spec.tabs[st.t]||spec.tabs[0];
    const L=T.l[st.l]||{},n=(L.s&&L.s.length?(L.i||[]).length+L.s.length:(L.i||[]).length),per=L.s&&L.s.length?7:21,pages=Math.max(1,Math.ceil(n/per));
    let hit=true;
    if(k=='escape'){if(!e.repeat)goBack()}
    else if(k=='w'||k=='ㅈ'){if(st.l>0){st.l--;st.p=0;draw()}}
    else if(k=='s'||k=='ㄴ'){if(st.l<T.l.length-1){st.l++;st.p=0;draw()}}
    else if(k=='a'||k=='ㅁ'){if(st.p>0){st.p--;draw()}}
    else if(k=='d'||k=='ㅇ'){if(st.p<pages-1){st.p++;draw()}}
    else hit=false;
    if(hit){e.preventDefault();e.stopImmediatePropagation();spec.onDraw?.()}};
  addEventListener('keydown',key,{capture:true,signal:pageScope.signal});
  spec.onReady?.();
}
// 수집품은 아이콘과 능력치 막대도 글자와 같은 비율로 확대한다.
function placeCollectionPreview(tip,btn){
  const box=btn.getBoundingClientRect(),gap=12;
  const scale=Math.min(1.6,Math.max(1.2,innerWidth/1050),
    (innerWidth-2*gap)/tip.offsetWidth,(innerHeight-2*gap)/tip.offsetHeight);
  const w=Math.ceil(tip.offsetWidth*scale),h=Math.ceil(tip.offsetHeight*scale);
  const right=box.right+gap,left=box.left-gap-w;
  const x=right+w<=innerWidth-gap?right:left>=gap?left:
    box.left+box.width/2>innerWidth/2?gap:innerWidth-gap-w;
  tip.style.setProperty('--preview-scale',scale);
  tip.style.left=x+'px';
  tip.style.top=Math.max(gap,Math.min(box.top,innerHeight-gap-h))+'px';
}
// 목록 화면 호버 미리보기 (기존 수집품 #it-tip 모양 그대로)
function igTip(itemMap,P,sel='.igl'){
  const root=$(sel);if(!root)return;
  let tip=$('#it-tip');
  if(!tip){tip=document.createElement('div');tip.id='it-tip';tip.className='it-tip';tip.setAttribute('aria-hidden','true');document.body.append(tip)}
  let cur=null;
  const hide=()=>{if(!cur)return;cur=null;tip.classList.remove('on')};
  const place=btn=>{
    if(itemMap){
      tip.classList.add('collection-preview');
      return placeCollectionPreview(tip,btn);
    }
    const r=btn.getBoundingClientRect(),tw=tip.offsetWidth||340,th=tip.offsetHeight||210,gap=12;
    let left=r.right+gap;if(left+tw>innerWidth-12)left=r.left-tw-gap;if(left<12)left=Math.max(12,innerWidth-tw-12);
    let top=r.top;if(top+th>innerHeight-12)top=Math.max(12,innerHeight-th-12);tip.style.left=left+'px';tip.style.top=top+'px'};
  const show=btn=>{
    const ck=btn.dataset.c||btn.dataset.cx;if(ck){const c=CODEX[ck];if(!c)return;cur=btn;tip.className='it-tip r0 on';
      tip.innerHTML=h`<div class="it-th"><b>${ck}</b><small>${c.c} · ${c.e}</small></div><div class="it-tb"><p class="it-fl">${c.t.slice(0,160)}${c.t.length>160?'…':''}</p><div class="it-ft">클릭하여 상세 기록 보기</div></div>`;place(btn);return}
    if(btn.dataset.tn){cur=btn;const r=RAR.indexOf(btn.dataset.tt);tip.className=`it-tip r${r<0?4:r} on`;
      tip.innerHTML=h`<div class="it-th"><b>${btn.dataset.tn}</b><small>${btn.dataset.tt||'아이템'}</small></div><div class="it-tb"><div class="it-bdg-prev"><img src="${btn.querySelector('img')?.src||''}" alt=""></div><div class="it-ft">배지 구성 아이템</div></div>`;place(btn);return}
    const hit=itemMap?.get(btn.dataset.i);if(!hit)return;
    const [pfx,b]=hit,isW=pfx=='w',isG=pfx=='g'||pfx=='o';cur=btn;
    const intr=isG?[]:(b.x||[]).map(i=>P[i]).filter(Boolean);
    const perks=isG?[]:(b.p||[]).flatMap(c=>c.slice(0,1)).map(i=>P[i]).filter(Boolean).slice(0,4);
    tip.className=`it-tip r${rk(b)} on`;
    tip.innerHTML=h`<div class="it-th"><b>${b.n}</b><small>${b.r} · ${isG?b.t:sub(b,isW)}${isW?' · '+AMMO[b.a]:''}${b.sn?' · 시즌 '+b.sn:''}</small></div>
    <div class="it-tb">${b.f?h`<p class="it-fl">${pfx=='o'?b.f:flav(b.f)}</p>`:''}${b.v?h`<div class="it-st">${b.v.slice(0,6).map(([k,v])=>h`<div><span>${k}</span><b>${v}</b>${['탄창','분당 발사 수','충전 시간','당기는 시간'].includes(k)?'':h`<i><u style="width:${Math.min(100,v)}%"></u></i>`}</div>`)}</div>`:''}${intr.length?h`<div class="it-pk">${intr.map(p=>h`<div class="it-pr">${pic(p[3])}<span><b>${p[0]}</b><small>${p[1].slice(0,72)}${p[1].length>72?'…':''}</small></span></div>`)}</div>`:''}${perks.length?h`<div class="it-pks">${perks.map(p=>h`<span>${pic(p[3])}${p[0]}</span>`)}</div>`:''}${(isG||pfx=='a')&&b.src?h`<div class="it-set"><b>얻는 곳</b><small>${b.src}</small></div>`:''}<div class="it-ft">클릭하여 상세 정보 및 지식 보기</div></div>`;
    place(btn)};
  root.onpointerover=e=>{if(e.pointerType=='touch'||!finePtr())return;const btn=e.target.closest('[data-i],[data-c],[data-cx],[data-tn]');if(btn&&btn!=cur)show(btn)};
  root.onpointerout=e=>{if(cur&&!cur.contains(e.relatedTarget))hide()};
  root.addEventListener('click',hide);
  addEventListener('keydown',hide,{signal:pageScope.signal});
  pageScope.signal.addEventListener('abort',hide,{once:true});
}
async function colPageD2(tab){
  const at=location.hash,scope=pageScope.signal;
  main.innerHTML='<div class="wrap empty"><p>수집품 데이터를 불러오고 있습니다.</p></div>';
  const [UI,W,AR,G,PK,extra]=await Promise.all([
    load('colui'),load('weapons'),load('armor'),load('gear'),load('perks').catch(()=>[]),
    extraItems()
  ]);
  const own=await ownIndex();
  if(location.hash!=at||scope.aborted)return;
  const {items:itemMap,keys}=collectionIndex(W,AR,G,extra);
  const ic=p=>p?A(B+(p[0]=='~'?'/common/destiny2_content/icons/'+p.slice(1):p)):'';
  const it=([n,i,hh,wm])=>({n,img:ic(i),wm:ic(wm),dc:CODEX[n]?.c==='시즌 유물'?n:null,attr:keys.get(hh)||'',no:own?.has(hh)===false});
  const R0=UI[tab];if(!R0)return;
  const TI={exotic:'exotic',weapons:'weapons',armor:'armor',equipment:'equipment',flair:'flair',artifacts:'artifacts'};
  igList({t:R0.t,ic:A(`img/col/${TI[tab]}-ig.png`),back:'#collections',key:'igl-'+tab,onDraw:()=>igTip(itemMap,PK),
    tabs:R0.tabs.map(T=>({n:T.n,ic:A(`img/col/tab/${T.h}.png`),l:T.l.map(L=>({n:L.n,i:(L.i||[]).map(it),s:L.s?L.s.map(([n,a])=>[n,a.map(it)]):null}))}))});
}
{const _c2=R.collections;R.collections=(tab,n)=>['exotic','weapons','armor','equipment','flair','artifacts'].includes(tab)&&!n?colPageD2(tab):_c2(tab,n);}


function codexLandingD2(){
  const meta=Object.fromEntries(Object.keys(CODEX).map(k=>[k,cxMeta(k)]));
  const cats=[...new Set(Object.values(CODEX).map(c=>c.c))];
  const mk=f=>({l:cats.map(c=>({n:c,i:Object.entries(CODEX).filter(([k,v])=>v.c==c&&f(k)).sort(([a],[b])=>meta[a].ord-meta[b].ord).map(([k])=>({n:k,img:CXI[k]?A(`img/${CXI[k]}`):A('img/lore/lore.png'),href:'#codex/'+encodeURIComponent(k),cx:k}))})).filter(x=>x.i.length)});
  igList({t:'백과',ic:A('img/lore/lore.png'),back:'#collections',key:'igl-codex',onDraw:()=>igTip(null,[]),tabs:[
    {n:'전체 시대',...mk(()=>true)},{n:'데스티니 1',...mk(k=>meta[k].d1)},{n:'데스티니 2',...mk(k=>!meta[k].d1)}]});
}
{const _cx=R.codex;R.codex=(...a)=>a[0]==null?codexLandingD2():_cx(...a);}

// ===== 인게임 지식·백과 상세 (2026-12-21) =====
// 왼쪽: 제목·분류 문양 탭·분류 안의 책 전부 / 가운데: 고른 책 제목·표지·n / N / 오른쪽: 글 제목·본문, 아래 쪽 문양 = 책 속 글
const ROMAN=n=>{const v=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let s='';for(const [a,r] of v)while(n>=a){s+=r;n-=a}return s};
// spec: {t,sub,ic,back,unit,tabs:[{n,ic|svg|s,href,on}],books:[{t,img,num}],selB,selE,open(bi)->Promise<{title,big,entries:[{t,read(en)->{body,tog,after}}]}>,onSel(bi,ei),subOf?(bi)}
const loreShelves=[
  ['d2','데스티니 2 지식','D2 지식','#lore'],
  ['d1','데스티니 1 그리모어','그리모어','#lore/d1/0'],
  ['sub','하위직업 지식','하위직업','#lore/sub/0'],
  ['pantheon','만신전 보스','만신전','#lore/pantheon/0'],
  ['ce','컬렉터즈 로어','한정판','#lore/ce/0']
];
function igBook(spec){
  const scope=pageScope.signal;
  const shelves=spec.shelf?h`<nav class="igb-shelves" aria-label="지식 모음">${loreShelves.map(([id,label,short,href])=>h`<a href="${href}" title="${label}" aria-label="${label}" aria-current="${id===spec.shelf?'page':'false'}">${short}</a>`)}</nav>`:'';

  const st={b:Math.max(0,Math.min(spec.books.length-1,spec.selB||0)),e:spec.selE||0,en:false,bk:null,tok:0};
  const thumb=(x,i)=>h`<button class="igb-th ${i==st.b?'on':''}${x.no?' no-own':''}" data-n="${i}" title="${x.t}" aria-label="${x.t}">${x.img?h`<img src="${x.img}" alt="" loading="lazy" data-gone>`:h`<span class="igb-thb">${x.t}</span>`}${x.num?h`<em>${x.num}</em>`:''}${x.corner?h`<i class="igb-cnr"></i>`:''}</button>`;
  main.innerHTML=h`<div class="igb" data-unit="${spec.unit||'책'}"><div class="igb-in">
    <header class="igb-hd"><img class="igb-hic" src="${spec.ic}" alt=""><div><h1>${spec.t}</h1><p id="igb-sub">${spec.sub}</p></div></header>
    <div class="igb-left">${shelves}${spec.tabs&&spec.tabs.length?h`<nav class="igb-tabs ${spec.tabs.every(x=>!x.ic&&!x.svg)?'tx':''}" aria-label="분류">${spec.tabs.map(x=>h`<a class="igb-tab ${x.on?'on':''}" href="${x.href}" title="${x.n}" aria-label="${x.n}" aria-current="${x.on?'page':'false'}">${x.ic?h`<img src="${x.ic}" alt="">`:x.svg?new Raw(x.svg):h`<span>${x.s||x.n}</span>`}</a>`)}</nav>`:''}
    <div class="igb-grid" id="igb-grid">${spec.books.map(thumb)}</div></div>
    <section class="igb-mid"><div class="igb-bt" id="igb-bt"></div><div class="igb-cv" id="igb-cv"></div><div class="igb-cnt" id="igb-cnt"></div></section>
    <section class="igb-rd"><div class="igb-rh"><h2 id="igb-rt"></h2><span id="igb-rx"></span></div>
      <div class="igb-vp" id="igb-vp"><div class="igb-cols" id="igb-cols"></div></div>
      <div class="igb-pgs" id="igb-pgs"></div></section>
  </div></div>`;
  const showE=async ei=>{const B=st.bk;if(!B||scope.aborted)return;
    st.e=Math.max(0,Math.min(B.entries.length-1,ei));const E=B.entries[st.e],r=E.read(st.en);
    $('#igb-cnt').textContent=`${st.e+1} / ${B.entries.length}`;
    $('#igb-rt').textContent=E.t;
    $('#igb-rx').innerHTML=r.tog?put(h`<button class="igb-en" id="igb-en" aria-pressed="${st.en}">${st.en?'한국어 보기':'영어 원문'}</button>`):'';
    $('#igb-en')?.addEventListener('click',()=>{st.en=!st.en;showE(st.e)});
    $('#igb-cols').innerHTML=put(r.body);$('#igb-vp').scrollTop=0;
    const pg=$('#igb-pgs');
    pg.classList.toggle('many',B.entries.length>10);pg.innerHTML=B.entries.length>1?put(B.entries.map((x,j)=>h`<button class="igb-pg ${j==st.e?'on':''}${x.no?' no-own':''}" data-p="${j}" title="${x.t}" aria-label="${j+1}. ${x.t}">${PAGE_ICO(j+1)}</button>`)):'';
    const on=pg.querySelector('.on');if(on)pg.scrollLeft=Math.max(0,on.offsetLeft-pg.clientWidth/2+on.offsetWidth/2);
    spec.onSel?.(st.b,st.e);
    if(r.after)await r.after();
  };
  const showB=async(bi,ei=0)=>{
    st.b=Math.max(0,Math.min(spec.books.length-1,bi));const tok=++st.tok;st.en=false;
    $$('#igb-grid .igb-th').forEach(b=>b.classList.toggle('on',+b.dataset.n==st.b));
    const on=$('#igb-grid .on'),gr=$('#igb-grid');if(on&&gr){const t=on.getBoundingClientRect().top-gr.getBoundingClientRect().top+gr.scrollTop;if(t<gr.scrollTop)gr.scrollTop=t-8;else if(t+on.offsetHeight>gr.scrollTop+gr.clientHeight)gr.scrollTop=t+on.offsetHeight-gr.clientHeight+20}
    st.bk=null;
    const B=await spec.open(st.b);if(scope.aborted||tok!=st.tok||!document.querySelector('.igb'))return;
    st.bk=B;
    if(spec.subOf)$('#igb-sub').textContent=spec.subOf(st.b);
    $('#igb-bt').textContent=B.title;$('#igb-cv').innerHTML=put(B.big);
    showE(ei=='last'?B.entries.length-1:ei);
  };
  $('#igb-grid').onclick=e=>{const b=e.target.closest('[data-n]');if(b){showB(+b.dataset.n);if(innerWidth<=860)$('.igb-mid')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})}};
  $('#igb-pgs').onclick=e=>{const b=e.target.closest('[data-p]');if(b){st.en=false;showE(+b.dataset.p)}};
  const key=e=>{if(!document.querySelector('.igb'))return;
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select')||document.querySelector('dialog[open]'))return;
    const k=e.key.toLowerCase(),n=st.bk?.entries.length||0;let hit=true;
    if(k=='escape'){if(!e.repeat)goBack()}
    else if(k=='w'||k=='ㅈ'){if(st.b>0)showB(st.b-1)}
    else if(k=='s'||k=='ㄴ'){if(st.b<spec.books.length-1)showB(st.b+1)}
    else if(k=='a'||k=='ㅁ'){if(st.e>0){st.en=false;showE(st.e-1)}}
    else if(k=='d'||k=='ㅇ'){if(st.e<n-1){st.en=false;showE(st.e+1)}}
    else hit=false;
    if(hit){e.preventDefault();e.stopImmediatePropagation()}};
  addEventListener('keydown',key,{capture:true,signal:pageScope.signal});
  igTip(null,[],'.igb');
  showB(st.b,st.e);
}
const IGB_IC=A('img/lore/lore.png');
// 데스티니 2 지식: 왼쪽에 같은 분류의 책 전부
async function loreBookD2(bi,ei){
  const at=location.hash;const L=await load('books'),own=await ownIndex();if(location.hash!=at)return;
  if(bi==null)bi=Math.max(0,L.findIndex(b=>b[1]===D2_CATS[0]));
  const b0=L[bi];if(!b0){location.hash='#lore';return}
  const cats=D2_CATS.filter(c=>L.some(x=>x[1]==c)),list=L.map((b,i)=>[b,i]).filter(([b])=>b[1]==b0[1]);
  const label=b=>b[6]?b[0]:b[0]+' · '+b[4][0];
  igBook({t:'지식',sub:b0[1],ic:IGB_IC,back:'#collections',shelf:'d2',unit:'책',
    tabs:cats.map(c=>({n:c,ic:A(LORE_CAT_IMG[c]||'img/lore/lore.png'),href:`#lore/${L.findIndex(x=>x[1]==c)}`,on:c==b0[1]})),
    books:list.map(([b,i])=>({t:label(b),img:b[6]?A(`img/book/${i}.webp`):'',no:own?.book(i)===false})),selB:list.findIndex(([,i])=>i==bi),selE:+ei||0,
    open:async j=>{const [b,i]=list[j],E=await load('book-'+i);
      return {title:b[0],big:h`<div class="igb-book">${b[6]?cover(b,i):h`<i>${label(b)}</i>`}</div>`,
        entries:E.map((e,k)=>({t:e[0],no:own?.read(i,k)===false,read:()=>({body:h`<div class="igb-txt">${e[1]}</div><div id="l-cx" class="igb-cx"></div>`,after:()=>loreCxPills(i,k)})}))}},
    onSel:(j,k)=>setHash(`#lore/${list[j][1]}/${k}`)});
}
// 데스티니 1 그리모어: 왼쪽에 같은 주제의 분류(페이지) 전부, 아래 쪽 문양 = 카드
async function grimBookD2(pi,ci){
  const at=location.hash;const G=await load('grimoire');if(location.hash!=at)return;
  const {themes,pages,terms}=G;const p0=pages[+pi];if(!p0){location.hash='#lore';return}
  const list=pages.map((p,i)=>[p,i]).filter(([p])=>p[0]==p0[0]);
  igBook({t:'그리모어',sub:themes[p0[0]][1],ic:IGB_IC,back:'#collections',shelf:'d1',unit:'분류',
    tabs:themes.map(([tid,ko],ti)=>({n:ko,svg:D1_ICO[tid]||'',href:`#lore/d1/${pages.findIndex(x=>x[0]==ti)}`,on:ti==p0[0]})),
    books:list.map(([p])=>({t:p[1],img:p[3]?A(B+p[3]):''})),selB:list.findIndex(([,i])=>i==+pi),selE:+ci||0,
    open:async j=>{const [p,pi2]=list[j],C=await load('grim-'+pi2);let cur=0;
      return {title:p[1],get big(){return ''},
        entries:C.map((c,k)=>({t:c[1],read:en=>{const [cid,ko,enT,im,ik,ak,xk,ie,ae,xe]=c;const found=findGrimTerms(`${ie}\n${xe}`,terms);
          const cv=$('#igb-cv');if(cv)cv.innerHTML=put(h`<div class="igb-card">${im?h`<img src="${A(B+im)}" alt="${ko}" data-gone>`:gcover(p[3],p[1],p[2])}</div>`);
          const pills=found.length?h`<div class="gterms igb-terms" aria-label="등장 고유명사"><small>고유명사</small>${found.slice(0,16).map(([e,kk,cx])=>cx&&CODEX[cx]?h`<button class="gpill term" data-c="${cx}">${kk} <span lang="en">${e}</span></button>`:h`<span class="gpill">${kk} <span lang="en">${e}</span></span>`)}</div>`:'';
          return {tog:!!xe,body:en?h`<p class="igb-ent" lang="en">${enT}</p><div class="igb-txt gtxt" lang="en">${ie?h`<blockquote class="gquote">${renderGrimText(ie,'en',terms)}${ae?h`<cite>— ${ae}</cite>`:''}</blockquote>`:''}${renderGrimText(xe,'en',terms)}</div>`
            :h`<p class="igb-ent" lang="en">${enT}</p><div class="igb-txt">${ik?h`<blockquote class="gquote"><p>${ik}</p>${ak?h`<cite>— ${ak}</cite>`:''}</blockquote>`:''}${xk||xe}</div>${pills}`}}}))}},
    onSel:(j,k)=>setHash(`#lore/d1/${list[j][1]}/${k}`)});
}
// 하위직업: 왼쪽에 같은 직업의 하위직업 전부, 쪽 = 하위직업 3.0 / 개편 전
async function subBookD2(si){
  const at=location.hash;const S=await load('subclasses');if(location.hash!=at)return;
  const s0=S[+si]||S[0],cls=['타이탄','헌터','워록'],list=S.map((x,i)=>[x,i]).filter(([x])=>x.c==s0.c);
  igBook({t:'하위직업 지식',sub:cls[s0.c],ic:IGB_IC,back:'#collections',shelf:'sub',unit:'하위직업',
    tabs:cls.map((n,c)=>({n,s:n,href:`#lore/sub/${S.findIndex(x=>x.c==c)}`,on:c==s0.c})),
    books:list.map(([x])=>({t:x.n,img:A(B+x.i)})),selB:Math.max(0,list.findIndex(([,i])=>i==+si)),
    open:async j=>{const s=list[j][0];return {title:`${s.ck} · ${s.e}`,big:h`<div class="igb-card igb-ico"><img src="${A(B+s.i)}" alt="" data-gone></div>`,
      entries:[{t:s.n,read:()=>({body:h`<p class="igb-sec">하위직업 3.0</p><div class="igb-txt">${s.l3}</div>`})},...(s.lo?[{t:`${s.n} · 개편 전`,read:()=>({body:h`<p class="igb-sec">개편 전 (구 버전)</p>${s.los?h`<p class="sub-oldsub">${flav(s.los)}</p>`:''}<div class="igb-txt">${s.lo}</div>`})}]:[])]}},
    onSel:j=>setHash(`#lore/sub/${list[j][1]}`)});
}
// 만신전: 왼쪽에 보스 전부
async function panBookD2(n){
  const at=location.hash;const P=await load('pantheon');if(location.hash!=at)return;
  igBook({t:'만신전',sub:'선봉대 표적 보고서',ic:IGB_IC,back:'#collections',shelf:'pantheon',unit:'보스',tabs:[],
    books:P.map(x=>({t:x.n,img:A(B+x.img)})),selB:+n||0,
    open:async j=>{const b=P[j];return {title:b.raid,big:h`<div class="igb-card"><img src="${A(B+b.img)}" alt="${b.n}" data-gone></div>`,
      entries:[{t:b.n,read:()=>({body:h`<p class="igb-ent" lang="en">${b.en} · ${b.wk}</p><p class="igb-sec">분류</p><div class="igb-txt">${b.cls}</div><p class="igb-sec">위험 요소</p><ul class="igb-ul">${b.haz.map(x=>h`<li>${x}</li>`)}</ul><p class="igb-sec">정보</p><div class="igb-txt">${b.intel}</div><p class="igb-sec">참고</p><ul class="igb-ul">${b.note.map(x=>h`<li>${x}</li>`)}</ul><p class="igb-ent">공식 출처 · ${b.src}</p>`})}]}},
    onSel:j=>setHash(`#lore/pantheon/${j}`)});
}
// 한정판 로어북: 왼쪽에 로어북 전부, 쪽 = 장
async function ceBookD2(n,ch){
  const at=location.hash;const C=await load('collectors');if(location.hash!=at)return;
  igBook({t:'한정판 로어북',sub:'',ic:IGB_IC,back:'#collections',shelf:'ce',unit:'로어북',tabs:[],subOf:j=>`${C[j].exp} · ${C[j].yr}`,
    books:C.map(x=>({t:x.t,img:A(x.img)})),selB:C[+n]?+n:0,selE:+ch||0,
    open:async j=>{const b=C[j];return {title:b.t,big:h`<div class="igb-book"><img src="${A(b.img)}" alt="${b.t}" data-gone></div>`,
      entries:b.chs.map(x=>({t:x.t,read:en=>({tog:!!x.en,body:en?h`<p class="igb-ent" lang="en">${x.te||b.en}</p><div class="igb-txt" lang="en">${x.en}</div>`:h`<div class="igb-txt">${x.x}</div>`})}))}},
    onSel:(j,k)=>setHash(`#lore/ce/${j}/${k}`)});
}
// 백과: 왼쪽에 같은 분류의 항목 전부
let cxEra='all';
function codexDetailD2(k){
  const c=CODEX[k];if(!c){codexLandingD2();return}
  const meta=Object.fromEntries(Object.keys(CODEX).map(x=>[x,cxMeta(x)]));
  const inEra=(x,e)=>e=='all'||(e=='d1'?meta[x].d1:!meta[x].d1);
  if(!inEra(k,cxEra))cxEra='all';
  const of=e=>Object.keys(CODEX).filter(x=>CODEX[x].c==c.c&&inEra(x,e)).sort((a,b)=>meta[a].ord-meta[b].ord);
  const list=of(cxEra),img=x=>CXI[x]?A(`img/${CXI[x]}`):'';
  const eras=[['all','전체 시대','전체'],['d1','데스티니 1','D1'],['d2','데스티니 2','D2']];
  igBook({t:'백과',sub:c.c,ic:IGB_IC,back:'#codex',unit:'항목',
    tabs:eras.map(([e,n,s])=>{const f=of(e);return {n,s,href:'#codex/'+encodeURIComponent(f.includes(k)?k:(f[0]||k)),on:e==cxEra}}),
    books:list.map(x=>({t:x,img:img(x)})),selB:list.indexOf(k),
    open:async j=>{const x=list[j],cc=CODEX[x],S=STORY.filter(s=>seen(s)&&(s.x.includes(`[[${x}]]`)||s.x.includes(`[[${x}|`)));
      return {title:x,big:img(x)?h`<div class="igb-card"><img src="${img(x)}" alt="${x}"></div>`:h`<div class="igb-card igb-ico"><img src="${IGB_IC}" alt=""></div>`,
        entries:[{t:x,read:()=>({body:h`<p class="igb-ent" lang="en">${cc.e}${eraTag(meta[x].d1)}</p><div class="igb-txt igb-rich">${rich(cc.t)}</div>${S.length?h`<p class="src">나오는 기록: ${S.map((s,i)=>h`${i?', ':''}<a href="#s/${s.id}">${s.t}</a>`)}</p>`:''}<div class="cx-lore" id="cx-lore"></div>`,after:()=>cxLoreList(x)})}]}},
    onSel:j=>setHash('#codex/'+encodeURIComponent(list[j]))});
  $$('.igb-tab').forEach((a,i)=>a.addEventListener('click',()=>{cxEra=eras[i][0]}));
}
{const _l2=R.lore;R.lore=(id,n,sub)=>id==null?loreBookD2():/^\d+$/.test(id??'')?loreBookD2(+id,n):id=='d1'?grimBookD2(n??0,sub):id=='sub'?subBookD2(n??0):id=='pantheon'?panBookD2(n):id=='ce'?ceBookD2(n??0,sub):_l2(id,n,sub);
 const _cx2=R.codex;R.codex=(...a)=>{const k=a.filter(x=>x!=null).join('/');return k&&CODEX[k]?codexDetailD2(k):_cx2(...a)};}

/* 지난번에 받은 번지 기록을 첫 화면부터 그린다. 최신 기록은 뒤에서 받아 달라졌을 때만 다시 그린다(loadGuardian). */
const CAMP_ORDER=['d1','tdb','how','ttk','roi','redwar','coo','warmind','forsaken','shadowkeep','beyond','witchqueen','lightfall','finalshape','edge','renegades'];
/* 번지 계정의 수집 기록. 로그인하지 않았거나 확인할 수 없는 것은 원래대로 보인다. */
var ownRaw=(()=>{try{return guardianSaved()?JSON.parse(localStorage.getItem('bnOwn')||'null'):null}catch{return null}})(),ownMemo=null;
function guardianSaved(){try{return !!JSON.parse(localStorage.getItem('bnGuardian')||'null')?.name&&/^https?:$/.test(location.protocol)}catch{return false}}
async function ownIndex(){
  if(!ownRaw)return null;
  if(ownMemo?.raw===ownRaw)return ownMemo;
  const raw=ownRaw,M=await load('own').catch(()=>null);if(!M)return null;
  const S=k=>new Set(raw[k]?raw[k].split(' '):[]),got=S('got'),not=S('not'),hid=S('hid'),lore=S('lore');
  const cols=item=>M.c[(+item).toString(36)]?.split(',')||[];
  // true 소지 / false 미소지 / null 확인할 수 없음
  const has=item=>{const c=cols(item);return c.some(x=>got.has(x))?true:c.some(x=>not.has(x)||hid.has(x))?false:null};
  const count=items=>{let g=0,n=0;const done=new Set();
    for(const i of items){const c=cols(i),k=c[0];if(!k||done.has(k))continue;done.add(k);if(c.some(x=>got.has(x))){g++;n++}else if(c.some(x=>not.has(x)))n++}
    return [g,n]};
  const read=(book,entry)=>{const r=M.l[book]?.[entry];return r?lore.has(r):null};
  const books=M.l.map(l=>l.some(r=>lore.has(r)));
  return ownMemo={raw,has,count,read,book:i=>books[i]??null};
}
const colItems=T=>(T?.tabs||[]).flatMap(t=>t.l.flatMap(l=>[...(l.i||[]),...(l.s||[]).flatMap(s=>s[1])])).map(x=>x[2]);
var guardian=(()=>{try{const g=JSON.parse(localStorage.getItem('bnGuardian')||'null');return g?.name&&/^https?:$/.test(location.protocol)?g:null}catch{return null}})();
// 새 버전으로 다시 열린 화면이면 읽던 자리를 되살린다
let kept=null;
try{const [key,visit]=JSON.parse(sessionStorage.getItem('dkvKeep')||'[]');sessionStorage.removeItem('dkvKeep');if(key)visits.set(key,kept=visit)}catch{}
route().then(()=>{
  // 읽던 자리는 화면 가운데 글을 기준으로 맞추므로, 끝에 닿아 못 내려간 때만 손본다
  if(!kept||scrollY+innerHeight<document.documentElement.scrollHeight-2)return;
  // 본문이 늦게 채워지는 화면(지식)은 길이가 모자라 덜 내려간다. 직접 움직이기 전까지 3초 동안 마저 맞춘다
  const y=kept.y,until=Date.now()+3000,quit=new AbortController();
  for(const type of ['touchstart','wheel','keydown','hashchange'])addEventListener(type,()=>quit.abort(),{once:true,passive:true,signal:quit.signal});
  let at=scrollY;
  (function reach(){
    if(quit.signal.aborted||Date.now()>until||scrollY!==at||at>=y-1)return;
    scrollTo(0,y);at=scrollY;
    requestAnimationFrame(reach);
  })();
});
freshVersion({busy:()=>!!$('dialog[open]')||swiper?.moving(),keep(){keepVisit();sessionStorage.setItem('dkvKeep',JSON.stringify([history.state?.dkvVisit,currentVisit]))}});
/* 스크롤 중에는 한 프레임에 한 번만 위치를 읽는다. */
(()=>{
  const top=$('#top');
  let last=scrollY,acc=0,tick=false,height=0,off=false;
  const set=next=>{
    if(off===next)return;
    off=next;
    document.body.classList.toggle('hdr-off',off);
  };
  const measure=()=>{
    const h=top.offsetHeight;
    if(h!==height){
      height=h;
      document.documentElement.style.setProperty('--header-height',h+'px');
    }
  };
  measure();
  if(window.ResizeObserver)new ResizeObserver(measure).observe(top);
  else addEventListener('resize',measure);
  function run(){
    tick=false;
    const y=Math.max(0,Math.min(scrollY,document.documentElement.scrollHeight-innerHeight));
    const d=y-last;last=y;
    prog();
    if(y<=height||top.querySelector(':focus-visible')){acc=0;set(false);return}
    if(!d)return;
    if((d>0)!==(acc>0))acc=0;
    acc+=d;
    if(acc>24)set(true);
    else if(acc<-12)set(false);
  }
  addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(run)}},{passive:true});
  top.addEventListener('focusin',()=>set(false));
  resetHeader=hidden=>{acc=0;last=scrollY;set(hidden)};
})();
/* 이름표: 번지 로그인 중이면 닉네임, 아니면 DKV */
function renderGd(){const n=guardian?.name||'',b=$('#gd-n');if(!b)return;b.textContent=n||'DKV';b.lang=n?'ko':'en';b.classList.toggle('is-name',!!n);n?b.removeAttribute('aria-label'):b.setAttribute('aria-label','DKV · Destiny Knowledge Vault');fitGd();embMine?.(guardian?.emblem)}
// 긴 닉네임은 메뉴와 겹치지 않게 글자를 줄여 끝까지 보여 준다
function fitGd(){const b=$('#gd-n');if(!b)return;b.style.fontSize='';for(let z=parseFloat(getComputedStyle(b).fontSize);z>13&&b.scrollWidth>b.clientWidth;)b.style.fontSize=(z-=1)+'px'}
addEventListener('resize',fitGd);document.fonts?.ready.then(fitGd);
renderGd();

/* 번지 로그인: 닉네임을 왼쪽 위에, 계정 기록으로 캠페인 완료 표시, 진행도에 따라 첫 화면 첫 키 아트 */
function campDone(id){return guardian?.campaigns?.[id]===true}
function campMark(id){return campDone(id)?h`<span class="camp-done" role="img" aria-label="캠페인 완료" title="캠페인 완료">✓</span>`:''}
// 로그인 중이면 마지막으로 끝낸 캠페인의 키 아트부터 보여 준다
function progressFirst(){
  return guardian?CAMP_ORDER.filter(campDone).pop():undefined;
}
const LOGIN_MSG={setup:'번지 로그인은 아직 준비 중입니다. 조금만 기다려 주세요.',cancel:'번지 로그인을 취소했습니다.',invalid:'로그인 요청이 만료됐습니다. 다시 시도하세요.',client:'번지 앱 설정을 확인해야 합니다.',grant:'인증 코드가 만료됐습니다. 다시 로그인하세요.',upstream:'번지 서버가 응답하지 않습니다. 잠시 후 다시 시도하세요.',redirect:'번지 인증을 완료하지 못했습니다. 다시 로그인하세요.',failed:'번지 인증을 완료하지 못했습니다. 다시 로그인하세요.',service:'번지 서버에 연결하지 못했습니다.',response:'번지 응답을 읽지 못했습니다.',session:'로그인 정보를 저장하지 못했습니다.'};
function renderAccount(msg){
  const box=$('#bn-acct');if(!box)return;
  const online=/^https?:$/.test(location.protocol);
  const note=$('#bn-note');
  if(guardian){
    box.innerHTML=h`<span class="bn-name">${guardian.name}</span><button type="button" id="bn-ref">새로고침</button><button type="button" id="bn-out">로그아웃</button>`;
    $('#bn-ref').onclick=()=>loadGuardian(true);
    $('#bn-out').onclick=async()=>{try{await fetch('/auth/logout',{method:'POST'})}catch{}setGuardian(null);await afterGuardian('로그아웃했습니다.')};
  }else box.innerHTML=online?h`<a class="bn-in" href="/auth/login">번지 로그인</a>`:h`<small>웹 주소로 열었을 때만 쓸 수 있습니다</small>`;
  if(note)note.textContent=msg||'';
}
// 번지 응답이 몇 초 걸려서, 지난번 닉네임과 완료 기록을 이 기기에 두고 먼저 보여 준다
function setOwn(own){ownRaw=own;try{own?localStorage.setItem('bnOwn',JSON.stringify(own)):localStorage.removeItem('bnOwn')}catch{}}
function setGuardian(data){
  guardian=data;
  if(!data)setOwn(null);
  try{data?localStorage.setItem('bnGuardian',JSON.stringify({name:data.name,campaigns:data.campaigns,emblem:data.emblem})):localStorage.removeItem('bnGuardian')}catch{}
}
const guardianKey=g=>g?JSON.stringify([g.name,CAMP_ORDER.map(id=>g.campaigns?.[id]===true)]):'';
const ownKey=()=>ownRaw?[ownRaw.got,ownRaw.not,ownRaw.hid,ownRaw.lore].join('|'):'';
// 읽던 위치를 지키면서 화면을 다시 그린다
async function afterGuardian(msg,ownChanged=true){
  renderGd();
  const k=decodeURIComponent(location.hash.slice(1)).split('/')[0],open=setdlg?.open;
  if(!k||k==='home'||k==='s'||(ownChanged&&(k==='collections'||k==='lore')&&!dlg?.open&&!sdlg?.open)){
    const y=scrollY,hash=location.hash;
    await route();
    if(location.hash===hash)scrollTo(0,y);
    if(open&&setdlg&&!setdlg.open)setdlg.showModal();
  }
  renderAccount(msg);
}
async function redrawOwn(){
  const hash=location.hash,k=hash.slice(1).split('/')[0],y=scrollY;
  if((k==='collections'||k==='lore')&&!document.querySelector('dialog[open]')){await route();if(location.hash===hash)scrollTo(0,y)}
}
// 수집품 소지 기록. 닉네임과 완료 표시를 먼저 띄운 다음 뒤에서 받는다
async function loadOwn(data){
  if(!data?.member)return false;
  for(let n=0;n<3;n++){
    if(n)await new Promise(r=>setTimeout(r,2500*n));
    try{
      const own=await (await import('./account.js')).loadOwnership(data.member);
      if(guardian!==data)return false;
      if(own){const before=ownKey();setOwn({...own,lore:data.lore||''});if(ownKey()!==before)await redrawOwn();return true}
    }catch(e){if(e.message==='expired')return false}
  }
  return false;
}
async function loadGuardian(again){
  if(!/^https?:$/.test(location.protocol)){renderAccount();return}
  const q=again?null:new URLSearchParams(location.search).get('login');
  if(q)history.replaceState(null,'',location.pathname+location.hash);
  const before=guardianKey(guardian);
  let msg='';
  if(q==='ok'){$('#gd-n').textContent='불러오는 중…';$('#gd-n').lang='ko';$('#gd-n').classList.add('is-name')}
  if(q==='ok'||again)renderAccount('번지 기록을 불러오는 중입니다…');
  try{
    const res=await fetch('/api/me',{cache:'no-store'});
    let data=await res.json().catch(()=>({}));
    if(data.signedIn)data=await import('./account.js').then(x=>x.loadAccount(data)).catch(e=>({error:e.message==='expired'?'expired':'bungie'}));
    if(data.signedIn){setGuardian(data);if(again)msg='번지 기록을 다시 불러왔습니다.'}
    else if(data.error==='expired'){setGuardian(null);msg='로그인이 만료됐습니다. 다시 로그인하세요.'}
    else if(data.error==='setup'){setGuardian(null);msg='번지 로그인 준비 중입니다.'}
    else if(data.error)msg='번지 기록을 불러오지 못했습니다. 잠시 후 새로고침하세요.';
    else{setGuardian(null);if(q==='ok')msg='로그인하지 못했습니다. 다시 로그인하세요.'}
  }catch{msg='번지 기록을 불러오지 못했습니다. 잠시 후 새로고침하세요.'}
  const failed=q&&q!=='ok';
  if(failed)msg=LOGIN_MSG[q]||LOGIN_MSG.failed;
  if(guardianKey(guardian)!==before)await afterGuardian(msg,!guardian);
  else{renderGd();renderAccount(msg)}
  if((failed||(q==='ok'&&!guardian))&&setdlg&&!setdlg.open)setdlg.showModal();
  loadOwn(guardian);
}
renderAccount();
loadGuardian();
/* 화면이 한가해지면 다른 메뉴에서 쓸 데이터 파일을 미리 받아 둔다(받기만 하고 실행하지 않는다). */
if(/^https?:$/.test(location.protocol)&&!navigator.connection?.saveData)addEventListener('load',()=>setTimeout(()=>{
  for(const n of [...(guardian?['own']:[]),'colui','badges','colnodes','perks','weapons','armor','gear','armor-extra','books','cxlore'])if(!cache[n]){
    const l=document.createElement('link');l.rel='prefetch';l.as='script';l.href=`data/${n}.js`;document.head.append(l);
  }
},1200));

/* ===== 인게임 조작 (2026-12-23) =====
   화면 아래 키 표기, 커서를 따라 살짝 밀리는 메뉴, 누른 키 반응. 첫 route()보다 뒤에 있으므로 function 선언만 쓴다. */
function footKeys(){
  if(document.querySelector('dialog[open]'))return [[['Esc'],'닫기']];
  const now=screenOf(),keys=[];
  const book=$('main .igb');
  if($('main .igl'))keys.push([['W','S'],'분류'],[['A','D'],'페이지 변경']);
  else if(book)keys.push([['W','S'],book.dataset.unit],[['A','D'],'글']);
  else{
    keys.push([['/'],'검색']);
    if(now.kind=='chrono')keys.push([['‹','›'],'페이지 변경']);
    if(now.kind=='s')keys.push([['‹','›'],'앞뒤 장']);
  }
  keys.push([['Esc'],now.up?'닫기':'설정']);
  return keys;
}
function syncFoot(){
  const foot=$('#foot');if(!foot)return;
  const code={'‹':'ArrowLeft','›':'ArrowRight',Esc:'Escape'};
  const html=put(footKeys().map(([ks,label])=>ks.length>1
    ?h`<span>${ks.map(k=>h`<button data-key="${code[k]||k}" aria-label="${label} (${k})"><kbd>${k}</kbd></button>`)}${label}</span>`
    :h`<button class="${ks[0]=='Esc'?'esc':''}" data-key="${code[ks[0]]||ks[0]}"><kbd>${ks[0]}</kbd>${label}</button>`));
  if(syncFoot.html!==html)foot.innerHTML=syncFoot.html=html;
  // 창이 열리면 키 표기도 창 위로 올린다
  if(!foot.showPopover)return;
  const top=[...document.querySelectorAll('dialog[open]')].pop()||null;
  if(syncFoot.top===top)return;
  syncFoot.top=top;
  foot.removeAttribute('popover');
  if(top){foot.setAttribute('popover','manual');foot.showPopover()}
}
$('#foot')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-key]');if(!b)return;
  b.blur();
  document.body.dispatchEvent(new KeyboardEvent('keydown',{key:b.dataset.key,bubbles:true,cancelable:true}));
});
new MutationObserver(syncFoot).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.('input,select,textarea'))return;
  const key={ㅈ:'w',ㄴ:'s',ㅁ:'a',ㅇ:'d'}[e.key]||e.key.toLowerCase();
  const b=$$('#foot [data-key]').find(x=>x.dataset.key.toLowerCase()==key);if(!b)return;
  b.classList.add('pressed');setTimeout(()=>b.classList.remove('pressed'),150);
},true);
/* 인게임 메뉴처럼 커서 반대쪽으로 화면이 살짝 밀린다 */
{
  let x=0,y=0,tx=0,ty=0,raf=0;
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const step=()=>{
    x+=(tx-x)*.14;y+=(ty-y)*.14;
    const done=Math.abs(tx-x)<.05&&Math.abs(ty-y)<.05;
    if(done){x=tx;y=ty}
    for(const el of main.querySelectorAll('.clg-in,.igl-in,.igb-in,.tlg-frame,.bdv-in'))el.style.translate=`${x.toFixed(2)}px ${y.toFixed(2)}px`;
    raf=done?0:requestAnimationFrame(step);
  };
  addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||innerWidth<=860||still.matches)return;
    tx=Math.round((.5-e.clientX/innerWidth)*innerWidth*.01);
    ty=Math.round((.5-e.clientY/innerHeight)*innerHeight*.01);
    if(!raf)raf=requestAnimationFrame(step);
  },{passive:true});
}
/* 인게임 커서 설정 */
function setGameCursor(on){
  document.documentElement.classList.toggle('game-cur',on);
  store.set('cur',on?'1':'0');
  const b=$('#cur-tog');if(b){b.textContent=on?'인게임 커서 켜짐':'인게임 커서 꺼짐';b.ariaPressed=on}
}
setGameCursor(store.get('cur')!='0');
$('#cur-tog')?.addEventListener('click',()=>setGameCursor(!document.documentElement.classList.contains('game-cur')));
syncFoot();
