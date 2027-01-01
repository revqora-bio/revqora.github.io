import {catalog} from './intelligence.js';
import {terms,glossary} from './glossary.js';
import {begin,reveal,watchResults} from './motion.js';
import {header,landing,picture} from './scene.js';
import {archive,library,lessons,highlights} from './library.js';
import {root,config,el,box,link,button,tr,language,session,published,locale,field,refresh} from './common.js';
import {explorer,details,card} from './explorer.js';
const main=document.getElementById('home');
watchResults(root);watchResults(main);
const status=el(document.body,'div','','bio-toast');status.id='bio-status';status.role='status';
const pages={glossary:'Biomedical glossary',home:'Workspace',knowledge:'Biomedical Knowledge Center',collaboration:'Collaboration',explore:'Opportunities',research:'Research discovery',paths:'Career roadmaps',toolkit:'Application toolkit',search:'Search the site',student:'Student portal',company:'Company portal',admin:'Super Admin',privacy:'Privacy',reset:'Reset password'};
const route=(node,key)=>link(node,pages[key],'#bio/'+key,'bio-link');
const nativeTitle=()=>document.querySelector('[property="og:title"]').content;
const originalDesc=()=>document.querySelector('[property="og:description"]').content;
function hub(parent,data){
 const preview=el(parent,'div','','preview-links');
 for(const key of ['student','company'])link(preview,pages[key],'#bio/'+key,'card hub-link');
 const grid=el(parent,'div','','grid');
 for(const name of ['explore','research','paths','toolkit','knowledge','glossary','collaboration','search','privacy']){
  const p=link(grid,pages[name],'#bio/'+name,'card bio-item hub-link');
  el(p,'span','').setAttribute('aria-hidden','true');
 }
 link(parent,'Verification and deadlines','verification.html','pill');
 const previewAI=box(parent,'REVQORA BIO Intelligence Assistant','card launch-panel');
 el(previewAI,'p',tr('AI Assistant launching soon'));
 link(previewAI,'Search the site','#bio/search','pill');
 for(const p of data.filter(x=>x.featured||x.kind==='Announcement'))card(parent,p);
}
async function search(parent,data){
 const input=field(parent,'Search the site','search');
 const grid=el(parent,'div','','grid');
 const records=[...Object.entries(pages).filter(([key])=>!['reset','admin','student','company'].includes(key)).map(([k,v])=>[tr(v),'#bio/'+k,''])];
 const {paths,templates}=await import('./paths.js');
 for(const [title,description] of paths)records.push([tr(title),'#bio/paths/'+encodeURIComponent(title),description]);
 for(const title of Object.keys(templates))records.push([tr(title),'#bio/toolkit/'+encodeURIComponent(title),title]);
 lessons.forEach(([title,text],i)=>records.push([title,'#bio/knowledge/'+i,text]));
 terms.forEach(([term,a,b],i)=>records.push([tr(term),'#bio/glossary/'+i,[term,tr(a),tr(b)].join(' ')]));
 for(const file of ['verification','index','about','career-resources','opportunities','daily-brief','privacy-policy','terms']){
  const res=await fetch(file+'.html');
  if(!res.ok)throw Error(file);
  const doc=new DOMParser().parseFromString(await res.text(),'text/html');
  for(const area of doc.querySelectorAll('main section,main article,main details')){
   const name=area.querySelector('h1,h2,h3,summary')?.textContent.trim();
   if(name)records.push([tr(name),area.querySelector('a[href^="https://revqorabio.substack.com/p/"]')&&area.matches('article')?area.querySelector('a').href:file+'.html'+(area.id?'#'+area.id:''),area.textContent]);
  }
 }
 for(const [name,,,,desc,url] of await (await fetch('assets/entries.json')).json())records.push([name,url,tr(desc)]);
 for(const p of data)records.push([p.title,'#bio/item/'+p.id,p.body+' '+p.country+' '+p.institution]);
 const suggestions=el(parent,'datalist');suggestions.id='site-suggestions';input.setAttribute('list',suggestions.id);
 const seen=new Set();
 for(const [name] of records)if(!seen.has(name)){el(suggestions,'option').value=name;seen.add(name)}
 const count=el(input.parentElement,'output');
 input.oninput=()=>{
  grid.replaceChildren();
  const q=input.value.trim().toLowerCase();
  const shown=new Set();
  for(const [name,url,body] of records){
   if(shown.has(url)||!(name+' '+body).toLowerCase().includes(q))continue;
   shown.add(url);
   const key=url.split('/')[1];
   const label=url.includes('substack.com/p/')?'Daily Bio Brief':url.startsWith('#bio/')?(pages[key]||data.find(p=>url.endsWith('/'+p.id))?.kind):tr({'verification.html':'Verification and deadlines','about.html':'About','index.html':'Home','opportunities.html':'Opportunities','privacy-policy.html':'Privacy Policy','terms.html':'Terms of Use','daily-brief.html':'Daily Bio Brief'}[url.split('#')[0]]||'Career Resources');
   const a=link(grid,name,url,'card bio-item');
   const at=name.toLowerCase().indexOf(q);
   if(q&&at>=0){
    a.textContent=name.slice(0,at);
    el(a,'mark',name.slice(at,at+q.length));
    a.append(name.slice(at+q.length));
   }
   el(a,'small',tr(label||'Search'),'muted');
  }
  count.value=tr('Results')+' · '+shown.size;
  if(!grid.children.length)el(grid,'p',tr('No results'));
 };
 input.oninput();
}
let revision=0,navReady=false;
async function render(){
 const v=++revision;
 if(!document.body.dataset.locale)return;
 const [prefix,key,id]=location.hash.slice(1).split('/');
 const active=prefix==='bio';
 const dynamic=document.getElementById('bio-published');
 dynamic?.remove();
 const transition=begin(main,root);
 delete root.dataset.route;
 document.title=nativeTitle();
 document.querySelector('meta[name=description]').content=originalDesc();
 if(active&&!root.children.length){const wait=el(root,'div','','skeleton');wait.role='status';wait.setAttribute('aria-label',tr('Workspace'))}
 try{
  if(locale!==document.body.dataset.locale||!navReady){
   const ready=await language(document.body.dataset.locale,window.bioDictionary);
   if(!ready||v!==revision)return;
  }
  header(pages);navReady=true;delete document.documentElement.dataset.navPending;
  const notice=document.getElementById("static-privacy");
  if(config&&notice){notice.replaceChildren();route(notice,"privacy")}
  if(!active){
   await transition.exit;
   if(v!==revision)return;
   delete document.documentElement.dataset.workspacePending;
   transition.commit(false,()=>{root.replaceChildren();landing(main);archive()});
   if(main.querySelector('.lead')){
    const items=config?await published():await catalog();
    if(v!==revision)return;
    highlights(main.querySelector('.lead'),items);reveal(main);
   }
   if(!config&&location.pathname.endsWith('/daily-brief.html')){
    const related=await catalog();
    if(v!==revision)return;
    for(const item of related)for(const num of item.editions||[]){
     const edition=document.getElementById('edition-'+num);
     if(edition&&!edition.querySelector('a[href$="/'+item.id+'"]'))link(edition,item.title,'#bio/item/'+item.id,'pill');
    }
   }
   if(!config)return;
   const kind={'index.html':'Homepage','daily-brief.html':'Daily Bio Brief','career-resources.html':'Career resource','opportunities.html':'Opportunities'}[location.pathname.split('/').pop()||'index.html'];
   if(!kind)return;
   const visible=(await published()).filter(x=>x.kind===kind||kind==='Homepage'&&(x.kind==='Announcement'||x.featured));
   if(v!==revision||!visible.length)return;
   const row=el(main,'section','','grid section');row.id='bio-published';
   for(const item of visible)card(row,item);
   return;
  }
  const frame=document.createElement('div');
  const privatePage=['admin','student','company','reset'].includes(key);
  if(privatePage||key==='item'||key==='paths')await session();
  const data=['privacy','reset','toolkit','admin','company','knowledge','collaboration'].includes(key)||key==='student'&&!config?[]:config?await published():await catalog();
  if(v!==revision)return;
  const item=key==='item'?data.find(x=>x.id===id):null;
  const name=item?.title||tr(pages[key]||'Workspace');
  document.title=name+' | REVQORA BIO';
  document.querySelector('meta[name=description]').content=item?.seo||name+' · REVQORA BIO';
  link(frame,'Home','index.html','muted');
  if(!navigator.onLine)el(frame,'p',tr('You are offline.'));
  const h=el(frame,'h1',name);h.tabIndex=-1;
  if(locale!=='en'&&['paths','toolkit','privacy'].includes(key))el(frame,'small',tr('Original language')+' · English','muted');
  if(key==='explore'||key==='research'){
   if(key==='research')picture(frame);
   explorer(frame,data,key==='research',id);
   if(key==='explore')link(frame,'Explore resources','opportunities.html','pill');
  }
  else if(key==='glossary')glossary(frame,data,id);
  else if(key==='knowledge'||key==='collaboration')library(frame,key==='collaboration',id);
  else if(key==='item')await details(frame,item);
  else if(key==='paths')await (await import('./paths.js')).career(frame,decodeURIComponent(id||''),data);
  else if(key==='toolkit')(await import('./paths.js')).toolkit(frame,decodeURIComponent(id||''));
  else if(key==='search')await search(frame,data);
  else if(privatePage){
   const auth=await import('./auth.js');
   if(key==='reset')auth.reset(frame);
   else if(await auth.guard(frame,pages[key])){
    if(key==='student')await (await import('./student.js')).student(frame,data);
    else await (await import('./publisher.js'))[key](frame);
   }
  }else if(key==='privacy'){
   const p=box(frame,'Privacy');p.lang='en';p.dir='ltr';
   for(const line of (await (await fetch('assets/platform/privacy.txt')).text()).split('\n'))el(p,'p',line);
   link(p,'Privacy Policy','privacy-policy.html','pill');
   link(p,'Terms of Use','terms.html','pill');
  }else hub(frame,data);
  if(v!==revision)return;
  await transition.exit;
  if(v!==revision)return;
  delete document.documentElement.dataset.workspacePending;
  transition.commit(true,()=>{root.replaceChildren(frame);root.lang=locale;reveal(frame)});
  if(key==='glossary'&&id)document.getElementById('term-'+id)?.focus();
  if(key==='knowledge'&&id){
   const summary=frame.querySelector('.lesson[open] summary');
   summary?.focus({preventScroll:true});summary?.scrollIntoView({block:'center',behavior:'instant'});
  }
  if(key==='search')frame.querySelector('input[type=search]').focus({preventScroll:true});
 }catch{
  if(v!==revision)return;
  delete document.documentElement.dataset.workspacePending;
  transition.commit(active,()=>{
   root.replaceChildren();
   if(active){el(root,'p',tr('An error occurred')).role='alert';button(root,'Retry',refresh)}
  });
 }
}
window.addEventListener('hashchange',render);
window.addEventListener('bio:refresh',render);
if(location.search.includes('reset=1'))location.hash='bio/reset';
else if(location.search.includes('portal='))location.hash=location.search.includes('Company')?'bio/company':'bio/student';
render();

if('serviceWorker' in navigator && location.protocol==='https:' && location.hostname==='revqora-bio.github.io'){
 navigator.serviceWorker.register('./worker.js',{scope:'./',updateViaCache:'none'}).catch(()=>console.warn('Offline cache unavailable'));
}
