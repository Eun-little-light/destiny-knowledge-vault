/* 그림을 못 받으면 빈 칸을 치우거나(data-gone) 대신할 그림을 넣는다(data-alt) */
addEventListener('error',e=>{const t=e.target;if(t?.tagName!=='IMG')return;if(t.hasAttribute('data-gone'))t.remove();else if(t.dataset.alt){const s=t.dataset.alt;delete t.dataset.alt;t.src=s}},true);
/* 새로고침한 화면이 지난번에 쓴 데이터 파일을 미리 받는다 */
if(/^https?:$/.test(location.protocol))try{for(const n of (JSON.parse(localStorage.getItem('bnPre')||'{}')[location.hash.slice(1).split('/')[0]||'home']||[]))if(/^[\w-]+$/.test(n)){const l=document.createElement('link');l.rel='preload';l.as='script';l.href='data/'+n+'.js';document.head.append(l)}}catch{}
