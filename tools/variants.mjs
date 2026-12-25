// 화면 크기별 사진 만들기. 원본은 건드리지 않고 작은 WebP를 따로 둔다 (sharp: https://github.com/lovell/sharp)
// 쓰는 법: npm i sharp && node variants.mjs <사이트 폴더> <금고|업적|차원문>
import sharp from 'sharp';import fs from 'fs';import path from 'path'
const [,,root,site]=process.argv,jobs=[]
const add=(src,out,w,q=82)=>{src=path.join(root,src);out=path.join(root,out);if(!fs.existsSync(out)||fs.statSync(out).mtimeMs<fs.statSync(src).mtimeMs)jobs.push([src,out,w,q])}
const pics=d=>fs.readdirSync(path.join(root,d)).filter(f=>/\.(jpe?g|png|webp)$/.test(f)),stem=f=>f.replace(/\.\w+$/,'')
if(site==='금고'){
  for(const d of ['','hero/','key/','chronicles/','cut/'])for(const f of pics('img/'+d)){
    if(d===''&&!/\.jpg$/.test(f))continue
    add('img/'+d+f,'img/w1280/'+d+f+'.webp',1280)
    if(d===''||d==='key/'||d==='chronicles/')add('img/'+d+f,'img/w640/'+d+f+'.webp',640)
  }
  for(const f of pics('img/badge'))if(/^\d/.test(f))add('img/badge/'+f,'img/w640/badge/'+f+'.webp',640,90)
}else if(site==='업적'){for(const f of pics('art'))for(const w of [640,960,1280,1920])add('art/'+f,`art/w${w}/${f}.webp`,w)
}else if(site==='차원문'){for(const f of pics('img/bg'))if(!/-[sml]\.webp$/.test(f)){add('img/bg/'+f,'img/bg/'+stem(f)+'-m.webp',1280);if((await sharp(path.join(root,'img/bg',f)).metadata()).width>1920)add('img/bg/'+f,'img/bg/'+stem(f)+'-l.webp',1920)}}
for(const j of jobs)fs.mkdirSync(path.dirname(j[1]),{recursive:true})
const n=jobs.length;await Promise.all(Array.from({length:4},async()=>{for(let j;j=jobs.pop();)await sharp(j[0]).resize({width:j[2],withoutEnlargement:true}).toColorspace('srgb').webp({quality:j[3],smartSubsample:true}).toFile(j[1])}))
console.log(site,n)
