import handler from './worker.js'
import {scheduled} from './safety.js'
export default {scheduled, async fetch(req,env){
 const url=new URL(req.url)
 if(url.pathname==='/')return Response.redirect(url.origin+'/admin',302)
 if(!url.pathname.startsWith('/admin'))return new Response(null,{status:404})
 let config
 try{config=JSON.parse(env.ADMIN_CONFIG)}catch{return new Response('Access required',{status:403})}
 return handler.fetch(req,{templates:env.templates,PWA_ASSETS:env.PWA_ASSETS,DB:env.DB,PHOTOS:env.PHOTOS,IMAGES:env.IMAGES,AI:env.AI,
   TEAM:config.team,AUD:config.aud,ADMIN_EMAIL:config.emails})
}}
