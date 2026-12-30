// One coordinator for document entrances, hash changes and newly inserted results.
const reduced=window.bioMotion||matchMedia('(prefers-reduced-motion: reduce)');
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
   document.body.style.setProperty('--travel',direction*10+'px');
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

// Only arm content below the fold. The page entrance already covers visible
// content, including a restored scroll position on Back/Forward.
const seen=new WeakSet();
const pending=new Set();
const waiting=new Set();
const running=new Map();
const selector=[
 '.mission','.science-map','.outreach','.section>h2','#community>p','.socials','.learning>p','.resource-index>a','.card','.crosslinks','.timeline>section',
 '.launch-panel','.lesson','.mission-mark','.network-view','.policy details',
 '.platform .login','.platform .facts','#results article'
].join(',');
function release(node){
 observer.unobserve(node);
 pending.delete(node);
 waiting.delete(node);
 node.classList.remove('reveal-wait');
}
const observer=window.IntersectionObserver&&Element.prototype.animate&&new IntersectionObserver(entries=>{
 let stagger=0;
 for(const {target:node,isIntersecting,boundingClientRect:rect} of entries){
  if(!pending.has(node))continue;
  if(!node.isConnected||reduced.matches){release(node);continue}
  if(!rect.height)continue;
  if(!isIntersecting){
   if(rect.top>=innerHeight-40&&!waiting.has(node)){
    waiting.add(node);
    node.classList.add('reveal-wait');
   }
   continue;
  }
  const armed=waiting.has(node);
  seen.add(node);
  node.classList.add("in-view");
  release(node);
  if(!armed||node.matches(':focus-within')||rect.bottom<=0)continue;
  const effect=animate(node,[
   {opacity:.24,translate:'0 18px'},
   {opacity:1,translate:'0 0'}
  ],650,Math.min(stagger++,3)*70);
  running.set(node,effect);
  effect.onfinish=effect.oncancel=()=>running.delete(node);
 }
},{rootMargin:'0px 0px -36px'});
function eligible(node){
 return !node.querySelector('input,textarea,select');
}
export function reveal(container){
 if(!observer)return;
 for(const node of container.querySelectorAll(selector)){
  // Never stack the fade of a card with that of a containing panel.
  if(seen.has(node)||pending.has(node)||!eligible(node))continue;
  const ancestor=node.parentElement.closest(selector);
  if(ancestor&&eligible(ancestor))continue;
  if(reduced.matches)continue;
  pending.add(node);
  // Arm synchronously so rapid scrolling cannot outrun the first IO callback.
  if(node.getBoundingClientRect().top>=innerHeight){
   waiting.add(node);
   node.classList.add('reveal-wait');
  }
  observer.observe(node);
 }
}
reduced.addEventListener('change',()=>{
 if(!reduced.matches){reveal(document);return}
 for(const node of pending)release(node);
 for(const effect of running.values())effect.cancel();
 departing?.cancel();
});
document.addEventListener('focusin',event=>{
 if(!event.target.matches(":focus-visible"))return;
 const node=event.target.closest(selector);
 if(pending.has(node)){seen.add(node);release(node)}
 running.get(node)?.cancel();
});
document.addEventListener('toggle',event=>{
 const panel=event.target;
 if(panel.matches('details[open]:not(.account-menu)')){
  for(const child of panel.children)if(child.tagName!=='SUMMARY')animate(child,[{opacity:.15,transform:'translateY(-7px)'},{opacity:1,transform:'none'}],280);
 }
},true);
export function watchResults(container){
 const updates=new MutationObserver(records=>{
  // A route commit or filter can discard still-unseen cards.
  for(const node of pending)if(!node.isConnected)release(node);
  const grids=new Set();
  for(const {target,addedNodes} of records){
   if(addedNodes.length&&target.matches?.('.grid,#results'))grids.add(target);
  }
  for(const grid of grids)reveal(grid);
 });
 updates.observe(container,{childList:true,subtree:true});
}
