/* 새 버전 적용: 앱으로 돌아왔을 때 새 버전이 올라와 있으면 스스로 다시 열고, 켜 둔 동안에는 5분마다 확인해 알림만 띄운다(누르면 적용). 네 사이트 공통 동작
   busy(): 지금 다시 열면 안 되면 true, keep(): 다시 열기 전에 보던 화면과 읽던 자리를 적어 둔다 */
function freshVersion({busy,keep}){
  const files=['/',...[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e=>e.src||e.href).filter(u=>u.startsWith(location.origin))];
  let ver,seen=Date.now(),asking=false;
  const tag=()=>Promise.all(files.map(u=>fetch(u,{method:'HEAD',cache:'no-store'}).then(r=>r.ok&&r.headers.get('etag')?.replace(/^W\//,'')||Promise.reject()))).then(l=>l.join(),()=>null);
  async function fresh(){
    if(asking)return false;
    asking=true;seen=Date.now();
    const t=await tag();
    asking=false;
    if(!t)return false;
    ver??=t;
    return t!==ver;
  }
  const again=()=>{try{keep()}catch{}location.reload()};
  function tell(){
    if(document.getElementById('fresh'))return;
    const b=document.createElement('button');
    b.id='fresh';b.innerHTML='새 버전이 있습니다 <b>적용</b>';b.onclick=again;
    document.body.append(b);
  }
  fresh();
  document.addEventListener('visibilitychange',async()=>{
    if(document.hidden||Date.now()-seen<1e4||!await fresh())return;
    busy()||document.hidden?tell():again();
  });
  setInterval(async()=>{if(!document.hidden&&Date.now()-seen>=3e5&&await fresh())tell()},3e4);
}
