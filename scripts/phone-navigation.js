
{
 const nav=document.querySelector('.watsen-nav');
 const menu=document.createElement('button');
 nav.id='home-navigation';
 menu.className='phone-menu';
 menu.type='button';
 menu.setAttribute('aria-controls',nav.id);
 function expand(open){
   menu.setAttribute('aria-expanded',String(open));
   menu.textContent=open?'Close':'Menu';
 }
 expand(false);
 menu.onclick=()=>expand(menu.getAttribute('aria-expanded')!=='true');
 nav.before(menu);
 nav.parentElement.addEventListener('keydown',e=>{
   if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){expand(false);menu.focus()}
 });
 nav.addEventListener('click',()=>expand(false));
}
