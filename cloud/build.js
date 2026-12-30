import {cpSync,mkdirSync,readdirSync,rmSync} from 'node:fs'
rmSync('public',{recursive:true,force:true})
mkdirSync('public')
for(const file of [...readdirSync('..').filter(f=>f.endsWith('.html')),'styles','scripts','assets'])
 cpSync('../'+file,'public/'+file,{recursive:true})
for(const file of ['recommend.html','recommendations.html','endorsements.js'])cpSync(file,'public/'+file)
