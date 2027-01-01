import {el,link,field,tr,locale} from './common.js';

export async function catalog(){
 const [records,reviews]=await Promise.all(['catalog','reviews'].map(async name=>{
  const response=await fetch('assets/platform/'+name+'.json');
  if(!response.ok)throw Error(name);
  return response.json();
 }));
 return records.map(p=>{
  const review=reviews[p.id];
  return review?.source===p.source?{...p,...review}:p;
 }).filter(p=>p.publication==='Published');
}
export function verification(p){
 if(p.verification==='Verified against official source'&&p.evidence?.trim()&&p.source?.startsWith('https://')&&Number.isFinite(Date.parse(p.checked)))return p.verification;
 return ['Information updated','Verification inconclusive','Archived'].includes(p.verification)?p.verification:'Verification pending';
}
export const cutoff=p=>p.deadline?Date.parse(p.deadline_at||p.deadline+'T00:00:00Z'):Infinity;
export function days(p,now=Date.now()){
 return Math.ceil((cutoff(p)-(p.deadline_at?now:Math.floor(now/86400000)*86400000))/86400000);
}
export function closed(p,now=Date.now()){
 return p.deadline_at?now>=cutoff(p):days(p,now)<0;
}
export function status(p,now=Date.now()){
 if(closed(p,now))return 'Deadline passed';
 if(p.opens&&Date.parse(p.opens)>now)return 'Not yet open';
 if(!p.deadline)return 'Deadline unknown';
 if(days(p,now)<=7)return 'Closing soon';
 return p.confirmed_open&&verification(p)==='Verified against official source'?'Open':'Verification pending';
}
export function deadline(p){
 if(!p.deadline)return tr('Deadline unknown');
 const fmt=p.deadline_at?{dateStyle:'medium',timeStyle:'long'}:{dateStyle:'medium',timeZone:'UTC'};
 return new Intl.DateTimeFormat(locale,{...fmt,calendar:'gregory'}).format(cutoff(p));
}
export function report(node,p){
 const mail=el(node,'a',tr('Report an issue'),'pill');
 mail.href='mailto:revqorabio@gmail.com?subject='+encodeURIComponent(tr('Report an issue')+' '+p.id+' '+p.title)+'&body='+encodeURIComponent(p.source+'\n');
 mail.title='revqorabio@gmail.com';
}
export function compare(parent){
 const chosen=new Map();
 const panel=el(parent,'section','','compare-panel');
 const title=el(panel,'h2',tr('Compare up to three opportunities'));
 const count=el(panel,'output');
 const view=el(panel,'div','','compare-scroll');
 view.tabIndex=0;view.role='region';view.setAttribute('aria-label',title.textContent);
 function render(){
  view.replaceChildren();
  count.value=chosen.size+' / 3';
  view.hidden=!chosen.size;
  parent.querySelectorAll('.compare-option').forEach(i=>{i.disabled=!i.checked&&chosen.size>=3});
  if(!chosen.size)return;
  const table=el(view,'table');
  el(table,'caption',tr('Compare'));
  const fields={title:'Opportunities',institution:'Organization',country:'Country',category:'Category',specialty:'Specialization',deadline:'Deadline',funding:'Funding',duration:'Duration',eligibility:'Eligibility',citizenship:'Citizenship',verification:'Verification',source:'Official source',apply_url:'Apply'};
  for(const [k,label] of Object.entries(fields)){
   const row=el(table,'tr');
   el(row,'th',tr(label)).scope='row';
   for(const p of chosen.values()){
    const cell=el(row,k==='title'?'th':'td');
    if(k==='title')cell.scope='col';
    if(['source','apply_url'].includes(k)&&p[k])link(cell,k==='apply_url'&&closed(p)?'Deadline passed':label,p[k]);
    else cell.textContent=k==='verification'?tr(verification(p)):k==='deadline'?deadline(p):tr(p[k]||'Not specified');
   }
  }
 }
 render();
 return (node,p)=>{
  const input=field(node,'Compare','checkbox',chosen.has(p.id));
  input.className='compare-option';
  input.setAttribute('aria-label',tr('Compare')+' '+p.title);
  input.disabled=!input.checked&&chosen.size>=3;
  input.onchange=()=>{if(input.checked)chosen.set(p.id,p);else chosen.delete(p.id);render()};
 };
}
