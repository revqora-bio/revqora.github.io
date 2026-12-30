import {el,link,tr,locale} from './common.js';

const labels={
 ar:['الحركة','حسب النظام','التجربة الكاملة','حركة مخفّضة'],
 hi:['गति','सिस्टम की सेटिंग','पूरा अनुभव','कम गति'],
 fr:['Animations','Selon le système','Expérience complète','Animations réduites'],
 es:['Movimiento','Según el sistema','Experiencia completa','Movimiento reducido'],
 he:['תנועה','לפי המערכת','חוויה מלאה','תנועה מופחתת'],
 fa:['حرکت','مطابق سیستم','تجربه کامل','کاهش حرکت'],
 ur:['حرکت','نظام کے مطابق','مکمل تجربہ','کم حرکت']
};
export function preferences(menu){
 const motion=window.bioMotion;
 if(!motion)return;
 const [name,...choices]=labels[locale]||['Motion','Use system setting','Full Experience','Reduced Motion'].map(tr);
 const label=el(menu,'label',name,'motion-choice');
 const input=el(label,'select');
 choices.forEach((title,i)=>el(input,'option',title).value=['auto','full','reduce'][i]);
 input.value=motion.choice;
 input.onchange=()=>motion.select(input.value);
}
const topics=[
 ['Research','research','Explore programmes by institution and country.'],
 ['Internships','explore/Internship','Check eligibility and application deadlines.'],
 ['Scholarships','explore/Scholarship','Browse funding calls and official criteria.'],
 ['MedTech','knowledge/3','Learn how device design addresses clinical needs.'],
 ['Career guidance','paths','Compare twelve career paths and their skills.'],
 ['Scientific innovation','knowledge/6','Evaluate evidence and research methods.'],
 ['Biomedical education','knowledge','Explore sensors, imaging and healthcare AI.']
];
function mark(parent){
 const img=el(parent,'img');
 img.src='assets/brand/mark.webp';img.width=img.height=124;img.alt='REVQORA BIO';img.loading='lazy';
}
function vector(parent,tag,attrs){
 const child=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [key,value] of Object.entries(attrs))child.setAttribute(key,value);
 parent.append(child);return child;
}
export function network(main){
 const section=document.createElement('section');
 section.className='science-map';
 main.querySelector('#community').before(section);
 el(section,'div','REVQORA BIO     /     07','signal');
 el(section,'h2',tr("Biomedical intelligence network"));
 const chart=el(section,'div','','constellation');
 const svg=vector(chart,'svg',{viewBox:'0 0 1000 500',preserveAspectRatio:'none','aria-hidden':'true'});
 for(const r of [120,180,230])vector(svg,'circle',{cx:500,cy:250,r});
 mark(el(chart,'div','','nucleus'));
 // The links themselves form the accessible list, including on small screens.
 const list=el(chart,'ul');
 topics.forEach(([name,key,text],i)=>{
  const angle=i*2*Math.PI/topics.length-Math.PI/2;
  const x=Math.round(500+370*Math.cos(angle)), y=Math.round(250+202*Math.sin(angle));
  const line=vector(svg,'path',{d:'M500 250 L'+x+' '+y,pathLength:1});
  const item=el(list,'li');
  item.style.left=x/10+'%';item.style.top=y/5+'%';
  for(const node of [line,item])node.style.setProperty('--i',i);
  const a=link(item,name,'#bio/'+key);
  el(a,'small',tr(text));
 });
 const outreach=el(main,'section','','outreach');
 mark(el(outreach,'div','','nucleus'));
 el(outreach,'h2',tr("Discover what matters in biomedical engineering."));
 el(outreach,'p',tr("Connect with global opportunities, discover emerging research and advance your biomedical journey."));
 const actions=el(outreach,'div','','bio-row');
 for(const [name,url] of [['Instagram','https://www.instagram.com/revqorabio/'],['LinkedIn','https://www.linkedin.com/company/revqorabio/'],['Substack','https://revqorabio.substack.com/'],['WhatsApp Channel','https://whatsapp.com/channel/0029VbEQ7FM11ulPzHbP2B0O']])link(actions,name,url,'pill');
}
const bar=el(document.body,'div','','reading-progress');
bar.setAttribute('aria-hidden','true');
let queued=false;
function progress(){
 if(queued)return;
 queued=true;
 requestAnimationFrame(()=>{
  queued=false;
  const length=document.documentElement.scrollHeight-innerHeight;
  const ratio=length>0?Math.min(1,Math.max(0,scrollY/length)):0;
  bar.style.transform='scaleX('+ratio+')';
  document.documentElement.style.setProperty('--depth',ratio.toFixed(3));
 });
}
addEventListener('scroll',progress,{passive:true});
addEventListener('resize',progress);
addEventListener('pageshow',progress);
if(window.ResizeObserver)new ResizeObserver(progress).observe(document.body);
window.bioMotion?.addEventListener('change',()=>{
 const input=document.querySelector('.motion-choice select');
 if(input)input.value=window.bioMotion.choice;
});
progress();
