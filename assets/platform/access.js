import {el,link,tr,locale,config,user,account} from './common.js';

// UI eligibility only. Authenticated reads and mutations are checked again by RLS and RPCs.
export const studentGuard=()=>Boolean(user?.email_confirmed_at&&account?.role==='Student'&&!account.suspended);
export const companyGuard=()=>Boolean(user?.email_confirmed_at&&account?.role==='Company'&&!account.suspended);
export const adminGuard=()=>Boolean(user?.email_confirmed_at&&['Moderator','Super Admin'].includes(account?.role)&&!account.suspended);
export const guards={'Student portal':studentGuard,'Company portal':companyGuard,'Super Admin':adminGuard};
export function permissionDenied(parent){
 const msg=el(parent,'p',tr('You do not have access.'),'card');msg.role='alert';
 link(parent,'Explore','#bio/explore','pill');
}
const notice={
 en:'Accounts are not yet available. REVQORA BIO Workspace is preparing for launch.',
 ar:'الحسابات غير متاحة بعد. يجري التحضير لإطلاق مساحة عمل REVQORA BIO.',
 fa:'حساب‌ها هنوز در دسترس نیستند. فضای کاری REVQORA BIO در حال آماده‌سازی برای راه‌اندازی است.',
 he:'חשבונות עדיין אינם זמינים. סביבת העבודה של REVQORA BIO בהכנה להשקה.',
 ur:'اکاؤنٹس ابھی دستیاب نہیں ہیں۔ REVQORA BIO ورک اسپیس کے آغاز کی تیاری جاری ہے۔',
 hi:'खाते अभी उपलब्ध नहीं हैं। REVQORA BIO वर्कस्पेस शुरू करने की तैयारी चल रही है।',
 es:'Las cuentas aún no están disponibles. Estamos preparando el lanzamiento del espacio de trabajo de REVQORA BIO.',
 fr:'Les comptes ne sont pas encore disponibles. L’espace de travail REVQORA BIO est en préparation.'
};
export function launchNotice(parent,role){
 const panel=el(parent,'section','','launch-panel');
 const student=role==='Student portal',company=role==='Company portal';
 const label=el(panel,'div',tr('Account')+'  /  '+tr(role),'signal');
 const head=el(panel,'h2',student?tr("Your biomedical journey starts here"):company?'Bring your organization to REVQORA BIO.':'Restricted administrator access');
 head.lang='en';head.dir='auto';
 if(student&&locale==='en')el(panel,'p',tr("Save opportunities, track applications and build your personalized biomedical career roadmap."));
 const msg=el(panel,'p',locale==='en'?tr("Registration is not yet available"):notice[locale]||notice.en,'launch-status');
 msg.lang=notice[locale]?locale:'en';msg.dir='auto';
 const copy=el(panel,'p',student?tr("Secure REVQORA BIO accounts are preparing for launch."):company?'Organization verification and approval will be required to manage listings and review applications.':'Administration is reserved for authorized staff. There is no public administrator registration.');
 copy.lang='en';copy.dir='auto';
 if(student||company){
  const tags=el(panel,'ul','','preview-tags');
  for(const key of student?['Bookmarks','Recommendations','Application history','My documents','Notifications']:['Organization','Members','Draft','Applicants'])el(tags,'li',tr(key));
 }
 const actions=el(panel,'div','','bio-row');
 link(actions,locale==='en'?'Continue browsing publicly':'Explore','#bio/explore','cta');
 if(company)link(actions,'Collaboration','#bio/collaboration','pill');
 if(student)link(actions,'Career roadmaps','#bio/paths','pill');
 link(actions,'Privacy','#bio/privacy','pill');
}
export function gateLink(parent,key,role='student'){
 const a=link(parent,key,'#bio/'+role,'gate-link');
 a.title=tr(role==='student'?'Student portal':'Company portal');
 if(!config)a.setAttribute('aria-description',notice[locale]||notice.en);
 return a;
}
