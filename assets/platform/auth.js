import {el,button,link,box,form,field,ok,db,user,account,config,tr,toast,refresh,rows,download} from './common.js';
const redirect=new URL('index.html',location.href).href;
export function login(parent,role){
 const area=box(parent,role,'card login');
 if(!config){el(area,'p',tr('Accounts are not connected yet.'));return}
 const f=form(area,'Sign in',async()=>{
  await ok(db.auth.signInWithPassword({email:email.value,password:password.value}));
  refresh();
 });
 const email=field(f,'Email','email','',true);email.autocomplete='email';
 const password=field(f,'Password','password','',true);password.autocomplete='current-password';
 if(role!=='Super Admin')button(area,'Create account',async()=>{
  if(!f.reportValidity())return;
  const result=await ok(db.auth.signUp({email:email.value,password:password.value,options:{emailRedirectTo:redirect+'?portal='+role,data:{portal:role==='Company portal'?'Company':'Student'}}}));
  if(result.session)refresh();else el(area,'p',tr('Check your email'));
 });
 button(area,'Reset password',async()=>{
  if(!email.reportValidity())return;
  await ok(db.auth.resetPasswordForEmail(email.value,{redirectTo:redirect+'?reset=1'}));toast('Check your email');
 });
 link(area,'Privacy','#bio/privacy');
}
export async function guard(parent,role){
 if(!user){login(parent,role);return false}
 const top=el(parent,'div','','bio-row');
 el(top,'strong',user.email);
 button(top,'Sign out',async()=>{await ok(db.auth.signOut());location.hash='bio/home'});
 if(!account||account.suspended||!({'Student portal':['Student'],'Company portal':['Company'],'Super Admin':['Super Admin','Moderator']}[role]?.includes(account.role))){
  el(parent,'p',tr('You do not have access.'));return false;
 }
 const factors=(await ok(db.auth.mfa.listFactors())).totp;
 const assurance=await ok(db.auth.mfa.getAuthenticatorAssuranceLevel());
 if(assurance.nextLevel==='aal2'&&assurance.currentLevel!=='aal2'){
  const f=form(parent,'Verify',async()=>{await ok(db.auth.mfa.challengeAndVerify({factorId:factors[0].id,code:code.value}));refresh()});
  const code=field(f,'Verification code','text','',true);return false;
 }
 if(!factors.length)button(top,'Enable two-factor authentication',async b=>{
  const factor=await ok(db.auth.mfa.enroll({factorType:'totp'}));
  b.remove();
  const f=form(top,'Verify',async()=>{await ok(db.auth.mfa.challengeAndVerify({factorId:factor.id,code:code.value}));refresh()});
  el(f,'code',factor.totp.secret);const code=field(f,'Verification code','text','',true);
 });
 el(top,'small',tr('User ID')+' · '+user.id);
 return true;
}
export function reset(parent){
 if(!user)return login(parent,'Student portal');
 const f=form(parent,'Reset password',async()=>{
  await ok(db.auth.updateUser({password:pass.value}));toast('Password updated');
  history.replaceState(null,'','index.html#bio/home');refresh();
 });
 const pass=field(f,'New password','password','',true);pass.minLength=12;pass.autocomplete='new-password';
}
export function privacy(parent){
 const p=box(parent,'Privacy settings');
 button(p,'Export data',async()=>{
  const result={email:user.email};
  for(const table of ['profiles','bookmarks','progress','applications','history','notifications'])result[table]=await rows(table);
  download('revqora-export.json',JSON.stringify(result,null,2),'application/json');
 });
 button(p,'Delete account',async()=>{
  if(!confirm(tr('Delete account')+'?'))return;
  await ok(db.functions.invoke('delete-self',{body:{confirm:user.id}}));
  await db.auth.signOut({scope:'local'});location.hash='bio/home';refresh();
 });
}
