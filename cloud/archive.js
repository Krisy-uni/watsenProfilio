import {render,card} from './render.js'

// Keep the original hand-written cards searchable alongside published posts.
const text=s=>s.replace(/<[^>]*>/g,' ').replaceAll('&amp;','&').replace(/\s+/g,' ').trim()
function catalog(html,note){
 const pattern=note?/<a href="#journey-\d+" class="journey-row[^>]*>[\s\S]*?<\/a>/g:/<a class="latest-item"[^>]*>[\s\S]*?<\/a>/g
 return [...html.matchAll(pattern)].map(([markup],i)=>{
  const id=note?markup.match(/#journey-(\d+)/)[1]:'s'+i
  const extra=note?html.split('<template id="journey-'+id+'-body">')[1]?.split('</template>')[0]:''
  return {id,markup,title:text(markup.match(/<h[23]>(.*?)<\/h[23]>/)[1]),body:text(markup+' '+(extra||'')),featured:+markup.includes('data-featured')}
 })
}
async function selectedCards(db,kind,items){
 const {results}=await db.prepare(`SELECT id,kind,title,substr(body,1,600) AS body,day,location,featured,photos,-1 AS seq
 FROM posts WHERE published=1 AND kind=? AND featured=1 ORDER BY day DESC,updated DESC,id LIMIT 3`).bind(kind).all()
 items.forEach((item,seq)=>{if(item.featured&&results.length<3)results.push({seq,id:item.id})})
 return {results:results.map(r=>({...r,total:results.length,current:1}))}
}
function lookup(db,kind,items,params){
 const note=kind==='journal',selected=!note&&params.get('view')!=='all'
 const size=note?4:selected?3:6
 const q=selected?'':(params.get('q')||'').trim().toLowerCase().replace(/\s+/g,' ')
 const page=selected?1:Math.max(1,Math.min(100000000,Math.trunc(Number(params.get('page')))||1))
 const entry=note?params.get('entry')||'':''
 if(selected)return selectedCards(db,kind,items)
 const staticRows=JSON.stringify(items.map(({id,featured,title,body})=>({id,featured,...q&&{title,body}})))
 // Rank IDs only. Fetch text and photos after the page boundaries are known.
 const query=`WITH base AS (
 SELECT id,day,updated, -1 AS seq,${q?"lower(title) AS title,lower(title||' '||location||' '||day||' '||substr('janfebmaraprmayjunjulaugsepoctnovdec',3*cast(substr(day,6,2) as int)-2,3)||' '||body) AS words":"'' AS title,'' AS words"}
 FROM posts WHERE published=1 AND kind=?
 UNION ALL SELECT value->>'id','','',key,lower(value->>'title'),lower(value->>'body') FROM json_each(?)
 ), matches AS (
 SELECT id,day,updated,seq,${q&&note?`CASE WHEN title=? THEN 0 WHEN instr(title,?) THEN 1 WHEN NOT EXISTS(SELECT 1 FROM json_each(?) WHERE instr(title,value)=0) THEN 2 ELSE 3 END`:'0'} AS priority
 FROM base ${q?'WHERE NOT EXISTS(SELECT 1 FROM json_each(?) WHERE instr(words,value)=0)':''}
 ), numbered AS (
 SELECT id,seq,row_number() OVER(ORDER BY priority,day DESC,updated DESC,seq,id)-1 AS pos FROM matches
 ), bounds AS (
 SELECT count(*) AS total,coalesce(max(CASE WHEN id=? THEN cast(pos/${size} AS integer)+1 END),min(?,max(1,cast((count(*)+${size-1})/${size} AS integer)))) AS current FROM numbered
 )
 SELECT b.*,n.id,n.seq,p.kind,p.title,${note?'p.body':'substr(p.body,1,600) AS body'},p.day,p.location,p.featured,p.photos,
 (SELECT id FROM numbered WHERE pos=((b.current-1)*${size}+b.total-1)%b.total) AS beforeId,
 (SELECT id FROM numbered WHERE pos=CASE WHEN b.current*${size}>=b.total THEN 0 ELSE b.current*${size} END) AS afterId
 FROM bounds b LEFT JOIN numbered n ON n.pos BETWEEN (b.current-1)*${size} AND b.current*${size}-1
 LEFT JOIN posts p ON n.seq=-1 AND p.id=n.id ORDER BY n.pos`
 const terms=JSON.stringify([...new Set(q.split(' '))])
 return db.prepare(query)
  .bind(kind,staticRows,...(q&&note?[q,q,terms]:[]),...(q?[terms]:[]),entry,page).all()
}
export async function archive(db,kind,html,params){
 const note=kind==='journal',items=catalog(html,note)
 const {results}=await lookup(db,kind,items,params)
 const {total,current,beforeId,afterId}=results[0]||{total:0,current:1}
 const visible=results.filter(r=>r.id!=null)
 for(const item of items)html=html.replace(item.markup,'')
 if(!note){
  const cards=visible.map(r=>r.seq===-1?card(r):items[r.seq].markup).join('')
  return html.replace('<div class="latest-grid">',m=>m+cards)
   .replace(/const result=select(Projects|Designs)\(items,all,q,Number\(params.get\('page'\)\)\);/,`const result={cards:items,total:${total},page:${current},pages:all?Math.ceil(${total}/6):1};`)
   .replace("history.pushState(null,'',url);render();","location.assign(url);return;")
 }
 const rows=visible.filter(r=>r.seq===-1)
 const samples=visible.filter(r=>r.seq!==-1).map(r=>items[r.seq].markup).join('')
 html=html.replace('<div class="journey-list">',m=>m+samples)
 // Search may put a sample ahead of a published note. Restore server order below.
 const ordered=visible.map(r=>r.id)
 html=render(html,kind,rows)
 return html.replace('let notes=allNotes,pageCount;',`const ordered=${JSON.stringify(ordered)};
 allNotes.sort((a,b)=>ordered.indexOf(a.hash.slice(9))-ordered.indexOf(b.hash.slice(9)));
 let notes=allNotes,pageCount;`)
 .replace('notes.slice((page-1)*perPage,page*perPage)','notes')
 .replace(/function currentPage\(\)\{[^}]+\}/,`function currentPage(){return ${current}}`)
 .replace('url.hash=\'journal-list\';',"url.searchParams.delete('entry');url.hash='journal-list';")
 .replace(/function filterNotes\(\)\{[\s\S]*?count.title=/,`function filterNotes(){
 const query=search.value.trim(),total=${total};
 pageCount=Math.ceil(total/perPage);
 count.textContent=query?(total?total+(total===1?' result':' results'):'No results')+' for “'+query+'”'+(total?'':'. Try another keyword.'):total+' notes';
 count.title=`)
 .replace(/history.replaceState\(null,'',url\);\s+filterNotes\(\);/g,"url.searchParams.delete('entry');url.hash='journal-list';location.assign(url);return;")
 .replace(/  if\(index<0\)[\s\S]*?  const body=document.getElementById\('note-body'\);/,`  if(index<0){
    if(viewer.open)viewer.close();
    const id=location.hash.slice(9),url=new URL(location.href);
    if(/^#journey-[a-f0-9-]+$/.test(location.hash)&&url.searchParams.get('entry')!==id){
      url.searchParams.set('entry',id);location.replace(url);
    }
    return
  }
  const body=document.getElementById('note-body');`)
 .replace('notes.length===1',String(total)+'===1')
 .replace('notes[(index+notes.length-1)%notes.length].hash',`index?notes[index-1].hash:pageUrl(currentPage()===1?pageCount:currentPage()-1).split('#')[0]+'#journey-${beforeId}'`)
 .replace('notes[(index+1)%notes.length].hash',`index+1<notes.length?notes[index+1].hash:pageUrl(currentPage()===pageCount?1:currentPage()+1).split('#')[0]+'#journey-${afterId}'`)
}
