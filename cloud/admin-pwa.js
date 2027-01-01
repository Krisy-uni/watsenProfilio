// Only these non-sensitive installation assets may be served by this binding.
// The caller must verify the existing Cloudflare Access identity before calling.
const assets = new Map([
 ['manifest.webmanifest', 'application/manifest+json; charset=utf-8'],
 ...[16,32,180,192,512,1024].map(size=>['icon-'+size+'.png','image/png'])
])
const prefix = '/admin/pwa/'
export function isAdminPwaAsset(path){
 return path.startsWith(prefix)&&assets.has(path.slice(prefix.length))
}
export async function adminPwaAsset(req,binding){
 const path=new URL(req.url).pathname
 if(!isAdminPwaAsset(path)||!binding)return new Response(null,{status:404})
 if(req.method!=='GET'&&req.method!=='HEAD')return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}})
 const res=await binding.fetch(req)
 if(!res.ok)return new Response(null,{status:res.status,headers:{'Cache-Control':'no-store'}})
 const headers=new Headers(res.headers)
 headers.set('Content-Type',assets.get(path.slice(prefix.length)))
 headers.set('Cache-Control','private, no-store')
 headers.set('X-Content-Type-Options','nosniff')
 return new Response(req.method==='HEAD'?null:res.body,{status:res.status,headers})
}
