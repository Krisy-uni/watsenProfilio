(() => {
  const endpoint='/api/endorsements';
  const form=document.querySelector('.leave-form');
  if(form){
    const button=form.querySelector('.send'),status=document.getElementById('submission-status');
    button.disabled=false;
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(button.disabled||!form.reportValidity())return;
      const data=new FormData(form);
      const body={name:data.get('name').trim(),relationship:data.get('relationship'),message:data.get('message').trim(),consent:form.elements.consent.checked};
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
      finally{button.disabled=false}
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
      const portraits=document.getElementById('portraits').content.children;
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
        details.append(copy,element('p','endorsement-by',row.sample?context[index]+' · Sample profile':'Shared with permission'));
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
