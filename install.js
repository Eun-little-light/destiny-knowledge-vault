/* 별도 창·앱 설치·홈 화면 추가 단추(네 사이트에 같은 파일). 상태는 <html data-inst>에 적고, 무엇을 보일지는 style.css의 .inst가 data-for로 고른다
   PC      window: 별도 창으로 열기, menu: 창을 띄운 뒤의 안내, block: 창이 막힘, button: 앱으로 설치(설치 신호를 받은 브라우저), done: 방금 설치함, safari: Dock에 추가 안내
   모바일  add: 홈 화면에 추가, how: 직접 추가하는 순서, added: 방금 추가함
   단추로 띄운 별도 창에서는 적지 않아 칸이 숨고, 이미 앱으로 열었을 때는 style.css의 display-mode가 숨긴다 */
const instOS=(()=>{
  const ua=navigator.userAgent;
  // 아이패드 사파리는 맥으로 자신을 알리므로 터치로 가려낸다
  if(/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1))return 'ios';
  if(/Android|Mobile/.test(ua))return 'android';
  return /Macintosh/.test(ua)?'mac':'pc';
})();
{
  const ua=navigator.userAgent,root=document.documentElement,set=s=>{root.dataset.inst=s},WIN='destiny-app',phone=instOS==='ios'||instOS==='android';
  const openWindow=window.open.bind(window); // 보관소 app.js가 같은 이름의 함수(open)로 덮으므로 먼저 챙겨 둔다
  let ask=null;
  // 탭과 메뉴가 없는 별도 창. 이미 띄워 두었으면 새로 만들지 않고 그 창을 앞으로 가져온다
  let win=null;
  const pop=()=>{
    if(win&&!win.closed)return win.focus(),true;
    const w=Math.min(1440,Math.round(screen.availWidth*.9)),h=Math.round(screen.availHeight*.9);
    win=openWindow('/',WIN,`popup,width=${w},height=${h},left=${Math.round((screen.availLeft||0)+(screen.availWidth-w)/2)},top=${Math.round((screen.availTop||0)+(screen.availHeight-h)/2)}`);
    return !!win;
  };
  if(phone||window.name!==WIN){
    set(phone?'add':instOS==='mac'&&/Version\/\S+ Safari\//.test(ua)?'safari':'window');
    // 크롬은 화면을 한 번 누르고 30초쯤 지나야 이 신호를 준다. Comet은 끝내 주지 않으며 크롬과 구분되지도 않는다.
    // navigator.install()은 쓰지 말 것: 신호 없이도 되지만 Comet(크로뮴 159)에서 부른 직후 브라우저가 꺼졌다(2026-12-26)
    addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;set(phone?'add':'button')});
    addEventListener('appinstalled',()=>{ask=null;set(phone?'added':'done')});
    document.addEventListener('click',e=>{
      if(!e.target.closest?.('.inst-go'))return;
      const p=ask;ask=null; // 설치 창은 신호 하나로 한 번만 띄울 수 있다
      if(p)Promise.resolve(p.prompt()).then(()=>p.userChoice).then(c=>{if(!phone&&c?.outcome==='dismissed'&&!ask)set('window')}).catch(()=>{});
      else if(phone)set('how');
      else set(pop()?'menu':'block');
    });
  }
}
const instTitle='<span data-for="window menu block">별도 창으로 열기</span><span data-for="button done safari">PC에 앱으로 설치</span><span data-for="add how added">홈 화면에 추가</span>';
const instNote='<span data-for="window menu block">브라우저 탭과 메뉴 없이 사이트만 띄웁니다.</span><span data-for="button done safari">주소창 없이 앱처럼 열립니다.</span><span data-for="add how added">홈 화면의 아이콘을 누르면 앱처럼 열립니다.</span>';
const installHtml=(cls='')=>{
  const ua=navigator.userAgent,ol=(...l)=>`<ol data-for="how">${l.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  // 카카오톡처럼 앱 안에서 연 화면에는 홈 화면에 추가하는 메뉴가 없다
  const how=/KAKAOTALK|NAVER\(|Instagram|FBA[NV]|Line\//.test(ua)?`<p data-for="how">다른 앱 안에서 연 화면에서는 추가할 수 없습니다. ${instOS==='ios'?'사파리':'크롬이나 삼성 인터넷'}로 이 사이트를 열고 다시 눌러 주세요.</p>`
    :instOS==='ios'?ol('공유 단추(네모에서 화살표가 위로 나온 모양)를 누릅니다. 안 보이면 주소창 옆의 ••• 단추를 누르고 공유를 고릅니다.','목록을 아래로 내려 홈 화면에 추가를 누릅니다.','오른쪽 위의 추가를 누릅니다.')
    :/SamsungBrowser/.test(ua)?ol('아래쪽의 ≡ 메뉴를 누릅니다.','현재 페이지 추가를 누르고 홈 화면을 고릅니다.','추가를 누릅니다.')
    :ol('오른쪽 위의 ⋮ 메뉴를 누릅니다.','홈 화면에 추가를 누릅니다.','설치나 추가를 누릅니다.');
  return `<button type="button" class="inst-go ${cls}" data-for="window menu block button add how"><span data-for="window menu block">별도 창으로 열기</span><span data-for="button">앱으로 설치</span><span data-for="add how">홈 화면에 추가</span></button><div aria-live="polite"><p data-for="menu">${instOS==='mac'?'Dock에 두고 쓰려면 사파리로 이 사이트를 열고, 화면 맨 위 메뉴에서 파일 &gt; Dock에 추가를 누르면 됩니다.':'시작 메뉴에 두고 쓰려면 크롬이나 엣지로 이 사이트를 열고, 30초쯤 둘러보면 이 단추가 앱으로 설치로 바뀝니다.'}</p><p data-for="block">브라우저가 별도 창을 막았습니다. 이 사이트의 팝업을 허용한 뒤 다시 누르면 열립니다.</p><p data-for="safari">화면 맨 위 메뉴 막대에서 파일 &gt; Dock에 추가를 누르면 설치됩니다. macOS Sonoma부터 쓸 수 있습니다.</p><p data-for="done">설치했습니다.</p><p data-for="added">홈 화면에 추가했습니다.</p>${how}</div>`;
};
