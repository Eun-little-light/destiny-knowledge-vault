/* 데스티니 허브로 옮기기(다섯 사이트와 허브에 같은 파일. 하나를 고치면 모두 맞출 것)
   기존 사이트  아래 안내 띠와 설정·이용 안내의 '데스티니 허브로 옮기기' 칸. 저장한 내용은 주소마다 따로 있어, 허브가 각 사이트의 /move 화면(move.html)을 틀에 띄워 받아 간다
   허브         같은 칸이 '기존 사이트에서 가져오기'로 바뀐다. 받아서 합치는 일은 허브의 bring.js가 한다
   기존 주소를 허브로 바로 연결하게 되더라도 /move는 남겨 둘 것. 없애면 아직 옮기지 않은 사람의 내용을 꺼낼 수 없다 */
const HUB='https://destiny-hub.destiny-vaultd2kr.workers.dev';
const OLD=Object.fromEntries(Object.entries({portal:'portal',armory:'armory',niobe:'niobe',triumphs:'triumphs',vault:'knowledge-vault'}).map(([k,n])=>[k,`https://destiny-${n}.destiny-vaultd2kr.workers.dev`]));
/* 옮길 항목과 합치는 방법. 로그인 정보와 번지에서 다시 받는 자료는 넣지 않는다
   take 옮겨 온 값으로 바꿈, fill 허브에 없을 때만, list 허브 것 뒤에 없는 것만 더함, map 이름마다 허브 것이 먼저, sets 번호가 같은 것은 빼고 더함, deep 안쪽까지 map */
const MOVE={
  portal:{'portal.cls':'take'},
  armory:{'arm.saved':'list','arm.savedBy':'map','arm.wish':'list','arm.kinds':'list','arm.hist':'list',...Object.fromEntries('alarm auto stow mail lockby ringby mailby vol siz ui emb use'.split(' ').map(k=>['arm.'+k,'take']))},
  niobe:{'niobe.tags':'map','niobe.notes':'map','niobe.sets':'sets',...Object.fromEntries('opt.0 opt.1 opt.2 skin keys sort grp cs co tl tot lsort siz gln aln'.split(' ').map(k=>['niobe.'+k,'take']))},
  triumphs:{'destiny-triumph-v1':'deep'},
  vault:{last:'fill',...Object.fromEntries('spoil z lh hkOrd hkAuto embAuto cur'.split(' ').map(k=>[k,'take']))}
};
// 이 주소에 저장된 것 가운데 옮길 항목만 글자 그대로 꺼낸다
const moveOut=site=>{const o={};for(const k in MOVE[site])try{const v=localStorage.getItem(k);if(v!=null)o[k]=v}catch{}return o};
// 사람이 알아볼 수 있는 개수. 나머지는 '설정'으로 묶는다
function moveSay(data){
  const read=(s,k)=>{try{return JSON.parse(data[s]?.[k])}catch{return null}},size=v=>v&&typeof v==='object'?Object.keys(v).length:0,t=read('triumphs','destiny-triumph-v1');
  const l=[['저장한 조합',size(read('armory','arm.saved'))],['무기 타입별 퍽 알람',size(read('armory','arm.kinds'))],['로드아웃',size(read('niobe','niobe.sets'))],['태그',size(read('niobe','niobe.tags'))],['메모',size(read('niobe','niobe.notes'))],['추적 목록',size(t?.tracked)],['직접 표시한 달성 기록',size(t?.done)]].filter(x=>x[1]).map(([n,c])=>`${n} ${c}개`);
  const plain=Object.entries(data).some(([s,o])=>Object.keys(o).some(k=>/^(take|fill)$/.test(MOVE[s]?.[k])||k==='arm.wish'));
  return plain?[...l,l.length?'그 밖의 설정':'설정']:l;
}
/* 옮기기 코드: 저장 공간이 따로인 아이폰·아이패드의 홈 화면 앱이나 다른 기기로 옮길 때 쓴다 */
const moveFlow=(bytes,s)=>new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer().then(b=>new Uint8Array(b));
async function movePack(data){
  let b=new TextEncoder().encode(JSON.stringify(data)),v='DH0.';
  try{b=await moveFlow(b,new CompressionStream('deflate-raw'));v='DH1.'}catch{}
  let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));
  return v+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function moveUnpack(code){
  const m=/^DH([01])\.([\w-]+)$/.exec(code.replace(/\s/g,''));if(!m)throw Error('code');
  let b=Uint8Array.from(atob(m[2].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  if(m[1]==='1')b=await moveFlow(b,new DecompressionStream('deflate-raw'));
  return JSON.parse(new TextDecoder().decode(b));
}
// 복사를 막는 브라우저도 있어, 안 되면 코드를 칸에 보여 직접 복사하게 한다
async function moveCopy(data,box){
  const code=movePack(data);let ok=false;
  try{
    // 사파리는 누른 순간에 시작한 복사만 허락하므로, 코드가 만들어지기 전에 먼저 건다
    if(window.ClipboardItem)await navigator.clipboard.write([new ClipboardItem({'text/plain':code.then(c=>new Blob([c],{type:'text/plain'}))})]);
    else await navigator.clipboard.writeText(await code);
    ok=true;
  }catch{try{await navigator.clipboard.writeText(await code);ok=true}catch{}}
  box.innerHTML=ok?'<p>코드를 복사했습니다.</p>':'<p>아래 코드를 모두 골라 복사해 주세요.</p><textarea readonly rows="4" aria-label="옮기기 코드"></textarea>';
  if(!ok){const t=box.querySelector('textarea');t.value=await code;t.focus();t.select()}
}
// 이전 기한(사용자 결정 2026-12-26: 일주일). 이날이 지나면 기존 주소를 허브로 연결한다
const MOVE_BY='1월 2일';
const moveSite=Object.keys(OLD).find(k=>OLD[k]===location.origin);
const moveHub=(()=>{try{return parent!==self&&parent.hub||null}catch{return null}})();
const moveTitle=moveHub?'기존 사이트에서 가져오기':'데스티니 허브로 옮기기';
const moveNote=moveHub?'기존 다섯 사이트에 저장한 내용을 이 앱으로 합칩니다.':'다섯 사이트를 하나로 합친 앱입니다. 저장한 내용도 함께 옮깁니다.';
// 설정과 이용 안내에 넣는 칸. wrap(제목, 설명, 단추)으로 그 사이트의 모양에 맞춘다. 옮길 곳이 없는 주소에서는 빈칸이다
const movePan=(wrap,cls='')=>moveHub||moveSite?wrap(moveTitle,moveNote,`<button type="button" class="${cls}" data-move>${moveHub?'가져오기':'옮기기'}</button>`):'';
if(moveSite&&parent!==self){
  // /move 화면: 허브에만 건넨다. 다른 사이트는 _headers의 frame-ancestors가 이 화면을 띄우지 못하게 막는다
  if(location.pathname.startsWith('/move'))parent.postMessage({move:moveSite,data:moveOut(moveSite)},HUB);
}else if(moveSite||moveHub){
  const CSS=`:host{all:initial}*{box-sizing:border-box;margin:0}
.bar,dialog{font:16px/1.6 "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#f2f3f6;word-break:keep-all;-webkit-text-size-adjust:100%}
button,a{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-decoration:none;-webkit-tap-highlight-color:transparent}
.bar{position:fixed;z-index:39;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + var(--up,20px));transform:translateX(-50%);display:flex;align-items:center;gap:6px;width:max-content;max-width:calc(100vw - 24px);min-height:52px;padding:4px 4px 4px 18px;background:#14161c;border:1px solid #ffffff59;border-radius:12px;box-shadow:0 6px 24px #000a;font-size:15px;line-height:1.4}
.bar p{margin-right:8px}
.go{display:inline-flex;align-items:center;justify-content:center;flex:none;min-height:44px;padding:0 20px;background:#fff;color:#0d0e12;font-weight:600;border-radius:6px;white-space:nowrap}
.sub{min-height:44px;padding:0 20px;border:1px solid #ffffff66;border-radius:6px;font-weight:600}
.x{flex:none;width:44px;height:44px;font-size:22px;line-height:1}
dialog{width:min(480px,calc(100vw - 32px));max-height:calc(100dvh - 32px);margin:auto;padding:24px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#ffffff55 transparent;background:#12151c;border:1px solid #ffffff38;border-radius:12px}
dialog::backdrop{background:#000a}
dialog .x{position:absolute;right:10px;top:12px}
h2{font-size:20px;line-height:1.4;padding-right:40px}h3{margin-top:22px;padding-top:18px;border-top:1px solid #ffffff26;font-size:16px}
dialog p,ul{margin-top:10px;color:#c9ccd4}ul{padding-left:1.2em}
dialog .go,dialog .sub{margin-top:16px}
textarea{width:100%;margin-top:10px;padding:10px;background:#0b0d12;color:inherit;border:1px solid #ffffff4d;border-radius:6px;font:13px/1.5 monospace;word-break:break-all;resize:vertical}
:is(a,button,textarea):focus-visible{outline:2px solid #fff;outline-offset:2px}
@media(max-width:560px){.bar{width:calc(100vw - 24px);padding-left:14px;font-size:14px}.bar p{flex:1;margin:0}.go{padding:0 14px}}`;
  let root=null;
  const box=()=>{
    if(root)return root;
    const e=document.createElement('div');e.id='move';root=e.attachShadow({mode:'open'});root.innerHTML=`<style>${CSS}</style>`;
    // 창을 쓰는 동안 사이트의 단축키(Esc 뒤로, / 찾기)가 함께 눌리지 않게 한다
    e.addEventListener('keydown',x=>x.stopPropagation());
    document.body.append(e);return root;
  };
  // 아이폰·아이패드의 홈 화면 앱에서 누르면 저장 공간이 다른 창이 열리므로 코드로만 옮긴다
  const apart=navigator.standalone===true;
  const show=()=>{
    const r=box(),d=document.createElement('dialog'),say=moveSay({[moveSite]:moveOut(moveSite)});
    d.setAttribute('aria-labelledby','t');
    const code=`<p>허브 첫 화면(차원문)의 이용 안내에서 ‘기존 사이트에서 가져오기’를 누르고 붙여 넣으세요.</p><button class="${apart?'go':'sub'}" data-code>코드 복사</button><div aria-live="polite"></div>`;
    d.innerHTML=`<h2 id="t">${moveTitle}</h2><button class="x" aria-label="닫기">×</button><p>${moveNote}</p>`
      +(say.length?`<p>이 사이트에서 옮길 내용: ${say.join(', ')}</p>`:'')
      +`<ul><li>이 사이트는 ${MOVE_BY}까지 운영하고, 그 뒤에는 허브로 연결합니다.</li><li>번지 로그인은 허브에서 한 번 다시 해야 합니다.</li><li>홈 화면에 추가한 앱은 허브에서 새로 추가해야 합니다.</li><li>이 사이트의 내용은 지워지지 않습니다.</li></ul>`
      +(apart?`<h3>옮기기 코드</h3><p>홈 화면 앱은 저장 공간이 따로라 코드로 옮깁니다. <a href="${HUB}/" target="_blank" rel="noopener" style="text-decoration:underline">데스티니 허브</a>를 사파리로 열어 홈 화면에 추가한 뒤, 추가한 앱에서 진행해 주세요.</p>`+code
        :`<a class="go" href="${HUB}/?${moveSite}#bring">허브로 옮기기</a>`+(say.length?`<h3>다른 기기나 아이폰 홈 화면 앱으로 옮길 때</h3>`+code:''));
    d.addEventListener('click',e=>{
      if(e.target===d||e.target.closest('.x'))d.close();
      else if(e.target.closest('[data-code]'))moveCopy({[moveSite]:moveOut(moveSite)},d.querySelector('[aria-live]'));
    });
    d.addEventListener('close',()=>d.remove());
    r.append(d);d.showModal();
  };
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-move]'))moveHub?moveHub.bring():show()});
  // 안내 띠. 닫으면 하루 뒤에 다시 보인다(기한이 일주일이라 짧게 둔다)
  const DAY=864e5,bar=()=>{
    try{if(Date.now()-(+localStorage.getItem('hubMove')||0)<DAY)return}catch{return}
    const b=document.createElement('div');b.className='bar';b.setAttribute('role','region');b.setAttribute('aria-label',moveTitle);
    b.innerHTML=`<p>다섯 사이트가 데스티니 허브로 모였습니다. ${MOVE_BY}까지 옮겨 주세요.</p><button class="go">옮기기</button><button class="x" aria-label="닫기">×</button>`;
    b.querySelector('.go').onclick=show;
    b.querySelector('.x').onclick=()=>{try{localStorage.setItem('hubMove',Date.now())}catch{}b.remove()};
    // 아래에 조작 키 줄이 있는 사이트에서는 그 위에 놓는다
    const f=document.getElementById('foot'),up=()=>{const h=f&&getComputedStyle(f).position==='fixed'&&f.offsetHeight||0;b.style.setProperty('--up',h+(moveSite==='portal'?8:innerWidth<=560?12:20)+'px')};
    box().append(b);up();addEventListener('resize',up);if(f)new ResizeObserver(up).observe(f);
  };
  if(moveSite)document.readyState==='loading'?document.addEventListener('DOMContentLoaded',bar):bar();
}
