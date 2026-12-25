/* PC에 앱으로 설치(네 사이트에 같은 파일). 상태는 <html data-inst>에 적고, 무엇을 보일지는 style.css의 .inst가 고른다
   button: 설치 단추, menu: 설치 창을 못 띄웠을 때(단추는 그대로 두고 다른 방법을 안내), safari: Dock에 추가 안내, other: 설치를 지원하지 않는 브라우저, done: 방금 설치함
   휴대폰과 태블릿에서는 적지 않아 칸이 숨고, 이미 앱으로 열었을 때는 style.css의 display-mode가 숨긴다 */
{
  const ua=navigator.userAgent,root=document.documentElement,set=s=>{root.dataset.inst=s};
  // 아이패드 사파리는 맥으로 자신을 알리므로 터치로 가려낸다
  const pc=!/Android|iPhone|iPad|iPod|Mobile/.test(ua)&&!(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  let ask=null;
  if(pc){
    set('onbeforeinstallprompt' in window?'button':/Macintosh/.test(ua)&&/Version\/\S+ Safari\//.test(ua)?'safari':'other');
    // 크롬은 화면을 한 번 누르고 30초쯤 지나야 이 신호를 준다. Comet은 끝내 주지 않으며 크롬과 구분되지도 않는다.
    // navigator.install()은 쓰지 말 것: 신호 없이도 되지만 Comet(크로뮴 159)에서 부른 직후 브라우저가 꺼졌다(2026-12-26)
    addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;set('button')});
    addEventListener('appinstalled',()=>{ask=null;set('done')});
    document.addEventListener('click',async e=>{
      if(!e.target.closest?.('.inst-go'))return;
      const p=ask;ask=null; // 설치 창은 신호 하나로 한 번만 띄울 수 있다
      if(!p)return set('menu');
      try{await p.prompt();if((await p.userChoice).outcome!=='accepted'&&!ask)set('menu')}catch{set('menu')}
    });
  }
}
const installHtml=(cls='')=>`<button type="button" class="inst-go ${cls}" data-for="button">앱으로 설치</button><div aria-live="polite"><p data-for="menu">${/Macintosh/.test(navigator.userAgent)?'Comet에서는 설치 창이 뜨지 않습니다. 사파리로 이 사이트를 열고, 화면 맨 위 메뉴에서 파일 &gt; Dock에 추가를 누르면 설치됩니다.':'Comet에서는 설치 창이 뜨지 않습니다. 크롬이나 엣지로 열면 설치할 수 있습니다.'}</p><p data-for="menu">크롬과 엣지는 30초쯤 둘러본 뒤 다시 누르면 설치 창이 뜹니다. 이미 설치했다면 뜨지 않습니다.</p><p data-for="safari">화면 맨 위 메뉴 막대에서 파일 &gt; Dock에 추가를 누르면 설치됩니다. macOS Sonoma부터 쓸 수 있습니다.</p><p data-for="other">이 브라우저에서는 설치 단추를 쓸 수 없습니다. 크롬이나 엣지로 열면 설치할 수 있습니다.</p><p data-for="done">설치했습니다.</p></div>`;
