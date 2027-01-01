const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const image=(id,t)=>'<img class="latest-image" loading="lazy" src="/image/'+esc(id)+'" alt="'+esc(t)+'">'
const months='JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')
function displayDay(day){
 const [year,month,date]=(day||'').split('-')
 return date&&months[month-1]?[date,months[month-1],year].join(' '):''
}
const categories={journal:'Plant Note',work:'Garden Project',concepts:'Design Idea'}
export function card(row,note=false,home=false){
 const {id,kind,title,body,featured,location,day}=row
 const cover=JSON.parse(row.photos)[0]
 const img=cover?image(cover,title):''
 const meta=esc((home?[displayDay(day),categories[kind]]:[location,displayDay(day)]).filter(Boolean).join(' · '))
 const hash='journey-'+id
 if(note&&!img)return '<a style="display:block" class="journey-row journey-image-left" href="#'+hash+'"><div class="journey-copy"><p class="journey-number">'+meta+'</p><h2>'+esc(title)+'</h2><p>'+esc(body)+'</p><span class="open-note">Read More →</span></div></a>'
 if(note)return '<a class="journey-row journey-image-left" href="#'+hash+'">'+img+'<div class="journey-copy"><p class="journey-number">'+meta+'</p><h2>'+esc(title)+'</h2><p>'+esc(body)+'</p><span class="open-note">Read More →</span></div></a>'
 const href=kind==='journal'?'journal.html#'+hash:'story.html?id='+id
 const action={journal:'Read more',work:'View project',concepts:'View design'}[kind]
 return '<a class="latest-item" '+(featured?'data-featured':'')+' data-date="'+esc(day)+'" href="'+href+'"><p class="latest-date">'+meta+'</p><h3>'+esc(title)+'</h3><p class="latest-description">'+esc(body)+'</p><span class="latest-action">'+action+' →</span>'+img+'</a>'
}
export function render(html,page,rows){
 if(page==='story'){
  const r=rows[0]
  const photos=JSON.parse(r.photos).map(id=>'<button class="photo-tile" aria-haspopup="dialog">'+image(id,r.title)+'</button>').join('')
  const main='<main class="project-story"><h1>'+esc(r.title)+'</h1><p class="project-meta">'+esc([r.location,r.day&&'Published '+displayDay(r.day)].filter(Boolean).join(' · '))+'</p><div class="project-photo-wall">'+photos+'</div><div class="detail-body"><p class="project-notes" style="white-space:pre-wrap">'+esc(r.body)+'</p></div></main>'
  return html.replace(/<title>.*?<\/title>/,()=>'<title>'+esc(r.title)+' · Watsen Space</title>').replace(/<main\b[^>]*>[\s\S]*?<\/main>/,()=>main)
 }
 if(page==='index'){
  let i=0
  return html.replace(/<a class="latest-item"[\s\S]*?<\/a>/g,old=>{
   const kind=['journal','work','concepts'][i++],r=rows.find(x=>x.kind===kind)
   return r?card(r,false,true):old
  }).replace("querySelectorAll('a.latest-item')","querySelectorAll('a.latest-item:not([data-date])')")
 }
 const note=page==='journal'
 if(note)html=html.replace("notes[index].querySelector('img').cloneNode(true)","notes[index].querySelector('img')?.cloneNode(true) ?? document.createElement('div')").replace('</head>','<style>#note-image:has(>div){min-height:56px}</style></head>')
 const marker=note?'<div class="journey-list">':'<div class="latest-grid">'
 const templates=note?rows.map(r=>'<template id="journey-'+r.id+'-body"><p style="white-space:pre-wrap">'+esc(r.body)+'</p>'+JSON.parse(r.photos).slice(1).map(id=>image(id,r.title)).join('')+'</template>').join(''):''
 return html.replace(marker,()=>templates+marker+rows.map(r=>card(r,note)).join(''))
}
