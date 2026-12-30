import {el,box,link,button,field,form,db,user,account,ok,rows,manage,upload,attachment,safeText,tr,refresh,toast,locale} from './common.js';
import {categories,date} from './explorer.js';
const staff=()=>['Moderator','Super Admin'].includes(account.role);
const owner=()=>account.role==='Super Admin';
function collapsible(p,label){
 const d=el(p,'details','','card');
 el(d,'summary',label);
 return d;
}
function command(p,key,action,data){
 button(p,key,async()=>{await manage(action,data);refresh()});
}
function orgForm(p,g={}){
 const f=form(p,'Request verification',async()=>{
  const logo=file.files[0]?await upload(file.files[0],'rb-media'):g.logo;
  await manage('organization',{id:g.id,name:name.value,website:web.value,evidence:proof.value,logo});refresh();
 });
 const name=field(f,'Organization','text',g.name,true),web=field(f,'Website','url',g.website,true);
 const proof=field(f,'Verification evidence','textarea',g.evidence,true);
 const file=field(f,'Logo','file');file.accept='image/png,image/jpeg,image/webp';
}
function editor(parent,org,p={}){
 const target=collapsible(parent,tr(p.id?'Edit':'New content'));
 const f=form(target,'Save',async()=>{
  const data={org,id:p.id};
  for(const [key,input] of Object.entries(fields))data[key]=input.type==='checkbox'?input.checked:input.value||null;
  if(data.publish_at)data.publish_at=new Date(data.publish_at).toISOString();
  data.image=image.files[0]?await upload(image.files[0],'rb-media'):p.image;
  data.attachment=doc.files[0]?await upload(doc.files[0],'rb-media'):p.attachment;
  await manage('save',data);refresh();toast('Draft saved');
 });
 const fields={};
 function add(key,label,type='text',required=false){
  return fields[key]=field(f,label,type,p[key],required);
 }
 const kinds=['Opportunities','Research record'];
 if(!org)kinds.push('Announcement','Homepage','Daily Bio Brief','Career resource');
 const kind=add('kind','Content',kinds,true);
 const title=add('title','Title','text',true);
 const body=add('body','Description','textarea',true);
 body.rows=8;body.dir='auto';
 const tools=el(f,'div','','bio-row');
 button(tools,'**B**',()=>{body.setRangeText('**'+body.value.slice(body.selectionStart,body.selectionEnd)+'**');body.focus()});
 button(tools,'H3',()=>{body.setRangeText('\n## '+body.value.slice(body.selectionStart,body.selectionEnd));body.focus()});
 const language=add('locale','Language of submission',Object.entries(window.bioLanguages));language.value=p.locale||locale;
 add('seo','SEO');
 add('source','Official source','url');
 const publish=add('publish_at','Publish on','datetime-local');
 if(p.publish_at){const d=new Date(p.publish_at);publish.value=new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
 if(staff())add('featured','Featured','checkbox');
 const details=[];
 for(const [key,label,type] of [['category','Category',[['','—'],...categories]],['institution','Institution'],['country','Country'],['location','Location'],['specialty','Specialization'],['mode','Location',[['','—'],'Remote','On site','Hybrid']],['eligibility','Eligibility','textarea'],['degree','Degree'],['citizenship','Citizenship'],['funding','Funding'],['opens','Opening date','date'],['deadline','Deadline','date'],['apply_url','Application link','url']])details.push(add(key,label,type));
 if(org)details.push(add('internal','Internal applications','checkbox'));
 kind.onchange=()=>{for(const input of details){input.parentNode.hidden=!kinds.slice(0,2).includes(kind.value);input.disabled=input.parentNode.hidden}};
 kind.onchange();
 const image=field(f,'Upload','file');image.accept='image/jpeg,image/png,image/webp';
 const doc=field(f,'File','file');doc.accept='application/pdf';
 const preview=el(target,'article','','card');preview.hidden=true;
 button(f,'Preview',()=>{preview.hidden=false;preview.replaceChildren();el(preview,'h3',title.value);safeText(preview,body.value);preview.scrollIntoView({block:'nearest'})});
}
function translation(p,item,existing){
 const area=collapsible(p,tr('Translation review'));
 const f=form(area,'Save',async()=>{
  await ok(db.from('translations').upsert({post:item.id,locale:lang.value,title:title.value,body:body.value,reviewed:review.checked}));
  refresh();
 });
 const lang=field(f,'Language',Object.entries(window.bioLanguages).filter(([id])=>id!==item.locale));
 const title=field(f,'Title','text','',true),body=field(f,'Description','textarea','',true),review=field(f,'Reviewed translation','checkbox');
 lang.onchange=()=>{
  const row=existing.find(x=>x.locale===lang.value&&x.post===item.id);
  title.value=row?.title||'';body.value=row?.body||'';review.checked=!!row?.reviewed;
 };
 lang.onchange();
}
async function publications(parent,posts){
 const [revisions,decisions,translations]=await Promise.all([rows('revisions'),rows('decisions'),staff()?rows('translations'):[]]);
 const section=box(parent,'Publication queue','section');
 const metrics=el(section,'div','','grid');
 for(const state of [...new Set(posts.map(p=>p.status))]){
  const count=posts.filter(p=>p.status===state).length;
  const b=box(metrics,state);el(b,'strong',String(count));const meter=el(b,'progress');meter.max=posts.length;meter.value=count;meter.setAttribute('aria-label',tr(state));
 }
 if(!posts.length)el(section,'p',tr('No results'));
 for(const p of posts.sort((a,b)=>b.updated.localeCompare(a.updated))){
  const area=collapsible(section,tr(p.status)+' · '+p.title);
  el(area,'p',tr('Original language')+' · '+p.locale+' · '+date(p.updated));
  safeText(area,p.body);
  for(const k of ['institution','country','location','specialty','eligibility','degree','citizenship','funding','opens','deadline','apply_url','publish_at','seo','internal'])
   if(p[k])el(area,'p',k+' · '+p[k]);
  if(p.source)link(area,'Official source',p.source);
  attachment(area,p.attachment);attachment(area,p.image);
  const history=collapsible(area,tr('Version history'));
  for(const v of revisions.filter(v=>v.post===p.id))el(history,'pre',JSON.stringify(v.version,null,2));
  for(const d of decisions.filter(d=>d.post===p.id))el(history,'p',tr(d.state)+' · '+(d.reason||''));
  if(['Draft','Rejected','Archived','Withdrawn'].includes(p.status))editor(area,p.org,p);
  if(staff())translation(area,p,translations);
  const controls=el(area,'div','','bio-row');
  const options=[];
  if(p.status==='Draft')options.push(['Submit','Submitted']);
  if(['Submitted','Approved','Under review','Published'].includes(p.status))options.push(['Withdraw','Withdrawn']);
  if(staff()){
   if(p.status==='Submitted')options.push(['Start review','Under review']);
   if(p.status==='Under review')options.push(['Approve','Approved'],['Reject','Rejected']);
   if(p.status==='Approved')options.push(['Publish','Published']);
   if(p.status==='Published')options.push(['Archive','Archived']);
  }else if(p.status==='Submitted'&&parent.trusted?.includes(p.org))options.push(['Publish','Published']);
  for(const [label,status] of options)button(controls,label,async()=>{
   const reason=['Approved','Rejected','Published'].includes(status)?prompt(tr(status==='Rejected'?'Reason':'Verification evidence')):'';
   if(reason===null)return;
   await manage('transition',{id:p.id,status,reason});refresh();
  });
 }
}
async function applicants(parent,posts){
 const apps=await rows('applications');
 const area=box(parent,'Applicants');
 for(const a of apps){
  const p=collapsible(area,(posts.find(x=>x.id===a.post)?.title||'')+' · '+tr(a.status));
  el(p,'p',a.statement);attachment(p,a.document,'rb-private');
  for(const status of ['Under review','Interview','Accepted','Rejected'])command(p,status,'status',{id:a.id,status});
 }
 el(area,'p',tr('Applications')+' · '+apps.length);
}
export async function company(parent){
 const [groups,posts,members]=await Promise.all([rows('organizations'),rows('publications'),rows('members')]);
 orgForm(collapsible(parent,tr('Registration')));
 parent.trusted=groups.filter(g=>g.trusted).map(g=>g.id);
 for(const g of groups){
  const p=box(parent,g.name);
  el(p,'p',tr(g.status)+' · '+tr('Members')+' '+members.filter(m=>m.org===g.id).length);
  if(g.founder===user.id&&g.status!=='Suspended')orgForm(collapsible(p,tr('Edit')),g);
  if(g.status==='Approved')editor(p,g.id);
  else el(p,'p',tr('Only verified organizations can submit.'));
 }
 if(groups.some(g=>g.status==='Approved')){
  await publications(parent,posts);
  await applicants(parent,posts);
 }
}
export async function admin(parent){
 if(owner()){
  const [accounts,orgs,members,settings,audit]=await Promise.all(['accounts','organizations','members','settings','audit'].map(rows));
  const panel=collapsible(parent,tr('Accounts')+' · '+accounts.length);
  for(const a of accounts){
   const p=collapsible(panel,tr(a.role)+' · '+a.id);
   if(a.role==='Super Admin')continue;
   const role=field(p,'Roles',['Student','Company','Moderator'],a.role);
   const suspended=field(p,'Suspend','checkbox',a.suspended);
   button(p,'Save',async()=>{await manage('account',{id:a.id,role:role.value,suspended:suspended.checked});refresh()});
  }
  const orgPanel=collapsible(parent,tr('Organizations')+' · '+orgs.length);
  for(const g of orgs){
   const p=box(orgPanel,g.name);el(p,'p',tr(g.status)+' · '+g.evidence);link(p,'Website',g.website);attachment(p,g.logo);
   const trusted=field(p,'Trusted publisher','checkbox',g.trusted);
   for(const [label,status] of [['Approve','Approved'],['Reject','Rejected'],['Suspend','Suspended']])button(p,label,async()=>{
    await manage('verify',{id:g.id,status,trusted:trusted.checked});refresh();
   });
   const member=field(p,'User ID');
   button(p,'Add member',async()=>{await manage('member',{org:g.id,id:member.value});refresh()});
   for(const m of members.filter(m=>m.org===g.id)){el(p,'code',m.account);command(p,'Remove','member',{org:g.id,id:m.account,remove:true})}
  }
  const prefs=collapsible(parent,tr('Settings'));
  for(const s of settings)el(prefs,'p',s.name+' · '+s.value);
  const f=form(prefs,'Save',async()=>{await ok(db.from('settings').upsert({name:key.value,value:value.value}));refresh()});
  const key=field(f,'Title','text','',true),value=field(f,'Description','textarea','',true);
  const log=collapsible(parent,tr('Audit log'));
  for(const a of audit.sort((a,b)=>b.id-a.id))el(log,'p',a.created+' · '+a.action+' · '+a.actor+' · '+a.entity);
  link(parent,'Website health','https://github.com/revqora-bio/revqorabio.github.io/actions','pill');
 }
 editor(parent,null);
 const q=collapsible(parent,tr('Source monitoring'));
 const report=field(q,'File','file');report.accept='.json';
 button(q,'Upload',async()=>{
  const file=report.files[0];
  if(!file||file.size>1000000)return toast('Choose a file');
  const records=JSON.parse(await file.text());
  if(!Array.isArray(records)||records.length>100)throw Error('Invalid report');
  const seen=new Set((await rows('source_queue')).map(x=>x.fingerprint));
  const updates=[];
  for(const {source,fingerprint,candidate,changed} of records){
   if(changed&&!seen.has(fingerprint)&&candidate){updates.push({source,fingerprint,candidate});seen.add(fingerprint)}
  }
  if(updates.length)await ok(db.from('source_queue').insert(updates));
  refresh();toast('Saved');
 });
 for(const item of await rows('source_queue')){
  link(q,'Source',item.source);el(q,'pre',JSON.stringify(item.candidate,null,2));el(q,'p',tr(item.state));
  button(q,'Archive',async()=>{await ok(db.from('source_queue').update({state:'Archived'}).eq('id',item.id));refresh()});
 }
 await publications(parent,await rows('publications'));
}
