import {gateLink,studentGuard} from './access.js';
import {el,box,link,button,field,form,tr,db,account,user,ok,manage,upload,attachment,image,safeText,download,toast,refresh,locale} from './common.js';
export const categories=['Job','Internship','Research','Fellowship','Scholarship','Workshop','Training','Conference','Hackathon'];
import {days,closed,deadline,cutoff,status,verification,report,compare} from './intelligence.js';
export {days};
export function date(d){return new Intl.DateTimeFormat(locale,{dateStyle:'medium',calendar:'gregory',timeZone:'UTC'}).format(new Date(d))}
export function calendar(p){
 if(!p.deadline)return;
 const start=p.deadline.replaceAll('-','');
 const esc=s=>s.replaceAll('\\','\\\\').replaceAll(',','\\,').replaceAll(';','\\;').replace(/[\r\n]/g,' ');
 const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
 const when=p.deadline_at?'DTSTART:'+new Date(cutoff(p)).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z':'DTSTART;VALUE=DATE:'+start;
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//REVQORA BIO//Deadlines//EN','BEGIN:VEVENT','UID:'+p.id+'@revqora-bio.github.io','DTSTAMP:'+stamp,when,'SUMMARY:'+esc(p.title),'DESCRIPTION:'+esc(p.source),'END:VEVENT','END:VCALENDAR',''];
 const encoder=new TextEncoder();
 const folded=lines.map(line=>{
  let part='',out='';
  for(const c of line){
   if(encoder.encode(part+c).length>75){out+=part+'\r\n';part=' '}
   part+=c;
  }
  return out+part;
 });
 download('deadline.ics',folded.join('\r\n'),'text/calendar');
}
function languageLabel(parent,p){
 const text=tr(p.translated?'Reviewed translation':'Original language')+' · '+(p.translated?locale:p.locale);
 el(parent,'small',text,'muted');
 if(p.original)button(parent,'Read the original',()=>safeText(parent,p.original.title+'\n'+p.original.body));
}
export function card(parent,p,heading='h3'){
 const c=el(parent,'article','','card bio-item');
 if(p.logo)image(c,p.logo);
 el(c,'div',[p.featured?tr('Featured'):'',tr(p.category||p.kind),p.country].filter(Boolean).join(' · '),'tag');
 const a=link(el(c,heading),p.title,'#bio/item/'+p.id);
 a.lang=p.translated?locale:p.locale;a.dir='auto';
 el(c,'p',[p.organization||p.institution,tr(p.specialty)].filter(Boolean).join(' · '));
 if(p.kind==='Opportunities'||p.deadline){
  const remaining=p.deadline&&!closed(p)?' · '+tr('Days remaining')+' '+days(p):'';
  el(c,'strong',[deadline(p),p.deadline?tr(status(p)):''].filter(Boolean).join(' · ')+remaining,'deadline');
 }
 if(p.source)el(c,'small',tr(verification(p))+(p.checked?' · '+date(p.checked):''),'source-stamp');
 if(p.kind==='Opportunities'&&(p.funding||p.eligibility)){
  const info=el(c,'details','','listing-facts');
  el(info,'summary',tr('Eligibility')+' · '+tr('Funding'));
  if(p.eligibility)el(info,'p',p.eligibility);
  if(p.funding)el(info,'p',p.funding);
 }
 const actions=el(c,'div','','bio-row');
 if(p.source&&(p.confirmed_open||p.source!==p.apply_url||closed(p)||status(p)==='Not yet open'))link(actions,'Official source',p.source,'pill');
 if(p.apply_url&&!p.internal&&!closed(p)&&status(p)!=='Not yet open')link(actions,p.confirmed_open?'Apply':'Official source',p.apply_url,'cta');
 if(p.kind==='Opportunities')report(actions,p);
 languageLabel(c,p);
 return c;
}
export function explorer(parent,data,research=false,category){
 const items=data.filter(p=>research?['Research record'].includes(p.kind)||p.category==='Research'||p.specialty==='Biomedical Research':p.kind==='Opportunities');
 const categories=['Internship','Job','Research','Fellowship','Scholarship','Workshop','Conference','Hackathon','Training'];
 const links=el(parent,'div','','bio-row');
 link(links,'Verification and deadlines','verification.html','pill');
 link(links,'Biomedical glossary','#bio/glossary','pill');
 const controls=el(parent,'div','','bio-form');
 const q=field(controls,'Search opportunities');
 const panel=el(controls,'details','','refine');
 panel.ontoggle=()=>{if(panel.open&&matchMedia('(max-width:800px)').matches)panel.scrollIntoView({block:'nearest'})};
 el(panel,'summary',tr('Filter'));
 const advanced=el(panel,'div','','bio-form');
 const filters={};
 for(const [key,label] of Object.entries({country:'Country',institution:'Institution',category:'Category',specialty:'Specialization',funding:'Funding',degree:'Degree',eligibility:'Eligibility',mode:'Work arrangement'})){
  const values=[...new Set(items.flatMap(p=>key==='country'?p.country.split(', '):[p[key]]).filter(Boolean))].sort();
  filters[key]=field(advanced,label,[['',tr('All')],...new Set(key==='category'&&!research?[...categories,...values]:values)]);
 }
 if(!research&&categories.includes(category))filters.category.value=category;
 const regions=[];
 if(research){
  const countries=el(parent,'div','','countries');
  countries.setAttribute('role','group');
  countries.setAttribute('aria-label',tr('Country'));
  for(const option of filters.country.options){
   const chip=button(countries,option.text,()=>{
    filters.country.value=option.value;
    update();
   });
   regions.push([chip,option.value]);
  }
 }
 if(!research){
  const strip=el(parent,'div','','countries categories');
  strip.setAttribute('role','group');strip.setAttribute('aria-label',tr('Category'));
  for(const option of filters.category.options){
   const count=items.filter(p=>!option.value||p.category===option.value).length;
   const chip=button(strip,option.text,()=>{filters.category.value=option.value;update()});
   el(chip,'span',' '+count);
   regions.push([chip,option.value]);
  }
  gateLink(parent,'Create company listing','company');
 }
 const by=field(advanced,'Deadline','date');
 const state=field(advanced,'Status',[['',tr('All')],'Open','Closing soon','Deadline passed','Deadline unknown','Not yet open']);
 const sort=field(controls,'Sort',['Newest first','Deadline','Organization']);
 button(advanced,'Clear filters',()=>{for(const i of controls.querySelectorAll('input,select'))i.tagName==='SELECT'?i.selectedIndex=0:i.value='';update()});
 button(advanced,'Close',()=>{panel.open=false;panel.querySelector('summary').focus()});
 panel.onkeydown=e=>{if(e.key==='Escape'){panel.open=false;panel.querySelector('summary').focus()}};
 const total=el(parent,'p');total.role='status';
 const addCompare=research?null:compare(parent);
 const grid=el(parent,'div','','grid');
 function update(){
  for(const [chip,value] of regions)chip.setAttribute('aria-pressed',String(filters[research?"country":"category"].value===value));
  grid.replaceChildren();
  const results=items.filter(p=>{
   if(state.value&&state.value!==status(p)&&!(state.value==='Open'&&status(p)==='Closing soon'&&p.confirmed_open&&verification(p)==='Verified against official source'))return false;
   if(by.value&&(!p.deadline||p.deadline>by.value))return false;
   if(!Object.values(p).map(x=>typeof x==='string'?x+' '+tr(x):'').join(' ').toLowerCase().includes(q.value.trim().toLowerCase()))return false;
   return Object.entries(filters).every(([k,i])=>!i.value||(k==='country'?p.country.split(', ').includes(i.value):p[k]===i.value));
  }).sort((a,b)=>sort.value==='Organization'?(a.institution||a.organization||'').localeCompare(b.institution||b.organization||'',locale):sort.value==='Deadline'?cutoff(a)-cutoff(b):Date.parse(b.publish_at||b.verified_at)-Date.parse(a.publish_at||a.verified_at));
  total.textContent=tr('Results')+' · '+results.length;
  for(const k of ['Closing soon','Deadline passed','Deadline unknown']){
   total.textContent+=' · '+tr(k)+' '+results.filter(p=>status(p)===k).length;
  }
  results.forEach((item,i)=>{
   const node=card(grid,item,'h2');
   node.style.setProperty('--order',Math.min(i,3));
   if(addCompare)addCompare(node,item);
  });
  if(!results.length){el(grid,'p',tr('No results'));button(grid,'Clear filters',()=>advanced.querySelector('button').click())}
 }
 controls.oninput=update;update();
}
export async function details(parent,p){
 if(!p)return el(parent,'p',tr('No results'));
 languageLabel(parent,p);
 const content=box(parent,'');
 content.lang=p.translated?locale:p.locale;content.dir='auto';
 if(p.image)image(content,p.image);
 safeText(content,p.body);
 attachment(content,p.attachment);
 const dl=el(parent,'dl','','facts');
 for(const [k,key] of Object.entries({institution:'Institution',country:'Country',location:'Location',category:'Category',specialty:'Specialization',degree:'Degree',citizenship:'Citizenship',eligibility:'Eligibility',funding:'Funding',mode:'Work arrangement',opens:'Opening date',deadline:'Deadline',duration:'Duration',checked:'Last verified',updated:'Last updated'})){
  if(!p[k]&&!(['funding','citizenship','deadline','duration','mode','degree','opens'].includes(k)&&p.kind==='Opportunities'))continue;
  el(dl,'dt',tr(key));el(dl,'dd',!p[k]?tr('Not specified'):k==='deadline'?deadline(p):['opens','updated','checked'].includes(k)?date(p[k]):tr(p[k]));
 }
 el(dl,'dt',tr('Verification'));el(dl,'dd',tr(verification(p)));
 if(p.deadline){el(dl,'dt',tr('Status'));el(dl,'dd',tr(status(p)))}
 if(p.evidence){
  el(dl,'dt',tr('Verification evidence'));el(dl,'dd',p.evidence).lang='en';
 }
 for(const number of p.editions||[])link(parent,'Daily Bio Brief #'+number,'daily-brief.html#edition-'+number);
 link(parent,'Verification and deadlines','verification.html');
 const row=el(parent,'div','','bio-row');
 if(p.source)link(row,'Official source',p.source,'pill');
 if(p.specialty)link(row,'Career roadmaps','#bio/paths/'+encodeURIComponent(p.specialty),'pill');
 if(p.kind!=='Opportunities'){if(!studentGuard())gateLink(row,'Research alerts');return}
 report(row,p);
 if(!studentGuard()){
  const list=box(parent,'Application checklist','card bio-form');
  for(const key of ['Eligibility','Resume','Cover letter','Application deadline'])field(list,key,'checkbox');
 }
 const blocked=closed(p)||p.opens&&p.opens>new Date().toISOString().slice(0,10);
 if(p.deadline&&!closed(p))button(row,'Add to calendar',()=>calendar(p));
 if(blocked)el(row,'strong',tr(status(p)));
 else if(p.apply_url&&!p.internal)link(row,'Apply',p.apply_url,'cta');
 if(!studentGuard()){gateLink(row,'Save');gateLink(row,'Track application');return}
 const saved=await ok(db.from('bookmarks').select('*').eq('post',p.id));
 button(row,saved.length?'Remove':'Save',async()=>{
  await ok(saved.length?db.from('bookmarks').delete().eq('post',p.id):db.from('bookmarks').insert({post:p.id,account:user.id}));refresh();
 });
 const {checklist}=await import('./paths.js');
 await checklist(parent,p.id,['Eligibility','Resume','Cover letter','Application deadline','Application submitted']);
 const submitted=await ok(db.from('applications').select('*').eq('post',p.id));
 if(submitted.length)return link(parent,'Application history','#bio/student');
 if(blocked)return;
 const f=form(parent,p.internal?'Submit':'Application submitted',async()=>{
  const doc=p.internal?(file.files.length?await upload(file.files[0]):existing.value||null):null;
  await manage('apply',{id:p.id,statement:statement.value,document:doc});toast('Application submitted');refresh();
 });
 const statement=field(f,p.internal?'Personal information':'Notes','textarea','',p.internal);
 let file,existing;
 if(p.internal){
  const docs=await ok(db.storage.from('rb-private').list(user.id));
  existing=field(f,'My documents',[['','—'],...docs.map(x=>[user.id+'/'+x.name,x.name])]);
  file=field(f,'Resume','file');file.accept='application/pdf';
 }
}
