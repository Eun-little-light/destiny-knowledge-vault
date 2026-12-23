/* 지난번 로그인 닉네임을 글이 다 불러와지기 전에 먼저 띄운다 */
      if(/^https?:$/.test(location.protocol))try{const g=JSON.parse(localStorage.getItem('bnGuardian')||'null'),b=document.getElementById('gd-n');if(g&&g.name){b.textContent=g.name;b.lang='ko';b.classList.add('is-name');b.removeAttribute('aria-label')}}catch{}
