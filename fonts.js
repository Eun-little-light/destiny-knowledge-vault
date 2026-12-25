/* 글꼴 정보를 화면을 막지 않고 받는다. media="print"로 받아 두었다가 다 오면 켠다
   (loadCSS 방식, https://github.com/filamentgroup/loadCSS. 이 사이트는 HTML 안의 onload를 막아 두어 파일로 둔다) */
for(const l of document.querySelectorAll('link[data-late]')){const on=()=>{l.media='all'};l.addEventListener('load',on);if(l.sheet)on()}
