export default `<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Watsen Space · 管理</title>
<style>
*{box-sizing:border-box}body{max-width:750px;margin:auto;padding:20px;background:#f7f4ee;color:#07382d;font:16px/1.65 system-ui}header,nav,#photos{display:flex;flex-wrap:wrap;align-items:center;gap:10px}header{justify-content:space-between}header img{width:120px;mix-blend-mode:darken}button,a{color:inherit;cursor:pointer}button,input,select,textarea{font:inherit;border-radius:9px;border:1px solid #c5cdc2;padding:9px 12px;background:#fffefa}button{color:#07382d}button:hover,.primary{background:#07382d;color:white}input:not([type=checkbox]),textarea,select{display:block;width:100%;margin:5px 0 14px}article,form{border-top:1px solid #d9dbcd;padding:16px 0}article{white-space:pre-wrap;overflow-wrap:anywhere}article img{width:100%}button{margin:4px 3px 4px 0}#photos img{width:84px;height:84px;object-fit:contain;display:block}output{display:block;position:sticky;top:0;background:#f7f4ee;color:#854129}h2{font-size:20px}small{color:#586855}
</style>
<header><img src="https://watsen-space.watsenlin.workers.dev/assets/watsen-space.png" alt="Watsen Space"><a href="https://watsen-space.watsenlin.workers.dev/">查看网站</a></header>
<h2>内容管理</h2><nav><button class="primary" id="new">＋ 新建</button><button id="list">我的内容</button><button id="reviews">评价审核</button></nav>
<output role="status"></output><section></section>
<form hidden onsubmit="return false">
<label>栏目<select name="kind"><option value="journal">Journal · 笔记</option><option value="work">Work · 项目</option><option value="concepts">Designs · 设计</option></select></label>
<div><label>照片 · 首张为封面<input type="file" multiple accept="image/*,.heic,.heif" id="upload"></label><small>保留原图，单张最多 20 MB。点缩略图可从文章移除。</small><div id="photos"></div></div>
<label>中文原稿<textarea name="zh" rows="5"></textarea></label>
<button type="button" id="translate">翻译成英文</button> <small>仅发送中文正文给 Gemini。请勿填写客户隐私。</small>
<label>英文标题<input name="title" maxlength="200"></label><label>英文正文<textarea name="body" rows="7"></textarea></label>
<label>地点<input name="location" placeholder="The Gap, QLD"></label><label>发表日期<input type="date" name="day"></label>
<label><input type="checkbox" name="featured"> 设为精选项目或设计</label>
<nav><button id="draft">保存为草稿</button><button id="preview">英文预览</button><button class="primary" id="publish">发布</button></nav>
</form><article id="sample" hidden></article>
<script>
const $=s=>document.querySelector(s), form=$('form'), panel=$('section'), statusLine=$('output'), fields=form.elements
let id='',photos=[],busy=false,live=false
async function call(path,data,raw=false){
 const options=data===undefined?{}:{method:'POST',headers:{'X-Watsen':'1','Content-Type':raw?'application/octet-stream':'application/json'},body:raw?data:JSON.stringify(data)}
 const r=await fetch('/admin/'+path,options)
 if(r.status===403)throw Error('请重新登录')
 const d=await r.json()
 if(!r.ok)throw Error(d.error||'操作失败')
 return d
}
function action(fn){return async event=>{
 event?.preventDefault()
 if(busy)return
 busy=true;statusLine.textContent='处理中…'
 try{await fn();if(statusLine.textContent==='处理中…')statusLine.textContent=''}
 catch(err){statusLine.textContent=err.message}
 finally{busy=false}
}}
function button(parent,label,fn){
 const b=document.createElement('button');b.textContent=label;b.type='button';b.onclick=action(fn);parent.append(b);return b
}
function photo(key){
 const img=document.createElement('img');img.src='/admin/image/'+key;img.alt='照片';return img
}
function thumbs(){
 $('#photos').replaceChildren()
 photos.forEach((k,i)=>button($('#photos'),'',()=>{if(confirm('从文章移除这张照片？')){photos.splice(i,1);thumbs()}}).append(photo(k)))
}
function edit(row={}){
 panel.replaceChildren();form.reset();form.hidden=false;$('#sample').hidden=true
 id=row.id||'';live=!!row.published;photos=JSON.parse(row.photos||'[]');thumbs()
 for(const key of ['kind','zh','title','body','location','day'])if(row[key]!=null)fields[key].value=row[key]
 if(!id)fields.day.value=new Date(Date.now()+36000000).toISOString().slice(0,10)
 fields.featured.checked=!!row.featured
 $('#draft').textContent=live?'下架并保存草稿':'保存草稿'
}
async function list(review=false){
 const data=await call('list')
 form.hidden=true;$('#sample').hidden=true;panel.replaceChildren()
 for(const row of review?data.reviews:data.posts){
  const item=document.createElement('article');panel.append(item)
  if(review){
   item.textContent=(row.state==='approved'?'已展示':'待审核')+' · '+row.name+' · '+row.relationship+'\\n'+row.message+'\\n'
   const decide=async state=>{await call('review',{id:row.id,state});await list(true)}
   if(row.state==='pending')button(item,'通过',()=>decide('approved'))
   button(item,'不展示',()=>decide('rejected'))
  }else{
   item.textContent=(row.published?'已发布':'草稿')+' · '+row.day+' · '+row.kind+'\\n'+(row.title||row.zh.slice(0,30))+'\\n'
   button(item,'编辑',()=>edit(row))
   button(item,'删除',async()=>{if(confirm('确定删除这篇内容？')){await call('delete',{id:row.id});await list()}})
  }
 }
 if(!panel.children.length)panel.textContent=review?'暂无评价':'暂无后台创建的内容'
}
$('#upload').onchange=action(async()=>{
 const queue=Array.from($('#upload').files);$('#upload').value=''
 for(const [i,file] of queue.entries()){
  if(file.size>20000000)throw Error('单张照片需在 20 MB 以内')
  statusLine.textContent='上传中 '+(i+1)+' / '+queue.length
  photos.push((await call('upload',file,true)).id);thumbs()
 }
 statusLine.textContent='已上传 '+queue.length+' 张，记得保存草稿或发布'
})
$('#translate').onclick=action(async()=>{
 const zh=fields.zh.value,old=fields.body.value
 if(!zh.trim())throw Error('请先输入中文')
 const result=await call('translate',{zh})
 if(zh!==fields.zh.value)throw Error('原稿有变化，请重新翻译')
 if(!fields.body.value||confirm('替换现有英文正文？'))fields.body.value=result.body
})
$('#preview').onclick=action(()=>{
 const a=$('#sample');a.hidden=false;a.textContent=fields.title.value+'\\n'+fields.location.value+' · '+fields.day.value+'\\n'
 photos.forEach(k=>a.append(photo(k)));a.append(fields.body.value);a.scrollIntoView()
})
async function save(published){
 if(live&&!published&&!confirm('这篇内容将从网站下架，继续吗？'))return
 const row=Object.fromEntries(new FormData(form))
 const result=await call('save',{...row,id,photos,featured:fields.featured.checked,published})
 id=result.id;live=published;statusLine.textContent=published?'已发布':'草稿已保存'
 if(published)await list()
}
$('#draft').onclick=action(()=>save(false));$('#publish').onclick=action(()=>save(true))
$('#new').onclick=action(()=>edit());$('#reviews').onclick=action(()=>list(true));$('#list').onclick=action(()=>list())
action(()=>list())()
</script></html>`
