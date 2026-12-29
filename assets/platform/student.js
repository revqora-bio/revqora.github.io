import {el,box,link,button,field,form,db,user,ok,rows,manage,upload,attachment,tr,refresh,toast} from './common.js';
import {card,days,date} from './explorer.js';
import {privacy} from './auth.js';
export function score(p,profile){
 const reasons=[];
 for(const [key,field,label] of [['countries','country','Country'],['degree','degree','Degree'],['interests','specialty','Interests'],['goals','title','Career goals']]){
  const values=(profile[key]||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
  if(values.some(term=>p[field]?.toLowerCase().includes(term)))reasons.push(label);
 }
 return reasons;
}
export async function student(parent,data){
 const [[profile],saved,apps,history,notifications,progress]=await Promise.all(['profiles','bookmarks','applications','history','notifications','progress'].map(rows));
 if(!profile)throw Error('No profile');
 const stats=el(parent,'div','','grid');
 for(const [key,count] of [['Bookmarks',saved.length],['Applications',apps.length],['Notifications',notifications.length]]){
  const p=box(stats,key);el(p,'strong',String(count),'metric');
 }
 const panel=box(parent,'Profile');
 const fields={};
 const f=form(panel,'Save changes',async()=>{
  const values=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.type==='checkbox'?v.checked:v.value]));
  await ok(db.from('profiles').update(values).eq('id',user.id));refresh();toast('Saved');
 });
 for(const [key,label] of Object.entries({name:'Full name',education:'Education',degree:'Degree',interests:'Interests',countries:'Preferred countries',goals:'Career goals'})){
  fields[key]=field(f,label,'text',profile[key]);fields[key].dir='auto';
 }
 fields.alerts=field(f,'Deadline reminders','checkbox',profile.alerts);
 fields.retention_days=field(f,'Privacy settings',[[30,'30 d'],[90,'90 d'],[180,'180 d'],[365,'365 d']],profile.retention_days);
 const upcoming=box(parent,'Coming deadlines','section');
 const grid=el(upcoming,'div','','grid');
 for(const p of data.filter(item=>saved.some(s=>s.post===item.id)).sort((a,b)=>days(a)-days(b)))card(grid,p);
 if(!grid.children.length)link(upcoming,'Search opportunities','#bio/explore');
 const rec=box(parent,'Recommendations','section');
 const matches=data.filter(p=>p.kind==='Opportunities'&&days(p)>=0).map(p=>[p,score(p,profile)]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length);
 const group=el(rec,'div','','grid');
 for(const [p,reasons] of matches)el(card(group,p),'p',tr('Matching fields')+' · '+reasons.map(tr).join(', '));
 if(!matches.length)el(rec,'p',tr('No matches yet'));
 const records=box(parent,'Application history','section');
 for(const a of apps){
  const p=box(records,data.find(x=>x.id===a.post)?.title||a.post);
  el(p,'p',tr(a.internal?'Internal':'External')+' · '+tr(a.status)+' · '+date(a.created));
  el(p,'p',a.statement);
  for(const h of history.filter(x=>x.application===a.id))el(p,'small',tr(h.state)+' · '+date(h.created)+' ');
  attachment(p,a.document,'rb-private');
  if(a.status!=='Withdrawn')for(const status of a.internal?['Withdrawn']:['Interview','Accepted','Rejected','Withdrawn']){
   button(p,status,async()=>{await manage('status',{id:a.id,status});refresh()});
  }
  button(p,'Delete',async()=>{if(confirm(tr('Delete')+'?')){await ok(db.from('applications').delete().eq('id',a.id));refresh()}});
 }
 const learn=box(parent,'Progress');
 link(learn,'Career roadmaps','#bio/paths','pill');
 link(learn,'Application toolkit','#bio/toolkit','pill');
 for(const track of new Set(progress.map(p=>p.track)))el(learn,'p',tr(data.find(p=>p.id===track)?.title||track)+' · '+progress.filter(p=>p.track===track).length);
 const inbox=box(parent,'Notifications');
 for(const n of notifications.sort((a,b)=>b.id-a.id)){
  const row=el(inbox,'div','','bio-row');
  el(row,'span',tr(n.message)+' · '+date(n.created));
  if(data.find(p=>p.id===n.post))link(row,'View details','#bio/item/'+n.post);
  button(row,'Mark as read',async()=>{await ok(db.from('notifications').delete().eq('id',n.id));refresh()});
 }
 const files=box(parent,'My documents');
 const resume=field(files,'Resume','file');resume.accept='application/pdf';
 button(files,'Upload',async()=>{if(!resume.files.length)return toast('Choose a file');await upload(resume.files[0]);refresh()});
 privacy(parent);
 try{
  for(const doc of await ok(db.storage.from('rb-private').list(user.id))){
   const path=user.id+'/'+doc.name;
   el(files,'small',doc.name+' · '+date(doc.created_at));attachment(files,path,'rb-private');
   button(files,'Delete',async()=>{if(confirm(tr('Delete')+'?')){await ok(db.storage.from('rb-private').remove([path]));refresh()}});
  }
 }catch{el(files,'p',tr('An error occurred'))}
}
