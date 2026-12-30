import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {api,publicPage} from './site.js'
import admin from './admin.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('migrations/0001.sql','utf8'))
const e={LIMIT:{limit:async()=>({success:true})},DB:{prepare(q){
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
 assert.deepEqual(await call(path),[data])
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
 for(const path of ['/admin','/admin/list','/admin/save','/admin/upload','/admin/translate','/admin/review']){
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
  assert.equal(normal.sample,undefined)
  assert.equal(normal.id,undefined)
 }finally{db.exec("DELETE FROM reviews WHERE id IN (-1001,42)")}
})
test('mock photo storage preserves original, gates preview until published, withdraws access',async()=>{
 const objects=new Map()
 const photos={put:async(k,v)=>objects.set(k,await new Response(v).text()),get:async k=>objects.has(k)?{body:objects.get(k)}:null,delete:async k=>objects.delete(k)}
 const env={...e,PHOTOS:photos,IMAGES:{input:body=>({output:async opts=>{
  assert.equal(body,'original')
  assert.equal(opts.format,'image/webp')
  return {response:()=>new Response('converted',{headers:{'Content-Type':opts.format}})}
 }})}}
 const upload=new Request('https://test.local/admin/upload',{method:'POST',body:'original',headers:{'Content-Length':'8'}})
 const {id}=await (await api(upload,env)).json()
 assert.equal(objects.get('original/'+id),'original')
 const image=()=>api(request('/image/'+id),env)
 assert.equal((await image()).status,404)
 const row={kind:'work',zh:'原稿',title:'Example',body:'Test',location:'Brisbane',day:'2026-12-30',photos:[id],published:true}
 const post=await (await api(request('/admin/save',row),env)).json()
 assert.equal(await (await image()).text(),'converted')
 await api(request('/admin/save',{...row,id:post.id,published:false}),env)
 assert.equal((await image()).status,404)
})
import adminHandler from './admin-entry.js'
test('admin service blocks absent config and unauthenticated access and has no public API',async()=>{
 assert.equal((await adminHandler.fetch(request('/admin'),{})).status,403)
 assert.equal((await adminHandler.fetch(request('/admin/list'),{ADMIN_CONFIG:JSON.stringify({team:'example',aud:'sample',emails:['a@example.com','b@example.com']})})).status,403)
 assert.equal((await adminHandler.fetch(request('/api/endorsements'),{})).status,404)
})
