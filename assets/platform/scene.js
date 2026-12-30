import {el,link,tr,locale} from './common.js';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const nav=document.querySelector('nav');
const narrow=matchMedia('(max-width:1090px)');
const originals=[...nav.querySelectorAll('a:not(.brand)')];
const brand=nav.querySelector('.brand');
const types=['home','explore','research','paths','toolkit','knowledge','collaboration','search'];
const hero=document.querySelector('.hero');
const logo='assets/brand/nav.webp',emblem='assets/brand/globe.webp',network='banner.webp';
let last=location.href;
const transition=()=>{
 const next=location.href;
 if(last===next)return;
 const rank=url=>types.indexOf(url.split('#bio/')[1]?.split('/')[0]||'home');
 const direction=rank(next)<rank(last)?-1:1;
 document.body.style.setProperty('--travel',direction*(document.dir==='rtl'?-1:1)*38+'px');
 last=next;
};
document.addEventListener('click',e=>{
 const menu=nav.querySelector('details');
 if(menu&&!menu.contains(e.target))menu.open=false;
});
export function header(pages){
 transition();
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
 for(const k of ['home','knowledge','collaboration','student','company','privacy'])link(list,pages[k],'#bio/'+k);
 originals[1].textContent=tr('Explore resources');
 list.append(originals[1],originals[2],originals[3],originals[5],theme);
 const search=link(nav,'','#bio/search','search-icon');search.setAttribute('aria-label',tr('Search the site'));
 nav.append(trigger,menu);
 menu.onkeydown=e=>{if(e.key==='Escape'){menu.open=false;summary.focus()}};
 menu.onfocusout=e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget))menu.open=false};
 menu.onclick=e=>{if(e.target.closest('a'))menu.open=false};
 nav.classList.add('unified');
 const links=[...primary.children];
 function layout(){
  if(narrow.matches||locale!=='en')list.prepend(...links);
  else primary.append(...links);
 }
 narrow.onchange=layout;
 layout();
 nav.classList.toggle('compact',locale!=='en');
 brand.querySelector('img').src=logo;
}
const observer=new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  const node=entry.target;observer.unobserve(node);
  if(!reduce.matches)node.animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none'}],
   {duration:600,delay:60*([...node.parentElement.children].indexOf(node)%4),easing:'cubic-bezier(.2,.72,.25,1)',fill:'backwards'});
 }
},{threshold:0.04});
export function reveal(container){
 for(const item of container.querySelectorAll('.section,.grid>.card,.timeline>section,.feature-band'))observer.observe(item);
}
function opening(){
 if(!navigator.onLine||reduce.matches||location.hash||location.search)return;
 try{if(sessionStorage.getItem('bio-reveal'))return;sessionStorage.setItem('bio-reveal','1')}catch{return}
 const stage=el(document.body,'div','','opening');
 const field=el(stage,'canvas');field.width=900;field.height=520;field.setAttribute('aria-hidden','true');
 const ctx=field.getContext('2d');
 const nodes=Array.from({length:85},(_,i)=>[450+390*Math.sin(i*37)*Math.cos(i*9),260+225*Math.sin(i*9)]);
 for(const [x,y] of nodes){
  ctx.fillStyle='#78fff5';ctx.beginPath();ctx.arc(x,y,1.35,0,7);ctx.fill();
  ctx.strokeStyle='#36ece832';
  for(const [u,v] of nodes)if(u<x&&Math.hypot(x-u,y-v)<105){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()}
 }
 stage.lang='en';
 const orbit=el(stage,'div','','orbit');
 for(const file of ['assets/brand/master.webp',emblem]){
  const img=el(orbit,'img');img.alt='';img.src=file;
 }
 el(stage,'strong','REVQORA BIO');el(stage,'small','GLOBAL BIOMEDICAL INTELLIGENCE');
 el(stage,'span','Connect. Learn. Advance.');
 const skip=el(stage,'button','Skip');
 const finish=()=>{stage.remove();document.removeEventListener('keydown',finish)};
 skip.onclick=finish;document.addEventListener('keydown',finish);
 setTimeout(finish,2350);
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
  const stars=dots.map(([x,y],i)=>[x*w+12*Math.sin(t+i),y*h+8*Math.cos(t+i)]);
  stars.forEach(([x,y],i)=>{
   ctx.fillStyle='rgba(102,245,239,.55)';ctx.fillRect(x,y,1.7,1.7);
   for(let j=0;j<i;j++)if(Math.hypot(stars[j][0]-x,stars[j][1]-y)<w*.105)line(stars[j],[x,y],'rgba(98,236,247,.12)');
  });
  ctx.save();ctx.translate(w*.5,h*.48+offset);ctx.rotate(.63);
  const r=Math.min(w,h)*.237;
  for(let i=-100;i<=100;i++){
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
  if(now-then>48){then=now;offset=Math.min(scrollY*.09,45);draw(now)}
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
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(canvas);
 reduce.onchange=sync;document.addEventListener('visibilitychange',sync);
}
export function picture(parent,file=network){
 const networkView=el(parent,'div','','network-view');
 const img=el(networkView,'img','','panorama');img.src=file;img.srcset='assets/brand/network-small.webp 960w, banner.webp 2048w';img.alt='REVQORA BIO · Global Biomedical Engineering & MedTech Network';img.loading='lazy';return img;
}
export function landing(main){
 if(!document.querySelector('footer .seal')){
  const seal=el(document.querySelector('footer .wrap'),'img','','seal');seal.src=logo;seal.alt='';seal.loading='lazy';
 }
 if(!hero){
  if(location.pathname.endsWith('about.html')&&!main.querySelector('.mission-mark')){
   const img=el(main,'img','','mission-mark');img.src=emblem;img.alt='REVQORA BIO';main.prepend(img);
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
  helix(canvas);opening();
  el(lead,'div','','pitch');
  const old=hero.querySelector('h1');const title=el(hero,'h2');title.append(...old.childNodes);old.replaceWith(title);
  hero.querySelector('img').loading='lazy';
 }
 const pitch=lead.querySelector('.pitch');pitch.replaceChildren();
 el(pitch,'div','REVQORA BIO  /  MEDTECH','signal').lang='en';
 const h=el(pitch,'h1');
 if(locale==='en'){h.append('Global ');el(h,'span','Biomedical');h.append(' Intelligence')}
 else h.textContent=tr('Global biomedical intelligence');
 const p=el(pitch,'p',locale==='en'?'Find biomedical opportunities, explore research and build the skills for your next step in MedTech.':tr('Browse established career, research and learning resources.'));
 const buttons=el(pitch,'div','','actions');
 link(buttons,tr('Explore opportunities ↗').replace('↗','').trim(),'#bio/explore','cta');
 link(buttons,'Research discovery','#bio/research','pill');
 link(pitch,'Career paths','#bio/paths','pathway');
 reveal(main);
}
