import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {api,publicPage} from './site.js'
import admin from './admin.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('migrations/0001.sql','utf8'))
const e={LIMIT:{limit:async()=>({success:true})},DB:{async batch(stmts){return stmts.map(s=>s.run())},prepare(q){
 const st=db.prepare(q)
 return {args:[],bind(...v){this.args=v;return this},run(){return st.run(...this.args)},all(){return {results:st.all(...this.args)}},first(){return st.get(...this.args)}}
}},ASSETS:{fetch:url=>new Response(readFileSync('..'+new URL(url).pathname,'utf8'))}}
const request=(p,b)=>new Request('https://test.local'+p,b?{method:'POST',body:JSON.stringify(b),headers:{'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(JSON.stringify(b)))}}:{})
const call=async(p,b)=>(await api(request(p,b),e)).json()
const page=async p=>(await publicPage(request(p),e)).text()
test('admin script parses',()=>{new Function(admin.split('<script>')[1].split('</script>')[0])})
test('reviews require consent and approval',async()=>{
 const path='/api/endorsements',data={name:'Example',message:'test',relationship:'Friend'}
 assert.equal((await api(request(path,data),e)).status,400)
 assert.equal((await call(path,{...data,consent:true,state:'approved'})).status,'pending')
 assert.deepEqual(await call(path),[])
 await call('/admin/review',{id:1,state:'approved'})
 db.exec("UPDATE reviews SET consent_at='2026-12-31 14:01:00' WHERE id=1")
 assert.deepEqual(await call(path),[{...data,month:'January 2027'}])
 await call('/admin/review',{id:1,state:'rejected'})
 assert.deepEqual(await call(path),[])
})
for(const kind of ['work','journal','concepts'])test(kind+' draft, publish, preview, withdraw',async()=>{
 const row={kind,zh:'私密草稿',title:'Test<'+kind+'>',body:'Exact text',location:'Brisbane',day:'2026-12-30',photos:[],featured:true}
 const {id}=await call('/admin/save',row)
 const path='/'+kind+'.html'
 assert.ok(!(await page(path)).includes(id))
 assert.equal((await api(request('/admin/upload',{}),e)).status,503)
 await call('/admin/save',{...row,id,published:true})
 for(const target of [path,'/',...(kind==='journal'?[]:['/story.html?id='+id])]){
  const html=await page(target)
  assert.ok(html.includes('Test&lt;'+kind+'&gt;'),target)
  assert.ok(!html.includes(row.zh))
 }
 await call('/admin/delete',{id})
 assert.ok(!(await page(path)).includes(id))
})
test('missing key preserves draft',async()=>assert.equal((await api(request('/admin/translate',{zh:'测试'}),e)).status,503))
import worker from './worker.js'
test('missing or invalid access credentials fail closed',async()=>{
 for(const path of ['/admin','/admin/pwa/manifest.webmanifest','/admin/pwa/icon-180.png','/admin/list','/admin/events','/admin/save','/admin/upload','/admin/translate','/admin/review']){
  const req=request(path)
  assert.equal((await worker.fetch(req,e)).status,403)
  req.headers.set('Cf-Access-Jwt-Assertion','invalid')
  assert.equal((await worker.fetch(req,{...e,TEAM:'example',AUD:'sample',ADMIN_EMAIL:'test@example.com'})).status,403)
 }
})

test('only reserved sample rows receive sample metadata',async()=>{
 db.exec("INSERT INTO reviews(id,name,relationship,message,state) VALUES(-1001,'A','Client','Example','approved'),(42,'B','Friend','Sample only · genuine','approved')")
 try{
  const [normal,example]=await call('/api/endorsements')
  assert.equal(example.sample,1)
  assert.equal(example.month,undefined)
  assert.equal(normal.sample,undefined)
  assert.equal(normal.id,undefined)
 }finally{db.exec("DELETE FROM reviews WHERE id IN (-1001,42)")}
})
test('mock photo storage preserves original, gates preview until published, withdraws access',async()=>{
 const objects=new Map()
 const photos={list:async()=>({objects:[]}),put:async(k,v)=>objects.set(k,await new Response(v).text()),get:async k=>objects.has(k)?{body:objects.get(k)}:null,delete:async k=>objects.delete(k)}
 const env={...e,PHOTOS:photos,IMAGES:{input:body=>({output:async opts=>{
  assert.equal(body,'original')
  assert.equal(opts.format,'image/webp')
  return {response:()=>new Response(Buffer.from('UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoCAAIAAgA0JaACdLoB+AADsAD+8MQL/yC5YXXI1/8gP+QH/ID/+PIAAAA=','base64'),{headers:{'Content-Type':opts.format}})}
 }})}}
 const upload=new Request('https://test.local/admin/upload',{method:'POST',body:'original',headers:{'Content-Length':'8'}})
 const {id}=await (await api(upload,env)).json()
 assert.equal(objects.get('original/'+id),'original')
 const image=()=>api(request('/image/'+id),env)
 assert.equal((await image()).status,404)
 const row={kind:'work',zh:'原稿',title:'Example',body:'Test',location:'Brisbane',day:'2026-12-30',photos:[id],published:true}
 const post=await (await api(request('/admin/save',row),env)).json()
 assert.equal(await (await image()).text().then(x=>x.slice(0,4)),'RIFF')
 const tag=(await image()).headers.get('etag')
 const cached=()=>api(new Request('https://test.local/image/'+id,{headers:{'If-None-Match':tag}}),env)
 assert.equal((await cached()).status,304)
 assert.equal((await api(request('/image/'+id+'?size=small'),env)).status,200)
 await api(request('/admin/save',{...row,id:post.id,published:false}),env)
 assert.equal((await cached()).status,404)
 assert.equal((await image()).status,404)
})
import adminHandler from './admin-entry.js'
test('admin service blocks absent config and unauthenticated access and has no public API',async()=>{
 assert.equal((await adminHandler.fetch(request('/admin'),{})).status,403)
 assert.equal((await adminHandler.fetch(request('/admin/list'),{ADMIN_CONFIG:JSON.stringify({team:'example',aud:'sample',emails:['a@example.com','b@example.com']})})).status,403)
 assert.equal((await adminHandler.fetch(request('/api/endorsements'),{})).status,404)
})
import {publicWebP} from './privacy.js'
test('private metadata removed, corrupt images rejected',()=>{
 const original=Buffer.from('UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoCAAIAAgA0JaACdLoB+AADsAD+8MQL/yC5YXXI1/8gP+QH/ID/+PIAAAA=','base64')
 const data=Buffer.concat([original,Buffer.from('EXIF'),Buffer.from([4,0,0,0]),Buffer.from('GPS!')])
 data.writeUInt32LE(data.length-8,4)
 assert.deepEqual(Buffer.from(publicWebP(Uint8Array.from(data).buffer)),original)
 assert.throws(()=>publicWebP(new ArrayBuffer(8)))
})
test('recover as separate unpublished draft and expire versions',async()=>{
 const [v]=await call('/admin/history')
 const {id}=await (await api(request('/admin/restore',{v:v.v}),{...e,PHOTOS:{}})).json()
 assert.equal(db.prepare('SELECT published FROM posts WHERE id=?').get(id).published,0)
 assert.ok((await call('/admin/events')).every(x=>x.action!=='restore'))
 db.exec("UPDATE history SET stamp=datetime('now','-31 days')")
 assert.equal((await api(request('/admin/restore',{v:v.v}),e)).status,404)
})
test('storage and daily limit stop writes',async()=>{
 const env={...e,PHOTOS:{list:async()=>({objects:[{key:'a',size:8999999999}]})},IMAGES:{}}
 const send=()=>api(request('/admin/upload',{}),env)
 assert.equal((await send()).status,413)
 db.exec("SAVEPOINT quotaFixture")
 for(let i=0;i<50;i++)db.exec("INSERT INTO events(action) VALUES('upload')")
 assert.equal((await send()).status,429)
 db.exec("ROLLBACK TO quotaFixture; RELEASE quotaFixture")
})
test('configured verification rejects missing token before saving',async()=>{
 const r=await api(request('/api/endorsements',{consent:true,name:'A',relationship:'Friend',message:'hi'}),{...e,TURNSTILE_SECRET:'mock'})
 assert.equal(r.status,403)
})
import {scheduled} from './safety.js'
test('daily private backup contains posts, reviews and page intros',async()=>{
 let backup
 await scheduled({}, {DB:{prepare:e.DB.prepare,async batch(s){return s.map(st=>st.all())}},PHOTOS:{list:async()=>({objects:[]}),put:async(k,b)=>{assert.match(k,/^backups\/[0-6]\.json$/);backup=JSON.parse(new TextDecoder().decode(b))}}})
 assert.deepEqual(Object.keys(backup),['created','posts','reviews','intros'])
 assert.ok(backup.posts.length)
})
test('Workers AI uses separate voices, sends only source and rejects truncation',async()=>{
 const zh='我只剪掉了两条烂根，没施肥。'
 const prompts=new Set()
 let reason='stop'
 const env={...e,AI:{async run(model,{messages}){
  assert.equal(model,'@cf/zai-org/glm-4.7-flash')
  assert.deepEqual(messages.slice(1),[{role:'user',content:zh}])
  prompts.add(messages[0].content)
  return {choices:[{finish_reason:reason,message:{content:"I only cut off two rotten roots and didn't fertilise."}}]}
 }}}
 for(const kind of ['journal','work','concepts']){
  const r=await api(request('/admin/translate',{zh,kind}),env)
  assert.equal(r.status,200)
 }
 assert.equal(prompts.size,3)
 reason='length'
 assert.equal((await api(request('/admin/translate',{zh}),env)).status,502)
})
test('translations continue beyond 20 and do not create publication records',async()=>{
 const count=()=>db.prepare("SELECT count(*) AS n FROM events WHERE action='translate'").get().n
 const before=count()
 let calls=0
 const env={...e,AI:{async run(){
  if(++calls===22)throw Error('quota')
  return {choices:[{finish_reason:'stop',message:{content:'I watered the garden.'}}]}
 }}}
 const send=()=>api(request('/admin/translate',{zh:'我浇了花园。'}),env)
 for(let i=0;i<21;i++)assert.equal((await send()).status,200)
 assert.equal((await send()).status,503)
 assert.equal(calls,22)
 assert.equal(count(),before)
})
test('titles accept either language and reject empty input, multiple lines and incomplete replies',async()=>{
 let output='Repotting an Agave',reason='stop'
 // Reject a mistranslated plant name before filling the title.
 const env={...e,AI:{async run(model,{messages}){
  assert.equal(messages.length,2)
  return {response:output,finish_reason:reason}
 }}}
 const send=(text,kind='journal')=>api(request('/admin/title',{text,kind}),env)
 assert.equal((await send(' ')).status,400)
 for(const kind of ['journal','work','concepts']){
  assert.deepEqual(await (await send('今天给龙舌兰换盆。',kind)).json(),{title:output})
 }
 output='Dragon Fruit Roots';assert.equal((await send('今天给龙舌兰换盆。')).status,502)
 output='One\nTwo'
 assert.equal((await send('I repotted an agave.')).status,502)
 output='Repotting';reason='length'
 assert.equal((await send('I repotted an agave.')).status,502)
})
test('private previews use publication templates without publishing, logging drafts or running scripts',async()=>{
 const templates={journal:readFileSync('../journal.html','utf8'),work:readFileSync('../project.html','utf8'),concepts:readFileSync('../design-mediterranean-courtyard.html','utf8')}
 const photo=crypto.randomUUID()
 const count=()=>db.prepare('SELECT count(*) AS n FROM posts').get().n
 const before=count()
 for(const kind of Object.keys(templates)){
  const r=await api(request('/admin/preview',{kind,title:'A & B',body:'Top\n\nBottom<script>alert(1)</script>',location:'The Gap',day:'2026-12-31',photos:[photo]}),{...e,templates})
  const {html}=await r.json()
  assert.match(html,kind==='journal'?/journey-preview-body/:/class="project-story"/)
  assert.ok(html.includes('/admin/image/'+photo))
  assert.ok(html.includes('Top\n\nBottom&lt;script&gt;'))
  assert.ok(!html.includes('<script'))
  assert.ok(html.includes('https://www.watsenspace.workers.dev/styles/'))
 }
 assert.equal(count(),before)
})
test('AI buttons show progress, busy hints, success, cancellation and inline errors',async()=>{
 const el=textContent=>({textContent,setAttribute(){},removeAttribute(){}})
 const elements={suggestTitle:el('AI 拟标题'),translate:el('翻译成澳洲英语'),translateHint:el(''),suggestTitleHint:el('')}
 const setup=new Function('$','statusLine','setTimeout','clearTimeout','let busy=false;'+admin.slice(admin.indexOf('const aiButtons='),admin.indexOf('function action(fn)'))+';return aiAction')
 const wrap=setup(k=>elements[k.slice(1)],el(''),()=>0,()=>{})
 const event={preventDefault(){}}
 for(const key of ['suggestTitle','translate']){
  const b=elements[key],other=elements[key==='translate'?'suggestTitle':'translate']
  b.id=key;other.id=key==='translate'?'suggestTitle':'translate'
  let finish
  const pending=wrap(b,()=>new Promise(resolve=>finish=resolve))(event)
  assert.equal(b.disabled,true)
  assert.match(b.textContent,/中…/)
  await wrap(other,()=>assert.fail())(event)
  assert.match(elements[other.id+'Hint'].textContent,/请等待/)
  finish(true);await pending
  assert.match(b.textContent,/✓ 已/)
  assert.equal(b.disabled,false)
  await wrap(b,()=>false)(event)
  assert.doesNotMatch(b.textContent,/✓/)
  await wrap(b,()=>{throw Error('请填写正文')})(event)
  assert.equal(elements[key+'Hint'].textContent,'请填写正文')
  assert.equal(b.disabled,false)
 }
})
import {render as renderDates} from './render.js'
test('Latest uses consistent dates and category labels without changing sort keys',()=>{
 const rows=['journal','work','concepts'].map((kind,i)=>({kind,id:'x',day:['2026-12-31','2026-11-12','2026-11-05'][i],location:'The Gap',photos:'[]',title:'Example',body:'Text'}))
 const html=renderDates(readFileSync('../index.html','utf8'),'index',rows)
 assert.deepEqual([...html.matchAll(/class="latest-date">([^<]+)/g)].map(m=>m[1]),['31 DEC 2026 · Plant Note','12 NOV 2026 · Garden Project','05 NOV 2026 · Design Idea'])
 assert.ok(html.includes('data-date="2026-12-31"'))
 assert.ok(renderDates('<main></main>','story',[{...rows[1],location:''}]).includes('class="project-meta">Published 12 NOV 2026'))
 assert.ok(renderDates('<div class="journey-list">','journal',[rows[0]]).includes('The Gap · 31 DEC 2026'))
})
test('admin has an explicit confirmed Access sign-out and refreshes restored pages',()=>{
 assert.match(admin,/id="logout">退出登录/)
 assert.ok(admin.includes("location.replace('/cdn-cgi/access/logout')"))
 assert.ok(admin.includes('if(event.persisted)location.reload()'))
})
test('admin storage footer shows usage without a separate panel or object identifiers',async()=>{
 assert.ok(admin.includes('<footer><small aria-live="polite" id="usage">媒体存储空间'))
 assert.ok(!admin.includes("['storage','照片空间']"))
 const PHOTOS={list:async()=>({objects:[{key:'original/private',size:80000000},{key:'web/private',size:40000000}]})}
 const r=await api(request('/admin/storage'),{...e,PHOTOS})
 assert.deepEqual(await r.json(),{total:120000000})
})
test('only successful publications are recorded, preserving titles across edits',async()=>{
 const before=db.prepare('SELECT count(*) n FROM events').get().n
 const row={kind:'journal',title:'First',zh:'',body:'Example',photos:[],location:'',day:'2026-12-31'}
 const {id}=await call('/admin/save',row)
 await call('/admin/save',{...row,id,published:true,title:''})
 assert.equal(db.prepare('SELECT count(*) n FROM events').get().n,before)
 await call('/admin/save',{...row,id,published:true})
 await call('/admin/save',{...row,id,published:true,title:'Second'})
 await call('/admin/save',{...row,id,title:'Private draft'})
 const records=await call('/admin/events')
 assert.deepEqual(records.slice(0,3).map(r=>r.title),['Second','Second','First'])
 assert.deepEqual(records.slice(0,3).map(r=>r.action),['withdraw','update','publish'])
 assert.equal(records[1].changes,'标题')
 assert.equal(db.prepare('SELECT count(*) n FROM events').get().n,before+3)
})
test('publication changes use verified actors and ignore drafts, private edits and unchanged clicks',async()=>{
 const first='one@example.org',second='two@example.org'
 const save=async(actor,row)=>(await api(request('/admin/save',row),{...e,actor})).json()
 const row={title:'Garden',kind:'work',day:'2026-12-31',zh:'',body:'First',location:'',photos:[],published:true,actor:'spoof'}
 const {id}=await save(first,row)
 await save(second,{...row,id,zh:'私人草稿'})
 await save(second,{...row,id,body:'New',location:'The Gap'})
 await save(first,{...row,id,published:false})
 await save(second,{...row,id,published:false})
 await save(first,{...row,id})
 await api(request('/admin/delete',{id}),{...e,actor:second})
 const records=(await call('/admin/events')).slice(0,5)
 assert.deepEqual(records.map(r=>r.action),['remove_live','republish','withdraw','update','publish'])
 assert.deepEqual(records.map(r=>r.actor),[second,first,first,second,first])
 assert.equal(records[3].changes,'正文、地点')
 assert.ok(!JSON.stringify(records).includes('私人草稿'))
})
test('trash contains only deletions, versions are scoped and recovery is one time',async()=>{
 const row={title:'Test',kind:'work',day:'2027-01-01',zh:'',body:'First',location:'',photos:[]}
 const {id}=await call('/admin/save',row)
 const versions=()=>call('/admin/history?post='+id)
 await call('/admin/save',{...row,id,published:true})
 assert.equal((await versions()).length,0)
 await call('/admin/save',{...row,id,body:'New',published:true})
 assert.equal((await versions()).length,1)
 assert.ok((await call('/admin/history')).every(x=>x.action==='delete'))
 await call('/admin/delete',{id})
 const [{v}]=await call('/admin/history')
 assert.equal((await call('/admin/restore',{v})).id,id)
 assert.ok(!(await call('/admin/history')).some(r=>r.v===v))
 assert.equal((await api(request('/admin/restore',{v}),e)).status,404)
 assert.equal((await versions()).length,1)
 assert.equal(db.prepare('SELECT published FROM posts WHERE id=?').get(id).published,0)
})

import {pages,defaults} from './intro.js'
test('page intros preview safely and publish independently with revision control',async()=>{
 const intros=Object.fromEntries(Object.keys(pages).map(k=>[k,readFileSync((k.startsWith('recommend')?'':'../')+k+'.html','utf8')]))
 const env={...e,templates:{intros},actor:'editor',PHOTOS:{head:async()=>true,get:async()=>({body:'webp'})}}
 const send=async b=>api(request('/admin/intro',b),env)
 const photo=crypto.randomUUID()
 for(const key in pages){
  const original=defaults(intros[key])
  const data={...original,body:'Test <script> & $1',title:'Title '+key}
  const payload={page:key,revision:0,mode:'preview',data}
  const image=['index','concepts','work'].includes(key)
  if(image)data.photo=photo
  else assert.equal((await send({...payload,data:{...data,photo}})).status,400)
  const {html}=await (await send(payload)).json()
  assert.ok(html.includes('Test &lt;script&gt; &amp; $1'))
  assert.equal(html.includes('/admin/image/'+photo),image)
  assert.ok(!html.includes('<script>'))
  assert.equal(db.prepare('SELECT count(*) AS n FROM page_intro WHERE page=?').get(key).n,0)
  payload.mode='publish'
  assert.equal((await send(payload)).status,200)
  assert.equal((await send(payload)).status,409)
  const live=await (await publicPage(request('/'+key+'.html'),{...env,ASSETS:{fetch:()=>new Response(intros[key])}})).text()
  assert.ok(live.includes(data.title)&&live.includes('Test &lt;script&gt;'))
  assert.equal(live.includes('/image/'+photo),image)
  assert.equal((await send({...payload,revision:1,data:original})).status,200)
 }
 assert.equal((await api(request('/image/'+photo),env)).status,404)
 assert.equal(db.prepare("SELECT count(*) AS n FROM events WHERE target LIKE '%页面介绍%' AND actor='editor'").get().n,14)
})
test('endorsements arrive in HTML with one query and only approved escaped content',async()=>{
 await call('/admin/list')
 const html=readFileSync('recommendations.html','utf8')
 let count=0
 const env={DB:{prepare(q){count++;return e.DB.prepare(q)}},ASSETS:{fetch:()=>new Response(html)}}
 db.exec("INSERT INTO reviews(id,name,relationship,message,state) VALUES(901,'A&B','Friend','<script>bad</script>','approved'),(902,'Hidden','Client','pending-secret','pending')")
 try{
  const res=await publicPage(request('/recommendations.html'),env)
  const body=await res.text()
  assert.equal(count,1)
  assert.match(body,/A&amp;B/)
  assert.match(body,/&lt;script&gt;bad&lt;\/script&gt;/)
  assert.doesNotMatch(body,/pending-secret|endorsements\.js|Loading endorsements/)
  assert.match(body,/Leave an endorsement/)
  const data={...defaults(html),title:'Unpublished preview title'}
  const preview=await api(request('/admin/intro',{page:'recommendations',revision:0,mode:'preview',data}),{...e,templates:{intros:{recommendations:html}}})
  const result=await preview.json()
  assert.match(result.html,/Unpublished preview title/)
  assert.match(result.html,/A&amp;B/)
  assert.doesNotMatch(result.html,/Endorsements preview|pending-secret|<script>/)
  assert.equal(result.html.split('<div class="endorsement-list">')[1].split('</section>')[0],body.split('<div class="endorsement-list">')[1].split('</section>')[0])
 }finally{db.exec('DELETE FROM reviews WHERE id IN (901,902)')}
})


test('large archive returns only the requested rows and searches complete text',async()=>{
 await call('/admin/list')
 db.exec('SAVEPOINT perf')
 try{
  const insert=db.prepare("INSERT INTO posts(id,kind,zh,title,body,location,day,photos,featured,published) VALUES(?,?,'private',?,?,'The Gap','2027-01-01','[]',1,1)")
  for(let i=0;i<500;i++)insert.run('10000000-0000-4000-8000-'+String(i).padStart(12,'0'),'journal','Note '+i,'green '.repeat(240)+(i===499?'needle499':''))
  for(let i=0;i<12;i++)insert.run('20000000-0000-4000-8000-'+String(i).padStart(12,'0'),'work','Work '+i,'red '.repeat(250)+(i===11?'rareword':''))
  const html=await page('/journal.html?page=2')
  const cards=s=>[...s.matchAll(/<a [^>]*class="(?:journey-row|latest-item)/g)].length
  assert.equal(cards(html),4)
  assert.ok(!html.includes('needle499'))
  assert.ok(html.includes('total=505'))
  assert.ok(html.includes('journey-10000000-0000-4000-8000-000000000008'))
  const deep=await page('/journal.html?entry=10000000-0000-4000-8000-000000000499')
  assert.match(deep,/needle499/)
  assert.equal(cards(await page('/journal.html?q=needle499')),1)
  assert.equal(cards(await page('/journal.html?q=doesnotexist')),0)
  assert.equal(cards(await page('/journal.html?page=127')),1)
  assert.equal(cards(await page('/work.html')),3)
  assert.equal(cards(await page('/work.html?view=all&page=2')),6)
  assert.equal(cards(await page('/work.html?view=all&q=rareword')),1)
  assert.equal(cards(await page('/concepts.html?view=all&page=2')),1)
  const home=await page('/')
  assert.doesNotMatch(home,/fetch\(card.pathname\)|needle499/)
  for(const s of [html,home,await page('/work.html?view=all'),await page('/concepts.html')]){
   for(const m of s.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1])
  }
  const old=renderDates(readFileSync('../journal.html','utf8'),'journal',db.prepare("SELECT * FROM posts WHERE kind='journal' AND published=1").all())
  console.log('Journal HTML bytes:',Buffer.byteLength(old),Buffer.byteLength(html))
 }finally{db.exec('ROLLBACK TO perf; RELEASE perf')}
})
test('optional small display copy is separate from original and full display file',async()=>{
 const small=Buffer.from('UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoCAAIAAgA0JaACdLoB+AADsAD+8MQL/yC5YXXI1/8gP+QH/ID/+PIAAAA=','base64')
 const bytes=Buffer.concat([small,Buffer.from('original')])
 const files=new Map()
 const env={...e,PHOTOS:{list:async()=>({objects:[]}),put:async(k,b)=>files.set(k,Buffer.from(b)),get:async k=>files.has(k)?{body:files.get(k)}:null},IMAGES:{input:()=>({output:async()=>({response:()=>new Response(small,{headers:{'Content-Type':'image/webp'}})})})}}
 const req=new Request('https://test.local/admin/upload?small='+small.length,{method:'POST',headers:{'Content-Length':String(bytes.length)},body:bytes})
 const {id}=await (await api(req,env)).json()
 assert.equal(files.get('original/'+id).toString(),'original')
 assert.deepEqual(files.get('small/'+id),small)
 assert.ok(files.has('web/'+id))
 assert.equal((await api(request('/image/'+id+'?size=small'),env)).status,404)
})

// Synthetic silent green frame generated with ffmpeg; no user media.
import {sanitizeMP4,parseRange} from './video.js'
import {render,card} from './render.js'
const testVideo=Buffer.from('AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAOfbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAAfQAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAqB0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAAfQAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAEAAAAAwAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAH0AAAIAAABAAAAAAIYbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAoAAAAFABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABw21pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAYNzdGJsAAAAv3N0c2QAAAAAAAAAAQAAAK9hdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAEAAMABIAAAASAAAAAAAAAABFUxhdmM2MS4xOS4xMDEgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAANWF2Y0MBZAAK/+EAGGdkAAqs2UR7ARAAAAMAEAAAAwFA8SJZYAEABmjr48siwP34+AAAAAAQcGFzcAAAAAEAAAABAAAAFGJ0cnQAAAAAAAAwwAAAAAAAAAAYc3R0cwAAAAAAAAABAAAABQAABAAAAAAUc3RzcwAAAAAAAAABAAAAAQAAADhjdHRzAAAAAAAAAAUAAAABAAAIAAAAAAEAABQAAAAAAQAACAAAAAABAAAAAAAAAAEAAAQAAAAAHHN0c2MAAAAAAAAAAQAAAAEAAAAFAAAAAQAAAChzdHN6AAAAAAAAAAAAAAAFAAAC2gAAAA4AAAAMAAAADAAAAAwAAAAUc3RjbwAAAAAAAAABAAADzwAAAIt1ZHRhAAAAg21ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAG1kaXJhcHBsAAAAAAAAAAAAAAAAVmlsc3QAAAAqqW5hbQAAACJkYXRhAAAAAQAAAABQUklWQVRFIFRFU1QgVElUTEUAAAAkqXRvbwAAABxkYXRhAAAAAQAAAABMYXZmNjEuNy4xMDMAAAAIZnJlZQAAAxRtZGF0AAACrgYF//+q3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE2NCByMzEwOCAzMWUxOWY5IC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAyMyAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTEgcmVmPTMgZGVibG9jaz0xOjA6MCBhbmFseXNlPTB4MzoweDExMyBtZT1oZXggc3VibWU9NyBwc3k9MSBwc3lfcmQ9MS4wMDowLjAwIG1peGVkX3JlZj0xIG1lX3JhbmdlPTE2IGNocm9tYV9tZT0xIHRyZWxsaXM9MSA4eDhkY3Q9MSBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21hX3FwX29mZnNldD0tMiB0aHJlYWRzPTEgbG9va2FoZWFkX3RocmVhZHM9MSBzbGljZWRfdGhyZWFkcz0wIG5yPTAgZGVjaW1hdGU9MSBpbnRlcmxhY2VkPTAgYmx1cmF5X2NvbXBhdD0wIGNvbnN0cmFpbmVkX2ludHJhPTAgYmZyYW1lcz0zIGJfcHlyYW1pZD0yIGJfYWRhcHQ9MSBiX2JpYXM9MCBkaXJlY3Q9MSB3ZWlnaHRiPTEgb3Blbl9nb3A9MCB3ZWlnaHRwPTIga2V5aW50PTI1MCBrZXlpbnRfbWluPTEwIHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9NDAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4wMACAAAAAJGWIhAAQ//7mwPmWVQ1Xf/ZiPAeAtIuUl4pI6sKIl5Xd7NohwQAAAApBmiRsQ3/+p+5AAAAACEGeQniHfwr5AAAACAGeYXRDfw3oAAAACAGeY2pDfw3p','base64')
const testPoster=Buffer.from('UklGRk4AAABXRUJQVlA4IEIAAACQAwCdASpAADAAPpFIoEwlpCMiIqgAsBIJZwB2AAAqNMY4fBmAAP7u09//xbn7ddIf//i0OtDrQ0R7zGN5hAAAAAA=','base64')
test('MP4 metadata is stripped without changing byte offsets; malformed files fail closed',()=>{
 const bytes=Buffer.from(testVideo)
 assert.ok(bytes.includes('PRIVATE TEST TITLE'))
 sanitizeMP4(bytes)
 assert.equal(bytes.length,testVideo.length)
 assert.ok(!bytes.includes('PRIVATE TEST TITLE'))
 assert.throws(()=>sanitizeMP4(Buffer.alloc(100)))
 assert.deepEqual(parseRange('bytes=-5',100),{offset:95,length:5})
 assert.equal(parseRange('bytes=100-',100),false)
})
test('video upload, draft protection, publication, seeking, poster and withdrawal',async()=>{
 const objects=new Map()
 const bucket={
  list:async()=>({objects:[...objects].map(([key,b])=>({key,size:b.length}))}),
  put:async(k,v)=>objects.set(k,Buffer.from(v)),
  head:async k=>objects.has(k)?{size:objects.get(k).length}:null,
  get:async(k,opts)=>{const b=objects.get(k);if(!b)return null;const r=opts?.range;return {body:r?b.subarray(r.offset,r.offset+r.length):b}},
  delete:async k=>objects.delete(k)
 }
 const env={...e,PHOTOS:bucket}
 const endpoint='/admin/upload-video?poster='+testPoster.length+'&format=webp'
 const upload=body=>api(new Request('https://test.local'+endpoint,{method:'POST',body,headers:{'Content-Length':String(body.length)}}),env)
 assert.equal((await upload(Buffer.concat([testPoster,Buffer.alloc(50)]))).status,422)
 assert.equal(objects.size,0)
 const res=await upload(Buffer.concat([testPoster,testVideo]))
 assert.equal(res.status,200)
 const {id:ref}=await res.json(),vid=ref.slice(6)
 assert.ok(ref.startsWith('video:'))
 const url='/video/'+vid,poster='/video-poster/'+vid
 const get=(p,headers={},method='GET')=>worker.fetch(new Request('https://test.local'+p,{headers,method}),env)
 assert.equal((await get(url)).status,404)
 assert.equal((await get(poster)).status,404)
 assert.equal((await get('/admin'+url)).status,403)
 const row={kind:'work',zh:'draft',title:'Video',body:'A garden',location:'Brisbane',day:'2026-12-30',photos:[ref],published:false}
 const {id}=await (await api(request('/admin/save',row),env)).json()
 assert.equal((await get(url)).status,404)
 await api(request('/admin/save',{...row,id,published:true}),env)
 assert.equal((await get(poster)).headers.get('content-type'),'image/webp')
 const full=await get(url)
 assert.equal(full.status,200);assert.equal(full.headers.get('content-type'),'video/mp4')
 assert.ok(!Buffer.from(await full.arrayBuffer()).includes('PRIVATE TEST TITLE'))
 const part=await get(url,{Range:'bytes=0-9'})
 assert.equal(part.status,206);assert.equal(part.headers.get('content-range'),'bytes 0-9/'+testVideo.length)
 assert.equal((await part.arrayBuffer()).byteLength,10)
 assert.equal((await get(url,{Range:'bytes=999999-'})).status,416)
 assert.equal((await get(url,{},'HEAD')).headers.get('content-length'),String(testVideo.length))
 await api(request('/admin/save',{...row,id,published:false}),env)
 assert.equal((await get(url,{Range:'bytes=0-9'})).status,404)
 assert.equal((await get(poster)).status,404)
})
test('all three post types keep static covers and render videos only in detail',()=>{
 const vid='video:00000000-0000-0000-0000-000000000001',photo='00000000-0000-0000-0000-000000000002'
 for(const kind of ['journal','work','concepts']){
  const row={id:'test',kind,title:'Garden',body:'Example',photos:JSON.stringify([vid,photo])}
  const listing=card(row,kind==='journal')
  assert.ok(listing.includes('/image/'+photo));assert.ok(!listing.includes('<video'))
  assert.ok(card({...row,photos:JSON.stringify([vid])}).includes('/video-poster/'))
  const html=render(kind==='journal'?'<div class="journey-list">':'<main></main>',kind==='journal'?'journal':'story',[row])
  assert.ok(html.includes('<video controls playsinline preload="none"'));assert.ok(!html.includes('autoplay'))
 }
})
