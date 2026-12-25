// 묶는 법: npm i korean-regexp esbuild && npx esbuild tools/seek.src.mjs --bundle --minify --format=iife --target=es2020 --charset=utf8 --alias:korean-regexp=./node_modules/korean-regexp/dist/index.es.js --outfile=<사이트 폴더>/seek.js
import {getRegExp} from 'korean-regexp'
// ㄳ처럼 자판에서 저절로 붙은 자음을 푼다
const JOINED={ㄳ:'ㄱㅅ',ㄵ:'ㄴㅈ',ㄶ:'ㄴㅎ',ㄺ:'ㄹㄱ',ㄻ:'ㄹㅁ',ㄼ:'ㄹㅂ',ㄽ:'ㄹㅅ',ㄾ:'ㄹㅌ',ㄿ:'ㄹㅍ',ㅀ:'ㄹㅎ',ㅄ:'ㅂㅅ'}
const flat=s=>String(s??'').toLowerCase().replace(/\s/g,'')
// 초성(ㅇㄹㅅ)이나 쓰다 만 글자(유령 ㅅ, 화약→황)로 이름을 견주는 함수. 그런 글자가 없으면 null
function loose(q){
  const l=[...flat(q)].flatMap(c=>[...(JOINED[c]||c)]),end=l.at(-1),part=/[가-힣]/.test(end||'')&&(end.charCodeAt()-44032)%28>0
  if(!part&&!l.some(c=>/[ㄱ-ㅎ]/.test(c)))return null
  const rx=new RegExp(l.map((c,i)=>/[가-힣]/.test(c)&&!(part&&i===l.length-1)?c:getRegExp(c,{initialSearch:/[ㄱ-ㅎ]/.test(c)}).source).join(''),'i')
  return s=>rx.test(flat(s))
}
// 먼저 적은 그대로 찾고, 하나도 없을 때만 초성으로 찾는다. run(맞는지 보는 함수, 초성이면 true)
function seek(q,run,exact){
  const hits=run(exact,false),l=hits.length||!q?null:loose(q)
  return l?run(l,true):hits
}
globalThis.SEEK={loose,seek}
