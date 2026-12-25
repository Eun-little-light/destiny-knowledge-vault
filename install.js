/* PC에 앱으로 설치(네 사이트에 같은 파일). 상태는 <html data-inst>에 적고, 무엇을 보일지는 style.css의 .inst가 고른다
   button: 단추, menu: 별도 창을 띄운 뒤의 안내, block: 별도 창이 막힘, safari: Dock에 추가 안내, done: 방금 설치함
   휴대폰과 태블릿, 단추로 띄운 별도 창에서는 적지 않아 칸이 숨고, 이미 앱으로 열었을 때는 style.css의 display-mode가 숨긴다 */
{
  const ua=navigator.userAgent,root=document.documentElement,set=s=>{root.dataset.inst=s},WIN='destiny-app';
  const openWindow=window.open.bind(window); // 보관소 app.js가 같은 이름의 함수(open)로 덮으므로 먼저 챙겨 둔다
  // 아이패드 사파리는 맥으로 자신을 알리므로 터치로 가려낸다
  const pc=!/Android|iPhone|iPad|iPod|Mobile/.test(ua)&&!(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  let ask=null;
  // 탭과 메뉴가 없는 별도 창. 이미 띄워 두었으면 새로 만들지 않고 그 창을 앞으로 가져온다
  let win=null;
  const pop=()=>{
    if(win&&!win.closed)return win.focus(),true;
    const w=Math.min(1440,Math.round(screen.availWidth*.9)),h=Math.round(screen.availHeight*.9);
    win=openWindow('/',WIN,`popup,width=${w},height=${h},left=${Math.round((screen.availLeft||0)+(screen.availWidth-w)/2)},top=${Math.round((screen.availTop||0)+(screen.availHeight-h)/2)}`);
    return !!win;
  };
  if(pc&&window.name!==WIN){
    set(/Macintosh/.test(ua)&&/Version\/\S+ Safari\//.test(ua)?'safari':'button');
    // 크롬은 화면을 한 번 누르고 30초쯤 지나야 이 신호를 준다. Comet은 끝내 주지 않으며 크롬과 구분되지도 않는다.
    // navigator.install()은 쓰지 말 것: 신호 없이도 되지만 Comet(크로뮴 159)에서 부른 직후 브라우저가 꺼졌다(2026-12-26)
    addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;set('button')});
    addEventListener('appinstalled',()=>{ask=null;set('done')});
    document.addEventListener('click',e=>{
      if(!e.target.closest?.('.inst-go'))return;
      const p=ask;ask=null; // 설치 창은 신호 하나로 한 번만 띄울 수 있다
      if(p)Promise.resolve(p.prompt()).catch(()=>{});else set(pop()?'menu':'block');
    });
  }
}
const installHtml=(cls='')=>`<button type="button" class="inst-go ${cls}" data-for="button">앱으로 설치</button><div aria-live="polite"><p data-for="menu">별도 창으로 열었습니다. ${/Macintosh/.test(navigator.userAgent)?'Dock에 두고 쓰려면 사파리로 이 사이트를 열고, 화면 맨 위 메뉴에서 파일 &gt; Dock에 추가를 누르면 됩니다.':'시작 메뉴에 두고 쓰려면 크롬이나 엣지로 이 사이트를 열고, 30초쯤 둘러본 뒤 앱으로 설치를 누르면 됩니다.'}</p><p data-for="block">브라우저가 별도 창을 막았습니다. 이 사이트의 팝업을 허용한 뒤 다시 누르면 열립니다.</p><p data-for="safari">화면 맨 위 메뉴 막대에서 파일 &gt; Dock에 추가를 누르면 설치됩니다. macOS Sonoma부터 쓸 수 있습니다.</p><p data-for="done">설치했습니다.</p></div>`;
