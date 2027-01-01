// Legacy photos remain UUID strings; videos use a typed reference in the same JSON array.
export const videoRef=id=>'video:'+id
const idFormat=/^[0-9a-f-]{36}$/
export const isVideo=ref=>typeof ref==='string'&&ref.startsWith('video:')&&idFormat.test(ref.slice(6))
export const videoId=ref=>ref.slice(6)
export const validMedia=ref=>typeof ref==='string'&&(idFormat.test(ref)||isVideo(ref))
export const MAX_VIDEO=50000000
export const MAX_POSTER=1500000

// Progressive H.264 MP4 only. Remove common ISO-BMFF container metadata in-place,
// preserving file size and sample offsets. This does not transcode video/audio samples.
export function sanitizeMP4(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const str=(i,n=4)=>String.fromCharCode(...bytes.subarray(i,i+n))
 const forbidden=new Set(['udta','meta','uuid','free','skip','wide','loci','©xyz','ilst','keys','XMP_','xml ','bxml'])
 const containers=new Set(['moov','trak','mdia','minf','stbl','edts','dinf'])
 const tracks=[]
 let boxes=0,hasFtyp=false,hasMoov=false,hasMdat=false
 function free(i,p,end){
  bytes.set([102,114,101,101],i+4)
  bytes.fill(0,p,end)
 }
 function walk(start,end,depth=0,track=null){
  if(depth>8)throw Error('MP4 nesting')
  for(let i=start;i<end;){
   if(++boxes>12000||i+8>end)throw Error('MP4 boxes')
   const type=str(i+4);let size=view.getUint32(i),header=8
   if(size===1){if(i+16>end)throw Error('MP4 length');const large=view.getBigUint64(i+8);if(large>BigInt(end-i))throw Error('MP4 length');size=Number(large);header=16}
   else if(size===0)size=end-i
   if(size<header||i+size>end)throw Error('MP4 length')
   const payload=i+header,next=i+size
   if(forbidden.has(type))free(i,payload,next)
   else if(depth===0&&type==='ftyp'){
    if(hasFtyp||next-payload<8||(next-payload)%4!==0||str(payload)==='qt  ')throw Error('MP4 brand')
    const brands=[str(payload)];for(let j=payload+8;j<next;j+=4)brands.push(str(j))
    if(!brands.some(b=>b==='isom'||/^iso[2-9]$/.test(b)||['mp41','mp42','avc1','M4V ','MSNV'].includes(b)))throw Error('MP4 brand')
    hasFtyp=true
   }else if(depth===0&&type==='mdat'){if(size===header)throw Error('MP4 data');hasMdat=true}
   else if(type==='moof'||type==='mvex'||type==='mfra')throw Error('Fragmented MP4')
   else if(containers.has(type)){
    let child=track
    if(type==='moov'){if(depth!==0||hasMoov)throw Error('MP4 moov');hasMoov=true}
    if(type==='trak'){child={handler:'',codecs:[]};tracks.push(child)}
    walk(payload,next,depth+1,child)
   }else if(['mvhd','tkhd','mdhd'].includes(type)){
    if(payload+4>next)throw Error('MP4 header')
    const version=bytes[payload],length=version===0?8:version===1?16:0
    if(!length||payload+4+length>next)throw Error('MP4 header')
    bytes.fill(0,payload+4,payload+4+length)
   }else if(type==='hdlr'&&track){
    if(payload+24>next)throw Error('MP4 handler')
    track.handler=str(payload+8);bytes.fill(0,payload+24,next)
   }else if(type==='stsd'&&track){
    if(payload+8>next)throw Error('MP4 sample descriptions')
    const count=view.getUint32(payload+4);let j=payload+8
    if(!count||count>16)throw Error('MP4 sample descriptions')
    for(let k=0;k<count;k++){
     if(j+8>next)throw Error('MP4 sample description')
     const len=view.getUint32(j)
     if(len<8||j+len>next)throw Error('MP4 sample description')
     track.codecs.push(str(j+4));j+=len
    }
    if(j!==next)throw Error('MP4 sample descriptions')
   }else if(depth===0)throw Error('Unsupported MP4 box')
   i=next
  }
 }
 walk(0,bytes.length)
 if(!hasFtyp||!hasMoov||!hasMdat||!tracks.some(t=>t.handler==='vide')||tracks.length>3)throw Error('MP4 video')
 for(const t of tracks){
  const allowed=t.handler==='vide'?['avc1','avc3']:t.handler==='soun'?['mp4a']:[]
  if(!t.codecs.length||!t.codecs.every(c=>allowed.includes(c)))throw Error('MP4 codec')
 }
 return bytes
}

export function parseRange(value,size){
 if(!value)return null
 const match=/^bytes=(\d*)-(\d*)$/.exec(value)
 if(!match||(!match[1]&&!match[2])||size<=0)return false
 const a=match[1]===''?null:Number(match[1]),b=match[2]===''?null:Number(match[2])
 if((a!==null&&!Number.isSafeInteger(a))||(b!==null&&!Number.isSafeInteger(b)))return false
 if(a===null){if(!b)return false;return {offset:Math.max(0,size-b),length:Math.min(b,size)}}
 if(a>=size||(b!==null&&b<a))return false
 return {offset:a,length:Math.min(b===null?size-1:b,size-1)-a+1}
}

export function videoPath(path){
 const m=/^\/(admin\/)?(video|video-poster)\/([0-9a-f-]{36})$/.exec(path)
 return m?{private:!!m[1],poster:m[2]==='video-poster',id:m[3]}:null
}
export async function serveVideo(req,bucket,route){
 const key=(route.poster?'video-poster/':'video/')+route.id
 const info=await bucket.head(key)
 if(!info)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}})
 const size=info.size
 const headers={'Cache-Control':'private, no-store','Content-Type':route.poster?'image/webp':'video/mp4','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'}
 const range=parseRange(req.headers.get('Range'),size)
 if(range===false)return new Response(null,{status:416,headers:{...headers,'Content-Range':'bytes */'+size}})
 headers['Content-Length']=String(range?range.length:size)
 if(range)headers['Content-Range']='bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+size
 if(req.method==='HEAD')return new Response(null,{status:range?206:200,headers})
 const obj=await bucket.get(key,range?{range}:undefined)
 if(!obj)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}})
 return new Response(obj.body,{status:range?206:200,headers})
}
