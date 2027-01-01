import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {adminPwaAsset,isAdminPwaAsset} from './admin-pwa.js'
import admin from './admin.js'

const root=new URL('./admin-public/admin/pwa/',import.meta.url)
const prefix='/admin/pwa/'
const manifest=JSON.parse(readFileSync(new URL('manifest.webmanifest',root),'utf8'))
const request=(file,method='GET')=>new Request('https://test.local'+prefix+file,{method})

test('install metadata points to Admin and authenticated same-origin assets',()=>{
 assert.equal(manifest.name,'Admin')
 assert.equal(manifest.short_name,'Admin')
 assert.equal(manifest.start_url,'/admin')
 assert.equal(manifest.scope,'/admin')
 assert.equal(manifest.display,'standalone')
 assert.match(admin,/<meta name="apple-mobile-web-app-title" content="Admin">/)
 assert.match(admin,/<link rel="manifest" href="\/admin\/pwa\/manifest.webmanifest" crossorigin="use-credentials">/)
 assert.match(admin,/<link rel="apple-touch-icon" sizes="180x180" href="\/admin\/pwa\/icon-180\.png">/)
 assert.deepEqual(manifest.icons.map(icon=>icon.sizes),['192x192','512x512'])
 for(const icon of manifest.icons)assert.ok(isAdminPwaAsset(icon.src))
 new Function(admin.split('<script>')[1].split('</script>')[0])
})

test('approved image assets are valid square PNGs at declared sizes',()=>{
 for(const size of [16,32,180,192,512,1024]){
  const image=readFileSync(new URL('icon-'+size+'.png',root))
  assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  assert.equal(image.readUInt32BE(16),size)
  assert.equal(image.readUInt32BE(20),size)
 }
})

test('installation asset handler serves only named static resources and never caches private data',async()=>{
 const binding={fetch:async req=>new Response(readFileSync(new URL(new URL(req.url).pathname.slice(prefix.length),root)),{headers:{'Cache-Control':'public,max-age=3600'}})}
 for(const file of ['manifest.webmanifest','icon-180.png']){
  const response=await adminPwaAsset(request(file),binding)
  assert.equal(response.status,200)
  assert.match(response.headers.get('Content-Type'),file.endsWith('.png')?/^image\/png$/:/^application\/manifest\+json/)
  assert.equal(response.headers.get('Cache-Control'),'private, no-store')
 }
 assert.equal((await adminPwaAsset(request('icon-180.png','HEAD'),binding)).body,null)
 assert.equal((await adminPwaAsset(request('icon-180.png','POST'),binding)).status,405)
 assert.equal((await adminPwaAsset(request('private.json'),binding)).status,404)
 assert.equal((await adminPwaAsset(request('manifest.webmanifest'),undefined)).status,404)
})
