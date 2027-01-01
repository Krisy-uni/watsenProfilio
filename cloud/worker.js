import {videoPath} from './video.js'
import {createRemoteJWKSet,jwtVerify} from 'jose'
import admin from './admin.js'
import {adminPwaAsset,isAdminPwaAsset} from './admin-pwa.js'
import {publicPage,api} from './site.js'
let keys,issuer
async function authenticated(req,e){
 if(!e.TEAM || !e.AUD || !e.ADMIN_EMAIL)return false
 const iss='https://'+e.TEAM+'.cloudflareaccess.com'
 if(issuer!==iss){
  keys=createRemoteJWKSet(new URL(iss+'/cdn-cgi/access/certs'))
  issuer=iss
 }
 try{
  const {payload}=await jwtVerify(req.headers.get('Cf-Access-Jwt-Assertion')||'',keys,
   {issuer:iss,audience:e.AUD,algorithms:['RS256'],requiredClaims:['exp','email']})
  const emails=Array.isArray(e.ADMIN_EMAIL)?e.ADMIN_EMAIL:[e.ADMIN_EMAIL]
  return emails.find(email=>email.trim().toLowerCase()===payload.email.trim().toLowerCase())
 }catch{return false}
}
export default {async fetch(req,e){
 try{
  const u=new URL(req.url),p=u.pathname
  if(p.startsWith('/admin')){
   const actor=await authenticated(req,e)
   if(!actor)return new Response('Access required',{status:403})
   e={...e,actor}
   if(isAdminPwaAsset(p))return await adminPwaAsset(req,e.PWA_ASSETS)
   if(req.method!=='GET'&&!(req.method==='HEAD'&&videoPath(p))&&(req.headers.get('Origin')!==u.origin||req.headers.get('X-Watsen')!=='1'))return new Response(null,{status:403})
   if(p==='/admin')return new Response(admin,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY'}})
  }
  if(p.startsWith('/admin/')||p.startsWith('/api/')||p.startsWith('/image/')||videoPath(p))return await api(req,e)
  return await publicPage(req,e)
 }catch{return Response.json({error:'操作未完成，请重试'},{status:503})}
}}
