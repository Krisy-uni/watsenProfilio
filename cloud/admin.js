export default `<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Watsen Space · 管理</title>
<meta name="theme-color" content="#f7f4ee">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Admin">
<link rel="manifest" href="/admin/pwa/manifest.webmanifest" crossorigin="use-credentials">
<link rel="apple-touch-icon" sizes="180x180" href="/admin/pwa/icon-180.png">
<link rel="icon" type="image/png" sizes="32x32" href="/admin/pwa/icon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/admin/pwa/icon-16.png">
<style>
*{box-sizing:border-box}body{max-width:750px;margin:auto;padding:20px;background:#f7f4ee;color:#07382d;font:16px/1.65 system-ui}header,nav,#photos{display:flex;flex-wrap:wrap;align-items:center;gap:10px}header{justify-content:space-between}header img{width:120px;mix-blend-mode:darken}button,a{color:inherit;cursor:pointer}button,input,select,textarea{font:inherit;border-radius:9px;border:1px solid #c5cdc2;padding:9px 12px;background:#fffefa}button{color:#07382d}button:hover,.primary{background:#07382d;color:white}input:not([type=checkbox]),textarea,select{display:block;width:100%;margin:5px 0 14px}article,form{border-top:1px solid #d9dbcd;padding:16px 0}article{white-space:pre-wrap;overflow-wrap:anywhere}article img{width:100%}button{margin:4px 3px 4px 0}#photos img{width:84px;height:84px;object-fit:contain;display:block}output{display:block;position:sticky;top:0;background:#f7f4ee;color:#854129}h2{font-size:20px}small{color:#586855}
#sample{padding:0;border:0;width:100%;height:100dvh;max-width:none;max-height:none;background:#e4e5df;color:inherit}
#sample[open]{display:flex;flex-direction:column}body:has(#sample[open]){overflow:hidden}
#sample nav{padding:6px 12px;background:#f7f4ee;gap:4px;justify-content:center}
#sample button{font-size:14px;padding:7px 11px}
#sample button[aria-pressed=true]{background:#07382d;color:white}
#sample iframe{border:0;display:block;flex:1;min-height:0;width:100%;margin:auto;background:#f7f4ee}
#sample.phone iframe{max-width:402px;max-height:874px}
button[aria-busy=true]{background:#07382d;color:white;cursor:progress}
button[aria-busy=true]::before{content:'⟳';display:inline-block;margin-right:6px;animation:turn 1s linear infinite}
@keyframes turn{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){button[aria-busy=true]::before{animation:none}}
button[data-done]{background:#e2efe6;color:#07382d;border-color:#68947d}
.ai-feedback:not(:empty){display:inline-block;font-size:14px;margin:3px 6px 6px 0;color:#92401e}
footer{margin-top:28px;border-top:1px solid #d9dbcd;padding:14px 0;text-align:center}
h2 + nav button[aria-current=page]{color:white;background:#07382d;box-shadow:0 3px 8px #07382d25}
details{margin:12px 0}summary{cursor:pointer}details article{padding:12px;background:#fffaf4}
@media(max-width:480px){#sample nav{padding:6px 3px;gap:3px}#sample nav button{padding:8px 6px;margin:0}}
#previewStatus:empty{display:none}#previewStatus{color:#854129}
</style>
<header><img src="https://www.watsenspace.workers.dev/assets/watsen-space.png" alt="Watsen Space"><nav><a href="https://www.watsenspace.workers.dev/">查看网站</a><button type="button" id="logout">退出登录</button></nav></header>
<h2>我的内容</h2><nav><button id="new">＋ 新建</button><button id="list">我的内容</button><button id="intro">页面介绍</button><button id="reviews">评价审核</button></nav>
<output role="status"></output><section></section>
<form hidden onsubmit="return false">
<label>栏目<select name="kind"><option value="journal">Journal · 笔记</option><option value="work">Work · 项目</option><option value="concepts">Designs · 设计</option></select></label>
<div><label>图片与视频 · 首张图片为封面<input type="file" multiple accept="image/*,.heic,.heif,video/mp4,.mp4" id="upload"></label><small>图片最多 20 MB；H.264 MP4 视频最多 50 MB。无图片时使用视频封面。发布前请检查画面和声音中的隐私信息。</small><div id="photos"></div></div>
<label>中文原稿<textarea name="zh" rows="5"></textarea></label>
<button type="button" id="translate" aria-describedby="translateHint">翻译成澳洲英语</button> <span class="ai-feedback" role="status" id="translateHint"></span> <small>翻译仅发送中文正文给 Cloudflare Workers AI。请勿填写客户隐私。</small>
<div><button type="button" id="suggestTitle" aria-describedby="suggestTitleHint">AI 拟标题</button> <span class="ai-feedback" role="status" id="suggestTitleHint"></span> <small>发送英文正文给 Cloudflare Workers AI，英文为空时使用中文原稿。请勿输入客户隐私。</small></div>
<label>英文标题<input name="title" maxlength="200"></label><label>英文正文<textarea name="body" rows="7"></textarea></label>
<label>地点<input name="location" placeholder="The Gap, QLD"></label><label>发表日期<input type="date" name="day"></label>
<label><input type="checkbox" name="featured"> 设为精选项目或设计</label>
<nav><button id="draft">保存为草稿</button><button id="preview">发布效果预览</button><button class="primary" id="publish">发布</button></nav>
</form><footer><small aria-live="polite" id="usage">媒体存储空间　正在读取…</small></footer><dialog id="sample" aria-label="发布效果预览"><nav><button id="resume">← 返回编辑</button><button id="actual" aria-pressed="true">全宽</button><button id="phone" aria-pressed="false">手机</button><button id="previewPublish" class="primary">发布</button><small role="status" id="previewStatus"></small></nav><iframe title="发布效果" sandbox="allow-same-origin" referrerpolicy="no-referrer"></iframe></dialog>
<script>
const $=s=>document.querySelector(s), form=$('form'), panel=$('section'), statusLine=$('output'), fields=form.elements
let id='',photos=[],busy=false,live=false
$('#logout').onclick=()=>{
 if(confirm('确定退出登录？未保存的修改会丢失。此操作也会退出同一 Cloudflare Access 团队的其他应用。')){
  location.replace('/cdn-cgi/access/logout')
 }
}
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
async function call(path,data,raw=false){
 const options=data===undefined?{}:{method:'POST',headers:{'X-Watsen':'1','Content-Type':raw?'application/octet-stream':'application/json'},body:raw?data:JSON.stringify(data)}
 if(path==='title'||path==='translate')options.signal=AbortSignal.timeout(120000)
 const r=await fetch('/admin/'+path,options)
 if(r.redirected||r.status===401||r.headers.get('Content-Type')?.includes('text/html'))throw Error('登录已失效，请在新标签页登录后台后回来重试')
 if(r.status===403)throw Error('访问被拒绝，请检查登录状态或管理员权限')
 const d=await r.json()
 if(!r.ok)throw Error(d.error||'操作失败')
 return d
}
// Build a small display copy without sending the original to another service.
async function uploadPhoto(file){
 let bitmap,small
 try{
  bitmap=await createImageBitmap(file)
  const scale=Math.min(960/bitmap.width,1440/bitmap.height)
  if(scale<1){
   const canvas=document.createElement('canvas')
   canvas.width=Math.max(1,Math.round(bitmap.width*scale))
   canvas.height=Math.max(1,Math.round(bitmap.height*scale))
   const ctx=canvas.getContext('2d')
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
   small=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.86))
  }
 }catch{}finally{bitmap?.close()}
 if(small?.type==='image/webp'&&small.size<Math.min(file.size,1500000)){
  return call('upload?small='+small.size,new Blob([small,file]),true)
 }
 return call('upload',file,true)
}
async function uploadVideo(file){
 const v=document.createElement('video'),url=URL.createObjectURL(file)
 v.muted=true;v.playsInline=true;v.preload='auto'
 try{
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>finish(false),20000)
   function finish(ok){clearTimeout(timer);v.onloadeddata=null;v.onerror=null;ok?resolve():reject(Error('无法读取视频，请转换为 H.264 MP4 后重试'))}
   v.onloadeddata=()=>finish(true);v.onerror=()=>finish(false);v.src=url
  })
  if(!v.videoWidth||!v.videoHeight)throw Error('未找到视频画面')
  const canvas=document.createElement('canvas'),scale=Math.min(1,960/Math.max(v.videoWidth,v.videoHeight))
  canvas.width=Math.max(1,Math.round(v.videoWidth*scale));canvas.height=Math.max(1,Math.round(v.videoHeight*scale))
  canvas.getContext('2d').drawImage(v,0,0,canvas.width,canvas.height)
  let poster=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.85))
  if(!poster||poster.type!=='image/webp')poster=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.85))
  if(!poster||poster.size>1500000)throw Error('无法生成视频封面')
  return await call('upload-video?poster='+poster.size+'&format='+(poster.type==='image/webp'?'webp':'jpeg'),new Blob([poster,file]),true)
 }finally{v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(url)}
}
const aiButtons=[$('#suggestTitle'),$('#translate')]
const originalLabels=new Map(aiButtons.map(b=>[b,b.textContent]))
function resetAI(b){
 clearTimeout(b.resetTimer)
 b.textContent=originalLabels.get(b)
 b.removeAttribute('data-done')
 b.removeAttribute('aria-busy')
 b.disabled=false
 $('#'+b.id+'Hint').textContent=''
}
function aiAction(b,run){
 const title=b.id==='suggestTitle',hint=$('#'+b.id+'Hint')
 return async event=>{
  event.preventDefault()
  if(busy){
   if(!b.disabled)hint.textContent='请等待当前操作完成后再点击'
   return
  }
  resetAI(b)
  busy=true
  b.disabled=true
  b.setAttribute('aria-busy','true')
  b.textContent=title?'生成中…':'翻译中…'
  statusLine.textContent=b.textContent
  const slow=setTimeout(()=>{hint.textContent='仍在处理中，请稍候…'},10000)
  try{
   const applied=await run()
   resetAI(b)
   if(applied){
    b.textContent=title?'✓ 已生成':'✓ 已翻译'
    b.setAttribute('data-done','')
    statusLine.textContent=(title?'英文标题':'英文正文')+'已填入，可继续修改，尚未保存'
    b.resetTimer=setTimeout(()=>resetAI(b),3500)
   }else statusLine.textContent='已取消，原内容未更改'
  }catch(err){
   resetAI(b)
   const msg=err.name==='TimeoutError'?'等待超时，请重试':err instanceof TypeError?'连接失败，请检查网络后重试':err.message
   hint.textContent=msg
   statusLine.textContent=msg
  }finally{
   clearTimeout(slow)
  busy=false
   for(const other of aiButtons)if(other!==b&&$('#'+other.id+'Hint').textContent.startsWith('请等待'))resetAI(other)
  }
 }
}
function action(fn){return async event=>{
 event?.preventDefault()
 if(busy)return
 const box=panel.querySelector('fieldset');if(box)box.disabled=true
 busy=true;statusLine.textContent='处理中…'
 try{await fn();if(statusLine.textContent==='处理中…')statusLine.textContent=''}
 catch(err){statusLine.textContent=err.message}
 finally{
  if(box)box.disabled=false
  busy=false
  for(const b of aiButtons)if($('#'+b.id+'Hint').textContent.startsWith('请等待'))resetAI(b)
 }
}}
function button(parent,label,fn){
 const b=document.createElement('button');b.textContent=label;b.type='button';b.onclick=action(fn);parent.append(b);return b
}
function photo(key){
 const img=document.createElement('img');img.src='/admin/image/'+key;img.alt='照片';return img
}
function thumbs(){
 $('#photos').replaceChildren()
 photos.forEach((k,i)=>{
  const remove=()=>{if(confirm('从文章移除此媒体？')){photos.splice(i,1);thumbs()}}
  if(k.startsWith('video:')){
   const box=document.createElement('div'),v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='none';v.style.cssText='width:130px;max-height:120px;background:#111';v.src='/admin/video/'+k.slice(6);v.poster='/admin/video-poster/'+k.slice(6);box.append(v);button(box,'移除视频',remove);$('#photos').append(box)
  }else button($('#photos'),'',remove).append(photo(k))
 })
}
function showPage(key,title){
 $('h2').textContent=title
 for(const b of document.querySelectorAll('h2 + nav button')){
  if(b.id===key)b.setAttribute('aria-current','page')
  else b.removeAttribute('aria-current')
 }
}
function restoreButton(item,row,label){
 button(item,label,async()=>{
  await call('restore',{v:row.v})
  await list()
  statusLine.textContent=row.action==='delete'?'已从回收站恢复到我的内容，尚未发布':'已另存为新草稿，原文未变'
 })
}
function edit(row={}){
 showPage(row.id?'list':'new',row.id?'编辑内容':'新建内容')
 aiButtons.forEach(resetAI)
 panel.replaceChildren();form.reset();form.hidden=false
 id=row.id||'';live=!!row.published;photos=JSON.parse(row.photos||'[]');thumbs()
 for(const key of ['kind','zh','title','body','location','day'])if(row[key]!=null)fields[key].value=row[key]
 if(!id)fields.day.value=new Date(Date.now()+36000000).toISOString().slice(0,10)
 fields.featured.checked=!!row.featured
 $('#draft').textContent=live?'下架并保存草稿':'保存草稿'
}
async function list(review=false){
 const data=await call(review?'reviews':'cards')
 showPage(review?'reviews':'list',review?'评价审核':'我的内容')
 form.hidden=true;panel.replaceChildren()
 for(const row of review?data.reviews:data.posts){
  const item=document.createElement('article');panel.append(item)
  if(review){
   item.textContent=(row.state==='approved'?'已展示':'待审核')+' · '+row.name+' · '+row.relationship+'\\n'+row.message+'\\n'
   const decide=async state=>{await call('review',{id:row.id,state});await list(true)}
   if(row.state==='pending')button(item,'通过',()=>decide('approved'))
   button(item,'不展示',()=>decide('rejected'))
  }else{
   item.textContent=(row.published?'已发布':'草稿')+' · '+row.day+' · '+row.kind+'\\n'+(row.title||row.zh.slice(0,30))+'\\n'
   button(item,'编辑',async()=>edit(await call('post?id='+row.id)))
   button(item,'历史版本',async()=>{
    const existing=item.querySelector('details')
    if(existing){existing.open=!existing.open;return}
    const versions=await call('history?post='+row.id)
    const box=document.createElement('details'),summary=document.createElement('summary')
    summary.textContent=versions.length?'最近 30 天的修改前备份 · 另存草稿不会替换当前文章':'最近 30 天没有旧版本'
    box.append(summary);item.append(box);box.open=true
    for(const v of versions){
     const entry=document.createElement('article')
     entry.textContent=new Date(v.stamp.replace(' ','T')+'Z').toLocaleString('zh-CN',{timeZone:'Australia/Brisbane'})+' · '+(v.title||'未命名')+' '+(v.summary||'')+' '
     restoreButton(entry,v,'另存为草稿');box.append(entry)
    }
   })
   button(item,'删除',async()=>{if(confirm('移入回收站并下架？30 天内可恢复为草稿。')){await call('delete',{id:row.id});await list()}})
  }
 }
 if(!panel.children.length)panel.textContent=review?'暂无评价':'暂无后台创建的内容'
}
$('#upload').onchange=action(async()=>{
 try{
 const queue=Array.from($('#upload').files);$('#upload').value=''
 for(const [i,file] of queue.entries()){
  const video=file.type.startsWith('video/')||file.name.toLowerCase().endsWith('.mp4')||file.name.toLowerCase().endsWith('.mov')
  if(video&&!file.name.toLowerCase().endsWith('.mp4')&&file.type!=='video/mp4')throw Error('请先转换为 H.264 MP4 视频')
  if(file.size>(video?50000000:20000000))throw Error(video?'单个视频需在 50 MB 以内':'单张照片需在 20 MB 以内')
  statusLine.textContent='上传中 '+(i+1)+' / '+queue.length
  const uploaded=await (video?uploadVideo(file):uploadPhoto(file))
  photos.push(uploaded.id);thumbs()
  if(uploaded.warning){statusLine.textContent='空间接近或超过 8 GB，已暂停本批上传，请保存文章并检查照片。';return}
 }
 statusLine.textContent='已上传 '+queue.length+' 个媒体文件，记得保存草稿或发布'
 }finally{refreshUsage()}
})
$('#suggestTitle').onclick=aiAction($('#suggestTitle'),async()=>{
 const source=()=>fields.body.value.trim()||fields.zh.value.trim()
 const text=source(),kind=fields.kind.value,old=fields.title.value
 if(!text)throw Error('请先填写中文原稿或英文正文')
 statusLine.textContent='正在根据正文拟英文标题…'
 const {title}=await call('title',{text,kind})
 if(source()!==text||fields.title.value!==old||fields.kind.value!==kind)throw Error('内容已变化，请重新拟标题')
 if(!old.trim()||confirm('用「'+title+'」替换现有标题？')){
  fields.title.value=title
  return true
 }
})
$('#translate').onclick=aiAction($('#translate'),async()=>{
 const zh=fields.zh.value,old=fields.body.value,kind=fields.kind.value
 if(!zh.trim())throw Error('请先输入中文')
 if(!confirm('中文原稿将发送至 Cloudflare Workers AI。请先移除客户姓名、门牌、联系方式等私人资料。继续翻译？'))return
 const result=await call('translate',{zh,kind})
 if(zh!==fields.zh.value||kind!==fields.kind.value||old!==fields.body.value)throw Error('原稿有变化，请重新翻译')
 if(!fields.body.value||confirm('替换现有英文正文？')){fields.body.value=result.body;return true}
})
const preview=$('#sample'),frame=preview.querySelector('iframe')
function widthMode(phone){
 preview.classList.toggle('phone',phone)
 $('#phone').setAttribute('aria-pressed',String(phone))
 $('#actual').setAttribute('aria-pressed',String(!phone))
}
$('#phone').onclick=()=>widthMode(true)
$('#actual').onclick=()=>widthMode(false)
$('#resume').onclick=()=>preview.close()
preview.onclose=()=>{frame.onload=null;frame.removeAttribute('srcdoc')}
$('#preview').onclick=action(async()=>{
 const row={photos}
 for(const k of ['title','location','day','kind','body'])row[k]=fields[k].value
 if(!row.title.trim()&&!row.body.trim()&&!photos.length)throw Error('请先填写标题、英文正文或上传照片')
 const {html}=await call('preview',row)
 showPreview(html,row)
})
function showPreview(html,row,publish=async()=>{
 if(!confirm('确认将这篇内容发布到网站？'))return false
 await save(true)
 return true
}){
 const submit=$('#previewPublish'),msg=$('#previewStatus')
 msg.textContent=''
 submit.onclick=action(async()=>{
  submit.disabled=true;submit.textContent='发布中…';msg.textContent=''
  try{if(await publish())preview.close()}
  catch(err){msg.textContent=err.message}
  finally{submit.disabled=false;submit.textContent='发布'}
 })
 frame.onload=()=>{
  const d=frame.contentDocument,find=q=>d.querySelector(q)
  if(!find('.watsen-paper,.endorsement-paper'))return
  const nav=find('.watsen-nav')
  if(nav){
   const menu=d.createElement('button')
   menu.className='phone-menu';menu.textContent='Menu';menu.setAttribute('aria-expanded','false')
   nav.id='home-navigation';menu.setAttribute('aria-controls',nav.id);nav.before(menu)
   menu.onclick=()=>{const open=menu.textContent==='Menu';menu.textContent=open?'Close':'Menu';menu.setAttribute('aria-expanded',String(open))}
  }
  d.addEventListener('submit',e=>e.preventDefault())
  d.addEventListener('click',e=>{
   const link=e.target.closest('a')
   if(link)e.preventDefault()
   if(e.target.closest('.project-return,.note-close,.note-view nav a'))preview.close()
   const img=e.target.closest('.photo-tile')?.querySelector('img')
   if(img){const view=find('#photo-view');view.querySelector('img').src=img.src;view.showModal();view.onclick=()=>view.close()}
  })
  if(row.kind==='journal'){
   const note=find('a.journey-row[href="#journey-preview"]'),copy=note.querySelector('.journey-copy').cloneNode(true)
   find('#note-image').replaceChildren(note.querySelector('img')?.cloneNode(true)||d.createElement('div'))
   copy.querySelector('h2 + p').replaceWith(find('#journey-preview-body').content.cloneNode(true))
   copy.querySelector('h2').id='note-title'
   find('#note-body').replaceChildren(copy)
   d.querySelectorAll('.note-turn').forEach(el=>el.style.visibility='hidden')
   const view=find('.note-view');view.oncancel=()=>preview.close();view.showModal()
  }
 }
 preview.showModal()
 frame.srcdoc=html
}
const introNames={index:'Home',work:'Work',concepts:'Designs',journal:'Journal',recommendations:'Endorsements',contact:'Contact',recommend:'评价提交页'}
async function openIntro(page){
 const response=await call('intro?page='+page)
 let {data,revision,original,src}=response
 let baseline=JSON.stringify(data)
 showPage('intro','页面介绍')
 form.hidden=true;panel.replaceChildren()
 const box=document.createElement('fieldset')
 box.style.cssText='border:0;margin:12px 0;padding:0;min-width:0'
 panel.append(box)
 function add(tag,text=''){
  const el=document.createElement(tag);el.textContent=text;box.append(el);return el
 }
 const select=add('label','选择页面').appendChild(document.createElement('select'))
 for(const [key,name] of Object.entries(introNames))select.add(new Option(name,key))
 select.value=page
 select.onchange=action(async()=>{
  const next=select.value;select.value=page
  if(baseline===JSON.stringify(data)||confirm('切换页面会放弃未发布的修改，继续？'))await openIntro(next)
 })
 const controls={}
 function field(key,label,limit,rows){
  const input=add('label',label).appendChild(document.createElement(rows?'textarea':'input'))
  if(rows)input.rows=rows
  input.maxLength=limit;input.value=data[key]
  input.oninput=()=>data[key]=input.value
  controls[key]=input
 }
 field('label','顶部小字',120)
 field('title','主标题',160)
 field('body','英文介绍',4000,6)
 if(original.note)field('note','补充说明',1000,3)
 let refresh=()=>{}
 if(src){
  const img=add('img')
  img.style.cssText='display:block;max-width:100%;max-height:220px;margin:16px 0;object-fit:contain'
  refresh=()=>{img.src=data.photo?'/admin/image/'+data.photo:src;img.alt=data.alt}
  refresh()
  const upload=add('label','更换照片 · 原图最多 20 MB').appendChild(document.createElement('input'))
  upload.type='file';upload.accept='image/*,.heic,.heif'
  upload.onchange=action(async()=>{
   const file=upload.files[0];upload.value=''
   if(!file)return
   if(file.size>20000000)throw Error('单张照片需在 20 MB 以内')
   statusLine.textContent='照片上传中…'
   const result=await uploadPhoto(file)
   data.photo=result.id;data.alt='';refresh();refreshUsage()
   statusLine.textContent='新照片已上传，发布后才会替换网站照片'
  })
  button(box,'用回初始照片',()=>{data.photo='';data.alt=original.alt;refresh()})
  add('small','选图后自动上传，点击「发布修改」后才会在网站显示。')
 }
 const bar=add('nav')
 button(bar,'预览介绍',async()=>{
  const {html}=await call('intro',{page,data,revision,mode:'preview'})
  showPreview(html,{kind:'intro'},publishIntro)
 })
 button(bar,'撤销本次修改',()=>{
  data=JSON.parse(baseline)
  for(const k in controls)controls[k].value=data[k]
  refresh()
 })
 async function publishIntro(){
  if(!confirm('确认更新 '+introNames[page]+' 的页面介绍？'))return
  const result=await call('intro',{page,data,revision,mode:'publish'})
  revision=result.revision;baseline=JSON.stringify(data)
  statusLine.textContent=result.unchanged?'内容没有变化':'已更新 '+introNames[page]+' 的页面介绍'
  return true
 }
 button(bar,'发布修改',publishIntro).className='primary'
 add('small','仅发布后生效。离开前请确认已发布需要保留的修改。')
}
$('#intro').onclick=action(()=>openIntro('index'))

async function save(published){
 if(live&&!published&&!confirm('这篇内容将从网站下架，继续吗？'))return
 const row=Object.fromEntries(new FormData(form))
 const result=await call('save',{...row,id,photos,featured:fields.featured.checked,published})
 id=result.id;live=published;showPage('list','编辑内容');statusLine.textContent=published?'已发布':'草稿已保存'
 if(published)try{await list()}catch{statusLine.textContent='已发布，列表刷新失败，请稍后查看我的内容'}
}
$('#draft').onclick=action(()=>save(false));$('#publish').onclick=action(()=>save(true))
$('#new').onclick=action(()=>edit());$('#reviews').onclick=action(()=>list(true));$('#list').onclick=action(()=>list())
for(const [path,label] of [['history','回收站'],['events','发布记录']]){
 const tab=button($('h2 + nav'),label,async()=>{
  const data=await call(path)
  showPage(path,label)
  form.hidden=true;panel.replaceChildren()
  panel.textContent=path==='history'?(data.length?'已删除的内容保留 30 天，恢复后放回「我的内容」作为草稿。':'回收站为空'):(data.length?'最近 100 条发布记录 · 布里斯班时间':'暂无发布记录')
  for(const row of data){
   const item=document.createElement('article');panel.append(item)
   item.textContent=new Date(row.stamp.replace(' ','T')+'Z').toLocaleString('zh-CN',{timeZone:'Australia/Brisbane'})+' · '
   if(path==='events'){
    const action={publish:'发布',update:'修改并发布',withdraw:'下架',republish:'重新发布',remove_live:'下架并移入回收站'}[row.action]
    const kind={journal:'Journal',work:'Work',concepts:'Designs'}[row.kind]
    item.append([action,kind].filter(Boolean).join(' · '))
    const title=document.createElement('div')
    title.textContent=row.title||'旧记录未保留标题'
    const by=document.createElement('small')
    by.textContent='操作人：'+(row.actor&&row.actor!=='admin'?row.actor:'未记录')
    item.append(title)
    if(row.changes){
     const changes=document.createElement('div')
     changes.textContent='修改了'+row.changes
     item.append(changes)
    }
    item.append(by)
   }
   else{
    item.append((row.title||'未命名')+' ')
    restoreButton(item,row,'恢复为草稿')
   }
  }
 })
 tab.id=path
}
let usageRequest=0
async function refreshUsage(reuse=false){
 const seq=++usageRequest
 const label=$('#usage')
 try{
  let cached
  try{cached=JSON.parse(sessionStorage.getItem('storageBytes'))}catch{}
  const fresh=reuse&&cached&&Date.now()-cached.at<300000
  const {total}=fresh?cached:await call('storage')
  if(!fresh&&seq===usageRequest)try{sessionStorage.setItem('storageBytes',JSON.stringify({total,at:Date.now()}))}catch{}
  if(seq!==usageRequest)return
  const amount=total>0&&total<5000000?'< 0.01':(total/1e9).toFixed(2)
  label.textContent='媒体存储空间　'+amount+' GB / 9 GB'+(total>=8000000000?' · 接近上传上限':'')
  label.title='包含原图、网页图片及备份'
 }catch{if(seq===usageRequest)label.textContent='媒体存储空间　暂时无法读取'}
}
action(()=>list())()
refreshUsage(true)
</script></html>`

