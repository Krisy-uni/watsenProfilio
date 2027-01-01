export function publicReviews(results){
 return results.map(({id,consent_at,...row})=>{
    if(id>=-1004&&id<=-1001)row.sample=-1000-id
    else if(consent_at){
     const date=new Date(consent_at.replace(' ','T')+'Z')
     if(Number.isFinite(date.getTime()))row.month=date.toLocaleDateString('en-AU',{month:'long',year:'numeric',timeZone:'Australia/Brisbane'})
    }
    return row
 })
}
const portraits=["<svg viewBox=\"0 0 60 60\"><circle r=\"30\" cx=\"30\" cy=\"30\" fill=\"#dce5d8\"/><path d=\"M8 60c3-13 11-19 22-19s19 6 22 19\" fill=\"#758d70\"/><ellipse cx=\"30\" cy=\"27\" rx=\"13\" ry=\"16\" fill=\"#d9a47f\"/><path d=\"M17 26c-2-14 6-21 15-20 10 0 15 9 11 21l-4-10c-7 3-14 3-21-2z\" fill=\"#5b493d\"/><circle cx=\"25\" cy=\"28\" r=\"1.3\"/><circle cx=\"35\" cy=\"28\" r=\"1.3\"/></svg>", "<svg viewBox=\"0 0 60 60\"><circle r=\"30\" cx=\"30\" cy=\"30\" fill=\"#dfe4ec\"/><path d=\"M8 60c3-13 11-19 22-19s19 6 22 19\" fill=\"#687b96\"/><ellipse cx=\"30\" cy=\"27\" rx=\"13\" ry=\"16\" fill=\"#edc3a2\"/><path d=\"M17 24c0-12 7-18 15-17 9 0 14 8 11 18-3-6-7-9-13-9-4 4-8 6-13 8\" fill=\"#4a403c\"/><circle cx=\"25\" cy=\"28\" r=\"1.3\"/><circle cx=\"35\" cy=\"28\" r=\"1.3\"/></svg>", "<svg viewBox=\"0 0 60 60\"><circle r=\"30\" cx=\"30\" cy=\"30\" fill=\"#efe0d7\"/><path d=\"M8 60c3-13 11-19 22-19s19 6 22 19\" fill=\"#b77c67\"/><ellipse cx=\"30\" cy=\"28\" rx=\"13\" ry=\"16\" fill=\"#c98e6b\"/><path d=\"M16 28c-2-13 5-21 15-21 11 0 16 10 12 23l-4-12c-7 5-14 5-21 2z\" fill=\"#3d332f\"/><circle cx=\"25\" cy=\"29\" r=\"1.3\"/><circle cx=\"35\" cy=\"29\" r=\"1.3\"/></svg>", "<svg viewBox=\"0 0 60 60\"><circle r=\"30\" cx=\"30\" cy=\"30\" fill=\"#e9e3cf\"/><path d=\"M8 60c3-13 11-19 22-19s19 6 22 19\" fill=\"#8a8060\"/><ellipse cx=\"30\" cy=\"27\" rx=\"13\" ry=\"16\" fill=\"#e0b28e\"/><path d=\"M17 25c0-12 7-18 15-17 9 0 14 8 11 18-4-5-9-7-14-7-4 2-7 4-12 6\" fill=\"#76604b\"/><circle cx=\"25\" cy=\"28\" r=\"1.3\"/><circle cx=\"35\" cy=\"28\" r=\"1.3\"/></svg>"]
const roles=new Map([['Client','client'],['Colleague','colleague'],['Friend','friend'],
        ['Former Manager','manager'],['Former manager / supervisor','manager'],
        ['Collaborator','colleague'],['Other','client']]);
const context=['Garden project','Project collaboration','Personal','Previous workplace'];

const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function reviewPage(html,results){
 const rows=publicReviews(results)
 const cards=rows.map(row=>{
  const index=row.sample?row.sample-1:Array.from(row.name).reduce((sum,c)=>sum+c.codePointAt(0),0)%portraits.length
  const label=row.sample?context[index]+' · Sample profile':row.month
  const message=row.sample?row.message.replace(/^Sample only · /,''):row.message
  return `<article class="endorsement" style="overflow-wrap:anywhere"><div class="person"><div class="avatar" aria-hidden="true">${portraits[index]}</div><div><p class="person-name">${esc(row.name)}</p><span class="role ${roles.get(row.relationship)||'client'}">${esc(row.relationship)}</span></div></div><div><p class="endorsement-copy" style="white-space:pre-wrap">${esc(message)}</p>${label?'<p class="endorsement-by">'+esc(label)+'</p>':''}</div></article>`
 }).join('')
 const status=!rows.length?'No endorsements have been published yet.':rows.every(row=>row.sample)?'Sample entries for layout preview · Not real endorsements':''
 return html.replace(/<p class="preview-note" id="list-status"[^>]*>.*?<\/p><div class="endorsement-list"><\/div>/,()=>
  (status?'<p class="preview-note">'+status+'</p>':'')+'<div class="endorsement-list">'+cards+'</div>')
}
