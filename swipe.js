/* 탭을 넘기면 옆 화면이 붙어 나온다. 터치로는 화면이 손가락을 따라오고, 메뉴와 단축키로는 같은 움직임으로 밀린다. 양 끝 탭은 서로 이어진다(네 사이트 공통 동작).
   움직이는 동안 멈칫하지 않게 옆 탭의 첫 화면을 쉬는 동안 미리 그려 두고(.pane), 진짜 화면은 다 밀린 뒤 그 아래에서 그린다.
   놓은 뒤에는 손가락 속도를 이어받는 용수철로 멈추고(지나치지 않음), 멈추기 전에 다시 대면 그 자리에서 붙잡아 이어 민다.
   main: 밀리는 화면(다시 그려지는 칸이면 그것을 찾는 함수), tabs(): 탭 주소를 순서대로, at(): 지금 탭의 차례(-1이면 밀지 않는 화면),
   sketch(주소): 미리 보일 화면을 담은 <main>(Promise도 됨), show(): 바뀐 주소의 화면을 그린다(Promise도 됨),
   settle(el): 화면에 붙은 뒤 할 일(Promise면 기다린다), area(el): 밀기를 시작할 수 있는 곳이면 true,
   lay(pane): 화면 전체가 아니라 일부만 밀 때 옆 탭을 붙이고 자리를 맞춘다,
   loop: 양 끝을 이을지, open(주소): 넘어간 것을 적는 방법(기본은 주소창)
   from(): 메뉴로 넘길 때 지금 탭의 차례(안쪽 화면이면 딸린 탭), light(주소): 넘어가기 시작할 때 메뉴 표시를 옮긴다,
   stock: 옆 탭을 쉬는 동안 미리 그려 둘지
   area(el,e): 트랙패드로 밀 때는 그 이벤트도 받는다
   돌려주는 ready()는 화면을 새로 그릴 때마다 부른다. moving()은 밀리는 중이면 true, turn(n)은 n쪽(1 다음, -1 이전)으로, to(주소)는 그 탭으로 넘기고 넘길 수 없으면 false, warm(주소)는 미리 그려 둔다 */
// 노트북 트랙패드: 두 손가락으로 좌우로 밀면 터치처럼 화면이 따라온다. 트랙패드는 손을 뗀 때를 알려 주지 않으므로
// 충분히 밀리면 넘기고, 그 뒤에 남은 관성은 흘려보낸다. 한 번 밀면 한 탭만 넘어간다
const trackpad=(()=>{
  const users=[];
  let own=null,axis='',last=-1e9,sx=0,sy=0,m=0,peak=0,low=0,up=0,side=0,fall=0,done=false,timer=0,log=[];
  const reset=()=>{axis='';sx=sy=m=peak=low=up=side=fall=0;done=false;log=[]};
  // 관성이 줄어들다 다시 빨라지거나 방향이 바뀌면 새로 민 것이다
  const again=(x,a)=>{
    if(a>=4&&Math.sign(x)!==dir())return true;
    if(a>peak){peak=low=a;up=0;return false}
    up=low<peak*.5&&a>low*2&&a>low+8?up+1:0;
    if(!up)low=Math.min(low,a);
    return up>1;
  };
  const dir=()=>m<0?1:-1;
  const end=pass=>{
    clearTimeout(timer);
    const q=log[0],l=log.at(-1),v=log.length>1?(l[0]-q[0])/Math.max(1,l[1]-q[1]):0,o=own;
    own=null;done=true;low=peak;
    o.drop(pass,dir(),pass?v:0);
  };
  document.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.deltaMode||e.defaultPrevented)return;
    const x=e.deltaX,y=e.deltaY,a=Math.abs(x),t=e.timeStamp,hold=()=>{if(e.cancelable)e.preventDefault()};
    side=axis==='y'&&a>3&&a>Math.abs(y)*2?side+1:0;
    // 넘긴 뒤 바로 위아래로 굴리면 막지 않는다
    fall=done&&Math.abs(y)>4&&Math.abs(y)>a*2?fall+1:0;
    if(!own&&(t-last>110||(done&&x&&again(x,a))||side>2||fall>2))reset();
    last=t;
    if(axis==='y'||axis==='off')return;
    if(done){hold();return}
    if(!axis){
      sx+=x;sy+=y;
      const flat=Math.abs(sx)>Math.abs(sy)*1.2,u=sx&&Math.abs(sx)>=Math.abs(sy)&&users.find(u=>u.can(e,sx>0?1:-1));
      if(u)hold();
      if(Math.hypot(sx,sy)<6)return;
      if(!flat){axis='y';return}
      if(!u){axis='off';return}
      if(!u.grab(sx>0?1:-1))return;
      own=u;axis='x';
    }
    hold();
    m-=x;peak=Math.max(peak,a);
    log.push([m,t]);if(log.length>5)log.shift();
    if(!own.pull(-x)){own=null;done=true;low=peak;return}
    clearTimeout(timer);
    if(Math.sign(x)===dir()&&Math.abs(m)>Math.min(innerWidth*.16,200))end(true);
    else timer=setTimeout(end,130,false);
  },{passive:false});
  return users;
})();
function tabSwipe({main:stage,tabs,at,sketch,show,settle=()=>{},area,lay,loop=true,open=href=>history.pushState(null,'',href),from=at,light=()=>{},stock=true}){
  const K=.0165,calm=matchMedia('(prefers-reduced-motion:reduce)'),shift=x=>`translate3d(${x}px,0,0)`;
  const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:600}):setTimeout(f,1);
  const box=()=>typeof stage==='function'?stage():stage;
  area??=el=>box().contains(el);
  let main=box(),g=null,busy=false,slide=null,uncover=null,panes={},timer=0,round=0,aim=null,goal=null,queue=null,rest=0;
  const beside=n=>{if(aim?.n===n)return aim.href;const list=tabs(),i=at();return i<0?null:loop?list[(i+n+list.length)%list.length]:list[i+n]??null};
  const place=(p,x)=>{p.el.style.transform=shift(x)};
  const clear=()=>{for(const p of Object.values(panes))p.el.remove();panes={}};
  // 밀려 있는 동안에도 제자리를 기준으로 맞춘다
  const align=el=>{
    if(!lay)return;
    const t=main.style.transform;
    main.style.transform='';lay(el);main.style.transform=t;
  };
  const mount=el=>{
    if(lay){align(el);return}
    const top=main.getBoundingClientRect().top+scrollY;
    el.style.left='0';el.style.width=innerWidth+'px';el.style.top=top+'px';el.style.height=`calc(100vh - ${top}px)`;
    document.body.append(el);
  };
  // 새 화면에 스크롤 막대가 생기거나 없어지면 그만큼 미리 맞춘다
  const bar=(()=>{const e=document.createElement('div');e.style.cssText='position:absolute;visibility:hidden;width:50px;height:50px;overflow:scroll';document.body.append(e);const w=e.offsetWidth-e.clientWidth;e.remove();return w})();
  const fit=el=>{if(!lay)el.style.width=innerWidth-(el.scrollHeight>el.clientHeight+1?bar:0)+'px'};
  // 화면 밖에 있어 미뤄지는 첫 화면의 그림을 미리 받는다
  const eager=el=>el.querySelectorAll('img[loading=lazy]').forEach(i=>{const r=i.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)i.loading='eager'});
  // 옆 탭(n 1 다음, -1 이전)의 첫 화면을 화면 밖에 붙여 둔다
  function put(n){
    const href=beside(n);
    if(!href)return null;
    if(panes[n]?.href===href)return panes[n];
    panes[n]?.el.remove();
    main=box();
    const el=document.createElement(main.tagName),p=panes[n]={href,el};
    el.className='pane';el.inert=true;place(p,n*innerWidth);
    mount(el);
    setTimeout(()=>{p.seen=true},250);
    const fill=made=>{if(!made||panes[n]!==p)return;el.append(...made.childNodes);settle(el);eager(el);p.full=true;align(el);fit(el)};
    try{const made=sketch(href);if(made?.then)p.wait=made.then(fill,console.error);else fill(made)}catch(e){console.error(e)}
    return p;
  }
  function ready(){
    if(busy)return;
    clearTimeout(timer);clear();const mine=++round;
    if(!stock)return;
    const one=n=>()=>idle(()=>{
      if(mine!==round)return;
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
  // from에서 to까지 처음 속도 v(px/ms)로 갈 때 60분의 1초마다의 자리(임계 감쇠)
  const spring=(from,to,v)=>{
    const A=from-to,s=Math.max(-K*Math.abs(A),Math.min(K*Math.abs(A),v)),B=s+K*A,list=[from];
    for(let t=1000/60;t<1200;t+=1000/60){const x=(A+B*t)*Math.exp(-K*t);if(Math.abs(x)<1)break;list.push(to+x)}
    list.push(to);
    return list;
  };
  // d에서 to까지 두 화면을 함께 옮긴다. 도중에 붙잡히면 false. fwd는 넘어가는 쪽(되돌아가면 0)
  async function move(d,to,v,n,fwd){
    const p=put(n),list=spring(d,to,v),mine=slide={live:true,fwd,anims:[]};
    const run=(el,o)=>mine.anims.push(el.animate(list.map(x=>({transform:shift(x+o)})),{duration:calm.matches?0:(list.length-1)*1000/60,easing:'linear',fill:'both'}));
    run(main,0);if(p)run(p.el,n*innerWidth);
    // 붙잡아 이어 갈 때 아직 걸쳐 있는 화면도 함께 민다
    if(d*to<0&&panes[-n])run(panes[-n].el,-n*innerWidth);
    await Promise.allSettled(mine.anims.map(a=>a.finished));
    mine.live=false;
    return slide===mine;
  }
  const stop=()=>{slide?.anims.forEach(a=>a.cancel());slide=null};
  // 움직이던 화면을 지금 자리에서 붙잡는다
  function seize(){
    const r=new DOMMatrixReadOnly(getComputedStyle(main).transform).m41,fwd=slide.fwd;
    draw(r);stop();busy=false;
    return {r,fwd};
  }
  async function back(d,v=0){
    busy=true;goal=null;
    if(d&&!await move(d,0,v,d<0?1:-1,0))return;
    free();stop();busy=false;
    light(tabs()[at()]);
    if(aim){aim=null;ready()}
  }
  const resume=({r,fwd})=>{(fwd?go(fwd,r,0):back(r)).catch(console.error)};
  // 넘어가던 화면을 붙잡아 같은 쪽으로 더 밀면, 넘어가던 탭을 지금 화면으로 삼고 떠난 화면은 옆에 둔다
  function step(n){
    const href=beside(n),from=tabs()[at()],el=document.createElement(main.tagName),y=scrollY;
    el.className='pane';el.inert=true;
    el.append(...main.cloneNode(true).childNodes);
    el.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
    aim=goal=null;open(href);
    Promise.resolve(show()).then(()=>main.classList.remove('view-in','view-back')).catch(console.error);
    ready();
    if(lay){const w=document.createElement('div');w.className=main.className;w.append(...el.childNodes);el.append(w)}
    main=box();mount(el);if(!lay)el.scrollTop=y;
    panes[-n]={href:from,el,full:true};
  }
  // 화면에 걸친 그림이 다 풀릴 때까지(길어도 0.4초) 기다린다
  const painted=el=>Promise.race([Promise.allSettled([settle(el),...[...el.querySelectorAll('img')].filter(i=>{const r=i.getBoundingClientRect();return i.src&&r.width&&r.bottom>0&&r.top<innerHeight}).map(i=>i.decode())]),new Promise(f=>setTimeout(f,400))]);
  async function go(n,d,v){
    const href=beside(n);busy=true;goal=href;light(href);
    if(!await move(d,-n*innerWidth,v,n,n))return;
    const p=panes[n];
    try{
      // 미리 그린 화면을 그 자리에 둔 채 아래에서 진짜 화면을 그리고 바꿔치기한다
      if(p){delete panes[n];clear();panes[n]=p;place(p,0)}
      aim=goal=null;open(href);
      const drawn=show();
      rest=scrollY;Promise.resolve(drawn).then(()=>{rest=scrollY},()=>{});
      main.style.transform=main.style.willChange='';main.classList.remove('view-in','view-back');stop();
      if(p?.full&&!queue){
        main.style.opacity='0';
        const early=new Promise(f=>{uncover=f});
        await Promise.race([Promise.resolve(drawn).then(()=>{main.classList.remove('view-in','view-back');return painted(main)}),early]);
        // 아이패드와 사파리는 드러낸 화면을 한 박자 늦게 칠한다. 미리 그린 화면으로 덮어 둔 채 먼저 드러내고, 다 칠해진 뒤에 걷는다
        main.style.opacity='';
        await Promise.race([new Promise(f=>setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(f)),160)),early]);
      }
    }finally{goal=null;uncover=null;main.style.opacity='';aim=null;stop();clear();busy=false;ready();const q=queue;queue=null;q?.()}
  }
  // 새 화면을 그리며 맨 위로 돌아간 것은 손으로 굴린 것이 아니다
  addEventListener('scroll',()=>{if(Math.abs(scrollY-rest)>2)uncover?.()},{passive:true});
  addEventListener('resize',ready);
  // 넘어가는 도중에 화면을 누르면 바로 끝맺어 그 클릭이 새 화면에 닿게 한다
  addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&busy)slide?.live?slide.anims.forEach(a=>a.finish()):uncover?.()},true);
  // 넘어가는 중이면 넘어갈 탭, 아니면 지금 탭의 차례
  const stand=()=>goal===null?from():tabs().indexOf(goal);
  const aimAt=(href,n)=>{
    const i=stand(),j=tabs().indexOf(href);
    return i<0||j<0||i===j?null:{href,n:n||Math.sign(j-i)};
  };
  // href 탭으로 옮긴다. 넘어가는 도중에 다시 누르면 지금 자리에서 이어 간다
  function to(href,n){
    if(calm.matches||(g?.on&&!g.pad)||!tabs().includes(href))return false;
    const next=aimAt(href,n);
    if(!next)return busy;
    let r=g?.pad?g.d:0;
    if(slide?.live){
      const held=seize();
      r=held.r;
      if(held.fwd){step(held.fwd);r+=held.fwd*innerWidth;draw(r)}
    }else if(busy){queue=()=>to(href,n);uncover?.();return true}
    else main=box();
    g=null;aim=next;busy=true;
    const p=put(next.n);
    align(p.el);
    light(href);
    // 방금 만든 화면은 제자리에 비치지 않게 겹쳐 한 번 칠한 뒤에 민다. 화면 밖에서 바로 밀면 아이패드와 사파리에서는 빈 화면이 지나간다
    const first=!p.seen&&!r;
    if(first){place(p,0);p.el.style.opacity='.001'}
    Promise.race([p.wait,p.wait&&new Promise(f=>setTimeout(f,200))])
      .then(()=>first&&Promise.race([painted(p.el).then(()=>new Promise(f=>setTimeout(()=>requestAnimationFrame(f),60))),new Promise(f=>setTimeout(f,320))]))
      .then(()=>{if(first){place(p,next.n*innerWidth);p.el.style.opacity=''}return go(next.n,r,0)}).catch(console.error);
    return true;
  }
  function turn(n){
    const list=tabs(),i=stand();
    if(i<0)return false;
    const href=loop?list[(i+n+list.length)%list.length]:list[i+n];
    return !!href&&to(href,n);
  }
  function warm(href){
    const next=!busy&&!g&&!calm.matches&&aimAt(href);
    if(next){aim=next;put(next.n);aim=null}
  }
  trackpad.push({
    can:(e,n)=>at()>=0&&!g?.on&&(busy||area(e.target,e))&&!(window.visualViewport?.scale>1.05)&&!e.target.closest?.('dialog,input:focus,textarea')&&(busy||!rolls(e.target,n)),
    grab(n){
      const held=slide?.live?seize():null;
      if(busy){uncover?.();return false}
      let r=held?.r||0,fwd=held?.fwd||0;
      if(fwd===n){step(n);r+=n*innerWidth;draw(r);fwd=0}
      if(!r){main=box();for(const k in panes)align(panes[k].el)}
      g={pad:true,on:true,r,d:r,m:0,fwd};
      main.classList.remove('view-in','view-back');main.style.willChange='transform';
      return true;
    },
    pull(x){
      if(!g?.pad)return false;
      g.m+=x;g.d=g.r+g.m*(beside(g.m<0?1:-1)?1:.3);
      g.f||=requestAnimationFrame(()=>{if(g?.pad){g.f=0;draw(g.d)}});
      return true;
    },
    drop(pass,n,v){
      const c=g;g=null;
      if(!c?.pad)return;
      draw(c.d);
      // 넘어가던 쪽과 반대로 밀면 떠나던 탭으로 돌아간다
      (pass&&!c.fwd&&beside(n)?go(n,c.d,v):back(c.d,v)).catch(console.error);
    }
  });
  const api={ready,to,turn,warm,moving:()=>!!g||busy};
  ready();
  if(!matchMedia('(any-pointer:coarse)').matches)return api;
  document.addEventListener('touchstart',e=>{
    if(g?.on)return;
    const t=e.touches[0],held=slide?.live?seize():g?.r?g:null;
    if(busy)uncover?.();
    // 화면 양 끝은 기기의 뒤로 가기에, 확대한 화면은 브라우저에 맡긴다
    if((held||busy||area(e.target))&&e.touches.length===1&&t.clientX>24&&t.clientX<innerWidth-24&&!(window.visualViewport?.scale>1.05)&&at()>=0&&!e.target.closest?.('dialog,input[type=range],input:focus,textarea'))
      g={x:t.clientX,y:t.clientY,el:e.target,r:held?.r||0,fwd:held?.fwd||0,d:held?.r||0,p:[[t.clientX,e.timeStamp]]};
    else{g=null;if(held)resume(held)}
  },{passive:true});
  document.addEventListener('touchmove',e=>{
    if(!g)return;
    const t=e.touches[0],x=t.clientX-g.x,y=t.clientY-g.y;
    if(!g.on){
      if(Math.hypot(x,y)<8)return;
      const n=x<0?1:-1,c=g;
      if(Math.abs(x)<Math.abs(y)*1.2||e.touches.length>1||(!g.r&&rolls(g.el,n))){g=null;if(c.r)resume(c);return}
      if(busy){if(e.cancelable)e.preventDefault();return}
      if(g.fwd===n){
        step(n);g.r+=n*innerWidth;draw(g.r);
      }
      g.fwd=0;
      if(!g.r){main=box();for(const k in panes)align(panes[k].el)}
      g.on=true;g.x+=Math.sign(x)*8;main.classList.remove('view-in','view-back');main.style.willChange='transform';
    }
    if(e.cancelable)e.preventDefault();
    g.d=g.r+t.clientX-g.x;
    // 더 넘길 쪽이 없으면 조금만 따라오다 돌아간다
    if(!beside(g.d<0?1:-1))g.d*=.3;
    g.p.push([t.clientX,e.timeStamp]);if(g.p.length>5)g.p.shift();
    g.f||=requestAnimationFrame(()=>{if(g?.on){g.f=0;draw(g.d)}});
  },{passive:false});
  document.addEventListener('touchcancel',()=>{
    const c=g;g=null;
    if(c?.on)back(c.d);else if(c?.r)resume(c);
  },{passive:true});
  document.addEventListener('touchend',e=>{
    const c=g;g=null;
    if(!c)return;
    if(!c.on){
      // 움직이던 화면을 세우려고 댄 손은 누른 것으로 치지 않는다
      if(Math.abs(c.r)>24&&e.cancelable)e.preventDefault();
      if(c.r)resume(c);
      return;
    }
    const d=c.d,m=d-c.r,n=d<0?1:-1,q=c.p[0],l=c.p.at(-1),v=e.timeStamp-l[1]>90?0:(l[0]-q[0])/Math.max(1,l[1]-q[1]);
    const over=Math.abs(d)>Math.min(innerWidth*.25,180)&&v*d>=0,flick=Math.abs(v)>.25&&v*d>0&&Math.abs(m)>12;
    (d&&beside(n)&&m*d>0&&(over||flick)?go(n,d,v):back(d,v)).catch(console.error);
  },{passive:false});
  return api;
}
