export const pages={index:'Home',work:'Work',concepts:'Designs',journal:'Journal',recommendations:'Endorsements',contact:'Contact',recommend:'Leave an endorsement'}
const top=/<main\b[\s\S]*?<\/section>/
const line=/<(p|h1)\b([^>]*)>([\s\S]*?)<\/\1>/g
const cover=/<img\b[^>]*>/
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replace(/\r?\n/g,'<br>')
export function defaults(html){
 const block=html.match(top)[0]
 const [label,title,body,note='']=[...block.matchAll(line)].map(m=>m[3].replace(/<br>/g,'\n').replace(/<[^>]*>/g,'').replace(/^“|”$/g,''))
 return {label,title,body,note,photo:'',alt:block.match(cover)?.[0].match(/alt="([^"]*)"/)?.[1]||''}
}
export function applyIntro(html,data,preview=false){
 if(!data)return html
 const keys=['label','title','body','note']
 const image=data.photo?'<img class="hero-image" style="display:block;width:100%;height:auto;max-height:min(65vh,600px);object-fit:contain;aspect-ratio:auto" src="'+(preview?'/admin':'')+'/image/'+data.photo+'" alt="'+escape(data.alt||data.title)+'">':''
 return html.replace(top,block=>{
  const original=defaults(html)
  if(image)block=block.replace('class="work-intro-image"','class="work-intro-image" style="aspect-ratio:auto"').replace(cover,()=>image)
  else if(original.alt&&data.alt!==original.alt)block=block.replace(cover,img=>img.replace(/alt="[^"]*"/,()=>'alt="'+escape(data.alt)+'"'))
  let i=0
  return block.replace(line,(all,tag,attrs,inner)=>{
   const key=keys[i++]
   if(!key||data[key]===original[key])return all
   const value=escape(data[key])
   const text=inner.includes('aria-hidden="true"')?inner.replace(/<\/span>[^<]+<span|<span class="quote-text">[^<]+<\/span>/,s=>s.startsWith('</')?'</span>'+value+'<span':'<span class="quote-text">'+value+'</span>'):value
   const style=' style="overflow-wrap:anywhere;'+(tag==='h1'?'white-space:normal;text-wrap:balance;':'')+'"'
   return '<'+tag+attrs+style+'>'+text+'</'+tag+'>'
  })
 })
}
export async function readIntro(db,page){
 const row=await db.prepare('SELECT data,revision FROM page_intro WHERE page=?').bind(page).first()
 return {revision:row?.revision||0,data:row?JSON.parse(row.data):null}
}
