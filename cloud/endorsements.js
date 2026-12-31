(() => {
  const endpoint='/api/endorsements';
  const form=document.querySelector('.leave-form');
  if(form){
    const button=form.querySelector('.send'),status=document.getElementById('submission-status');
    fetch('/api/verification').then(r=>r.json()).then(({key})=>{
      if(!key){button.disabled=false;return}
      const widget=document.createElement('div')
      widget.className='cf-turnstile'
      widget.dataset.sitekey=key
      widget.dataset.action='endorsement'
      widget.dataset.size='flexible'
      widget.dataset.callback='verified'
      widget.dataset.expiredCallback='expired'
      window.verified=()=>{button.disabled=false;status.textContent=''}
      window.expired=()=>{button.disabled=true}
      button.before(widget)
      const script=document.createElement('script')
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js'
      script.onerror=()=>{status.textContent='Verification unavailable. Please reload.'}
      document.head.append(script)
    }).catch(()=>{status.textContent='Please reload to start verification.'})
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(button.disabled||!form.reportValidity())return;
      const data=new FormData(form);
      const body={token:data.get('cf-turnstile-response'),name:data.get('name').trim(),relationship:data.get('relationship'),message:data.get('message').trim(),consent:form.elements.consent.checked};
      if(!body.name||!body.message){status.textContent='Please enter your name and message.';return}
      status.textContent='Sending…';
      button.disabled=true;
      try{
        const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
        if(response.status===202&&(await response.json()).status==='pending'){
          form.reset();
          status.textContent='Thank you. Your words have been received and will be reviewed before publication.';
          return;
        }
        status.textContent=response.status===429?'Please wait a minute and try again.':response.status===400?'Please check your name, relationship and message.':'Unable to confirm receipt. Please try again later.';
      }catch{status.textContent='Unable to confirm receipt. Please check your connection and try again.'}
      finally{if(window.turnstile){button.disabled=true;window.turnstile.reset()}else button.disabled=false}
    });
  }
  const list=document.querySelector('.endorsement-list');
  if(!list)return;
  const status=document.getElementById('list-status');
  function element(tag,cls,text){
    const node=document.createElement(tag);node.className=cls;
    if(text!==undefined)node.textContent=text;
    return node;
  }
  async function load(){
    try{
      const response=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw Error();
      const rows=await response.json();
      // Only fixed local SVGs enter this template. Review fields always use textContent.
      const artwork=document.createElement('template');
      artwork.innerHTML="<svg viewBox=\"0 0 60 60\"><circle r=\"30\" cx=\"30\" cy=\"30\" fill=\"#dce5d8\"/><path d=\"M8 60c3-13 11-19 22-19s19 6 22 19\" fill=\"#758d70\"/><ellipse cx=\"30\" cy=\"27\" rx=\"13\" ry=\"16\" fill=\"#d9a47f\"/><path d=\"M17 26c-2-14 6-21 15-20 10 0 15 9 11 21l-4-10c-7 3-14 3-21-2z\" fill=\"#5b493d\"/><circle cx=\"25\" cy=\"28\" r=\"1.3\"/><circle cx=\"35\" cy=\"28\" r=\"1.3\"/></svg><svg viewBox=\"0 0 60 60\"><circle r=\"30\" cx=\"30\" cy=\"30\" fill=\"#dfe4ec\"/><path d=\"M8 60c3-13 11-19 22-19s19 6 22 19\" fill=\"#687b96\"/><ellipse cx=\"30\" cy=\"27\" rx=\"13\" ry=\"16\" fill=\"#edc3a2\"/><path d=\"M17 24c0-12 7-18 15-17 9 0 14 8 11 18-3-6-7-9-13-9-4 4-8 6-13 8\" fill=\"#4a403c\"/><circle cx=\"25\" cy=\"28\" r=\"1.3\"/><circle cx=\"35\" cy=\"28\" r=\"1.3\"/></svg><svg viewBox=\"0 0 60 60\"><circle r=\"30\" cx=\"30\" cy=\"30\" fill=\"#efe0d7\"/><path d=\"M8 60c3-13 11-19 22-19s19 6 22 19\" fill=\"#b77c67\"/><ellipse cx=\"30\" cy=\"28\" rx=\"13\" ry=\"16\" fill=\"#c98e6b\"/><path d=\"M16 28c-2-13 5-21 15-21 11 0 16 10 12 23l-4-12c-7 5-14 5-21 2z\" fill=\"#3d332f\"/><circle cx=\"25\" cy=\"29\" r=\"1.3\"/><circle cx=\"35\" cy=\"29\" r=\"1.3\"/></svg><svg viewBox=\"0 0 60 60\"><circle r=\"30\" cx=\"30\" cy=\"30\" fill=\"#e9e3cf\"/><path d=\"M8 60c3-13 11-19 22-19s19 6 22 19\" fill=\"#8a8060\"/><ellipse cx=\"30\" cy=\"27\" rx=\"13\" ry=\"16\" fill=\"#e0b28e\"/><path d=\"M17 25c0-12 7-18 15-17 9 0 14 8 11 18-4-5-9-7-14-7-4 2-7 4-12 6\" fill=\"#76604b\"/><circle cx=\"25\" cy=\"28\" r=\"1.3\"/><circle cx=\"35\" cy=\"28\" r=\"1.3\"/></svg>";
      const portraits=artwork.content.children;
      const roles=new Map([['Client','client'],['Colleague','colleague'],['Friend','friend'],
        ['Former Manager','manager'],['Former manager / supervisor','manager'],
        ['Collaborator','colleague'],['Other','client']]);
      const context=['Garden project','Project collaboration','Personal','Previous workplace'];
      const cards=rows.map(row=>{
        const article=element('article','endorsement'),person=element('div','person'),bio=element('div','');
        const avatar=element('div','avatar');
        const index=row.sample ? row.sample-1 : Array.from(row.name).reduce((sum,c)=>sum+c.codePointAt(0),0)%portraits.length;
        avatar.setAttribute('aria-hidden','true');
        avatar.append(portraits[index].cloneNode(true));
        bio.append(element('p','person-name',row.name),element('span','role '+(roles.get(row.relationship)||'client'),row.relationship));
        person.append(avatar,bio);
        const details=element('div','');
        const copy=element('p','endorsement-copy',row.sample?row.message.replace(/^Sample only · /,''):row.message);
        copy.style.whiteSpace='pre-wrap';
        article.style.overflowWrap='anywhere';
        details.append(copy);
        const label=row.sample?context[index]+' · Sample profile':row.month;
        if(label)details.append(element('p','endorsement-by',label));
        article.append(person,details);
        return article;
      });
      list.replaceChildren(...cards);
      const samples=rows.filter(row=>row.sample).length;
      status.textContent=!rows.length?'No endorsements have been published yet.':
        samples===rows.length?'Sample entries for layout preview · Not real endorsements':
        samples?'Entries marked “Sample profile” are for layout preview only.':'';
      status.hidden=!status.textContent;
    }catch{list.replaceChildren();status.hidden=false;status.textContent='Endorsements are temporarily unavailable. Please try again later.'}
  }
  load();
  window.addEventListener('pageshow',event=>{if(event.persisted)load()});
})();
