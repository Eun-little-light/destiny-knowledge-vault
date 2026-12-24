/* 터치로 좌우로 밀면 화면이 손가락을 따라오고, 놓으면 옆 탭이 이어서 밀려 들어온다. 양 끝 탭은 서로 이어진다(네 사이트 공통 동작).
   main: 밀리는 화면, tabs(): 탭 주소를 순서대로, at(): 지금 탭의 차례(-1이면 밀지 않는 화면), show(): 바뀐 주소의 화면을 그린다(Promise도 됨),
   hold(n): 화면이 스스로 쪽을 넘길 수 있으면 true(n 1 다음, -1 이전) */
function tabSwipe({main,tabs,at,show,hold=()=>false}){
  const EASE='cubic-bezier(.22,.8,.3,1)',calm=matchMedia('(prefers-reduced-motion:reduce)'),shift=x=>`translate3d(${x}px,0,0)`;
  let g=null,busy=false;
  const ease=(el,a,b,ms)=>el.animate([{transform:shift(a)},{transform:shift(b)}],{duration:calm.matches?0:ms,easing:EASE,fill:'both'});
  const free=()=>{main.style.transform=main.style.willChange=main.style.visibility='';g=null};
  // 손이 닿은 곳에 스스로 옆으로 밀리는 목록이 있고 그쪽으로 더 갈 수 있으면 목록에 맡긴다
  const rolls=(el,n)=>{
    for(;el&&el!==main;el=el.parentElement){
      const room=el.scrollWidth-el.clientWidth;
      if(room>8&&/auto|scroll/.test(getComputedStyle(el).overflowX)&&(n>0?el.scrollLeft<room-2:el.scrollLeft>2))return true;
    }
    return false;
  };
  // 지금 화면의 사본을 내보내면서 새 화면을 바로 옆에 붙여 들여온다
  async function go(href,n,x,ms){
    const W=innerWidth,r=main.getBoundingClientRect(),old=main.cloneNode(true),from=[...main.querySelectorAll('*')];
    busy=true;
    // 안쪽에서 스크롤한 자리는 복사되지 않으므로 맞춰 준다
    const kept=from.map((el,i)=>el.scrollLeft||el.scrollTop?[i,el.scrollLeft,el.scrollTop]:null).filter(Boolean);
    old.removeAttribute('id');old.classList.remove('view-in','view-back');old.classList.add('gone');old.inert=true;
    old.style.cssText=`top:${r.top}px;left:${r.left-x}px;width:${r.width}px;height:${r.height}px;transform:${shift(x)}`;
    document.body.append(old);
    if(kept.length){const to=old.querySelectorAll('*');for(const [i,left,top] of kept)to[i].scrollTo({left,top,behavior:'instant'})}
    main.style.transform=shift(x+n*W);
    let slide;
    try{
      history.pushState(null,'',href);
      // 새 화면이 늦게 그려지면 앞 화면이 비치지 않게 잠시 숨긴다
      let ready=false;const shown=Promise.resolve(show()).then(()=>{ready=true});
      await Promise.race([shown,new Promise(f=>setTimeout(f,120))]);
      if(!ready){main.style.visibility='hidden';shown.finally(()=>{main.style.visibility=''})}
      main.classList.remove('view-in','view-back');
      await new Promise(f=>requestAnimationFrame(f));
      ease(old,x,-n*W,ms);slide=ease(main,x+n*W,0,ms);
      await slide.finished;
    }finally{old.remove();slide?.cancel();const v=main.style.visibility;free();main.style.visibility=v;busy=false}
  }
  main.addEventListener('touchstart',e=>{
    const t=e.touches[0];
    if(g?.on&&e.touches.length>1)return;
    // 화면 양 끝은 기기의 뒤로 가기에, 확대한 화면은 브라우저에 맡긴다
    g=!busy&&e.touches.length===1&&t.clientX>24&&t.clientX<innerWidth-24&&!(window.visualViewport?.scale>1.05)&&at()>=0&&!e.target.closest('input[type=range],input:focus,textarea')
      ?{x:t.clientX,y:t.clientY,el:e.target,d:0,p:[[t.clientX,e.timeStamp]]}:null;
  },{passive:true});
  main.addEventListener('touchmove',e=>{
    if(!g)return;
    const t=e.touches[0],x=t.clientX-g.x,y=t.clientY-g.y;
    if(!g.on){
      if(Math.hypot(x,y)<8)return;
      const n=x<0?1:-1;
      if(Math.abs(x)<Math.abs(y)*1.2||e.touches.length>1||hold(n)||rolls(g.el,n)){g=null;return}
      g.on=true;g.x+=Math.sign(x)*8;main.classList.remove('view-in','view-back');main.style.willChange='transform';
    }
    if(e.cancelable)e.preventDefault();
    g.d=t.clientX-g.x;g.p.push([t.clientX,e.timeStamp]);if(g.p.length>5)g.p.shift();
    g.f||=requestAnimationFrame(()=>{if(g?.on){g.f=0;main.style.transform=shift(g.d)}});
  },{passive:false});
  const back=()=>{
    if(!g?.on){g=null;return}
    const d=g.d;g=null;busy=true;
    const t=ease(main,d,0,260),end=()=>{t.cancel();free();busy=false};
    t.finished.then(end,end);
  };
  main.addEventListener('touchcancel',back,{passive:true});
  main.addEventListener('touchend',e=>{
    if(!g?.on){g=null;return}
    const d=g.d,n=d<0?1:-1,q=g.p[0],l=g.p.at(-1),v=e.timeStamp-l[1]>90?0:(l[0]-q[0])/Math.max(1,l[1]-q[1]);
    const fast=Math.abs(v)>.35&&Math.sign(v)===Math.sign(d);
    if(!d||!(Math.abs(d)>Math.min(innerWidth*.25,180)||(fast&&Math.abs(d)>12)))return back();
    const list=tabs(),i=at();g=null;
    go(list[(i+n+list.length)%list.length],n,d,Math.max(220,Math.min(420,(innerWidth-Math.abs(d))/Math.max(Math.abs(v),2)*.8))).catch(console.error);
  },{passive:true});
}
