import {network,preferences} from './science.js';
import {reveal} from './motion.js';
import {el,link,tr,locale} from './common.js';
const reduce=window.bioMotion||matchMedia('(prefers-reduced-motion: reduce)');
const nav=document.querySelector('nav');
const narrow=matchMedia('(max-width:1220px)');
const originals=[...nav.querySelectorAll('a:not(.brand)')];
const brand=nav.querySelector('.brand');

const hero=document.querySelector('.hero');
const logo='assets/brand/nav.webp',emblem='assets/brand/master.webp',networkBanner='banner.webp';
document.addEventListener('click',e=>{
 const menu=nav.querySelector('details');
 if(menu&&!menu.contains(e.target))menu.open=false;
});
export function header(pages){

 const trigger=document.getElementById('locale');
 const theme=document.getElementById('theme');
 nav.replaceChildren(brand);
 const primary=el(nav,'div','','primary-links');
 const menu=el(nav,'details','','account-menu');
 const summary=el(menu,'summary',tr('Explore'));summary.setAttribute('aria-label',tr('Explore'));
 const list=el(menu,'div','','menu-list');
 const keys=['explore','research','paths','toolkit'];
 for(const k of keys)link(primary,pages[k],'#bio/'+k);
 primary.append(originals[0],originals[4]);
 for(const node of [...primary.children]){

  if(node.hash?location.hash.split('/').slice(0,2).join('/')===node.hash:!location.hash&&node.pathname===location.pathname)node.setAttribute('aria-current','page');
  else node.removeAttribute('aria-current');

 }
 const workspace=link(nav,'Workspace','#bio/home','workspace-entry');
 workspace.setAttribute('aria-label',tr('Workspace'));
 for(const k of ['knowledge','collaboration','student','company','privacy'])link(list,pages[k],'#bio/'+k);
 originals[1].textContent=tr('Explore resources');
 list.append(originals[1],originals[2],originals[3],originals[5],theme);
 preferences(list);
 const search=link(nav,'','#bio/search','search-icon');search.setAttribute('aria-label',tr('Search the site'));
 nav.append(trigger,menu);
 menu.onkeydown=e=>{if(e.key==='Escape'){menu.open=false;summary.focus()}};
 menu.onfocusout=e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget))menu.open=false};
 menu.onclick=e=>{if(e.target.closest('a'))menu.open=false};
 for(const node of nav.querySelectorAll('a[href*="#bio/"]')){
  if(node.hash===location.hash.split('/').slice(0,2).join('/'))node.setAttribute('aria-current','page');
 }
 nav.classList.add('unified');
 const links=[...primary.children];
 function layout(){
  if(narrow.matches||locale!=='en')list.prepend(...links,workspace);
  else primary.append(...links,workspace);
 }
 narrow.onchange=layout;
 layout();
 nav.classList.toggle('compact',locale!=='en');
 const mark=brand.querySelector('img');
 mark.srcset=logo+' 1x, assets/brand/mark.webp 3x';
 brand.setAttribute('aria-label','REVQORA BIO');
 if(!location.hash&&location.pathname.match(/(?:index.html|\/)$/))brand.setAttribute('aria-current','page');
 else brand.removeAttribute('aria-current');
}
function helix(canvas){
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 let w,h,visible=false,frame,offset=0,then=0,paused=false;
 const dots=Array.from({length:100},(_,i)=>[Math.sin(i*23)*.5+.5,Math.cos(i*75)*.5+.5]);
 const line=(a,b,c,width=1)=>{
  ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=width;ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
 };
 function draw(time){
  const t=time*.00038;
  ctx.clearRect(0,0,w,h);
  const stars=dots.slice(0,w<640?48:92).map(([x,y],i)=>[x*w+12*Math.sin(t+i),y*h+8*Math.cos(t+i)]);
  stars.forEach(([x,y],i)=>{
   ctx.fillStyle=i%5?'rgba(102,245,239,.55)':'#ad99ec';ctx.fillRect(x,y,1.7,1.7);
   for(let j=0;j<i;j++)if(Math.hypot(stars[j][0]-x,stars[j][1]-y)<w*.105)line(stars[j],[x,y],'rgba(98,236,247,.12)');
  });
  ctx.save();ctx.translate(w*.5,h*.48+offset);ctx.rotate(.63);
  const r=Math.min(w,h)*.237;
  for(let i=-100;i<=100;i+=w<640?2:1){
   const y=i*r*.039,phase=i*.046+t;
   const axis= Math.sin(i*.021)*r*.24;
   const a=axis+r*Math.cos(phase),b=2*axis-a;
   if(i%4===0){
    line([a,y],[b,y+6],'rgba(117,248,246,.35)',1.2);
    for(let k=1;k<13;k++){
     ctx.fillStyle='rgba(132,245,255,.5)';ctx.fillRect(a+(b-a)*k/13,y+k*.45,1.6,1.6);
    }
   }
   for(const sign of [-1,1]){
    const z=sign*Math.sin(phase),x=sign===1?a:b;
    for(let j=-4;j<=4;j++){
     const length=(j===0?1.85:1)*(.92+.39*z)*Math.max(1,r/90);
     const px=x+j*r*.026,py=y+Math.sin(j*14+i)*2;
     ctx.fillStyle=sign===1?'rgba(75,255,219,'+(.68+.3*z)+')':'rgba(96,200,255,'+(.67+.3*z)+')';ctx.fillRect(px,py,length*1.6,length*1.6);
    }
    if(i%10===0){
     const glow=ctx.createRadialGradient(x,y,0,x,y,30);
     glow.addColorStop(0,'#bcffff');glow.addColorStop(.12,'#40fff7aa');glow.addColorStop(1,'#05bde500');
     ctx.fillStyle=glow;ctx.fillRect(x-30,y-30,60,60);
    }
   }
  }
  ctx.restore();
 }
 function loop(now){
  if(now-then>(w<640?72:50)){then=now;offset=Math.min(scrollY*.045,26);draw(now)}
  frame=requestAnimationFrame(loop);
 }
 function sync(){
  cancelAnimationFrame(frame);
  if(reduce.matches){offset=0;draw(0)}
  else if(visible&&!paused&&!document.hidden)frame=requestAnimationFrame(loop);
 }
 const pause=el(canvas.parentNode,'button','','motion-control');
 pause.setAttribute('aria-label','Pause animation');pause.lang='en';
 pause.onclick=()=>{paused=!paused;pause.classList.toggle('paused',paused);pause.setAttribute('aria-label',paused?'Play animation':'Pause animation');sync()};
 new ResizeObserver(()=>{
  w=canvas.clientWidth;h=canvas.clientHeight;
  const scale=Math.min(devicePixelRatio,1.5);
  canvas.width=w*scale;canvas.height=h*scale;ctx.scale(scale,scale);draw(0);
 }).observe(canvas);
 if(window.IntersectionObserver)new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(canvas);
 reduce.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
}
export function picture(parent,file=networkBanner){
 const networkView=el(parent,'div','','network-view');
 const img=el(networkView,'img','','panorama');img.src=file;img.srcset='assets/brand/network-small.webp 960w, banner.webp 2048w';img.alt='REVQORA BIO · Global Biomedical Engineering & MedTech Network';img.width=2048;img.height=682;img.sizes='(max-width: 1330px) 90vw, 1190px';img.loading='eager';return img;
}
export function landing(main){
 if(!document.querySelector('footer .seal')){
  const seal=el(document.querySelector('footer .wrap'),'img','','seal');seal.src=logo;seal.srcset=logo+' 1x, assets/brand/mark.webp 3x';seal.alt='';seal.loading='lazy';
 }
 if(!hero){
  if(location.pathname.endsWith('about.html')&&!main.querySelector('.mission-mark')){
   const img=el(main,'img','','mission-mark');img.src=emblem;img.width=img.height=1254;img.alt='REVQORA BIO';main.prepend(img);
  }
  reveal(main);return;
 }
 let lead=main.querySelector('.lead');
 if(!lead){
  hero.className='mission section';
  lead=el(main,'section','','lead');main.prepend(lead);
  const art=el(lead,'div','','strand');
  const anatomy=el(art,'div','','anatomy');anatomy.setAttribute('aria-hidden','true');
  const canvas=el(art,'canvas');canvas.setAttribute('aria-hidden','true');
  helix(canvas);
  network(main);
  el(lead,'div','','pitch');
  const old=hero.querySelector('h1');const title=el(hero,'h2');title.append(...old.childNodes);old.replaceWith(title);
  hero.querySelector('img').loading='lazy';
 }
 const pitch=lead.querySelector('.pitch');pitch.replaceChildren();
 el(pitch,'div','REVQORA BIO  /  MEDTECH','signal').lang='en';
 const h=el(pitch,'h1');
 if(locale==='en'){
  for(const word of ['Global','Biomedical','Intelligence'])el(h,'span',word+' ','headline-word');
 }
 else h.textContent=tr('Global biomedical intelligence');
 const p=el(pitch,'p',locale==='en'?'Discover verified biomedical opportunities, explore global research and advance your MedTech career.':tr('Browse established career, research and learning resources.'));
 const buttons=el(pitch,'div','','actions');
 link(buttons,tr('Explore opportunities ↗').replace('↗','').trim(),'#bio/explore','cta');
 link(buttons,locale==='en'?'Discover Research':'Research discovery','#bio/research','pill');
 link(pitch,locale==='en'?'Explore Career Paths':'Career paths','#bio/paths','pathway');
 // app.js observes the homepage after highlights settle the section positions.
}
