import {endpoint,publishableKey} from './config.js';
export let db=null,user=null,account=null,locale='en',strings={},feed=[];
const root=document.createElement('div');root.setAttribute('role','main');
root.className='wrap platform';root.hidden=true;
root.id='workspace';
document.querySelector('footer').before(root);
export {root};
export const config=Boolean(endpoint && publishableKey);
export const tr=key=>Object.hasOwn(strings,key)?strings[key]:key;
export function el(parent,tag,text='',cls=''){
 const node=document.createElement(tag);
 node.className=cls;
 if(text!==null)node.textContent=text;
 parent.append(node);
 return node;
}
export function toast(key){
 const status=document.getElementById('bio-status');
 status.textContent=tr(key);
 clearTimeout(toast.timer);
 toast.timer=setTimeout(()=>status.textContent='',4500);
}
export function failure(error){
 toast(error?.code==='42501'?'Permission denied':'An error occurred');
}
export function button(p,key,fn,cls=''){
 const b=el(p,'button',tr(key),cls);b.type='button';
 b.onclick=async()=>{
  b.disabled=true;
  try{await fn(b)}catch(e){failure(e)}finally{b.disabled=false}
 };
 return b;
}
export function link(p,key,url,cls=''){
 const href=new URL(url,location.href);
 if(href.origin!==location.origin && href.protocol!=='https:')throw Error('Invalid link');
 const a=el(p,'a',tr(key),cls);a.href=href;
 if(href.origin!==location.origin){a.rel='noopener noreferrer';a.target='_blank'}
 return a;
}
export function box(parent,key,cls='card'){
 const section=el(parent,'section','',cls);
 if(key)el(section,'h2',tr(key));
 return section;
}
export function field(p,key,type='text',value='',required=false){
 const label=el(p,'label',tr(key));
 const options=Array.isArray(type);
 const input=el(label,options?'select':type==='textarea'?'textarea':'input');
 input.setAttribute('aria-label',tr(key));
 if(options){
  for(const opt of type){
   const [id,name]=Array.isArray(opt)?opt:[opt,tr(opt)];
   const o=el(input,'option',name);o.value=id;
  }
 }else if(type!=='textarea')input.type=type;
 if(type==='checkbox')input.checked=!!value;
 else if(value!==null && value!=='' && type!=='file')input.value=value;
 if(type==='url')input.pattern='https://.+';
 input.required=required;
 return input;
}
export function form(p,key,fn){
 const f=el(p,'form','','bio-form');
 const submit=el(f,'button',tr(key),'primary');
 submit.type='submit';submit.style.order='99';
 f.onsubmit=async e=>{
  e.preventDefault();if(submit.disabled)return;submit.disabled=true;
  try{await fn()}catch(err){failure(err)}finally{submit.disabled=false}
 };
 return f;
}
export function download(name,data,type='text/plain;charset=utf-8'){
 const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
export async function ok(query){
 const {error,data}=await query;
 if(error)throw error;
 return data;
}
export const rows=(name)=>ok(db.from(name).select('*'));
export const manage=(action,data)=>ok(db.rpc('manage',{action,data}));
export const refresh=()=>window.dispatchEvent(new Event('bio:refresh'));
export function safeText(parent,text){
 for(const line of String(text||'').split('\n')){
  const p=el(parent,line.startsWith('## ')?'h3':'p');
  for(const [i,part] of line.replace(/^## /,'').split('**').entries())el(p,i%2?'strong':'span',part);
 }
}
export async function upload(file,bucket='rb-private'){
 if(!file)return null;
 if(file.size>5242880)throw Error('Size');
 const types={'application/pdf':['pdf','255044462d'],'image/jpeg':['jpg','ffd8ff'],'image/png':['png','89504e470d0a1a0a'],'image/webp':['webp','52494646']};
 const [ext,magic]=types[file.type]||[];
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 if(!ext||!Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').startsWith(magic)||
   (ext==='webp'&&String.fromCharCode(...bytes.slice(8))!=='WEBP')||
   (bucket==='rb-private'&&ext!=='pdf'))throw Error('File type');
 const path=user.id+'/'+crypto.randomUUID()+'.'+ext;
 await ok(db.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false}));
 return path;
}
export function attachment(p,path,bucket='rb-media'){
 if(!path||!db)return;
 button(p,'Download',async()=>download(path.split('/').pop(),await ok(db.storage.from(bucket).download(path))));
}
export async function image(p,path){
 if(!path||!db)return;
 try{
  const blob=await ok(db.storage.from('rb-media').download(path));
  if(!['image/png','image/jpeg','image/webp'].includes(blob.type))return;
  const img=el(p,'img');img.alt='';img.src=URL.createObjectURL(blob);
  img.onload=img.onerror=()=>URL.revokeObjectURL(img.src);
 }catch{ /* Optional artwork. */ }
}
let connection;
async function connect(){
 if(!config)return;
 if(!connection)connection=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='assets/platform/vendor/supabase.js';
  s.onerror=reject;s.onload=()=>{
   db=window.supabase.createClient(endpoint,publishableKey,{auth:{flowType:'pkce',storageKey:'revqora-bio-auth'}});
   db.auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_OUT'){user=account=null;refresh()}
    if(event==='PASSWORD_RECOVERY')location.hash='bio/reset';
   });
   resolve();
  };document.head.append(s);
 });
 await connection;
}
export async function language(code,base){
 const response=await fetch('assets/platform/locales/'+code+'.json',{cache:'no-cache'});
 if(!response.ok)throw Error('Missing locale');
 const dict=await response.json();
 if(document.body.dataset.locale!==code)return false;
 locale=code;strings={...base,...dict};
 return true;
}
export async function session(){
 await connect();
 if(!db)return;
 const {session}=await ok(db.auth.getSession());
 if(!session){user=account=null;return}
 user=(await ok(db.auth.getUser())).user;
 account=await ok(db.from('accounts').select('*').eq('id',user.id).single());
}
export async function published(){
 await connect();
 if(!db)return [];
 const data=await ok(db.rpc('feed'));
 const translated=await ok(db.from('translations').select('*').eq('locale',locale).eq('reviewed',true));
 feed=data.map(item=>{
  const match=translated.find(t=>t.post===item.id);
  return match?{...item,title:match.title,body:match.body,translated:true,original:item}:item;
 });
 return feed;
}
