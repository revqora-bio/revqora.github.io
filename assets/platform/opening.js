// Start before the legacy homepage is painted, independent of dictionary loading.
(function opening(){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');

 function el(parent,tag,text='',className=''){
  const node=document.createElement(tag);
  node.className=className;node.textContent=text;parent.append(node);
  return node;
 }
 if(!navigator.onLine||reduce.matches||location.hash||location.search)return;
 try{if(sessionStorage.getItem('bio-reveal'))return;sessionStorage.setItem('bio-reveal','1')}catch{return}
 const stage=el(document.body,'div','','opening');
 const field=el(stage,'canvas');field.width=900;field.height=520;field.setAttribute('aria-hidden','true');
 const ctx=field.getContext('2d');
 if(!ctx){stage.remove();return}
 const nodes=Array.from({length:85},(_,i)=>[450+390*Math.sin(i*37)*Math.cos(i*9),260+225*Math.sin(i*9)]);
 for(const [x,y] of nodes){
  ctx.fillStyle='#78fff5';ctx.beginPath();ctx.arc(x,y,1.35,0,7);ctx.fill();
  ctx.strokeStyle='#36ece832';
  for(const [u,v] of nodes)if(u<x&&Math.hypot(x-u,y-v)<105){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()}
 }
 stage.lang='en';
 const orbit=el(stage,'div','','orbit');
 const img=el(orbit,'img');
 img.alt='';img.width=img.height=1254;img.fetchPriority='high';
 img.src='assets/brand/master.webp';
 el(stage,'strong','REVQORA BIO');el(stage,'small','GLOBAL BIOMEDICAL INTELLIGENCE');
 el(stage,'span','Connect. Learn. Advance.');
 const skip=el(stage,'button','Skip Intro');
 skip.type='button';
 const finish=()=>{
  stage.remove();document.removeEventListener('keydown',finish);
  window.removeEventListener('hashchange',finish);reduce.removeEventListener('change',finish);
 };
 stage.onanimationend=e=>{if(e.target===stage)finish()};
 window.addEventListener('hashchange',finish);
 reduce.addEventListener('change',finish);
 skip.onclick=finish;document.addEventListener('keydown',finish);
 setTimeout(finish,2350);
})();
