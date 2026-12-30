// One coordinator for document entrances, hash changes and newly inserted results.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ease='cubic-bezier(.2,.72,.25,1)';
const positions=new Map();
let entry,departing,epoch=0;
function animate(node,frames,duration,delay=0){
 if(!node?.animate||reduced.matches)return;
 return node.animate(frames,{duration,delay,easing:ease,fill:'backwards'});
}
function remember(){
 if(!entry)return;
 const focus=document.activeElement;
 positions.set(entry,{y:scrollY,href:focus?.closest('a')?.href});
}
document.addEventListener('click',e=>{if(e.target.closest('a'))remember()},true);
window.addEventListener('scroll',remember,{passive:true});
window.addEventListener('pagehide',remember);
export function begin(main,root){
 const current=++epoch;
 departing?.cancel();
 const from=root.hidden?main:root;
 const changed=entry&&history.state?.bioEntry!==entry;
 const destination=history.state?.bioEntry;
 const restore=changed&&positions.get(destination);
 const next=destination||Date.now()+Math.random();
 const direction=(document.dir==='rtl'?-1:1)*(next<entry?-1:1);
 if(changed){
  entry=null;
  departing=animate(from,[{opacity:1,transform:'none'},{opacity:.42,transform:'translateX('+(-direction*18)+'px)'}],145);
  if(departing)departing.effect.updateTiming({fill:'forwards'});
 }
 document.body.classList.add('routing');
 const exit=departing?.finished.catch(()=>{});
 return {exit,commit(active,update){
  if(current!==epoch)return;
  departing?.cancel();departing=null;
  document.body.classList.remove('routing');
  const target=active?root:main;
  main.hidden=active;root.hidden=!active;
  update();
  target.dataset.route=location.hash||'index';
  if(!destination)history.replaceState({...history.state,bioEntry:next},'',location.href);
  if(changed||!entry){
   document.body.style.setProperty('--travel',direction*24+'px');
   if(!active)animate(main,[{transform:'translateY(18px)'},{transform:'none'}],440);
   const focus=restore?.href&&[...target.querySelectorAll('a')].find(a=>a.href===restore.href);
   const anchor=!active&&location.hash&&document.getElementById(location.hash.slice(1));
   const node=focus||anchor||target.querySelector('input[type=search],h1');
   if(changed||active){
    if(node&&!node.matches('a,input,button'))node.tabIndex=-1;
    node?.focus({preventScroll:true});
    if(anchor)anchor.scrollIntoView({behavior:'instant'});
    else window.scrollTo({top:restore?.y||0,behavior:'instant'});
   }
  }
  entry=next;
 }};
}

const seen=new WeakSet();
const observer=window.IntersectionObserver&&new IntersectionObserver(entries=>{
 for(const {target:node,isIntersecting} of entries){
  if(!isIntersecting)continue;
  observer.unobserve(node);
  const index=[...node.parentElement?.children||[]].indexOf(node);
  const shift=node.matches('img,.timeline section')?14:22;
  animate(node,[{transform:'translateY('+shift+'px)'},{transform:'none'}],480,Math.max(0,index%4)*60);
 }
},{threshold:0,rootMargin:'0px 0px -3%'});
const selector='.section,.grid>.card,.timeline>section,.launch-panel,.preview-links>a,.lesson,.resource-index>a,.mission-mark,.network-view,.policy details,.platform .login,.platform form,.platform .facts,.platform .card:not(.bio-item),#results article,.feature-band';
export function reveal(container){
 if(!observer)return;
 for(const node of container.querySelectorAll(selector)){
  if(seen.has(node))continue;
  seen.add(node);observer.observe(node);
 }
}
document.addEventListener('toggle',event=>{
 const panel=event.target;
 if(panel.matches('details[open]:not(.account-menu)')){
  for(const child of panel.children)if(child.tagName!=='SUMMARY')animate(child,[{opacity:.15,transform:'translateY(-7px)'},{opacity:1,transform:'none'}],280);
 }
},true);
export function watchResults(container){
 const updates=new MutationObserver(records=>{
  for(const {target,addedNodes} of records){
   if(addedNodes.length&&target.matches?.('.grid,#results'))reveal(target);
  }
 });
 updates.observe(container,{childList:true,subtree:true});
}
