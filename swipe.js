/* 터치로 좌우로 밀면 화면이 손가락을 따라오고 옆 탭이 붙어 나온다. 양 끝 탭은 서로 이어진다(네 사이트 공통 동작).
   움직이는 동안 멈칫하지 않게 옆 탭의 첫 화면을 쉬는 동안 미리 그려 두고(.pane), 진짜 화면은 다 밀린 뒤 그 아래에서 그린다.
   main: 밀리는 화면, tabs(): 탭 주소를 순서대로, at(): 지금 탭의 차례(-1이면 밀지 않는 화면),
   sketch(주소): 미리 보일 화면을 담은 <main>(Promise도 됨), show(): 바뀐 주소의 화면을 그린다(Promise도 됨),
   settle(el): 화면에 붙은 뒤 할 일(Promise면 기다린다), keepY(주소): 옮겨도 스크롤 자리를 지키면 true,
   hold(n): 화면이 스스로 쪽을 넘길 수 있으면 true(n 1 다음, -1 이전)
   돌려주는 ready()는 화면을 새로 그릴 때마다 부른다 */
function tabSwipe({main,tabs,at,sketch,show,settle=()=>{},keepY=()=>false,hold=()=>false}){
  if(!matchMedia('(any-pointer:coarse)').matches)return {ready(){}};
  const EASE='cubic-bezier(.22,.8,.3,1)',calm=matchMedia('(prefers-reduced-motion:reduce)'),shift=x=>`translate3d(${x}px,0,0)`;
  const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:600}):setTimeout(f,1);
  let g=null,busy=false,slide=null,uncover=null,panes={},timer=0,turn=0;
  const beside=n=>{const list=tabs(),i=at();return i<0?null:list[(i+n+list.length)%list.length]};
  const place=(p,x)=>{p.el.style.transform=shift(x)};
  const clear=()=>{for(const p of Object.values(panes))p.el.remove();panes={}};
  // 옆 탭(n 1 다음, -1 이전)의 첫 화면을 화면 밖에 붙여 둔다
  function put(n){
    const href=beside(n);
    if(!href)return null;
    if(panes[n]?.href===href)return panes[n];
    panes[n]?.el.remove();
    const el=document.createElement('main'),p=panes[n]={href,el};
    el.className='pane';el.inert=true;place(p,n*innerWidth);
    const top=main.getBoundingClientRect().top+scrollY;
    el.style.top=top+'px';el.style.height=`calc(100vh - ${top}px)`;
    document.body.append(el);
    const fill=made=>{if(!made||panes[n]!==p)return;el.append(...made.childNodes);settle(el);p.full=true;level(p)};
    try{const made=sketch(href);made?.then?made.then(fill,console.error):fill(made)}catch(e){console.error(e)}
    return p;
  }
  const level=p=>{p.el.scrollTop=keepY(p.href)?scrollY:0};
  function ready(){
    if(busy)return;
    clearTimeout(timer);clear();const mine=++turn;
    const one=n=>()=>idle(()=>{
      if(mine!==turn)return;
      if(g||busy){timer=setTimeout(one(n),300);return}
      put(n);if(n>0)timer=setTimeout(one(-1),120);
    });
    timer=setTimeout(one(1),450);
  }
  // 손이 닿은 곳에 스스로 옆으로 밀리는 목록이 있고 그쪽으로 더 갈 수 있으면 목록에 맡긴다
  const rolls=(el,n)=>{
    for(;el&&el!==main;el=el.parentElement){
      const room=el.scrollWidth-el.clientWidth;
      if(room>8&&/auto|scroll/.test(getComputedStyle(el).overflowX)&&(n>0?el.scrollLeft<room-2:el.scrollLeft>2))return true;
    }
    return false;
  };
  const draw=d=>{
    const n=d<0?1:-1;
    main.style.transform=shift(d);
    const p=put(n);if(p)place(p,d+n*innerWidth);
    if(panes[-n])place(panes[-n],-2*n*innerWidth);
  };
  const free=()=>{main.style.transform=main.style.willChange='';for(const n in panes)place(panes[n],n*innerWidth)};
  // d에서 to까지 두 화면을 함께 옮긴다
  async function move(d,to,n,ms){
    const p=put(n),opt={duration:calm.matches?0:ms,easing:EASE,fill:'both'},W=innerWidth;
    slide=[main.animate([{transform:shift(d)},{transform:shift(to)}],opt)];
    if(p)slide.push(p.el.animate([{transform:shift(d+n*W)},{transform:shift(to+n*W)}],opt));
    await Promise.allSettled(slide.map(a=>a.finished));
    return p;
  }
  const stop=()=>{slide?.forEach(a=>a.cancel());slide=null};
  async function back(){
    if(!g?.on){g=null;return}
    const d=g.d;g=null;busy=true;
    if(d)await move(d,0,d<0?1:-1,260);
    free();stop();busy=false;
  }
  // 화면에 걸친 그림이 다 풀릴 때까지(길어도 0.4초) 기다린다
  const painted=el=>Promise.race([Promise.allSettled([settle(el),...[...el.querySelectorAll('img')].filter(i=>{const r=i.getBoundingClientRect();return i.src&&r.width&&r.bottom>0&&r.top<innerHeight}).map(i=>i.decode())]),new Promise(f=>setTimeout(f,400))]);
  async function go(n,d,ms){
    const href=beside(n);busy=true;
    const p=await move(d,-n*innerWidth,n,ms);
    try{
      // 미리 그린 화면을 그 자리에 둔 채 아래에서 진짜 화면을 그리고 바꿔치기한다
      if(p){place(p,0);panes={[n]:p};}
      history.pushState(null,'',href);
      const drawn=show();
      main.style.transform=main.style.willChange='';main.classList.remove('view-in','view-back');stop();
      if(p?.full){
        main.style.visibility='hidden';
        const early=new Promise(f=>{uncover=f});
        await Promise.race([Promise.resolve(drawn).then(()=>{main.classList.remove('view-in','view-back');return painted(main)}),early]);
      }
    }finally{uncover=null;main.style.visibility='';stop();clear();busy=false;ready()}
  }
  // 넘어가는 도중에 다시 손을 대면 바로 끝맺는다
  const hurry=()=>{slide?.forEach(a=>a.finish());uncover?.()};
  addEventListener('scroll',()=>uncover?.(),{passive:true});
  addEventListener('resize',ready);
  document.addEventListener('touchstart',e=>{
    if(g?.on)return;
    const t=e.touches[0],mine=busy||main.contains(e.target);
    if(busy)hurry();
    // 화면 양 끝은 기기의 뒤로 가기에, 확대한 화면은 브라우저에 맡긴다
    g=mine&&e.touches.length===1&&t.clientX>24&&t.clientX<innerWidth-24&&!(window.visualViewport?.scale>1.05)&&at()>=0&&!e.target.closest?.('dialog,input[type=range],input:focus,textarea')
      ?{x:t.clientX,y:t.clientY,el:e.target,d:0,p:[[t.clientX,e.timeStamp]]}:null;
  },{passive:true});
  document.addEventListener('touchmove',e=>{
    if(!g)return;
    const t=e.touches[0],x=t.clientX-g.x,y=t.clientY-g.y;
    if(!g.on){
      if(Math.hypot(x,y)<8)return;
      const n=x<0?1:-1;
      if(Math.abs(x)<Math.abs(y)*1.2||e.touches.length>1||hold(n)||rolls(g.el,n)){g=null;return}
      if(busy){if(e.cancelable)e.preventDefault();return}
      g.on=true;g.x+=Math.sign(x)*8;main.classList.remove('view-in','view-back');main.style.willChange='transform';
      for(const k in panes)level(panes[k]);
    }
    if(e.cancelable)e.preventDefault();
    g.d=t.clientX-g.x;g.p.push([t.clientX,e.timeStamp]);if(g.p.length>5)g.p.shift();
    g.f||=requestAnimationFrame(()=>{if(g?.on){g.f=0;draw(g.d)}});
  },{passive:false});
  document.addEventListener('touchcancel',()=>{back()},{passive:true});
  document.addEventListener('touchend',e=>{
    if(!g?.on){g=null;return}
    const d=g.d,n=d<0?1:-1,q=g.p[0],l=g.p.at(-1),v=e.timeStamp-l[1]>90?0:(l[0]-q[0])/Math.max(1,l[1]-q[1]);
    const fast=Math.abs(v)>.35&&Math.sign(v)===Math.sign(d);
    if(!d||!(Math.abs(d)>Math.min(innerWidth*.25,180)||(fast&&Math.abs(d)>12))){back();return}
    g=null;
    go(n,d,Math.max(220,Math.min(420,(innerWidth-Math.abs(d))/Math.max(Math.abs(v),2)*.8))).catch(console.error);
  },{passive:true});
  ready();
  return {ready};
}
