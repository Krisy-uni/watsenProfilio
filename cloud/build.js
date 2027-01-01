import {readFileSync,writeFileSync,cpSync,mkdirSync,readdirSync,rmSync} from 'node:fs'
rmSync('public',{recursive:true,force:true})
mkdirSync('public')
for(const file of [...readdirSync('..').filter(f=>f.endsWith('.html')),'styles','scripts','assets'])
 cpSync('../'+file,'public/'+file,{recursive:true})
for(const file of ['recommend.html','recommendations.html','endorsements.js'])cpSync(file,'public/'+file)

// Defer below-the-fold static photos, including standalone project galleries.
for(const file of readdirSync('public').filter(f=>f.endsWith('.html'))){
 const path='public/'+file
 let html=readFileSync(path,'utf8')
 html=html.replace(/<img\b[^>]*>/g,tag=>{
  if(!tag.includes('src=')||tag.includes('loading=')||tag.includes('space-logo')||tag.includes('hero-image'))return tag
  if(/footer-garden|latest-image/.test(tag)||file==='recommend.html')return tag.replace('<img','<img loading="lazy" decoding="async"')
  return tag
 })
 writeFileSync(path,html)
}
