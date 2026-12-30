// Retain only still-image pixel chunks. Never send EXIF, XMP, profiles or trailing data.
export function publicWebP(buffer){
 const bytes=new Uint8Array(buffer),view=new DataView(buffer)
 const type=i=>String.fromCharCode(...bytes.subarray(i,i+4))
 if(type(0)!=='RIFF'||type(8)!=='WEBP'||view.getUint32(4,true)!==buffer.byteLength-8)throw Error('WebP')
 let end=12,pixels=0
 for(let i=12;i<bytes.length;){
  const kind=type(i),len=view.getUint32(i+4,true),next=i+8+len+(len%2)
  if(next>bytes.length)throw Error('length')
  if(['VP8 ','VP8L','VP8X','ALPH'].includes(kind)){
   if(kind==='VP8X'){
    if(len!==10)throw Error('header')
    bytes[i+8]&=16
   }
   if(kind==='VP8 '||kind==='VP8L')pixels++
   bytes.copyWithin(end,i,next)
   end+=next-i
  }
  i=next
 }
 if(pixels!==1)throw Error('still images only')
 view.setUint32(4,end-8,true)
 return buffer.slice(0,end)
}
export async function human(req,e,token){
 if(!e.TURNSTILE_SECRET||typeof token!=='string'||!token||token.length>2048)return false
 const res=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
  method:'POST',body:new URLSearchParams({secret:e.TURNSTILE_SECRET,response:token}),
  signal:AbortSignal.timeout(8000)})
 if(!res.ok)return false
 const v=await res.json()
 return v.success===true&&v.hostname===new URL(req.url).hostname&&v.action==='endorsement'
}
